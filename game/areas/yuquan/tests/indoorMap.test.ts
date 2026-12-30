import assert from 'node:assert/strict'
import test from 'node:test'
import {Game} from '../src/game'
import {atLift} from '../src/navigation/roomRoute'
import {drawInterior,interiorPlan} from '../src/ui/map/indoorMap'
import {flights,floors,levels,libPoint} from '../src/world/buildings/library'
import {studyHalls,studyPoint} from '../src/world/buildings/studyHalls'
import {Campus} from '../src/world/campus'
import {padY} from '../src/world/grades'

const world=new Campus()

// Use real floors, walls and furniture. Only the drawing surface is a stub.
function badges(g:Game,yaw:number){
  const texts:string[]=[],turns:number[]=[]
  let depth=0
  const noop=()=>{}
  const c={
    save(){depth++},restore(){assert.ok(--depth>=0)},
    fillText(text:string){texts.push(text)},rotate(angle:number){turns.push(angle)},
    beginPath:noop,lineTo:noop,moveTo:noop,closePath:noop,stroke:noop,fill:noop,
    fillRect:noop,strokeRect:noop,rect:noop,translate:noop,scale:noop,clip:noop,arc:noop,
  } as unknown as CanvasRenderingContext2D
  assert.equal(drawInterior(c,g,yaw,0),true)
  assert.equal(depth,0)
  assert.ok(turns.some(angle=>Math.abs(angle)>.01))
  assert.equal(turns.at(-1),0,'相对视角旋转的平面图应保持玩家箭头朝上')
  return texts
}

test('教一至教四各层保留教室、自习区、楼梯和一层出口',()=>{
  const g=new Game(world)
  for(const hall of studyHalls)for(const [i,height] of hall.levels.entries()){
    Object.assign(g.p,studyPoint(hall,0,4),{y:hall.datum+height,grounded:true})
    const plan=interiorPlan(g.p)
    assert.ok(plan)
    assert.equal(plan.level,i+1)
    assert.equal(plan.doors.length,i===0?1:0)
    const stairs=hall.flights.filter(s=>s.top===plan.level||s.bottom===plan.level)
    assert.equal(plan.steps?.length,stairs.length)
    const tags=badges(g,.86)
    assert.ok(tags.includes((i+1)+'F')&&tags.includes('课')&&tags.includes('习'))
  }
})

test('图书馆五层均有电梯标记，两侧楼梯按当前层标上下行',()=>{
  const g=new Game(world)
  for(const floor of floors){
    function at(u:number,d:number){
      const p=libPoint(u,d)
      Object.assign(g.p,p,{y:padY(p.x,p.z)+levels[floor],grounded:true})
      assert.equal(g.books.level,floor)
      return badges(g,.7)
    }
    // Stand beside each feature, outside the central player icon.
    const lift=atLift(floor)
    assert.ok(at(lift.u+4,lift.d).includes('电'))
    for(const s of flights){
      if(!s.bottom||s.top!==floor&&s.bottom!==floor)continue
      assert.ok(at(s.u+4,(s.from+s.to)/2).includes(s.bottom===floor?'上':'下'))
    }
  }
})
