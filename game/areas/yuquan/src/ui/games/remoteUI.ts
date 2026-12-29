import type {RadioClub} from '../../activities/remote/remote'
import type {RCRun} from '../../activities/remote/rcRun'
import {courses,lapTime,medals,rcGrade,type Circuit,type RCCourse} from '../../activities/remote/rcCourse'
import {icon} from '../../../../../ui/icons'
import {btn,el,update} from '../ui'
import {pad} from '../../format'
import {dist,heading,wrap,type V2} from '../../math'

const tool=(action:string,label:string,symbol:string)=>`<button data-act="${action}" aria-label="${label}" title="${label}">${icon(symbol,18)}</button>`
const key=(key:string,name:string)=>`<button data-key="${key}">${name}</button>`
export const remoteMarkup=`<section class="layer" id="rc" hidden>
  <div id="rc-choice"></div>
  <div id="rc-live">
    <div id="rc-time"><div id="rc-which"></div><div><strong id="rc-watch"></strong><small id="rc-index"></small></div>
      <i><b id="rc-line"></b></i></div>
    <canvas id="rc-map" width="412" height="259"></canvas>
    <div id="rc-nav"><svg width="27" height="27" viewBox="0 0 28 28"><path fill="currentColor" d="m14 1 11 22-11-5-11 5z"/></svg><div><b id="rc-next"></b><small id="rc-distance"></small></div></div>
    <div id="rc-tools">${tool('reset','回到上道门 R','retry')}${tool('perspective','高低视角 C','eye')}${tool('rcPause','暂停 Esc','pause')}</div>
    <div id="rc-signal"></div>
    <div id="rc-clockface"><strong id="rc-kmh"></strong><b>km/h</b><span>${icon('bolt',12)}<i><b id="rc-charge"></b></i></span></div>
    <div id="rc-buttons">${key('KeyQ','甩尾')}${key('Space','跳跃')}${key('ShiftLeft',icon('bolt',20)+'加速')}</div>
    <div id="rc-keys"><b>W S</b> 进退 <b>A D</b> 方向 <b>Shift</b> 加速 <b>Q</b> 甩尾 <b>空格</b> 跳跃 <b>R</b> 复位 <b>E</b> 收车</div>
  </div>
</section>`
function project(t:RCCourse){
  const pts=[t.start,...t.gates]
  const xs=pts.map(v=>v.x),zs=pts.map(v=>v.z)
  const a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...zs),d=Math.max(...zs)
  const cx=(a+b)/2,cz=(c+d)/2
  return {pts,cx,cz,w:b-a,h:d-c}
}
const plans={island:project(courses.island),garage:project(courses.garage)}
export const routePlan=(t:RCCourse)=>plans[t.id]
function miniTrack(r:RCRun){
  const map=el<HTMLCanvasElement>('rc-map')
  const c=map.getContext('2d')!,t=r.track!
  const {pts,cx,cz,w,h}=routePlan(t)
  const scale=Math.min(347/w,190/h)
  c.clearRect(0,0,map.width,map.height)
  c.save();c.translate(206,129)
  const point=(v:V2)=>[(v.x-cx)*scale,(v.z-cz)*scale] as const
  c.lineJoin='round';c.lineCap='round'
  for(const [width,color,n] of [[23,'#0b232c',pts.length],[12,'#6e838a',pts.length],[10,'#61efce',r.index+1]] as const){
    c.beginPath()
    for(let i=0;i<n;i++)c.lineTo(...point(pts[i]))
    c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  for(let i=0;i<t.gates.length;i++){
    const p=t.gates[i]
    c.beginPath();c.arc(...point(p),i===r.index?10:4,0,Math.PI*2)
    c.fillStyle=i===r.index?'#ffc337':i===t.gates.length-1?'#ff6632':'#d5eeef';c.fill()
  }
  const ghost=r.ghost
  if(ghost){c.beginPath();c.arc(...point(ghost),7,0,Math.PI*2);c.fillStyle='#20bedc';c.fill()}
  const [x,z]=point(r.car)
  c.translate(Math.min(192,Math.max(-192,x)),Math.min(115,Math.max(-115,z)))
  c.rotate(r.car.yaw);c.fillStyle='#fff';c.strokeStyle='#102832';c.lineWidth=5
  c.beginPath();c.moveTo(0,-19);c.lineTo(-13,14);c.lineTo(0,8);c.lineTo(13,14);c.closePath();c.stroke();c.fill()
  c.restore()
}
function courseButton(g:RadioClub,id:Circuit){
  const t=courses[id],time=g.best(id)
  return `<button class="rc-option" data-act="rcRun.${id}">
    <i>${id==='island'?'01':'02'}</i><span><b>${t.title}</b><small>${t.subtitle}</small></span>
    <div>${time?medals[rcGrade(t,time)]:Math.round(t.length)+' m'}<small>${time?lapTime(time):t.gates.length+' 道门'}</small></div>
  </button>`
}
const assist=(g:RadioClub)=>`<button class="rc-assist" aria-pressed="${g.assist}" data-act="rcAssist"><i></i>方向辅助${g.assist?'开':'关'}</button>`
const mast=`<div class="rc-mast"><i></i>玉泉 · 遥控车社 <small>10</small></div>`
function pick(g:RadioClub,touch:boolean){
  return `${mast}<h2>小车大作业</h2>
  <p>${g.points?'跑过的赛道会留下最快圈的蓝色影子。':'跑完任意一条赛道，就能在装备里随时放车。'}</p>
  ${courseButton(g,'island')}${courseButton(g,'garage')}
  <button class="rc-option" data-act="rcRun.free"><i>03</i><span><b>自由试车</b><small>从脚边出发，满校园找乐子</small></span>${icon('gamepad',23)}</button>
  <div class="rc-actions">${assist(g)}<button data-act="rcLeave">收车离开</button></div>
  <p class="rc-note">${g.error||(g.assist?(touch?'摇杆向上保持，左右推可接管方向。':'按住 W 自动转向，A 和 D 可随时接管。'):(touch?'用左下角摇杆控制前进、后退和转向。':'W S 进退，A D 转向。'))}</p>`
}
function result(g:RadioClub,r:RCRun){
  const t=r.track!,prize=r.reward
  return `${mast}<h2>${r.rank?medals[r.rank]+' · '+t.title:'计时结束'}</h2>
    <div class="rc-record">${lapTime(r.time)}${r.record?'<small>个人最佳</small>':''}</div>
    <p>${r.rank?('到达终点  +'+prize+' 灵感'+(g.points===1&&!r.best?'　已解锁随身遥控车':'')):'超过计时范围，本次不保存成绩。'}</p>
    <div class="rc-stats"><span>最高时速<b>${Math.round(r.car.peak*3.6)} km/h</b></span><span>腾空<b>${r.car.jumps} 次</b></span><span>复位加时<b>${r.resets*1.5} s</b></span></div>
    <p>金牌 ${t.gold.toFixed(2)} s　银牌 ${t.silver.toFixed(2)} s</p>
    <div class="rc-actions">${btn('rcAgain','再跑一圈','retry','primary')}${btn('rcSelect','换赛道','flag')}</div>
    <div class="rc-actions">${r.rank?btn('rcCard','保存成绩图','camera'):''}${btn('rcLeave','收车离开')}</div>`
}
function paused(g:RadioClub,r:RCRun){
  return `${mast}<h2>稍作停靠</h2>
    <p>${r.track?r.track.title+'　'+lapTime(r.time):'自由试车　已跑 '+Math.round(r.car.distance)+' 米'}</p>
    <div class="rc-actions">${btn('rcPause','继续驾驶','play','primary')}${btn('rcAgain','重新开始','retry')}</div>
    <div class="rc-actions">${btn('rcSelect','换赛道','flag')}${btn('rcLeave','收车离开','close')}</div>
    <div class="rc-actions">${assist(g)}</div>
    <p>${r.track?'按 R 回到上道门，每次加时 1.5 秒。':'按 R 召回小车，C 切换视角。'}</p>`
}
export class RemoteUI{
  private root=el('rc')
  private panel=el('rc-choice')
  private hands=el('stick')
  private live=el('rc-live')
  private text=''
  private arrow=el('rc-nav').querySelector('svg')!
  sync(g:RadioClub,touch:boolean){
    const r=g.run,driving=r&&!r.end&&!r.paused
    this.root.hidden=!g.open
    const parent=driving?this.live:el('touch')
    if(this.hands.parentElement!==parent)parent.prepend(this.hands)
    if(!g.open)return
    this.live.hidden=!driving;this.panel.hidden=!!driving
    this.root.classList.toggle('picker',!driving)
    if(!r||r.end||r.paused){
      const html=r?r.end?result(g,r):paused(g,r):pick(g,touch)
      if(this.text!==html){this.text=html;update(this.panel,html);this.panel.scrollTop=0}
      return
    }
    const t=r.track,c=r.car,p=r.gate
    el('rc-watch').textContent=t?lapTime(r.time||.001):Math.floor(c.distance)+' m'
    el('rc-which').textContent=t?.title??'自由试车'
    el('rc-index').textContent=t?pad(r.index)+' / '+pad(t.gates.length):c.jumps+' 次跳跃'
    el('rc-line').style.transform='scaleX('+r.progress+')'
    el('rc-kmh').textContent=String(Math.round(Math.abs(c.speed)*3.6))
    el('rc-charge').style.transform='scaleX('+c.boost*.01+')'
    el('rc-clockface').classList.toggle('powered',c.boosting)
    el('rc-map').hidden=!t;el('rc-nav').hidden=!p
    if(t&&p){
      miniTrack(r)
      el('rc-next').textContent=p.name
      el('rc-distance').textContent=pad(r.index+1)+'　'+Math.ceil(dist(c,p))+' m'
      this.arrow.style.transform=`rotate(${wrap(heading(c,p)-c.yaw)}rad)`
    }
    const signal=r.countdown?String(Math.ceil(r.countdown)):r.pulse?r.hint:r.elapsed<1.091?'出发':t&&dist(c,p!)>24?'点右上角复位或按 R 回到上一门':''
    el('rc-signal').textContent=signal
    el('rc-signal').classList.toggle('count',r.countdown>0)
  }
}

export function remoteCommand(rc:RadioClub,name:string,save:(r:RCRun)=>void){
  const r=rc.run
  if(name==='rcLeave'||name==='interact'||name==='mount'||name==='escape'&&!r)rc.leave()
  else if(name==='rcAssist')rc.assist=!rc.assist
  else if(name==='rcSelect')rc.select()
  else if(name==='rcCard'&&r?.end&&r.rank)save(r)
  else if(name==='rcRun.island'||name==='enter'&&!r)rc.start('island')
  else if(name==='rcRun.garage')rc.start('garage')
  else if(name==='rcRun.free')rc.start('free')
  else if(r){
    if(name==='rcAgain'||r.end&&name==='enter')rc.start(r.mode)
    else if(name==='escape'&&r.end)rc.select()
    else if(['escape','pause','rcPause'].includes(name)||name==='enter'&&r.paused)rc.pause(!r.paused)
    else if(name==='reset')r.recall()
    else if(name==='perspective')r.high=!r.high
  }
}
