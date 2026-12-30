import assert from 'node:assert/strict'
import {entrance,ground,passable,places,race,rentals,roads,rooms,walks,type Point} from '../src/campus'
import {clear,route} from '../src/route'

function check(line:Point[],bike:boolean,name:string){
  assert.ok(line.length>=2,name+' 缺少路径')
  for(let i=1;i<line.length;i++){
    assert.ok(clear(line[i-1],line[i],bike),name+' 第 '+i+' 段受阻')
  }
}

for(const [index,line] of [...roads,...walks].entries()){
  const bike=index<roads.length
  check(line.map(([x,z])=>({x,z})),bike,(bike?'车道 ':'步道 ')+(bike?index:index-roads.length))
}
check(race,true,'骑上月轮山')
for(const stop of [...places,...rentals,...race]){
  assert.ok(passable(stop.x,stop.z,.57,true)&&Number.isFinite(ground(stop.x,stop.z)),JSON.stringify(stop))
}
const doors=rooms.map(b=>entrance(b.room!))
for(const bike of [false,true]){
  const targets=[...places,...doors.map(p=>bike&&p.cycleEnd||p)]
  let count=0
  for(const from of places)for(const to of targets){
    const name=from.name+' → '+to.name
    const path=route(from,to,bike)
    check(path,bike,name)
    assert.equal(path[0],from,name+' 起点错误')
    assert.equal(path.at(-1),to,name+' 终点错误')
    count++
  }
  console.log('之江'+(bike?'骑行':'步行')+'路线通过 '+count+' 条')
}
console.log('之江通过 | 车道 '+roads.length+' · 步道 '+walks.length+' · 快旅 '+places.length+
  ' · 入口 '+rooms.length+' · 骑行车位 '+rentals.length+' · 上山路标 '+(race.length-1))
