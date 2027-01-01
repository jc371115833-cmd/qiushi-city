import {campusName,campusInfo,campuses} from '../gameplay/campuses'
import type {PersonalKind} from '../engine/physics/wheels'
import {preferences,updateStorageNote,type CampusSettings,type PreferenceGroup} from './preferences'
import {composingText,gameKey} from '../platform/gameKeys'
import {outfitPreview} from './portraitMenu'
import {onModulesChanged} from '../platform/workshop/access'
import {controlHelp,keyAction,keyLabel,skipShortcut,type GameAction} from '../engine/controls'
import {availableVehicles,honours,journeySummary,relay,relayProgress,vehicles,windAndLeaves,windStops} from '../gameplay/journey'
import {PROFILE_KEY,type Preferences,type Profile} from '../gameplay/profile'
import {anchorNames,depart,travelURL,type Departure,type Destination,type TravelHooks} from '../gameplay/travel'
import {openStudio} from './avatar/studio'
import type {SaveStatus} from '../platform/storage'
import {campusMark,vehicleMark} from './worldArt'
import './theme.css'
import {postcards} from './postcards'
import {windPrint} from './wind'
import {worldEnglish} from './worldEnglish'
import './world.css'
import './preferences.css'
import {workshopOpen} from './workshop/index'
import {icon} from './icons'

export type WorldTab='travel'|'character'|'journal'|'settings'|'garage'|'help'
export type WorldRoute=WorldTab|'weather'
export interface WorldHooks extends TravelHooks {
  area:string
  profile:Profile
  refreshFromStorage:()=>SaveStatus
  english?:()=>boolean
  root?:HTMLElement
  playing?:()=>boolean
  pause?:(open:boolean)=>void
  apply?:()=>void
  applyPortrait?:()=>void
  map?:()=>void
  explore?:(stop:string)=>void
  garage?:()=>void
  borrow?:(kind:PersonalKind)=>void
  tasks?:()=>void
  story?:()=>void
  spot?:(action:'pin'|'recall')=>void
  anchor?:()=>void
  settings?:()=>CampusSettings
  resize?:()=>void
  help?:()=>void
  recallKey?:(scheme:Preferences['keys'])=>string
}

export interface WorldMenu {
  readonly active:boolean
  open(tab?:WorldRoute,returnTo?:()=>void):void
  restore():void
  prompt():void
  checkpoint():SaveStatus
  destroy():void
}

const tabs:Record<WorldTab,string>={travel:'旅行',character:'角色',journal:'履历',garage:'车库',settings:'设置',help:'帮助'}
const commands:Record<WorldTab,GameAction>={
  travel:'travel',character:'character',journal:'life',garage:'garage',settings:'weather',help:'how',
}
const tabIds=Object.keys(tabs) as WorldTab[]
const notes:Record<Departure,string>={
  ok:'已保存',changed:'另一页面更新了档案。请刷新后再试。',blocked:'存档未能写入，请检查浏览器存储权限或空间后重试。',
  restricted:'暂时不能离开这里。',cancelled:'当前活动有变化，请重新确认。',unavailable:'未能打开目标校区，请重试。',
}
function menuElements(tr:(text:string)=>string){
  const element=<T extends keyof HTMLElementTagNameMap>(tag:T,className='',text='')=>{
    const node=document.createElement(tag)
    if(className)node.className=className
    node.textContent=tr(text)
    return node
  }
  const button=(label:string,run:()=>void,className='')=>{
    const node=element('button',className,label)
    node.type='button'
    node.onclick=run
    return node
  }
  const row=()=>element('div','qw-row')
  const heading=(text:string)=>element('h3','',text)
  const note=(text:string)=>element('p','qw-note',text)
  return {element,button,row,heading,note}
}
const select=(node:HTMLButtonElement,on:boolean)=>node.setAttribute('aria-pressed',String(on))
const twoDigits=(n:number)=>String(n).padStart(2,'0')

function destinations(){
  return Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-boot] a[data-destination]'),link=>({
    area:link.dataset.destination!,name:(link.textContent??'').replace(/^返回/,'').replace(/校区$/,''),href:link.href,
  }))
}

export function createWorldMenu(hooks:WorldHooks):WorldMenu{
  const {profile,area}=hooks
  const english=()=>!!hooks.english?.()
  const tr=(text:string,en?:string)=>english()?en??worldEnglish(text):text
  const {element,button,row,heading,note}=menuElements(tr)
  const areaName=(id:string)=>tr(campusName(id))
  const destinationName=(d:Destination)=>d.area==='yiwu'?tr('义乌 · 国际医学院','Yiwu · ISM'):tr(d.name)
  const root=hooks.root??document.querySelector<HTMLElement>('#viewport,#stage')??document.body
  const links=destinations()
  const home=area==='yuquan'?location.href:links.find(link=>link.area==='yuquan')?.href
  const lobby=home?{area:'yuquan',name:'校园大厅',href:home.split(/[?#]/)[0]+'#campuses'}:null
  const shared=links.length>0
  const panel=element('dialog','qs-world')
  panel.dataset.worldMenu=''
  const sheet=element('div','qw-sheet'),top=element('div','qw-top'),nav=element('nav','qw-tabs')
  const body=element('div','qw-body'),message=element('div','qw-message'),footer=element('div','qw-footer')
  message.setAttribute('role','status')
  const back=button('×',()=>backOrClose(),'qw-close')
  const brand=element('b'),locationLabel=element('span')
  const workshop=element('button','qw-workshop')
  workshop.dataset.workshop=''
  workshop.innerHTML=icon('parcel',18)+'<span></span>'
  top.append(brand,locationLabel)
  if(import.meta.env.MODE!=='portable')top.append(workshop)
  top.append(back)
  sheet.append(top,nav,body,footer)
  panel.append(sheet)
  root.append(panel)
  let tab:Exclude<WorldTab,'character'>='travel'
  let preference:PreferenceGroup='display'
  let detail:'postcards'|typeof import('./invitation/index').showInvitation|undefined
  let pending:{destination:Destination;anchor:string;abandon?:string}|undefined
  let last:HTMLElement|null=null,deferredSync=false
  let returnTo:(()=>void)|undefined
  let closeStudio:(()=>void)|undefined
  let choosing=false
  const notify=(text:string,error=false)=>{
    message.textContent=tr(text)
    message.classList.toggle('qw-warning',error)
  }
  const sync=profile.onChange(()=>hooks.apply?.())
  const stopModules=onModulesChanged(()=>hooks.applyPortrait?.())
  function changed(event:StorageEvent){
    if(panel.open&&tab==='settings')updateStorageNote(body,hooks.settings?.()?.status)
    if(album?.changed(event.key)&&event.key!==null){
      if(panel.open&&detail==='postcards'&&!pending)render()
      return
    }
    if(event.key!==null&&event.key!==PROFILE_KEY)return
    // Compare the pending edits against the snapshot the player can see.
    if(closeStudio||panel.open&&tab==='settings'){
      deferredSync=true
      return
    }
    const status=hooks.refreshFromStorage()
    if(panel.open&&!pending&&typeof detail!=='function')render()
    if(panel.open&&status!=='ok')feedback(status)
  }
  window.addEventListener('storage',changed)
  function flush(){
    if(!deferredSync)return
    deferredSync=false
    hooks.refreshFromStorage()
  }
  function release(back:boolean){
    const resume=returnTo
    returnTo=undefined
    const opener=last
    last=null
    flush()
    // The caller owns its own pause state. Always release the handbook's
    // audio and input hold, even when returning to a paused campus panel.
    hooks.pause?.(false)
    if(back&&resume)resume()
    else if(opener?.isConnected)opener.focus({preventScroll:true})
  }
  // Open exactly one live editor. A shortcut goes straight there, while
  // a handbook link leaves the invoking page and its scroll position intact.
  function edit(preview?:ReturnType<typeof outfitPreview>,resume?:()=>void){
    if(closeStudio)return
    const overlay=panel.open
    if(!overlay){
      last=document.activeElement instanceof HTMLElement?document.activeElement:null
      hooks.pause?.(true)
    }
    const opened=profile.state
    closeStudio=openStudio(root,profile,opened,profile.look,profile.face,status=>{
      if(!closeStudio)return // Closing for a history restore or teardown.
      closeStudio=undefined
      if(choosing&&!status&&profile.needsChoice)profile.skip()
      choosing=false
      if(status)hooks.apply?.()
      if(!overlay)release(true)
      else if(status)feedback(status,tr('已保存角色形象','Character saved.'))
      if(!status)resume?.()
    },english(),preview,{allowLegacy:true,prompt:choosing})
  }
  function tryOn(event:WindowEventMap['qiushi-try-outfit']){
    if(closeStudio)return
    const preview=outfitPreview(event.detail.id)
    if(!preview)return
    if(!panel.open)profile.refresh()
    edit(preview,event.detail.resume)
  }
  window.addEventListener('qiushi-try-outfit',tryOn)
  function dismiss(){
    const stop=closeStudio
    closeStudio=undefined
    choosing=false
    returnTo=undefined
    if(stop){
      stop()
      if(!panel.open)release(false)
    }
    close(false)
  }
  function restore(){
    const retry=choosing&&profile.needsChoice
    dismiss()
    hooks.applyPortrait?.()
    if(retry)promptChoice()
  }
  function promptChoice(){
    if(profile.needsChoice&&!panel.open&&!closeStudio){
      choosing=true
      edit()
    }
  }
  function close(back=true){
    if(!panel.open)return
    if(typeof detail==='function')body.replaceChildren()
    detail=undefined
    pending=undefined
    const active=document.activeElement
    if(active instanceof HTMLElement&&panel.contains(active))active.blur()
    panel.close()
    release(back)
  }
  function backOrClose(){
    if(pending){pending=undefined;render();return}
    if(detail){
      const opener=detail==='postcards'?'[data-post-open]':'[data-invite-open]'
      detail=undefined;render()
      body.querySelector<HTMLButtonElement>(opener)?.focus({preventScroll:true})
      return
    }
    close()
  }
  const playing=()=>hooks.playing?.()??true
  const album=postcards({
    area,links,english,playing,name:areaName,journey:()=>profile.state.journey,
    play:hooks.tasks?()=>{close(false);hooks.tasks?.()}:undefined,
    open:()=>{detail='postcards';render()},back:backOrClose,go:plan,notify,
  })
  // Title links and in-game journeys must protect the same puzzle progress.
  function checkpoint():SaveStatus{
    return album?.checkpoint()??'ok'
  }
  function local(label:string,run:()=>void){
    return button(label,()=>{close(false);run()},'qw-link')
  }
  function feedback(status:SaveStatus,success='已保存'){
    notify(status==='ok'?success:notes[status],status!=='ok')
  }
  function show(tabName:WorldTab,group:PreferenceGroup='display'){
    if(tabName==='character')return edit()
    if(tab==='settings'&&tabName!=='settings')flush()
    if(tabName==='settings')preference=group
    tab=tabName;detail=undefined
    pending=undefined
    render()
  }
  function open(tabName:WorldRoute='travel',back?:()=>void){
    if(closeStudio)return
    const status=profile.refresh()
    if(!panel.open){
      returnTo=back
      if(tabName==='character')return edit()
      last=document.activeElement instanceof HTMLElement?document.activeElement:null
      hooks.pause?.(true)
      panel.showModal()
    }
    if(tabName==='weather')show('settings','weather')
    else show(tabName)
    if(status!=='ok')feedback(status)
  }
  function plan(destination:Destination,anchor:string){
    const reason=hooks.blocked?.()
    if(reason)return notify(reason,true)
    pending={destination,anchor,abandon:hooks.abandon?.()??undefined}
    render()
  }
  function confirmTravel(){
    if(!pending)return
    const {destination,anchor,abandon}=pending
    const stops=anchorNames(destination.area)
    const entrance=destination===lobby
    const ticket=element('div','qw-ticket')
    ticket.append(element('small','',entrance?'返回校园大厅':'跨校区旅行'),
      element('h2','',areaName(area)+'  →  '+destinationName(destination)),
      heading(entrance?tr('返回大厅选择校区','Choose a campus in the lobby'):tr('到达 · ','Arrive at ')+tr(stops[anchor])),
      note(entrance?'返回前会保存进度。借用的载具留在原校区。':'出发前会保存进度。你将步行到站，借用的载具留在原校区。'))
    if(abandon)ticket.append(element('p','qw-warning',abandon))
    const actions=row()
    const cancel=button('取消',backOrClose)
    const go=button(abandon?'放弃并出发':'保存并出发',()=>{
      let href:string
      try{
        href=entrance?destination.href:travelURL(destination,anchor,location.href)
        const target=new URL(href)
        if(target.origin!==location.origin||target.protocol!==location.protocol)return notify(notes.unavailable,true)
      }catch{return notify(notes.unavailable,true)}
      go.disabled=true
      const outcome=depart(hooks,()=>{
        const saved=checkpoint()
        return saved==='ok'?profile.save():saved
      },abandon,()=>location.assign(href))
      if(outcome==='ok')return
      go.disabled=false
      if(outcome==='cancelled')backOrClose()
      notify(outcome==='restricted'?hooks.blocked?.()||notes.restricted:notes[outcome],true)
    },'qw-primary')
    go.dataset.worldDepart=''
    actions.append(cancel,go)
    ticket.append(actions)
    body.append(ticket)
    cancel.focus({preventScroll:true})
  }
  function travel(){
    const intro=row()
    intro.append(heading(links.length?'选择到达地点':'本校地图'))
    if(playing()&&hooks.map)intro.append(local('查看本校地图',hooks.map))
    if(hooks.anchor)intro.append(local('本校起点',hooks.anchor))
    if(lobby){
      const home=button(tr('返回校园大厅','Campus lobby'),()=>plan(lobby,'gate'),'qw-link')
      home.dataset.worldLobby=''
      intro.append(home)
    }
    if(shared&&import.meta.env.MODE!=='portable'){
      const invite=button(tr('邀请同学','Invite'),async()=>{
        invite.disabled=true
        const page=await import('./invitation/index').catch(()=>null)
        if(!invite.isConnected||!panel.open)return
        if(!page){
          invite.disabled=false
          return notify(tr('无法加载邀请卡，请重试。','Could not load invitations. Try again.'),true)
        }
        detail=page.showInvitation
        render()
      },'qw-link')
      invite.dataset.inviteOpen=''
      intro.append(invite)
    }
    body.append(intro)
    if(!links.length){
      body.append(note('本版本仅开放当前校区，可以在本校地图中选择目的地。'))
      return
    }
    const list=element('div','qw-trips')
    for(const target of links){
      const entry=element('div','qw-campus')
      entry.dataset.worldArea=target.area
      const title=element('div','qw-campus-name')
      title.append(element('strong','',destinationName(target)),element('small','',profile.state.journey.visited.includes(target.area)?'已到访':'初次到访'))
      const anchors=row()
      for(const [key,title] of Object.entries(anchorNames(target.area))){
        const b=button(title,()=>plan(target,key))
        b.dataset.worldAnchor=key
        anchors.append(b)
      }
      entry.append(title,campusMark(target.area),anchors)
      list.append(entry)
    }
    body.append(list)
    const reason=hooks.blocked?.()
    if(reason)notify(reason,true)
    else body.append(note('旅行前会保存进度。借用的车船留在原校区，到站后可在当地找车。'))
  }

  function windCard(){
    if((area!=='zhijiang'&&area!=='yiwu')||!hooks.explore)return
    const hill=area==='zhijiang',other=links.find(d=>d.area===(hill?'yiwu':'zhijiang'))
    if(!other)return
    const {leaves,kites,complete}=windAndLeaves(profile.state.journey)
    const next=(hill?leaves:kites).indexOf(false)
    const card=element('section','qw-relay qw-wind'),bar=row()
    const tick=(marks:boolean[],labels:string[])=>marks.map((done,i)=>(done?'✓ ':'○ ')+labels[i]).join('　')
    const trees=tick(leaves,[tr('枫香','Sweetgum'),tr('香樟','Camphor')])
    const piers=tick(kites,[tr('朝阳','First Light'),tr('星窗','Star Window'),tr('雨鳍','Rainfin')])
    bar.append(heading(tr('风与叶')+'　'+[...leaves,...kites].filter(Boolean).length+' / 5'))
    if(complete){
      const save=button(tr('保存双校纪念画','Save art print'),()=>{
        try{
          const link=document.createElement('a')
          link.href=windPrint().toDataURL('image/png')
          if(link.href==='data:,')throw Error('Canvas unavailable')
          link.download=tr('风与叶','Wind and Leaves')+'.png'
          link.click()
        }catch{notify(tr('无法生成纪念画，请关闭其他页面后重试。','Close other tabs and try saving the print again.'),true)}
      },'qw-primary')
      save.dataset.windSave=''
      bar.append(save)
    }else if(next>=0&&playing()){
      const stop=windStops[area][next]
      const find=local(tr('地图看下一站','Show next stop'),()=>hooks.explore?.(stop))
      find.dataset.windStop=stop
      bar.append(find)
    }else if(next===-1){
      const anchor=hill?'tower':leaves[0]?'library':'gate'
      bar.append(button(tr('前往','Go to ')+areaName(other.area)+' · '+tr(anchorNames(other.area)[anchor]),()=>plan(other,anchor),'qw-link'))
    }
    card.append(bar,note(areaName('zhijiang')+'　'+trees),note(areaName('yiwu')+'　'+piers))
    if(!complete)card.append(note(tr('在之江收两张叶拓，在义乌各穿过三环点亮三座展台。集齐后可保存纪念画。',
      'Collect both leaf prints at Zhijiang and fly through three rings at each Yiwu pier to earn an art print.')))
    body.append(card)
  }
  function journal(){
    const j=profile.state.journey
    if(playing()){
      const tools=row()
      tools.dataset.campusLife=''
      tools.append(heading(tr('校园生活','Campus life')))
      if(hooks.story){
        const story=local('故事与日记',hooks.story)
        story.dataset.campusStory=''
        tools.append(story)
      }
      if(hooks.tasks)tools.append(local('本校任务',hooks.tasks))
      if(hooks.map)tools.append(local(tr('逛校园','Explore'),hooks.map))
      if(hooks.spot){
        for(const action of ['pin','recall'] as const){
          const pick=local(action==='pin'?tr('保存位置','Save spot'):tr('回存点','Return to spot'),()=>hooks.spot?.(action))
          pick.dataset.spot=action
          tools.append(pick)
        }
      }
      body.append(tools)
    }
    body.append(heading('校园履历'))
    if(album)body.append(album.card())
    windCard()
    if(links.length){
      const n=relayProgress(j),next=relay[n]
      const ticket=element('div','qw-relay')
      ticket.append(heading(tr('四校接力　','Four-campus relay ')+n+' / '+relay.length))
      const steps=element('div','qw-steps')
      relay.forEach((stage,i)=>{
        const label=element('span',i<n?'qw-done':i===n?'qw-now':'',(i<n?'✓ ':twoDigits(i+1)+' ')+areaName(stage.area))
        steps.append(label)
      })
      ticket.append(steps)
      if(next){
        const target=links.find(l=>l.area===next.area)
        const actions=row()
        actions.append(note(tr(next.title)+' · '+tr(next.goal)))
        if(next.area===area&&next.earned(j))actions.append(button('盖章',()=>{
          const status=profile.checkIn()
          render()
          feedback(status,tr('盖章成功 · ','Stamped · ')+tr(next.title))
        },'qw-primary'))
        else if(target)actions.append(button(tr('前往','Go to ')+destinationName(target),()=>plan(target,next.anchor),'qw-primary'))
        else if(playing()&&hooks.tasks)actions.append(local('查看任务',hooks.tasks))
        ticket.append(actions,note('每站完成后，在当地打开履历盖章。已有成绩也有效，集齐四章获得「四校信使」。'))
      }else ticket.append(note('四站集齐！你的明信片已经送达。'))
      body.append(ticket)
    }
    const list=element('div','qw-book')
    const display=(id:string,detail:string)=>{
      if(id!==area&&!links.some(l=>l.area===id))return
      const card=element('div','qw-entry')
      card.append(heading(areaName(id)),note(detail))
      list.append(card)
    }
    for(const campus of campuses)display(campus.id,journeySummary(campus.id,j,tr))
    const awards=honours(j)
    body.append(list,heading('旅途成就'),note(awards.map(id=>tr(id)).join(' · ')||'继续漫游，收集你的第一枚成就。'))
  }
  function garage(){
    const bar=row()
    bar.append(heading('我的车库'))
    if(playing()&&hooks.garage){
      const more=local('本校用车',hooks.garage)
      more.dataset.localGarage=''
      bar.append(more)
    }
    body.append(bar,note('车辆在本地借还，试驾记录随你旅行。'))
    const j=profile.state.journey
    const accessible=availableVehicles(area,j)
    const vehicleName=(id:string)=>area==='zhijiang'&&id==='bus'?'山路观光车':
      area==='yiwu'&&id==='m4'?tr('迎新蓝 · M4','Blue · M4'):tr(vehicles[id])
    const personal:PersonalKind[]=['bike','scooter','board']
    if(playing()&&hooks.borrow){
      const quick=element('div','qw-fleet qw-borrow')
      body.append(note(tr('步行时点选，下方三种载具可就地取用。','On foot, choose a ride to use here.')),quick)
      for(const kind of personal){
        if(!accessible.includes(kind))continue
        const pick=local(vehicleName(kind),()=>hooks.borrow?.(kind))
        pick.dataset.borrow=kind
        pick.prepend(vehicleMark(kind))
        quick.append(pick)
      }
    }
    const other=accessible.filter(id=>!playing()||!hooks.borrow||!personal.some(kind=>kind===id))
    if(other.length){
      const fleet=element('div','qw-fleet')
      for(const id of other){
        const entry=element('div','qw-vehicle')
        const seen=j.rides.includes(id)
        const detail=element('div')
        const where=id==='kayak'?'码头上艇':campusInfo(area).dispatch?'可叫车':'可借用'
        detail.append(element('strong','',vehicleName(id)),element('small','',seen?'✓ 已试驾':where))
        entry.append(vehicleMark(id),detail)
        fleet.append(entry)
      }
      body.append(heading(areaName(area)+tr(' · 可用载具',' · Available vehicles')),fleet)
    }
    body.append(heading(tr('试驾记录 · ','Tried · ')+j.rides.length),note(j.rides.map(vehicleName).join(' · ')||'骑上单车，开始你的第一次试驾。'))
  }
  function settings(){
    const snapshot=profile.state
    function pick(group:PreferenceGroup){
      preference=group
      render()
      body.querySelector<HTMLElement>('[data-preference="'+group+'"]')?.focus({preventScroll:true})
    }
    preferences(body,{
      group:preference,state:snapshot,campus:hooks.settings?.(),english:english(),select:pick,
      resize:hooks.resize,
      update(patch){
        const status=profile.update(patch,snapshot)
        if(status!=='changed')hooks.apply?.()
        return status
      },
      changed(status){
        const refreshed=status==='changed'&&hooks.refreshFromStorage()==='ok'
        const index=Array.from(body.querySelectorAll('button,input')).findIndex(n=>n===document.activeElement)
        const scroll=body.querySelector('.pref-content')?.scrollTop??0
        render()
        body.querySelector('.pref-content')!.scrollTop=scroll
        body.querySelectorAll<HTMLElement>('button,input')[index]?.focus({preventScroll:true})
        if(refreshed)notify(tr('另一页面更新了设置。已显示最新值，请重新选择。','Settings changed in another tab. Review the updated values and try again.'),true)
        else feedback(status)
      },
    })
  }
  function help(){
    const bar=row()
    bar.append(heading(profile.state.keys==='unified'?'统一键位':'原分校键位'),button('更换键位',()=>show('settings','controls')))
    if(hooks.help)bar.append(local('本校操作',hooks.help))
    const table=element('div','qw-help')
    const scheme=profile.state.keys
    const recall=hooks.recallKey?.(scheme)
    const actions=controlHelp(scheme).filter(row=>(row.action!=='travel'||shared)&&row.key!==recall)
    const rows=[{label:'移动',key:'WASD'},...actions]
    if(recall)rows.push({label:'保存个人存点',key:keyLabel('pin',scheme)},{label:'返回个人存点',key:recall})
    for(const {label,key} of rows){
      const item=element('div','',label)
      item.append(element('kbd','',key))
      table.append(item)
    }
    body.append(bar,table,note('电脑默认锁定鼠标环视，按住 Alt 点按钮，反引号键切换锁定。触屏用摇杆移动，拖动画面环视。'))
  }
  const renderers={travel,journal,garage,settings,help}
  // Character opens a separate modal. Arrow navigation must stay on pages
  // so both Travel and Journal remain reachable from either direction.
  const pages=tabIds.filter(id=>id!=='character')
  const navButtons=tabIds.map(id=>{
    const b=button(id==='travel'&&!shared?'地图':tabs[id],()=>show(id))
    if(id==='character')b.setAttribute('aria-haspopup','dialog')
    const hotkey=element('kbd')
    hotkey.setAttribute('aria-hidden','true')
    b.append(hotkey)
    b.dataset.worldTab=id
    nav.append(b)
    return b
  })
  function render(){
    // A language switch at the title applies to the next opening, including
    // the persistent tab buttons and the text read by screen readers.
    panel.lang=english()?'en':'zh-CN'
    panel.setAttribute('aria-label',tr('求是之城 · 校园手册'))
    nav.setAttribute('aria-label',tr('手册栏目'))
    const parent=!!(pending||detail||returnTo)
    back.setAttribute('aria-label',parent?tr('返回','Back'):tr('关闭手册'))
    back.textContent=parent?'‹':'×'
    brand.textContent=tr('求是之城')
    workshop.title=tr('求是创意工坊','Qiushi Workshop')
    workshop.setAttribute('aria-label',workshop.title)
    workshop.querySelector('span')!.textContent=tr('创意工坊','Workshop')
    locationLabel.textContent=typeof detail==='function'?tr('邀请同学','Invite friends'):areaName(area)+tr('校区',' campus')
    body.replaceChildren()
    body.scrollTop=0
    footer.replaceChildren(message)
    notify('')
    for(const [i,b] of navButtons.entries()){
      const id=tabIds[i]
      if(id!=='character')select(b,id===tab)
      const key=keyLabel(commands[id],profile.state.keys)
      b.querySelector('kbd')!.textContent=key
      const caption=tr(id==='travel'&&!shared?'地图':tabs[id])
      b.firstChild!.textContent=caption
      b.title=caption+' ('+key+')'
    }
    nav.hidden=!!pending||!!detail
    if(pending)confirmTravel()
    else if(typeof detail==='function')detail(body,area,links,english(),notify)
    else if(detail==='postcards'&&album)album.show(body)
    else renderers[tab]()
    if(panel.open&&!panel.contains(document.activeElement))back.focus({preventScroll:true})
  }
  panel.addEventListener('cancel',e=>{e.preventDefault();backOrClose()})
  panel.addEventListener('keydown',e=>{
    e.stopPropagation()
    if(composingText(e))return
    if(e.key==='Escape'){e.preventDefault();if(!e.repeat)backOrClose();return}
    if(pending||detail||skipShortcut(e)||e.repeat)return
    const command=keyAction(gameKey(e),false,profile.state.keys)
    let id:WorldTab|undefined=tabIds.find(name=>commands[name]===command)
    const index=pages.indexOf(tab)
    if(e.key==='ArrowLeft')id=pages[(index+pages.length-1)%pages.length]
    if(e.key==='ArrowRight')id=pages[(index+1)%pages.length]
    if(id){
      e.preventDefault()
      if(tab===id&&!(command==='weather'&&preference!=='weather'))return close()
      show(id,command==='weather'?'weather':'display')
      if(id!=='character')navButtons[tabIds.indexOf(id)].focus({preventScroll:true})
    }
  })
  panel.addEventListener('keyup',e=>e.stopPropagation())
  panel.addEventListener('click',e=>{if(e.target===panel)backOrClose()})
  return {
    open,restore,checkpoint,prompt:promptChoice,
    get active(){return panel.open||!!closeStudio||workshopOpen()},
    destroy(){
      dismiss()
      sync()
      stopModules()
      window.removeEventListener('storage',changed)
      window.removeEventListener('qiushi-try-outfit',tryOn)
      panel.remove()
    },
  }
}
