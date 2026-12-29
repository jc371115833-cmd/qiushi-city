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

// The ordinary cursor remains available for HUD buttons. Players can opt
// into relative, unlimited movement while exploring. Never grab it again
// automatically after the player has opened a menu or released the lock.
export function bindGameMouse(canvas:HTMLCanvasElement,active:()=>boolean,
  turn:(x:number,y:number)=>void,notify:(message:string)=>void,follow=()=>true){
  const locked=()=>document.pointerLockElement===canvas
  const release=()=>{if(locked())document.exitPointerLock()}
  function watch(){
    if(!locked())return
    if(!active()){release();return}
    requestAnimationFrame(watch)
  }
  const failed=()=>notify('未能锁定鼠标，仍可直接移动鼠标环视')
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.repeat||typingIn(e.target))return
    if(gameKey(e)!=='Backquote'||!active())return
    e.preventDefault()
    if(locked()){release();return}
    if(!canvas.requestPointerLock){failed();return}
    try{
      // Older browsers only report failure via pointerlockerror.
      void canvas.requestPointerLock()?.catch(()=>{})
    }catch{failed()}
  })
  document.addEventListener('pointerlockchange',()=>{
    if(!locked())return
    notify('连续环视已开启 · 按反引号键释放鼠标')
    watch()
  })
  document.addEventListener('pointerlockerror',failed)
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)release()})
  window.addEventListener('blur',release)
  const limit=(v:number)=>Math.max(-64,Math.min(v,64))
  function move(e:MouseEvent){
    if(e.altKey||!(e.movementX||e.movementY)||!active()||!document.hasFocus())return
    turn(limit(e.movementX),limit(e.movementY))
  }
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'&&!e.buttons&&!locked()&&follow())move(e)
  })
  canvas.addEventListener('mousemove',e=>{if(locked())move(e)})
}
