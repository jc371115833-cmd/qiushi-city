import {workshop,type ModuleCard} from '../../gameplay/workshop/index'
import {requestModule,type WorkshopRequest} from '../../platform/workshop/access'
import {busy,isGuest,progress,size,tr} from './cards'
import {browse,shell,subpage,type Page,type Tab} from './view'
import '../theme.css'
import './style.css'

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
  const panel=dialog=document.createElement('dialog')
  panel.className='qs-workshop'
  panel.dataset.workshopPanel=''
  panel.dataset.qsUi=''
  const find=<T extends HTMLElement=HTMLElement>(selector:string)=>panel.querySelector<T>(selector)!
  const content=()=>find('.ws-content')
  const search=()=>find<HTMLInputElement>('[type=search]')
  const category=()=>find<HTMLSelectElement>('[data-category]')
  const history=new Set<string>()
  const intents=new Map<string,boolean>()
  let tab:Tab='featured'
  let page:Page={kind:'browse'}
  let trail:{page:Page,scroll:number,focus:string}[]=[]
  let signature=''
  let previous:HTMLElement|null=null

  function identify(node:Element|null){
    if(!(node instanceof HTMLElement))return ''
    const {setting,action,id}=node.dataset
    if(setting)return '[data-setting="'+setting+'"]'
    return action?'[data-action="'+action+'"][data-id="'+(id??'')+'"]':''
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
    if(!panel.open)return
    const cards=workshop.list()
    const main=page.kind==='browse'
    panel.dataset.view=main?tab:page.kind
    find('nav').hidden=!main
    find('.ws-path').hidden=main||page.kind==='prompt'||page.kind==='clear'||page.kind==='uninstall'
    find('.ws-tools').hidden=!main||!['mine','featured'].includes(tab)
    find('[data-action=master]').setAttribute('aria-checked',String(workshop.master))
    for(const button of panel.querySelectorAll<HTMLElement>('[data-tab]')){
      button.setAttribute('aria-pressed',String(tab===button.dataset.tab))
    }
    find('[data-count]').textContent=String(cards.filter(busy).length||'')
    const focus=identify(document.activeElement)
    const host=content()
    const scroll=reset?0:host.scrollTop
    const notice=!workshop.available?tr('当前无法下载扩展，仍可继续基础游戏。','Downloads are unavailable. The base game remains playable.'):
      !workshop.master?tr('总开关已关，扩展暂停使用。各模块设置保留。','Master switch is off. Your individual settings are kept.'):''
    find('.ws-notice').textContent=notice
    host.innerHTML=page.kind==='browse'?browse(cards,tab,category().value,search().value.trim().toLowerCase(),history):subpage(page,cards)
    host.scrollTop=scroll
    if(main&&tab==='storage')refreshStorage()
    if(reset)host.focus({preventScroll:true})
    else if(focus&&document.activeElement!==find('[data-action=master]')){
      const target=panel.querySelector<HTMLElement>(focus)??host
      target.focus({preventScroll:true})
    }
  }
  // Keep the search caret, scroll position and native range drag alive while
  // downloads stream. Only a state transition needs a new set of controls.
  function sync(){
    if(!panel.open)return
    const cards=workshop.list()
    const key=JSON.stringify([workshop.master,workshop.available,cards.map(c=>[
      c.id,c.status,c.installed,c.enabled,c.active,c.update,c.error,c.version,c.settings,workshop.suppressed(c.id),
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

  function open({id,source}:WorkshopRequest){
    if(panel.open)return
    const cards=workshop.list()
    const target=id&&cards.find(c=>c.id===id)
    if(id&&!target)return
    // A muted shortcut stays silent. Deliberately choosing an outfit still
    // opens its details without restoring the prompt or starting a download.
    const muted=target&&!target.installed&&workshop.suppressed(target.id)
    if(muted&&source!=='selection')return
    previous=document.activeElement instanceof HTMLElement?document.activeElement:null
    tab='featured'
    trail=[]
    signature=''
    page=id?{kind:muted?'detail':'prompt',id}:{kind:'browse'}
    panel.lang=document.documentElement.lang
    panel.setAttribute('aria-label',tr('求是创意工坊','Qiushi Workshop'))
    panel.innerHTML=shell(cards)
    // The independent lobby hides the future WebGL viewport until play.
    const parent=document.querySelector('#welcome')?document.body:document.querySelector('#viewport,#stage')??document.body
    parent.append(panel)
    panel.showModal()
    pause?.(true)
    if(document.pointerLockElement)document.exitPointerLock()
    workshop.track('open',id)
    sync()
    find('[data-action=close]').focus({preventScroll:true})
  }
  function close(){
    if(!panel.open)return
    panel.close()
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
    render()
    content().scrollTop=prior.scroll
    const target=prior.focus&&panel.querySelector<HTMLElement>(prior.focus)
    if(target)target.focus({preventScroll:true})
    else content().focus({preventScroll:true})
  }
  function go(next:Page){
    trail.push({page,scroll:content().scrollTop,focus:identify(document.activeElement)})
    page=next
    if(next.kind==='detail')workshop.track('detail',next.id)
    render(true)
  }
  function download(card:ModuleCard,enable:boolean){
    if(busy(card))return
    history.add(card.id)
    intents.set(card.id,enable)
    return workshop.install(card.id,enable)
  }
  async function perform(action:string,id:string){
    const cards=workshop.list()
    const card=cards.find(c=>c.id===id)
    switch(action){
      case 'back':return back()
      case 'close':case 'dismiss':return close()
      case 'master':return workshop.setMaster(!workshop.master)
      case 'bundle':return go({kind:'bundle'})
      case 'cancel-pack':
        for(const item of cards.filter(isGuest))if(busy(item))workshop.cancel(item.id)
        return
      case 'updates':return find('[data-tab=downloads]').click()
    }
    if(id==='bundle'&&(action==='install'||action==='download')){
      const enable=action==='install'
      await Promise.all(cards.filter(isGuest).map(item=>{
        if(!item.installed||item.update)return download(item,enable||item.enabled)
        if(enable&&!item.enabled)return workshop.enable(item.id,true)
        return undefined
      }))
      return
    }
    if(!card)return
    switch(action){
      case 'manage':return go({kind:'detail',id})
      case 'detail':case 'clear':case 'uninstall':return go({kind:action,id})
      case 'confirm': {
        if((page.kind!=='clear'&&page.kind!=='uninstall')||page.id!==id)return
        const clear=page.kind==='clear'
        back()
        if(clear)await workshop.clearData(id)
        else await workshop.uninstall(id)
        if(panel.open&&tab==='storage')refreshStorage()
        return
      }
      case 'suppress':workshop.suppress(id,true);return close()
      case 'restore':workshop.suppress(id,false);return render()
      case 'install':case 'download':return download(card,action==='install')
      case 'update':return download(card,card.enabled)
      case 'retry':return download(card,intents.get(id)??card.enabled)
      case 'cancel':return workshop.cancel(id)
      case 'enable':case 'disable':return workshop.enable(id,action==='enable')
      case 'reset':return workshop.reset(id)
      case 'animation':case 'effects':return workshop.configure(id,{[action]:!card.settings[action]})
    }
  }
  function failed(){
    if(panel.open)find('.ws-notice').textContent=tr('操作未完成，请重试。','Could not complete the action. Please try again.')
  }

  panel.addEventListener('click',e=>{
    e.stopPropagation()
    const el=e.target
    if(!(el instanceof Element))return
    if(el===panel)return back()
    const button=el.closest('button')
    if(!button||button.disabled)return
    const data=button.dataset
    if(data.tab){
      tab=data.tab as Tab
      search().value=''
      category().value=''
      render(true)
    }else if(data.action)void perform(data.action,data.id??'').then(sync,failed)
  })
  panel.addEventListener('input',e=>{
    const el=e.target
    if(el===search()){
      render()
      content().scrollTop=0
    }else if(el instanceof HTMLInputElement&&el.dataset.setting==='volume'){
      el.nextElementSibling!.textContent=el.value+'%'
    }
  })
  panel.addEventListener('change',e=>{
    const el=e.target
    if(el===category())return render(true)
    if(!(el instanceof HTMLInputElement||el instanceof HTMLSelectElement)||!el.dataset.setting)return
    const key=el.dataset.setting
    void workshop.configure('lingxiao',{[key]:key==='volume'?Number(el.value):el.value}).then(sync,failed)
  })
  panel.addEventListener('cancel',e=>{e.preventDefault();back()})
  // Capture before campus shortcuts. Browser defaults still handle IME,
  // Tab, Space, native selects and keyboard activation of the focus target.
  function intercept(e:KeyboardEvent){
    if(!panel.open)return
    e.stopImmediatePropagation()
    if(e.key==='Escape'&&!e.isComposing){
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
  window.addEventListener('pagehide',close)
  workshop.subscribe(sync)
  void workshop.refresh().catch(failed)
}
