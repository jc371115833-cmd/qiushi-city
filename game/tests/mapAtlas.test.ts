import {strict as assert} from 'node:assert'
import {test} from 'node:test'
import {searchRows,searchTopics,vehicleTerms,type MapRow} from '../ui/map/directory'
import {drawMarkers,type MarkerRow} from '../ui/map/markers'
import {LabelField,Projection} from '../ui/map/projection'
import {radarScale,radarView,radarNames} from '../ui/map/radar'
import {scaleBar,indoorPlayer} from '../ui/map/render'
import {floorPlan} from '../ui/map/indoor.js'
import {relative} from '../engine/scene/rooms.js'
import {MapSurface} from '../ui/map/surface'

const origin={x:0,z:0}

test('a tap follows the painted symbol or name, never an off-screen pin or a covered control',()=>{
  const field=new LabelField<number>(240,180)
  field.mask(38,17,32,15)
  assert.equal(field.pin(8,15,12),false)
  assert.equal(field.pin(9,-1,95),false)
  assert.equal(field.pin(10,240,60),false)
  assert.equal(field.pick(1,95),undefined)
  assert.equal(field.pin(0,75,18),true)
  assert.equal(field.pick(66,18),undefined)
  assert.equal(field.pick(74,20),0)
  assert.equal(field.pin(2,105,18),true)
  assert.equal(field.pick(91,18),2)
  assert.equal(field.pick(75,38),undefined)
  assert.equal(field.place(0,75,18,19),undefined)
  const name=field.place(0,75,18,19,[0,14])
  assert.ok(name)
  assert.equal(field.pick(name.x,name.y),0)
})

test('an edge selection moves the title below the symbol and avoids the legend',()=>{
  const field=new LabelField<number>(240,180)
  field.mask(62,18,55,15)
  assert.deepEqual(field.caption(14,48,30,15),[33,78])
  assert.deepEqual(field.caption(225,160,30,15),[207,130])
  assert.equal(field.caption(-5,15,30,15),undefined)
})

test('both atlas adapters draw and hit-test the same layer in CSS pixels',()=>{
  const field=new LabelField<MarkerRow>(304,212)
  const pt=new Projection(origin,2,150,90).project
  const rows:MarkerRow[]=[
    {section:'landmark',index:0,name:'图书馆',at:origin},
    {section:'building',index:4,name:'教学楼',at:{x:55,z:-20}},
    {section:'fleet',index:2,name:'单车',at:{x:-46,z:32}},
    {section:'building',index:1,name:'远方',at:{x:80,z:0}}
  ]
  const titles:string[]=[]
  const noop=()=>{}
  const c={beginPath:noop,arc:noop,fill:noop,stroke:noop,fillRect:noop,strokeText:noop,
    fillText:(title:string)=>titles.push(title)} as unknown as CanvasRenderingContext2D
  drawMarkers(c,field,rows,pt,2,row=>row.section==='fleet')
  assert.deepEqual(titles,['图书馆','教学楼'])
  for(const row of rows.slice(0,3))assert.equal(field.pick(...pt(row.at)),row)
  assert.equal(field.pick(303,90),undefined)
})

test('the radar scales smoothly by speed, separates flights and chases, and keeps labels upright',()=>{
  assert.equal(radarScale(0),1.07)
  assert.equal(radarScale(11),radarScale(-11))
  assert.ok(radarScale(8)>radarScale(12)&&radarScale(12)>radarScale(19))
  assert.equal(radarScale(56,true,true),.48)
  assert.equal(radarScale(56,false,true),1.312)
  assert.equal(radarScale(0,false,true),2.26)
  const angles:number[]=[],names:string[]=[]
  const noop=()=>{}
  const c={canvas:{width:430,height:430},setTransform:noop,fillRect:noop,
    save:noop,restore:noop,translate:noop,strokeText:noop,
    rotate:(n:number)=>angles.push(n),fillText:(s:string)=>names.push(s)} as unknown as CanvasRenderingContext2D
  const yaw=Math.PI/2
  const {pt,finish}=radarView(c,origin,yaw,.4,2)
  assert.deepEqual(pt({x:-18,z:12}),[-36,24])
  radarNames(c,pt,yaw,[
    {name:'玩家',...origin},{name:'桥',x:19,z:1},{name:'重叠',x:18,z:2},
    {name:'边缘越界',x:0,z:36},{name:'目的地',x:-23,z:-12}
  ],{x:-23,z:-12})
  finish()
  assert.deepEqual(angles,[-yaw,yaw])
  assert.deepEqual(names,['桥','N'])
})

test('toolbar zoom reverses exactly, locate centres the player, and route preview uses the full trip',()=>{
  class TestMap extends MapSurface{
    render(){}
    pick(){}
  }
  // The tools do not need a browser. Avoid constructing browser event listeners.
  const map=Object.create(TestMap.prototype) as TestMap
  const at={x:21,z:-4}
  let fit=0,clear=0
  const fitTrip=()=>{fit++}
  const call=(action:string)=>map.tool(action,at,fitTrip,()=>{clear++})
  map.zoom=1
  assert.equal(call('zoomIn'),true)
  assert.ok(map.zoom>1)
  assert.equal(call('zoomOut'),true)
  assert.equal(map.zoom,1)
  assert.equal(call('locate'),true)
  assert.deepEqual(map.center,at)
  assert.equal(call('fitTrip'),true)
  assert.equal(call('route'),false)
  assert.equal(clear,0)
  map.previewAt(origin,48,fitTrip)
  map.previewAt(origin,7,fitTrip)
  assert.equal(fit,2)
  assert.deepEqual(map.center,origin)
  assert.equal(map.zoom,2.68)
  for(const width of [268,412,810])for(const k of [.025,.35,1,4,12]){
    const {metres,pixels}=scaleBar(k,width)
    assert.equal(pixels,metres*k)
    assert.ok(pixels<=Math.min(width*.29,105))
  }
})

test('map search sorts names ahead of aliases and equal names by straight-line distance',()=>{
  const row=(name:string,index:number,x:number,terms=''):MapRow=>({
    section:'landmark',index,at:{x,z:0},name,hint:'校区',symbol:'pin',terms
  })
  const rows=[
    row('食堂',0,20,'知味馆'),row('知味馆侧门',1,40),row('知味馆',2,100),row('知味馆',3,90),
    row('北门',4,80),row('地下停车场',5,14,'B1 车库'),
    {...row('蓝色车',6,11,vehicleTerms(true,'bike')),section:'fleet' as const}
  ]
  const found=(text:string)=>searchRows(rows,text,origin).map(r=>r.index)
  assert.deepEqual(found('知味馆'),[3,2,1,0])
  assert.deepEqual(found('Ｂ１ 车库'),[5])
  assert.deepEqual(found('单车 ｂｉｋｅ'),[6])
  assert.deepEqual(found('教学'),[])
  assert.match(vehicleTerms(true,'board'),/滑板/)
  assert.match(vehicleTerms(true,'scooter'),/电动车/)
  assert.doesNotMatch(vehicleTerms(true,'board'),/汽车|自行车/)
  assert.ok(!vehicleTerms(false,'board','长板 滑板').includes('汽车'))
  assert.deepEqual(rows.map(r=>r.index),[0,1,2,3,4,5,6])
  assert.deepEqual(searchTopics(rows).get('服务')?.map(r=>r.index),[5])
  assert.ok(!searchTopics(rows).has('运动'))
})

test('fixed floor plans rotate the cone into building coordinates while camera-relative rooms stay upright',()=>{
  const turns:number[]=[],moves:number[][]=[]
  const noop=()=>{}
  const c={setTransform:noop,fillRect:noop,save:noop,restore:noop,fillText:noop,scale:noop,
    beginPath:noop,moveTo:noop,lineTo:noop,arc:noop,fill:noop,stroke:noop,closePath:noop,
    translate:(x:number,y:number)=>moves.push([x,y]),rotate:(angle:number)=>turns.push(angle)}
  const canvas={width:430,height:430,getContext:()=>c}
  for(const rot of [-1.4,0,.85])for(const heading of [-.7,0,Math.PI/2]){
    const e={x:120,z:25,half:12,rot,kind:'teaching'}
    turns.length=moves.length=0
    floorPlan(canvas,{e,x:3,z:-4},heading,false,{teaching:['教室','自习室']})
    const [dx,dz]=relative(e,e.x+Math.sin(heading),e.z-Math.cos(heading))
    assert.ok(Math.hypot(Math.sin(turns[0])-dx,-Math.cos(turns[0])-dz)<1e-9)
    assert.ok(moves.some(([x,y])=>x===3&&y===-4))
  }
  turns.length=moves.length=0
  indoorPlayer(c as unknown as CanvasRenderingContext2D,107,82)
  assert.equal(turns[0],0)
  assert.deepEqual(moves[0],[107,82])
})
