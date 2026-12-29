import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {neutral} from '../src/state'
import {Campus} from '../src/world/campus'
import {studyCourses,studyDesks} from '../src/world/buildings/studyDesks'
import {roomSeats,studyWings,wingAt} from '../src/world/buildings/studyWings'
import {insideStudy,studyHalls,studyPoint,type StudyHall} from '../src/world/buildings/studyHalls'
import {interiorPlan} from '../src/ui/map/indoorMap'

const world=new Campus()
function place(g:Game,h:StudyHall,level:number,u:number,d:number){
  const pose={...studyPoint(h,u,d),y:h.datum+h.levels[level-1],yaw:.31}
  assert.equal(world.hit(pose.x,pose.z,.32,pose.y),null)
  Object.assign(g.p,pose,{grounded:true})
  return pose
}
for(const h of studyHalls){
  test('hall '+h.no+' every classroom and reading desk faces the board and restores a clear aisle',()=>{
    const g=new Game(world),p=g.p
    for(const level of [1,2,3,4])for(const [index,seat] of studyDesks.entries()){
      const start=place(g,h,level,seat.u,seat.d-1.13)
      const course=seat.study?'自习':studyCourses[h.no][level-1]
      const action=g.action()
      assert.equal(action?.kind,'studySeat')
      assert.equal(action.ref,index)
      assert.ok(action.label.includes(course))
      g.events=[]
      g.interact()
      assert.ok(g.events.some(e=>e.type==='toast'&&e.title.includes(course)))
      g.tick(1/60,neutral())
      assert.ok(g.studying)
      assert.equal(g.action()?.kind,'stand')
      assert.deepEqual({x:p.x,z:p.z},studyPoint(h,seat.u,seat.d-.45))
      assert.equal(p.y,start.y)
      assert.equal(p.yaw,-h.yaw)
      g.interact()
      assert.equal(g.studying,false)
      assert.deepEqual({x:p.x,y:p.y,z:p.z,yaw:p.yaw},start)
    }
  })
  test('hall '+h.no+' maps reflect the floor, stair directions and entrance',()=>{
    const g=new Game(world)
    for(const level of [1,2,3,4]){
      const p=place(g,h,level,-3.53,4.35)
      const plan=interiorPlan(p)
      assert.ok(plan)
      assert.equal(plan.level,level)
      assert.equal(plan.height,h.levels[level-1])
      assert.equal(plan.doors.length,level===1?1:0)
      const labels=plan.spots.map(([name])=>name)
      assert.equal(labels.includes('上'),level<4)
      assert.equal(labels.includes('下'),level>1)
      assert.ok(labels.includes('课')&&labels.includes('习'))
      const q=plan.f.toLocal(p.x,p.z)
      assert.ok(Math.abs(q.u+3.53)<.001&&Math.abs(q.d+4.35)<.001)
    }
  })
  test('hall '+h.no+' wing desks, labs and study lounge share the floor plan and accessible seats',()=>{
    const g=new Game(world)
    for(const level of [1,2,3,4]){
      const seats=roomSeats(h.no,level)
      for(const r of studyWings(h.no,level)){
        const p=place(g,h,level,r.u,3.27),map=interiorPlan(p)
        assert.equal(g.action(),null)
        assert.ok(map?.spots.some(([label,x])=>x===r.u&&label===(r.kind==='lab'?'实':r.kind==='study'?'习':'课')))
      }
      for(const [index,seat] of seats.entries()){
        if(index<studyDesks.length)continue
        const room=wingAt(h.no,level,seat.u)
        const from=place(g,h,level,seat.u,seat.d-1.13)
        assert.equal(g.action()?.ref,index)
        g.interact()
        assert.ok(g.studying)
        assert.ok(g.events.some(e=>e.type==='toast'&&e.title.includes(room?.title??'智慧自习室')))
        g.events=[]
        g.interact()
        assert.equal(g.studying,false)
        assert.equal(g.p.x,from.x)
        assert.equal(g.p.z,from.z)
      }
    }
  })
  test('hall '+h.no+' doorways, movement, rescue and active jobs respect seating boundaries',()=>{
    const g=new Game(world)
    place(g,h,2,-4.58,3.35)
    assert.equal(g.action(),null)
    place(g,h,2,-3.53,4.35)
    g.p.grounded=false
    assert.equal(g.action(),null)
    g.p.grounded=true
    g.interact()
    assert.ok(g.studying)
    g.tick(1/60,{...neutral(-h.yaw),forward:1})
    assert.equal(g.studying,false)
    assert.equal(world.hit(g.p.x,g.p.z,.32,g.p.y),null)
    place(g,h,4,3.53,4.35)
    g.interact()
    assert.ok(g.studying)
    g.rescue()
    assert.equal(g.studying,false)
    assert.equal(insideStudy(g.p),undefined)
    assert.ok(g.start('morning'))
    place(g,h,1,3.53,4.35)
    assert.notEqual(g.action()?.kind,'studySeat')
  })
}
