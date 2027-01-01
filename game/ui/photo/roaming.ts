import {gameKey} from '../../platform/gameKeys'
import type {Object3D,PerspectiveCamera,Vector3} from 'three'
import {keyAction,skipShortcut} from '../../engine/controls'
import {scenePointers} from '../../engine/controls/pointer'
import {frameCamera,type PhotoStop} from '../../engine/camera/roaming'
import {campusName} from '../../gameplay/campuses'
import type {Profile} from '../../gameplay/profile'
import {PhotoView,photoMarkup} from './view'
import {clearOnTurn} from '../rotation'

interface RoamingPhoto {
  area:string
  campusEn?:string
  english?:()=>boolean
  landmarkName?:(name:string)=>string
  canvas:HTMLCanvasElement
  camera:PerspectiveCamera
  hud:HTMLElement
  actor:Object3D
  mode:()=>number
  portrait:()=>boolean
  stops:readonly PhotoStop[]
  profile:Profile
  clear:()=>void
  notify:(text:string)=>void
  subject?:()=>{name:string;caption:string;series?:string;capture:()=>void}|undefined
}

interface FollowShot {
  mm:number
  target:(dt:number)=>Vector3
}

export function createRoamingPhoto({
  area,canvas,camera,hud,actor,mode,portrait,stops,profile,clear,notify,
  campusEn,english=()=>false,landmarkName=name=>name,subject,
}:RoamingPhoto){
  const home=campusName(area)
  const campus=()=>english()&&campusEn?campusEn:home
  const place=document.getElementById('place')!,clock=document.getElementById('clock')!
  document.getElementById('stage')!.insertAdjacentHTML('beforeend',photoMarkup(home))
  const view=new PhotoView(notify,english)
  let rig:ReturnType<typeof frameCamera>|undefined
  let follow:FollowShot|undefined
  let dirty=false,pending=false
  const arrows=new Set<string>()
  const blocked=()=>document.hidden||!!document.querySelector('dialog[open]')
  const pointers=scenePointers({
    canvas,stick:document.getElementById('joystick')!,
    active:()=>!!rig&&!view.album&&!blocked(),walk:()=>false,
    turn(dx,dy){rig?.turn(dx,dy,profile.state.sensitivity);dirty=true},
    zoom(delta){if(delta)zoom(Math.sign(delta))},
  })
  function open(shot?:FollowShot){
    if(rig||hud.inert||blocked())return
    clear()
    hud.inert=true
    follow=shot
    rig=frameCamera(camera,actor,!!follow)
    if(follow){
      if(!rig.hidden)rig.toggle()
      rig.follow(follow.target(0),follow.mm)
    }
    view.show(campusEn?campus():undefined)
    if(follow)view.recenter()
    else view.avatar(rig.hidden,rig.canHide)
    dirty=true
  }
  function close(){
    if(!rig)return
    release()
    view.close()
    rig.restore()
    rig=undefined
    follow=undefined
    clear()
    hud.inert=false
  }
  function zoom(dir:number){
    rig?.zoom(dir)
    dirty=true
  }
  function action(command:string){
    if(!rig||blocked())return
    if(command==='photoBack')return close()
    if(view.album){
      if(command==='retake'){view.show();dirty=true}
      if(command==='savePicture'||command==='saveClean')view.save(command==='savePicture')
      return
    }
    if(command==='recenter'&&follow)rig.follow(follow.target(0),follow.mm)
    if(command==='avatar'&&!follow){
      rig.toggle()
      view.avatar(rig.hidden,rig.canHide)
      dirty=true
    }
    if(command==='photoMinus'||command==='photoPlus')zoom(command==='photoPlus'?-1:1)
    if(command==='snap')pending=true
  }
  for(const panel of [view.camera,view.review]){
    panel.addEventListener('click',event=>{
      const button=(event.target as Element).closest<HTMLButtonElement>('button[data-act]')
      if(!button?.dataset.act)return
      action(button.dataset.act)
      button.blur()
    })
  }
  window.addEventListener('keydown',event=>{
    if(!rig||skipShortcut(event)||blocked())return
    const code=gameKey(event)
    if((code==='Enter'||code==='Space')&&event.target instanceof HTMLButtonElement&&event.target.matches(':focus-visible'))return
    if(!view.album&&code.startsWith('Arrow')){
      event.preventDefault()
      arrows.add(code)
      return
    }
    const key=keyAction(code)
    const enter=code==='Enter'||code==='NumpadEnter'
    const command=key==='escape'||key==='photo'||view.album&&enter?'photoBack':
      code==='Space'||enter?'snap':code==='Equal'||code==='NumpadAdd'?'photoPlus':code==='Minus'||code==='NumpadSubtract'?'photoMinus':''
    if(!command)return
    // Closing unblocks gameplay immediately. Consume the same P or Escape here.
    event.preventDefault()
    event.stopPropagation()
    if(!event.repeat)action(command)
  },true)
  window.addEventListener('keyup',event=>arrows.delete(gameKey(event)))
  function release(){
    arrows.clear()
    pointers.clear()
    pending=false
    dirty=true
  }
  // The shutter may already be waiting for the next frame. Only the
  // previous coordinate system's fingers are obsolete after a turn.
  clearOnTurn(pointers.clear)
  window.addEventListener('blur',release)
  document.addEventListener('visibilitychange',release)

  function frame(render:()=>void,redraw:boolean,dt:number){
    if(!rig||view.album||!(follow||arrows.size||pending||dirty||redraw)||blocked())return
    if(arrows.size){
      const x=Number(arrows.has('ArrowRight'))-Number(arrows.has('ArrowLeft'))
      const y=Number(arrows.has('ArrowDown'))-Number(arrows.has('ArrowUp'))
      rig.turn(x*dt*447,y*dt*300,profile.state.sensitivity)
    }
    if(follow)rig.follow(follow.target(pending?0:dt))
    const selfie=portrait(),aerial=mode()===2
    const shot=!selfie&&!aerial?subject?.():undefined
    const landmark=selfie?undefined:rig.landmark(stops,aerial)
    const en=english()
    const name=shot?.name??(landmark?landmarkName(landmark):place.textContent?.trim()||campus()+(en?'':'校区'))
    const kind=selfie?(en?'Portrait':'人像'):aerial?(en?'Aerial':'航拍'):mode()===1?(en?'First person':'第一人称'):''
    const label=kind&&!shot?kind+' · '+name:name
    view.frame(label,!!landmark||!!shot,camera.fov,camera.aspect)
    render()
    dirty=false
    if(!pending)return
    release()
    const time=clock.textContent?.trim()||''
    const caption=shot?.caption??(landmark?(en?'Landmark · ':'地标摄影 · '):'')+label
    view.shutter(canvas,{campus:campus(),area,name,time,english:en,series:shot?.series},caption,()=>{
      shot?.capture()
      return true
    })
  }
  return {open,close,frame,get active(){return !!rig}}
}
