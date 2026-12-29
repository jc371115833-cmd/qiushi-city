import {HOOPS_TARGET,SHOTS,type Hoops} from '../../activities/sports/hoops'
import {el,update,btn} from '../ui'
import {icon} from '../../../../../ui/icons'

export const courtMarkup=`<section id="court" class="layer" hidden>
  <div class="court-head"><div class="court-brand">${icon('basketball',26)}<div><b>课后七球</b><small id="court-best"></small></div></div>
    <div class="court-round"><div id="court-dots"></div><span id="court-location"></span></div>
    <div class="court-total"><b id="court-score">0</b><span>/ 20</span></div></div>
  <button class="court-leave" data-act="hoopsLeave">${icon('close',18)}<span>离开球场</span><kbd>Esc</kbd></button>
  <div class="court-footer">
    <div class="court-meter">
      <div id="court-status" aria-live="polite"></div>
      <div class="shot-line"><i id="court-zone"></i><b id="court-arrow"></b></div>
    </div>
    <button id="shoot-hoop" data-key="KeyQ"><kbd>Q</kbd><span>按住投篮</span>${icon('basketball',24)}</button>
  </div>
  <div id="court-finish" hidden></div>
</section>`
export class CourtUI {
  private top=el('court')
  private exit=el('court-finish')
  private signature=''
  private last:Hoops|null=null
  sync(r:Hoops|null,best:number){
    this.top.hidden=!r
    if(!r){this.last=null;return}
    const signature=[r.index,r.phase,r.feedback,r.score,best,r.results.length].join('-')
    if(this.last!==r||signature!==this.signature){
      this.last=r;this.signature=signature
      const shot=r.shot
      this.top.classList.toggle('finished',r.end)
      this.top.classList.toggle('waiting',r.waiting)
      this.top.classList.toggle('holding',r.phase==='charge')
      this.top.classList.toggle('goal',r.points>0)
      this.exit.hidden=!r.end
      const launch=el<HTMLButtonElement>('shoot-hoop')
      launch.disabled=!r.waiting
      update(launch.querySelector('span')!,r.phase==='charge'?'松手投出':r.waiting?'按住投篮':'出手了')
      update(el('court-score'),String(r.score))
      update(el('court-location'),(r.index+1)+' / 7　'+shot.name+'　<b>'+shot.value+' 分</b>')
      update(el('court-best'),best?'个人纪录 '+best+' 分':'13 分解锁弹簧鞋')
      update(el('court-dots'),SHOTS.map((_,i)=>{
        const n=r.results[i]??(i===r.index&&r.points?r.points:undefined)
        return `<i class="${n?'made':n===0?'miss':i===r.index?'up':''}">${n||(n===0?'×':'')}</i>`
      }).join(''))
      const zone=el('court-zone')
      zone.style.left=((shot.power-shot.width)*100)+'%'
      zone.style.width=(shot.width*200)+'%'
      const word=r.feedback?r.points?`<strong>+${r.points}</strong> ${r.feedback}`:r.feedback:
        r.waiting?'指针进入 <b>绿色区</b> 时松手':'投篮中…'
      update(el('court-status'),word)
      if(r.end){
        const verdict=r.score===20?'七投全中！':r.score>=HOOPS_TARGET?'今晚手感好':'再练两球'
        const earned=r.justUnlocked?'解锁弹簧鞋 · 起跳后再按一次跳跃':best<HOOPS_TARGET?'单局满 13 分，解锁二段跳':'弹簧鞋可在装备中切换'
        update(this.exit,`<div class="court-card">
          <small>${r.record?'✦　新的个人纪录':'课后七球　/　成绩单'}</small>
          <div class="court-figure"><b>${r.score}</b> / 20</div>
          <h2>${verdict}</h2><p>命中 ${r.results.filter(Boolean).length} 球　·　+${r.paid} 灵感</p>
          <div class="court-unlock">${earned}</div>
          <div>${btn('hoopsLeave','回校园','pin')}${btn('hoopsAgain','再来一局','retry','primary')}</div>
        </div>`)
      }
    }
    el('court-arrow').style.left=r.meter*100+'%'
    this.top.classList.toggle('sweet',r.perfect)
  }
}
