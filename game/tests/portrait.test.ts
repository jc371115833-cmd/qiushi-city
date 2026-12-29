import assert from 'node:assert/strict'
import {test} from 'node:test'
import {BufferGeometry,Float32BufferAttribute,MeshStandardMaterial,FogExp2} from 'three'
import {preset,displayName,decodeProfile,sculptPoint,measurements,type Measure} from '../platform/identity'
import {fitPart} from '../platform/faceFit'
import {pixelBudget} from '../platform/graphics'
import {weatherFog} from '../engine/scene/weather.js'

test('角色档案校验类型、索引与极限值，不把姓名作为页面标签',()=>{
  for(const raw of [undefined,null,'','{','[]','{"base":-1}','{"base":"0"}','{"base":4}'])assert.equal(decodeProfile(raw),null)
  const p=preset(2)
  assert.deepEqual(decodeProfile(JSON.stringify(p)),p)
  const result=decodeProfile(JSON.stringify({...p,name:'    <阿>禾  ',hair:10,dye:'4',chin:-345,nose:342.1,eyes:24.7,glasses:'false'}))
  assert.deepEqual(result,{...p,name:'阿禾',chin:-100,nose:100,eyes:25,glasses:false})
  assert.equal(displayName('新'.repeat(30)),'新'.repeat(12))
})

test('每个滑块都能改变对应面部位置，后脑与衣领保持不动',()=>{
  const probes:Record<Measure,[number,number,number]>={
    eyes:[37,4,88],spacing:[32,0,88],brow:[32,18,85],cheek:[56,-21,70],
    nose:[0,-31,105],mouth:[18,-66,89],chin:[0,-113,72],jaw:[46,-74,53],
  }
  for(const k of Object.keys(measurements) as Measure[]){
    const p=preset()
    const probe=probes[k]
    assert.deepEqual(sculptPoint(...probe,p),probe)
    p[k]=100
    assert.notDeepEqual(sculptPoint(...probe,p),probe)
    assert.deepEqual(sculptPoint(0,18,-60,p),[0,18,-60])
    assert.deepEqual(sculptPoint(17,-187,22,p),[17,-187,22])
  }
})

test('GLB 角色单独捏脸，公共网格、材质与表情动画不被覆盖',()=>{
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute([0,16,98,32,47,87,18,-19,91],3))
  const blink=new Float32BufferAttribute([0,0,0,0,-1,0,0,0,0],3)
  blink.name='blink'
  geometry.morphAttributes.position=[blink]
  geometry.morphTargetsRelative=true
  const part={name:'Skin',geometry,material:new MeshStandardMaterial()}
  const custom=fitPart(part,{...preset(),nose:60},'#ddb996')
  assert.notEqual(custom.geometry,part.geometry)
  assert.notEqual(custom.material,part.material)
  assert.equal(part.geometry.getAttribute('position').getZ(0),98)
  assert.ok(custom.geometry.getAttribute('position').getZ(0)>100)
  assert.equal(custom.geometry.morphAttributes.position![0].name,'blink')
  assert.equal(fitPart(part,null,'#ddb996'),part)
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
