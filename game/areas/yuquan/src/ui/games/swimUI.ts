import {events,heatNames,poolTime,type SwimMeet,type SwimTimes} from '../../activities/sports/swim'
import type {Game} from '../../game'
import {btn,el,update} from '../ui'
import {icon} from '../../../../../ui/icons'

const waves=`<svg viewBox="0 0 65 19" width="65" fill="none" stroke="currentColor" stroke-width="3.5">
  <path d="M1 6q8-7 16 0t16 0 16 0 15 0M1 14q8-7 16 0t16 0 16 0 15 0"/></svg>`
const mast=`<div class="swim-mast">${waves} 玉泉校区　/　自由泳</div>`
export const swimMarkup=`<section id="swim" class="layer" hidden>
  <div id="swim-intro" class="swim-sheet">
    ${mast}<h2>七舍浪花杯</h2>
    <div id="swim-events"></div>
    <p id="swim-hint"></p>
    <div class="swim-actions"><button data-act="swimFree">${icon('swimmer',20)}随便游</button>
      <button data-act="swimGo" class="swim-go">${icon('play',19)}比赛 <kbd>空格</kbd></button></div>
  </div>
  <div id="swim-controls">
    <button class="tool" data-act="swimView" aria-label="切换视角" title="切换视角（C）">${icon('camera',20)}</button>
    <button class="tool" data-act="swimPause" aria-label="暂停" title="暂停（P）">${icon('pause',17)}</button>
    <button class="tool" data-act="swimLeave" aria-label="离开泳池" title="离开泳池（Esc）">${icon('close',20)}</button>
  </div>
  <div id="swim-free" hidden>
    <div class="swim-log">${icon('swimmer',24)}<div><b id="swim-meters"></b><small id="swim-roam"></small></div></div>
    <div class="swim-steer">
      <button data-key="KeyA" aria-label="左转"><kbd>A</kbd>左转</button>
      <button data-key="KeyD" aria-label="右转">右转<kbd>D</kbd></button>
    </div>
    <div class="swim-kick">
      <button data-key="KeyS">下潜<kbd>S</kbd></button>
      <button data-key="Space" class="swim-go">划水<kbd>空格</kbd></button>
    </div>
  </div>
  <div id="swim-score">
    <span id="swim-place"></span>
    <div class="swim-times"><div><b id="swim-clock">0.00</b> 秒</div><span id="swim-distance"></span></div>
    <div id="swim-lanes">${[3,4,5].map(i=>`<i><b id="swim-lane-${i}"></b></i>`).join('')}</div>
  </div>
  <strong id="swim-count"></strong>
  <div id="swim-effort">
    <div class="swim-pace">
      <div class="swim-call"><b id="swim-feedback"></b><strong id="swim-chain"></strong></div>
      <div class="swim-track"><i id="swim-zone"></i><b id="swim-dot"></b></div>
    </div>
    <button id="swim-stroke" data-key="Space"><kbd>空格</kbd> 划水 ${waves}</button>
  </div>
  <div id="swim-stop" hidden><div>${waves}<h2>比赛暂停</h2>${btn('swimLeave','离开泳池','close')}${btn('swimPause','继续比赛','play','primary')}</div></div>
  <div id="swim-end" class="swim-sheet" hidden></div>
</section>`

const calls={perfect:'完美！',good:'好节奏',early:'早了半拍',late:'晚了半拍'}
function result(r:SwimMeet,best:number){
  const title=r.finished?r.rank===1?'率先触壁！':'第 '+r.rank+' 名':'时间到'
  const stamp=r.record?'刷新个人纪录':r.finished?'个人最佳　'+poolTime(best):'限时 '+r.info.limit+' 秒'
  return `${mast}<h2>${title}</h2>
    <div class="swim-result"><b>${r.finished?r.time.toFixed(2):r.distance.toFixed(1)}</b>
    ${r.finished?'秒':'米'}<small>${stamp}</small></div>
    <div class="swim-summary"><b>${r.info.title}　${r.pool.length} 米</b>${r.paid?'　+'+r.paid+' 灵感':''}
    <p>${r.finished?`完美 ${r.perfect} 次　·　最长连击 ${r.longest} 次`:'试试长按划水，先游完全程。'}</p></div>
    <div class="swim-retry">${btn('swimSelect','换泳池')}${r.finished?btn('swimSave','成绩卡','camera'):''}${btn('swimAgain','再游一场','play','primary')}</div>`
}
export class SwimUI {
  private root=el('swim')
  private last:SwimMeet|null=null
  private launch=el('swim-stroke')
  private dot=el('swim-dot')
  private lanes=[3,4,5].map(i=>el('swim-lane-'+i))
  sync(r:SwimMeet|null,times:SwimTimes){
    this.root.hidden=!r
    if(!r){this.last=null;return}
    const select=r.phase==='select',race=!select&&!r.end&&!r.free
    if(r!==this.last||r.phase!==this.root.dataset.phase){
      this.root.dataset.phase=r.phase
      this.last=r
      el('swim-intro').hidden=!select
      el('swim-score').hidden=!race
      el('swim-free').hidden=!r.free
      const leave=this.root.querySelector<HTMLButtonElement>('#swim-controls [data-act=swimLeave]')!
      update(leave,r.free?'上岸<kbd>E</kbd>':icon('close',20))
      leave.setAttribute('aria-label',r.free?'上岸':'离开泳池')
      update(el('swim-stop').querySelector('h2')!,r.free?'游泳暂停':'比赛暂停')
      el('swim-end').hidden=!r.end
      if(select){
        update(el('swim-events'),heatNames.map((k,i)=>{
          const e=events[k]
          return `<button data-act="swimPool.${i}" aria-pressed="${k===r.heat}"><div><strong>${e.basin.length}</strong> 米　${e.title}</div>
            <small>${times[k]?'最佳 '+poolTime(times[k]):i?'水中出发 · 轻松练习':'跳台出发 · 竞速'}</small></button>`
        }).join(''))
        update(el('swim-hint'),`你在 <b>4 道</b>，戴黄帽。长按划水可匀速前进。<br>白点进入绿区时点按，连击加速超越对手。`)
      }
      if(r.end)update(el('swim-end'),result(r,times[r.heat]))
      el('swim-zone').style.width=136*r.info.window+'%'
    }
    el('swim-stop').hidden=!r.paused
    el('swim-controls').hidden=r.paused
    el('swim-effort').hidden=!race||r.paused
    if(r.free){
      const f=r.free
      update(el('swim-meters'),f.distance.toFixed(1)+' 米')
      update(el('swim-roam'),f.turn?'触壁转身':f.dive>.21?'潜过浮线':f.speed>.7?r.info.title:'按住划水前进')
      return
    }
    if(!race)return
    const count=r.countdown>0?String(Math.min(3,Math.ceil(r.countdown/.8))):''
    update(el('swim-count'),count)
    update(el('swim-clock'),r.time.toFixed(2))
    update(el('swim-place'),`<b>${r.rank}</b> / 3`)
    update(el('swim-distance'),`${r.distance.toFixed(1)} / ${r.pool.length} 米`)
    for(let i=0;i<3;i++){
      const d=i===1?r.distance:r.rival(i===0?0:1)
      this.lanes[i].style.transform=`scaleX(${d/r.pool.length})`
    }
    this.dot.style.left=Math.min(99,27+r.next*68)+'%'
    this.root.classList.toggle('on-beat',r.sweet)
    this.root.classList.toggle('hit',r.flash>.087&&r.chain>0)
    const pressing=this.launch.classList.contains('held')||r.held
    const message=r.countdown?'各就位 · 黄帽 4 道':r.elapsed<r.info.launch?'准备划水':
      r.feedback&&r.flash>0?calls[r.feedback]:pressing?'匀速划水 · 松开后可踩点':
        r.speed<.376?'长按划水也能游完全程':'白点进绿区时点按'
    update(el('swim-feedback'),message)
    update(el('swim-chain'),r.chain>1?'× '+r.chain:'')
  }
}

export function swimCommand(g:Game,name:string,clear:()=>void){
  const r=g.swim
  if(!r)return
  if(['escape','swimLeave','interact'].includes(name))g.leaveSwim()
  else if(name==='swimPause'||name==='photo'||name==='enter'&&r.paused){
    clear();r.pause(!r.paused)
  }else if(r.paused)return
  else if(name==='swimView'||name==='perspective')r.sideView=!r.sideView
  else if(r.phase==='select'){
    if(name==='swimFree'){clear();r.roam()}
    else if(name==='enter'||name==='swimGo')r.start()
    else if(name.startsWith('swimPool.'))g.beginSwim(Number(name.slice(9)))
  }else if(r.end&&['enter','swimAgain','swimSelect'].includes(name)){
    if(g.beginSwim(heatNames.indexOf(r.heat))&&name!=='swimSelect'){
      g.swim!.sideView=r.sideView
      g.swim!.start()
    }
  }
}
