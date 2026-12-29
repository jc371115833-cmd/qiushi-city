import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Mesh,MeshPhysicalMaterial,MeshStandardMaterial,type WebGLRenderer} from 'three'
import {Lanterns} from '../src/art/core/lanterns'
import {tintHair} from '../../../platform/faceFit'
import {preset} from '../../../platform/identity'

test('玉泉换装继承材质的自定义着色，不重复注入路灯与巡逻灯',()=>{
  const lamps=new Lanterns({lamps:[]})
  for(const material of [new MeshStandardMaterial(),new MeshPhysicalMaterial()]){
    material.onBeforeCompile=s=>{s.fragmentShader='// face detail\n'+s.fragmentShader}
    lamps.attach(new Mesh(undefined,material))
    const tinted=tintHair(material,preset(1),'#543321')
    assert.notEqual(tinted,material)
    const player=new Mesh(undefined,tinted)
    lamps.attach(player)
    lamps.attach(player)
    assert.equal(tinted.customProgramCacheKey(),material.customProgramCacheKey())
    const source={uniforms:{},fragmentShader:'#include <aomap_fragment>'} as Parameters<typeof material.onBeforeCompile>[0]
    tinted.onBeforeCompile(source,{} as WebGLRenderer)
    for(const part of ['uniform sampler2D lampGrid;', 'uniform vec4 cartPose[3];','// face detail']){
      assert.equal(source.fragmentShader.split(part).length,2,part)
    }
    assert.ok(source.uniforms.lampPower)
  }
})
