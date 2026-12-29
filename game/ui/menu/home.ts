import {keyLabel} from '../../engine/controls'
import {anchorNames,lastArea} from '../../gameplay/travel'
import {enableStats} from '../../platform/analytics'
import {readLocal,writeLocal} from '../../platform/storage'
import {bindSwitcher} from '../../platform/switcher'
import {icon} from '../icons'
import {campusMark} from '../worldArt'
import './home.css'

const brand=`<svg class="swash" viewBox="0 0 630 88" aria-hidden="true"><path fill="#ffda43" d="M3 50Q100 8 323 15L306 17Q481 10 623 42L586 41 608 47Q418 28 272 39L336 32Q124 41 0 78L25 61 5 64 49 43Z"/><path fill="#ffda43" d="M78 67Q137 40 304 43Q151 48 55 77ZM128 20Q304 -5 470 10Q308 1 150 22Z"/></svg>`
const brandPlane=`<svg aria-hidden="true" class="brand-plane" viewBox="0 0 115 97"><path fill="#ffdb43" d="M1 29 114 2 58 96 42 54 100 12 34 47Z"/><path fill="#f1a430" d="m43 54-6 27 13-12zM33 47l68-36-58 44-5 21Z"/></svg>`

const tool=(action:string,label:string,symbol:string)=>
  `<button data-act="${action}" class="tool" title="${label}" aria-label="${label}">${icon(symbol)}</button>`

// Area names come from the entry template, never a URL or player-supplied save.
export function homeMarkup(area:string,campus:string,city:string){
  return `<section id="title" data-qs-ui aria-label="${campus}校区主菜单">
    <div class="title-wash"></div>
    <div class="home-tools">
      ${area==='yuquan'?`<button data-act="lobby" class="life-back" aria-label="返回校园大厅" title="返回校园大厅">${icon('pin',17)}<span>校园大厅</span></button>`:''}
      ${import.meta.env.MODE==='portable'?'':`<button data-switch-area hidden>${icon('plane',17)}<span></span></button>`}
      ${tool('world.character','角色与穿搭','person')}
      <button data-act="portrait" id="portrait-start" hidden><svg width="14" height="18" viewBox="0 0 16 20" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><rect x="2" y="1" width="12" height="18" rx="2.5"/><path d="M6 16h4"/></svg>竖屏玩</button>
      ${tool('mute','声音','speaker')}${tool('full','全屏','full')}
    </div>
    <div class="home-main">
      <div class="mark">
        <h1 class="game-logo"><span>GTA：</span>求是之城</h1>
        ${brand}${brandPlane}
        <div class="roman">AFTER CLASS <i></i> ${area.toUpperCase()}</div>
        <div class="seal">${campus}</div>
      </div>
      <div class="home-nav">
        <button data-act="start" class="start"><b>${icon('play',20)}<span>进入校园</span></b><kbd>Enter</kbd></button>
        <div class="home-options">
          <button data-act="setup" data-home-setup>${icon('pin',18)}选择起点</button>
          <button data-act="how">${icon('gamepad',20)}操作指南</button>
          <button data-act="settings">${icon('gear',18)}游戏设置</button>
        </div>
        ${import.meta.env.MODE==='portable'?'':`<button data-home-resume hidden>${icon('plane',16)}<span></span></button>`}
      </div>
    </div>
    <div class="home-foot">
      <button data-act="credits">非官方校园游戏&nbsp; · &nbsp;制作与来源</button>
      <div>${icon('pin',17)} ${city}&nbsp; / &nbsp;浙江大学${campus}校区</div>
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

export function bindHome(){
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
      resume.querySelector('span')!.textContent='继续上次 · '+link.textContent?.replace(/^返回/,'')
      resume.onclick=()=>location.assign(url.href)
    }
    update()
    window.addEventListener('pageshow',update)
    window.addEventListener('storage',event=>{if(event.key===lastArea||event.key===null)update()})
  }
  return enableStats(document.querySelector('.home-foot button'))
}

export function refreshHome(visited:boolean,portrait:boolean,volume:number){
  const root=document.getElementById('title')!
  const start=root.querySelector('.start b span')
  if(start)start.textContent=(portrait?'横屏':'')+(visited?'继续探索':'进入校园')
  root.querySelector<HTMLButtonElement>('#portrait-start')!.hidden=!portrait
  const character=root.querySelector<HTMLButtonElement>('[data-act="world.character"]')!
  character.title='角色与穿搭 '+keyLabel('character')
  const mute=root.querySelector<HTMLButtonElement>('[data-act=mute]')!
  const label=volume?'静音':'开启声音'
  if(mute.title!==label){
    mute.innerHTML=icon(volume?'speaker':'mute')
    mute.title=label
    mute.setAttribute('aria-label',label)
  }
}

export function openHomeSheet(label:string){
  const panel=document.createElement('dialog')
  panel.dataset.homeSheet=''
  panel.dataset.qsUi=''
  panel.setAttribute('aria-label',label)
  const close=document.createElement('button')
  close.innerHTML=icon('close')
  close.setAttribute('aria-label','返回主菜单')
  close.onclick=()=>panel.close()
  const heading=document.createElement('h2')
  heading.textContent=label
  panel.append(close,heading)
  panel.addEventListener('close',()=>panel.remove(),{once:true})
  document.body.append(panel)
  panel.showModal()
  return panel
}

export function chooseAnchor(area:string,go:(anchor:string,landscape:boolean)=>void){
  const panel=openHomeSheet('选择起点')
  const wide=document.createElement('input')
  wide.type='checkbox'
  wide.checked=true
  if(matchMedia('(pointer:coarse)').matches){
    const label=document.createElement('label')
    label.append(wide,'横屏游玩')
    panel.append(label)
  }
  for(const [key,label] of Object.entries(anchorNames(area))){
    const button=document.createElement('button')
    button.dataset.homePoint=key
    button.innerHTML=icon('pin',18)
    button.append(label)
    button.onclick=()=>{panel.close();go(key,wide.checked)}
    panel.append(button)
  }
}
