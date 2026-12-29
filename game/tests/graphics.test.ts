import {test} from 'node:test'
import assert from 'node:assert/strict'
import {weatherFog} from '../engine/scene/weather.js'
import {FogExp2,MeshLambertMaterial,Texture} from 'three'
import {roadSurfaces} from '../engine/scene/kit.js'
import {pixelBudget} from '../platform/graphics'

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
