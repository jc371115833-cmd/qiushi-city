import {gameKey} from '../../platform/gameKeys'
// The same SVG is a favicon. Always reuse the emitted asset, independent
// of the order in which Vite processes HTML and the campus picker.
import tower from '../../assets/tower.svg?no-inline'
import {campusInfo,campusName} from '../../gameplay/campuses'
import {keyAction,skipShortcut} from '../../engine/controls'
import {notice,version} from '../../platform/distribution'
import type {Profile} from '../../gameplay/profile'
import {icon} from '../icons'
import type {WorldRoute} from '../world'
import {bindHome,createMuteToggle,homeMarkup,openHomeSheet,refreshHome,type HomeLanguage} from './home'

// Only authored copy goes into these slots. Player labels are set via textContent.
interface HomeOptions {
  language?:HomeLanguage
  emblem?:string
  school?:string
  subtitle?:string
  event?:string
  heading?:string
  hint?:string
}

export function mountRoamingHome(area:string,options:HomeOptions={}){
  const panel=document.getElementById('start')!
  const {language,emblem=tower,school='浙江大学'+campusInfo(area).name,
    subtitle=area.toUpperCase()+' CAMPUS',event='START POINT',heading='选择起点'}=options
  panel.innerHTML=homeMarkup(area)+`<div class="startGrid">
    <section id="choose">
      <div class="spawn-heading">
        <div id="studio">
          <img src="${emblem}" width="37" alt="" />
          <div class="studioTitle"><b>${school}</b><small>${subtitle}</small></div>
          ${language?'<button id="chooseLanguage" type="button" class="changeLanguage" lang="en" data-language>English</button>':''}
        </div>
        <div class="spawn-title">
          <small>${event}</small>
          <h2 data-en="Choose a starting point">${heading}</h2>
        </div>
        <button id="back" aria-label="关闭" data-en-label="Close">×</button>
      </div>
      <div class="pointGrid">
        <div id="chart" role="group" aria-label="校区地图" data-en-label="Campus map"><canvas width="864" height="864" id="chartMap"></canvas></div>
        <div id="choices" role="group" aria-label="出发地点" data-en-label="Starting points"></div>
      </div>
      <div id="special" role="group" aria-label="其他起点" data-en-label="Other starting points"></div>
      <div class="spawn-actions">
        <button type="button" id="startCharacter" aria-haspopup="dialog">${icon('person',17)}<span data-en="Avatar and outfits">角色与穿搭</span></button>
        <button type="button" id="saveHere" hidden>${icon('pin',17)}<span data-en="Save this spot">保存当前位置</span></button>
      </div>
      <div class="spawn-foot">
        <div id="preferences">
          <label><input type="checkbox" id="wide" checked /><span data-en="Landscape">横屏游玩</span></label>
        </div>
        <p>${options.hint??`漫游时按 <span data-binding="character">K</span> 更换角色与穿搭 ·
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>`}</p>
      </div>
    </section>
  </div>`
  panel.querySelector<HTMLButtonElement>('.start')!.id='begin'
  return bindHome(language)
}

function credits(language?:HomeLanguage){
  const tr=language?.tr??((zh:string)=>zh)
  const panel=openHomeSheet(tr('制作与来源','Credits and sources'),language)
  const line=document.createElement('p')
  line.textContent=tr('GTA：求是之城 v'+version+' · 原创程序与文档采用 MIT 许可。',
    'Qiushi City v'+version+' · Original code and documentation are licensed under MIT.')
  // Reuse the current area's attribution and data URL, including nested deployments.
  const source=document.querySelector('#mapData')?.closest('footer')??document.querySelector('#guide footer')!
  const attribution=source.cloneNode(true) as HTMLElement
  attribution.querySelector('#mapData')?.removeAttribute('id')
  const download=document.createElement('a')
  download.href=URL.createObjectURL(new Blob([notice],{type:'text/plain;charset=utf-8'}))
  download.download='YUQUAN.txt'
  download.textContent=tr('保存许可全文','Download licenses')
  panel.addEventListener('close',()=>URL.revokeObjectURL(download.href),{once:true})
  panel.append(line,attribution,download)
}

export function connectRoamingHome(area:string,profile:Profile,openSetup:()=>void,open:(tab:WorldRoute)=>void,language?:HomeLanguage){
  const panel=document.querySelector<HTMLDialogElement>('#start')!
  const campus=campusName(area)
  const title=panel.querySelector<HTMLElement>('#title')!
  const play=panel.querySelector<HTMLButtonElement>('#begin')!
  const wide=panel.querySelector<HTMLInputElement>('#wide')!
  const switcher=panel.querySelector<HTMLElement>('[data-switch-area]')
  const stats=panel.querySelector<HTMLElement>('[data-stats]')
  const toggle=panel.querySelector<HTMLElement>('#chooseLanguage')
  const tr=language?.tr??((zh:string)=>zh)
  const toggleMute=createMuteToggle()

  function refresh(){
    const cover=panel.hasAttribute('data-cover')
    const label=tr(campus+'校区主菜单','Main menu')
    title.setAttribute('aria-label',label)
    panel.setAttribute('aria-label',cover?label:tr('选择起点','Choose a starting point'))
    if(!cover)return
    const portrait=matchMedia('(pointer:coarse)').matches&&innerHeight>innerWidth
    refreshHome(profile.state.journey.visited.includes(area),portrait,profile.state.volume,language)
  }
  language?.watch(refresh)
  window.addEventListener('resize',refresh)
  function display(cover:boolean){
    // Both views share the original controls and their listeners, including analytics opt-out.
    title.hidden=!cover
    panel.toggleAttribute('data-cover',cover)
    if(cover){
      title.querySelector('.home-nav')!.prepend(play)
      const tools=title.querySelector('.home-tools')!
      if(toggle)tools.prepend(toggle)
      if(switcher)tools.prepend(switcher)
      if(stats)title.querySelector('[data-act=credits]')!.after(stats)
      wide.checked=true
    }else{
      const preferences=panel.querySelector('#preferences')!
      panel.querySelector('.spawn-actions')!.append(play)
      if(switcher)panel.querySelector('#back')!.before(switcher)
      if(toggle)panel.querySelector('#studio')!.append(toggle)
      if(stats)preferences.append(stats)
    }
    refresh()
  }
  function action(name:string){
    if(name==='world.character')open('character')
    else if(name==='world.travel')open('travel')
    else if(name==='settings'||name==='weather')open(name)
    else if(name==='how')open('help')
    else if(name==='setup')openSetup()
    else if(name==='credits')credits(language)
    else if(name==='full')document.getElementById('full')!.click()
    else if(name==='portrait'){
      wide.checked=false
      play.click()
    }else if(name==='mute'){
      profile.update({volume:toggleMute(profile.state.volume)})
      refresh()
    }
  }
  // The editor is a separate modal. Leave the selected point, scroll and orientation intact.
  panel.querySelector<HTMLButtonElement>('#startCharacter')!.onclick=()=>open('character')
  title.onclick=event=>{
    const button=(event.target as Element).closest<HTMLElement>('[data-act]')
    if(button)action(button.dataset.act!)
  }
  panel.addEventListener('keydown',event=>{
    if(!panel.hasAttribute('data-cover')||skipShortcut(event)||event.repeat)return
    const code=gameKey(event)
    if(['Enter','NumpadEnter','Space'].includes(code)&&!(event.target instanceof HTMLButtonElement)){
      event.preventDefault()
      play.click()
      return
    }
    const command=keyAction(code)
    if(!command||!['character','travel','how','weather','full'].includes(command))return
    event.preventDefault()
    event.stopPropagation()
    action(command==='character'||command==='travel'?'world.'+command:command)
  })
  return {display,refresh}
}
