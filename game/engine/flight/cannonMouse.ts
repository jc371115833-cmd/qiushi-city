import {gameMouseActive} from '../../platform/gameScreen'
import type {FlightSuit} from './flightSuit'

type Trigger = 'chest' | 'palm'

// A mouse only sends pointerdown for the first button of a chord. Track the
// owner until its bit clears, even when that arrives as a pointermove.
export class CannonMouse {
  private mask = 0
  private started = 0
  private travel = 0
  private canLatch = false
  latched = false

  get palm(){return this.mask===1}
  get chest(){return this.latched||this.mask===2||this.mask===4}
  clear(){
    this.mask=0
    this.latched=false
    this.canLatch=false
  }
  press(button:number,time:number){
    if(this.mask||button<0||button>2||this.latched&&button===0)return
    this.mask=button===0?1:button===2?2:4
    this.canLatch=button===2&&!this.latched
    this.latched=false
    this.started=time
    this.travel=0
  }
  update(buttons:number,time:number,dx:number,dy:number):Trigger|undefined{
    if(!this.mask)return
    this.travel+=Math.hypot(dx,dy)
    if(buttons&this.mask)return
    const palm=this.palm
    this.mask=0
    // Two separate clicks allow aim between them, with no held right button
    // for a browser or a mouse-gesture extension to interpret as navigation.
    if(this.canLatch&&time-this.started<=260&&this.travel<=6){
      this.latched=true
      return
    }
    return palm?'palm':'chest'
  }
}

export function bindCannonMouse(canvas:HTMLCanvasElement,suit:FlightSuit,active:()=>boolean,
  release:(trigger:Trigger)=>void,signal:AbortSignal){
  const mouse=suit.mouse,rack=suit.missiles
  const ready=()=>active()&&suit.canShoot&&gameMouseActive(canvas)
  // Leave all motion to the normal camera, including while a weapon is armed.
  // After an intentional unlock the canvas belongs to ordinary drag controls.
  canvas.addEventListener('pointerdown',e=>{
    if(!ready()||e.altKey||e.pointerType!=='mouse'||e.button<0||e.button>2)return
    if(e.button===0&&rack.aiming){
      e.stopImmediatePropagation()
      suit.salvo()
      return
    }
    if(e.button!==0&&suit.chestCooldown>0)return
    mouse.press(e.button,e.timeStamp)
  },{capture:true,signal})
  const suppress=(e:MouseEvent)=>{
    if((e.button===1||e.button===2)&&ready())e.preventDefault()
  }
  canvas.addEventListener('mousedown',suppress,{signal})
  canvas.addEventListener('auxclick',suppress,{signal})
  canvas.addEventListener('contextmenu',suppress,{signal})
  function update(e:PointerEvent){
    if(e.pointerType!=='mouse'||!mouse.palm&&!mouse.chest)return
    if(!ready()){suit.cancelInput();return}
    const shot=mouse.update(e.buttons,e.timeStamp,e.movementX,e.movementY)
    if(shot)release(shot)
  }
  window.addEventListener('pointermove',update,{capture:true,signal})
  window.addEventListener('pointerup',update,{capture:true,signal})
}
