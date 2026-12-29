import {focusGame} from '../../platform/gameKeys'
import {bindGameMouse} from '../../platform/gameScreen'
import {viewport} from '../../platform/viewport'

type ScenePointers = {
  canvas: HTMLCanvasElement
  stick: HTMLElement
  active: () => boolean
  walk: () => boolean
  turn: (dx:number,dy:number) => void
  zoom: (delta:number) => void
  mouse?:{enabled:()=>boolean,notify:(message:string)=>void}
}

/** Use the same radial dead zone and physical screen coordinates on every campus. */
export function stickAxes(dx:number,dy:number,radius:number) {
  const length=Math.hypot(dx,dy)
  const force=Math.max(0,Math.min(1,(length/radius-.079)/.921))
  if(!force)return {x:0,forward:0}
  return {x:dx/length*force,forward:-dy/length*force}
}

// Pointer IDs stay bound to their original role, including when a thumb crosses
// the centre of a rotated screen. A cancelled pinch never moves the stick.
export function scenePointers({canvas,stick,active,walk,turn,zoom,mouse}:ScenePointers) {
  const thumb=stick.firstElementChild as HTMLElement
  const fingers=new Map<number,{x:number,y:number}>()
  if(mouse)bindGameMouse(canvas,()=>active()&&mouse.enabled(),turn,mouse.notify,()=>!fingers.size)
  let pivot:{id:number,x:number,y:number,r:number}|undefined
  let x=0,forward=0,separation=0
  function move(e:PointerEvent) {
    if(!pivot||e.pointerId!==pivot.id)return false
    const p=viewport.point(e)
    const axes=stickAxes(p.x-pivot.x,p.y-pivot.y,pivot.r)
    x=axes.x
    forward=axes.forward
    thumb.style.transform='translate('+pivot.r*x+'px,'+(-pivot.r*forward)+'px)'
    return true
  }
  function start(e:PointerEvent,floating=false) {
    if(pivot||!active()||!walk())return
    const rect=viewport.box(stick),pt=viewport.point(e)
    if(!rect.width||!rect.height)return
    if(!floating){
      e.preventDefault()
      stick.setPointerCapture(e.pointerId)
    }
    const cx=floating?Math.min(viewport.width*.45,Math.max(rect.width/2+4,pt.x)):rect.left+rect.width/2
    const cy=floating?Math.min(viewport.height-rect.height/2-6,Math.max(rect.height/2+4,pt.y)):rect.top+rect.height/2
    if(floating){
      stick.style.left=cx-rect.width/2+'px'
      stick.style.top=cy-rect.height/2+'px'
    }
    pivot={id:e.pointerId,x:cx,y:cy,r:Math.max(28,rect.width*.344)}
    stick.classList.add('active')
    move(e)
  }
  function resetStick() {
    if(!pivot)return
    pivot=undefined
    x=forward=0
    thumb.style.transform=''
    stick.style.left=stick.style.top=''
    stick.classList.remove('active')
  }
  const span=()=>{
    const [a,b]=fingers.values()
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  function end(e:PointerEvent) {
    if(fingers.delete(e.pointerId))separation=fingers.size===2?span():0
    if(pivot?.id===e.pointerId)resetStick()
  }
  stick.addEventListener('pointerdown',e=>start(e))
  stick.addEventListener('pointermove',move)
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('pointerdown',e=>{
    if(document.pointerLockElement===canvas||!active())return
    if(e.pointerType==='mouse')focusGame(canvas)
    e.preventDefault()
    canvas.setPointerCapture(e.pointerId)
    const p=viewport.point(e)
    if(e.pointerType==='touch'&&!pivot&&walk()&&p.x<viewport.width*.43&&p.y>viewport.height*.33&&stick.offsetWidth){
      start(e,true)
      return
    }
    fingers.set(e.pointerId,p)
    if(fingers.size===2)separation=span()
  })
  canvas.addEventListener('pointermove',e=>{
    if(move(e))return
    const old=fingers.get(e.pointerId)
    if(!old||!active())return
    const p=viewport.point(e)
    fingers.set(e.pointerId,p)
    if(fingers.size===2){
      const distance=span()
      if(Math.abs(separation-distance)>10){
        zoom(separation-distance)
        separation=distance
      }
    }else if(fingers.size===1){
      const factor=e.pointerType==='touch'?1.35:1
      turn((p.x-old.x)*factor,(p.y-old.y)*factor)
    }
  })
  canvas.addEventListener('wheel',e=>{
    if(!active())return
    e.preventDefault()
    zoom(e.deltaY)
  },{passive:false})
  for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)window.addEventListener(event,end)
  return {
    get x(){return x},
    get forward(){return forward},
    get dragging(){return fingers.size>0},
    clear(){
      fingers.clear()
      separation=0
      resetStick()
    },
  }
}
