import test from 'node:test'
import assert from 'node:assert/strict'
import {Campus} from '../src/world/campus'
import {Game} from '../src/game'
import {abovePad,padY} from '../src/world/grades'
import {groundY} from '../src/world/relief'
import {localScience,scienceSpot,sciencePoint,atHall,insideScience,seatRows,seats,stageY,terrace,rowY,rowR,arcD,frontStairs,sideStairs,leftSteps} from '../src/world/buildings/scienceHall'
import {neutral} from '../src/state'
import {dist,heading,type Point} from '../src/math'
import {drive} from '../src/simulation/motion'
import {PLACES} from '../src/world/places'
const w=new Campus()
function walk(g:Game,u:number,d:number,fast=false,dt=1/60){
  const p=g.p,b=scienceSpot(u,d)
  for(let i=0;i<717&&dist(p,b)>.142;i++){
    drive(p,{...neutral(heading(p,b)),forward:Math.min(1,dist(p,b)*1.33),fast},dt,w,()=>{},false,false)
    if(!p.grounded)assert.fail('lost contact at '+JSON.stringify(localScience(p)))
  }
  assert.ok(dist(p,b)<.161,'stuck on the way to '+[u,d]+' at '+JSON.stringify({...localScience(p),h:abovePad(p)}))
  p.vx=p.vz=0
}
function place(g:Game,u:number,d:number){
  const b=scienceSpot(u,d)
  Object.assign(g.p,b,{y:groundY(b.x,b.z),vx:0,vz:0,vy:0,grounded:true})
}
test('all three Shaw stairs work on foot in both directions without a jump',()=>{
  const g=new Game(w)
  for(const stair of [frontStairs,sideStairs,leftSteps]){
    const at=(v:number):Point=>'u' in stair?[stair.u,v]:[v,stair.d]
    const a=at(stair.start-.979),b=at(stair.end+.828)
    for(const fast of [false,true]){
      place(g,...a)
      walk(g,...b,fast,fast?1/30:1/60)
      assert.ok(Math.abs(abovePad(g.p)-terrace)<.002)
      walk(g,...a,fast,fast?1/30:1/60)
      assert.ok(Math.abs(abovePad(g.p))<.002)
      const [x,z]=sciencePoint(...at(stair.start+.073))
      assert.ok(w.hit(x,z,.386,groundY(x,z)))
    }
  }
})
test('117 has 223 physical seats with clear passages behind them and a navigable outer aisle',()=>{
  assert.equal(seats.length,223)
  const issues:string[]=[]
  for(const [i,row] of seatRows.entries())for(const s of row){
    const [x,z]=sciencePoint(s.u,s.d)
    assert.equal(w.hit(x,z,.32,padY(x,z)+s.h)?.tag,'报告厅座椅')
    const p=scienceSpot(s.u,arcD(s.u,rowR(i)+.602))
    if(w.hit(p.x,p.z,.32,padY(p.x,p.z)+rowY(i)))issues.push([s.row,s.number].join('-'))
  }
  assert.deepEqual(issues,[])
})
test('walk from the road to both ends of the stage and back with vehicle and flight restrictions',()=>{
  const g=new Game(w)
  for(const sign of [-1,1]){
    g.travel(PLACES[24],.01,true)
    walk(g,0,10.541)
    assert.ok(atHall(g.p))
    assert.equal(g.summon('bike'),false)
    g.toggleWings()
    assert.ok(!g.p.gliding&&!g.p.ride)
    const route:Point[]=[[sign*3.945,10.484],[sign*3.939,27.921],[sign*7.26,28.16],[sign*7.26,32.13],[0,32.13]]
    for(const b of route)walk(g,...b,true,1/30)
    assert.ok(Math.abs(abovePad(g.p)-stageY)<.002)
    for(const b of route.reverse())walk(g,...b,false)
    walk(g,0,10.515)
    walk(g,0,-10.604)
    assert.ok(!insideScience(g.p))
    assert.ok(Math.abs(abovePad(g.p))<.002)
  }
  walk(g,0,10.2)
  g.rescue()
  assert.ok(dist(g.p,PLACES[24])<.3)
  assert.ok(g.summon('bike'))
})
