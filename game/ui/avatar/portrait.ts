import * as T from 'three'
import {guestIndex,naturalTemplate,type Profile,type Measure} from '../../platform/identity'
import {editPortrait} from '../../platform/faceFit'
import {viewport} from '../../platform/viewport'
import {createBody,updateFace} from '../../engine/avatar/sculpt/body'
import type {StudentFactory} from '../../engine/avatar/student'
import {grove} from './grove'
import {guestRigOf,prepareGuest} from '../../engine/avatar/guests'
import {characterModule} from '../../engine/avatar/selection'
import {canopy} from '../../engine/avatar/canopy'
import {displayHazumi,prepareHazumi} from '../../engine/avatar/hazumi'
import {portraitPins} from './portraitPins'
import {portraitPose} from './portraitPose'
import {turntable} from './turntable'

type View='art'|'front'|'three'|'side'|'half'|'full'
type Hooks={
  edit:(key:Measure,value:number)=>void
  finish:()=>void
  tr:(text:string)=>string
  label?:(key:Measure)=>string
  view:(v:View|'free')=>void
  model:(detailed:boolean,character?:string)=>void
  guest?:(id:number,state:'loading'|'ready'|'error')=>void
  prepared?:(detailed:boolean,hazumiReady:boolean)=>void
  modeChange?:(open:boolean)=>void
}
const lights={
  day:[0xfff4ed,2.65,0xffefd6,4.8,0xe1ecff,.96],
  shade:[0xdeebff,1.62,0xe1f7ff,2.52,0xe6f4ff,1.45],
  evening:[0xffc580,2.68,0xffc489,4.7,0xffede1,1.08],
}
const {clamp,lerp}=T.MathUtils

// The studio can be opened several times in one visit. Cache the neutral
// assets only. A cancelled editor must never share a fitted mesh with play.
let loading:Promise<StudentFactory|undefined>|undefined
async function prepare(completeOutfit:boolean){
  if(import.meta.env.MODE==='portable')return
  const load=()=>import('../../engine/avatar/student')
    .then(({loadStudent})=>loadStudent(true,'library',completeOutfit))
  // A driver-only factory does not mean the editable heads are ready.
  if(completeOutfit)return load().catch(()=>undefined)
  return loading??=load().catch(()=>{loading=undefined;return undefined})
}

export function portrait(canvas:HTMLCanvasElement,initial:Profile,look:number,points:HTMLElement,hooks:Hooks){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  renderer.setPixelRatio(clamp(devicePixelRatio||1,1.25,1.85))
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.025
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.035,10)
  const sun=new T.DirectionalLight(),edge=new T.DirectionalLight(),sky=new T.HemisphereLight(0xfffcf7,0xffeadd)
  const bounce=new T.DirectionalLight(0xfff5ef,.42)
  bounce.position.set(-2.8,.35,2.55)
  // One portrait-sized map. Keep the source fixed relative to the studio,
  // so light from the window moves across the face when the player rotates.
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.VSMShadowMap
  sun.position.set(3.9,4.05,3.8)
  sun.target.position.y=1
  sun.castShadow=true
  const shadow=sun.shadow
  shadow.mapSize.set(1024,1024)
  Object.assign(shadow.camera,{left:-1.1,right:1.1,top:1.1,bottom:-1.1,near:3,far:9})
  shadow.camera.updateProjectionMatrix()
  shadow.radius=5
  shadow.bias=-.00016
  shadow.normalBias=.0048
  shadow.intensity=.69
  shadow.autoUpdate=false
  edge.position.set(-2.6,2.25,-2.55)
  scene.add(sun,sun.target,edge,sky,bounce)
  // Keep both shoes grounded when the player rotates the full-length view.
  // Fade each contact outwards without drawing a hard floor or a horizon.
  const floor=new T.Mesh(new T.PlaneGeometry(1.8,1.24),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 place;
      void main(){
        place=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 place;
      void main(){
        vec2 shoe=vec2(abs(place.x)-.158,place.y+.054);
        float pressure=exp(-dot(shoe*shoe,vec2(87.,46.)));
        float spread=exp(-dot(place*place,vec2(7.,13.)));
        gl_FragColor=vec4(.08,.14,.135,.37*pressure+.18*spread);
      }`,
  }))
  floor.rotation.x=-Math.PI/2
  floor.position.y=-.002
  const contact=floor.clone()
  contact.visible=false
  scene.add(floor,contact)
  let background:T.CanvasTexture|undefined
  let forest:ReturnType<typeof canopy>|undefined
  let lightMode:keyof typeof lights='day'
  function light(k:keyof typeof lights){
    lightMode=k
    const settings=lights[k]
    for(const [i,lamp] of [sun,edge,sky].entries()){
      lamp.color.set(settings[2*i]);lamp.intensity=settings[2*i+1]
    }
    sun.position.set(k==='evening'?-4:4.12,k==='evening'?2.75:4.48,4.86)
    edge.position.x=k==='evening'?2.6:-2.6
    bounce.position.x=k==='evening'?2.8:-2.8
    edge.position.y=2.25;edge.position.z=-2.55
    sky.groundColor.set(0xffeadd)
    bounce.intensity=.42
    if(profile.natural){
      // The skylight softens the silhouette away from the sunlit tree canopy.
      const sunset=k==='evening',cloud=k==='shade'
      sun.position.set(sunset?-3.8:3.7,3.7,2.94)
      sun.intensity=cloud?.91:sunset?1.96:1.46
      edge.position.set(sunset?2.8:1.32,3.25,-3.71)
      edge.color.set(sunset?0xffbf92:0xd4dcff)
      edge.intensity=cloud?2.36:4.03
      sky.color.set(sunset?0xffe9db:0xd2e0ff)
      sky.groundColor.set(sunset?0xdd9590:0xf6c7cc)
      sky.intensity=cloud?1.64:1.35
      bounce.intensity=cloud?.49:.43
    }
    shadow.needsUpdate=true
    schedule()
  }

  const focus=new T.Vector3(),level=new T.Quaternion()
  let exhibit:ReturnType<typeof turntable>|undefined
  const pointers=new Map<number,T.Vector2>()
  let factory:StudentFactory|undefined,driverOnly=false
  function previewFigure(p:Profile,native=false){
    // Use the same disposable control bones as the portable rig. Never share
    // fitted faces or articulated limbs between either actor and gameplay.
    const portrait=p.original?null:p.hazumi?{...p,hazumi:false}:p
    const actor=createBody(0,true,Math.max(0,look-3),{look,face:p.base,portrait})
    for(const limb of [actor.controls.left,actor.controls.right]){
      limb.arm.rotation.x=.09
      limb.elbow.rotation.x=-.25
    }
    let detail:ReturnType<StudentFactory>|undefined
    if(factory&&!native){
      try{
        detail=factory(actor.controls,look,p.base,portrait)
        actor.root.add(detail.model)
        actor.body.layers.disableAll()
      }catch{
        detail?.dispose()
        detail=undefined
        factory=undefined
      }
    }
    const release=actor.dispose
    actor.dispose=()=>{detail?.dispose();release()}
    return {...actor,syncModel:detail?.rig.sync}
  }
  type Person=ReturnType<typeof previewFigure>
  let profile={...initial},figure:Person,editor:ReturnType<typeof editPortrait>
  let courier:ReturnType<typeof displayHazumi>
  let hazumiReady=false
  let guest:ReturnType<typeof guestRigOf>
  let request=0,waiting=false,failed=false
  let closed=false,frame=0,style='',changed=true,loaded=false,modelChanged=false
  let angle=0,target=0,full=false,wide=0,zoom=1.17,magnification=1.17,offset=0
  let half=false,bust=0,art=false,pose=0
  let clearPose:(()=>void)|undefined
  let enabled=false,group=-1
  const pins=portraitPins(points,{
    edit:hooks.edit,label:hooks.label,
    finish(){hooks.finish();schedule()},
  },()=>profile,()=>pointers.size>0)

  const partnerLevel=new T.Quaternion()
  let partner:Person|undefined,partnerLight:ReturnType<typeof canopy>|undefined
  function pair(show:boolean,close:number,wide:number){
    if(!show){
      if(!partner)return
      partnerLight?.dispose();partnerLight=undefined
      partner.root.removeFromParent()
      partner.dispose();partner=undefined
      figure.root.position.set(0,0,0)
      floor.position.x=0;contact.visible=floor.visible=false
      shadow.needsUpdate=true
      return
    }
    if(!partner){
      const other=naturalTemplate(profile.template===1?0:1)
      // Both actors use the same loaded art and independent skeletons. The
      // second model is a temporary preview and has no access to the save.
      partner=previewFigure(other)
      portraitPose(partner.controls,other.template!,true)
      const head=partner.controls.head
      head.parent!.getWorldQuaternion(head.quaternion).invert()
      partnerLevel.copy(head.quaternion)
      partner.syncModel?.()
      partnerLight=canopy(partner.root)
      scene.add(partner.root)
    }
    const male=profile.template?partner:figure
    const female=profile.template?figure:partner
    // Turn each gaze a little towards the camera at close range. Reset to
    // the neutral pose before each advance so rotating cannot accumulate it.
    for(const actor of [male,female]){
      const head=actor.controls.head
      head.quaternion.copy(actor===figure?level:partnerLevel)
      head.rotateY((actor===male?.156:-.093)*close)
      head.rotateX((actor===male?.077:.027)*(1-wide))
      actor.syncModel?.()
    }
    const spacing=.36-.2*close+.062*wide
    male.root.position.set(-spacing,-.043*close,.088*(1-wide))
    female.root.position.set(spacing,.058*close,-.078*(1-wide))
    floor.position.x=-spacing;contact.position.x=spacing
    floor.visible=contact.visible=wide>.38
    floor.rotation.z=contact.rotation.z=figure.root.rotation.y
    partner.root.rotation.y=figure.root.rotation.y
    partnerLight!.density.value=lightMode==='day'?1:lightMode==='shade'?.26:.65
    shadow.needsUpdate=true
  }
  function release(){
    pair(false,0,0)
    forest?.dispose();forest=undefined
    clearPose?.()
    clearPose=undefined
    courier?.dispose()
    courier=undefined
    editor?.dispose()
    if(figure){figure.root.removeFromParent();figure.dispose()}
  }
  function refresh(){
    const key=[look,profile.guest,profile.original,!!factory,profile.hazumi,hazumiReady&&profile.hazumi,profile.base,profile.template,profile.build,profile.uniform,profile.realistic,profile.natural,profile.anime,profile.glasses,profile.hair,profile.dye,profile.skin].join('/')
    if(style!==key){
      release()
      // The studio owns its display mesh. A pending or unavailable model must
      // not trigger a second async attachment on top of the fallback.
      style=key
      // The supplied neutral pose keeps the cape, satchel and paper crane
      // in their original positions. Only the campus actor needs the walk rig.
      const native=!!profile.hazumi&&hazumiReady
      figure=previewFigure(profile,native)
      if(native){
        courier=displayHazumi(figure.root,profile,true)
        if(courier)figure.body.visible=false
        else hazumiReady=false
      }
      scene.add(figure.root)
      if(profile.natural){
        background??=grove()
        forest=canopy(figure.root)
      }
      scene.background=profile.natural?background!:null
      light(lightMode)
      guest=guestRigOf(figure.root)
      editor=courier||guest?undefined:editPortrait(figure.root)
      pins.bind(editor)
      // Freeze a neutral frame of the playable rig and level its head so
      // comparing changes and dragging vertices never inherits the idle sway.
      if(editor&&profile.template!=null&&!profile.uniform){
        clearPose=portraitPose(figure.controls,profile.template,profile.natural)
      }
      const head=figure.controls.head
      head.parent!.getWorldQuaternion(head.quaternion).invert()
      level.copy(head.quaternion)
      figure.syncModel?.()
      modelChanged=true
    }else if(!editor&&!courier&&!guest&&!profile.original)updateFace(figure,profile)
    courier?.update(profile)
    if(!profile.original)editor?.update(profile)
    shadow.needsUpdate=true
    changed=false
  }
  function schedule(){
    if(!closed&&!frame)frame=requestAnimationFrame(draw)
  }
  function ease(a:number,b:number){return Math.abs(b-a)<.001?b:lerp(a,b,.32)}
  function draw(time:number){
    frame=0
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h||waiting||failed)return
    if(changed&&(!figure||!pins.dragging&&!exhibit))refresh()
    else if(changed&&pins.dragging){
      if(editor)editor.update(profile)
      else updateFace(figure,profile)
      shadow.needsUpdate=true
    }
    const ratio=renderer.getPixelRatio()
    if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)){
      renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
    }
    // Keep chin handles and shoes clear of the bottom view controls.
    const aim=enabled&&group>=2?(group===2?-.024:-.052):-.00036*clamp(390-h,0,130)
    if(!pins.dragging&&!exhibit){
      angle=ease(angle,target)
      wide=ease(wide,Number(full))
      bust=ease(bust,Number(half))
      pose=ease(pose,Number(art))
      magnification=ease(magnification,zoom)
      offset=ease(offset,aim)
      if(angle!==target||wide!==Number(full)||bust!==Number(half)||pose!==Number(art)||magnification!==zoom||offset!==aim)schedule()
    }
    if(editor&&profile.template!=null){
      const id=profile.template
      const head=figure.controls.head
      const weight=exhibit?0:(pose+(profile.uniform?0:bust+wide*.65))*(profile.realistic ? .48 : profile.anime ? .68 : 1)
      head.quaternion.copy(level)
      head.rotateZ(weight*[-.261,.246,-.245,.324,.161,.269][id])
      head.rotateY(weight*[.335,-.186,.314,-.123,-.15,-.269][id])
      head.rotateX(weight*[-.094,-.036,-.043,-.052,-.117,-.022][id])
      figure.syncModel?.()
      if(bust!==Number(half)||wide!==Number(full)||pose!==Number(art))shadow.needsUpdate=true
    }
    const yaw=exhibit?.advance(time)??(angle-(courier ? .18*pose : 0))
    if(figure.root.rotation.y!==yaw)shadow.needsUpdate=true
    figure.root.rotation.y=yaw
    floor.rotation.z=angle
    floor.visible=!exhibit&&wide>.6
    if(guest)guest.faceCenter(focus)
    else if(courier)figure.root.localToWorld(focus.set(0,1.465,.005))
    else if(editor)editor.skin.localToWorld(editor.skin.userData.scholar?focus.set(0,1.465,.005):focus.set(0,26,19))
    else figure.controls.head.localToWorld(focus.set(0,.105,.016))
    if(exhibit)exhibit.frame(focus,w,h)
    else studioCamera(h)
    if(profile.natural&&background){
      const factor=lightMode==='day'?1:lightMode==='shade'?.26:.65
      if(forest)forest.density.value=factor * (guest ? .38 : 1)
      const fullFrame=exhibit?exhibit.fullLength:wide
      const crop=.70+.30*fullFrame
      const ratio=camera.aspect/1.6
      background.repeat.set(crop*Math.min(1,ratio),crop*Math.min(1,1/ratio))
      background.offset.set(.5*(1-background.repeat.x),(.99-.97*fullFrame)*(1-background.repeat.y))
      scene.backgroundIntensity=lightMode==='shade'?.61:lightMode==='evening'?.7:.86
    }
    renderer.render(scene,camera)
    // Building the rig is not a visible frame. Keep the cover until the
    // selected mesh has also reached this canvas, including on the stage.
    if(modelChanged){
      modelChanged=false
      const id=guestIndex(profile)
      if(id!==undefined)hooks.guest?.(id,guest?'ready':'error')
      hooks.model(!!editor||!!courier||!!guest,courier||guest?characterModule(profile):undefined)
    }
    if(!exhibit&&!courier&&!guest)pins.project(figure.controls.head,camera,angle,w,h,art||full||half||wide+bust+pose>.1)
    if(loaded&&!changed){
      loaded=false
      hooks.prepared?.(!!editor||!!courier||!!guest,profile.hazumi?hazumiReady:!!factory)
    }
  }
  function studioCamera(h:number){
    // The short illustrated rig has a larger head in proportion to its
    // standing height. Frame the eyes and the feet independently.
    const mini=guest?.mini
    const frame=guest?.frame
    const frameScale=frame?frame.height/1.76:mini ? .76 : 1
    const midBody=clamp(.79-(420-h)*.00145,.54,.79)*frameScale
    const x=focus.x*(1-wide-bust),z=focus.z*(1-wide-bust)
    const y=lerp(focus.y+.024+offset-.032*pose,midBody,wide)-bust*((mini ? .157 : .312)+.0003*clamp(510-h,0,180))
    const crown=frame?.crown??0
    const close=guest?Math.max(mini?1.72:1.46,crown*6.05,Math.max(mini?1.29:.99,crown*5.2)/camera.aspect):courier||editor?.skin.userData.scholar?Math.max(1.19,.79/camera.aspect):Math.max(1.095,.68/camera.aspect)
    // The compact controls sit at the corners. Reserve the central lower
    // row for camera angles, without shrinking the figure twice on phones.
    const gutter=clamp(.25*h,94,220)
    const far=Math.max(4.85,4.15/(1-Math.min(.4,gutter/h)),1.9/camera.aspect)*frameScale
    const distance=(lerp(close,far,wide)+(Math.max(2.54,crown*6.43,1.46/camera.aspect)-close)*bust)/magnification
    camera.position.set(x,y+lerp(.038,.19,wide),z+distance)
    camera.lookAt(x,y,z)
  }
  const framing=()=>!enabled?1.17:group<1?1.2:group===1?1.42:1.58
  function view(v:View){
    art=v==='art'
    full=v==='full'
    half=v==='half'
    const yaw=v==='side'?Math.PI/2:v==='three'?Math.PI/4:0
    target=angle+Math.atan2(Math.sin(yaw-angle),Math.cos(yaw-angle))
    zoom=full||half?1:art?1.125:framing()
    hooks.view(v)
    schedule()
  }
  function rotate(by:number){
    if(pins.dragging||!by)return
    if(exhibit)return exhibit.drag(by,0)
    target+=by
    hooks.view('free')
    schedule()
  }
  function scale(factor:number){
    if(pins.dragging)return
    if(exhibit)return exhibit.scale(factor)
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
    if(pointers.size===1){
      const yaw=(x-p.x)*.011
      if(exhibit)exhibit.drag(yaw,(y-p.y)*.003)
      else rotate(yaw)
    }else{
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
  function prepareFigure(ticket:number,completeOutfit=false){
    if(factory&&(!driverOnly||completeOutfit))return
    factory=undefined
    // prepare() shares an in-flight load and clears its cache on failure.
    // A new card selection can retry without reopening the whole editor.
    return prepare(completeOutfit).then(student=>{
      if(closed||ticket!==request)return
      factory=student
      driverOnly=completeOutfit
      loaded=changed=true
      schedule()
    })
  }
  function loadSelection(){
    const id=guestIndex(profile)
    const ticket=++request
    failed=false
    hazumiReady=false
    waiting=id!==undefined||!!profile.hazumi
    if(profile.hazumi){
      // The native studio mesh has its own pose, independent of the student
      // skeleton. A stalled face atlas must not block a ready Hazumi.
      void prepareHazumi().then(ok=>{
        if(closed||ticket!==request)return
        waiting=false
        hazumiReady=ok
        if(!ok)void prepareFigure(ticket)
        loaded=changed=true
        schedule()
      })
      return
    }
    const prepared=prepareFigure(ticket,id!==undefined)
    if(id===undefined){schedule();return}
    hooks.guest?.(id,'loading')
    void Promise.all([prepared,prepareGuest(id)]).then(([,ok])=>{
      if(closed||ticket!==request)return
      waiting=false
      if(!ok||!factory){failed=true;hooks.guest?.(id,'error');return}
      style=''
      changed=true
      schedule()
    })
  }
  loadSelection()
  function leaveStage(){
    if(!exhibit)return
    pointers.clear()
    exhibit.dispose()
    exhibit=undefined
    hooks.modeChange?.(false)
    schedule()
  }
  return {
    change(next:Profile,nextLook=look){
      look=nextLook
      const prev=guestIndex(profile),wasCourier=profile.hazumi
      profile={...next}
      changed=true
      if(wasCourier!==profile.hazumi||prev!==guestIndex(profile)||
        profile.hazumi&&!waiting&&!hazumiReady||prev!==undefined&&(failed||!guest&&!waiting)){
        leaveStage()
        loaded=true
        loadSelection()
      }
      else schedule()
    },
    view,light,
    stage(){
      if(closed||waiting||failed||exhibit||pins.dragging||!canvas.closest('.q-preview'))return
      pointers.clear()
      if(!figure||changed)refresh()
      shadow.needsUpdate=true
      exhibit=turntable(canvas,scene,camera,figure,lightMode,light,schedule,leaveStage,hooks.tr,profile.natural&&!guest&&editor?pair:undefined)
      hooks.modeChange?.(true)
      schedule()
    },
    pins(show:boolean,n:number){
      if(enabled===show&&group===n)return
      const opening=show&&(!enabled||full||half||art||Math.cos(target)<-.1)
      enabled=show;group=n
      pins.select(show,n)
      if(opening)view('front')
      else if(!full&&!half&&!art)zoom=framing()
      schedule()
    },
    destroy(){
      closed=true
      leaveStage()
      events.abort();resize.disconnect();cancelAnimationFrame(frame)
      pins.destroy();release()
      floor.geometry.dispose();floor.material.dispose()
      background?.dispose();shadow.dispose();renderer.dispose();renderer.forceContextLoss()
    },
  }
}
