import {clamp,dist} from './campus'
import {viewport} from '../../../platform/viewport'
import {chart} from './river-chart'
import type {Game} from './game'
import {Voyage,type Helm,type VoyageLog} from './voyage'

type Host={
  reset:()=>void,read:()=>Helm,photo:()=>void,leave:(log?:VoyageLog)=>void
}
export function helmPanel(game:Game,host:Host){
  const root=document.getElementById('helm')!
  const el=(id:string)=>document.getElementById(id)!
  const map=el('courseMap') as HTMLCanvasElement
  const context=map.getContext('2d')!
  const held=new Set<string>()
  const controls=Array.from(root.querySelectorAll<HTMLButtonElement>('[data-helm]'))
  const pressed=(s:string)=>Number(held.has(s))
  let last=-1
  let drag:{id:number,x:number,y:number}|undefined
  function reset(){
    host.reset();held.clear();drag=undefined
    for(const button of controls)button.classList.remove('pressed')
  }
  function redraw(v:Voyage){
    const text=(id:string,value:string)=>{
      const item=el(id)
      if(item.textContent!==value)item.textContent=value
    }
    const length=Math.round(dist(v,v.goal))
    root.dataset.step=String(v.stage)
    root.dataset.steady=String(v.steady>0)
    root.dataset.paused=String(v.paused)
    text('courseStep',(v.stage+1)+' / 3　'+v.stepLabel)
    text('sailTimer',v.elapsed.toFixed(1)+' s')
    text('courseHint',v.instruction)
    text('courseRange',length+' 米')
    text('boatSpeed',v.speed.toFixed(1)+' m/s')
    text('boatView',v.bow?'跟随视角':'船头视角')
    text('pilotPause',v.paused?'继续':'暂停')
    el('pilotAssist').setAttribute('aria-pressed',String(v.assisted))
    el('bearing').style.transform='rotate('+v.error+'rad)'
    el('moorLevel').style.width=clamp(v.steady/1.2*100,0,100)+'%'
    el('moored').hidden=!v.paused
    for(const button of controls)button.disabled=v.paused
    chart(context,map.width,v)
  }
  function start(span=0){
    reset()
    const v=game.voyage=new Voyage(span)
    game.plannedSpan=0
    v.assisted=true
    root.hidden=false
    root.focus({preventScroll:true})
    redraw(v)
    last=-1
  }
  function pause(){
    const v=game.voyage
    if(!v)return
    reset()
    v.paused=true
    root.focus({preventScroll:true})
    redraw(v)
  }
  function leave(log?:VoyageLog){
    reset()
    game.voyage=undefined
    root.hidden=true
    host.leave(log)
  }
  function act(key:string){
    const v=game.voyage
    if(!v)return
    if(key==='escape'){leave();return}
    if(key==='p'){host.photo();return}
    if(key==='e'){
      if(!v.paused){pause();return}
      v.paused=false
      v.pan=v.lift=0
      reset();root.focus({preventScroll:true})
    }
    if(v.paused)return
    if(key==='g')v.assisted=!v.assisted
    if(key==='v')v.bow=!v.bow
    redraw(v)
  }
  // Pausing freezes the clock, traffic, waves and rudder. Keep only the
  // orbit camera interactive so the player can compose an unobstructed shot.
  root.onpointerdown=e=>{
    if(!game.voyage?.paused||e.button!==0||drag||e.target!==root)return
    drag={id:e.pointerId,...viewport.point(e)}
    root.setPointerCapture(e.pointerId)
    e.preventDefault()
  }
  root.onpointermove=e=>{
    const v=game.voyage
    if(!v?.paused||!drag||drag.id!==e.pointerId)return
    const {x,y}=viewport.point(e)
    v.pan-=(x-drag.x)*.009
    v.lift=clamp(v.lift+(y-drag.y)*.024,-3.65,2.12)
    drag={id:e.pointerId,x,y}
  }
  root.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=undefined}
  for(const button of controls){
    const name=button.dataset.helm!
    const hold=()=>{
      if(!game.voyage||game.voyage.paused)return
      held.add(name)
      button.classList.add('pressed')
    }
    const release=()=>{
      held.delete(name)
      button.classList.remove('pressed')
    }
    button.onpointerdown=e=>{
      if(e.button!==0)return
      e.preventDefault()
      button.setPointerCapture(e.pointerId)
      hold()
    }
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=release
    button.onkeydown=e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();hold()}
    }
    button.onkeyup=e=>{if(e.key==='Enter'||e.key===' ')release()}
    button.onblur=release
  }
  for(const [id,key] of Object.entries({boatView:'v',pilotAssist:'g',pilotPause:'e',resumeBoat:'e',
    pilotLeave:'escape',saveBoatShot:'p',exitBoat:'escape'})){
    el(id).onclick=()=>act(key)
  }
  el('restartBoat').onclick=()=>start(game.voyage?.targetSpan)
  window.addEventListener('blur',pause)
  function step(dt:number){
    const v=game.voyage
    if(!v)return
    const keys=host.read()
    if(v.paused){
      v.pan+=keys.turn*2.4*dt
      v.lift=clamp(v.lift+keys.throttle*4.8*dt,-3.65,2.12)
      return
    }
    v.step(dt,{
      throttle:clamp(keys.throttle+pressed('forward')-pressed('reverse'),-1,1),
      turn:clamp(keys.turn+pressed('right')-pressed('left'),-1,1),
      brake:keys.brake||held.has('brake')
    })
    if(v.complete){leave(v.result());return}
    if(v.elapsed-last>=.05){redraw(v);last=v.elapsed}
  }
  return {start,act,step,pause,reset}
}
