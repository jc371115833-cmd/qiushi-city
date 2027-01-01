import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {clockTree,lawnBed,passable,terrain,trees} from '../src/campus'
import {grove} from '../src/grove'
import {buildWoods} from '../src/woods'

test('共享树林沿用山地树位、碰撞和远景随机序列，镜头靠近才增加枝梢',t=>{
  // Let both painters consume their actual random streams without WebGL.
  const ctx=new Proxy({} as CanvasRenderingContext2D,{get:()=>()=>{}})
  const previous=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{configurable:true,
    value:{createElement:()=>({getContext:()=>ctx})}})
  t.after(()=>{
    if(previous)Object.defineProperty(globalThis,'document',previous)
    else Reflect.deleteProperty(globalThis,'document')
  })
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.055,1100)
  const ridge:number[][]=[],flowers:number[][]=[]
  const {update}=buildWoods({
    scene,bark:new T.MeshLambertMaterial(),stone:new T.MeshLambertMaterial(),
    part(kind,x,_y,z,w){
      if(kind==='stem')ridge.push([x,z])
      if(kind==='rock'&&w===.34)flowers.push([x,z])
    },
  },(_w,_h,paint)=>{paint(ctx);return new T.CanvasTexture(document.createElement('canvas'))})
  // Fixed samples from the original ridge and lawn flower pattern. An extra
  // draw in the near-tree generator would move all subsequent scenery.
  assert.equal(ridge.length,945)
  assert.deepEqual(ridge[0].map(Math.fround),[-89.223989,-230.908905].map(Math.fround))
  assert.deepEqual(flowers.at(-1)!.map(Math.fround),[80.787702,83.147637].map(Math.fround))
  assert.equal(flowers.length,340)
  for(const [x,z] of flowers)assert.ok(Math.hypot(x-lawnBed.x,z-lawnBed.z)<lawnBed.r-.4)
  const batches=scene.children.filter((m):m is T.InstancedMesh=>m instanceof T.InstancedMesh)
  const count=(suffix:string)=>batches.reduce((n,m)=>n+(m.name.endsWith(suffix)?m.count:0),0)
  const key=(x:number,z:number)=>Math.fround(x)+','+Math.fround(z)
  const positions=new Map<string,number>()
  const transform=new T.Matrix4()
  for(const m of batches.filter(m=>m.name.endsWith('/leaves'))){
    for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,transform)
      const p=transform.elements
      positions.set(key(p[12],p[14]),p[13])
    }
  }
  assert.equal(positions.size,1535)
  assert.equal(positions.get(key(clockTree.x,clockTree.z)),Math.fround(terrain(clockTree.x,clockTree.z)-.12))
  for(const {x,z} of trees){
    assert.equal(positions.get(key(x,z)),Math.fround(terrain(x,z)-.23))
    assert.ok(!passable(x,z))
  }
  for(const {x,z} of grove)assert.ok(!positions.has(key(x,z)))
  camera.position.set(82,17,92);update(0,camera)
  assert.equal(count('/stem')+count('/stem/far'),positions.size)
  const near=count('/tips')
  assert.ok(near>0&&near<positions.size)
  camera.position.y=900;update(1,camera)
  assert.equal(count('/tips'),0)
  assert.equal(count('/leaves'),positions.size)
  camera.position.y=17;update(2,camera)
  assert.equal(count('/tips'),near)
})
