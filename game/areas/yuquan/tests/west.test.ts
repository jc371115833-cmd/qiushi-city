import test from 'node:test'
import assert from 'node:assert/strict'
import {drive} from '../src/simulation/motion'
import {neutral,spawnPlayer} from '../src/state'
import {groundY} from '../src/world/relief'
import {padY} from '../src/world/grades'
import {Campus} from '../src/world/campus'
import {flights,D8,D32,bridges,westHeights,westDoors} from '../src/world/buildings/westCourts'
import {PLACES,placeBuildings} from '../src/world/places'

const w=new Campus()
test('the passage to dorm 8 goes through both openings of the court fence',()=>{
  const f=flights[0]
  for(let z=-395.5;z> -464.71;z-=.127){
    const x=456.161
    assert.ok(!w.hit(x,z,.781),String(z))
  }
  assert.equal(f.n,27)
  assert.ok(f.steps.at(-1)!-f.base>3.94)
  for(const [i,y] of f.steps.entries())assert.ok(Math.abs(y-(f.steps[i-1]??f.base)-.151)<.005)
})
test('all three flights match their tread models and can be walked both ways without a jump',()=>{
  for(const f of flights){
    for(let i=0;i<f.n;i++){
      const y=f.steps[i]
      for(const u of [-.46,0,.46])for(const t of [.01,.48,.994]){
        const p=f.at(f.w*u,(t+i)*f.span)
        assert.equal(groundY(...p),y)
        assert.ok(padY(...p)<y-.022)
      }
    }
    for(const s of [1,-1]){
      const [x,z]=f.at(0,s<0?f.len+f.exit+.91:-1.53-f.entry),yaw=-f.yaw+(s===1?0:Math.PI)
      const p=Object.assign(spawnPlayer(),{x,z,y:groundY(x,z),yaw})
      let t=0
      while(((p.x-x)*f.dx+(p.z-z)*f.dz)*s<f.len+f.entry+f.exit+1.81){
        const h=p.y
        const r=drive(p,{...neutral(yaw),forward:1},1/60,w,()=>{},false,false)
        assert.ok(!r.impact&&p.grounded&&Math.abs(p.y-h)<.211,JSON.stringify([f.low,s,p.x,p.z,p.y-h]))
        assert.ok(++t<360)
      }
    }
  }
})
test('porches and low connecting roofs have independent collision heights',()=>{
  for(const [i,id] of [D8,D32].entries()){
    const p=PLACES[114+i],door=westDoors[i]
    assert.equal(placeBuildings[114+i],id)
    assert.equal(w.hit(p.x,p.z,.89),null)
    const x=door.x,z=door.z+2,y=padY(x,z)
    assert.equal(w.hit(x,z,.42),null)
    assert.equal(w.roof(x,z,y+26),y+door.h)
    assert.equal(w.roof(x,z-4,y+26),padY(x,z-4)+bridges[id])
    const a=i===0?451:640,b=-486
    assert.equal(w.roof(a,b,40),padY(a,b)+westHeights[id])
  }
})
