import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {AssemblyCamera} from '../engine/flight/assemblyCamera'

const player={x:31,y:3,z:-19,yaw:1.23}

test('拍胸穿甲时横竖屏均能看清手掌、胸芯、肩背、四肢、头盔和全身',()=>{
  const core=new T.Group()
  const rig=new AssemblyCamera(core)
  const root=new T.Group()
  root.position.set(player.x,player.y+.04,player.z)
  root.rotation.y=Math.PI-player.yaw
  root.add(core)
  for(const aspect of [16/9,9/19.5]){
    const camera=new T.PerspectiveCamera(56,aspect,.19,500)
    const lens=camera.projectionMatrix.clone()
    function frame(progress:number){
      rig.update(camera,player,{phase:'equip',progress},false)
      camera.updateMatrixWorld()
      assert.ok(camera.projectionMatrix.equals(lens))
      assert.equal(camera.fov,56)
    }
    function visible(x:number,y:number,z:number){
      const ndc=root.localToWorld(new T.Vector3(x,y,z)).project(camera)
      assert.ok(Math.max(Math.abs(ndc.x),Math.abs(ndc.y),Math.abs(ndc.z))<1)
      return ndc
    }
    for(const y of [1.25,1.39]){
      core.position.set(.02,y,.18)
      for(const t of [0,.09,.14,.22,.26,.285]){
        frame(t)
        const front=root.worldToLocal(camera.position.clone()).sub(core.position)
        assert.ok(Math.abs(Math.atan2(front.x,front.z))<Math.PI/6)
        visible(0,1.93,0)
        visible(.02,y,.18)
        visible(-.08,y-.05,.3)
        if(t===0)visible(-.3,.68,.1)
      }
    }
    frame(.46)
    const rear=root.worldToLocal(camera.position.clone())
    assert.ok(rear.x<0&&rear.z<0)
    visible(-.27,1.47,-.13)
    visible(0,1.93,0)
    for(const t of [.51,.56,.61]){
      frame(t)
      visible(-.46,.72,.09)
      visible(0,1.93,0)
    }
    for(const t of [.775,.85,.939]){
      frame(t)
      visible(0,1.96,0)
      for(const s of [-1,1])visible(s*.13,1.58,.15)
      const front=root.worldToLocal(camera.position.clone())
      assert.ok(front.z>0&&Math.abs(front.x)<front.z*.2)
    }
    for(const t of [.68,.73,.774,.94,.96,.999]){
      frame(t)
      visible(0,1.96,0)
      for(const s of [-1,1]){
        assert.ok(visible(s*.21,0,.22).y>-.76)
        visible(s*.55,.72,.08)
      }
    }
  }
})

test('镜头随胸芯移动，从拍胸到肩背和双腿的运镜连续',()=>{
  const core=new T.Group()
  const camera=new T.PerspectiveCamera(56,16/9,.19,500)
  const rig=new AssemblyCamera(core)
  const origin={x:0,y:0,z:0,yaw:Math.PI}
  const frame=(progress:number)=>rig.update(camera,origin,{phase:'equip',progress},false)
  core.position.set(0,1.39,.18)
  frame(.13)
  const initial=camera.position.y
  core.position.y+=.05
  frame(.13)
  assert.ok(camera.position.y>initial+.02)
  frame(0)
  for(let i=1;i<155;i++){
    const position=camera.position.clone()
    const rotation=camera.quaternion.clone()
    frame(i/200)
    assert.ok(camera.position.distanceTo(position)<.14)
    assert.ok(camera.quaternion.angleTo(rotation)<.05)
  }
})

test('第一人称、穿甲结束和切换动作时，镜头不改动游戏视角',()=>{
  const camera=new T.PerspectiveCamera()
  const rig=new AssemblyCamera()
  rig.update(camera,player,{phase:'equip',progress:.1},false)
  const follow=new T.PerspectiveCamera()
  follow.position.set(32,5,-14)
  follow.rotation.set(.1,1.4,0)
  camera.copy(follow)
  for(const phase of ['off','equip','ready','takeoff','fly','land','release'] as const){
    rig.update(camera,player,{phase,progress:.2},phase==='equip')
    assert.ok(camera.position.equals(follow.position))
    assert.ok(camera.quaternion.equals(follow.quaternion))
  }
  rig.update(camera,player,{phase:'equip',progress:1},false)
  assert.ok(camera.position.equals(follow.position))
  assert.ok(camera.quaternion.equals(follow.quaternion))
})
