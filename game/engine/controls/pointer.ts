import {focusGame} from '../../platform/gameKeys'
import {bindGameMouse,isMousePointer} from '../../platform/gameScreen'
import {viewport} from '../../platform/viewport'

type Point=ReturnType<typeof viewport.point>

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
  const fingers=new Map<number,Point>()
  const look=mouse&&bindGameMouse(canvas,()=>active()&&mouse.enabled(),turn,mouse.notify)
  let firstTouch:PointerEvent|undefined
  let click:{id:number,x:number,y:number}|undefined
  let pivot:{id:number,x:number,y:number,r:number}|undefined
  let x=0,forward=0,separation=0
  function move(e:PointerEvent,point?:Point) {
    if(!pivot||e.pointerId!==pivot.id)return false
    const p=point??viewport.point(e)
    const axes=stickAxes(p.x-pivot.x,p.y-pivot.y,pivot.r)
    x=axes.x
    forward=axes.forward
    thumb.style.transform='translate('+pivot.r*x+'px,'+(-pivot.r*forward)+'px)'
    return true
  }
  function start(e:PointerEvent,floating?:Point) {
    if(pivot||!active()||!walk())return
    const rect=viewport.box(stick),pt=floating??viewport.point(e)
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
    move(e,pt)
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
    if(firstTouch?.pointerId===e.pointerId)firstTouch=undefined
    if(fingers.delete(e.pointerId))separation=fingers.size===2?span():0
    if(pivot?.id===e.pointerId)resetStick()
    if(click?.id===e.pointerId){
      const start=click
      click=undefined
      if(e.type==='pointerup'&&!e.altKey&&!fingers.size&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<5)look?.request()
    }
  }
  stick.addEventListener('pointerdown',e=>start(e))
  stick.addEventListener('pointermove',move)
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('pointerdown',e=>{
    const isMouse=isMousePointer(e)
    if((isMouse&&document.pointerLockElement===canvas)||!active())return
    if(isMouse){
      focusGame(canvas)
      if(look&&e.button===0&&!e.altKey&&!fingers.size)click={id:e.pointerId,x:e.clientX,y:e.clientY}
    }
    e.preventDefault()
    // A touch can arrive while the browser is still releasing the mouse.
    // In that frame only implicit touch capture is available.
    if(!document.pointerLockElement)canvas.setPointerCapture(e.pointerId)
    // Chromium can report the old locked cursor location on this pointerdown.
    // The matching touchstart (or first move) carries the real contact point.
    if(look?.releasedBy(e)){firstTouch=e;return}
    begin(e,viewport.point(e))
  })
  canvas.addEventListener('touchstart',e=>{
    if(firstTouch&&e.changedTouches.length)begin(firstTouch,viewport.point(e.changedTouches[0]))
  },{passive:true})
  function begin(e:PointerEvent,p:Point){
    if(firstTouch===e)firstTouch=undefined
    if(e.pointerType==='touch'&&!pivot&&walk()&&p.x<viewport.width*.43&&p.y>viewport.height*.33&&stick.offsetWidth){
      start(e,p)
      return
    }
    fingers.set(e.pointerId,p)
    if(fingers.size===2)separation=span()
  }
  canvas.addEventListener('pointermove',e=>{
    if(firstTouch?.pointerId===e.pointerId){begin(firstTouch,viewport.point(e));return}
    // A drag, even one that returns to its starting point, is not a click.
    if(click?.id===e.pointerId&&Math.hypot(e.clientX-click.x,e.clientY-click.y)>=5)click=undefined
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
    // Applying an outfit returns keyboard focus without overriding an unlock.
    enter(fresh=true){focusGame(canvas);if(fresh)look?.enter()},
    get x(){return x},
    get forward(){return forward},
    get dragging(){return fingers.size>0},
    clear(){
      firstTouch=undefined
      click=undefined
      fingers.clear()
      separation=0
      resetStick()
    },
  }
}

// Keep independent fingers alive until their own release. Lost capture,
// browser cancellation and modal/blur resets are all safe to repeat.
export function heldButton(button:HTMLElement, available:()=>boolean) {
  const held = new Set<number>()
  let startedAsHold = false
  button.onpointerdown = event => {
    if (event.button !== 0) return
    startedAsHold = available()
    if (!startedAsHold) return
    event.preventDefault()
    button.setPointerCapture(event.pointerId)
    held.add(event.pointerId)
    button.classList.add('held')
  }
  button.onpointerup = button.onpointercancel = button.onlostpointercapture = event => {
    if (held.delete(event.pointerId) && !held.size) button.classList.remove('held')
  }
  return {
    get pressed() { return held.size > 0 },
    get startedAsHold() { return startedAsHold },
    clear() {
      if (!held.size) return
      for (const id of held) if (button.hasPointerCapture(id)) button.releasePointerCapture(id)
      held.clear()
      button.classList.remove('held')
    },
  }
}
