import {strict as assert} from 'node:assert'
import {test} from 'node:test'
import * as T from 'three'
import {CameraRig} from '../src/client/camera'
import type {City} from '../src/art/city'
import {createPerson} from '../src/art/people/people'
import {Game} from '../src/game'
import {Campus} from '../src/world/campus'
import {axis,yBase,yDeck,yPos,yStalls,yVisit,seats} from '../src/world/dining/yishan'
import {freeChairs,canteenCard,plates,guests,nearbyChair,tablemates} from '../src/activities/dining/tables'
import {dist} from '../src/math'
import {neutral} from '../src/state'
import {servingMesh} from '../src/art/dining/mealTray'

const world=new Campus()
function approach(g:Game,u:number,d:number,upper=false){
  const next={...yPos(u,d),y:yBase+(upper?yDeck:0)}
  assert.equal(world.hit(next.x,next.z,.32,next.y),null)
  Object.assign(g.p,next,{yaw:axis,grounded:true})
  return next
}
function take(g:Game,index:number){
  const t=yStalls[index]
  approach(g,t.u,23.162,t.upper)
  assert.equal(g.action()?.kind,'buffet')
  g.interact()
  assert.ok(g.canteen.carrying)
  assert.equal(g.canteen.dish,plates[index])
}
function share(g:Game,upper=false){
  const leave=approach(g,upper?11.354:8.067,20.445,upper)
  assert.match(g.action()?.label??'',/拼桌/)
  g.interact()
  assert.ok(g.canteen.place)
  const {chair}=g.canteen.place
  assert.ok(tablemates(chair))
  assert.ok(guests.some(s=>s.table===chair.table&&dist(s,chair)>.63))
  assert.equal(g.p.y,leave.y)
  assert.equal(g.p.action,'bench')
  assert.equal(g.action()?.kind,'stand')
  return leave
}
test('the two dining rooms share a nine-stall card, including both lines at Yijiaguan',()=>{
  const g=new Game(world)
  assert.equal(yStalls.length,plates.length)
  assert.equal(canteenCard.length,9)
  for(const [i,stall] of yStalls.entries()){
    const before=g.journal.score
    const duplicate=g.journal.canteen.includes(stall.name)
    take(g,i)
    assert.equal(g.journal.score,before)
    const leave=share(g,!!stall.upper)
    assert.ok(g.canteen.eating)
    assert.equal(g.journal.score-before,duplicate?0:i===9?105:25)
    g.interact()
    assert.equal(g.canteen.order,-1)
    assert.equal(g.p.action,'none')
    assert.equal(dist(g.p,leave),0)
    assert.equal(g.p.y,leave.y)
  }
  assert.deepEqual(g.journal.canteen,canteenCard)
  assert.ok(g.journal.achievements.includes('怡膳堂常客'))
  const before=g.journal.score
  take(g,0);share(g);g.interact()
  assert.equal(g.journal.score,before)
})
test('empty seats, shared seating, leaving, travel and rescue do not duplicate food or awards',()=>{
  const g=new Game(world)
  approach(g,1.573,4.491)
  assert.equal(g.action()?.kind,'diningChair')
  g.interact()
  assert.ok(g.canteen.place&&!g.canteen.eating)
  g.emote()
  assert.equal(g.canteen.place,null)
  g.p.action='none';g.p.motion=0
  take(g,0)
  approach(g,0,-8.5);g.tick(1/60,neutral())
  assert.equal(g.canteen.order,-1)
  assert.deepEqual(g.journal.canteen,[])
  take(g,4);share(g)
  g.tick(1/60,{...neutral(axis),forward:1})
  assert.equal(g.canteen.place,null)
  assert.ok(!world.hit(g.p.x,g.p.z,.29,g.p.y))
  take(g,2);g.rescue()
  assert.equal(g.canteen.order,-1)
  assert.ok(dist(g.p,yVisit)<.17)
  take(g,6);share(g,true)
  assert.ok(g.travel(yVisit,yVisit.yaw))
  assert.equal(g.p.action,'none')
  assert.equal(g.canteen.order,-1)
  assert.deepEqual(g.journal.canteen,['地方风味','玫瑰简餐'])
})
test('seat finder respects storeys and reservations, tray models fit on the shallowest tabletops',()=>{
  const occupied=new Set(guests.map(s=>[s.x,s.y,s.z].join()))
  assert.ok(occupied.size>0)
  for(const chair of freeChairs)assert.ok(!occupied.has([chair.x,chair.y,chair.z].join()))
  for(const [i,t] of seats.entries()){
    assert.ok(freeChairs.some(s=>s.table===i))
    assert.equal(nearbyChair({...yPos(t.u,t.d),y:yBase+(t.upper?yDeck:0)+1.25},world),undefined)
  }
  for(const i of plates.keys()){
    const mesh=servingMesh(i)
    for(let j=0;j<mesh.pos.length;j+=3){
      assert.ok(Math.abs(mesh.pos[j])<.245&&Math.abs(mesh.pos[j+2])<.151)
      assert.ok(mesh.pos[j+1]>=-.001&&mesh.pos[j+1]<.17)
    }
  }
})
test('a seat by a wall gets the unobstructed side of the table on wide and narrow screens',()=>{
  const g=new Game(world),p=g.p
  const camera=new T.PerspectiveCamera(65,1.65,.22,2470)
  const rig=new CameraRig({camera,world} as City,g)
  for(const aspect of [1440/850,390/844])for(const chair of freeChairs){
    camera.aspect=aspect
    Object.assign(p,{x:chair.x,y:chair.y,z:chair.z,yaw:chair.yaw,action:'bench'})
    g.canteen.place={chair,leave:p}
    g.canteen.frame()
    const event=g.events.pop()
    assert.ok(event?.type==='camera')
    rig.snap(event.yaw,event.pitch)
    rig.update(1/60)
    const face=new T.Vector3(p.x,p.y+1.45,p.z).project(camera)
    assert.ok(!rig.hideHero()&&Math.abs(face.x)<.98&&Math.abs(face.y)<.98&&face.z<1,'table '+chair.table)
  }
})
test('the eating motion keeps the elbow below the shoulder from dish to mouth',()=>{
  const actor=createPerson(0,true)
  const hand=actor.rightHand,elbow=hand.parent!,shoulder=elbow.parent!
  const point=new T.Vector3()
  let low=Infinity,high=-Infinity
  for(let j=0;j<180;j++){
    actor.pose('dine',j/60)
    actor.root.updateMatrixWorld(true)
    assert.ok(elbow.getWorldPosition(point).y<shoulder.getWorldPosition(point).y-.169)
    point.set(0,-.074,.012).applyMatrix4(hand.matrixWorld)
    low=Math.min(low,point.y);high=Math.max(high,point.y)
  }
  assert.ok(low<1.24&&high>1.37)
  actor.dispose()
})
