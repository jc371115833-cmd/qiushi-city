import {type Climb,centre,ribbon,climbs,isClimb} from '../../activities/sports/cycling'
import {clamp,max} from '../../math'
import type {ClimbScore} from '../../activities/sports/cycling'
import {icon} from '../icons'
export function pacePanel(r:Climb,touch:boolean){
  if(r.missed)return `<div class="pace-card lost"><b>漏过旗门</b><strong>${touch?'点右上角重置':'按 R 返回上一道'}</strong></div>`
  const flag=r.next,dir=flag.side<0?'左':flag.side>0?'右':''
  const action=touch?'点车铃':'按 Q'
  const info=r.rung?'加速！':r.ready?action:dir?'靠'+dir:'准备响铃'
  const gap=Math.ceil(max(0,r.distance-centre))
  const k=Math.round(clamp(1-r.distance/(ribbon*2))*100)
  const delta=r.split
  const split=delta!==undefined&&r.delay>0?`<em class="${delta<=0?'faster':'slower'}">第 ${r.index} 段　${delta<=0?'领先':'落后'} ${Math.abs(delta).toFixed(2)} s</em>`:''
  const flash=r.flash&&r.note?`<em>${r.note}${r.streak>=2&&(r.rung||r.delay>1.12)?' × '+r.streak:''}</em>`:''
  return `<div class="pace-card ${r.ready?'ready':''} ${r.precise?'precise':''}">
    <i>${r.rung?icon('check',19):dir&&!r.ready?flag.side<0?'←':'→':icon('bell',20)}</i><b>${info}</b>
    <span class="beat-zone"><u></u><s style="left:${k}%"></s></span>
    <strong>${r.rung?'✓':r.precise?'现在':gap+' m'}</strong>
    ${flash||split}
  </div>`
}
export function bikeInfo(id:string){
  if(!isClimb(id))return ''
  const c=climbs[id]
  return `<p class="bike-info">${c.length} 米 · 爬升 ${c.height.toFixed(1)} 米　金 ${c.gold} 秒 / 银 ${c.silver} 秒</p>`
}
export function cycleResult(r:ClimbScore,time:number,win:boolean){
  const c=climbs[r.id],delta=r.previous===undefined?null:time-r.previous
  const record=win&&delta!==null?(delta<0?'快了 ':'慢了 ')+Math.abs(delta).toFixed(2)+' 秒':''
  const target=time<=c.gold?'金牌达成':time<=c.silver?'金牌 '+c.gold+' 秒':'银牌 '+c.silver+' 秒'
  return `<div class="roll-score"><span>响铃 <b>${r.hits} / ${c.flags.length}</b></span><span>精准 <b>${r.perfects}</b></span><span>最多连响 <b>${r.streak}</b></span></div>
    ${win?`<p class="bike-info">${target} · ${record||'极速 '+r.peak.toFixed(1)+' km/h'}</p>`:''}`
}
