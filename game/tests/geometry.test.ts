import {strict as assert} from 'node:assert'
import {test} from 'node:test'
import {Geo} from '../src/art/core/mesh'
import {rng} from '../src/math'
import sites from '../src/data/groveSeeds.json'
import verges from '../src/data/vergeSeeds.json'
import {vergeKey,vergeTrees} from '../src/world/scenery/verges'
import {roads} from '../src/world/campus'

test('tiling uses the same metre scale on the underside of a long overhang and its roof',()=>{
  for(const tile of [0,2.5]){
    const g=new Geo()
    g.box(-4,8,1,50,.6,20,'#eeeeee',.28,tile)
    const lid=g.uv.slice(-16,-8),bottom=g.uv.slice(-8)
    assert.deepEqual(lid,bottom)
    assert.equal(bottom[2]-bottom[0],tile?50/tile:1)
    assert.equal(bottom[5]-bottom[1],tile?20/tile:1)
    assert.deepEqual(g.norm.slice(-3),[0,-1,0])
  }
})

test('addressing each scattered tree individually preserves its original random stream',()=>{
  const indexes=[...sites.campus,...sites.hills].sort((a,b)=>a-b)
  const seed=0xe41b5aaa,reference=rng(seed)
  let i=0
  for(const index of indexes){
    assert.ok(Number.isSafeInteger(index)&&index>=i)
    while(i<index){reference();i++}
    const actual=rng(seed,index)
    for(let j=0;j<5;j++){assert.equal(actual(),reference());i++}
  }
})

test('moving a light in the Zhiquan verge only affects its own tree slot',()=>{
  const r=roads.find(r=>r.id===468226928)!
  const original:number[][]=[],blocked:number[][]=[]
  vergeTrees(r,(x,z,s,k,_,a)=>original.push([x,z,s,k,a]))
  const underLamp=([x,z]:number[])=>Math.hypot(x-143.69,z+392.8)<.1
  assert.equal(original.filter(underLamp).length,1)
  vergeTrees(r,(x,z,s,k,_,a)=>{
    if(!underLamp([x,z]))blocked.push([x,z,s,k,a])
  })
  assert.deepEqual(blocked,original.filter(t=>!underLamp(t)))
  const row={...r,id:-100,p:[[20,-507],[120,-507]] as typeof r.p}
  const trace=(id:number)=>{
    const points:number[][]=[]
    vergeTrees({...row,id},(x,z,s,k,_,a)=>points.push([x,z,s,k,a]))
    return points
  }
  assert.ok(trace(-1).length>0)
  assert.deepEqual(trace(-2),trace(-10))
})

test('saved planting rows have unique road anchors and valid slots',()=>{
  const atRoad=new Map(roads.filter(r=>r.w>=5&&r.kind!=='plaza').map(r=>[vergeKey(r),r]))
  for(const [key,plan] of Object.entries(verges)){
    const road=atRoad.get(key)
    assert.ok(road,key)
    let last=-1,count=0
    for(const [slot,offset] of plan.sites){
      assert.ok(Number.isInteger(slot)&&slot>last&&Number.isInteger(offset)&&offset>plan.phase)
      last=slot
    }
    vergeTrees(road,()=>count++)
    assert.equal(count,plan.sites.length,key)
  }
})
