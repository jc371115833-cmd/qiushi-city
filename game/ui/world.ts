import {campusName,campusInfo,campuses} from '../gameplay/campuses'
import type {PersonalKind} from '../engine/physics/wheels'
import {preferredView} from '../engine/camera/views'
import {gameKey} from '../platform/gameKeys'
import {guestStudents,portraitOptions,requestCharacter,selectedPortrait} from './portraitMenu'
import {isModuleEnabled,onModulesChanged} from '../platform/workshop/access'
import {faces,looks} from '../engine/avatar/wardrobe.js'
import {controlHelp,keyAction,keyLabel,skipShortcut,type GameAction} from '../engine/controls'
import {availableVehicles,honours,journeySummary,relay,relayProgress,vehicles,windAndLeaves,windStops} from '../gameplay/journey'
import {PROFILE_KEY,usesDuo,type Preferences,type Profile} from '../gameplay/profile'
import {anchorNames,depart,travelURL,type Departure,type Destination,type TravelHooks} from '../gameplay/travel'
import {openStudio} from './avatar/studio'
import type {SaveStatus} from '../platform/storage'
import {campusMark,vehicleMark} from './worldArt'
import './theme.css'
import {postcards} from './postcards'
import {windPrint} from './wind'
import {worldEnglish} from './worldEnglish'
import './world.css'
import {workshopOpen} from './workshop/index'
import {icon} from './icons'

export type WorldTab='travel'|'character'|'journal'|'settings'|'garage'|'help'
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
  settings?:()=>void
  help?:()=>void
  recallKey?:(scheme:Preferences['keys'])=>string
  actions?:{label:string;run:()=>void}[]
}

export interface WorldMenu {
  readonly active:boolean
  open(tab?:WorldTab):void
  restore():void
  prompt():void
  checkpoint():SaveStatus
  destroy():void
}

const tabs:Record<WorldTab,string>={travel:'旅行',character:'角色',journal:'履历',garage:'车库',settings:'设置',help:'帮助'}
const commands:Record<WorldTab,GameAction>={
  travel:'travel',character:'character',journal:'missions',garage:'garage',settings:'weather',help:'how',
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
  const studio=lobby?{...lobby,name:'角色工坊',href:lobby.href.replace('#campuses','#studio')}:null
  const shared=links.length>0
  const panel=element('dialog','qs-world')
  panel.dataset.worldMenu=''
  const sheet=element('div','qw-sheet'),top=element('div','qw-top'),nav=element('nav','qw-tabs')
  const body=element('div','qw-body'),message=element('div','qw-message')
  message.setAttribute('role','status')
  const back=button('×',()=>backOrClose(),'qw-close')
  const brand=element('b'),locationLabel=element('span')
  const workshop=element('button','qw-workshop')
  workshop.dataset.workshop=''
  workshop.innerHTML=icon('parcel',18)+'<span></span>'
  top.append(brand,locationLabel)
  if(import.meta.env.MODE!=='portable')top.append(workshop)
  top.append(back)
  sheet.append(top,nav,body,message)
  panel.append(sheet)
  root.append(panel)
  let tab:WorldTab='travel',look=profile.look,face=profile.face
  // A background checkpoint can merge another tab's avatar even while the
  // wardrobe stays open. Keep the snapshot that produced the visible draft.
  let outfitAtOpen=profile.state
  let detail:'postcards'|typeof import('./invitation/index').showInvitation|undefined
  let prompt=false,pending:{destination:Destination;anchor:string;abandon?:string}|undefined
  let last:HTMLElement|null=null,deferredSync=false
  let closeStudio:(()=>void)|undefined
  const notify=(text:string,error=false)=>{
    message.textContent=tr(text)
    message.classList.toggle('qw-warning',error)
  }
  const sync=profile.onChange(()=>hooks.apply?.())
  let refreshCharacter:(()=>void)|undefined
  const stopModules=onModulesChanged(()=>{
    hooks.applyPortrait?.()
    if(panel.open&&tab==='character'&&!closeStudio&&!pending)refreshCharacter?.()
  })
  function changed(event:StorageEvent){
    if(album?.changed(event.key)&&event.key!==null){
      if(panel.open&&detail==='postcards'&&!pending)render()
      return
    }
    if(event.key!==null&&event.key!==PROFILE_KEY)return
    // Keep the version which the user is editing. A simultaneous outfit
    // change must be compared with that version, not silently overwritten.
    if(panel.open&&(tab==='character'||tab==='settings')){
      deferredSync=true
      return
    }
    const status=hooks.refreshFromStorage()
    if(panel.open&&!pending&&typeof detail!=='function')render()
    if(panel.open&&status!=='ok')feedback(status)
  }
  window.addEventListener('storage',changed)
  // After refreshing storage, abandon a stale travel confirmation without
  // treating a pending choice of legacy outfit as a deliberate skip.
  function restore(){
    closeStudio?.()
    // Also restore a cached model whose outfit did not change.
    hooks.applyPortrait?.()
    if(prompt&&profile.needsChoice){
      show('character')
      return
    }
    prompt=false
    close()
  }
  function close(){
    closeStudio?.()
    if(!panel.open)return
    if(prompt&&profile.needsChoice)profile.skip()
    if(typeof detail==='function')body.replaceChildren()
    prompt=false;detail=undefined
    pending=undefined
    // If the opener was in a pause panel that is now hidden, Chrome can
    // leave focus on a closed dialog until the next paint. Release it now
    // so the very next shortcut reaches the game, even at a low frame rate.
    const active=document.activeElement
    if(active instanceof HTMLElement&&panel.contains(active))active.blur()
    panel.close()
    if(deferredSync){
      deferredSync=false
      hooks.refreshFromStorage()
    }
    hooks.pause?.(false)
    last?.focus({preventScroll:true})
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
    play:hooks.tasks?()=>{close();hooks.tasks?.()}:undefined,
    open:()=>{detail='postcards';render()},back:backOrClose,go:plan,notify,
  })
  // Title links and in-game journeys must protect the same puzzle progress.
  function checkpoint():SaveStatus{
    return album?.checkpoint()??'ok'
  }
  function local(label:string,run:()=>void){
    return button(label,()=>{close();run()},'qw-link')
  }
  function feedback(status:SaveStatus,success='已保存'){
    notify(status==='ok'?success:notes[status],status!=='ok')
  }
  function show(tabName:WorldTab){
    tab=tabName;detail=undefined
    pending=undefined
    outfitAtOpen=profile.state
    look=profile.look
    face=profile.face
    render()
  }
  function open(tabName:WorldTab='travel'){
    const status=profile.refresh()
    if(!panel.open){
      last=document.activeElement instanceof HTMLElement?document.activeElement:null
      hooks.pause?.(true)
      panel.showModal()
    }
    show(tabName)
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
    const entrance=destination===lobby||destination===studio
    const ticket=element('div','qw-ticket')
    ticket.append(element('small','',entrance?'返回校园大厅':'跨校区旅行'),
      element('h2','',areaName(area)+'  →  '+destinationName(destination)),
      heading(destination===studio?'重新捏脸后选择校区':entrance?'编辑角色或选择校区':tr('到达 · ','Arrive at ')+tr(stops[anchor])),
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
      const edit=button('返回大厅 · 编辑角色',()=>plan(lobby,'gate'),'qw-link')
      edit.dataset.worldLobby=''
      intro.append(edit)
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
  function character(){
    const portable=import.meta.env.MODE==='portable'
    let guest=portable?undefined:profile.portrait?.guest
    const draft=()=>selectedPortrait(outfitAtOpen.portrait,face,guest)
    const guestName=(id:number)=>english()?guestStudents[id].en:guestStudents[id].name
    const bar=row()
    bar.append(heading(prompt?'选一个主形象':'我的形象'))
    const wear=button(shared?'应用到所有校区':'应用形象',()=>{
      if(!requestCharacter(selectedModule()))return
      const portrait=draft()
      const status=portrait?profile.sculpt(portrait,look,outfitAtOpen):profile.choose(look,face,outfitAtOpen)
      if(status!=='changed'){
        outfitAtOpen=profile.state
        hooks.apply?.()
      }
      if(status==='ok'&&prompt){prompt=false;close();return}
      const name=guest===undefined?tr(looks[profile.look].name):guestName(guest)
      feedback(status,tr('已换上「'+name+'」'+(shared?'，各校通用':''),
        'Wearing '+name+(shared?' on all campuses.':'.')))
    },'qw-primary')
    wear.dataset.worldWear=''
    const edit=button('精细捏脸',()=>{
      // A touch activation does not always focus the button automatically.
      edit.focus({preventScroll:true})
      closeStudio=openStudio(root,profile,outfitAtOpen,look,face,status=>{
        closeStudio=undefined
        if(!status)return
        hooks.apply?.()
        if(status==='ok'&&prompt){prompt=false;close();return}
        prompt=false
        show('character')
        feedback(status,'已保存角色形象。换装会保留捏脸，换脸可切回其他预设。')
        body.querySelector<HTMLElement>('[data-world-studio]')?.focus({preventScroll:true})
      },english(),draft())
    },'qw-link')
    edit.dataset.worldStudio=''
    bar.append(wear,edit)
    if(studio&&!prompt){
      const workshop=button('前往大厅工坊',()=>plan(studio,'gate'),'qw-link')
      workshop.dataset.worldStudioTravel=''
      bar.append(workshop)
    }
    if(prompt)bar.append(button('暂时跳过',close))
    else if(hooks.anchor)bar.append(local('出生点',hooks.anchor))
    body.append(bar)
    const presets=new Map<string,{areas:string[];look:number;face:number}>()
    for(const [id,preset] of Object.entries(profile.state.presets)){
      const key=preset.look+'/'+preset.face
      const item=presets.get(key)??{areas:[],look:looks.findIndex(l=>l.id===preset.look),face:faces.findIndex(f=>f.id===preset.face)}
      item.areas.push(areaName(id))
      presets.set(key,item)
    }
    const old=row(),portraits=element('div','qw-faces'),wardrobe=element('div','qw-looks')
    const guests=element('div','qw-faces qw-guests')
    const locked=note('在玉泉完成毕业巡游，可解锁毕业纪念外套。')
    const courier=!!profile.state.portrait?.hazumi
    const selectedModule=()=>guest!==undefined?guestStudents[guest].module:courier&&face===2?'hazumi':undefined
    const options=portraitOptions(false)
    // Keep all four stable base IDs addressable, even when a new template
    // supplies the thumbnails and names for the two corresponding bases.
    if(usesDuo(profile.state)){
      for(const item of portraitOptions(true,courier,profile.state.portrait?.natural))options[item.base]=item
    }
    const faceName=(id:number)=>options.find(item=>item.base===id)?.name??faces[id].name
    let ticket=0
    function preview(){
      const request=++ticket
      for(const [i,node] of Array.from(guests.children).entries())select(node as HTMLButtonElement,guest===i)
      for(const [i,node] of Array.from(portraits.children).entries()){
        select(node as HTMLButtonElement,guest===undefined&&options[i].base===face)
        const image=node.firstElementChild as HTMLImageElement
        const url=options[i].image(look)
        if(image.getAttribute('src')!==url)image.src=url
      }
      for(const [i,node] of Array.from(wardrobe.children).entries())select(node as HTMLButtonElement,i===look)
      for(const [i,node] of Array.from(old.children).entries()){
        const preset=[...presets.values()][i]
        select(node as HTMLButtonElement,guest===undefined&&preset.face===face&&preset.look===look)
      }
      wardrobe.hidden=guest!==undefined||courier&&face===2
      locked.hidden=wardrobe.hidden||profile.unlocked(10)
      wear.disabled=guest!==undefined
      const module=selectedModule()
      if(module&&!isModuleEnabled(module)){
        wear.disabled=true
        notify(tr('已保留原形象，当前使用基础造型。点击角色卡可前往创意工坊启用。',
          'Your saved look is preserved. Select its card to enable it in the Workshop.'))
        return
      }
      if(guest!==undefined){
        const id=guest
        notify(tr('正在载入整套角色…','Loading outfit…'))
        // The renderer reads shared profile constants at startup. Load it
        // only when the player picks a full outfit, after this menu is ready.
        void import('../engine/avatar/guests').then(m=>m.prepareGuest(id)).catch(()=>false).then(ok=>{
          if(ticket!==request||!wear.isConnected)return
          wear.disabled=!ok
          notify(ok?guestName(id)+tr(' · 确认后应用整套造型',' · Confirm to wear this outfit.'):
            tr('模型载入失败，点选角色重试','Could not load this model. Select the card to retry.'),!ok)
        })
        return
      }
      notify(tr(faceName(face))+' · '+tr(wardrobe.hidden?'纸鹤邮差':looks[look].name)+tr('　选好后点「'+wear.textContent+'」',' · Select “'+wear.textContent+'” to confirm.'))
    }
    if(presets.size){
      for(const preset of presets.values()){
        old.append(button(preset.areas.join(tr('、',', '))+' · '+tr(faceName(preset.face))+' / '+tr(looks[preset.look].name),()=>{
          guest=undefined;look=preset.look;face=preset.face;preview()
        }))
      }
      const keep=profile.portrait?'保留自定义脸型和各校原来的衣服':'沿用各校原来的形象'
      body.append(note(prompt?'找到了多套旧穿搭。跳过会'+keep+'，之后仍可在角色页选择。':'旧穿搭 · 可随时选回'),old)
    }
    const custom=outfitAtOpen.portrait
    options.forEach(({name,base})=>{
      const label=tr(name)+(custom?.base===base&&!custom.original&&custom.guest===undefined?' · '+tr('自定'):'')
      const b=button(label,()=>{
        guest=undefined;face=base;preview()
        requestCharacter(selectedModule())
      })
      const img=element('img')
      img.alt=''
      img.draggable=false
      b.dataset.worldFace=String(base)
      b.prepend(img)
      portraits.append(b)
    })
    looks.forEach((l,i)=>{
      const b=button(l.name,()=>{look=i;preview()})
      const swatch=element('span','qw-swatch')
      swatch.style.background=l.color
      b.dataset.worldLook=String(i)
      b.disabled=!profile.unlocked(i)
      b.prepend(swatch)
      wardrobe.append(b)
    })
    body.append(portraits,wardrobe,locked)
    if(!portable){
      for(const item of guestStudents){
        const b=button(guestName(item.guest),()=>{
          guest=item.guest;face=item.base;preview()
          requestCharacter(item.module)
        })
        b.dataset.guest=String(item.guest)
        const img=element('img')
        img.alt='';img.draggable=false;img.src=item.image
        b.prepend(img)
        guests.append(b)
      }
      body.append(heading(tr('整套角色','Full outfits')),guests)
    }
    refreshCharacter=preview
    preview()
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
    const p=profile.state
    function update(patch:Partial<Preferences>){
      const index=Array.from(body.querySelectorAll('button,input')).findIndex(n=>n===document.activeElement)
      const status=profile.update(patch,p)
      const refreshed=status==='changed'&&hooks.refreshFromStorage()==='ok'
      if(status!=='changed')hooks.apply?.()
      const scroll=body.scrollTop
      render()
      body.scrollTop=scroll
      body.querySelectorAll<HTMLElement>('button,input')[index]?.focus({preventScroll:true})
      if(refreshed)notify(tr('另一页面更新了设置。已显示最新值，请重新选择。','Settings changed in another tab. Review the updated values and try again.'),true)
      else feedback(status)
    }
    function slider(label:string,value:number,min:number,max:number,step:number,format:(n:number)=>string,patch:(n:number)=>Partial<Preferences>){
      const block=element('label','qw-slider')
      const input=element('input'),output=element('span','',format(value))
      input.type='range'
      input.min=String(min)
      input.max=String(max)
      input.step=String(step)
      input.value=String(value)
      input.setAttribute('aria-label',tr(label))
      input.oninput=()=>{
        output.textContent=tr(format(input.valueAsNumber))
        input.setAttribute('aria-valuetext',output.textContent)
      }
      input.setAttribute('aria-valuetext',tr(format(value)))
      input.onchange=()=>update(patch(input.valueAsNumber))
      block.append(element('b','',label),input,output)
      return block
    }
    const option=(label:string,chosen:boolean,patch:Partial<Preferences>)=>{
      const b=button(label,()=>update(patch))
      select(b,chosen)
      return b
    }
    const scheme=row()
    scheme.append(heading('按键方案'),option('统一键位',p.keys==='unified',{keys:'unified'}),option('原分校键位',p.keys==='legacy',{keys:'legacy'}))
    body.append(scheme,note(tr('上下车 ','Ride ')+keyLabel('mount',p.keys)+tr('　任务 ','　Tasks ')+keyLabel('missions',p.keys)+
      tr('　镜头 ','　View ')+keyLabel('perspective',p.keys)+tr('　角色 ','　Avatar ')+keyLabel('character',p.keys)))
    const time=row()
    time.append(heading('校园时钟'),option('自动流逝',p.autoTime,{autoTime:!p.autoTime}))
    for(const [label,clock] of [['晴昼',10],['黄昏',18],['夜晚',21]] as const)
      time.append(option(label,!p.autoTime&&clock===p.clock,{clock,autoTime:false}))
    const weather=row()
    weather.append(heading('天气和季节'))
    for(const [label,value] of [['晴空','sun'],['阵雨','rain'],['山雾','mist'],['春樱','spring'],['金秋','fall']] as const)
      weather.append(option(label,p.weather===value,{weather:value}))
    const camera=row()
    camera.append(heading('默认镜头'))
    ;['跟随','第一人称'].forEach((label,i)=>camera.append(option(label,preferredView(p.camera)===i,{camera:i})))
    const audio=row()
    audio.append(heading('声音'),option('背景音乐',p.music,{music:!p.music}))
    const minutes=Math.min(1439,Math.round(p.clock*60))
    const clock=slider('指定时刻',minutes,0,1439,1,n=>twoDigits(Math.floor(n/60))+':'+twoDigits(n%60),
      n=>({clock:n/60,autoTime:false}))
    const sensitivity=slider('镜头灵敏度',Math.round(p.sensitivity*100),35,210,5,n=>n+'%',n=>({sensitivity:n/100}))
    const volume=slider('音量',Math.round(p.volume*100),0,100,1,n=>n?n+'%':'静音',n=>({volume:n/100}))
    const extra=row()
    if(hooks.settings)extra.append(local('本校设置',hooks.settings))
    for(const {label,run} of hooks.actions??[])extra.append(local(label,run))
    body.append(time,clock,weather,camera,sensitivity,audio,volume,extra)
  }
  function help(){
    const bar=row()
    bar.append(heading(profile.state.keys==='unified'?'统一键位':'原分校键位'),button('更换键位',()=>show('settings')))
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
  const renderers={travel,character,journal,garage,settings,help}
  const navButtons=tabIds.map(id=>{
    const b=button(id==='travel'&&!shared?'地图':tabs[id],()=>show(id))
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
    back.setAttribute('aria-label',pending||detail?tr('返回','Back'):tr('关闭手册'))
    brand.textContent=tr('求是之城')
    workshop.title=tr('求是创意工坊','Qiushi Workshop')
    workshop.setAttribute('aria-label',workshop.title)
    workshop.querySelector('span')!.textContent=tr('创意工坊','Workshop')
    locationLabel.textContent=typeof detail==='function'?tr('邀请同学','Invite friends'):areaName(area)+tr('校区',' campus')
    body.replaceChildren()
    body.scrollTop=0
    notify('')
    for(const [i,b] of navButtons.entries()){
      const id=tabIds[i]
      select(b,id===tab)
      const key=keyLabel(commands[id],profile.state.keys)
      b.querySelector('kbd')!.textContent=key
      const caption=tr(id==='travel'&&!shared?'地图':tabs[id])
      b.firstChild!.textContent=caption
      b.title=caption+' ('+key+')'
    }
    nav.hidden=prompt||!!pending||!!detail
    if(pending)confirmTravel()
    else if(typeof detail==='function')detail(body,area,links,english(),notify)
    else if(detail==='postcards'&&album)album.show(body)
    else renderers[tab]()
    if(panel.open&&!panel.contains(document.activeElement))back.focus({preventScroll:true})
  }
  panel.addEventListener('cancel',e=>{e.preventDefault();backOrClose()})
  panel.addEventListener('keydown',e=>{
    e.stopPropagation()
    if(e.key==='Escape'){e.preventDefault();if(!e.repeat)backOrClose();return}
    if(pending||prompt||detail||skipShortcut(e)||e.repeat)return
    const command=keyAction(gameKey(e),false,profile.state.keys)
    let id:WorldTab|undefined=command==='life'?'journal':tabIds.find(name=>commands[name]===command)
    const index=tabIds.indexOf(tab)
    if(e.key==='ArrowLeft')id=tabIds[(index+tabIds.length-1)%tabIds.length]
    if(e.key==='ArrowRight')id=tabIds[(index+1)%tabIds.length]
    if(id){
      e.preventDefault()
      if(tab===id)return close()
      show(id)
      navButtons[tabIds.indexOf(id)].focus({preventScroll:true})
    }
  })
  panel.addEventListener('keyup',e=>e.stopPropagation())
  panel.addEventListener('click',e=>{if(e.target===panel)backOrClose()})
  return {
    open,restore,checkpoint,get active(){return panel.open||workshopOpen()},
    prompt(){if(profile.needsChoice&&!panel.open){prompt=true;open('character')}},
    destroy(){
      prompt=false
      close()
      sync()
      stopModules()
      window.removeEventListener('storage',changed)
      panel.remove()
    },
  }
}
