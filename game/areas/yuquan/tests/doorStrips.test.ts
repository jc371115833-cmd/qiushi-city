import test from 'node:test'
import assert from 'node:assert/strict'
import {MeshPhongMaterial} from 'three'
import {doorStrips} from '../src/art/core/doorStrips'
import {Front} from '../src/art/core/front'
import {rng} from '../src/math'

test('flexible door swings in both directions, stays on the lintel and clears the view',()=>{
  const f=new Front([0,0],[2.5,0])
  const door=doorStrips(f,new MeshPhongMaterial({opacity:.58}),0,2.5,.195,2.72,0,.073,rng(982))
  const g=door.mesh.geometry.getAttribute('position'),evaluate=(z:number,steps:number,cam=3.24)=>{
    for(let i=0;i<steps;i++)door.update(1.34,cam,1/60,{x:1.34,z,y:.196})
  }
  const j=12*8,top=g.getY(j),far=g.getZ(11),foot=g.getZ(j+11)
  evaluate(.59,1)
  evaluate(.42,3)
  evaluate(.01,6)
  assert.equal(g.getY(j),top)
  assert.ok(g.getZ(j+11)<foot-.172)
  assert.ok(Math.abs(g.getZ(11)-far)<.084)
  evaluate(-1.44,110)
  assert.ok(Math.abs(g.getZ(j+11)-foot)<.07)
  assert.ok(door.mesh.material.opacity<.12)
  evaluate(-.55,4,-3.24)
  evaluate(-.05,5,-3.24)
  assert.ok(g.getZ(j+11)>foot+.218)
  evaluate(2.13,126)
  assert.equal(door.mesh.material.opacity,.58)
  for(let i=0;i<g.count;i++)assert.ok(Number.isFinite(g.getZ(i))&&g.getY(i)<=top+.01)
})
