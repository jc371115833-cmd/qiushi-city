import {skipShortcut,moveAxes} from '../../../engine/controls'
import {scenePointers} from '../../../engine/controls/pointer'
import {bindPlayKeys,gameKey} from '../../../platform/gameKeys'
import {shortcut} from './session'
import {clamp} from './campus'
import type {Game} from './game'
import type {createView} from './view'

type CameraInput=Pick<Awaited<ReturnType<typeof createView>>,'turn'|'zoom'|'portrait'>
export function bindInput(g:Game,playing:()=>boolean,act:(key:string)=>void,sensitivity:()=>number,view:CameraInput,notify:(text:string)=>void){
  const keys=new Set<string>()
  const dash=document.getElementById('run')!
  const pointers=scenePointers({
    canvas:document.getElementById('world') as HTMLCanvasElement,stick:document.getElementById('joystick')!,
    active:()=>playing()&&!g.film&&!g.voyage,walk:()=>!g.lens,turn:view.turn,zoom:view.zoom,
    mouse:{enabled:()=>!g.lens&&!g.film&&!view.portrait,notify},
  })
  let boost:number|undefined
  function reset(){
    keys.clear();pointers.clear();boost=undefined
    dash.setAttribute('aria-pressed','false')
  }
  bindPlayKeys(playing,e=>{
    if(skipShortcut(e)||document.querySelector('dialog[open]'))return
    if(e.target instanceof HTMLButtonElement&&(e.key==='Enter'||e.key===' ')&&e.target.matches(':focus-visible'))return
    const code=gameKey(e),key=shortcut(code)
    if(!playing()&&key!=='escape'&&key!=='enter'&&key!==' ')return
    // Otherwise this same Escape key also cancels the native pause dialog just opened.
    if(key==='escape'||code==='Space'||code.startsWith('Arrow'))e.preventDefault()
    if(playing())keys.add(code)
    if(key&&!e.repeat)act(key)
  })
  window.addEventListener('keyup',e=>keys.delete(gameKey(e)),true)
  window.addEventListener('blur',reset)
  document.addEventListener('visibilitychange',reset)
  dash.addEventListener('pointerdown',e=>{
    if(!playing()||boost!==undefined||e.button!==0)return
    e.preventDefault();dash.setPointerCapture(e.pointerId)
    boost=e.pointerId;dash.setAttribute('aria-pressed','true')
  })
  for(const type of ['pointerup','pointercancel','lostpointercapture'] as const){
    dash.addEventListener(type,e=>{
      if(e.pointerId!==boost)return
      boost=undefined;dash.setAttribute('aria-pressed','false')
    })
  }
  const axis=(a:string,b:string)=>Number(keys.has(a))-Number(keys.has(b))
  function sample(dt:number){
    // Archival retakes keep their keyboard framing. Film uses the same
    // arrow keys to skip shots and never feeds them to the walking solver.
    if(g.lens){
      g.yaw+=axis('ArrowRight','ArrowLeft')*dt*.54*sensitivity()
      g.pitch=clamp(g.pitch+axis('ArrowDown','ArrowUp')*dt*.47*sensitivity(),-.87,.88)
    }
    if(g.inVehicle&&pointers.dragging)g.glance=1.8
    const axes=moveAxes(keys,pointers.x,pointers.forward,g.inVehicle,!g.lens)
    return {right:axes.x,forward:axes.forward,run:boost!==undefined||axes.fast}
  }
  function helm(){
    return {
      throttle:axis('KeyW','KeyS')+axis('ArrowUp','ArrowDown'),
      turn:axis('KeyD','KeyA')+axis('ArrowRight','ArrowLeft'),
      brake:keys.has('Space')
    }
  }
  return {reset,sample,helm,enter:pointers.enter}
}
