import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {Campus} from '../src/world/campus'
import {Game} from '../src/game'
import {neutral} from '../src/state'
import {type City} from '../src/art/city'
import {CameraRig} from '../src/client/camera'
import {hasGlass,rest,sweep} from '../src/art/vehicles/wipers'
import {vehicleSpecs} from '../src/simulation/vehicleSpecs'
import {createVehicle} from '../src/art/vehicles/vehicles'
import {bodyRoll,driverEye,driverFov,driverPitch,isCart,isCycle} from '../src/client/driverView'
import {rideOrder} from '../src/content'
import {sites} from '../src/world/survey'
import {wrap,PI,dist} from '../src/math'

const world=new Campus()
function inside(){
  const g=new Game(world)
  const camera=new T.PerspectiveCamera(65,1.65,.22,2470)
  const rig=new CameraRig({camera,world} as City,g)
  g.cameraMode=2
  g.travel({x:25.5,z:-191},0,true)
  return {g,camera,rig}
}
test('步行人像保留构图，退出后恢复第一人称且不误记春樱地标',()=>{
  for(const aspect of [390/844,844/390]){
    const {g,camera,rig}=inside()
    camera.aspect=aspect
    rig.snap(.28,.14)
    rig.startSelfie()
    rig.update(1/60)
    assert.equal(rig.hideHero(),false)
    const face=new T.Vector3(g.p.x,g.p.y+1.63,g.p.z).project(camera)
    assert.ok(Math.abs(face.x)<.4&&Math.abs(face.y)<.75&&face.z<1)
    rig.rotate(22,14)
    rig.scroll(-1)
    const pose=[rig.yaw,rig.pitch,rig.photoFov]
    rig.openPhoto()
    assert.equal(rig.portrait,null)
    assert.equal(rig.framed(),-1)
    assert.deepEqual([rig.yaw,rig.pitch,rig.photoFov],pose)
    rig.closePhoto()
    assert.ok(rig.selfie)
    rig.endSelfie()
    assert.deepEqual([rig.yaw,rig.pitch,g.cameraMode],[.28,.14,2])
    assert.equal(rig.hideHero(),true)
  }
})
test('直达时先打开人像，稍后载入的 Q 版重新取景并保留玩家手动变焦',()=>{
  const {camera,rig}=inside()
  camera.aspect=16/9
  rig.startSelfie()
  rig.update(0)
  const standard=camera.fov
  const mini={height:.96,mini:true}
  rig.update(0,false,mini)
  assert.ok(camera.fov>standard*1.3)
  const fov=camera.fov
  rig.scroll(-1)
  rig.update(0,false,mini)
  assert.ok(camera.fov<fov)
  const chosen=camera.fov
  rig.openPhoto()
  rig.update(0,false,mini)
  assert.equal(camera.fov,chosen)
  rig.closePhoto()
  rig.endSelfie()
})
test('the opening scooter camera clears the report cedar and eases back to full distance on departure',()=>{
  for(const aspect of [390/844,844/390,1440/850]){
    const {g,camera,rig}=inside()
    camera.aspect=aspect
    g.cameraMode=0
    assert.ok(g.start('morning'))
    rig.snap(g.p.yaw)
    rig.update(1/60)
    const start=dist(camera.position,g.p)
    assert.ok(dist(camera.position,sites.cedar)>2.13,JSON.stringify(camera.position))
    assert.ok(start>2.25&&!rig.hideHero())
    for(let i=0;i<245;i++){
      g.tick(1/60,{...neutral(0),forward:1})
      rig.update(1/60)
      assert.ok(dist(camera.position,sites.cedar)>2.13)
    }
    assert.ok(dist(camera.position,g.p)>start+1)
  }
})
test('each ride has a driver eye above its seat, offset to the left for a car',()=>{
  const {g,camera,rig}=inside()
  for(const k of rideOrder){
    g.summon(k,true);rig.update(1/60)
    const [x,y,z]=vehicleSpecs[k].seat
    assert.ok(rig.seated&&rig.hideHero())
    assert.ok(Math.abs(camera.position.x-(g.p.x-x))<(k==='board'?.15:.03),k)
    assert.ok(camera.position.y-g.p.y>y+.61)
    assert.ok(Math.abs(camera.position.z-g.p.z+z)<.32)
    assert.ok(driverFov(k,.46,4,false)>camera.fov)
    assert.ok(driverPitch(k,.11)<driverPitch(k,0))
    assert.ok(camera.position.distanceTo(driverEye(new T.Vector3(),g.p,k))<.0001)
    assert.ok(camera.position.y>g.p.y+1)
    if(!isCycle(k)&&k!=='board')assert.ok(camera.position.y<g.p.y+vehicleSpecs[k].height)
  }
})
test('steering follows the bend and keeps manual gaze in vehicle coordinates',()=>{
  const {rig,g,camera}=inside()
  g.summon('bike',true);rig.update(1/60)
  rig.rotate(97,0)
  const diff=wrap(rig.yaw-g.p.yaw)
  for(let i=0;i<40;i++){
    g.tick(1/60,{...neutral(0),x:1,forward:1})
    rig.update(1/60)
  }
  assert.ok(g.p.yaw>.25&&g.p.lean>0&&bodyRoll(g.p)>0)
  assert.ok(Math.abs(wrap(rig.yaw-g.p.yaw-diff))<1e-5)
  const before=camera.position.clone()
  rig.update(1/60,true)
  assert.ok(!rig.seated&&before.distanceTo(camera.position)>.38)
  rig.update(1/60)
  assert.ok(rig.seated)
  rig.openPhoto();rig.update(1/60)
  assert.ok(!rig.seated&&!rig.hideHero())
  rig.closePhoto();rig.update(1/60);assert.ok(rig.seated)
  g.toggleRide();rig.update(1/60);assert.ok(!rig.seated)
  assert.ok(Math.abs(camera.rotation.x)<.095)
})

test('单车和小电驴转弯时人车侧倾，第一人称和跟随视野保持水平',()=>{
  for(const kind of ['bike','scooter'] as const){
    const {rig,g,camera}=inside()
    g.summon(kind,true)
    for(const mode of [2,0] as const){
      g.cameraMode=mode
      for(let i=0;i<20;i++){
        g.tick(1/60,{...neutral(),x:1,forward:1})
        rig.update(1/60)
      }
      assert.ok(g.p.lean>.02)
      assert.ok(Math.abs(new T.Vector3(1,0,0).applyQuaternion(camera.quaternion).y)<1e-6)
    }
  }
})
test('right steering turns the fork or the top of the wheel toward the driver’s right',()=>{
  for(const k of rideOrder){
    if(k==='board')continue
    const v=createVehicle(k)
    v.update(1,4,.82,false,false)
    const axis=v.root.getObjectByName(isCycle(k)?'steer':'wheel')!
    const front=isCycle(k)?new T.Vector3(0,0,.07):new T.Vector3(0,.165,0)
    const grip=front.clone().applyQuaternion(axis.quaternion)
    assert.ok(grip.x<0,k)
    if(isCart(k))assert.ok(axis.parent!.rotation.x>.45)
    v.update(1.25,4,-.82,true,true)
    assert.ok(front.applyQuaternion(axis.quaternion).x>0,k)
    assert.ok(Math.abs(axis.rotation.z)<PI)
  }
})

test('玉泉单车沿用七校踏频，滑行与倒车只转车轮，刹车及下车复位',()=>{
  const {g}=inside(),v=createVehicle('bike'),dt=1/60
  g.summon('bike',true)
  const crank=v.root.getObjectByName('crank')!,axle=v.root.getObjectByName('axle')!
  const pedals=v.root.getObjectsByProperty('name','pedal')
  let time=0
  function ride(frames:number,forward:number,brake=false){
    for(let i=0;i<frames;i++){
      g.tick(dt,{...neutral(),forward,brake})
      const p=g.p
      v.update(time+=dt,p.speed,p.steer,p.braking,false,false,0,p.cadence??0)
      assert.equal(v.pedalAngle,crank.rotation.x)
      for(const pedal of pedals)assert.equal(pedal.rotation.x+v.pedalAngle,0)
    }
  }
  ride(47,1)
  assert.ok(v.pedalAngle>0)
  ride(18,0)
  const coast=v.pedalAngle,wheel=axle.rotation.x
  ride(30,0)
  assert.equal(v.pedalAngle,coast)
  assert.notEqual(axle.rotation.x,wheel)
  ride(45,1,true)
  assert.equal(g.p.speed,0)
  ride(40,-1)
  assert.ok(g.p.speed<0)
  assert.equal(v.pedalAngle,coast)
  g.toggleRide()
  assert.ok(!g.p.ride)
  assert.equal(g.p.cadence,0)
})

test('the two wipers follow the same stroke as the glass and return to their bases when dry',()=>{
  for(const k of rideOrder){
    const v=createVehicle(k)
    const arms=v.root.getObjectsByProperty('name','wiper')
    if(!hasGlass(k)){assert.equal(arms.length,0);continue}
    assert.equal(arms.length,2)
    for(const [time,expected] of [[0,-rest],[.5/.69,-rest-sweep],[1/.69,-rest]]){
      v.update(time,7,.25,false,true,true)
      for(const arm of arms)assert.ok(Math.abs(arm.rotation.z-expected)<1e-6,k)
    }
    v.update(1.8,7,.25,false,false,false)
    assert.ok(arms.every(arm=>arm.rotation.z===-rest))
  }
})
