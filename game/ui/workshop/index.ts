import {workshop,type ModuleCard} from '../../gameplay/workshop/index'
import {requestModule,type WorkshopRequest} from '../../platform/workshop/access'
import {composingText} from '../../platform/gameKeys'
import {action,busy,inClassicPack,progress,size,tr} from './cards'
import {browse,shell,subpage,type Page,type Tab} from './view'
import '../theme.css'
import './style.css'

type TryOutfit={id:string,resume?:()=>void}
declare global{
  interface WindowEventMap{'qiushi-try-outfit':CustomEvent<TryOutfit>}
}
type Position={page:Page,scroll:number,focus:string}
type Snapshot={tab:Tab,category:string,search:string,previous:HTMLElement|null,trail:Position[],at:Position}

let installed=false
let dialog:HTMLDialogElement|undefined
let pause:((open:boolean)=>void)|undefined
export const workshopOpen=()=>!!dialog?.open

// The lobby can become a live Yuquan session without reloading the page.
// Keep a single listener and use the newest session's pause hooks.
export function installWorkshop(onPause?:(open:boolean)=>void){
  if(import.meta.env.MODE==='portable')return
  if(onPause)pause=onPause
  if(installed)return
  installed=true
  let panel:HTMLDialogElement
  const find=<T extends HTMLElement=HTMLElement>(selector:string)=>panel.querySelector<T>(selector)!
  const content=()=>find('.ws-content')
  const search=()=>find<HTMLInputElement>('[type=search]')
  const category=()=>find<HTMLSelectElement>('[data-category]')
  const intents=new Map<string,boolean>()
  let tab:Tab='featured'
  let page:Page={kind:'browse'}
  let trail:Position[]=[]
  let generation=0,noticeTimer=0
  let signature=''
  let previous:HTMLElement|null=null

  function identify(node:Element|null){
    if(!(node instanceof HTMLElement))return ''
    const {setting,action,id}=node.dataset
    if(setting)return '[data-setting="'+setting+'"]'
    return action?'[data-action="'+action+'"][data-id="'+(id??'')+'"]':''
  }
  function position():Position{
    return {page,scroll:content().scrollTop,focus:identify(document.activeElement)}
  }
  function restoreFocus(selector:string){
    const host=content()
    const current=selector&&panel.querySelector<HTMLElement>(selector)
    const id=selector.match(/data-id="([\w-]+)"/)?.[1]
    const item=id&&host.querySelector<HTMLElement>('[data-module="'+id+'"]')
    const next=item&&item.querySelector<HTMLElement>('button:not(:disabled)')
    const target=current&&!current.closest('[hidden]')&&!current.matches(':disabled')?current:next||host
    target.focus({preventScroll:true})
  }
  function restore(at:Position){
    content().scrollTop=at.scroll
    restoreFocus(at.focus)
  }
  function status(){
    if(!panel?.open||noticeTimer)return
    find('.ws-notice').textContent=!workshop.available?tr('当前无法下载扩展，仍可继续基础游戏。','Downloads unavailable. The base game remains playable.'):
      !workshop.master&&page.kind!=='prompt'?tr('扩展已暂停，打开总开关即可恢复。','Extensions paused. Use the master switch to resume.'):''
  }
  function clearNotice(){
    clearTimeout(noticeTimer)
    noticeTimer=0
  }
  function feedback(text:string){
    if(!panel?.open)return
    clearTimeout(noticeTimer)
    find('.ws-notice').textContent=text
    noticeTimer=window.setTimeout(()=>{noticeTimer=0;status()},2500)
  }
  function refreshStorage(){
    const target=find('[data-usage]')
    if(!target)return
    void workshop.storage().then(({modules,used,quota})=>{
      target.textContent=tr('扩展文件 ','Module files ')+size(modules)+' · '+tr('网站已用 ','Site usage ')+size(used)+
        (quota?' / '+size(quota):'')
    }).catch(()=>{target.textContent=tr('无法读取存储用量。','Storage usage unavailable.')})
  }
  function render(reset=false){
    if(!panel?.open)return
    if(reset)clearNotice()
    const cards=workshop.list()
    const main=page.kind==='browse'
    const waiting=workshop.restoring||workshop.restoreFailed
    panel.dataset.view=main?tab:page.kind
    const admin=page.kind==='settings'||page.kind==='storage'
    find('.ws-bar').hidden=waiting||!main&&!admin
    find('nav').hidden=!main
    find('.ws-admin').hidden=!admin
    find('.ws-path').hidden=!admin&&page.kind!=='detail'&&page.kind!=='bundle'
    find('.ws-tools').hidden=!main||tab==='downloads'
    find('[data-action=preferences]').hidden=waiting||!main
    const master=find('[data-action=master]')
    master.hidden=waiting||page.kind==='uninstall'||page.kind==='clear'||page.kind==='prompt'
    master.toggleAttribute('disabled',!workshop.available)
    master.setAttribute('aria-checked',String(workshop.master))
    for(const button of panel.querySelectorAll<HTMLElement>('[data-tab]')){
      button.setAttribute('aria-pressed',String((admin?page.kind:tab)===button.dataset.tab))
    }
    find('[data-count]').textContent=String(cards.filter(c=>busy(c)||c.error||c.update).length||'')
    const focus=identify(document.activeElement)
    const host=content()
    const scroll=reset?0:host.scrollTop
    status()
    host.setAttribute('aria-busy',String(workshop.restoring))
    if(workshop.restoring)host.textContent=tr('正在校验本机扩展…','Checking local modules…')
    else if(workshop.restoreFailed)host.innerHTML=
      '<p class="ws-error" role="alert">'+tr('暂时无法读取本机扩展。可以重试或关闭工坊继续玩。','Could not read local modules. Retry or close the workshop to keep playing.')+'</p>'+
      '<div class="ws-actions">'+action('retry-read',tr('重新读取','Retry'),'', 'ws-primary')+'</div>'
    else host.innerHTML=main?browse(cards,tab,category().value,search().value.trim(),intents):subpage(page,cards,intents)
    host.scrollTop=scroll
    if(page.kind==='storage')refreshStorage()
    if(reset)host.focus({preventScroll:true})
    else if(focus)restoreFocus(focus)
  }
  // Keep the search caret, scroll position and native range drag alive while
  // downloads stream. Only a state transition needs a new set of controls.
  function sync(){
    if(!panel?.open)return
    const cards=workshop.list()
    const key=JSON.stringify([workshop.restoring,workshop.restoreFailed,workshop.master,workshop.available,cards.map(c=>[
      c.id,c.status,c.installed,c.storedBytes,c.enabled,c.active,c.update,c.requiresUpdate,c.error,c.version,c.settings,workshop.suppressed(c.id),
    ])])
    if(key!==signature){
      signature=key
      render()
      return
    }
    for(const meter of panel.querySelectorAll<HTMLElement>('[data-progress]')){
      const card=cards.find(c=>c.id===meter.dataset.progress)
      if(card)meter.innerHTML=progress(card)
    }
  }

  function open({id,source}:WorkshopRequest,saved?:Snapshot){
    if(panel?.open)return
    const cards=workshop.list()
    const target=id&&cards.find(c=>c.id===id)
    if(id&&!target)return
    // Only unsolicited shortcut prompts can be muted. A deliberate choice
    // must always return to the preview that initiated it.
    const selection=source==='selection'
    if(!selection&&target&&!target.installed&&workshop.suppressed(target.id))return
    // The previous dialog may still have its native "close" event queued.
    // Keep its result and one-shot listeners separate from a rapid reopen.
    panel=dialog=document.createElement('dialog')
    panel.className='qs-workshop'
    panel.dataset.workshopPanel=''
    panel.dataset.qsUi=''
    panel.addEventListener('click',onClick)
    panel.addEventListener('input',onInput)
    panel.addEventListener('change',onChange)
    panel.addEventListener('cancel',e=>{e.preventDefault();back()})
    generation++
    previous=saved?saved.previous:document.activeElement instanceof HTMLElement?document.activeElement:null
    tab=saved?.tab??'featured'
    trail=saved?.trail??[]
    signature=''
    page=saved?.at.page??(id?{kind:'prompt',id,selection}:{kind:'browse'})
    panel.lang=document.documentElement.lang
    panel.setAttribute('aria-label',tr('求是创意工坊','Qiushi Workshop'))
    panel.innerHTML=shell(cards)
    if(saved){search().value=saved.search;category().value=saved.category}
    // The independent lobby hides the future WebGL viewport until play.
    const parent=document.querySelector('#welcome')?document.body:document.querySelector('#viewport,#stage')??document.body
    parent.append(panel)
    panel.showModal()
    pause?.(true)
    if(document.pointerLockElement)document.exitPointerLock()
    if(!saved)workshop.track('open',id)
    sync()
    if(saved)restore(saved.at)
    else find('[data-action=close]').focus({preventScroll:true})
  }
  function close(){
    if(!panel?.open)return
    clearNotice()
    // The browser dispatches "close" later. A download that finishes after
    // choosing the background must not change the editor's current draft.
    const id=page.kind==='prompt'&&page.selection?page.id:''
    const ready=id&&workshop.list().some(card=>card.id===id&&card.active&&!busy(card))
    panel.close(ready?id:'')
    panel.remove()
    panel.replaceChildren()
    pause?.(false)
    if(previous?.isConnected)previous.focus({preventScroll:true})
    previous=null
  }
  function back(){
    const prior=trail.pop()
    if(!prior)return close()
    page=prior.page
    render(true)
    restore(prior)
  }
  function preview(id:string){
    const saved={at:position(),trail,tab,category:category().value,search:search().value,previous}
    const token=generation
    const resume=()=>{if(!panel?.open&&generation===token)open({},saved)}
    close()
    window.dispatchEvent(new CustomEvent<TryOutfit>('qiushi-try-outfit',{detail:{id,resume}}))
  }
  function go(next:Page){
    trail.push(position())
    page=next
    if(next.kind==='detail')workshop.track('detail',next.id)
    render(true)
  }
  function download(card:ModuleCard,enable:boolean){
    if(busy(card))return
    intents.set(card.id,enable)
    return workshop.install(card.id,enable)
  }
  function cancel(id:string){
    intents.delete(id)
    workshop.cancel(id)
  }
  function selectTab(next:Tab){
    tab=next
    search().value=''
    category().value=''
    render(true)
  }
  async function perform(action:string,id:string){
    const cards=workshop.list()
    const card=cards.find(c=>c.id===id)
    switch(action){
      case 'back':return back()
      case 'retry-read':return workshop.refresh()
      case 'close':case 'dismiss':return close()
      case 'preferences':return go({kind:'settings'})
      case 'discover':return selectTab('featured')
      case 'clear-filter':return selectTab(tab)
      case 'master':case 'resume':
        clearNotice()
        return workshop.setMaster(action==='resume'||!workshop.master)
      case 'bundle':return go({kind:'bundle'})
      case 'cancel-pack':
        for(const item of cards.filter(inClassicPack))if(busy(item))cancel(item.id)
        return
    }
    if(id==='bundle'&&(action==='install'||action==='download')){
      const enable=action==='install'
      await Promise.all(cards.filter(inClassicPack).map(item=>{
        if(!item.installed||item.update)return download(item,enable||item.enabled)
        if(enable&&!item.enabled)return workshop.enable(item.id,true)
        return undefined
      }))
      return
    }
    if(!card)return
    switch(action){
      case 'try':
        if(card.active&&card.category==='character'&&!busy(card))preview(id)
        return
      case 'manage':return go({kind:'detail',id})
      case 'detail':case 'clear':case 'uninstall':return go({kind:action,id})
      case 'confirm': {
        if((page.kind!=='clear'&&page.kind!=='uninstall')||page.id!==id)return
        const clear=page.kind==='clear'
        const token=generation
        back()
        if(clear)await workshop.clearData(id)
        else{
          intents.delete(id)
          await workshop.uninstall(id)
        }
        if(!panel?.open||generation!==token)return
        const updated=workshop.list().find(c=>c.id===id)
        if(!updated||updated.error)return
        refreshStorage()
        feedback(clear?tr('设置已恢复默认。','Settings reset.'):tr('已卸载，保留偏好和校园进度。','Uninstalled. Preferences and progress kept.'))
        return
      }
      case 'suppress':workshop.suppress(id,true);return close()
      case 'restore':workshop.suppress(id,false);render();return feedback(tr('已恢复提示。','Prompt restored.'))
      case 'install':case 'download':return download(card,action==='install')
      case 'update':return download(card,card.enabled)
      case 'retry':return download(card,intents.get(id)??card.enabled)
      case 'cancel':return cancel(id)
      case 'enable':case 'disable':return workshop.enable(id,action==='enable')
      case 'reset':return workshop.reset(id)
      case 'animation':case 'effects':return workshop.configure(id,{[action]:!card.settings[action]})
    }
  }
  function failed(){
    feedback(tr('操作未完成，请重试。','Could not complete the action. Please try again.'))
  }

  function onClick(e:MouseEvent){
    e.stopPropagation()
    const el=e.target
    if(!(el instanceof Element))return
    if(el===panel)return back()
    const button=el.closest('button')
    if(!button||button.disabled)return
    if(document.activeElement!==button)button.focus({preventScroll:true})
    const data=button.dataset
    if(data.tab){
      if(data.tab==='settings'||data.tab==='storage'){
        page={kind:data.tab}
        render(true)
      }else selectTab(data.tab as Tab)
    }else if(data.action)void perform(data.action,data.id??'').then(sync,failed)
  }
  function onInput(e:Event){
    const el=e.target
    if(el===search()){
      render()
      content().scrollTop=0
    }else if(el instanceof HTMLInputElement&&el.dataset.setting==='volume'){
      el.nextElementSibling!.textContent=el.value+'%'
    }
  }
  function onChange(e:Event){
    const el=e.target
    if(el===category())return render(true)
    if(!(el instanceof HTMLInputElement||el instanceof HTMLSelectElement)||!el.dataset.setting)return
    const key=el.dataset.setting
    void workshop.configure('lingxiao',{[key]:key==='volume'?Number(el.value):el.value}).then(sync,failed)
  }
  // Capture before campus shortcuts. Browser defaults still handle IME,
  // Tab, Space, native selects and keyboard activation of the focus target.
  function intercept(e:KeyboardEvent){
    if(!panel?.open)return
    e.stopImmediatePropagation()
    if(e.key==='Escape'&&!composingText(e)){
      e.preventDefault()
      if(e.type==='keydown'&&!e.repeat)back()
    }
  }
  window.addEventListener('keydown',intercept,true)
  window.addEventListener('keyup',intercept,true)
  document.addEventListener('click',e=>{
    if(!(e.target instanceof Element)||!e.target.closest('[data-workshop]'))return
    e.preventDefault()
    e.stopPropagation()
    requestModule()
  },true)
  window.addEventListener('qiushi-workshop',event=>open((event as CustomEvent<WorkshopRequest>).detail??{}))
  window.addEventListener('pagehide',()=>{generation++;close()})
  workshop.subscribe(sync)
  void workshop.refresh().catch(failed)
}
