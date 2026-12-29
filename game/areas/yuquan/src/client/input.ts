import {editableTarget,getControlScheme,keyAction,keyCode,keyLabel,moveAxes,onControlChange} from '../../../../engine/controls'
import {viewport} from '../../../../platform/viewport'
import {gameKey,typingIn,focusGame} from '../../../../platform/gameKeys'
import {bindGameMouse,exitGameFullscreen} from '../../../../platform/gameScreen'
import {directionKeys} from '../activities/study/eagle'
import {neutral,type Controls} from '../state'
import type {Game} from '../game'
import type {CameraRig} from './camera'
import {abs,hypot,clamp,max} from '../math'
import {el,hint} from '../ui/ui'
type Mode='drone'|'airAlbum'|'concert'|'wave'|'title'|'game'|'panel'|'camera'|'album'|'celebrate'
const localKeys:Record<string,string>={
  Digit9:'life',Numpad9:'life',KeyL:'bookGuide',KeyG:'wings',Tab:'map',Enter:'enter',NumpadEnter:'enter'
}
const freeKeys:Record<string,string>={KeyN:'music',KeyV:'dance'}
const legacyKeys:Record<string,string>={KeyO:'music',KeyZ:'dance'}
const controlKeys=['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyX','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']
const axis=(p:number,n:number)=>clamp(p-n,-1,1)
export function libraryKey(k:string,mode:Mode,tab:string|undefined,g:Game){
  const panel=mode==='panel'&&tab==='library'
  if(k===keyCode('buildings')&&(mode==='game'||panel)&&g.books.available)return 'bookFloors'
  if(panel&&/^(Digit|Numpad)[1-8]$/.test(k))return 'bookKey.'+k.slice(-1)
  return undefined
}
export class Input{
  private down=new Set<string>()
  private keyboard=new Set<string>()
  private fingers=new Map<number,{x:number,y:number}>()
  private pointerKeys=new Map<number,string>()
  private stick=el('stick')
  private thumb=this.stick.querySelector('i')!
  private joy={id:-1,x:0,y:0,u:0,v:0,r:0}
  private jump=false
  private release=false
  private touchMode=false
  private lastDist=0
  get touch(){return this.touchMode||this.g.options.touch}
  constructor(private g:Game,private rig:CameraRig,private mode:()=>Mode,private act:(s:string)=>void,private unlock:()=>void,
    private chapterAction:()=>boolean){
    this.touchMode=matchMedia('(pointer:coarse)').matches
    this.refresh()
    onControlChange(()=>{this.clear();this.refresh()})
    document.addEventListener('focusin',e=>{
      if(e.target instanceof Element&&e.target.closest('dialog[open]'))this.clear()
    })
    const keydown=(e:KeyboardEvent)=>{
      if(e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||editableTarget(e.target))return
      if(document.querySelector('dialog[open]')||e.composedPath().some(node=>node instanceof HTMLDialogElement))return
      const mode=this.mode(),k=gameKey(e)
      if(!k||e.isComposing&&mode!=='game'&&mode!=='drone'&&mode!=='camera')return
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
      const command=this.command(k)
      if(!command&&!controlKeys.includes(k))return
      if(mode!=='game'&&k==='Tab')return
      if((mode==='panel'||mode==='title'||mode==='album'||mode==='airAlbum')&&['Enter','NumpadEnter','Space'].includes(k)&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible'))return
      e.preventDefault()
      if(e.repeat)return
      this.unlock()
      if(!k.startsWith('Shift')){this.touchMode=false;this.refresh()}
      this.press(k,command)
      if(this.down.has(k))this.keyboard.add(k)
    }
    // Only take the play keys early. Menus, input fields, browser shortcuts
    // and the other activities retain their own keyboard handlers.
    window.addEventListener('keydown',e=>{
      if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||typingIn(e.target)||document.querySelector('dialog[open]'))return
      if(e.target instanceof Element&&e.target.closest('dialog,[data-boot],select,input'))return
      const code=gameKey(e)
      if(code==='Escape'&&exitGameFullscreen()){
        e.preventDefault();e.stopPropagation();return
      }
      if(this.mode()==='game'&&/^Key[WASDEF]$/.test(code)){
        e.stopPropagation()
        keydown(e)
      }
    },true)
    window.addEventListener('keydown',e=>{
      if(!e.cancelBubble)keydown(e)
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
      const node=(e.target as Element).closest<HTMLElement>('[data-act]')
      if(!node||node.matches(':disabled'))return
      const command=node.dataset.act
      if(command){this.dispatch(command);node.blur()}
    })
    const canvas=el<HTMLCanvasElement>('game')
    bindGameMouse(canvas,()=>this.mode()==='game'&&!this.g.swim&&!this.g.seminar.round&&!this.g.rc.open&&!document.querySelector('dialog[open]'),
      (x,y)=>this.rotate(x,y),hint,()=>this.g.options.mouseLook&&!this.fingers.size)
    canvas.addEventListener('contextmenu',e=>e.preventDefault())
    canvas.addEventListener('pointerdown',e=>{
      if(document.pointerLockElement===canvas)return
      if(!['game','camera','drone'].includes(this.mode()))return
      if(e.pointerType==='mouse')focusGame(canvas)
      e.preventDefault();canvas.setPointerCapture(e.pointerId)
      const point=viewport.point(e)
      if(e.pointerType==='touch'&&this.mode()!=='camera'&&point.x<viewport.width*.43&&point.y>viewport.height*.33&&this.joy.id<0){
        this.stickDown(e,true);return
      }
      this.fingers.set(e.pointerId,point)
      this.lastDist=0
    })
    canvas.addEventListener('pointermove',e=>{
      if(this.stickMove(e))return
      const v=this.fingers.get(e.pointerId)
      if(!v)return
      const next=viewport.point(e),dx=next.x-v.x,dy=next.y-v.y
      v.x=next.x;v.y=next.y
      if(this.fingers.size===2){
        const [a,b]=this.fingers.values(),d=hypot(a.x-b.x,a.y-b.y)
        if(!this.lastDist||abs(d-this.lastDist)>12){
          if(this.lastDist)this.scroll(this.lastDist-d)
          this.lastDist=d
        }
      }else if(this.fingers.size===1){
        const k=e.pointerType==='touch'?1.35:1
        this.rotate(dx*k,dy*k)
      }
    })
    canvas.addEventListener('wheel',e=>{
      if(['game','camera','drone'].includes(this.mode())){e.preventDefault();this.scroll(e.deltaY)}
    },{passive:false})
    this.stick.addEventListener('pointerdown',e=>{
      if(this.joy.id>=0)return
      e.preventDefault();this.stick.setPointerCapture(e.pointerId);this.stickDown(e,false)
    })
    this.stick.addEventListener('pointermove',e=>this.stickMove(e))
    for(const b of document.querySelectorAll<HTMLButtonElement>('#actions button,#shoot-hoop,#swim-stroke,#swim-free button[data-key],#cast-plane,#rc-buttons button[data-key],#air-hands button[data-key]')){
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
  refresh(){
    this.g.touch=this.touch;el('app').classList.toggle('touch',this.touch)
    const lift=el('library-lift'),label=keyLabel('buildings')
    if(lift.getAttribute('aria-keyshortcuts')!==label){
      lift.setAttribute('aria-keyshortcuts',label)
      lift.querySelector('kbd')!.textContent=label
    }
    const character=el('title').querySelector<HTMLElement>('[data-act="world.character"]')!
    const title='角色与穿搭 '+keyLabel('character')
    if(character.title!==title){character.title=title;character.setAttribute('aria-label',title)}
  }
  private stickDown(e:PointerEvent,floating:boolean){
    const rect=viewport.box(this.stick),point=viewport.point(e)
    const x=floating?clamp(point.x,rect.width/2+4,viewport.width*.45):rect.left+rect.width/2
    const y=floating?clamp(point.y,rect.height/2+4,viewport.height-rect.height/2-6):rect.top+rect.height/2
    if(floating){
      this.stick.style.left=x-rect.width/2+'px'
      this.stick.style.top=y-rect.height/2+'px'
    }
    this.joy={x,y,id:e.pointerId,u:0,v:0,r:max(28,rect.width*.344)}
    this.stick.classList.add('active')
    this.stickMove(e)
  }
  private stickMove(e:PointerEvent){
    if(this.joy.id!==e.pointerId)return false
    const {x,y,r}=this.joy,point=viewport.point(e),dx=point.x-x,dy=point.y-y,d=hypot(dx,dy)
    const force=clamp((d/r-.079)/.921)
    const u=dx/max(.02,d)*force,v=-dy/max(.02,d)*force
    this.joy.u=u;this.joy.v=v
    this.thumb.style.transform=`translate(${r*u}px,${-r*v}px)`
    return true
  }
  private clearStick(){
    this.joy.id=-1;this.joy.u=this.joy.v=0
    this.thumb.style.transform=''
    this.stick.style.left=this.stick.style.top='';this.stick.classList.remove('active')
  }
  private pointerHeld(code:string){
    return [...this.pointerKeys.values()].includes(code)
  }
  private endPointer(e:PointerEvent){
    if(this.fingers.delete(e.pointerId))this.lastDist=0
    if(this.joy.id===e.pointerId)this.clearStick()
    const code=this.pointerKeys.get(e.pointerId)
    if(code){
      this.pointerKeys.delete(e.pointerId)
      if(!this.pointerHeld(code)){
        if(!this.keyboard.has(code))this.lift(code,e.type!=='pointerup')
        document.querySelectorAll(`[data-key="${code}"]`).forEach(b=>b.classList.remove('held'))
      }
    }
  }
  private command(k:string,touch=false){
    if(controlKeys.includes(k))return undefined
    if(localKeys[k])return localKeys[k]
    const g=this.g,m=this.mode()
    if(m==='game'&&(k==='Digit0'||k==='Numpad0'))return 'mount'
    // Activity-specific keys and semantic touch buttons retain their original meaning.
    const activity=m==='drone'||m==='airAlbum'||m==='camera'||m==='wave'||g.rc.open||g.swim||g.seminar.round||g.hoops
    const scheme=touch||activity?'unified':getControlScheme()
    const custom=scheme==='legacy'?legacyKeys:freeKeys
    if(custom[k])return custom[k]
    const command=keyAction(k,false,scheme)
    if(command==='pin'||command==='punch')return undefined
    if(command==='travel')return 'world.travel'
    if(command==='interact'&&m==='game'&&!activity){
      if(this.chapterAction())return 'interact'
      const target=g.action()
      if(scheme==='legacy'&&(!target||target.kind==='car'))return 'mount'
      if(target?.kind==='car')return undefined
    }
    return command
  }
  private dispatch(command:string){
    const before=this.g.p.ride
    this.act(command)
    if(command==='reset'||this.g.p.ride!==before)this.clear()
  }
  private press(k:string,command?:string){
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
    if(k==='KeyQ'&&this.mode()==='game'&&!this.g.p.ride)this.release=true
  }
  clear(){
    this.down.clear();this.keyboard.clear();this.fingers.clear();this.pointerKeys.clear()
    this.jump=this.release=false;this.lastDist=0
    this.clearStick()
    this.g.hoops?.cancelCharge()
    for(const b of document.querySelectorAll('#touch .held,#shoot-hoop.held,#swim-stroke.held,#swim-free .held,#cast-plane.held,#rc-buttons .held,#air-hands .held'))b.classList.remove('held')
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
    const on=(s:string)=>Number(this.down.has(s))
    return {
      x:axis(on('KeyD'),on('KeyA'))||this.joy.u,
      forward:axis(on('KeyW'),on('KeyS'))||this.joy.v,
      lift:axis(on('KeyE'),on('KeyQ')),
      fast:!!(on('ShiftLeft')||on('ShiftRight'))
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
    const input=neutral(this.rig.yaw)
    const vehicle=this.g.p.ride||this.g.p.gliding||this.g.seminar.round||this.g.rc.open||this.g.swim?.free
    Object.assign(input,moveAxes(this.down,this.joy.u,this.joy.v,!!vehicle,!!vehicle||this.g.options.arrowWalk))
    input.brake=!this.g.hoops&&this.down.has('Space')
    input.jump=this.jump
    input.aim=this.down.has('KeyQ')||!!this.g.hoops&&this.down.has('Space')
    input.release=this.release
    input.look=this.down.has('KeyX')
    input.pitch=this.rig.pitch
    this.jump=this.release=false
    return input
  }
}
