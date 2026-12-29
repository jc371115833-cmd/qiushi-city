import {LunchRound,LUNCH_LIMIT,LUNCH_TARGET,dishes} from '../../activities/dining/lunch'
import {icon} from '../../../../../ui/icons'
import {btn,el,update} from '../ui'
import {type Game} from '../../game'

const foodArt=[
  '<g stroke="#87392a" stroke-width="1.8" stroke-linejoin="round">'+
  [[18,31,-11],[34,17,14],[45,35,-8],[29,42,6]].map(([u,v,a])=>`<g transform="translate(${u} ${v}) rotate(${a})"><rect x="-11" y="-6" width="21" height="15" rx="4" fill="#c65335"/><rect x="-10" y="-4" width="19" height="6" rx="1" fill="#f6ad67" stroke="none"/><rect x="-11" y="-10" width="21" height="10" rx="3" fill="#933423"/><path d="M-8 -7H0" stroke="#f7974a" stroke-linecap="round"/></g>`).join('')+'</g><path d="M18 27L28 22M40 32l6-2m-17 8 3-3" stroke="#63ac49" stroke-width="3"/>',
  '<path d="M11 21Q9 9 26 11Q40 3 46 14Q59 17 55 30C61 41 52 55 40 53Q25 57 19 47C6 45 4 30 11 21" fill="#d48635"/><path d="M12 21Q10 10 26 12Q40 4 46 15Q58 18 54 30C60 41 51 53 40 51Q25 55 20 46C9 44 5 30 12 21" fill="#fffbe7"/><circle cx="33" cy="29" r="13" fill="#ffb417"/><path d="M24 27a9 9 0 0 1 8-7" fill="none" stroke="#ffeb87" stroke-width="4" stroke-linecap="round"/>',
  [0,1,2,3,4].map((n)=>`<g transform="rotate(${n*30-65} 30 48)"><path fill="${['#23874c','#5cb438','#318031','#5faa35','#33803c'][n]}" d="M22 24C9 5 27-1 33 8Q49 5 43 23T35 41H26Z"/><path d="M26 46L31 13L35 46Q32 53 26 46" fill="#d2ef84"/></g>`).join('')+'<path d="M18 44L43 43" stroke="#8dc34a" stroke-width="4"/>',
  '<path d="M16 17h33l-5 38H20Z" fill="#ffc831" stroke="#e3f2ef" stroke-width="4"/><path d="M20 27h25l-3 26H23Z" fill="#ff8f21"/><path d="M27 12l3 30" stroke="#ffdda7" stroke-width="3"/><path d="M36 34l4-26h12" stroke="#ee553c" fill="none" stroke-width="4"/><circle cx="16" cy="15" r="11" fill="#ffd42a" stroke="#e88421" stroke-width="2"/><path d="M16 5V25M7 10l18 10M7 19l17-9" stroke="#fff4be" stroke-width="2"/>'
]
const art=(i:number)=>`<svg class="food-icon" viewBox="0 0 64 64" aria-hidden="true">${foodArt[i]}</svg>`
const tile=(idx:number,done=false,active=false)=>`<span class="food-slot ${done?'served':active?'due':''}">${art(idx)}<small>${dishes[idx]}</small>${done?icon('check',28):''}</span>`
export class LunchPanel{
  round=new LunchRound()
  private last=0
  private best=false
  private unlocked=false
  private touch=false
  constructor(private g:Game){}
  reset(touch:boolean){
    this.round=new LunchRound();this.touch=touch
  }
  html(){
    const r=this.round,g=this.g
    const head=`<div class="food-head"><span>${icon('bowl',20)} 玉泉二食堂　 /　02</span><button data-act="back" aria-label="离开餐台">${icon('close',22)}</button></div>`
    const controls=`<div class="kitchen-keys">${dishes.map((name,i)=>`<button data-act="dish.${i}">${art(i)}<span>${this.touch?'':`<kbd>${i+1}</kbd>`}${name}</span></button>`).join('')}</div>`
    if(r.mode==='intro')return head+`<section class="food-intro"><h2>阿姨，请别手抖！</h2>
      <p>临时顶班 ${LUNCH_LIMIT} 秒。按小票从左到右配齐菜，${this.touch?'点下方对应的菜品':'按数字键 1 – 4 或点击菜品'}。打错一次扣 1.5 秒。</p>
      <div class="food-sample">${[0,1,2,3].map(k=>tile(k)).join('')}</div>
      <p class="food-record">${g.journal.lunchBest>=LUNCH_TARGET?'已解锁扩音铃':'完成 '+LUNCH_TARGET+' 份解锁扩音铃'}　·　最高 ${g.journal.lunchBest} 份</p>
      <div class="button-row">${btn('lunchStart','开饭','play','primary')}${btn('back','稍后再来')}</div></section>`
    if(r.mode==='score')return head+`<section class="food-intro">
      <h2>${r.served>=12?'食堂新晋掌勺人':r.served>=5?'窗口好评如潮':'今天的菜打完啦'}</h2>
      <div class="food-count"><b>${r.served}</b> 份　${this.best?'个人新纪录':'最高 '+g.journal.lunchBest+' 份'}</div>
      <p>连续配对 ${r.bestStreak} 份　·　打错 ${r.missed} 次　·　+${r.prize} 灵感</p>
      <p class="food-record">${g.journal.lunchBest>=LUNCH_TARGET?(this.unlocked?'扩音铃已解锁！':'扩音铃　')+'自由探索时鸣笛，震飞附近的路锥和纸箱。':'完成 5 份就能解锁扩音铃。'}</p>
      <div class="button-row">${btn('back','回校园','check','primary')}${btn('lunchStart','再来一次','retry')}</div></section>`
    return head+`<div class="serve-game"><div class="kitchen-meta"><span id="served"></span><b id="lunch-secs"></b></div>
      <div class="lunch-time"><i id="lunch-bar"></i></div><div id="tickets"></div>${controls}
      <small class="next-help">按顺序配餐，打错一次扣 1.5 秒</small></div>`
  }
  start(){
    this.round.start(Date.now()&0x7fffffff);this.last=performance.now()
    this.g.sfx('ring')
  }
  order(){
    const r=this.round
    if(r.mode!=='serve')return
    update(el('tickets'),`<div class="food-sample">${r.tickets[0].map((k,i)=>tile(k,i<r.slot,i===r.slot)).join('')}</div>
      <div class="food-next"><small>下一份</small>${r.tickets[1].map(art).join('')}</div>`)
    update(el('served'),`已送出 <b>${r.served}</b> 份　<span>${r.streak>1?'连对 '+r.streak+' 份':''}</span>`)
  }
  add(k:number){
    const hit=this.round.serve(k)
    if(hit==='ignore')return
    const mistake=hit==='mistake'
    this.g.sfx(mistake?'crash':hit==='next'?'ring':'pop',mistake?.4:.63)
    const anim=el('tickets')
    if(mistake)anim.animate([{transform:'translateX(-7px)',background:'#fc694a45'},{transform:'translateX(7px)'},{transform:'none'}],{duration:284})
    else if(hit==='next')anim.animate([{transform:'translateX(18px)',opacity:.27},{transform:'none',opacity:1}],{duration:172})
    this.order()
  }
  tick(now:number,background:boolean){
    const r=this.round,g=this.g
    if(r.mode!=='serve')return
    const dt=background?0:Math.max(0,(now-this.last)*.001)
    this.last=now
    if(!r.tick(dt)){
      const b=el('lunch-bar')
      b.style.transform='scaleX('+r.remaining/LUNCH_LIMIT+')'
      b.style.background=r.remaining<6?'#fd835c':'#ffda45'
      update(el('lunch-secs'),r.remaining.toFixed(1)+' s')
      return
    }
    const old=g.journal.lunchBest
    this.best=r.served>old;this.unlocked=old<LUNCH_TARGET&&r.served>=LUNCH_TARGET
    if(this.unlocked)g.soundwave=true
    g.journal.score+=r.prize
    g.journal.lunchBest=Math.max(old,r.served)
    g.sfx(r.served>=LUNCH_TARGET?'success':'bell')
    g.save()
    el('panel-root').innerHTML=this.html()
  }
}
