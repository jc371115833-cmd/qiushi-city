// Prefer the physical key so Shift and a non-Latin layout do not change the
// controls. A few keyboards and browser input methods only expose a key label
// or a legacy virtual-key number. Resolve keyup by exactly the same rules.
type KeyData = Partial<Pick<KeyboardEvent,'code'|'key'|'keyCode'|'which'|'location'>>
export function gameKey(e:KeyData):string{
  const c=e.code||''
  if(c&&c!=='Unidentified'&&c!=='Process'&&c!=='Unknown'&&c!=='None'){
    if(/^[A-Za-z]$/.test(c))return 'Key'+c.toUpperCase()
    return c
  }
  const key=e.key||''
  if(/^[a-zA-Z]$/.test(key))return 'Key'+key.toUpperCase()
  if(/^[0-9]$/.test(key))return (e.location===3?'Numpad':'Digit')+key
  if(key==='Shift')return e.location===2?'ShiftRight':'ShiftLeft'
  if(key===' '||key==='Spacebar')return 'Space'
  if(/^(Arrow(Up|Down|Left|Right)|Enter|Tab|Escape|Backspace|Space|F[789])$/.test(key))return key
  if(key==='`'||key==='~')return 'Backquote'
  if(key==='/')return 'Slash'
  if(key==='+'||key==='=')return key==='+'&&e.location===3?'NumpadAdd':'Equal'
  if(key==='-'||key==='_')return e.location===3?'NumpadSubtract':'Minus'
  // 229 is the IME Process key. It does not identify a letter.
  const n=e.keyCode||e.which||0
  if(n>=65&&n<=90)return 'Key'+String.fromCharCode(n)
  if(n>=48&&n<=57)return 'Digit'+(n-48)
  if(n>=96&&n<=105)return 'Numpad'+(n-96)
  if(n>=37&&n<=40)return ['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'][n-37]
  if(n===13)return 'Enter'
  if(n===27)return 'Escape'
  if(n>=118&&n<=120)return 'F'+(n-111)
  if(n===107)return 'NumpadAdd'
  if(n===109)return 'NumpadSubtract'
  if(n===187)return 'Equal'
  if(n===189)return 'Minus'
  if(n===191)return 'Slash'
  if(n===192)return 'Backquote'
  if(n===32)return 'Space'
  if(n===16)return e.location===2?'ShiftRight':'ShiftLeft'
  return ''
}

// Input methods can report isComposing on the non-editable game surface.
// A real editor, including an active map search, always owns its input.
export function typingIn(target:EventTarget|null){
  if(!(target instanceof HTMLElement))return false
  if(target.isContentEditable||target instanceof HTMLTextAreaElement)return true
  if(target instanceof HTMLInputElement)return !['button','checkbox','radio','range','submit'].includes(target.type)
  return !!target.closest('[role=textbox]')
}

// Some IMEs send the candidate's last Enter or Escape after compositionend.
// Keep code 229 scoped to text fields. It can be a physical key on canvas.
export function composingText(e:KeyboardEvent){
  return e.isComposing||e.keyCode===229&&typingIn(e.target)
}

export function focusGame(canvas:HTMLCanvasElement){
  canvas.tabIndex=-1
  canvas.setAttribute('inputmode','none')
  canvas.focus({preventScroll:true})
}

// Title pages and local activities may own a shortcut only while their
// screen is active. Keep the ability to capture a minigame's final Escape.
export function bindScopedKeys(active:()=>boolean,route:(e:KeyboardEvent)=>void,
  options:AddEventListenerOptions={},target:Window|Document=window){
  target.addEventListener('keydown',event=>{
    const e=event as KeyboardEvent
    if(active()&&!e.defaultPrevented&&!composingText(e)&&!e.ctrlKey&&!e.metaKey&&!e.altKey)route(e)
  },options)
}

// The active campus can register a workshop shortcut with the existing input
// route. No module-specific window listeners are needed before installation.
let workshopKey: ((code:string,repeat:boolean) => boolean) | undefined
export function setWorkshopKey(handler: typeof workshopKey) { workshopKey=handler }

// Keep movement responsive if a host webview also registers document shortcuts.
// Only take movement, use and the configured workshop key in the scene. Let dialogs and the IME handle their own keys.
export function bindPlayKeys(active:()=>boolean,route:(e:KeyboardEvent)=>void){
  window.addEventListener('keydown',e=>{
    if(!active()||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||e.isComposing)return
    const code=gameKey(e)
    if(typingIn(e.target))return
    if(e.target instanceof Element&&e.target.closest('dialog,[data-boot],select,input'))return
    if(document.querySelector('dialog[open]'))return
    if(workshopKey?.(code,e.repeat)){
      e.preventDefault()
      e.stopImmediatePropagation()
      return
    }
    if(!/^Key[WASDEF]$/.test(code))return
    route(e)
    e.stopPropagation()
  },true)
  window.addEventListener('keydown',e=>{
    if(e.cancelBubble)return
    // A player tabbing to a HUD action uses the native button keys. Space
    // on the canvas still jumps or brakes, even if a pointer was used first.
    if((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement&&
      e.target.matches('#hud button:focus-visible'))return
    route(e)
  })
}
