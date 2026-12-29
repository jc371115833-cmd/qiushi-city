import {skipShortcut,moveAxes} from '../../../engine/controls'
import {gameKey} from '../../../platform/gameKeys'
import {shortcut} from './session'
import {viewport} from '../../../platform/viewport'
import {clamp} from './campus'
import type {Game} from './game'

export function bindInput(g:Game,playing:()=>boolean,act:(key:string)=>void,sensitivity:()=>number){
  const keys=new Set<string>()
  const stick=document.getElementById('stick')!,thumb=stick.querySelector('span')!
  const canvas=document.getElementById('world')!
  const dash=document.getElementById('dash')!
  let finger=-1,look=-1,boost=-1,forward=0,right=0,origin={x:0,y:0}
  function reset(){
    keys.clear();finger=look=boost=-1
    forward=right=0;thumb.style.transform=''
    dash.classList.remove('gold')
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
    const k=Math.max(1,Math.hypot(u,v)/42)
    thumb.style.transform='translate('+u/k+'px,'+v/k+'px)'
    right=u/k/42;forward=-v/k/42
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
    boost=e.pointerId;dash.classList.add('gold');return true
  },id=>{if(id===boost){boost=-1;dash.classList.remove('gold')}})
  capture(canvas,e=>{
    if(look!==-1)return false
    look=e.pointerId;origin=viewport.point(e);return true
  },id=>{if(id===look)look=-1})
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==look||!playing())return
    const p=viewport.point(e),factor=(g.lens?.0022:e.pointerType==='mouse'?.005:.008)*sensitivity()
    if(g.inVehicle)g.glance=1.8
    g.yaw-=(p.x-origin.x)*factor
    g.pitch=clamp(g.pitch-(p.y-origin.y)*factor,-.87,.88)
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
  return {reset,sample}
}
