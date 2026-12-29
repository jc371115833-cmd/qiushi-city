import {icon} from '../../../ui/icons'
import {hudShell,updateClock} from '../../../ui/hud/shell'
import {keyLabel} from '../../../engine/controls'
import {times} from './campus'
import type {Game} from './game'
import './hud.css'

export function get<E extends HTMLElement=HTMLElement>(id:string){return document.getElementById(id) as E}
const tool=(key:string,symbol:string,label:string)=>`<button class="tool" data-key="${key}" title="${label}" aria-label="${label}">${icon(symbol)}</button>`

export function makeHud(game:Game,mobile:boolean){
  get('stage').classList.toggle('touch',mobile)
  get('hud').innerHTML=hudShell({
    task:`<button id="quest" class="hud-task"><i>${icon('flag',26)}</i>
      <div><strong></strong><small></small><small id="rideInfo" aria-live="polite" hidden></small></div></button>`,
    timeControl:`<button data-key="t" id="period"></button>`,
    scoreLabel:'已到访的之江站点',
    photo:'data-key="p"',pause:'data-key="escape"',
    map:{button:'id="minimap"',canvas:'mini',caption:'id="location" data-key="m"',
      credit:'<a id="osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a>'},
    scene:'<div id="keys"></div>',
    interactions:`<div class="hud-context">
      <div id="indoor" hidden><button id="toDesk" data-key="g"></button><button data-key="b">出楼</button></div>
      <button id="action" hidden><kbd></kbd><span></span></button>
    </div>`,
    drive:`<div id="drive" hidden><div class="gauge"><span class="vehicle-name"></span>
      <span class="speed"><strong id="speed">0</strong><i>KM/H</i></span></div></div>`,
    stick:'<div class="hud-stick" id="stick"><span></span></div>',
    actions:`<button id="jump" class="touch-btn jump">${icon('jump')}<span>跳</span></button>
      <button id="dash" class="touch-btn sprint" aria-pressed="false">${icon('bolt')}<span>跑</span></button>
      <button id="fp" class="touch-btn">${icon('eye')}<span>视角</span></button>`,
    shortcuts:`<div id="viewBar" role="group" aria-label="镜头">
      ${tool('1','walk','跟随')}${tool('2','eye','第一人称')}${tool('3','bird','俯瞰')}
      </div>${tool('m','map','地图')}${tool('n','book','手记')}${tool('c','wardrobe','角色')}
      ${tool('h','help','帮助')}<button id="fullscreen" class="tool" title="全屏" aria-label="全屏">${icon('full')}</button>`,
  })
  const badge=get('quest'),hint=badge.querySelector('small')!,clock=get('clock')
  const time=get('period'),score=get('score')
  let phase=-1
  return function readout(hour:number){
    updateClock(clock,hour)
    const i=game.journal.time,count=String(game.journal.visited.length)
    if(score.textContent!==count)score.textContent=count
    if(i!==phase){
      phase=i
      time.innerHTML=icon(['sun','sunset','moon'][i],16)+'<span>'+times[i]+'</span>'
      time.title=times[i]+' · 点击切换时段，T 打开设置'
      time.setAttribute('aria-label',time.title)
    }
    hint.hidden=!!game.tour
    const text=game.checkpoint>=0?'穿过金色路标':
      game.room?game.floors?'点此换层':'点此出楼':game.goal?'点此查看路线':keyLabel('missions')+' 手记　·　M 校园地图'
    if(hint.textContent!==text)hint.textContent=text
  }
}
