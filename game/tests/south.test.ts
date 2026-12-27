import {padY,abovePad} from '../src/world/grades'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Campus} from '../src/world/campus'
import {dist,heading,vec,inPoly,type V2} from '../src/math'
import {entryCao,caoStairs} from '../src/world/buildings/cao'
import {checkLanes,xiaoqiao,xinqiao} from '../src/world/streets/bridges'
import {southGate} from '../src/world/streets/south'
import {westGate} from '../src/world/streets/west'
import {enclosure} from '../src/world/streets/perimeter'
import {spawnPlayer,neutral,type Ride} from '../src/state'
import {Navigator} from '../src/navigation/navigation'
import {drive} from '../src/simulation/motion'

const world=new Campus(),nav=new Navigator(world)
const inside=(p:V2)=>inPoly(p.x,p.z,enclosure)
function run(a:V2,b:V2,kind?:Ride['kind'],n=146){
  const yaw=heading(a,b),p=Object.assign(spawnPlayer(),a,{yaw,y:padY(a.x,a.z)})
  if(kind)p.ride={kind,yaw,...a}
  const heights=new Set<number>()
  for(let i=0;i<n;i++){
    drive(p,{...neutral(yaw),forward:1},1/60,world,()=>{},false,false)
    heights.add(+abovePad(p).toFixed(5))
  }
  return {p,heights}
}
test('both Cao entrance staircases lead to the landing without jumping',()=>{
  for(const side of [-1,1]){
    const {spot,w}=entryCao
    const from=spot(w/2+side*6.783,11.221),to=spot(w/2+side*6.783,.672)
    const {p,heights}=run(from,to,undefined,118)
    assert.ok(heights.size>=12,String([...heights]))
    assert.ok(caoStairs(p.x,p.z)>=2&&abovePad(p)>=1.99)
  }
})
for(const gate of [southGate,westGate,xiaoqiao])test(gate.name+' is bidirectional for walkers and bikes. Car routes go around',()=>{
  for(const side of [-1,1]){
    const start=vec(gate.pos(0,side*7.96)),finish=vec(gate.pos(0,side*-8.31))
    for(const kind of [undefined,'bike','board','scooter'] as const){
      const {p}=run(start,finish,kind)
      assert.notEqual(inside(p),inside(start),kind)
    }
    for(const kind of ['coupe','shuttle','van','patrol'] as const){
      const {p}=run(start,finish,kind)
      assert.equal(inside(p),inside(start),kind+' '+side)
    }
    const len=(a:V2[])=>a.slice(1).reduce((n,p,i)=>n+dist(a[i],p),0)
    assert.ok(len(nav.path(start,finish))<20)
    assert.ok(len(nav.path(start,finish,false))>250)
  }
})

test('Both lanes on Xinqiao connect Yugu Road and Shuren Road. Walkers can use the separate covered aisle',()=>{
  for(const side of [-1,1]){
    for(const kind of ['coupe','shuttle','patrol','van'] as const){
      const x=side===1?2.105:-.026
      const start=vec(xinqiao.pos(x,side*8.763)),goal=vec(xinqiao.pos(x,-side*9.1))
      const {p}=run(start,goal,kind)
      assert.notEqual(inside(p),inside(start),kind+' '+side)
    }
    for(let i=1;i<checkLanes.length;i++){
      const x=(checkLanes[i-1]+checkLanes[i])/2
      const a=vec(xinqiao.pos(x,side*5.03))
      const {p}=run(a,vec(xinqiao.pos(x,-side*5.03)))
      assert.notEqual(inside(p),inside(a),'separate aisle '+i+' side '+side)
      for(let d=-4.8;d<=4.8;d+=.117)assert.equal(world.hit(...xinqiao.pos(x,d),.398)?.tag,undefined)
    }
    const p0=vec(xiaoqiao.pos(0,side*28.75)),p1=vec(xiaoqiao.pos(0,-side*28.65))
    const car=nav.path(p0,p1,false)
    assert.ok(car.some(q=>dist(q,xinqiao.anchor)<2.26))
    assert.ok(car.every(q=>!world.hit(q.x,q.z,.967)))
    const walk=nav.path(p0,p1)
    assert.ok(walk.slice(1).reduce((sum,q,i)=>sum+dist(walk[i],q),0)<67)
  }
})
