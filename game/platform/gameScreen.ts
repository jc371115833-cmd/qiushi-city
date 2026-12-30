import {gameKey,typingIn} from './gameKeys'

// Call synchronously from an entry gesture. A denied request must never
// block play, and leaving fullscreen must not cause an automatic retry.
export function enterGameFullscreen(){
  const root=document.documentElement
  if(document.fullscreenElement||!document.fullscreenEnabled||!root.requestFullscreen||navigator.userActivation?.isActive===false)return false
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

// The browser owns the lock. Never rotate from an unlocked hover, even
// when a request was denied or Escape was handled outside the page.
export function bindGameMouse(canvas:HTMLCanvasElement,active:()=>boolean,
  turn:(x:number,y:number)=>void,notify:(message:string)=>void){
  type Mode='free'|'ready'|'requesting'|'locked'|'alt'|'resuming'
  let mode:Mode='free',frame=0,explained=false,directPointer=false
  let unlockTouch:PointerEvent|undefined
  const locked=()=>document.pointerLockElement===canvas
  const playing=()=>document.hasFocus()&&!document.hidden&&!document.documentElement.classList.contains('failed')&&active()
  const message=(zh:string,en:string)=>notify(document.documentElement.lang==='en'?en:zh)

  function release(next:Mode='free'){
    mode=next
    cancelAnimationFrame(frame)
    canvas.style.removeProperty('cursor')
    if(locked())document.exitPointerLock()
  }
  // Also catches non-dialog modes such as photography, portraits and sports.
  function watch(){
    if(!playing()){release(document.hasFocus()&&!document.hidden?'ready':'free');return}
    frame=requestAnimationFrame(watch)
  }
  function failed(){
    if(mode!=='requesting')return
    release()
    message('浏览器未锁定鼠标 · 按住拖动环视，单击画面重试','Drag to look around. Click the scene to retry mouse lock.')
  }
  function request(){
    if(!playing()||mode==='requesting'||mode==='alt'||locked()||document.pointerLockElement)return
    mode='requesting'
    if(!canvas.requestPointerLock){failed();return}
    try{
      // Older browsers only report failure via pointerlockerror.
      void canvas.requestPointerLock()?.catch(failed)
    }catch{failed()}
  }
  document.addEventListener('pointerlockchange',()=>{
    if(!locked()){
      if(mode==='locked')release()
      else if(mode==='resuming'){mode='ready';request()}
      return
    }
    // Unlock and re-lock can finish in one frame. Both queued events
    // then report the same current owner, not two independent locks.
    if(mode==='locked'||mode==='resuming')return
    // An earlier request may settle after blur or after a menu opened.
    if(mode!=='requesting'||!playing()){release();return}
    mode='locked'
    canvas.style.cursor='none'
    watch()
    if(!explained){
      explained=true
      message('已锁定鼠标 · 按住 Alt 点按钮，按反引号键解锁','Mouse locked · Hold Alt for buttons or press Backquote to release.')
    }
  })
  document.addEventListener('pointerlockerror',failed)
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)release()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)release()})
  window.addEventListener('pagehide',()=>release())
  window.addEventListener('blur',()=>release())
  window.addEventListener('pointerdown',e=>{
    unlockTouch=e.pointerType==='touch'&&locked()?e:undefined
    directPointer=!isMousePointer(e)
    if(directPointer)release()
  },true)
  window.addEventListener('keydown',e=>{
    if(e.isComposing||e.ctrlKey||e.metaKey||e.repeat||typingIn(e.target)||!playing())return
    const key=gameKey(e)
    if((key==='AltLeft'||key==='AltRight')&&mode!=='free'){
      e.preventDefault()
      release('alt')
    }else if(!e.altKey&&key==='Backquote'&&!e.defaultPrevented){
      e.preventDefault()
      if(locked()||mode==='requesting')release()
      else request()
    }else if(!e.altKey&&mode==='ready'&&/^(Key[WASD]|Arrow(Left|Right|Up|Down))$/.test(key)){
      request()
    }
  },true)
  window.addEventListener('keyup',e=>{
    if(mode!=='alt'||!/^Alt(Left|Right)$/.test(gameKey(e)))return
    if(locked()){mode='resuming';return}
    mode='ready'
    request()
  },true)
  const limit=(v:number)=>Math.max(-64,Math.min(v,64))
  canvas.addEventListener('mousemove',e=>{
    if(mode!=='locked'||!locked()||e.altKey||!(e.movementX||e.movementY)||!playing())return
    turn(limit(e.movementX),limit(e.movementY))
  })
  return {
    enter(){
      if(directPointer||matchMedia('(pointer:coarse)').matches||locked()||mode==='requesting')return
      // A direct link or a long load can outlive the original click.
      mode='ready'
      if(navigator.userActivation?.isActive!==false)request()
      else if(playing())message('单击画面或开始移动以锁定鼠标','Click the scene or start moving to lock the mouse.')
    },
    request,
    releasedBy:(event:PointerEvent)=>unlockTouch===event,
  }
}
