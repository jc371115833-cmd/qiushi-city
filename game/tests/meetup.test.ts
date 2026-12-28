import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Meetup,meetingFriend,meetupJob} from '../src/activities/study/meetup'
import {HighFive} from '../src/activities/study/highFive'
import {createPerson} from '../src/art/people/people'
import {Game} from '../src/game'
import {dist,PI} from '../src/math'
import {neutral} from '../src/state'
import {Campus} from '../src/world/campus'
import {works as f,worksBase} from '../src/world/buildings/instrumentWorks'
import {worksDeck,worksFloor} from '../src/world/buildings/worksStair'

const campus=new Campus()
function accept(){
  const g=new Game(campus)
  assert.ok(g.start('meetup'))
  while(g.active!.countdown)g.tick(1/60,neutral())
  return g
}
function arrive(level=0){
  const g=accept(),p=g.p
  g.toggleRide()
  g.active!.index=2
  Object.assign(p,f.spot(1.52,1.05),{y:worksBase+worksDeck(level)})
  g.tick(1/60,neutral())
  return g
}

test('the phone shares a route for ten seconds and quiet periods leave no route or target',()=>{
  const g=accept(),m=g.active!.meetup!
  assert.equal(g.target,null)
  assert.equal(g.route.length,0)
  g.interact()
  assert.ok(g.route.length>1)
  assert.deepEqual(g.target,meetupJob.goals[0])
  assert.equal(m.calls,1)
  assert.equal(m.call(),false)
  assert.notEqual(m.hint(g.p),m.hint(meetupJob.goals[0]))
  for(let i=0;i<599;i++)g.tick(1/60,neutral())
  assert.ok(m.shared)
  for(let i=0;i<2;i++)g.tick(1/60,neutral())
  assert.ok(!m.shared)
  assert.equal(g.target,null)
  assert.equal(g.route.length,0)
  g.interact()
  assert.equal(m.calls,2)
  g.abort()
  assert.equal(g.route.length,0)
  assert.equal(g.active,null)
  assert.equal(g.journal.jobs.meetup,undefined)
})
test('standing below room 302 or jumping past its balcony cannot trigger the ending',()=>{
  const g=arrive(),p=g.p,m=g.active!.meetup!
  Object.assign(p,meetupJob.goals[2])
  for(const level of [0,1]){
    p.y=worksBase+worksDeck(level)
    assert.ok(!m.found(p))
    assert.equal(g.action()?.ref,2)
  }
  p.y=meetingFriend.y;p.grounded=false
  assert.ok(!m.found(p))
  m.step(p,2,.1)
  assert.equal(m.regroup().y,worksBase+worksDeck(0))
  p.grounded=true
  assert.equal(g.action()?.ref,3)
  g.interact()
  const elapsed=g.active!.elapsed
  assert.ok(m.greeting)
  assert.ok(!g.action()&&g.lockedIn)
  assert.equal(g.summon('scooter'),false)
  g.rescue();g.emote();g.interact()
  for(let i=0;i<123;i++)g.tick(1/60,g.active?{...neutral(),x:1,jump:true,forward:1}:neutral())
  assert.equal(g.events.filter(e=>e.type==='sfx'&&e.name==='clap').length,1)
  assert.equal(g.events.filter(e=>e.type==='result').length,1)
  assert.equal(g.journal.jobs.meetup?.time,elapsed)
  assert.equal(g.p.y,meetingFriend.y)
  assert.ok(!g.active&&!g.lockedIn&&dist(g.p,m.greeting.mark)<.001)
})
test('stair aid can be disengaged, rejoined on every flight and recovered at a reached landing',()=>{
  for(const level of [0,1,2]){
    const g=arrive(level),p=g.p,m=g.active!.meetup!
    const start=p.y
    g.interact()
    assert.ok(m.guiding)
    g.tick(1/60,{...neutral(),x:1})
    assert.ok(!m.guiding)
    g.interact()
    const c={...neutral(),forward:1,fast:true}
    for(let i=0;i<45;i++)g.tick(1/60,c)
    g.rescue()
    assert.ok(!m.guiding&&dist(p,f.spot(1.517,1.051))<.015)
    assert.equal(p.y,start)
    g.interact()
    for(let i=0;i<960&&!m.found(p);i++)g.tick(1/60,c)
    assert.ok(m.found(p))
  }
  for(const u of [-3.19,-.972])for(const level of [0,1]){
    const g=arrive(level),p=g.p,m=new Meetup()
    const v=f.spot(u,-1.892)
    Object.assign(p,v,{y:worksBase+worksFloor(v.x,v.z,worksDeck(level+1)-.02)})
    g.active!.meetup=m
    m.toggle(p)
    const c={...neutral(),forward:1}
    for(let i=0;i<1050&&!m.found(p);i++)g.tick(1/60,c)
    assert.ok(m.found(p))
  }
})
test('the two skinned palms actually meet above the railing on the impact frame',()=>{
  const p=arrive(2).p
  Object.assign(p,meetupJob.goals[2])
  const scene=new HighFive(p,meetingFriend)
  for(let i=0;i<60&&scene.step(p,1/60)!=='clap';i++){}
  const palms=[true,false].map(hero=>{
    const model=createPerson(hero?0:1,hero),pt=hero?p:meetingFriend
    model.root.position.set(pt.x,pt.y+.076,pt.z)
    model.root.rotation.y=hero?PI-p.yaw:-PI/2
    model.pose('five',1,scene.extension)
    const hand=model.root.getObjectByName(hero?'Hand.R':'Hand.L')!
    const palm=hand.localToWorld(new Vector3(hero?.025:-.025,-.048,.003))
    const fingers=hand.localToWorld(new Vector3(0,-.123,0))
    assert.ok(fingers.y>palm.y+.061)
    assert.ok(palm.distanceTo(new Vector3().copy(scene.impact))<.01)
    model.dispose()
    return palm
  })
  assert.ok(palms[0].distanceTo(palms[1])<.007)
})
