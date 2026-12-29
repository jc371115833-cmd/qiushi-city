import {RUN_GOAL,chapter,choosePlan,endings,grade,quiz,respond,societies,type Life,type Plan} from '../activities/campusLife'
import {LifeMarker} from '../art/lifeMarker'
import type {City} from '../art/city'
import type {Game} from '../game'
import {PLACES} from '../world/places'
import {dist} from '../math'
import {el,update} from './ui'
import {icon} from './icons'
import {readProfile} from '../../../../platform/identity'
import './styles/life.css'

const choice=(action:string,text:string,primary=false,caption='')=>
  `<button data-act="life.${action}" class="${primary?'life-primary':''}"><span>${text}${caption?`<small>${caption}</small>`:''}</span>${icon('plane',16)}</button>`
const label=(l:Life)=>l.plan==='letter'?'一封来信':'校园一日'
const summary=(l:Life)=>l.plan==='letter'?`收集结局 ${l.endings.length} / 4`:`社团纪念章 ${l.badges.length} / 2`
const running=(l:Life)=>l.plan==='day'&&l.day==='run'

export class LifePanel{
  private readonly root=el('life')
  private readonly tracker=el('life-tracker')
  private readonly marker:LifeMarker
  private readonly g:Game
  private readonly clear:()=>void
  private readonly photo:()=>void
  private readonly student=readProfile()?.name||'新同学'
  private get l(){return this.g.journal.life}
  private get busy(){return !!this.g.active||this.g.lockedIn||!!this.g.heatLevel}
  constructor(g:Game,city:City,clear:()=>void,photo:()=>void){
    this.g=g
    this.clear=clear;this.photo=photo
    this.marker=new LifeMarker(g)
    city.scene.add(this.marker.root)
    this.root.addEventListener('keydown',e=>{
      if(e.key!=='Tab')return
      const buttons=this.root.querySelectorAll('button')
      const first=buttons[0],last=buttons[buttons.length-1]
      if(e.shiftKey&&e.target===first){e.preventDefault();last.focus()}
      if(!e.shiftKey&&e.target===last){e.preventDefault();first.focus()}
    })
  }
  get open(){return !this.root.hidden}
  get action(){
    const l=this.l
    if(this.busy||l.plan==='free'||running(l))return ''
    const s=chapter(l)
    if(!s||!this.marker.near)return ''
    return s.seed<0?s.verb:s.name+' · '+s.verb
  }
  start(plan:string|null){
    if(plan==='ride'){this.select('free');this.g.start('morning');return}
    if(plan==='letter'||plan==='day'||plan==='free')this.select(plan)
    else if(chapter(this.l))this.route()
  }
  private select(plan:Plan){
    this.unmark()
    choosePlan(this.l,plan)
    this.marker.set(this.l)
    if(plan!=='free')this.route()
    this.g.save()
  }
  private unmark(){
    if(this.g.waypoint?.life){this.g.waypoint=null;this.g.route=[]}
  }
  private route(){
    const s=chapter(this.l)
    if(!s||this.busy)return
    this.marker.set(this.l)
    this.g.introTime=0
    const {x,z}=this.marker.point
    if(!running(this.l)&&!this.marker.near){
      this.g.showMapTarget(x,z,PLACES[s.place].name+' · '+s.name,true)
    }
    const help=running(this.l)?'徒步或跑步累计 80 米':this.action||PLACES[s.place].name+' · '+s.name
    this.g.toast(label(this.l),help+'　'+(this.g.touch?'点左上方生活按钮':'按 Y 查看'),'ok')
  }
  update(time:number,visible:boolean){
    const l=this.l
    this.marker.set(l)
    const step=l.plan==='free'?null:chapter(l)
    const show=!!step&&!this.busy
    this.marker.animate(time,visible&&show&&!running(l))
    this.tracker.hidden=this.busy
    if(!visible||this.busy)return
    let title='校园生活'
    if(step){
      const distance=Math.round(dist(this.g.p,this.marker.point))
      title=running(l)?`跑步社  ${Math.floor(l.metres)} / ${RUN_GOAL} m`:this.action||`${step.verb} · ${distance} m`
    }
    this.tracker.classList.toggle('active',show)
    update(this.tracker.querySelector('span')!,title)
  }
  close(){
    this.root.hidden=true
    this.root.replaceChildren()
    el('hud').inert=false
    this.clear()
  }
  private page(top:string,title:string,body:string,actions:string,foot=''){
    this.clear()
    this.root.hidden=false
    el('hud').inert=true
    this.root.innerHTML=`<article>
      <header><p>${icon('plane',16)} ${top}</p><button data-act="life.close" aria-label="关闭校园生活">×</button></header>
      <h2 id="life-heading" tabindex="-1"></h2>
      ${body}<div class="life-choices">${actions}</div>
      <footer>${foot}<button data-act="life.close">返回校园</button></footer>
    </article>`
    const card=this.root.querySelector('article')!
    card.scrollTop=0
    el('life-heading').textContent=title
    el('life-heading').focus({preventScroll:true})
  }
  private list(){
    const l=this.l
    const timeline=l.letter==='done'?'重读来信':l.letter==='gate'?'从校门开始':'继续故事'
    const day=l.day==='rest'?'开启新的一天':l.day==='lesson'?'摄影课、社团和宿舍':'接着上次进度'
    const found=l.endings.map(id=>endings[id].title).concat(l.badges.map(id=>societies[id]))
    this.page('玉泉校区','校园生活',`<p>随时切换玩法，故事和日记各自保存进度。</p>`+
      (found.length?`<div class="life-tags">${found.map(s=>`<span>${s}</span>`).join('')}</div>`:''),
      choice('letter','一封来信',l.plan==='letter',timeline+' · '+l.endings.length+'/4 个结局')+
      choice('day','校园一日',l.plan==='day',day+' · '+l.badges.length+'/2 枚章')+
      choice('driving','驾驶与竞速',false,'自由驾驶、电瓶车穿梭、长板竞速')+
      choice('free','自由探索',l.plan==='free','暂停当前引导，保留进度'),
      found.length||l.answers.length||l.best?'<button data-act="life.diary">我的校园日记</button>':'')
  }
  private diary(){
    const l=this.l
    const stories=l.endings.map(id=>`<section><h3>${endings[id].title}</h3><p>${endings[id].text}</p></section>`).join('')
    const clubs=l.badges.map(id=>`<span>${societies[id]}</span>`).join('')
    const day=`<p>随堂测验最高成绩　${l.best} / ${quiz.length}</p>`+
      `<div class="life-tags">${clubs}</div>`
    this.page('玉泉校区　/　校园日记',this.student+'的校园日记',
      day+`<div class="life-stories">${stories}</div>`,choice('list','返回校园生活',true))
  }
  private driving(){
    this.page('玉泉校区','驾驶与竞速','<p>自由驾驶可以随时下车。限时挑战开始后，从暂停菜单可以退出。</p>',
      choice('coupe','开车兜风',true,'从正大门出发，沿林荫道进校园')+
      choice('bike','骑自行车',false,'从当前位置出发，随便逛逛')+
      choice('morning','早八，林荫道见',false,'82 秒 · 骑电瓶车穿过 6 道黄门')+
      choice('race','最后一圈不打卡',false,'65 秒 · 长板对单车，穿过 16 道旗门'),this.more())
  }
  private more(){return '<button data-act="life.list">切换玩法</button>'}
  private details(){
    const s=chapter(this.l)
    if(!s){this.list();return}
    this.marker.set(this.l)
    const walk=running(this.l)
    const isPhoto=s.seed<0&&!walk
    const d=Math.round(dist(this.g.p,this.marker.point))
    const place=PLACES[s.place].name
    const talking=this.marker.near&&s.seed>=0
    const primary=walk?choice('close','继续热身',true):
      talking?choice('talk',s.verb,true):isPhoto&&this.marker.near?choice('camera','打开相机',true):choice('route','地图导航',true)
    const body=walk?`<p>已走 ${Math.floor(this.l.metres)} / ${RUN_GOAL} 米</p>`:
      `<p>${place}　·　${s.name}　·　${d} 米</p>`
    this.page(label(this.l)+'　/　'+summary(this.l),s.verb,body+
      `<p>${s.seed<0?s.line:'走到金色标记旁，按 E 或点互动按钮交谈。也可以直接前往附近。'}</p>`,
      primary+(!this.marker.near&&!walk?choice('visit','快速前往附近'):'')+
      (walk?choice('visit','去田径场热身'):''),this.more())
  }
  private talk(){
    const l=this.l,s=chapter(l)
    if(!s||!this.action){this.details();return}
    if(s.seed<0){this.close();this.photo();return}
    const school=l.plan==='day'
    const questions=school&&l.day==='quiz'
    const results=school&&l.day==='result'
    const title=questions?`随堂测验　${l.answers.length+1} / ${quiz.length}`:results?`答对 ${grade(l)} / ${quiz.length} 题`:s.name
    let body=`<p>${s.line}</p>`
    if(results)body+=`<ol>${quiz.map((q,i)=>`<li><b>${q.correct===l.answers[i]?'正确':'再看一遍'} · ${q.answers[q.correct]}</b> ${q.why}</li>`).join('')}</ol>`
    this.page(label(l)+'　/　'+PLACES[s.place].name,title,body,s.choices.map((c,i)=>choice('answer.'+i,c,i===0)).join(''),this.more())
  }
  private answer(index:number){
    const l=this.l,step=chapter(l)
    if(!step||!this.action||!step.choices[index])return
    const reward=respond(l,index)
    this.g.journal.score+=reward
    this.g.save()
    this.unmark();this.marker.set(l)
    const next=chapter(l)
    if(!next){
      const end=l.plan==='letter'&&l.last?endings[l.last]:null
      const text=end?end.text:`随堂测验答对 ${grade(l)} / ${quiz.length} 题。${l.club==='photo'?'正门照片登上了手册的扉页。':'热身路线收进了新生手册。'}社团的纪念章夹进了日记。`
      if(reward){this.g.sfx('success');this.g.fx('confetti',this.g.p,this.g.p.y+1.6)}
      this.page(label(l)+'　/　'+summary(l),end?.title??'晚安，玉泉',`<p>${text}</p><p class="life-reward">${reward?'首次收录　+'+reward+' 灵感':'已收录在校园生活中'}</p>`,
        choice('list','查看校园生活',true)+choice('free','继续自由探索'))
    }else if(l.plan==='day'&&next.place===2)this.talk()
    else{this.close();this.route()}
  }
  command(action:string){
    if(this.open&&['escape','life','life.close'].includes(action)){this.close();return}
    if(this.busy){this.g.toast('先完成或退出当前挑战','校园生活的进度已保留');return}
    if(action==='life'){this.details();return}
    if(action==='interact'&&this.action){this.talk();return}
    if(!this.open)return
    const cmd=action.split('.')[1]
    if(cmd==='list')this.list()
    else if(cmd==='diary')this.diary()
    else if(cmd==='driving')this.driving()
    else if(cmd==='answer')this.answer(Number(action.split('.')[2]))
    else if(cmd==='route'){this.close();this.route()}
    else if(cmd==='visit'){
      if(this.marker.visit()){this.close();this.unmark()}
      else{this.close();this.route();this.g.toast('附近没有合适的落脚点','已开启导航，请跟着路线走。')}
    }else if(cmd==='talk'||cmd==='camera')this.talk()
    else if(cmd==='letter'||cmd==='day'||cmd==='free'){
      this.close();this.select(cmd)
    }else if(cmd==='morning'||cmd==='race'){
      this.close();this.select('free');this.g.start(cmd)
    }else if(cmd==='coupe'||cmd==='bike'){
      this.close()
      if(cmd==='coupe'&&!this.g.travel({x:1.42,z:18.4},0))return
      if(this.g.summon(cmd))this.select('free')
    }
  }
}
