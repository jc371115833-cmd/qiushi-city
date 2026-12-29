import {EagleRound,EAGLE_TARGET,EAGLE_TIME} from '../../activities/study/eagle'
import {icon} from '../../../../../ui/icons'
import {el,update} from '../ui'
import type {Game} from '../../game'

const arrows=['↑','→','↓','←'],words=['上','右','下','左']
const face=(d:number,active=false)=>`<span class="eye-cell${active?' lit':''}"><svg viewBox="0 0 5 5" aria-hidden="true" style="transform:rotate(${(d-1)*90}deg)"><path fill="currentColor" d="M0 0H5V1H1V2H5V3H1V4H5V5H0Z"/></svg></span>`
export class EaglePanel{
  round=new EagleRound()
  private last=0
  private old=0
  private touch=false
  constructor(private g:Game){}
  reset(touch:boolean){
    this.touch=touch;this.round=new EagleRound()
    this.old=this.g.journal.eagleBest
  }
  start(){
    if(this.round.mode==='run')return
    this.old=this.g.journal.eagleBest
    this.round.start(Date.now()&0x7fffffff)
    this.last=performance.now()
    this.g.sfx('ring',.59)
  }
  html(){
    const r=this.round,best=this.g.journal.eagleBest
    const head=`<div class="eye-head"><b>${icon('eye',23)} 玉泉校医院</b><span>反应挑战</span><button data-act="back" aria-label="离开挑战">${icon('close',22)}</button></div>`
    if(r.mode==='run'){
      return head+`<section class="eye-run">
        <div class="eye-stats"><span>答对 <b id="eye-score">0</b> / ${EAGLE_TARGET}</span><span id="eye-chain"></span><strong id="eye-time">${EAGLE_TIME}.0 s</strong></div>
        <div class="eye-track"><i id="eye-line"></i></div>
        <div class="eye-board"><div id="eye-grid">${this.chart()}</div>
        <div class="eye-controls"><b>黄色图案的开口朝哪？</b><div class="eye-pad">
        ${arrows.map((a,i)=>`<button data-act="orient.${i}" aria-label="${words[i]}">${a}</button>`).join('')}
        <span>${icon('eye',23)}</span></div>
        <small>${this.touch?'点箭头':'WASD 或方向键'}　·　错一次扣 1.25 秒</small></div></div>
      </section>`
    }
    const intro=r.mode==='intro',win=r.right>=EAGLE_TARGET,first=this.old<EAGLE_TARGET&&win
    const title=intro?'求是鹰眼':first?'解锁 200 mm 长焦':r.right>this.old?'个人新纪录':win?'鹰眼上线':'下次一定看准'
    const desc=intro?`${EAGLE_TIME} 秒内，找出黄框里的图案，${this.touch?'点箭头':'用 WASD 或方向键'}指出开口方向。答错一次扣 1.25 秒。`:
      `最高连对 ${r.longest} 次　·　失误 ${r.wrong} 次　·　+${r.prize} 灵感`
    const tip=best>=EAGLE_TARGET?'在玉泉相机点 ＋，从草坪拍到图书馆红顶。':'答对 '+EAGLE_TARGET+' 次，给玉泉相机加一支 200 mm 长焦。'
    const body=intro?`<div class="eye-demo">${[0,3,1,2].map((d,i)=>face(d,i===2)).join('')}<b>选 →</b></div>`:
      `<div class="eye-result"><strong>${r.right}</strong> 次正确<span>目标 ${EAGLE_TARGET} 次</span></div>`
    return head+`<section class="eye-intro"><h2>${title}</h2>${body}<p>${desc}</p>
        <div class="eye-tip">${icon('camera',22)}<span>${tip}</span></div>
        <div class="eye-actions"><button data-act="${intro?'eyeStart':'back'}">${icon(intro?'play':'check',18)}${intro?'开始挑战':'回到校园'}</button>
        <button data-act="${intro?'back':'eyeStart'}">${intro?'稍后再来':'再来一次'}</button></div>
        <small>最高 ${best} 次　·　校园小游戏，不用于视力检测</small></section>`
  }
  private chart(){
    const r=this.round
    return r.faces.map((v,i)=>face(v,i===r.target)).join('')
  }
  point(dir:number){
    this.tick(performance.now(),document.hidden)
    if(document.hidden)return
    const r=this.round,result=r.answer(dir)
    if(result==='ignore')return
    const hit=result==='hit'
    this.g.sfx(hit?(r.streak&&r.streak%5===0?'ring':'pop'):'fail',hit?.43:.28)
    update(el('eye-grid'),this.chart())
    update(el('eye-score'),String(r.right))
    update(el('eye-chain'),hit?r.streak>1?'连对 '+r.streak+' 次':'答对啦':'−1.25 秒')
    el('eye-chain').classList.toggle('miss',!hit)
    if(!hit)el('eye-grid').animate([{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'none'}],180)
    this.tick(performance.now(),false)
  }
  tick(now:number,paused:boolean){
    const r=this.round
    if(r.mode!=='run')return
    const dt=paused?0:Math.max(0,now-this.last)*.001
    this.last=Math.max(this.last,now)
    if(r.tick(dt)){
      this.g.finishEagle(r)
      el('panel-root').innerHTML=this.html()
      return
    }
    const line=el('eye-line')
    line.style.transform='scaleX('+r.seconds/EAGLE_TIME+')'
    line.classList.toggle('urgent',r.seconds<4.95)
    update(el('eye-time'),r.seconds.toFixed(1)+' s')
  }
}
