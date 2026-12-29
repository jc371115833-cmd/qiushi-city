import {keyAction,keyLabel,skipShortcut,type GameAction} from '../engine/controls'
import {icon} from './icons'
import './pause.css'

type Shortcut=[command:string,label:string,symbol:string,action?:GameAction]
export type PauseState={
  place:string
  task?:{name:string,detail?:string}
  activity?:Shortcut[]
  extras?:Shortcut[]
}

function text(value:string){
  return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
}
function option([command,label,symbol,action]:Shortcut){
  const key=action&&keyLabel(action)
  return `<button type="button" data-act="${text(command)}">${icon(symbol,18)}<span>${text(label)}</span>${key?`<kbd>${key}</kbd>`:''}</button>`
}

// A campus only contributes current activity actions. Navigation and hotkeys
// use the same template inside either a native dialog or an existing game panel.
const shortcuts:Shortcut[]=[
  ['map','校园地图','map','map'],['missions','本校任务','flag','missions'],
  ['world.character','角色穿搭','person','character'],['garage','车库','car','garage'],
  ['world.journal','旅行履历','book'],['world.travel','跨校旅行','plane','travel'],
  ['world.settings','游戏设置','gear','weather'],['how','操作指南','gamepad','how'],
]
function enabled([id]:Shortcut){
  return id!=='world.travel'||import.meta.env.MODE!=='portable'
}
export function pauseAction(code:string){
  const key=keyAction(code)
  return key?shortcuts.find(item=>item[3]===key&&enabled(item))?.[0]:undefined
}
export function pauseSheet({place,task,activity=[],extras=[]}:PauseState){
  const items=shortcuts.filter(enabled)
  return `<section class="qs-pause" data-qs-ui aria-label="游戏暂停">
    <div class="qp-head"><i>${icon('pause',21)}</i><div><span>${text(place)}</span><h2>暂停一下</h2></div></div>
    <button type="button" class="qp-resume" data-act="back" autofocus>${icon('play',18)}继续游戏<kbd>Esc</kbd></button>
    ${task?`<div class="qp-task"><strong>${text(task.name)}</strong>${task.detail?`<p>${text(task.detail)}</p>`:''}</div>`:''}
    ${activity.length?`<div class="qp-activity">${activity.map(option).join('')}</div>`:''}
    <div class="qp-grid">${items.map(option).join('')}</div>
    <div class="qp-foot">${extras.map(option).join('')}${option(['leave','返回标题画面','home'])}</div>
  </section>`
}

export function leaveSheet(message:string){
  return `<section class="qs-pause qp-leave" data-qs-ui aria-label="返回标题画面">
    <h2>回到标题画面？</h2><p>${text(message)}</p>
    <div class="qp-activity">${option(['back','取消','close'])}${option(['exit','返回标题','home'])}</div>
    <p role="status"></p>
  </section>`
}

/** Modal adapter for native-dialog maps. Do not send a key through to the world on close. */
export function createPauseDialog(stage:HTMLElement,state:()=>PauseState,choose:(action:string)=>void,exit:()=>string|undefined){
  const dialog=document.createElement('dialog')
  dialog.className='qs-pause-layer'
  dialog.setAttribute('aria-label','游戏暂停')
  stage.append(dialog)
  const panel=document.createElement('div')
  panel.className='qs-pause-panel'
  dialog.append(panel)
  let leaving=false
  function draw(confirm:boolean){
    leaving=confirm
    panel.innerHTML=confirm?leaveSheet('已保存的成绩和起点将保留。离开会结束本局活动并归还车船。'):pauseSheet(state())
    if(!dialog.open)dialog.showModal()
    panel.scrollTop=0
    panel.querySelector<HTMLButtonElement>('[data-act="back"]')!.focus({preventScroll:true})
  }
  function act(id:string){
    if(id==='leave')return draw(true)
    if(id==='back'&&leaving)return draw(false)
    if(id==='exit'){
      const issue=exit()
      if(issue){
        panel.querySelector('[role=status]')!.textContent=issue
        return
      }
    }
    dialog.close()
    if(id!=='back')choose(id)
  }
  dialog.addEventListener('click',e=>{
    const el=e.target
    if(!(el instanceof Element))return
    const id=el.closest<HTMLButtonElement>('[data-act]')?.dataset.act
    if(id)act(id)
    else if(el===dialog)act('back')
  })
  dialog.addEventListener('cancel',e=>{e.preventDefault();act('back')})
  dialog.addEventListener('keydown',e=>{
    e.stopPropagation()
    if(skipShortcut(e)||e.repeat)return
    if(e.key==='Escape'){
      e.preventDefault()
      act('back')
      return
    }
    if(leaving)return
    const command=pauseAction(e.code)
    if(command){e.preventDefault();act(command)}
  })
  return {open:()=>draw(false),close:()=>dialog.close()}
}
