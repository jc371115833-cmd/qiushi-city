import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {LabelField,Projection,localPoint} from '../ui/map/projection'
import {matches,type MapRow} from '../ui/map/directory'

test('the rotated mobile canvas and a native desktop canvas pick the same world coordinates',()=>{
  const desktop=localPoint({clientX:131,clientY:98},{left:30,top:12,right:590},false)
  const rotated=localPoint({clientX:250,clientY:202},{left:9,top:101,right:336},true)
  assert.deepEqual(desktop,{x:101,y:86})
  assert.deepEqual(rotated,desktop)
  const projection=new Projection({x:72,z:-300},.25,290,164)
  assert.deepEqual(projection.unproject(rotated),{x:-684,z:-612})
  assert.deepEqual(projection.project(projection.unproject(rotated)),[101,86])
})

test('zoom preserves the point under the wheel or stationary finger at every scale',()=>{
  const origin=new Projection({x:42,z:3},.41,390,264)
  for(const pixel of [{x:43,y:126},{x:390,y:264},{x:753,y:19}]){
    const point=origin.unproject(pixel)
    for(const ratio of [.42,.77,1,1.6,11.5]){
      const next=new Projection(origin.anchored(pixel,ratio),.41*ratio,390,264)
      const [x,y]=next.project(point)
      assert.ok(Math.hypot(x-pixel.x,y-pixel.y)<1e-9)
    }
  }
})

test('labels avoid controls and other markers. A hidden label cannot intercept a tap',()=>{
  const field=new LabelField<number>(200,100)
  field.avoid(90,64,16,10)
  const first=field.place(0,90,50,20)
  assert.ok(first)
  assert.equal(first.y,36)
  assert.equal(field.pick(first.x,first.y),0)
  assert.equal(field.pick(90,64),undefined)
  assert.equal(field.place(1,90,50,20),undefined)
  const second=field.place(1,112,50,20)
  assert.ok(second)
  assert.notEqual(second.x,first.x)
  assert.equal(field.pick(second.x,second.y),1)
  assert.equal(field.place(2,90,50,150),undefined)
  assert.equal(field.pick(first.x,first.y),0)
})

test('room aliases, user whitespace and full-width input are searchable',()=>{
  const room:MapRow={section:'building',index:1,name:'智海楼 · 图书馆侧门',at:{x:1,z:1},hint:'无人艇工坊',symbol:'gate',terms:'A-2'}
  assert.ok(matches(room,' 图书馆   智海 '))
  assert.ok(matches(room,'无人艇 Ａ２'))
  assert.ok(!matches(room,'无人艇 咖啡'))
})
