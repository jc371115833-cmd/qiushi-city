import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Campus,buildings,roads} from '../src/world/campus'
import {Game} from '../src/game'
import {gatesAt} from '../src/world/streets/entries'
import {blocksLine,enclosure,openings,panels,wallLines,hillEntry} from '../src/world/streets/perimeter'
import {groundY} from '../src/world/relief'
import {Navigator} from '../src/navigation/navigation'
import {type V2,vec,dist,distance,heading,line,move,inPoly} from '../src/math'
import {PLACES} from '../src/world/places'
import {sites} from '../src/world/survey'
import {drive} from '../src/simulation/motion'
import {neutral,spawnPlayer} from '../src/state'
const world=new Campus()
const nav=new Navigator(world)
const inside=(p:V2)=>inPoly(p.x,p.z,enclosure)
test('every fence bay has solid geometry, with only the gate throats open',()=>{
  assert.equal(openings.length,7)
  assert.ok(wallLines.reduce((sum,[a,b])=>sum+distance(a,b),0)>4100)
  for(const {a,b} of panels){
    const steps=Math.ceil(distance(a,b)/.27)
    for(let i=0;i<=steps;i++){
      const [x,z]=line(a,b,i/steps)
      assert.ok(world.hit(x,z,.14,groundY(x,z)+1.18),String([x,z]))
    }
  }
  for(const [i,q] of PLACES.entries()){
    const path=nav.path(PLACES[0],q)
    assert.ok(dist(path.at(-1)!,q)<.025,q.name)
    assert.ok(!path.some((v,k)=>k>0&&blocksLine(path[k-1],v)),i+' '+q.name)
  }
  for(const road of roads)for(let j=1;j<road.p.length;j++)
    assert.ok(!blocksLine(vec(road.p[j-1]),vec(road.p[j])),road.id+' '+road.name)
  for(const b of buildings)for(let j=0;j<b.p.length;j++)
    assert.ok(!blocksLine(vec(b.p[j]),vec(b.p[(j+1)%b.p.length])),b.id+' '+b.name)
})
test('bidirectional gate approaches stay short and cross within the designated opening',()=>{
  const probes:[string,V2,V2][]=[
    ...gatesAt.map((t):[string,V2,V2]=>[t.name,vec(t.pos(0,-19)),vec(t.pos(0,18))]),
    ['正大门',{x:0,z:-18},{x:0,z:21}],
    ['求是小路',{x:94.2,z:-721.1},sites.trailHead]
  ]
  for(const [name,a,b] of probes){
    assert.ok(inside(a)&&!inside(b),name)
    for(const [u,v] of [[a,b],[b,a]]){
      const path=nav.path(u,v)
      assert.ok(dist(path.at(-1)!,v)<.07,name)
      assert.ok(!path.some((p,i)=>i&&blocksLine(path[i-1],p)),name)
      assert.ok(path.slice(1).reduce((sum,p,i)=>sum+dist(p,path[i]),0)<dist(u,v)+9,name)
    }
  }
  for(const [x,z] of hillEntry.posts)assert.ok(world.hit(x,z,.1,groundY(x,z)+.93))
})
test('on foot and on a scooter every gate is usable in both directions',()=>{
  for(const {name,a,b} of openings){
    const at=vec(line(a,b,.5)),yaw=heading(vec(a),vec(b))+Math.PI/2
    const r=name==='求是小路'?2.33:5.42
    for(const k of [1,-1])for(const mounted of [false,true]){
      if(mounted&&name==='求是小路')continue
      const start=move(at,yaw,r*k),angle=heading(start,at)
      const p=Object.assign(spawnPlayer(),start,{y:groundY(start.x,start.z),yaw:angle})
      if(mounted)p.ride={kind:'scooter',...start,yaw:angle}
      for(let i=0;i<180&&inside(p)===inside(start);i++)
        drive(p,{...neutral(angle),forward:1},1/60,world,()=>{},false,false)
      assert.notEqual(inside(p),inside(start),name+' '+k+' '+mounted)
    }
  }
})
test('a boost, a low gravity jump, swapping vehicles and dismounting cannot bypass perimeter rails',()=>{
  let samples=0
  for(const [a,b] of wallLines){
    if(distance(a,b)<15)continue
    const at=vec(line(a,b,.57)),yaw=heading(vec(a),vec(b))+Math.PI/2
    for(const k of [1,-1]){
      const start=move(at,yaw,4.31*k),angle=heading(start,at)
      if(world.hit(start.x,start.z,1.91)||start.x>840||start.x< -440)continue
      if(inside(start)===inside(move(at,yaw,-4.31*k)))continue
      for(const mounted of [true,false]){
        const p=Object.assign(spawnPlayer(),start,{yaw:angle,y:groundY(start.x,start.z)})
        if(mounted){p.ride={kind:'coupe',...start,yaw:angle};p.vx=45*Math.sin(angle);p.vz=-45*Math.cos(angle)}
        for(let i=0;i<22;i++){
          drive(p,{...neutral(angle),forward:1,fast:true,jump:i===0},1/20,world,()=>{},true,true)
          assert.equal(inside(p),inside(start),JSON.stringify([at,k,mounted]))
        }
      }
      samples++
    }
  }
  assert.ok(samples>40,String(samples))
  const g=new Game(world)
  g.travel({x:124,z:6.92},0)
  assert.ok(inside(g.p))
  for(const kind of ['scooter','coupe','shuttle','board'] as const){
    assert.ok(g.summon(kind,false,g.p,Math.PI/2))
    assert.ok(inside(g.p))
    g.toggleRide()
    assert.ok(inside(g.p))
  }
})

test('Laohe gate keeps both walking directions free and blocks a motor crossing',()=>{
  const {pos}=hillEntry
  for(const side of [1,-1]){
    const a=vec(pos(0,side*2.64)),b=vec(pos(0,side*-2.39))
    assert.equal(nav.clear(a,b,.607),true)
    assert.equal(nav.clear(a,b,.748),false)
    for(const kind of ['coupe','patrol','van','shuttle'] as const){
      const yaw=heading(a,b)
      const p=Object.assign(spawnPlayer(),a,{yaw,y:groundY(a.x,a.z)})
      p.ride={...a,yaw,kind}
      for(let i=0;i<78;i++)drive(p,{...neutral(yaw),forward:1},1/60,world,()=>{},false,false)
      assert.equal(inside(a),inside(p),kind)
    }
  }
})

import {gateBedTrees,sideTurnstiles,curbFlowerBoxes,eastGatePath} from '../src/world/streets/mainEntrance'
import {chain} from '../src/math'
test('both sidewalks around the cedar lead through the turnstiles and leave motor traffic its side lanes',()=>{
  for(const sign of [-1,1]){
    for(let j=1;j<sideTurnstiles.length;j++){
      const x=sign*(sideTurnstiles[j-1]+sideTurnstiles[j])*.5
      for(let z=-4;z<26;z+=.19)assert.equal(world.hit(x,z,.32),null,JSON.stringify([x,z]))
      assert.equal(world.hit(x,-1.179,.46)?.tag,'人行通道')
      const p=Object.assign(spawnPlayer(),{x,z:24.9,yaw:0})
      for(let i=0;i<530;i++)drive(p,{...neutral(0),forward:1},1/60,world,()=>{},false,false)
      assert.ok(p.z< -4&&inside(p))
    }
    for(let z=-11;z<=36;z+=.4)assert.equal(world.hit(sign*21.436,z,1.21),null,JSON.stringify([sign,z]))
    const e={x:sign*12.743,z:31.769},q={x:0,z:12.23}
    const route=nav.path(e,q)
    assert.ok(route.length>1&&dist(route.at(-1)!,q)<.45)
  }
  for(const {x,z} of curbFlowerBoxes)assert.equal(world.hit(x,z,.116)?.tag,'花箱')
  for(const {x,z} of chain(eastGatePath,.214,.03))assert.equal(world.hit(x,z,.425),null,JSON.stringify([x,z]))
  for(const [x,z] of gateBedTrees)assert.ok(world.trees.some(t=>t.x===x&&t.z===z))
})
