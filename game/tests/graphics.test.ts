import {test} from 'node:test'
import assert from 'node:assert/strict'
import {weatherFog} from '../engine/scene/weather.js'
import {FogExp2,MeshLambertMaterial,Texture} from 'three'
import {roadSurfaces} from '../engine/scene/kit.js'
import {sceneryBatch,sceneryImage} from '../engine/scene/scenery.js'
import {pixelBudget} from '../platform/graphics'

test('场景贴图超时后中止旧请求，重试仍无响应则交还本地绘制',async()=>{
  const previous=globalThis.Image
  let attempts=0,released=0
  class StalledImage {
    set src(_url:string){attempts++}
    removeAttribute(key:string){
      assert.equal(key,'src')
      released++
    }
  }
  Reflect.set(globalThis,'Image',StalledImage)
  try{
    assert.equal(await sceneryImage('stone.jpg',5,3),null)
    assert.equal(attempts,2)
    assert.equal(released,2)
    assert.equal(await sceneryImage('relief.jpg',5,0),null)
    assert.equal(attempts,3)
    assert.equal(released,3)
  }finally{
    if(previous===undefined)Reflect.deleteProperty(globalThis,'Image')
    else globalThis.Image=previous
  }
})

test('浏览器同步拒绝场景贴图时立即清除回调，按既定次数重试后回退',async()=>{
  const previous=globalThis.Image
  const failed:BlockedImage[]=[]
  class BlockedImage {
    onerror:unknown
    onload:unknown
    set src(_url:string){
      failed.push(this)
      throw new DOMException('blocked','NotSupportedError')
    }
    removeAttribute(){throw new DOMException('blocked','NotSupportedError')}
  }
  Reflect.set(globalThis,'Image',BlockedImage)
  try{
    assert.equal(await sceneryImage('https://campus.example/sky.jpg'),null)
    assert.equal(failed.length,2)
    for(const image of failed)assert.deepEqual([image.onload,image.onerror],[null,null])
  }finally{
    if(previous===undefined)Reflect.deleteProperty(globalThis,'Image')
    else globalThis.Image=previous
  }
})

test('先绘制慢贴图的替代色，迟到的原图释放预览并复用材质，共享请求保留各自的平铺比例',async()=>{
  const before=globalThis.document
  let release!:(value:unknown)=>void,paints=0,disposed=0
  const late=new Promise(resolve=>{release=resolve})
  const fast={width:1024,height:512},large={width:512,height:512}
  const calls:string[]=[]
  const batch=sceneryBatch(async(url:string)=>{
    calls.push(url)
    if(url==='rejected')throw Error('decode refused')
    return url==='wall'?late:url==='sky'?fast:null
  })
  Reflect.set(globalThis,'document',{createElement:()=>({
    getContext(){return {canvas:this,fillRect(){paints++}}}
  })})
  try{
    const wall=batch.texture('wall','#abc'),floor=batch.texture('wall','#abc')
    const sky=batch.texture('sky','#fff'),missing=batch.texture('missing','#321')
    const rejected=batch.texture('rejected','#456')
    wall.repeat.set(5,4)
    floor.repeat.set(13,12)
    for(const tile of [wall,floor,sky,missing])tile.addEventListener('dispose',()=>disposed++)
    await batch.ready(0)
    assert.deepEqual(calls,['wall','sky','missing','rejected'])
    assert.equal(paints,3)
    assert.equal(wall.image,floor.image)
    assert.equal(wall.image.width,64)
    assert.equal(missing.image.width,64)
    assert.equal(rejected.image.width,64)
    assert.equal(sky.image,fast)
    assert.equal(disposed,0)
    const version=wall.version
    release(large)
    await new Promise(resolve=>setTimeout(resolve,0))
    assert.equal(disposed,2)
    assert.ok(wall.version>version)
    assert.equal(wall.image,large)
    assert.equal(floor.image,large)
    assert.deepEqual(wall.repeat.toArray(),[5,4])
    assert.deepEqual(floor.repeat.toArray(),[13,12])
    await batch.ready(0)
    assert.equal(paints,3)
  }finally{
    if(before===undefined)Reflect.deleteProperty(globalThis,'document')
    else globalThis.document=before
  }
})

test('标准、高画质分别限制绘制像素数，窄屏与桌面均可用',()=>{
  for(const mobile of [false,true]){
    for(const [w,h,scale] of [[360,800,3],[1920,1080,1],[3840,2160,2]]){
      const std=pixelBudget(w,h,scale,mobile,false)
      const high=pixelBudget(w,h,scale,mobile,true)
      assert.ok(std>0&&high>std)
      assert.ok(w*h*high*high<=(mobile?2350001:4100001))
    }
  }
})

test('日夜切换后雨雾仍生效，航拍高处衰减，晴天保持校区原有雾浓度',()=>{
  const fog=new FogExp2(0xc3d8e5)
  for(const clear of [.00146,.00185,.0021]){
    fog.density=clear
    weatherFog(fog,'sun',15)
    assert.equal(fog.density,clear)
    weatherFog(fog,'rain',1.8)
    assert.equal(fog.density,.0031)
    fog.density=clear
    weatherFog(fog,'mist',1.8)
    assert.equal(fog.density,.0074)
    weatherFog(fog,'mist',600)
    assert.equal(fog.density,.0037)
  }
})

test('同一场景中多段路面共用雨膜开关，切换天气不会替换材质',()=>{
  const kit:{roadWet?:{value:number}}={}
  const a=new MeshLambertMaterial({map:new Texture()})
  const b=new MeshLambertMaterial({map:new Texture()})
  roadSurfaces(kit,a,b)
  const shaders=[a,b].map(mat=>{
    const shader={fragmentShader:'#include <opaque_fragment>',uniforms:{} as Record<string,{value:number}>}
    Reflect.apply(mat.onBeforeCompile,mat,[shader])
    assert.match(shader.fragmentShader,/roadWet/)
    assert.equal(shader.uniforms.roadWet,kit.roadWet)
    return shader
  })
  kit.roadWet!.value=1
  assert.ok(shaders.every(s=>s.uniforms.roadWet.value===1))
  for(const m of [a,b]){m.map?.dispose();m.dispose()}
})
