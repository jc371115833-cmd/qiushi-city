import {FlightSuit} from '../../../engine/flight/flightSuit'
import {flightHost} from '../src/simulation/flightSuit'
import {strict as assert} from 'node:assert'
import {test} from 'node:test'
import {Game} from '../src/game'
import {neutral} from '../src/state'
import {Campus} from '../src/world/campus'
import {createPerson} from '../src/art/people/people'

const campus=new Campus()
function scene(distance:number,world=campus){
  const g=new Game(world),p=g.p
  for(const n of g.crowd.peers)n.x+=200
  const student=g.crowd.peers.find(n=>!n.npc&&!n.running)!
  Object.assign(student,{x:p.x,z:p.z-distance,route:[]})
  const step=(frames:number)=>{for(let i=0;i<frames;i++)g.tick(1/60,neutral())}
  return {g,p,student,step}
}

test('玉泉投掷蓄力可以继续，挥拳、悬空、穿甲和驾驶时不可投掷',()=>{
  const {g,p}=scene(.93)
  assert.ok(g.canThrowPlane)
  g.park.charge=.6
  assert.ok(g.canThrowPlane&&!g.canGesture)
  g.park.charge=0
  assert.ok(g.perform('punch',0)&&!g.canThrowPlane)
  g.interaction.cancel()
  p.grounded=false
  assert.ok(!g.canThrowPlane)
  p.grounded=true
  g.suit=new FlightSuit(flightHost(g))
  g.suit.toggle()
  assert.ok(g.suit.active&&!g.canThrowPlane)
  g.suit.reset()
  assert.ok(g.summon('bike')&&!g.canThrowPlane)
})

test('玉泉挥手有回应，近身挥拳只判定一次，路人随后恢复',()=>{
  const {g,student,step}=scene(.93)
  assert.ok(g.perform('wave',0))
  step(17)
  assert.equal(student.reaction?.kind,'wave')
  assert.ok(g.perform('punch',0))
  assert.ok(!g.perform('kick',0))
  step(35)
  assert.equal(student.reaction?.kind,'fall')
  assert.equal(student.reaction.impact?.apex,0)
  assert.equal(g.events.filter(e=>e.type==='bubble'&&e.text==='哎哟！').length,1)
  step(40)
  assert.equal(student.reaction?.kind,'fall')
  step(225)
  assert.equal(student.reaction,undefined)
  assert.equal(g.interaction.action,null)
})

test('玉泉普通行人起身后短跑避让，任务人物留在原位',()=>{
  for(const fixed of [true,false]){
    const {g,p,student,step}=scene(.93)
    const {x,z}=student
    student.npc=fixed
    student.route=[{x,z:z-8}]
    student.leg=0
    assert.ok(g.perform('punch',0))
    step(24)
    assert.ok(student.reaction)
    for(let i=0;i<300&&student.reaction;i++)step(1)
    assert.equal(student.panic>0,!fixed)
    step(32)
    if(fixed)assert.deepEqual([student.x,student.z],[x,z])
    else assert.ok(Math.hypot(student.x-p.x,student.z-p.z)>2)
    step(32)
    assert.equal(student.panic,0)
  }
})

test('飞踢在地面推进后判定，重新旅行不保留动作和惯性',()=>{
  const {g,p,student,step}=scene(2.05)
  const start=p.z
  assert.ok(g.perform('kick',0))
  step(29)
  assert.ok(p.z<start-.8)
  assert.equal(student.reaction?.kind,'fall')
  assert.ok(g.travel({x:0,z:16}))
  assert.equal(g.interaction.action,null)
  assert.equal(p.vz,0)
  step(105)
  assert.equal(student.reaction?.kind,'fall')
  step(165)
  assert.equal(student.reaction,undefined)
  p.grounded=false
  assert.ok(!g.perform('kick',0))
})

test('飞踢不会穿墙移动或隔墙命中',()=>{
  const {g,p,student,step}=scene(1.8,new Campus())
  const z=p.z-.75
  g.world.solid([[-1,z],[4,z],[4,z-.1],[-1,z-.1]],3,'测试墙')
  assert.ok(g.perform('kick',0))
  assert.equal(g.interaction.action?.target,null)
  step(40)
  assert.ok(p.z>z)
  assert.equal(student.reaction,undefined)
})

test('挥手和打空不计入追逐，连续命中后出动，免打扰与清除热度会中断累计',()=>{
  const {g,student,step}=scene(.91)
  student.npc=true // A stationary quest giver stays in reach after recoil.
  const swing=(yaw=0)=>{
    assert.ok(g.perform('punch',yaw))
    step(42)
  }
  assert.ok(g.perform('wave',0))
  step(18)
  swing(Math.PI)
  swing()
  assert.equal(g.heat,0)
  g.friendly=true
  swing();swing()
  g.friendly=false
  swing()
  assert.equal(g.heat,0)
  g.clearHeat()
  swing()
  assert.equal(g.heat,0)
  assert.ok(g.perform('kick',0))
  step(30)
  assert.equal(g.heatLevel,1)
  assert.equal(g.crowd.police.length,1)
})

test('轻量造型的挥手、挥拳、飞踢及受击姿态均有有效的骨骼变换',()=>{
  const actor=createPerson(0,true)
  for(const mode of ['wave','punch','kick','hit','idle'] as const){
    actor.pose(mode,.245)
    actor.root.updateMatrixWorld(true)
    for(const bone of actor.body.skeleton.bones)assert.ok(bone.matrixWorld.elements.every(Number.isFinite))
  }
  actor.dispose()
})
