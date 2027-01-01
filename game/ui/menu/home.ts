import {keyAction,keyLabel,skipShortcut} from '../../engine/controls'
import {gameKey} from '../../platform/gameKeys'
import {anchorNames,lastArea} from '../../gameplay/travel'
import {campusInfo,campusName} from '../../gameplay/campuses'
import {enableStats} from '../../platform/analytics'
import {readLocal,writeLocal,type SaveStatus} from '../../platform/storage'
import {bindSwitcher} from '../../platform/switcher'
import {icon} from '../icons'
import {campusMark} from '../worldArt'
import {worldEnglish} from '../worldEnglish'
import './home.css'

export interface HomeLanguage {
  tr:(zh:string,en:string)=>string
  watch:(update:()=>void)=>void
}

const brand=`<svg class="swash" viewBox="0 0 630 88" aria-hidden="true"><path fill="#ffda43" d="M3 50Q100 8 323 15L306 17Q481 10 623 42L586 41 608 47Q418 28 272 39L336 32Q124 41 0 78L25 61 5 64 49 43Z"/><path fill="#ffda43" d="M78 67Q137 40 304 43Q151 48 55 77ZM128 20Q304 -5 470 10Q308 1 150 22Z"/></svg>`
const brandPlane=`<svg aria-hidden="true" class="brand-plane" viewBox="0 0 115 97"><path fill="#ffdb43" d="M1 29 114 2 58 96 42 54 100 12 34 47Z"/><path fill="#f1a430" d="m43 54-6 27 13-12zM33 47l68-36-58 44-5 21Z"/></svg>`

const tool=(action:string,label:string,symbol:string)=>
  `<button data-act="${action}" class="tool" title="${label}" aria-label="${label}">${icon(symbol)}</button>`

// The entry supplies a build-time area ID, never a URL or a player-supplied save.
export function homeMarkup(area:string){
  const campus=campusName(area),{city,name}=campusInfo(area)
  return `<section id="title" data-qs-ui aria-label="${campus}校区主菜单">
    <div class="title-wash"></div>
    <div class="home-tools">
      ${import.meta.env.MODE==='portable'?'':`<button data-switch-area hidden>${icon('plane',17)}<span></span></button>`}
      ${area==='yuquan'?tool('lobby','校园大厅与剧情','pin'):''}
      ${import.meta.env.MODE==='portable'?'':`<button type="button" data-workshop aria-label="求是创意工坊" title="求是创意工坊">${icon('parcel',19)}<span data-en="Workshop">创意工坊</span></button>`}
      ${tool('world.character','角色与穿搭','person')}
      <button data-act="portrait" id="portrait-start" hidden><svg width="14" height="18" viewBox="0 0 16 20" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><rect x="2" y="1" width="12" height="18" rx="2.5"/><path d="M6 16h4"/></svg><span data-en="Portrait">竖屏玩</span></button>
      ${tool('mute','声音','speaker')}${tool('full','全屏','full')}
    </div>
    <div class="home-main">
      <div class="mark">
        <h1 class="game-logo" aria-label="GTA：求是之城"><span>GTA：</span>求是之城</h1>
        ${brand}${brandPlane}
        <div class="roman">AFTER CLASS <i></i> ${area.toUpperCase()}</div>
        <div class="seal">${campus}</div>
      </div>
      <div class="home-nav">
        <button data-act="start" class="start"><b>${icon('play',20)}<span>进入校园</span></b><kbd>Enter</kbd></button>
        <div class="home-options">
          <button data-act="setup" data-home-setup>${icon('pin',18)}<span data-en="Start point">选择起点</span></button>
          <button data-act="how">${icon('gamepad',20)}<span data-en="Controls">操作指南</span></button>
          <button data-act="settings">${icon('gear',18)}<span data-en="Settings">游戏设置</span></button>
        </div>
        ${import.meta.env.MODE==='portable'?'':`<button data-home-resume hidden>${icon('plane',16)}<span></span></button>`}
      </div>
    </div>
    <div class="home-foot">
      <button data-act="credits" data-en="Unofficial game · Credits">非官方校园游戏&nbsp; · &nbsp;制作与来源</button>
      <div>${icon('pin',17)} <span>${city}&nbsp; / &nbsp;浙江大学${name}</span></div>
    </div>
  </section>`
}

// A visit to a title or a cancelled switch must not replace an actual session.
export function rememberArea(area:string){
  if(import.meta.env.MODE==='portable')return
  writeLocal(lastArea,area)
  const resume=document.querySelector<HTMLElement>('[data-home-resume]')
  if(resume)resume.hidden=true
}

export function consumeResume(area:string){
  if(import.meta.env.MODE==='portable')return false
  const url=new URL(location.href)
  if(url.searchParams.get('resume')!==area)return false
  url.searchParams.delete('resume')
  try{history.replaceState(history.state,'',url.href)}catch{/* Some webviews disallow history updates. */}
  return true
}

// The title picker and Resume use native navigation instead of the world's
// travel sheet. Check pending writes before a same-tab shortcut can leave.
export function guardHomeTravel(check:()=>SaveStatus){
  function guard(event:MouseEvent){
    if(event.defaultPrevented||!(event.target instanceof Element))return
    const item=event.target.closest('[data-area-picker] a,[data-home-resume],[data-act="lobby"]')
    if(!item)return
    if(item instanceof HTMLAnchorElement&&(event.button||event.metaKey||event.shiftKey||event.ctrlKey||event.altKey))return
    const status=check()
    if(status==='ok')return
    event.preventDefault()
    event.stopPropagation()
    const english=document.documentElement.lang==='en'
    const tr=(zh:string,en:string)=>english?en:zh
    const sheet=openHomeSheet(tr('尚未离开校区','Still on campus'),{tr})
    const reason=document.createElement('p')
    reason.textContent=status==='changed'
      ?tr('另一页已更新进度，请刷新后再试。','Another tab updated your progress. Refresh before trying again.')
      :tr('进度还没有保存。请检查浏览器存储空间后重试。','Progress is unsaved. Check browser storage and try again.')
    sheet.append(reason)
  }
  document.querySelector<HTMLElement>('[data-area-picker]')?.addEventListener('click',guard,true)
  document.getElementById('title')?.addEventListener('click',guard,true)
}

// Keep the player's last audible level while this page is open. Muting
// still writes zero through the area's normal preferences/save path.
export function createMuteToggle(){
  let audible=.58
  return (volume:number)=>{
    if(!volume)return audible
    audible=volume
    return 0
  }
}

export function bindHome(language?:HomeLanguage){
  const picker=bindSwitcher(document.querySelector('[data-switch-area]'))
  if(picker){
    picker.dataset.qsUi=''
    for(const link of picker.querySelectorAll<HTMLAnchorElement>('[data-destination]')){
      link.prepend(campusMark(link.dataset.destination!))
    }
  }
  const resume=document.querySelector<HTMLButtonElement>('[data-home-resume]')
  if(resume){
    const destinations=Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-boot] a[data-destination]'))
    const update=()=>{
      const last=readLocal(lastArea)
      const link=last&&destinations.find(link=>link.dataset.destination===last)
      resume.hidden=!link
      if(!link){resume.onclick=null;return}
      // The saved value can only select a published link in this build.
      const url=new URL(link.href)
      url.searchParams.set('resume',last)
      const caption='继续上次 · '+link.textContent?.replace(/^返回/,'')
      resume.querySelector('span')!.textContent=language?.tr(caption,'Resume · '+worldEnglish(campusName(last)))??caption
      resume.onclick=()=>location.assign(url.href)
    }
    if(language)language.watch(update)
    else update()
    window.addEventListener('pageshow',update)
    window.addEventListener('storage',event=>{if(event.key===lastArea||event.key===null)update()})
  }
  return enableStats(document.querySelector('.home-foot button'),language)
}

export function refreshHome(visited:boolean,portrait:boolean,volume:number,language?:HomeLanguage){
  const tr=language?.tr??((zh:string)=>zh)
  const root=document.getElementById('title')!
  const start=root.querySelector('.start b span')
  if(start)start.textContent=tr((portrait?'横屏':'')+(visited?'继续探索':'进入校园'),
    (visited?'Continue':'Play')+(portrait?' · Landscape':''))
  root.querySelector<HTMLButtonElement>('#portrait-start')!.hidden=!portrait
  const workshop=root.querySelector<HTMLButtonElement>('[data-workshop]')
  if(workshop){
    workshop.title=tr('求是创意工坊','Qiushi Workshop')
    workshop.setAttribute('aria-label',workshop.title)
  }
  const character=root.querySelector<HTMLButtonElement>('[data-act="world.character"]')!
  const avatar=tr('角色与穿搭','Avatar and outfits')
  character.title=avatar+' '+keyLabel('character')
  character.setAttribute('aria-label',avatar)
  character.setAttribute('aria-keyshortcuts',keyLabel('character'))
  const mute=root.querySelector<HTMLButtonElement>('[data-act=mute]')!
  const label=volume?tr('静音','Mute'):tr('开启声音','Unmute')
  if(mute.title!==label){
    mute.innerHTML=icon(volume?'speaker':'mute')
    mute.title=label
    mute.setAttribute('aria-label',label)
  }
}

export function openHomeSheet(label:string,language?:Pick<HomeLanguage,'tr'>){
  const panel=document.createElement('dialog')
  panel.dataset.homeSheet=''
  panel.dataset.qsUi=''
  panel.setAttribute('aria-label',label)
  const close=document.createElement('button')
  close.innerHTML=icon('close')
  close.setAttribute('aria-label',language?.tr('返回主菜单','Back to main menu')??'返回主菜单')
  close.onclick=()=>panel.close()
  const heading=document.createElement('h2')
  heading.textContent=label
  panel.append(close,heading)
  panel.addEventListener('close',()=>panel.remove(),{once:true})
  document.body.append(panel)
  panel.showModal()
  return panel
}

export function chooseAnchor(area:string,go:(anchor:string,landscape:boolean)=>void,edit:()=>void){
  const panel=openHomeSheet('选择起点')
  const wide=document.createElement('input')
  wide.type='checkbox'
  wide.checked=true
  if(matchMedia('(pointer:coarse)').matches){
    const label=document.createElement('label')
    label.append(wide,'横屏游玩')
    panel.append(label)
  }
  const character=document.createElement('button')
  character.id='startCharacter'
  character.setAttribute('aria-haspopup','dialog')
  character.setAttribute('aria-keyshortcuts',keyLabel('character'))
  character.innerHTML=icon('person',18)
  character.append('角色与穿搭')
  character.onclick=edit
  panel.append(character)
  panel.addEventListener('keydown',event=>{
    if(skipShortcut(event)||keyAction(gameKey(event))!=='character')return
    event.preventDefault()
    event.stopPropagation()
    if(!event.repeat)edit()
  })
  for(const [key,label] of Object.entries(anchorNames(area))){
    const button=document.createElement('button')
    button.dataset.homePoint=key
    button.innerHTML=icon('pin',18)
    button.append(label)
    button.onclick=()=>{panel.close();go(key,wide.checked)}
    panel.append(button)
  }
}
