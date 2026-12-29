import {skipShortcut,moveAxes} from '../../../engine/controls'
import {shortcut} from './session'
import {viewport} from '../../../platform/viewport'
import {focusGame,gameKey} from '../../../platform/gameKeys'
import {bindGameMouse} from '../../../platform/gameScreen'
import {clamp} from './campus'
import type {Game} from './game'

export function bindInput(g:Game,playing:()=>boolean,act:(key:string)=>void,sensitivity:()=>number,notify:(text:string)=>void){
  const keys=new Set<string>()
  const stick=document.getElementById('stick')!,thumb=stick.querySelector('span')!
  const canvas=document.getElementById('world') as HTMLCanvasElement
  const dash=document.getElementById('dash')!
  let finger=-1,look=-1,boost=-1,forward=0,right=0,origin={x:0,y:0}
  function reset(){
    keys.clear();finger=look=boost=-1
    forward=right=0;thumb.style.transform=''
    dash.setAttribute('aria-pressed','false')
  }
  document.addEventListener('keydown',e=>{
    if(skipShortcut(e)||document.querySelector('dialog[open]'))return
    if(e.target instanceof HTMLButtonElement&&(e.key==='Enter'||e.key===' ')&&e.target.matches(':focus-visible'))return
    const code=gameKey(e),key=shortcut(code)
    if(!playing()&&key!=='escape'&&key!=='enter')return
    // Do not let the browser cancel the pause dialog opened by this same key.
    if(key==='escape'||code==='Space'||code.startsWith('Arrow'))e.preventDefault()
    keys.add(code)
    if(key&&!e.repeat)act(key)
  })
  document.addEventListener('keyup',e=>keys.delete(gameKey(e)))
  window.addEventListener('blur',reset)
  document.addEventListener('visibilitychange',reset)
  function steer(e:PointerEvent){
    if(e.pointerId!==finger)return
    const {x,y}=viewport.point(e),b=viewport.box(stick)
    const u=x-b.left-b.width/2,v=y-b.top-b.height/2
    const reach=b.width*.31,k=Math.max(1,Math.hypot(u,v)/reach)
    thumb.style.transform='translate('+u/k+'px,'+v/k+'px)'
    right=u/k/reach;forward=-v/k/reach
  }
  function capture(el:HTMLElement,begin:(e:PointerEvent)=>boolean,end:(id:number)=>void){
    el.addEventListener('pointerdown',e=>{
      if(playing()&&e.button===0&&begin(e)){
        e.preventDefault();el.setPointerCapture(e.pointerId)
      }
    })
    for(const type of ['pointerup','pointercancel','lostpointercapture'] as const){
      el.addEventListener(type,e=>end(e.pointerId))
    }
  }
  capture(stick,e=>{
    if(finger!==-1)return false
    finger=e.pointerId;steer(e);return true
  },id=>{if(id===finger){finger=-1;forward=right=0;thumb.style.transform=''}})
  stick.addEventListener('pointermove',steer)
  capture(dash,e=>{
    if(boost!==-1)return false
    boost=e.pointerId;dash.setAttribute('aria-pressed','true');return true
  },id=>{if(id===boost){boost=-1;dash.setAttribute('aria-pressed','false')}})
  function turn(dx:number,dy:number,touch=false){
    const factor=(g.lens?.0022:touch?.008:.005)*sensitivity()
    if(g.inVehicle)g.glance=1.8
    g.yaw-=dx*factor
    g.pitch=clamp(g.pitch-dy*factor,-.87,.88)
  }
  bindGameMouse(canvas,()=>playing()&&!g.voyage&&!g.lens,turn,notify,()=>look===-1)
  capture(canvas,e=>{
    if(g.voyage||look!==-1||document.pointerLockElement===canvas)return false
    if(e.pointerType==='mouse')focusGame(canvas)
    look=e.pointerId;origin=viewport.point(e);return true
  },id=>{if(id===look)look=-1})
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==look||!playing())return
    const p=viewport.point(e)
    turn(p.x-origin.x,p.y-origin.y,e.pointerType!=='mouse')
    origin=p
  })
  const axis=(a:string,b:string)=>Number(keys.has(a))-Number(keys.has(b))
  function sample(dt:number){
    const pan=(g.lens?.54:2.4)*sensitivity()
    if(g.inVehicle&&(look!==-1||axis('ArrowRight','ArrowLeft')))g.glance=1.8
    g.yaw+=axis('ArrowRight','ArrowLeft')*dt*pan
    g.pitch=clamp(g.pitch+axis('ArrowDown','ArrowUp')*dt*(g.lens?.47:1.4)*sensitivity(),-.87,.88)
    const axes=moveAxes(keys,right,forward,g.inVehicle,false)
    return {right:axes.x,forward:axes.forward,run:boost!==-1||axes.fast}
  }
  function helm(){
    return {
      throttle:axis('KeyW','KeyS')+axis('ArrowUp','ArrowDown'),
      turn:axis('KeyD','KeyA')+axis('ArrowRight','ArrowLeft'),
      brake:keys.has('Space')
    }
  }
  return {reset,sample,helm}
}
