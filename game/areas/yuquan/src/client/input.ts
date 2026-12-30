import {libraryKey} from '../ui/games/libraryUI'
import {pauseAction} from '../../../../ui/pause'
import {getControlScheme,keyAction,mountShortcut,moveAxes,onControlChange,skipShortcut} from '../../../../engine/controls'
import {scenePointers} from '../../../../engine/controls/pointer'
import {drivingButtons} from '../../../../ui/hud/driving'
import {gameKey,bindPlayKeys} from '../../../../platform/gameKeys'
import {exitGameFullscreen} from '../../../../platform/gameScreen'
import {directionKeys} from '../activities/study/eagle'
import {neutral,type Controls} from '../state'
import type {Game} from '../game'
import type {CameraRig} from './camera'
import {clamp} from '../math'
import {el,hint} from '../ui/ui'
type Mode='drone'|'airAlbum'|'concert'|'wave'|'title'|'game'|'panel'|'camera'|'album'|'celebrate'
const localKeys:Record<string,string>={
  Digit8:'suit',Numpad8:'suit',Tab:'map',Enter:'enter',NumpadEnter:'enter'
}
const freeKeys:Record<string,string>={KeyN:'music',KeyV:'dance'}
const legacyKeys:Record<string,string>={KeyO:'music',KeyZ:'dance'}
const controlKeys=['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyX','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']
export class Input{
  private down=new Set<string>()
  private drivePad=drivingButtons(()=>!!this.g.p.ride&&this.mode()==='game'&&!this.g.active?.descent&&!this.g.active?.climb&&!this.g.active?.cargo)
  private keyboard=new Set<string>()
  private pointers:ReturnType<typeof scenePointers>
  private pointerKeys=new Map<number,string>()
  private jump=false
  private palm=false
  private chest=false
  private chestRelease=false
  private release=false
  private armored=false
  private touchMode=false
  get touch(){return this.touchMode||this.g.options.touch}
  constructor(private g:Game,private rig:CameraRig,private mode:()=>Mode,private act:(s:string)=>void,private unlock:()=>void,private lifeAction=()=>false){
    this.touchMode=matchMedia('(pointer:coarse)').matches
    this.refresh()
    onControlChange(()=>this.clear())
    document.addEventListener('focusin',e=>{
      if(e.target instanceof Element&&e.target.closest('dialog[open]'))this.clear()
    })
    bindPlayKeys(()=>this.mode()==='game',e=>{
      if(skipShortcut(e)||document.querySelector('dialog[open]')||e.composedPath().some(node=>node instanceof HTMLDialogElement))return
      const k=gameKey(e),mode=this.mode()
      if(!k)return
      if(k==='Escape'&&mode==='game'&&exitGameFullscreen()){e.preventDefault();return}
      const tab=mode==='panel'?el('panel').dataset.tab:undefined
      const book=libraryKey(k,mode,tab,this.g)
      if(book){
        e.preventDefault()
        if(!e.repeat)this.act(book)
        return
      }
      if(tab==='library'&&(k==='ArrowUp'||k==='ArrowDown')){
        const buttons=Array.from(el('panel').querySelectorAll<HTMLButtonElement>('.lib-lift button:enabled'))
        if(buttons.length){
          e.preventDefault()
          const i=buttons.findIndex(button=>button===e.target)
          const next=i<0?(k==='ArrowUp'?buttons.length-1:0):(i+(k==='ArrowUp'?-1:1)+buttons.length)%buttons.length
          buttons[next].focus()
          return
        }
      }
      if(tab==='shop'&&k==='KeyL'){
        e.preventDefault()
        if(!e.repeat)this.act('latteStart')
        return
      }
      if(tab==='latte'&&!(e.target instanceof HTMLButtonElement&&k==='Space'&&e.target.matches(':focus-visible'))){
        const cmd=k.startsWith('Arrow')?'cupArrow.'+k.slice(5):k==='Space'?'cupPen':
          /^(Digit|Numpad)[1-4]$/.test(k)?'cupPick.'+(Number(k.slice(-1))-1):k==='Backspace'?'cupUndo':''
        if(cmd){
          e.preventDefault()
          if(!e.repeat||k.startsWith('Arrow'))this.act(cmd)
          return
        }
      }
      if(tab==='print'&&/^(Digit|Numpad)[1-8]$/.test(k)){
        e.preventDefault()
        if(!e.repeat)this.act('swap.'+(Number(k.slice(-1))-1))
        return
      }
      if(mode==='panel'&&el('panel').dataset.tab==='street'&&k.startsWith('Arrow')){
        e.preventDefault()
        if(!e.repeat)this.act('guideKey.'+k.slice(5))
        return
      }
      if(mode==='panel'&&el('panel').dataset.tab==='eagle'&&Object.hasOwn(directionKeys,k)){
        e.preventDefault()
        if(!e.repeat)this.act('orient.'+directionKeys[k])
        return
      }
      if(mode==='drone'&&/^(Digit|Numpad)[1-6]$/.test(k)){
        e.preventDefault()
        if(!e.repeat)this.act('airGo.'+(Number(k.slice(-1))-1))
        return
      }
      if((mode==='camera'||mode==='drone')&&['Equal','Minus','NumpadAdd','NumpadSubtract'].includes(k)){
        e.preventDefault()
        if(!e.repeat)this.act(k==='Equal'||k==='NumpadAdd'?'photoPlus':'photoMinus')
        return
      }
      if(mode==='panel'&&['season','shop'].includes(el('panel').dataset.tab||'')&&/^(Digit|Numpad)[1-6]$/.test(k)){
        e.preventDefault()
        if(!e.repeat)this.act('choiceKey.'+(Number(k.slice(-1))-1))
        return
      }
      if(mode==='panel'&&el('panel').dataset.tab==='lunch'&&/^(Digit|Numpad)[1-4]$/.test(k)){
        e.preventDefault()
        if(!e.repeat)this.act('dish.'+(Number(k.slice(-1))-1))
        return
      }
      if(mode==='game'&&this.g.swim?.phase==='select'&&['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(k)){
        e.preventDefault()
        if(!e.repeat)this.act('swimPool.'+Number(k==='KeyD'||k==='ArrowRight'))
        return
      }
      if(mode==='concert'){
        const action:Record<string,string>={KeyF:'beat0',KeyJ:'beat1',ArrowLeft:'beat0',ArrowRight:'beat1',
          Space:'concertPause',Escape:'escape',Enter:'enter',NumpadEnter:'enter',KeyN:'music',Tab:'concertLevel'}
        if(!action[k])return
        e.preventDefault()
        if(!e.repeat){this.unlock();this.act(action[k])}
        return
      }
      if(tab==='map'&&k==='Slash')return
      if(mode==='game'&&this.g.suit.active&&(k==='Digit4'||k==='Numpad4')){
        e.preventDefault()
        if(!e.repeat){this.down.add(k);this.keyboard.add(k)}
        return
      }
      const command=(tab==='pause'&&pauseAction(k))||this.command(k,false,e.shiftKey)
      if(!command&&!controlKeys.includes(k))return
      if(mode!=='game'&&k==='Tab')return
      if((mode==='panel'||mode==='title'||mode==='album'||mode==='airAlbum')&&
        ['Enter','NumpadEnter','Space'].includes(k)&&e.target instanceof HTMLElement&&e.target.matches(':is(button,summary):focus-visible'))return
      e.preventDefault()
      if(e.repeat)return
      this.unlock()
      if(!k.startsWith('Shift')){this.touchMode=false;this.refresh()}
      this.press(k,command)
      if(this.down.has(k))this.keyboard.add(k)
    })
    window.addEventListener('keyup',e=>{
      const k=gameKey(e)
      if(this.keyboard.delete(k)&&!this.pointerHeld(k))this.lift(k)
    },true)
    document.addEventListener('pointerdown',e=>{
      if(e.pointerType==='touch'){this.touchMode=true;el('hud').classList.remove('hud-off');this.refresh()}
      this.unlock()
    },true)
    el('app').addEventListener('click',e=>{
      const node=(e.target as Element).closest<HTMLElement>('[data-act],[data-hud-action]')
      if(!node||node.matches(':disabled'))return
      const command=node.dataset.hudAction??node.dataset.act
      if(command){this.dispatch(command);node.blur()}
    })
    const canvas=el<HTMLCanvasElement>('game')
    canvas.addEventListener('pointerdown',e=>{
      if(e.pointerType!=='mouse'||e.altKey||document.pointerLockElement!==canvas||this.mode()!=='game'||!this.g.suit.active)return
      if(e.button===0)this.palm=true
      if(e.button===2)this.chest=true
    })
    // With both mouse buttons down, releasing the first trigger generates
    // pointermove. Only the last button generates pointerup.
    const releaseButton=(e:PointerEvent)=>{
      if(e.pointerType!=='mouse'||!this.palm&&!this.chest)return
      const firing=this.mode()==='game'&&this.g.suit.active
      if(this.palm&&!(e.buttons&1)){this.palm=false;this.release ||= firing}
      if(this.chest&&!(e.buttons&2)){this.chest=false;this.chestRelease ||= firing}
    }
    window.addEventListener('pointerup',releaseButton,true)
    window.addEventListener('pointermove',releaseButton,true)
    const cancelMouse=()=>{
      if(!this.palm&&!this.chest)return
      this.palm=this.chest=false
      this.g.suit.cancelInput()
    }
    window.addEventListener('pointercancel',cancelMouse)
    document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement)cancelMouse()})
    this.pointers=scenePointers({
      canvas,stick:el('stick'),
      mouse:{enabled:()=>this.mode()==='game'&&this.g.options.mouseLook&&!this.rig.selfie&&!this.g.hoops&&
        !this.g.swim&&!this.g.seminar.round&&!this.g.rc.open,notify:hint},
      active:()=>!document.querySelector('dialog[open]')&&['game','camera','drone'].includes(this.mode()),
      walk:()=>this.mode()!=='camera',
      turn:(x,y)=>this.rotate(x,y),zoom:delta=>this.scroll(delta)
    })
    for(const b of document.querySelectorAll<HTMLButtonElement>('#actions button,#paper,#shoot-hoop,#swim-stroke,#swim-free button[data-key],#cast-plane,#rc-buttons button[data-key],#air-hands button[data-key]')){
      b.addEventListener('pointerdown',e=>{
        e.preventDefault();b.setPointerCapture(e.pointerId)
        const k=b.dataset.key!
        const stage=this.g.active?.climb
        if(stage&&k==='ShiftLeft'){
          stage.autoSprint=!stage.autoSprint
          return
        }
        b.classList.add('held')
        this.pointerKeys.set(e.pointerId,k)
        this.press(k,this.command(k,true))
      })
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture'] as const){
      window.addEventListener(event,e=>this.endPointer(e))
    }
    window.addEventListener('blur',()=>this.clear())
  }
  enter(){if(!this.touch)this.pointers.enter()}
  refresh(){this.g.touch=this.touch;el('app').classList.toggle('touch',this.touch)}
  private pointerHeld(code:string){
    return [...this.pointerKeys.values()].includes(code)
  }
  private endPointer(e:PointerEvent){
    const code=this.pointerKeys.get(e.pointerId)
    if(code){
      this.pointerKeys.delete(e.pointerId)
      if(!this.pointerHeld(code)){
        if(!this.keyboard.has(code))this.lift(code,e.type!=='pointerup')
        document.querySelectorAll(`[data-key="${code}"]`).forEach(b=>b.classList.remove('held'))
      }
    }
  }
  private command(k:string,touch=false,shift=false){
    if(k==='KeyX'&&this.mode()==='game'&&!this.g.p.ride&&!this.g.suit.active&&!this.g.p.gliding&&!this.g.lockedIn)return 'boost'
    if(controlKeys.includes(k))return undefined
    if(localKeys[k])return localKeys[k]
    const g=this.g,m=this.mode()
    // Activity-specific keys and semantic touch buttons retain their original meaning.
    const activity=m==='drone'||m==='airAlbum'||m==='camera'||m==='wave'||g.rc.open||g.swim||g.seminar.round||g.hoops
    if(!activity&&m==='game'&&mountShortcut(k))return 'mount'
    const scheme=touch||activity?'unified':getControlScheme()
    if(k==='KeyG'&&(touch||!g.canGesture||shift!==(scheme==='legacy')))return 'wings'
    const custom=scheme==='legacy'?legacyKeys:freeKeys
    if(custom[k])return custom[k]
    const command=keyAction(k,false,scheme)
    if((command==='pin'||command==='selfie')&&(m!=='game'||activity))return undefined
    if(command==='reset'&&shift&&m==='game'&&!activity&&!g.active)return 'recall'
    if(command==='wave'||command==='punch'||command==='kick')return m==='game'&&!activity&&g.canGesture?command:undefined
    if(command==='travel')return 'world.travel'
    if(command==='interact'&&m==='game'&&!activity){
      if(this.lifeAction())return 'interact'
      const target=g.action()
      if(scheme==='legacy'&&(!target||target.kind==='car'))return 'mount'
      if(target?.kind==='car')return undefined
    }
    return command
  }
  private dispatch(command:string){
    const before=this.g.p.ride
    this.act(command)
    this.syncSuit()
    if(command==='reset'||this.g.p.ride!==before)this.clear()
  }
  private syncSuit(){
    if(this.armored===this.g.suit.active)return
    this.armored=this.g.suit.active
    // A held trigger belongs to the mode that received the original press.
    // Leave movement keys alone when equipping or landing.
    for(const k of ['KeyQ','KeyX','Digit4','Numpad4']){
      this.down.delete(k);this.keyboard.delete(k)
      for(const [id,key] of this.pointerKeys)if(key===k)this.pointerKeys.delete(id)
      document.querySelectorAll(`[data-key="${k}"].held`).forEach(b=>b.classList.remove('held'))
    }
    this.palm=this.chest=this.chestRelease=this.release=false
    this.g.park.charge=0
    this.g.suit.cancelInput()
  }
  private canHoldQ(){
    const g=this.g
    return g.suit.active||!!g.hoops||g.rc.open||!!g.seminar.round||g.active?.job.id==='football'||
      !this.rig.selfie&&g.canThrowPlane
  }
  private press(k:string,command?:string){
    this.syncSuit()
    const m=this.mode()
    if(this.down.has(k))return
    if(m==='drone'&&k==='KeyE'){this.down.add(k);return}
    if(m==='drone'&&k==='Space'){this.act('snap');return}
    if(command){this.dispatch(command);return}
    if(m==='wave'&&k==='Space'){this.act('snap');return}
    if(m==='camera'&&k==='Space'){this.act('snap');return}
    if(m==='title'&&k==='Space'){this.act('start');return}
    if(m!=='game'&&m!=='camera'&&m!=='drone')return
    if(k==='KeyQ'&&this.g.p.ride){if(m==='game')this.g.horn();return}
    if(k==='KeyQ'&&m==='game'&&!this.canHoldQ())return
    if(k==='Space'&&!this.g.hoops)this.jump=true
    this.down.add(k)
  }
  private lift(k:string,cancelled=false){
    if(!this.down.delete(k))return
    if(this.g.hoops&&(k==='Space'||k==='KeyQ')){
      if(this.down.has('Space')||this.down.has('KeyQ'))return
      if(cancelled)this.g.hoops.cancelCharge()
      else this.release=true
      return
    }
    if(cancelled){
      if(k==='Space')this.jump=false
      return
    }
    if(k==='KeyQ'&&this.mode()==='game'&&!this.g.p.ride&&this.canHoldQ())this.release=true
    if((k==='Digit4'||k==='Numpad4')&&this.mode()==='game'&&this.g.suit.active)this.chestRelease=true
  }
  clear(){
    this.down.clear();this.keyboard.clear();this.pointers.clear();this.pointerKeys.clear()
    this.drivePad.clear()
    this.jump=this.release=false
    this.palm=this.chest=this.chestRelease=false;this.g.suit.cancelInput()
    this.g.hoops?.cancelCharge()
    for(const b of document.querySelectorAll('#touch .held,#paper.held,#shoot-hoop.held,#swim-stroke.held,#swim-free .held,#cast-plane.held,#rc-buttons .held,#air-hands .held'))b.classList.remove('held')
  }
  private scroll(delta:number){
    const f=this.g.aerial
    if(f)f.zoom(clamp(delta*.062,-8,8))
    else this.rig.scroll(delta)
  }
  private rotate(x:number,y:number){
    const f=this.g.aerial
    if(!f){this.rig.rotate(x,y);return}
    const sensitivity=.00395*this.g.options.sensitivity*clamp(f.fov/55,.42,1)
    f.turn(x*sensitivity,y*sensitivity)
  }
  pilot(){
    return {
      ...moveAxes(this.down,this.pointers.x,this.pointers.forward,false),
      lift:Number(this.down.has('KeyE'))-Number(this.down.has('KeyQ'))
    }
  }
  look(dt:number){
    if(this.g.swim)return
    const on=(s:string)=>Number(this.down.has(s))
    const inVehicle=this.mode()==='game'&&(this.g.p.ride||this.g.p.gliding||this.g.seminar.round||this.g.rc.open)
    const x=on('ArrowRight')-on('ArrowLeft'),y=on('ArrowDown')-on('ArrowUp')
    if(!inVehicle&&!(this.mode()==='game'&&this.g.options.arrowWalk)&&(x||y))this.rotate(x*dt*447,y*dt*300)
  }
  sample():Controls{
    this.syncSuit()
    if(this.down.has('KeyQ')&&this.mode()==='game'&&!this.canHoldQ())this.lift('KeyQ',true)
    const input=neutral(this.rig.yaw)
    const vehicle=this.g.p.ride||this.g.p.gliding||this.g.seminar.round||this.g.rc.open||this.g.swim?.free
    Object.assign(input,moveAxes(this.down,this.pointers.x,this.pointers.forward,!!vehicle,!!vehicle||this.g.options.arrowWalk))
    input.brake=!this.g.hoops&&this.down.has('Space')
    input.jump=this.jump
    input.aim=this.palm&&this.g.suit.active||this.down.has('KeyQ')||!!this.g.hoops&&this.down.has('Space')
    input.release=this.release
    input.chest=this.g.suit.active&&(this.chest||this.down.has('Digit4')||this.down.has('Numpad4'))
    input.chestRelease=this.chestRelease
    this.chestRelease=false
    input.look=this.drivePad.pressed||this.down.has('KeyX')
    if(this.rig.selfie&&(Math.hypot(input.x,input.forward)>.04||input.jump||input.aim||input.look)){
      this.rig.endSelfie()
      input.yaw=this.rig.yaw
    }
    input.pitch=this.rig.pitch
    this.jump=this.release=false
    return input
  }
}
