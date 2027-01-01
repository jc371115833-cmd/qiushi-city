import {strict as assert} from 'node:assert'
import {test} from 'node:test'
import {Mesh,MeshStandardMaterial,Texture,Vector3} from 'three'
import {Geo} from '../src/art/core/mesh'
import {rng} from '../src/math'
import sites from '../src/data/groveSeeds.json'
import verges from '../src/data/vergeSeeds.json'
import {vergeKey,vergeTrees} from '../src/world/scenery/verges'
import {roads} from '../src/world/campus'

test('an ellipsoid keeps both caps without drawing collapsed pole triangles',()=>{
  for(const [n,m] of [[4,2],[9,6]]){
    const g=new Geo()
    g.ellipsoid(0,0,0,2,1,.5,0xffffff,n,m)
    assert.equal(g.idx.length,6*n*(m-1))
    const at=(i:number)=>new Vector3().fromArray(g.pos,g.idx[i]*3)
    for(let i=0;i<g.idx.length;i+=3){
      const a=at(i),b=at(i+1),c=at(i+2)
      assert.ok(b.sub(a).cross(c.sub(a)).dot(a)>1e-8)
    }
  }
})

test('sectors retain shared vertex and AO data with independent bounds and indices',()=>{
  const g=new Geo()
  for(const x of [0,160])g.box(x,1,-2,4,2,4,0xffffff)
  const full=g.geometry(true)
  const district=g.sectors(new MeshStandardMaterial({aoMap:new Texture()}),80)
  assert.equal(district.children.length,2)
  const [a,b]=district.children.map(o=>(o as Mesh).geometry)
  for(const key of ['position','normal','uv','uv1','color']){
    assert.equal(a.attributes[key],b.attributes[key])
    assert.deepEqual(a.attributes[key].array,full.attributes[key].array)
  }
  assert.deepEqual([...a.index!.array,...b.index!.array],g.idx)
  assert.equal(a.boundingBox!.max.x,2)
  assert.equal(b.boundingBox!.min.x,158)
  assert.equal(a.boundingSphere!.center.x,0)
  assert.equal(b.boundingSphere!.center.x,160)
})

test('tiling uses the same metre scale on the underside of a long overhang and its roof',()=>{
  for(const tile of [0,2.5]){
    const g=new Geo()
    g.box(-4,8,1,50,.6,20,'#eeeeee',.28,tile)
    const lid=g.uv.slice(-16,-8),bottom=g.uv.slice(-8)
    assert.deepEqual(lid,bottom)
    assert.equal(bottom[2]-bottom[0],tile?50/tile:1)
    assert.equal(bottom[5]-bottom[1],tile?20/tile:1)
    assert.deepEqual([...g.norm.slice(-3)],[0,-1,0])
  }
})

test('growing a batch preserves edits and uploads only used vertices to independent meshes',()=>{
  const g=new Geo()
  g.box(-31,2,88,2,2,2,0xffffff)
  const first=g.geometry(true)
  const x=120.123456789,z=-10.99999987
  g.pos[0]=x;g.pos[2]=z;g.uv[0]=.237
  for(let i=0;i<80;i++)g.box(i,0,0,1,1,1,0xff0000)
  const next=g.geometry(true)
  for(const key of ['position','color','normal','uv','uv1']){
    assert.equal(first.getAttribute(key).count,24)
    assert.equal(next.getAttribute(key).count,24*81)
  }
  assert.equal(g.pos[0],x)
  assert.equal(g.pos[2],z)
  assert.equal(first.getAttribute('position').getX(0),-32)
  assert.equal(first.getAttribute('uv').getX(0),0)
  assert.equal(next.getAttribute('position').getX(0),Math.fround(x))
  assert.equal(next.getAttribute('uv').getX(0),Math.fround(.237))
  assert.equal(next.getAttribute('uv1').getX(0),Math.fround((x+550)/1536))
  assert.equal(next.getAttribute('uv1').getY(0),Math.fround(1-(z+1152)/1376))
  assert.equal(next.getAttribute('color').getY(0),1)
  assert.equal(next.getAttribute('color').getY(24*80),0)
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
