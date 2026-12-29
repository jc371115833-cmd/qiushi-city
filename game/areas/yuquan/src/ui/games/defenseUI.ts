import * as T from 'three'
import {viewport} from '../../../../../platform/viewport'
import {icon} from '../../../../../ui/icons'
import {btn,el,update} from '../ui'
import {pad} from '../../format'
import {clamp} from '../../math'
import {SX,SZ} from '../../world/buildings/scienceHall'
import {padY} from '../../world/grades'
import {type PaperDefense,passMark,seatLabel,questions} from '../../activities/study/defense'
import type {Controls} from '../../state'

export const defenseMarkup=`<section id="defense" class="layer" hidden>
  <div class="df-panel df-head">
    <i>${icon('plane',26)}</i><div><strong>纸飞机答辩</strong><div id="df-quiz"></div></div>
    <div class="df-score"><b id="df-number">0</b><small> / 100</small></div>
  </div>
  <button class="df-panel df-leave" data-act="paperLeave" aria-label="离开讲台">${icon('close',18)}<span>离开讲台</span><kbd>Esc</kbd></button>
  <div id="df-goal"></div>
  <div id="df-speech" aria-live="polite"></div>
  <div id="df-guide"></div>
  <div id="df-stick"><i></i><span>‹</span><span>›</span></div>
  <div class="df-panel" id="df-tips"></div>
  <button id="cast-plane" data-key="Space"><i></i><b></b></button>
  <div id="df-done" hidden></div>
</section>`
const vec=new T.Vector3()
function correction(r:PaperDefense){
  const {x,y}=r.guidance
  const h=x>.38?'右':x<-.38?'左':'',v=y>.38?'上':y<-.38?'下':''
  if(!h&&!v)return `<strong class="trim">${icon('check',20)} 松手滑行</strong>`
  const angle=Math.round(Math.atan2(y,x)*180/Math.PI)
  return `<strong><i style="transform:rotate(${-angle}deg)">→</i> 向${h}${v}微调</strong>`
}
export class DefenseUI{
  private el=el('defense')
  private stick=el('df-stick')
  private button=el('cast-plane')
  private meter=this.button.querySelector('i')!
  private thumb=this.stick.querySelector('i')!
  private stickId=-1
  private x=0
  private y=0
  private signature=''
  private last:PaperDefense|null=null
  constructor(){
    const move=(e:PointerEvent)=>{
      if(e.pointerId!==this.stickId)return
      const box=viewport.box(this.stick),point=viewport.point(e)
      const x=(point.x-box.left-box.width/2)/(box.width*.339),y=(point.y-box.top-box.height/2)/(box.height*.339)
      const n=Math.max(1,Math.hypot(x,y))
      this.x=x/n;this.y=-y/n
      this.thumb.style.transform=`translate(${this.x*box.width*.312}px,${-this.y*box.height*.312}px)`
    }
    this.stick.addEventListener('pointerdown',e=>{
      if(this.stickId>=0)return
      e.preventDefault()
      this.stickId=e.pointerId;this.stick.setPointerCapture(e.pointerId);move(e)
    })
    this.stick.addEventListener('pointermove',move)
    this.stick.addEventListener('lostpointercapture',e=>{if(e.pointerId===this.stickId)this.reset()})
    window.addEventListener('blur',()=>this.reset())
    window.addEventListener('resize',()=>this.reset())
  }
  private reset(){
    this.x=0;this.y=0;this.stickId=-1;this.thumb.style.transform=''
  }
  control(c:Controls){
    if(this.stickId<0)return
    c.x=this.x;c.forward=this.y
  }
  sync(r:PaperDefense|null,best:number,cam:T.PerspectiveCamera,touch:boolean){
    const layer=this.el
    layer.hidden=!r
    if(this.last!==r){this.reset();this.signature='';this.last=r}
    if(!r)return
    const {phase,question:q}=r,land=phase==='land',ready=phase==='ready',play=phase==='fly'
    const signature=[r.index,phase,r.score,best,touch,r.slowing,r.slow<=0].join('.')
    if(signature!==this.signature){
      this.signature=signature
      layer.dataset.phase=phase
      layer.classList.toggle('focus',r.slowing)
      el('df-done').hidden=!r.end
      update(el('df-number'),String(r.score))
      update(el('df-quiz'),questions.map((_,i)=>`<i class="${r.results[i]?r.results[i].hit?'hit':'miss':r.index===i?'now':''}"></i>`).join('')+`<b>${pad(r.index+1)} / 05</b>`)
      update(el('df-goal'),`${seatLabel(r.seat)}`)
      const panel=el('df-speech'),tip=el('df-tips')
      if(ready){
        update(panel,`<small>${q.name}</small><strong>${q.ask}</strong>`)
        update(tip,`<b>${touch?'左摇杆':'W A S D'} 控制飞行</b><span>${q.tip}</span>`)
      }else if(land){
        const result=r.last!
        update(panel,`<small>${result.status}　+ ${result.points} 分</small><strong>${result.line}</strong>`)
        update(tip,`<b>金环　${result.rings} / 2</b><span>${r.index===4?'准备下课':'下一位同学准备提问'}</span>`)
      }else if(r.end)this.finish(r,best)
      update(this.button.querySelector('b')!,land?'继续':ready?`${icon('plane',19)} 放飞`:r.slow<=0?'已用完':r.slowing?'慢动作':'按住减速')
    }
    if(r.end)return
    const target=r.target
    vec.set(SX-target.x,padY(SX,SZ)+target.y+.926,SZ-target.d).project(cam)
    const label=el('df-goal')
    label.style.left=clamp(.5+vec.x*.5,.153,.847)*100+'%'
    label.style.top=clamp(.5-vec.y*.5,.277,.704)*100+'%'
    this.meter.style.transform='scaleX('+(ready?1:r.slow)+')'
    if(play){
      const distance=Math.max(.1,r.plane.d-r.next.d)
      update(el('df-guide'),correction(r))
      const rings=r.rings.filter(m=>m.hit).length
      update(el('df-tips'),`<b>${r.rings.every(m=>m.passed)?'投递':'金环'}　${distance.toFixed(1)} m</b><span>穿环 ${rings}/2　${r.wind<-.224?'← 左侧风':r.wind>.224?'右侧风 →':r.index===3?'上升气流 ↑':'平稳'}</span>`)
    }
  }
  private finish(r:PaperDefense,best:number){
    const pass=r.score>=passMark
    update(el('df-done'),`<article>
      <header>${icon('plane',21)} 玉泉 · 邵科馆 117 <em>答辩成绩单</em></header>
      <div class="df-grade"><b>${r.score}</b> / 100 <strong>${r.score===100?'满分通过':pass?'答辩通过':'再试一次'}</strong></div>
      <p>投递 ${r.delivered} / 5　穿环 ${r.results.reduce((n,v)=>n+v.rings,0)} / 10　个人最佳 ${best}</p>
      <div class="df-list">${r.results.map((a,i)=>`<div><small>第 ${i+1} 问</small><b>+${a.points}</b><span>${a.hit?'送达':'错过'}</span></div>`).join('')}</div>
      <p class="df-reward">${r.unlocked?'解锁金色纸翼 · 车库可切换':pass?'漂亮着陆！金色纸翼已解锁':'达到 '+passMark+' 分解锁金色纸翼'}　+${r.paid} 灵感</p>
      <footer>${btn('paperLeave','下课','close')}${btn('paperCard','成绩单','download')}${btn('paperAgain','再答一次','retry','primary')}</footer>
    </article>`)
  }
}
