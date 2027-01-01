import {bindHome,createMuteToggle,homeMarkup,openHomeSheet,refreshHome} from '../../../ui/menu/home'
import {notice,version} from '../../../platform/distribution'
import {bindScopedKeys,gameKey} from '../../../platform/gameKeys'
import {keyAction,skipShortcut} from '../../../engine/controls'
import type {WorldRoute} from '../../../ui/world'
import type {Profile} from '../../../gameplay/profile'
import {icon} from '../../../ui/icons'
import {byId,places,type Place} from './campus'
import type {Game} from './game'
import {get} from './hud'
import database from './zhijiang.json'
import './home.css'

export function downloadMap(){
  const a=document.createElement('a')
  a.download='zhijiang-osm-odbl.json'
  a.href=URL.createObjectURL(new Blob([JSON.stringify(database)],{type:'application/json'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}

function credits(){
  const panel=openHomeSheet('制作与来源')
  panel.insertAdjacentHTML('beforeend',`
    <p>GTA：求是之城 v${version} · 浙江大学之江校区 · 由 ljy6978 与项目贡献者制作，原创代码和插画采用 MIT 许可。</p>
    <p>地理数据 © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>，改编数据遵循 ODbL 1.0。地形高度、楼层、桥廊与巡桥航线为游戏设计，不能用于现实导航。</p>
    <button data-download>下载之江地图数据</button> <a download="YUQUAN.txt">保存许可全文</a>`)
  panel.querySelector<HTMLButtonElement>('[data-download]')!.onclick=downloadMap
  const licence=panel.querySelector<HTMLAnchorElement>('[download]')!
  licence.href=URL.createObjectURL(new Blob([notice],{type:'text/plain;charset=utf-8'}))
  panel.addEventListener('close',()=>URL.revokeObjectURL(licence.href),{once:true})
}

interface HomeActions {
  portrait:()=>boolean
  open:(tab:WorldRoute)=>void
  full:()=>void
  cancel:()=>void
  start:(wide:boolean,point:Place)=>void
  resume:(point:Place)=>void
  preview:(canvas:HTMLCanvasElement,point:Place)=>void
  apply:()=>void
}

// The local draft is only a place. The shared editor owns character changes.
export function hillsideHome(game:Game,profile:Profile,actions:HomeActions){
  const home=get('home'),book=game.journal
  home.innerHTML=homeMarkup('zhijiang')+`
    <section id="setup" data-qs-ui hidden aria-label="选择起点">
      <div class="trail-card">
        <header><div><small>ZHIJIANG　/　月轮山</small><h2>选择起点</h2></div>
          <button id="startCharacter" type="button" aria-haspopup="dialog">${icon('person',17)}角色与穿搭</button>
          <button id="back" aria-label="返回">${icon('close')}</button></header>
        <div class="trail-body">
          <div class="trail-preview">
            <canvas id="trailMap" width="1100" height="472" aria-label="起点在之江的位置"></canvas>
            <strong id="pickedPlace"></strong>
            <p id="trailNote"></p>
          </div>
          <div id="choices" role="group" aria-label="出发地点"></div>
        </div>
        <footer><span id="setupNote"></span>
          <label><input type="checkbox" checked id="wide"> 横屏玩</label>
        </footer>
      </div>
    </section>`
  const stats=bindHome()
  const title=get('title'),setup=get('setup'),wide=get<HTMLInputElement>('wide')
  const play=title.querySelector<HTMLButtonElement>('[data-act=start]')!
  play.id='begin'
  const next=document.createElement('button')
  next.id='resume'
  next.onclick=()=>{if(game.station)actions.resume(game.station)}
  title.querySelector('.home-nav')!.append(next)
  const chart=get<HTMLCanvasElement>('trailMap')
  let selected=byId(book.anchor)
  const toggleMute=createMuteToggle()
  const points=places.map((p,i)=>{
    const button=document.createElement('button')
    button.dataset.point=String(i)
    button.dataset.spawn=p.id
    button.innerHTML=`<span>${String(i+1).padStart(2,'0')}</span>${p.name}${icon('check',15)}`
    button.onclick=()=>choose(p)
    get('choices').append(button)
    return button
  })
  function choose(place:Place){
    selected=place
    points.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(place===places[i]))
      button.classList.toggle('visited',book.visited.includes(places[i].id))
    })
    get('pickedPlace').textContent=place.name
    get('trailNote').textContent=place.note
    actions.preview(chart,place)
    play.textContent='从这里出发'
  }
  const startLabel=play.innerHTML
  function refresh(){
    if(!title.hidden)refreshHome(profile.state.journey.visited.includes('zhijiang'),actions.portrait(),profile.state.volume)
    wide.parentElement!.hidden=!actions.portrait()
  }
  function show(open=false,playing=false,landscape=true){
    profile.refresh()
    setup.toggleAttribute('data-playing',playing)
    wide.checked=landscape
    home.hidden=false;title.hidden=open;setup.hidden=!open
    next.hidden=!game.station
    next.textContent=game.station?'继续校时 · '+game.station.name+'  →':''
    if(open){
      setup.querySelector('footer')!.append(play)
      get('setupNote').textContent=game.checkpoint>=0?'出发会结束骑行计时':game.station?'校时下一站 · '+game.station.name:
        '已到访 '+book.visited.length+' / '+places.length+' 站'
      choose(byId(book.anchor))
      points[places.indexOf(selected)].scrollIntoView({block:'nearest'})
      get('back').focus({preventScroll:true})
    }else{
      title.querySelector('.home-nav')!.prepend(play)
      play.innerHTML=startLabel
    }
    refresh()
  }
  function hide(){
    home.hidden=true
    setup.hidden=true
    setup.removeAttribute('data-playing')
  }
  function go(landscape:boolean){
    actions.start(landscape,setup.hidden?byId(book.anchor):selected)
  }
  function act(id:string){
    if(id==='portrait')go(false)
    else if(id==='setup')show(true)
    else if(id==='credits')credits()
    else if(id==='world.character'||id==='character')actions.open('character')
    else if(id==='travel')actions.open('travel')
    else if(id==='how')actions.open('help')
    else if(id==='settings'||id==='weather')actions.open(id)
    else if(id==='full')actions.full()
    else if(id==='mute'){
      profile.update({volume:toggleMute(profile.state.volume)})
      actions.apply();refresh()
    }
  }
  title.onclick=e=>{
    const button=(e.target as Element).closest<HTMLButtonElement>('[data-act]')
    if(button)act(button.dataset.act!)
  }
  play.onclick=()=>go(wide.checked)
  get('startCharacter').onclick=()=>actions.open('character')
  get('back').onclick=()=>{
    if(setup.hasAttribute('data-playing'))return actions.cancel()
    show();title.querySelector<HTMLButtonElement>('[data-home-setup]')!.focus()
  }
  bindScopedKeys(()=>!home.hidden,e=>{
    if(skipShortcut(e)||e.repeat||document.querySelector('dialog[open]'))return
    if(!setup.hidden){
      if(e.key==='Escape'){e.preventDefault();get('back').click()}
      else if(keyAction(gameKey(e))==='character'){e.preventDefault();get('startCharacter').click()}
      return
    }
    const command=keyAction(gameKey(e))
    if(command&&['character','travel','weather','how','full'].includes(command)){
      e.preventDefault();act(command)
    }
  })
  return {stats,show,hide,refresh,play,get active(){return !setup.hidden}}
}
