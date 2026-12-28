import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Campus} from '../src/world/campus'
import {Game} from '../src/game'
import {drive} from '../src/simulation/motion'
import {neutral} from '../src/state'
import {dist,clamp,heading} from '../src/math'
import {indoors} from '../src/world/shelter'
import {PLACES} from '../src/world/places'
import {interiorPlan} from '../src/ui/map/indoorMap'
import {base,pingAt,pingLocal,insidePing,pingVisit,pingTables,nRows,laneU,rowD,depth,
  guardU,guardHalf,tableNear,pingYaw,tableWidth,tableLength} from '../src/world/sports/pingHall'

const world=new Campus()
function walk(g:Game,u:number,d:number){
  const p=g.p,b=pingAt(u,d)
  for(let i=0;i<1401;i++){
    const r=dist(p,b),y=p.y
    if(r<.081){p.vx=p.vz=0;return}
    drive(p,{...neutral(heading(p,b)),forward:clamp(r*2,.21,1)},1/60,world,()=>{},false,false)
    assert.ok(Math.abs(y-p.y)<.132&&p.grounded,'突变 '+JSON.stringify([pingLocal(p),p.y-y]))
  }
  assert.fail('球房过道阻挡 '+JSON.stringify({u,d,at:pingLocal(p),level:p.y-base}))
}
test('Xinqiao entrance and both ends of the long aisle are usable on foot',()=>{
  const g=new Game(world)
  assert.deepEqual(PLACES[63],pingVisit)
  g.travel(pingVisit,pingVisit.yaw)
  walk(g,0,4.093)
  assert.ok(insidePing(g.p)&&indoors(g.p))
  assert.ok(interiorPlan(g.p))
  assert.equal(g.summon('bike'),false)
  walk(g,0,depth-1.654)
  assert.ok(insidePing(g.p)&&indoors(g.p))
  assert.equal(g.p.y,base)
  walk(g,0,-5.36)
  assert.ok(!insidePing(g.p)&&!interiorPlan(g.p))
  walk(g,0,18)
  g.rescue();assert.ok(dist(g.p,pingVisit)<.3)
})
test('each side of every table is accessible through a gap in the barriers',()=>{
  assert.equal(pingTables.length,26)
  const g=new Game(world)
  g.travel(pingVisit,pingYaw);walk(g,0,4.938)
  for(let row=0;row<nRows;row++){
    const d=rowD(row),gap=d-guardHalf-.946
    walk(g,0,gap)
    for(const s of [-1,1]){
      const x=laneU*s
      const table=tableNear({u:x,d}),leg=pingAt(x-.079,d),guard=pingAt(guardU*s,d)
      assert.equal(table.no,2*row+(s<0?1:2))
      assert.equal(world.hit(leg.x,leg.z,.32)?.tag,'乒乓球台')
      assert.equal(world.hit(guard.x,guard.z,.32)?.tag,'挡球板')
      assert.ok(tableWidth/2<guardHalf)
      for(const k of [-1,1]){
        const u=x+k*(tableLength/2+.822)*s
        walk(g,u,gap);walk(g,u,d);walk(g,u,gap)
      }
      walk(g,0,gap)
    }
  }
})
test('the real openings stay clear of the roof volumes and exclude vehicles',()=>{
  const door=pingAt(0,.19)
  assert.equal(world.hit(door.x,door.z,.32),null)
  assert.equal(world.hit(door.x,door.z,.42)?.tag,'球房步行入口')
  for(const d of [3,14,43,68,83]){
    const p=pingAt(0,d)
    assert.equal(world.hit(p.x,p.z,.32),null)
    assert.equal(insidePing({...p,y:base+10}),false)
  }
})
