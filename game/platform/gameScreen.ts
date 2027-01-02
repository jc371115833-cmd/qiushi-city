import {gameKey,typingIn} from './gameKeys'

// The lobby can start the campus asynchronously. Request relative motion
// during the entry click, before fullscreen consumes the activation.
function requestLock(canvas:HTMLCanvasElement,failed:()=>void){
  if(!canvas.requestPointerLock){failed();return}
  try{
    // Older engines only report rejection via pointerlockerror.
    void canvas.requestPointerLock()?.catch(failed)
  }catch{failed()}
}

export function enterGameFullscreen(canvas?:HTMLCanvasElement){
  const root=document.documentElement
  if(navigator.userActivation?.isActive===false)return false
  if(canvas&&!document.pointerLockElement)requestLock(canvas,()=>{})
  if(document.fullscreenElement||!document.fullscreenEnabled||!root.requestFullscreen)return false
  try{
    void root.requestFullscreen({navigationUI:'hide'}).catch(()=>{})
    return true
  }catch{return false}
}

export function exitGameFullscreen(){
  if(!document.fullscreenElement||!document.exitFullscreen)return false
  try{
    void document.exitFullscreen().catch(()=>{})
    return true
  }catch{return false}
}

// A desktop pointer may arrive without a device label. Explicit touch and
// pen input, and an unlabelled tap on a coarse screen, must not grab a mouse.
export function isMousePointer(event:PointerEvent){
  return event.pointerType==='mouse'||(!event.pointerType&&!matchMedia('(pointer:coarse)').matches)
}

// A pending or rejected automatic lock still allows gameplay. Explicit
// release, Alt, touch input and menus all keep the cursor for the UI.
const following=new WeakMap<HTMLCanvasElement,()=>boolean>()
export function gameMouseActive(canvas:HTMLCanvasElement){
  return following.get(canvas)?.()??false
}

export function bindGameMouse(canvas:HTMLCanvasElement,active:()=>boolean,
  turn:(x:number,y:number)=>void,notify:(message:string)=>void){
  type Mode='free'|'ready'|'requesting'|'locked'|'alt'|'resuming'
  let mode:Mode='free',frame=0,explained=false,directPointer=false
  let unlockTouch:PointerEvent|undefined
  const root=document.documentElement
  const display=matchMedia('(display-mode: fullscreen)')
  const full=()=>!!document.fullscreenElement||display.matches
  const desktop=()=>!directPointer&&!matchMedia('(pointer:coarse)').matches
  let edgeX=0,edgeY=0,previous=0,retry=false
  const stopEdge=()=>{edgeX=edgeY=previous=0}
  const locked=()=>document.pointerLockElement===canvas
  const playing=()=>document.hasFocus()&&!document.hidden&&!document.documentElement.classList.contains('failed')&&active()
  const message=(zh:string,en:string)=>notify(document.documentElement.lang==='en'?en:zh)

  const follow=()=>!directPointer&&playing()&&
    (mode==='locked'?locked():mode==='ready'||mode==='requesting')
  following.set(canvas,follow)
  // Fullscreen and pointer lock are independent. Never leave a hidden pointer
  // over clickable HUD controls if the browser only grants fullscreen.
  function displayMouse(){
    const state=full()&&follow()?(locked()?'locked':'edge'):undefined
    if(state!==root.dataset.campusMouse){
      if(state)root.dataset.campusMouse=state
      else delete root.dataset.campusMouse
    }
    if(state!=='edge')stopEdge()
    if(!frame&&(mode==='locked'||(full()&&(mode==='ready'||mode==='requesting'))))
      frame=requestAnimationFrame(watch)
  }
  function release(next:Mode='free'){
    mode=next
    cancelAnimationFrame(frame)
    frame=0
    canvas.style.removeProperty('cursor')
    if(locked())document.exitPointerLock()
    displayMouse()
  }
  // Menus, photography and sports can suspend gameplay without a focus change.
  function watch(now:number){
    frame=0
    if(!playing()&&(mode==='locked'||mode==='requesting')){
      retry=true
      release('ready')
      return
    }
    displayMouse()
    if(edgeX||edgeY){
      const dt=Math.max(0,Math.min(50,now-previous))*.001
      if(previous)turn(edgeX*dt,edgeY*dt)
      previous=now
    }
  }
  function failed(){
    if(mode!=='requesting')return
    release('ready')
    if(full())message('浏览器未锁定鼠标 · 移到边缘可连续转向，按反引号键释放','Move to the edge to keep turning. Press Backquote to release.')
    else message('移动鼠标可环视 · 按反引号键重试锁定','Move the mouse to look around. Press Backquote to retry locking.')
  }
  function request(){
    if(!playing()||mode==='requesting'||mode==='alt'||locked()||document.pointerLockElement)return
    mode='requesting'
    displayMouse()
    requestLock(canvas,failed)
  }
  // Retry once on a real gesture if a long load or a prompt cost us activation.
  function resume(){
    if(!retry||mode!=='ready'||!full()||!follow()||navigator.userActivation?.isActive===false)return
    retry=false
    request()
  }
  window.addEventListener('qiushi:fullscreen-start',()=>{
    if(desktop())request()
  })
  // Equipping or aiming can be the first desktop gesture after a trip.
  canvas.addEventListener('qiushi:aim',()=>{
    if(desktop())request()
  })
  // Reopening dispatch may predate the queued pointerlockchange from closing
  // it. Drop the pending request here so the next close can lock again.
  canvas.addEventListener('qiushi:release-aim',()=>{
    if(mode==='requesting'||mode==='locked')release('ready')
    else if(locked())document.exitPointerLock()
  })
  function accept(){
    if(!playing()){release('ready');return}
    mode='locked'
    canvas.style.cursor='none'
    retry=false
    displayMouse()
    if(!explained){
      explained=true
      message('已锁定鼠标 · 按住 Alt 点按钮，按反引号键解锁','Mouse locked · Hold Alt for buttons or press Backquote to release.')
    }
  }
  document.addEventListener('pointerlockchange',()=>{
    if(!locked()){
      if(mode==='locked')release(playing()?'free':'ready')
      else if(mode==='resuming'){mode='ready';request()}
      return
    }
    // Unlock and re-lock can finish in one frame. Both queued events
    // then report the same current owner, not two independent locks.
    if(mode==='locked'||mode==='resuming')return
    // An earlier request may settle after blur or after a menu opened.
    if(mode!=='requesting'){release(mode);return}
    accept()
  })
  document.addEventListener('pointerlockerror',failed)
  function screenChanged(){
    if(!full()){release();return}
    if(!desktop()||mode==='alt'||mode==='resuming')return
    if(mode==='free')mode='ready'
    retry=true
    if(mode==='ready')request()
    displayMouse()
  }
  document.addEventListener('fullscreenchange',screenChanged)
  display.addEventListener?.('change',screenChanged)
  function suspend(){
    retry=true
    release(full()&&mode!=='free'?'ready':'free')
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
  window.addEventListener('pagehide',()=>release())
  window.addEventListener('blur',suspend)
  window.addEventListener('pointerdown',e=>{
    unlockTouch=e.pointerType==='touch'&&locked()?e:undefined
    directPointer=!isMousePointer(e)
    if(directPointer)release()
    else if(e.target===canvas&&!e.altKey)resume()
  },true)
  window.addEventListener('keydown',e=>{
    if(e.isComposing||e.ctrlKey||e.metaKey||e.repeat||typingIn(e.target)||!playing())return
    const key=gameKey(e)
    if((key==='AltLeft'||key==='AltRight')&&mode!=='free'){
      e.preventDefault()
      release('alt')
    }else if(!e.altKey&&key==='Backquote'&&!e.defaultPrevented){
      e.preventDefault()
      if(locked()||mode==='requesting'||root.dataset.campusMouse)release()
      else request()
    }else if(!e.altKey&&mode==='ready'&&key!=='Escape'&&key!=='F8'){
      if(full())resume()
      else if(/^(Key[WASD]|Arrow(Left|Right|Up|Down))$/.test(key))request()
    }
  },true)
  window.addEventListener('keyup',e=>{
    if(mode!=='alt'||!/^Alt(Left|Right)$/.test(gameKey(e)))return
    if(locked()){mode='resuming';return}
    mode='ready'
    displayMouse()
    request()
  },true)
  const limit=(v:number)=>Math.max(-64,Math.min(v,64))
  // In fullscreen without native relative input the OS stops sending motion
  // at the edge. Reverse motion cancels the turn even inside the edge strip.
  function edge(pos:number,size:number,delta:number){
    const band=Math.min(18,size*.025)
    if(pos<band&&delta<=0)return pos/band-1
    if(pos>size-band&&delta>=0)return 1-(size-pos)/band
    return 0
  }
  canvas.addEventListener('pointermove',e=>{
    if(locked()||e.pointerType!=='mouse'||e.altKey||!follow())return
    if(root.dataset.campusMouse==='edge'){
      edgeX=edge(e.clientX,innerWidth,e.movementX)*610
      edgeY=edge(e.clientY,innerHeight,e.movementY)*345
    }else if(e.buttons)return // Ordinary windowed drags belong to scenePointers.
    if(e.movementX||e.movementY)turn(limit(e.movementX),limit(e.movementY))
  })
  document.addEventListener('mousemove',e=>{
    if(mode!=='locked'||!locked()||e.altKey||!(e.movementX||e.movementY)||!playing())return
    turn(limit(e.movementX),limit(e.movementY))
  })
  return {
    enter(){
      if(directPointer||matchMedia('(pointer:coarse)').matches||mode==='requesting'||mode==='locked')return
      if(locked()){accept();return}
      // A direct link or a long load can outlive the original click.
      mode='ready'
      retry=true
      displayMouse()
      if(navigator.userActivation?.isActive!==false)request()
      else if(playing()&&!full())message('移动鼠标环视，开始移动后自动锁定','Move the mouse to look around. Start walking to lock it.')
    },
    request,
    get immersive(){return !!root.dataset.campusMouse},
    releasedBy:(event:PointerEvent)=>unlockTouch===event,
  }
}
