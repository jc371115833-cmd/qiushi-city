import {skipShortcut,moveAxes} from '../../../engine/controls'
import {heldButton,scenePointers} from '../../../engine/controls/pointer'
import {drivingButtons} from '../../../ui/hud/driving'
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
  const sprint=heldButton(dash,playing)
  const driving=()=>g.inVehicle&&!g.flight&&!g.patrol?.stopped
  const drivePad=drivingButtons(()=>driving()&&playing(),()=>act('horn'))
  const brake=heldButton(document.getElementById('brake')!,()=>playing()&&g.inVehicle&&!g.tour?.automatic)
  function reset(){
    keys.clear();pointers.clear();sprint.clear();brake.clear();drivePad.clear()
    g.clearStride()
  }
  bindPlayKeys(playing,e=>{
    if(skipShortcut(e)||document.querySelector('dialog[open]'))return
    if(e.target instanceof HTMLButtonElement&&(e.key==='Enter'||e.key===' ')&&e.target.matches(':focus-visible'))return
    const code=gameKey(e),key=shortcut(code,undefined,e.shiftKey,driving())
    if(!playing()&&key!=='escape'&&key!=='enter'&&key!==' ')return
    if(key==='rear'||key==='horn'){
      e.preventDefault()
      if(!e.repeat){
        if(key==='rear')keys.add(code)
        else act('horn')
      }
      return
    }
    // Otherwise this same Escape key also cancels the native pause dialog just opened.
    if(key==='escape'||code==='Space'||code.startsWith('Arrow'))e.preventDefault()
    if(playing())keys.add(code)
    if(key&&!e.repeat)act(key)
  })
  window.addEventListener('keyup',e=>{
    const code=gameKey(e)
    if(code==='KeyX')g.rear=false
    keys.delete(code)
  },true)
  window.addEventListener('blur',reset)
  const axis=(a:string,b:string)=>Number(keys.has(a))-Number(keys.has(b))
  function sample(dt:number){
    g.rear=drivePad.pressed||driving()&&keys.has('KeyX')
    // Archival retakes keep their keyboard framing. Film uses the same
    // arrow keys to skip shots and never feeds them to the walking solver.
    if(g.lens){
      g.yaw+=axis('ArrowRight','ArrowLeft')*dt*.54*sensitivity()
      g.pitch=clamp(g.pitch+axis('ArrowDown','ArrowUp')*dt*.47*sensitivity(),-.87,.88)
    }
    if(g.inVehicle&&pointers.dragging)g.glance=1.8
    const axes=moveAxes(keys,pointers.x,pointers.forward,g.inVehicle&&!g.flight,!g.lens)
    return {right:axes.x,forward:axes.forward,run:sprint.pressed||axes.fast,brake:keys.has('Space')||brake.pressed}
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
