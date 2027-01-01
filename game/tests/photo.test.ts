import assert from 'node:assert/strict'
import test from 'node:test'
import {Object3D,PerspectiveCamera} from 'three'
import {changeLens,lensAngle,lensMm,photoTurnRate,portraitFov,portraitSpan} from '../engine/camera/lens'
import {frameCamera,type PhotoStop} from '../engine/camera/roaming'
import {photoFilename,shareableCard} from '../ui/photo/card'

test('人像镜头按眼睛以上的实际高度留白，手动变焦保持等比',()=>{
  const span=(distance:number,fov:number)=>2*distance*Math.tan(fov*Math.PI/360)
  for(const arm of [.95,1.25,1.76]){
    assert.ok(Math.abs(span(arm,portraitFov(arm,2))-portraitSpan)<1e-6)
    for(const subject of [{mini:false,frame:{crown:.26}},{mini:true,frame:{crown:.526}}]){
      const initial=span(arm,portraitFov(arm,2,subject))
      assert.ok(initial/2>subject.frame.crown+.12)
      assert.ok(Math.abs(span(arm,portraitFov(arm,2,subject,.72*portraitSpan))-.72*initial)<1e-6)
    }
  }
})

test('photo lens preserves equivalent focal length through rotation and respects the upgrade',()=>{
  for(const aspect of [16/9,844/390,390/844]){
    for(const focal of [20,54,135,200]){
      const fov=lensAngle(focal,aspect)
      assert.ok(Math.abs(lensMm(fov,aspect)-focal)<1e-8)
    }
    assert.equal(changeLens(20,aspect,-1,false),20)
    let fov=20
    for(let i=0;i<10;i++)fov=changeLens(fov,aspect,-1,true)
    assert.equal(Math.round(lensMm(fov,aspect)),200)
    assert.ok(photoTurnRate(fov,1)<photoTurnRate(54,1))
    assert.equal(photoTurnRate(fov,2),2*photoTurnRate(fov,1))
    for(let i=0;i<20;i++)fov=changeLens(fov,aspect,1,true)
    assert.equal(fov,96)
  }
})

test('free framing restores the same seat, orientation and actor after resizing',()=>{
  for(const visible of [false,true]){
    const actor=new Object3D(),camera=new PerspectiveCamera(73,16/9,.042,600)
    actor.visible=visible
    camera.position.set(-4,3,5)
    camera.rotation.set(-.1,-1.5,.02,'YXZ')
    const pos=camera.position.clone(),rotation=camera.quaternion.clone()
    const frame=frameCamera(camera,actor)
    assert.equal(frame.canHide,visible)
    frame.turn(52,33,1)
    assert.ok(camera.quaternion.angleTo(rotation)>.1)
    assert.ok(camera.position.equals(pos))
    for(let i=0;i<18;i++)frame.zoom(-1)
    assert.equal(camera.fov,20)
    frame.toggle()
    assert.equal(actor.visible,false)
    camera.aspect=390/844
    frame.restore()
    assert.deepEqual([actor.visible,camera.fov,camera.aspect],[visible,73,390/844])
    assert.ok(camera.quaternion.equals(rotation))
    assert.ok(camera.projectionMatrix.equals(new PerspectiveCamera(73,390/844,.042,600).projectionMatrix))
  }
})

test('a ground stop requires a matching heading within the actual field of view',()=>{
  const actor=new Object3D(),camera=new PerspectiveCamera(52,16/9)
  const stops:PhotoStop[]=[['背后',0,0,Math.PI],['校门',3,0,.32],['远处',15,0,0]]
  const frame=frameCamera(camera,actor)
  assert.equal(frame.landmark(stops,false),'校门')
  for(let i=0;i<5;i++)frame.zoom(-1)
  assert.equal(frame.landmark(stops,false),undefined)
  camera.rotation.y=Math.PI
  assert.equal(frame.landmark(stops,false),'背后')
  camera.rotation.x=-1.4
  assert.equal(frame.landmark(stops,false),undefined)
})

test('aerial landmark follows the view ray instead of the walker on the ground',()=>{
  const actor=new Object3D(),camera=new PerspectiveCamera(56,2)
  actor.position.set(5,8,2)
  camera.position.set(50,98,20)
  const stops:PhotoStop[]=[['原地',5,2,0],['湖边',50,-70,1.2]]
  const frame=frameCamera(camera,actor)
  assert.equal(frame.landmark(stops,true),undefined)
  camera.lookAt(50,8,-70)
  assert.equal(frame.landmark(stops,true),'湖边')
  camera.lookAt(50,150,-70)
  assert.equal(frame.landmark(stops,true),undefined)
})

test('a basement is visible inside the garage, not through the roof or from a drone',()=>{
  const actor=new Object3D(),camera=new PerspectiveCamera(56,2)
  const stops:PhotoStop[]=[['地下停车场',155.1,218.6,2.12,-5.24]]
  const frame=frameCamera(camera,actor)
  camera.rotation.y=-2.12
  for(const h of [-.008,24.54]){
    actor.position.set(155.1,h,218.6)
    assert.equal(frame.landmark(stops,false),undefined)
    assert.equal(frame.landmark([['观景台',155.1,218.6,2.12,24.54]],false),'观景台')
  }
  actor.position.y=-5.24
  assert.equal(frame.landmark(stops,false),'地下停车场')
  camera.position.set(155.1,90,510)
  camera.lookAt(155.1,0,218.6)
  assert.equal(frame.landmark(stops,true),undefined)
  // An underground walker must not shift the drone's aim below the campus.
  assert.equal(frame.landmark([...stops,['地面广场',155.1,218.6,0]],true),'地面广场')
  camera.lookAt(155.1,actor.position.y,218.6)
  assert.equal(frame.landmark([['低地操场',155.1,218.6,0]],true),'低地操场')
})

test('downloads include campus and time and avoid prohibited filename characters',()=>{
  const shot={area:'yuquan',campus:'玉泉',name:'樱花坡/出发?*\\',time:'08:45'}
  assert.equal(photoFilename(shot,false),'求是之城-玉泉-樱花坡_出发___-0845.png')
  assert.equal(photoFilename(shot,true),'求是之城-玉泉-樱花坡_出发___-0845-明信片.jpg')
})

test('分享只提供一张明信片，不夹带地址、存档或原图，只有点击才交给系统',async()=>{
  const shot={area:'haining',campus:'海宁',name:'东南河湾',time:'09:18'}
  const jpeg='data:image/jpeg;base64,/9j/2Q=='
  const calls:ShareData[]=[]
  const share=async(data:ShareData={})=>{calls.push(data)}
  for(const host of [{},{share},{share,canShare:()=>false},{share,canShare:()=>{throw new Error()}}]){
    assert.equal(shareableCard(shot,jpeg,host),undefined)
  }
  const send=shareableCard(shot,jpeg,{share,canShare:data=>data?.files?.[0].type==='image/jpeg'})
  assert.ok(send)
  assert.equal(calls.length,0)
  await send()
  assert.equal(calls.length,1)
  assert.deepEqual(Object.keys(calls[0]),['files'])
  const files=calls[0].files!
  assert.equal(files.length,1)
  assert.equal(files[0].name,'求是之城-海宁-东南河湾-0918-明信片.jpg')
  assert.deepEqual([...new Uint8Array(await files[0].arrayBuffer())],[255,216,255,217])
})
