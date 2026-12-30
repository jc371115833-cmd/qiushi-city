import {gameKey,typingIn} from './gameKeys'

let entering:HTMLCanvasElement|undefined

function requestLock(canvas:HTMLCanvasElement){
  if(!canvas.requestPointerLock||document.pointerLockElement)return false
  try{
    // Older engines return void and report rejection via pointerlockerror.
    void canvas.requestPointerLock()?.catch(()=>{})
    return true
  }catch{return false}
}

// Fullscreen consumes the click/key activation. Request relative motion first,
// in the same gesture. The lobby and character editor never pass a canvas.
export function enterGameFullscreen(canvas?:HTMLCanvasElement){
  const root=document.documentElement
  const full=!!document.fullscreenElement
  if(!full&&(!document.fullscreenEnabled||!root.requestFullscreen||navigator.userActivation?.isActive===false))return false
  const asked=canvas&&!matchMedia('(pointer:coarse)').matches&&requestLock(canvas)
  if(full)return false
  // Pointer Lock can succeed before the browser finishes entering fullscreen.
  if(asked)entering=canvas
  const settled=()=>{if(entering===canvas)entering=undefined}
  const denied=()=>{
    settled()
    if(asked&&document.pointerLockElement===canvas&&!document.fullscreenElement)document.exitPointerLock()
  }
  try{
    void root.requestFullscreen({navigationUI:'hide'}).then(settled,denied)
    return true
  }catch{denied();return false}
}

export function exitGameFullscreen(){
  if(!document.fullscreenElement||!document.exitFullscreen){
    if(!document.documentElement.dataset.campusMouse)return false
    window.dispatchEvent(new Event('campus-release-mouse'))
    return true
  }
  try{
    void document.exitFullscreen().catch(()=>{})
    return true
  }catch{return false}
}

// Use relative movement if available. Some embedded views enter fullscreen
// without granting Pointer Lock. The same play state owns the cursor and HUD
// in both cases. Menus and explicit release always return control to the UI.
export function bindGameMouse(canvas:HTMLCanvasElement,active:()=>boolean,
  turn:(x:number,y:number)=>void,notify:(message:string)=>void,follow=()=>true){
  const desktop=!matchMedia('(pointer:coarse)').matches
  const display=matchMedia('(display-mode: fullscreen)')
  const root=document.documentElement
  const locked=()=>document.pointerLockElement===canvas
  const full=()=>!!document.fullscreenElement||display.matches
  const focus=()=>document.hasFocus()&&!document.hidden
  let free=false,manual=false,ownRelease=false,wasLocked=locked()
  let frame=0,playing=false,waiting=false,retried=false,previous=0
  let edgeX=0,edgeY=0
  const stopEdge=()=>{edgeX=edgeY=0}
  function cursor(on:boolean){
    const state=on?(locked()?'locked':'edge'):''
    if(state!==root.dataset.campusMouse){
      if(state)root.dataset.campusMouse=state
      else if(root.hasAttribute('data-campus-mouse'))delete root.dataset.campusMouse
    }
    if(state!=='edge')stopEdge()
  }
  function release(){
    cursor(false)
    if(!locked())return
    ownRelease=true
    document.exitPointerLock()
  }
  function suspend(){
    playing=waiting=manual=retried=false
    release()
  }
  function start(){
    if(!frame)frame=requestAnimationFrame(watch)
  }
  function watch(now:number){
    frame=0
    if(!full()&&!manual){suspend();return}
    const live=desktop&&!free&&focus()&&active()&&(manual||follow())
    if(!live)suspend()
    else{
      cursor(true)
      if(!playing){
        playing=true
        if(!locked()){
          waiting=navigator.userActivation?.isActive===false
          requestLock(canvas)
        }
      }
      if(!locked()&&(edgeX||edgeY)){
        const dt=Math.min(50,now-previous)*.001
        turn(edgeX*dt,edgeY*dt)
      }
    }
    previous=now
    if(full()||manual)start()
  }
  function resume(){
    if(waiting&&!locked()&&!free&&playing&&focus()&&active()&&navigator.userActivation?.isActive){
      waiting=false
      retried=true
      requestLock(canvas)
    }
  }
  // A return from a dialog may have lost activation. Retry on a genuine
  // gesture, before the gameplay keyboard handler consumes movement keys.
  window.addEventListener('keydown',e=>{
    if(e.key==='Alt')stopEdge()
    if(!e.repeat&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&!typingIn(e.target)&&
       !['Escape','Backquote','F8'].includes(gameKey(e)))resume()
  },true)
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.defaultPrevented||typingIn(e.target))return
    const code=gameKey(e)
    if(code!=='F8'&&code!=='Backquote'||!desktop||!active())return
    e.preventDefault()
    if(code==='F8'&&document.fullscreenElement){exitGameFullscreen();return}
    if(playing||locked()){
      free=true
      suspend()
      return
    }
    free=false
    if(code==='F8'&&!full()&&enterGameFullscreen(follow()?canvas:undefined))return
    manual=true
    playing=true
    cursor(true)
    requestLock(canvas)
    start()
  })
  canvas.addEventListener('pointerdown',resume)
  document.addEventListener('pointerlockchange',()=>{
    if(locked()){
      wasLocked=true
      ownRelease=waiting=false
      if(!focus()||free||!full()&&!manual&&entering!==canvas){release();return}
      if(!full()&&!manual)return
      if(playing)cursor(true)
      start()
    }else{
      const escaped=wasLocked&&!ownRelease&&focus()&&active()
      wasLocked=ownRelease=false
      if(escaped){
        free=true
        suspend()
        exitGameFullscreen()
      }
    }
  })
  document.addEventListener('pointerlockerror',()=>{
    if(!playing||locked()||waiting)return
    // A transition, permission prompt or a recent Esc can deny the first
    // request. Retry on just one fresh gameplay gesture, never on a timer.
    if(!retried)waiting=true
    else notify('浏览器未锁定指针 · 移到边缘可连续转向，按反引号键释放')
  })
  function screenChanged(){
    free=playing=waiting=manual=retried=false
    if(full())start()
    else release()
  }
  document.addEventListener('fullscreenchange',screenChanged)
  display.addEventListener?.('change',screenChanged)
  window.addEventListener('campus-release-mouse',()=>{free=true;suspend()})
  window.addEventListener('blur',suspend)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
  if(full())start()
  const limit=(v:number)=>Math.max(-128,Math.min(v,128))
  function move(e:MouseEvent){
    if(e.altKey||!active()||!focus()){stopEdge();return}
    if(playing&&!locked()){
      // A narrow, proportional edge strip keeps turning even when the OS
      // stops delivering movement. Reversing direction stops it immediately.
      const edge=(v:number,size:number,delta:number)=>{
        const band=Math.min(18,size*.025)
        if(v<band&&delta<=0)return v/band-1
        if(v>size-band&&delta>=0)return 1-(size-v)/band
        return 0
      }
      edgeX=edge(e.clientX,innerWidth,e.movementX)*610
      edgeY=edge(e.clientY,innerHeight,e.movementY)*345
    }
    if(e.movementX||e.movementY)turn(limit(e.movementX),limit(e.movementY))
  }
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'&&!free&&!locked()&&(playing||!e.buttons&&follow()))move(e)
  })
  // Relative movement is delivered at document level by some webviews.
  document.addEventListener('mousemove',e=>{if(locked())move(e)})
}
