import {gameKey} from '../../platform/gameKeys'
// The same SVG is a favicon. Always reuse the emitted asset, independent
// of the order in which Vite processes HTML and the wardrobe preview.
import tower from '../../assets/tower.svg?no-inline'
import {keyAction,skipShortcut} from '../../engine/controls'
import {notice,version} from '../../platform/distribution'
import type {Profile} from '../../gameplay/profile'
import {icon} from '../icons'
import type {WorldTab} from '../world'
import {bindHome,homeMarkup,openHomeSheet,refreshHome} from './home'

export function mountRoamingHome(area:string){
  const panel=document.getElementById('start')!
  const {campus='',city=''}=panel.dataset
  panel.innerHTML=homeMarkup(area,campus,city)+`<div class="startGrid">
    <section id="studio">
      <div class="studioTitle">
        <img src="${tower}" width="37" alt="" />
        <div><b>浙江大学${campus}校区</b><small>${area.toUpperCase()} CAMPUS</small></div>
      </div>
      <canvas id="preview" tabindex="0" aria-label="角色预览，拖动或按左右键旋转，双击切换全身与近景"></canvas>
      <button id="inspect" title="切换全身与近景">全身</button>
      <span class="rotateHint">${icon('rotate')}拖动旋转</span>
      <div class="wardrobe">
        <span id="faceLabel">脸型</span>
        <div id="faces" role="group" aria-labelledby="faceLabel"></div>
        <span id="lookLabel">造型</span>
        <div id="looks" role="group" aria-labelledby="lookLabel"></div>
      </div>
    </section>
    <section id="choose">
      <div class="spawn-heading">
        <div>
          <small>START POINT</small>
          <h2>选择起点</h2>
        </div>
        <button id="back" aria-label="关闭">×</button>
      </div>
      <div class="pointGrid">
        <div id="chart"><canvas width="864" height="864" id="chartMap"></canvas></div>
        <div id="choices"></div>
      </div>
      <div id="special"></div>
      <div id="again" hidden>
        <button id="saveHere">${icon('pin')}将当前位置设为锚点</button>
        <button id="outfit" title="应用脸型和造型，保留当前位置">仅应用外观</button>
      </div>
      <div id="preferences">
        <label><input type="checkbox" id="wide" checked />横屏游玩</label>
      </div>
      <p>
        漫游时按 <span data-binding="character">K</span> 选择角色，按 R 就近复位 ·
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>
      </p>
    </section>
  </div>`
  panel.querySelector<HTMLButtonElement>('.start')!.id='begin'
  return bindHome()
}

function credits(){
  const panel=openHomeSheet('制作与来源')
  const line=document.createElement('p')
  line.textContent='GTA：求是之城 v'+version+' · 原创程序与文档采用 MIT 许可。'
  // Reuse the current area's attribution and data URL, including nested deployments.
  const attribution=document.querySelector('#mapData')!.closest('footer')!.cloneNode(true) as HTMLElement
  attribution.querySelector('#mapData')!.removeAttribute('id')
  const download=document.createElement('a')
  download.href=URL.createObjectURL(new Blob([notice],{type:'text/plain;charset=utf-8'}))
  download.download='YUQUAN.txt'
  download.textContent='保存许可全文'
  panel.addEventListener('close',()=>URL.revokeObjectURL(download.href),{once:true})
  panel.append(line,attribution,download)
}

export function connectRoamingHome(area:string,profile:Profile,openSetup:()=>void,open:(tab:WorldTab)=>void){
  const panel=document.querySelector<HTMLDialogElement>('#start')!
  const title=panel.querySelector<HTMLElement>('#title')!
  const play=panel.querySelector<HTMLButtonElement>('#begin')!
  const wide=panel.querySelector<HTMLInputElement>('#wide')!
  const switcher=panel.querySelector<HTMLElement>('[data-switch-area]')
  const stats=panel.querySelector<HTMLElement>('[data-stats]')
  let volume=.58

  function refresh(){
    if(!panel.hasAttribute('data-cover'))return
    const portrait=matchMedia('(pointer:coarse)').matches&&innerHeight>innerWidth
    refreshHome(profile.state.journey.visited.includes(area),portrait,profile.state.volume)
  }
  window.addEventListener('resize',refresh)
  function display(cover:boolean){
    // Both views share the original controls and their listeners, including analytics opt-out.
    title.hidden=!cover
    panel.toggleAttribute('data-cover',cover)
    panel.setAttribute('aria-label',cover?panel.dataset.campus+'校区主菜单':'角色与起点')
    if(cover){
      title.querySelector('.home-nav')!.prepend(play)
      if(switcher)title.querySelector('.home-tools')!.prepend(switcher)
      if(stats)title.querySelector('[data-act=credits]')!.after(stats)
      wide.checked=true
      refresh()
    }else{
      const preferences=panel.querySelector('#preferences')!
      preferences.before(play)
      if(switcher)panel.querySelector('#back')!.before(switcher)
      if(stats)preferences.append(stats)
    }
  }
  function action(name:string){
    if(name==='world.character')open('character')
    else if(name==='world.travel')open('travel')
    else if(name==='settings'||name==='weather')open('settings')
    else if(name==='how')open('help')
    else if(name==='setup')openSetup()
    else if(name==='credits')credits()
    else if(name==='full')document.getElementById('full')!.click()
    else if(name==='portrait'){
      wide.checked=false
      play.click()
    }else if(name==='mute'){
      if(profile.state.volume)volume=profile.state.volume
      profile.update({volume:profile.state.volume?0:volume})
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
