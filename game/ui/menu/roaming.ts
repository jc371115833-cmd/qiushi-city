import {gameKey} from '../../platform/gameKeys'
// The same SVG is a favicon. Always reuse the emitted asset, independent
// of the order in which Vite processes HTML and the wardrobe preview.
import tower from '../../assets/tower.svg?no-inline'
import {campusInfo,campusName} from '../../gameplay/campuses'
import {keyAction,skipShortcut} from '../../engine/controls'
import {notice,version} from '../../platform/distribution'
import type {Profile} from '../../gameplay/profile'
import {icon} from '../icons'
import type {WorldTab} from '../world'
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
  const looks='<div id="looks" role="group" aria-labelledby="lookLabel"></div>'
  panel.innerHTML=homeMarkup(area)+`<div class="startGrid">
    <section id="studio">
      <div class="studioTitle">
        <img src="${emblem}" width="37" alt="" />
        <div><b>${school}</b><small>${subtitle}</small></div>
      </div>
      <canvas id="preview" tabindex="0" aria-label="角色预览，拖动或按左右键旋转，双击切换全身与近景" data-en-label="Character preview. Drag or use the arrow keys to turn. Double click to zoom."></canvas>
      ${language?'<button id="chooseLanguage" type="button" class="changeLanguage" lang="en" data-language>English</button>':''}
      <button id="inspect" title="切换全身与近景" data-en-title="Zoom in or out">全身</button>
      <span class="rotateHint">${icon('rotate')}<span data-en="Drag to turn">拖动旋转</span></span>
      <div class="wardrobe">
        <span id="faceLabel" data-en="Face">脸型</span>
        <div id="faces" role="group" aria-labelledby="faceLabel"></div>
        <span id="lookLabel" data-en="Style">造型</span>
        ${language?`<div class="lookStrip">
          <button type="button" id="prevLook" aria-controls="looks" aria-label="上一套造型" data-en-label="Previous outfit">‹</button>
          ${looks}
          <button type="button" id="nextLook" aria-controls="looks" aria-label="下一套造型" data-en-label="Next outfit">›</button>
        </div>`:looks}
      </div>
    </section>
    <section id="choose">
      <div class="spawn-heading">
        <div>
          <small>${event}</small>
          <h2 data-en="Choose a starting point">${heading}</h2>
        </div>
        <button id="back" aria-label="关闭" data-en-label="Close">×</button>
      </div>
      <div class="pointGrid">
        <div id="chart"><canvas width="864" height="864" id="chartMap"></canvas></div>
        <div id="choices"></div>
      </div>
      <div id="special"></div>
      <div id="again" hidden>
        <button id="saveHere">${icon('pin')}<span data-en="Save this spot">将当前位置设为锚点</span></button>
        <button id="outfit" title="应用脸型和造型，保留当前位置" data-en-title="Update your look without changing your location" data-en="Change look only">仅应用外观</button>
      </div>
      <div id="preferences">
        <label><input type="checkbox" id="wide" checked /><span data-en="Landscape">横屏游玩</span></label>
      </div>
      <p>${options.hint??`漫游时按 <span data-binding="character">K</span> 选择角色，按 R 就近复位 ·
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>`}</p>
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

export function connectRoamingHome(area:string,profile:Profile,openSetup:()=>void,open:(tab:WorldTab)=>void,language?:HomeLanguage){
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
    panel.setAttribute('aria-label',cover?label:tr('角色与起点','Character and starting point'))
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
      preferences.before(play)
      if(switcher)panel.querySelector('#back')!.before(switcher)
      if(toggle)panel.querySelector('#inspect')!.before(toggle)
      if(stats)preferences.append(stats)
    }
    refresh()
  }
  function action(name:string){
    if(name==='world.character')open('character')
    else if(name==='world.travel')open('travel')
    else if(name==='settings'||name==='weather')open('settings')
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
