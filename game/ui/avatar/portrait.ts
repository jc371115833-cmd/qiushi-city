import * as T from 'three'
import type {Profile,Measure} from '../../platform/identity'
import {editPortrait} from '../../platform/faceFit'
import {viewport} from '../../platform/viewport'
import {createBody,updateFace} from '../../engine/avatar/sculpt/body'
import type {StudentFactory} from '../../engine/avatar/student'
import {portraitPins} from './portraitPins'

type View='front'|'three'|'side'|'full'
type Hooks={
  edit:(key:Measure,value:number)=>void
  finish:()=>void
  label?:(key:Measure)=>string
  view:(v:View|'free')=>void
  model:(detailed:boolean)=>void
  prepared?:(detailed:boolean)=>void
}
const lights={
  day:[0xffeedb,2.1,0xffefd2,2.6,0xfffcf7,1.55],
  shade:[0xdae7ff,1.12,0xe5f7fc,1.92,0xe4f5ff,1.75],
  evening:[0xffc174,2.6,0xffd6aa,3.2,0xffe0d3,1.15],
}
const {clamp,lerp}=T.MathUtils

// The studio can be opened several times in one visit. Cache the neutral
// assets only. A cancelled editor must never share a fitted mesh with play.
let loading:Promise<StudentFactory|undefined>|undefined
async function prepare(){
  if(import.meta.env.MODE==='portable')return
  return loading??=import('../../engine/avatar/student')
    .then(({loadStudent})=>loadStudent())
    .catch(()=>{loading=undefined;return undefined})
}

export function portrait(canvas:HTMLCanvasElement,initial:Profile,look:number,points:HTMLElement,hooks:Hooks){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  renderer.setPixelRatio(clamp(devicePixelRatio||1,1.25,1.85))
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.08
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.035,10)
  const sun=new T.DirectionalLight(),edge=new T.DirectionalLight(),sky=new T.HemisphereLight(0xfffcf7,0xdfeae7)
  // One portrait-sized map. Keep the source fixed relative to the studio,
  // so light from the window moves across the face when the player rotates.
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.VSMShadowMap
  sun.position.set(2.4,4.5,4)
  sun.target.position.y=1
  sun.castShadow=true
  const shadow=sun.shadow
  shadow.mapSize.set(1024,1024)
  Object.assign(shadow.camera,{left:-1.1,right:1.1,top:1.1,bottom:-1.1,near:3,far:9})
  shadow.camera.updateProjectionMatrix()
  shadow.radius=3.5
  shadow.bias=-.00016
  shadow.normalBias=.0024
  shadow.intensity=.64
  shadow.autoUpdate=false
  edge.position.set(-2,3,-2.3)
  scene.add(sun,sun.target,edge,sky)
  function light(k:keyof typeof lights){
    const settings=lights[k]
    for(const [i,lamp] of [sun,edge,sky].entries()){
      lamp.color.set(settings[2*i]);lamp.intensity=settings[2*i+1]
    }
    sun.position.x=k==='evening'?-4:2.4
    shadow.needsUpdate=true
    schedule()
  }

  const focus=new T.Vector3()
  const pointers=new Map<number,T.Vector2>()
  let profile={...initial},figure:ReturnType<typeof createBody>,editor:ReturnType<typeof editPortrait>
  let factory:StudentFactory|undefined,detail:ReturnType<StudentFactory>|undefined
  let closed=false,frame=0,style='',changed=true,loaded=false
  let angle=0,target=0,full=false,wide=0,zoom=1,magnification=1,offset=0
  let enabled=false,group=-1
  const pins=portraitPins(points,{
    edit:hooks.edit,label:hooks.label,
    finish(){hooks.finish();schedule()},
  },()=>profile,()=>pointers.size>0)

  function release(){
    editor?.dispose();editor=undefined
    detail?.dispose();detail=undefined
    if(figure){figure.root.removeFromParent();figure.dispose()}
  }
  function refresh(){
    const key=[profile.base,profile.glasses,profile.hair,profile.dye,profile.skin,profile.original].join('/')
    if(style!==key||(!pins.dragging&&factory&&!detail)){
      release()
      style=key
      const portrait=profile.original?null:profile
      figure=createBody(0,true,Math.max(0,look-3),{look,face:profile.base,portrait})
      // Freeze the pose during a drag. Both models share these control bones.
      for(const limb of [figure.controls.left,figure.controls.right]){
        limb.arm.rotation.x=.09
        limb.elbow.rotation.x=-.25
      }
      if(factory){
        try{
          detail=factory(figure.controls,look,profile.base,portrait)
          editor=editPortrait(detail.model)
          if(!editor)throw new Error('模型没有可编辑的面部')
          figure.root.add(detail.model)
          figure.body.layers.disableAll()
        }catch{
          editor?.dispose();editor=undefined
          detail?.dispose();detail=undefined;factory=undefined
        }
      }
      scene.add(figure.root)
      pins.bind(editor)
      hooks.model(!!editor)
    }else if(!editor&&!profile.original)updateFace(figure,profile)
    if(!profile.original)editor?.update(profile)
    shadow.needsUpdate=true
    changed=false
  }
  function schedule(){
    if(!closed&&!frame)frame=requestAnimationFrame(draw)
  }
  function ease(a:number,b:number){return Math.abs(b-a)<.001?b:lerp(a,b,.32)}
  function draw(){
    frame=0
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    if(changed||(!pins.dragging&&factory&&!detail))refresh()
    const ratio=renderer.getPixelRatio()
    if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)){
      renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
    }
    // Keep chin handles and shoes clear of the bottom view controls.
    const aim=enabled&&group>=2?(group===2?-.024:-.052):-.00036*clamp(390-h,0,130)
    if(!pins.dragging){
      angle=ease(angle,target)
      wide=ease(wide,Number(full))
      magnification=ease(magnification,zoom)
      offset=ease(offset,aim)
      if(angle!==target||wide!==Number(full)||magnification!==zoom||offset!==aim)schedule()
    }
    if(figure.root.rotation.y!==angle)shadow.needsUpdate=true
    figure.root.rotation.y=angle
    if(editor)editor.skin.localToWorld(focus.set(0,26,19))
    else figure.controls.head.localToWorld(focus.set(0,.105,.016))
    const midBody=clamp(.79-(420-h)*.00145,.54,.79)
    const x=lerp(focus.x,0,wide),y=lerp(focus.y+.024+offset,midBody,wide),z=lerp(focus.z,0,wide)
    const close=Math.max(1.095,.68/camera.aspect)
    const far=Math.max(4.85,4.15/(1-Math.min(.4,clamp(.25*h,148,220)/h)),1.9/camera.aspect)
    const distance=lerp(close,far,wide)/magnification
    camera.position.set(x,y+lerp(.015,.19,wide),z+distance)
    camera.lookAt(x,y,z)
    renderer.render(scene,camera)
    pins.project(figure.controls.head,camera,angle,w,h,full||wide>.1)
    if(loaded&&(!factory||detail)){
      loaded=false
      hooks.prepared?.(!!editor)
    }
  }
  const framing=()=>!enabled?1:group<1?1.16:group===1?1.42:1.58
  function view(v:View){
    full=v==='full'
    const yaw=v==='side'?Math.PI/2:v==='three'?Math.PI/4:0
    target=angle+Math.atan2(Math.sin(yaw-angle),Math.cos(yaw-angle))
    zoom=full?1:framing()
    hooks.view(v)
    schedule()
  }
  function rotate(by:number){
    if(pins.dragging||!by)return
    target+=by
    hooks.view('free')
    schedule()
  }
  function scale(factor:number){
    if(pins.dragging)return
    zoom=clamp(zoom*factor,full?.83:.72,full?1.75:1.95)
    schedule()
  }
  const events=new AbortController(),{signal}=events
  canvas.addEventListener('pointerdown',e=>{
    if(pins.dragging||e.button!==0||pointers.size>=2)return
    canvas.setPointerCapture(e.pointerId)
    const {x,y}=viewport.point(e)
    pointers.set(e.pointerId,new T.Vector2(x,y))
  },{signal})
  canvas.addEventListener('pointermove',e=>{
    const p=pointers.get(e.pointerId)
    if(!p)return
    const {x,y}=viewport.point(e)
    if(pointers.size===1)rotate((x-p.x)*.011)
    else{
      const other=Array.from(pointers.values()).find(point=>point!==p)!
      const start=p.distanceTo(other)
      if(start>4)scale(Math.hypot(x-other.x,y-other.y)/start)
    }
    p.set(x,y)
  },{signal})
  const stop=(e:PointerEvent)=>pointers.delete(e.pointerId)
  canvas.addEventListener('pointerup',stop,{signal})
  canvas.addEventListener('pointercancel',stop,{signal})
  canvas.addEventListener('lostpointercapture',stop,{signal})
  canvas.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
    e.preventDefault()
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')rotate(e.key==='ArrowLeft'?-.2:.2)
    else scale(e.key==='ArrowUp'?1.1:1/1.1)
  },{signal})
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    scale(Math.exp(-.001*e.deltaY*(e.deltaMode?16:1)))
  },{signal,passive:false})
  // A pointer may stay captured while a mobile browser rotates the stage.
  function stopGesture(){pointers.clear();pins.release()}
  window.addEventListener('blur',stopGesture,{signal})
  window.addEventListener('resize',stopGesture,{signal})
  const resize=new ResizeObserver(schedule)
  resize.observe(canvas)
  light('day')
  // Let the portable model render immediately. Loading the student is optional
  // and a late result must never resurrect a studio that has already closed.
  void prepare().then(student=>{
    if(closed)return
    factory=student;loaded=true;schedule()
  })
  return {
    change(next:Profile){profile={...next};changed=true;schedule()},
    view,light,
    pins(show:boolean,n:number){
      if(enabled===show&&group===n)return
      const opening=show&&(!enabled||full||Math.cos(target)<-.1)
      enabled=show;group=n
      pins.select(show,n)
      if(opening)view('front')
      else if(!full)zoom=framing()
      schedule()
    },
    destroy(){
      closed=true
      events.abort();resize.disconnect();cancelAnimationFrame(frame)
      pins.destroy();release()
      shadow.dispose();renderer.dispose();renderer.forceContextLoss()
    },
  }
}
