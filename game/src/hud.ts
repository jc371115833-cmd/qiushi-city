import {PAGE_TARGET,totalPages,courseLength,type Downhill} from './downhill'
import {stepHeight} from './hillHalls'
import {stairCount} from './towerWalk'
import {slopeReading} from './gradient'
import {abovePad} from './grades'
import {Vector3} from 'three'
import {Game,ESCAPE_TIME,RIVAL_TIME} from './game'
import {CameraRig} from './camera'
import {Cartography} from './map'
import {type V2,dist,clamp,heading,wrap,sin,cos,max,min,abs} from './math'
import {JOBS,JOB_TARGET,rides} from './content'
import {icon} from './icons'
import {eyeBoard,entryU,medical,inClinic} from './clinic'
import {MAIN_COURT,COURTS,nearCourt} from './hoops'
import {groundY} from './relief'
import {PLACES} from './places'
import {windows} from './seasons'
import {drinks,PARCEL_TIME,zoneName} from './errands'
import {radiusOf} from './motion'
import {huang} from './yuguShops'
import {inShop,post,store,counters} from './service'
import {inFirst,menuPoints} from './refectory'
import {serving,inDiner,LEVEL} from './dining'
import type {Event} from './state'
import {el,bar,timeOfDay,duration,meters,update,wipe} from './ui'

const key=(k:string)=>`<kbd>${k}</kbd>`
const bind=(k:string,t:string)=>`<div>${key(k)}${t}</div>`
const prompt=(body:string)=>body?`<div class="prompt-card">${body}</div>`:''
function laneGuide(b:Downhill,touch:boolean){
  const n=b.next
  const lane=n?.side||0
  const status=b.caught?(b.chain%3===0?'三连加速':b.chain>=2?b.chain+' 连收':'接到啦'):'漏了 1 页'
  const jump=b.cue&&b.up===0
  const line=!n?'冲线':jump?(touch?'现在跳！':'按空格！'):n.jump?(b.up?'空中接取':'准备跳'):lane>0?'靠右':lane<0?'靠左':'回中'
  return `<div class="lane-card ${n?.jump?'blue':''} ${jump?'now':''}">
    <div>${[-1,0,1].map((side,i)=>`<i class="${lane===side?'hit':''}">${['←','●','→'][i]}</i>`).join('')}</div>
    <strong>${line}</strong><small>${Math.ceil(b.gap)} m</small>
    ${b.flash>0?`<em class="${b.caught?'yay':'oops'}">${status}</em>`:''}
  </div>`
}
type Bubble=Extract<Event,{type:'bubble'}>&{expires:number}
export class Hud{
  private bubbles:Bubble[]=[]
  private positions=new Map<string,HTMLElement>()
  private tmp=new Vector3()
  private locality=0
  private nextFrame=0
  private nextSmall=0
  private clock=0
  private oldPlace=''
  private touchLabels=''
  private oldMode=''
  private rideAt=-100
  private feedback=0
  constructor(public g:Game,public rig:CameraRig,public map:Cartography){}
  event(e:Event){
    switch(e.type){
      case 'place':{
        if(!this.g.active&&!this.g.heatLevel){
          const n=el('locality')
          n.innerHTML=`<div><small>${e.first?'发现地标 · +25 灵感':e.zone}</small><b>${e.name}</b></div>`
          n.children[0].animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,offset:.14},{opacity:1,offset:.78},{opacity:0,transform:'translateY(-7px)'}],{duration:2870,fill:'forwards'})
          this.locality=this.clock+2.88
        }
        break
      }
      case 'bubble':this.bubbles.push({...e,expires:this.clock+2.48});break
      case 'toast':{
        const n=document.createElement('div')
        n.className=e.tone||'plain'
        n.innerHTML=`<strong>${e.title}</strong>${e.comment?`<span>${e.comment}</span>`:''}`
        const box=el('messages')
        if(box.lastElementChild?.textContent===n.textContent)box.lastElementChild.remove()
        box.append(n)
        while(box.childElementCount>3)box.firstElementChild!.remove()
        window.setTimeout(()=>{
          if(!n.parentElement)return
          n.animate([{opacity:1},{opacity:0}],{duration:276,fill:'forwards'}).onfinish=()=>n.remove()
        },e.comment?3420:2150)
        break
      }
    }
  }
  reset(){
    this.bubbles=[];this.nextFrame=this.nextSmall=0;this.oldMode=''
    wipe(el('messages'));wipe(el('locality'));this.positions.clear();wipe(el('projected'))
  }
  show(t:number,yaw:number,touch:boolean){
    this.clock=t
    const g=this.g,p=g.p
    this.map.small(t,yaw)
    if(t>this.nextFrame){
      this.nextFrame=t+1/56
      this.project(yaw)
    }
    if(t<this.nextSmall)return
    this.nextSmall=t+1/24
    const a=g.active,j=a?.job,id=j?.id,r=p.ride?.kind
    const goal=g.goal,u=g.target,isDriving=!!r||p.gliding
    const loc=PLACES[g.place]
    const sceneHour=g.overrideHour??g.hour
    update(el('clock'),icon(sceneHour<6||sceneHour>=19?'moon':'sun',16)+timeOfDay(sceneHour))
    el('hud').classList.toggle('downhill',!!a?.descent)
    el('hud').classList.toggle('ollie',!!a?.descent?.cue&&p.grounded)
    update(el('lane-guide'),a?.descent&&a.elapsed>.54?laneGuide(a.descent,touch):'')
    update(el('score'),g.journal.score.toLocaleString('zh-CN'))
    update(el('district'),loc.name)
    let label='',summary='',extra='',symbol='book',tally=''
    if(a&&j){
      symbol=j.icon;label=j.title
      let rest=id==='race'?RIVAL_TIME-a.elapsed:a.remaining
      if(j.time)tally=`<b class="${rest<13?'urgent':''}">${duration(Math.ceil(max(0,rest)))}</b>`
      summary=`${a.index+1} / ${j.goals.length} &nbsp; ${goal?.label||'完成'}`
      if(a.descent){
        const b=a.descent
        summary=`讲义 ${b.count} / ${totalPages}　${b.count<PAGE_TARGET?PAGE_TARGET+' 页过关':b.count<12?'12 页银牌':b.count<16?'16 页金牌':b.count<totalPages?'还差最后一页':'全收集！'}`
        extra=bar(b.d/courseLength,'#ffcf52')
      }
      if(id==='soup'){
        const left=1-a.spilled*.01
        extra=`<small>剩余汤量 ${Math.ceil(left*100)}%</small>`+bar(left,left<.3?'#ff695b':'#ffb256')
      }
      if(id==='escape')summary=!a.index?'撞飞条纹路锥　'+a.cones+' / 6':'离开巡逻车的视线'
      if(id==='football')summary=`进球 ${a.index} / 3　${goal?.label.split(' · ')[0]}`
      if(id==='flight'&&goal)extra=`<small>高度 ${Math.round(p.y)} m · 风环 ${goal.y} m</small>`
    }else if(g.parcels){
      const round=g.parcels
      symbol='bag';label='下课取件'
      tally=`<b>${duration(Math.ceil(round.remaining))}</b>`
      summary=round.name+'　'+round.index+' / 3'
      extra=bar(round.remaining/PARCEL_TIME,round.remaining<10?'#f2795b':'#61dbca')
    }else if(g.tower.guiding){
      const count=g.tower.step(p)
      symbol='flag';label='教七外梯'
      summary=count+' / '+stairCount+' 阶　'+(count*stepHeight).toFixed(1)+' m'
      extra=bar(count/stairCount,'#55e3cc')
    }else if(g.hike.running){
      const h=g.hike
      symbol='flag';label='求是小路'
      tally=`<b>${duration(h.elapsed,true)}</b>`
      summary=`${h.step} / 719 阶　加速 ${h.hits} / 7`
      extra=bar(h.step/719,h.surge?'#ffdb55':'#52e1c2')
    }else if(g.waypoint){
      symbol='pin';label=g.waypoint.label;summary='导航中　'+meters(dist(p,g.waypoint))
    }else{
      label='校园委托'
      summary=g.journal.jobs.finale?'已完成 '+Object.keys(g.journal.jobs).length+' / '+JOBS.length+' 项委托':g.progress>=JOB_TARGET?'毕业巡游已开放':`收集签名　${g.progress} / ${JOB_TARGET}`
      tally=touch?'':key('J')
    }
    if(g.teaActive)extra+=`<small class="meal-clock">${drinks[g.drink].effect}　${duration(Math.ceil(g.teaSeconds))}</small>`
    if(g.mealActive)extra+=`<small class="meal-clock">${icon('bowl',13)} ${windows[g.flavor].effect}　${duration(Math.ceil(g.remainingMeal))}</small>`
    update(el('task'),`<i>${icon(symbol,28)}</i><div><strong>${label} ${tally}</strong><small>${summary}</small>${extra}</div>`)
    const heat=g.heatLevel,cooling=g.cooling/ESCAPE_TIME,catching=g.capture>.025
    update(el('heat'),heat?`<div class="${cooling>.1&&!catching?'escape':''}">${[1,2,3].map(i=>`<span class="${i>heat?'off':''}">${icon('siren',20)}</span>`).join('')}<span>${catching?'即将被拦下':cooling>.1?'摆脱追逐':'校卫队关注中'} ${Math.floor((catching?g.capture:cooling)*100)}%${bar(catching?g.capture:cooling,catching?'#ff796d':'')}</span></div>`:'')
    const act=g.action()
    const actionable=act&&act.kind!=='ball'
    update(el('context'),actionable?
      `<button data-act="interact">${touch?icon(act.kind==='cat'?'paw':act.kind==='photo'?'camera':'check',21):key(act.kind==='car'?'F':'E')}${act.label}</button>`:'')
    const mode=p.gliding?'wings':r||'foot'
    if(mode!==this.oldMode){this.oldMode=mode;this.rideAt=t}
    let help=''
    if(g.park.charge>0)help=`<b>${g.park.nearBall(p)?'射门':'纸飞机'}</b><span class="power">${bar(g.park.charge,'#ffda45')}</span>${Math.round(g.park.charge*100)}%`
    else if(g.parcels){
      const q=g.parcels
      help=q.returning?'回进门左手边的蓝色服务台':q.near(p)<0?'面对货架　← A B C D　　E F G H →':'核对分区　要取 '+zoneName(q.wanted)
    }
    else if(g.tower.guiding)help=touch?'上推摇杆 · 沿阶上楼':key('W')+' 沿阶上楼 · 自动转弯'
    else if(g.hike.window)help=touch?'现在点跳跃 · 冲刺！':`${key('空格')} 现在加速！`
    else if(g.hike.surge>0)help='顺风冲刺 · '+g.hike.surge.toFixed(1)+' 秒'
    else if(g.hike.running&&g.hike.until<68&&g.hike.step<700)help='还有 '+max(0,g.hike.until-19)+' 阶进入加速区'
    else if(a?.countdown&&j?.time)help=''
    else if(a?.descent&&a.elapsed<7.34)help=touch?'摇杆左右换道 · 松手回中':`${key('A')} 向左 ${key('D')} 向右 · 松手回中`
    else if(id==='football')help=a!.ballTime>0?'准备下一球':touch?'拖动瞄准 · 按住射门蓄力':`拖动瞄准 ${key('Q')} 蓄力射门 ${key('R')} 摆球`
    else if(id==='flight'&&a!.elapsed<8)help=touch?'左摇杆转弯和俯仰 · 按住爬升':`${key('S')} 抬头 ${key('W')} 俯冲 ${key('Shift')} 爬升`
    else if(goal&&(goal.kind==='drop'||goal.kind==='passenger')&&dist(p,goal)<45)help=touch?'向下拉摇杆，减速至 12 km/h 以下':`${key('S')} 减速至 12 km/h 以下`
    else if(id==='cats'&&p.ride&&u&&dist(p,u)<14)help=touch?'下车后靠近猫咪':`${key('F')} 下车后靠近猫咪`
    else if(id==='photo'&&goal&&dist(p,goal)<goal.r)help=touch?'点相机取景':`${key('P')} 打开相机 · 拍下${goal.label}`
    else if(id==='race'&&a!.elapsed<5)help=touch?'直道按住加速，弯道轻推摇杆':`${key('Shift')} 直道加速 · 弯道轻点方向`
    else if(!a&&!g.heatLevel){
      if(r&&radiusOf(p)>.7&&p.grounded&&dist(p,PLACES[22])<20.24){
        help='小桥门限步行、骑行　汽车请走北面的新桥门'
      }else if(r&&p.grounded&&dist(p,PLACES[43])<16.43){
        help=touch?'老和山门 · 下车步行，登上 719 阶':`老和山门 · ${key('F')} 下车，步行上山`
      }else if(r&&radiusOf(p)>.7&&p.grounded&&(dist(p,PLACES[15])<18||dist(p,PLACES[36])<18)){
        help='前方有车止柱　可下车步行或骑车通过'
      }else if(inClinic(p.x,p.z)&&abovePad(p)<3.6){
        if(act?.kind!=='eagle')help='穿过候诊区，在两个窗口之间挑战求是鹰眼'
      }else if(inShop(p.x,p.z)&&abovePad(p)<3.6&&act?.kind!=='shop'){
        const shop=inShop(p.x,p.z)
        help=r?'先下车，再走近柜台':shop==='market'?'到门口的收银台或自助机领取探索补给':shop==='coffee'?'向里走，靠近吧台点咖啡':shop==='yugu'?'到临街收银台领补给，靠近门口就行':shop==='post'?'到取件服务台帮忙找包裹':'古茗在进门右边，超市收银台在左边'
      }else if(inFirst(p.x,p.z)&&abovePad(p)<3.4){
        if(act?.kind!=='season')help=r?'先下车，到窗口点餐':'一食堂 · 靠近窗口尝尝节气菜'
      }else if(inDiner(p.x,p.z)&&abovePad(p)<8.7){
        if(abovePad(p)<.21&&act?.kind!=='lunch')help='一楼限时配餐 · 餐台右侧楼梯上二楼'
        else if(abovePad(p)>4.5&&act?.kind!=='study')help='沿中央通道向前，去星灯下自习'
      }else if(!p.grounded&&!p.gliding&&p.y-groundY(p.x,p.z)>1.58)help=touch?'点纸翼展开滑翔':`${key('G')} 展开纸翼`
      else if(!r&&g.park.nearBall(p))help=touch?'按住射门蓄力':`${key('Q')} 蓄力射门`
      else if(r&&g.soundwave&&t-this.rideAt<4)help=g.echo>.1?'扩音铃冷却 '+g.echo.toFixed(1)+' 秒':touch?'鸣笛触发扩音铃':`${key('Q')} 扩音铃 · 震飞路锥和纸箱`
      else if(g.introTime>39)help=touch?'左手摇杆移动 · 右手拖动转视角':`${key('W A S D')} 移动 · 拖动转视角`
      else if(isDriving&&t-this.rideAt>3.46&&t-this.rideAt<9.15&&!touch)help=p.gliding?'A / D 转弯 · Shift 爬升':`${key('Shift')} 加速 ${key('空格')} ${r==='board'?'跳跃':'手刹'} ${key('F')} 下车`
    }
    update(el('prompt'),prompt(help))
    update(el('combo'),g.chain?`<b>${g.combo} ×${g.chain}</b><span>${g.trick}</span>${bar(g.comboTTL/3.6,'#ffda45')}`:'')
    update(el('countdown'),a&&j?.time&&a.countdown>0?`<b>${Math.ceil(a.countdown)}</b><small>${j.type}</small>`:a&&j?.time&&a.elapsed<.56?'<b>GO!</b>':'')
    if(isDriving){
      const km=Math.round(g.currentSpeed*3.6),slope=r?slopeReading(p):0
      const hill=abs(slope)>=2?`<em class="grade-meter ${slope>0?'up':'down'}">${slope>0?'↗':'↘'} ${abs(slope)}%</em>`:''
      update(el('drive'),`<div class="gauge">${hill}<strong>${r?rides[r].name:'纸翼滑翔'}</strong><span><b>${km}</b><i>${p.speed<-.44?'R':p.sliding?'DRIFT':p.boosting?'BOOST':''} KM/H</i></span><p>${icon(a?.descent?'book':'bolt',17)}<span class="fuel">${Array.from({length:a?.descent?totalPages:14},(_,i)=>`<i class="${(a?.descent?i<a.descent.count:p.boost>i*100/14)?'on':''}"></i>`).join('')}</span></p></div>`)
    }else update(el('drive'),'')
    update(el('tips'),isDriving||touch||a?'':(g.introTime>25?
      bind('Shift','奔跑')+bind('空格','跳跃')+bind('Q','纸飞机')+bind('B','叫车'):
      `<button data-act="garage">${key('B')}装备</button><button data-act="how">${key('H')}操作</button>`))
    if(touch){
      const canBoard=!r&&g.nearestRide()>=0,ball=g.park.nearBall(p)
      const labels=[r?'下车':canBoard?'上车':'长板',r&&r!=='board'?'手刹':'跳跃',p.gliding?'爬升':r?'加速':'跑',r?'鸣笛':ball?'射门':'纸机',p.gliding?'收翼':'纸翼']
      const flying=g.canTakeOff||p.y-groundY(p.x,p.z)>1.58
      const state=labels.join()+g.lockedIn+flying+!!a?.descent
      if(this.touchLabels!==state){
        const syms=['car',r&&r!=='board'?'brake':'jump','bolt',r?'speaker':ball?'ball':'plane','plane']
        el('actions').querySelectorAll<HTMLButtonElement>('button').forEach((b,i)=>{
          update(b,icon(syms[i],21)+'<span>'+labels[i]+'</span>')
          b.hidden=a?.descent?i!==1:i===0&&g.lockedIn||i===4&&(g.lockedIn||!flying&&!p.gliding)||i===1&&p.gliding||i===3&&p.gliding
        })
        this.touchLabels=state
      }
    }
  }
  private project(yaw:number){
    const {g}=this,{p,active}=g,c=this.rig.city.camera
    const w=innerWidth,h=innerHeight,used=new Set<string>(),target=g.target
    const put=(id:string,x:number,y:number,css:string,color:string,html:string)=>{
      let n=this.positions.get(id)
      if(!n){n=document.createElement('div');this.positions.set(id,n);el('projected').append(n)}
      used.add(id)
      if(n.className!=='tag '+css){n.className='tag '+css;n.style.setProperty('--mark',color)}
      if(n.style.getPropertyValue('--mark')!==color)n.style.setProperty('--mark',color)
      n.style.left=Math.round(x)+'px';n.style.top=Math.round(y)+'px'
      update(n,html)
    }
    const mark=(id:string,v:V2,height:number,sym:string,color:string,text:string,kind='')=>{
      const ndc=this.tmp.set(v.x,id==='obj'?height:height+groundY(v.x,v.z),v.z).project(c)
      const x=(ndc.x+1)*w*.5,y=(1-ndc.y)*h*.5
      if(ndc.z<=0||ndc.z>1||x<28||x>w-28||y<55||y>h-45){
        if(kind!=='target'||dist(p,v)<4.3)return
        const a=wrap(heading(p,v)-yaw),dx=sin(a),dy=-cos(a)
        const radius=min((w*.5-48)/(abs(dx)||.001),(h*.5-88)/(abs(dy)||.001))
        const xx=clamp(w*.5+dx*radius,32,w-32)
        const yy=clamp(h*.5+dy*radius,72,h-97)
        put(id,xx,yy,'edge',color,`<i><span style="transform:rotate(${a}rad)">${icon('navigation',19)}</span></i><b>${meters(dist(v,p))}</b>`)
        return
      }
      put(id,x,y,kind,color,(text?`<b>${text}</b>`:'')+(sym?`<i>${icon(sym,18)}</i>`:''))
    }
    if(target&&!active?.descent&&active?.job.id!=='football'){
      const d=dist(p,target),air=g.goal?.kind==='air'
      const top=air?(g.goal?.y||0)+(g.goal?.r||6)+.6:groundY(target.x,target.z)+clamp(3.1+d*.018,2.9,13.4)
      if(d>(air?22:2.9))mark('obj',target,top,'flag','#ffdb48',meters(d),'target')
    }
    if(g.parcels){
      const v=g.parcels.goal
      if(dist(p,v)>2.2)mark('parcel',v,g.parcels.returning?2.153:2.32,'bag','#ffdf69',g.parcels.name,'target')
    }else if(!active){
      if(!g.heatLevel&&abovePad(p)<2.77)for(const [i,v] of counters.entries()){
        const d=dist(p,v)
        if(d<3.93||d>19||g.shop>=0)continue
        if((i<2&&store.toLocal(p.x,p.z).d<-2.2)||(i===2&&post.toLocal(p.x,p.z).d<-2.7)||(i===5&&huang.toLocal(p.x,p.z).d<-5.56))continue
        mark('shop'+i,v,i===2?2.52:1.88,'bag','#ffe2ae',i===0||i===4?'古茗点单':i>=6?'点咖啡':i===2?'下课取件':'探索补给','job')
      }
      if(!g.heatLevel&&abovePad(p)<2.4&&dist(p,eyeBoard)<37){
        const {u,d}=medical.toLocal(p.x,p.z)
        if(d>1.15&&Math.abs(u-entryU)<18)mark('eye',medical.spot(entryU,1.294),2.351,'eye','#8bf4db','进门挑战求是鹰眼','job')
        else if(inClinic(p.x,p.z,.56)&&dist(p,eyeBoard)>3.45)mark('eye',eyeBoard,1.71,'eye','#8bf4db','求是鹰眼','job')
      }
      const pitch=p.x>350?COURTS[11]:MAIN_COURT,dCourt=dist(p,pitch)
      if(dCourt<54&&nearCourt(p)<0&&!p.gliding)mark('basket',pitch,3.68,'basketball','#ffae55',dCourt<35?'课后七球':'','job')
      if(inFirst(p.x,p.z,21)&&abovePad(p)<3&&p.z> -465&&!g.heatLevel){
        const nearest=menuPoints.reduce((a,b)=>dist(a,p)<dist(b,p)?a:b)
        if(dist(nearest,p)>4.5)mark('season',nearest,1.83,'bowl','#ffe485',inFirst(p.x,p.z)?'':'一食堂 · 节气菜单','job')
      }
      const nearFood=dist(p,serving)
      if(nearFood<38&&nearFood>3.62&&abovePad(p)<2.7&&p.x<510)mark('lunch',serving,2.24,'bowl','#ffbf63',nearFood<24?'二食堂 · 配餐挑战':'','job')
      if(!inDiner(p.x,p.z))for(const [i,j] of JOBS.entries()){
        const d=dist(j,p)
        if(d<52&&(!target||dist(target,j)>8))mark('job'+i,j,2.38,g.isLocked(j)?'lock':j.icon,g.isLocked(j)?'#dde2ea':j.color,d<18&&d>5.3?j.title:'',d>30?'small':'job')
      }
    }
    if(!p.ride&&!p.gliding&&(!active||active.job.id==='cats')){
      for(const [i,v] of g.crowd.pets.entries())if(dist(v,p)<14&&(!target||dist(v,target)>4.1))mark('cat'+i,v,1.065,'paw','#ffb4b9',dist(v,p)<6?v.name:'','small')
    }
    this.bubbles=this.bubbles.filter(e=>e.expires>this.clock)
    for(const [i,e] of this.bubbles.slice(-2).entries())mark('msg'+i,e,e.y,'','#fff',e.text,'bubble')
    for(const [id,n] of this.positions)if(!used.has(id)){n.remove();this.positions.delete(id)}
  }
}
