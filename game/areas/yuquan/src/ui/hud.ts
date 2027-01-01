import {gauge,movementTip,updateClock} from '../../../../ui/hud/shell'
import {taskProgress,taskContent,taskShortcut} from '../../../../ui/hud/directions'
import {interactionMarkup} from '../../../../ui/hud/interaction'
import {bindToolbar} from '../../../../ui/hud/toolbar'
import {keyLabel,getControlScheme,onControlChange} from '../../../../engine/controls'
import {mountGestures} from '../../../../ui/hud/gestures'
import {viewport} from '../../../../platform/viewport'
import {theatrePlan} from './map/theatreMap'
import {insideTheatre,onStage,bowlStart,stairU,stairD,upperEnd} from '../world/buildings/theatre'
import {oldFoyer} from '../world/buildings/gateHalls'
import {libPoint,localLibrary,flights,levels} from '../world/buildings/library'
import {atLift,inLower} from '../navigation/roomRoute'
import {insideStudy,studyFloor,studyLocal,type StudyHall} from '../world/buildings/studyHalls'
import {studyCourses,studyName} from '../world/buildings/studyDesks'
import {wingAt} from '../world/buildings/studyWings'
import {stories,stopCount} from '../activities/study/margins'
import {pacePanel} from './games/cycleUI'
import {PAGE_TARGET,totalPages,courseLength,type Downhill} from '../activities/sports/downhill'
import {stepHeight} from '../world/buildings/hillHalls'
import {stairCount} from '../world/buildings/towerWalk'
import {directions,remaining,streetAt,manoeuvreText,manoeuvreIcon,type Direction} from '../navigation/directions'
import {slopeReading} from '../navigation/gradient'
import {abovePad} from '../world/grades'
import {Vector3} from 'three'
import {patrolDisplay} from './map/patrolRadar'
import {Game,RIVAL_TIME} from '../game'
import {CameraRig} from '../client/camera'
import {Cartography} from './map/map'
import {type V2,dist,clamp,heading,wrap,sin,cos,max,min,abs} from '../math'
import {forkGuide,forkHint} from './games/forkHud'
import {JOBS,JOB_TARGET,rides} from '../content'
import {icon} from '../../../../ui/icons'
import {eyeBoard,entryU,medical,inClinic,inWard} from '../world/buildings/clinic'
import {MAIN_COURT,COURTS,nearCourt} from '../activities/sports/hoops'
import {groundY} from '../world/relief'
import {pedestrianArea} from '../world/access'
import {PLACES} from '../world/places'
import {windows} from '../activities/dining/seasons'
import {drinks,PARCEL_TIME,zoneName} from '../activities/delivery/errands'
import {radiusOf} from '../simulation/motion'
import {huang} from '../world/streets/yuguShops'
import {inShop,post,store,counters} from '../world/streets/service'
import {inFirst,menuPoints} from '../world/dining/refectory'
import {inFourth,deck as fourthDeck,local as fourthLocal,stairs as fourthStairs} from '../world/dining/fourth'
import {inEthnic} from '../world/dining/ethnic'
import {insideYishan,yBase,yDeck,yLocal,front as yFront} from '../world/dining/yishan'
import {serving,coffee,inDiner,interior as dineLocal} from '../world/dining/dining'
import type {Event} from '../state'
import {el,bar,update,wipe} from './ui'
import {duration,meters} from '../format'

const key=(k:string)=>`<kbd>${k}</kbd>`
const prompt=(body:string)=>body?`<div class="prompt-card">${body}</div>`:''
function studyHint(g:Game,hall:StudyHall){
  const {u,d}=studyLocal(hall,g.p),level=studyFloor(hall,g.p)
  const title=studyName(hall.no)+' · '+level+'F'
  if(hall.no>=3&&d>14.55)return title+' · 智慧自习室'+(g.studying?'　自习中':'')
  if(Math.abs(u)>7.45){
    const room=wingAt(hall.no,level,u)
    if(d>3.8&&room)return title+' · '+room.code+' '+room.title+(g.studying?(room.kind==='study'?'　自习中':'　听课中'):'')
    const east=hall.no%2?u>0:u<0
    return title+(east?' · 东翼长廊':' · 西翼长廊')+'　沿走廊返回中央楼梯'
  }
  if(hall.no>=3&&d>11.93)return title+' · 后厅通往智慧自习室'
  if(abs(u)>2.23&&d>3.88&&d<11.82){
    const room=u>0?'自习室':studyCourses[hall.no][level-1]
    return title+' · '+room+(g.studying?(u>0?'　自习中':'　听课中'):'')
  }
  const flight=hall.flights.find(s=>abs(s.u-u)<s.w/2&&d>min(s.from,s.to)&&d<max(s.from,s.to)&&
    (level===s.bottom||level===s.top))
  if(flight)return title+'　楼梯连接 '+flight.bottom+'F 和 '+flight.top+'F'
  if(level===1)return '教室在左，自习室在右 · 中央楼梯上 2F'
  if(level===4)return title+'　两侧可入座 · 中央楼梯下楼'
  return title+'　两侧可入座 · 换到另一段楼梯上 '+(level+1)+'F'
}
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
  private nextFrame=0
  private nextSmall=0
  private clock=0
  private toolbar=bindToolbar(el('hud'))
  private gestures=mountGestures(el('social'),kind=>this.g.perform(kind,this.rig.yaw))
  private touchLabels=''
  private oldMode=''
  private rideAt=-100
  private walked=false
  constructor(public g:Game,public rig:CameraRig,public map:Cartography){
    const wave=el('social').querySelector<HTMLButtonElement>('[data-gesture=wave]')!
    const refresh=()=>{
      const key=getControlScheme()==='legacy'?'Shift+G':'G'
      wave.querySelector('kbd')!.textContent=key
      wave.title='招呼（'+key+'）'
    }
    refresh()
    onControlChange(refresh)
  }
  event(e:Event){
    switch(e.type){
      case 'place':{
        // The spawn camera frames the inscription itself. The minimap already
        // names the gate, and the place event still reaches the journey log.
        if(e.placeId===0&&!e.first)break
        if(!this.g.active&&!this.g.heatLevel){
          const n=el('locality')
          n.innerHTML=`<div><small>${e.first?'发现地标 · +25 灵感':e.zone}</small><b>${e.name}</b></div>`
          n.children[0].animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,offset:.14},{opacity:1,offset:.78},{opacity:0,transform:'translateY(-7px)'}],{duration:2870,fill:'forwards'})
        }
        break
      }
      case 'bubble':this.bubbles.push({...e,expires:this.clock+2.48});break
      case 'toast':{
        const n=document.createElement('div')
        n.className=e.tone||'plain'
        n.innerHTML=`<strong>${e.title}</strong>${e.comment?`<span>${e.comment}</span>`:''}`
        const box=el('messages')
        if(['标准跟随','远景跟随','第一人称'].includes(e.title)){
          box.querySelector('.perspective')?.remove()
          n.classList.add('perspective')
        }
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
    this.toolbar.close()
    this.bubbles=[];this.nextFrame=this.nextSmall=0;this.oldMode=''
    wipe(el('messages'));wipe(el('locality'));this.positions.clear();wipe(el('projected'))
  }
  show(t:number,yaw:number,touch:boolean,chapterAction=''){
    this.clock=t
    const g=this.g,p=g.p
    const greeting=!!g.active?.meetup?.greeting
    this.gestures(g.canGesture)
    const selfie=el('selfie')
    if(selfie.hidden===g.canGesture)selfie.hidden=!g.canGesture
    if(selfie.getAttribute('aria-pressed')!==String(this.rig.selfie))selfie.setAttribute('aria-pressed',String(this.rig.selfie))
    el('hud').classList.toggle('greeting',greeting)
    if(greeting)return this.toolbar.close()
    this.map.small(t,yaw)
    if(t>this.nextFrame){
      this.nextFrame=t+1/56
      this.project(yaw)
    }
    // Clear the countdown on the same frame that input is restored.
    // A running pursuit can keep the normal 24 Hz HUD cadence.
    if(!g.heatLevel||t>=this.nextSmall)patrolDisplay(g,yaw)
    if(t<this.nextSmall)return
    this.nextSmall=t+1/24
    const a=g.active,j=a?.job,id=j?.id,r=p.ride?.kind
    const goal=g.goal,u=g.target,isDriving=!!r||p.gliding
    const loc=PLACES[g.place]
    const seated=this.rig.seated&&!!r&&r!=='board'
    el('hud').classList.toggle('driver-view',seated&&abs(wrap(this.rig.yaw-p.yaw))<.31&&this.rig.pitch>-.03&&this.rig.pitch<.75)
    this.toolbar.selectView(g.cameraMode===2?1:g.cameraMode===1?2:0)
    const sceneHour=g.overrideHour??g.hour
    updateClock(el('clock'),sceneHour,true)
    // Free-ride controls no longer apply once the lane challenge takes over.
    if(a?.descent&&!el('hud').classList.contains('downhill'))wipe(el('messages'))
    el('hud').classList.toggle('downhill',!!a?.descent)
    el('hud').classList.toggle('ollie',!!a?.descent?.cue&&p.grounded)
    el('hud').classList.toggle('cycling',!!a?.climb)
    el('hud').classList.toggle('ding',!!a?.climb?.ready)
    el('hud').classList.toggle('auto-sprint',!!a?.climb?.autoSprint)
    el('hud').classList.toggle('cargo',!!a?.cargo)
    el('hud').classList.toggle('can-lift',!!a?.cargo?.ready(p)||r==='fork'&&!!g.fork.near)
    update(el('lane-guide'),a?.cargo&&!a.countdown?forkGuide(a.cargo,p,touch):a?.climb&&!a.countdown?pacePanel(a.climb,touch):a?.descent&&a.elapsed>.54?laneGuide(a.descent,touch):'')
    update(el('score'),g.journal.score.toLocaleString('zh-CN'))
    const road=!p.gliding&&(r||g.waypoint)?streetAt(g.world,p,r?p.yaw:undefined):''
    const b=g.books,inside=b.available,house=theatrePlan(p)
    const hall=!isDriving&&insideStudy(p)
    const lift=el('library-lift')
    lift.hidden=!inside||!b.express
    if(!lift.hidden&&lift.getAttribute('aria-keyshortcuts')!==keyLabel('buildings')){
      lift.setAttribute('aria-keyshortcuts',keyLabel('buildings'))
      lift.querySelector('kbd')!.textContent=keyLabel('buildings')
    }
    const stairs=house&&abs(house.u)>stairU&&house.d>stairD&&house.d<upperEnd&&
      (house.d<bowlStart||abs(house.u)>13.12)
    const zone=house?(onStage(p)?'舞台':stairs?'侧楼梯':house.upper?'二楼楼座':house.d<bowlStart?'门厅':'一楼池座'):''
    update(el('district'),hall?studyName(hall.no)+' · '+studyFloor(hall,p)+'F':
      oldFoyer.inside(p)?'教十一 · 一楼门厅':house?'永谦 · '+zone:g.seminar.available?g.seminar.zone:inside?b.level+'F · '+b.zone:road||loc.name)
    let turn:Direction|null=null,waypoint=false
    let label='',summary='',extra='',symbol='book',tally='',meter=''
    if(inside){
      const to=b.target,leg=b.leg
      label=b.active?stories[b.chapter].name:'玉泉分馆'
      tally=b.active?`<b>${duration(b.total)}</b>`:touch?'':key('L')
      summary=b.active?`${b.step+1} / ${stopCount}　${to!.level}F ${to!.room} · ${to!.name}`:
        b.destination||g.waypoint?leg?.label+'　'+(to?.room||''):b.level+'F · '+b.zone+'　楼层导览'
      if(b.active)extra=bar(b.step/stopCount,'#f8d46f')
    }else if(a&&j){
      symbol=j.icon;label=j.title
      let rest=id==='race'?RIVAL_TIME-a.elapsed:a.remaining
      if(j.time)tally=`<b class="${rest<13?'urgent':''}">${duration(Math.ceil(max(0,rest)))}</b>`
      summary=`${a.index+1} / ${j.goals.length} &nbsp; ${goal?.label||'完成'}`
      if(a.climb){
        const b=a.climb
        summary=`旗门 ${a.index} / ${j.goals.length}　响铃 ${b.hits}　${Math.ceil(max(0,b.course.length-b.s))} m`
        meter=taskProgress(b.s,b.course.length,'#6affd7')
      }
      if(a.descent){
        const b=a.descent
        summary=`讲义 ${b.count} / ${totalPages}　${b.count<PAGE_TARGET?PAGE_TARGET+' 页过关':b.count<12?'12 页银牌':b.count<16?'16 页金牌':b.count<totalPages?'还差最后一页':'全收集！'}`
        if(b.challenge){
          label=`同学挑战 · ${b.count}/${totalPages} 页`
          tally=`<b class="${rest<13?'urgent':''}">${(Math.floor(a.elapsed*10)/10).toFixed(1)}s</b>`
          summary=`目标 ${b.challenge.pages} 页 · ${(b.challenge.centiseconds/100).toFixed(2)} 秒`
        }
        meter=taskProgress(b.d,courseLength,'#ffcf52')
      }
      if(a.cargo){
        const b=a.cargo
        summary=`${b.parcel.mark}　${b.parcel.label}　·　已码 ${b.delivered} / 3`
        meter=taskProgress(a.index,j.goals.length,'#ffc553')
      }
      if(id==='soup'){
        const left=1-a.spilled*.01
        extra=`<small>剩余汤量 ${Math.ceil(left*100)}%</small>`
        meter=taskProgress(left,1,left<.3?'#ff695b':'#ffb256')
      }
      if(id==='escape')summary=!a.index?'撞飞条纹路锥　'+a.cones+' / 6':'离开巡逻车的视线'
      if(id==='football')summary=`进球 ${a.index} / 3　${goal?.label.split(' · ')[0]}`
      if(a.meetup){
        const m=a.meetup
        if(!a.index){
          summary=m.shared?'麦芽 · 共享位置　'+Math.ceil(m.signal)+' 秒':'崇德路 · 拱顶厂房旁的充电棚'
          if(m.shared)meter=taskProgress(m.signal,10,j.color)
          else extra='<small>'+m.hint(p)+'</small>'
        }else if(m.found(p))summary='302 · 麦芽在等你'
        else if(a.index===1||!m.atStair(p))summary=p.ride?'到红楼院里下车':'找红楼左端的铁楼梯'
        else summary='302 门口 · '+(m.guiding?'跟着外梯走':'沿外梯上三楼')
      }
      if(id==='flight'&&goal)extra=`<small>高度 ${Math.round(p.y)} m · 风环 ${goal.y} m</small>`
    }else if(house&&g.action()?.kind==='concert'){
      symbol='music';label='校园乐队专场'
      summary=stairs?'沿两侧楼梯上下楼':house.upper?'从后排两侧下楼':'舞台两侧有台阶'
      if(house.d<bowlStart&&!stairs)summary='前方入场 · 两侧上楼'
      if(onStage(p))summary='准备好就开演吧'
      const best=Math.max(g.journal.gigs.groove,g.journal.gigs.solo)
      tally=best?'<b>'+best.toLocaleString('zh-CN')+'</b>':''
    }else if(g.seminar.available){
      symbol='plane';label='纸飞机答辩'
      summary=g.seminar.seated?'坐席观影 · 起身即可离席':g.p.z< -464?'走到台上开始挑战':'到讲台或 117 后门开始挑战'
      tally=g.journal.paperBest?`<b>${g.journal.paperBest} 分</b>`:''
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
      waypoint=true
      symbol='pin';label=g.waypoint.label;summary=(p.gliding?'直线　':'导航中　')+meters(dist(p,g.waypoint))
      if(!p.gliding&&g.route.length>1){
        turn=directions(g.world,p,r?p.yaw:this.rig.yaw,g.route,g.changeAtGate)
        if(turn){
          const stop=g.changeAtGate
          const onto=turn.onto&&turn.kind!=='straight'&&turn.kind!=='uturn'?' · '+turn.onto:''
          label=manoeuvreText(turn)+(onto?' <span>'+onto+'</span>':'')
          const dest=stop?'求是小路入口':g.waypoint.label
          summary=`<span>${dest}</span><em>${meters(turn.total)}</em>`
          if(stop&&turn.gap<16&&turn.kind==='walk')summary='下车步行 · 前往'+g.waypoint.label
        }
      }
    }else{
      label='校园委托'
      summary=g.journal.jobs.finale?'已完成 '+Object.keys(g.journal.jobs).length+' / '+JOBS.length+' 项委托':g.progress>=JOB_TARGET?'毕业巡游已开放':`收集签名　${g.progress} / ${JOB_TARGET}`
      tally=touch?'':key(keyLabel('missions'))
    }
    if(g.teaActive)extra+=`<small class="meal-clock">${drinks[g.drink].effect}　${duration(Math.ceil(g.teaSeconds))}</small>`
    if(g.mealActive)extra+=`<small class="meal-clock">${icon('bowl',13)} ${windows[g.flavor].effect}　${duration(Math.ceil(g.remainingMeal))}</small>`
    const task=el('task'),act=g.action()
    task.classList.toggle('guiding',!!turn)
    const button=inside?'bookGuide':house&&act?.kind==='concert'?'interact':g.seminar.available?(act?.kind==='lecture'?'interact':'progress'):waypoint?'map':'missions'
    taskShortcut(task,button)
    const tracking=!!(j&&a&&!inside)
    task.classList.toggle('tracking',tracking)
    if(tracking)extra+=meter||taskProgress(a.index,j.goals.length)
    update(task,taskContent(turn?manoeuvreIcon(turn.kind):icon(symbol,28),label+' '+tally,summary,extra))
    const talk=act&&act.kind!=='ball'&&act.kind!=='car'?act:null
    // Follow Game.toggleRide: a dismount remains available in a pedestrian
    // area, but an airborne player or a locked challenge cannot change rides.
    const canMount=p.grounded&&!p.gliding&&!g.lockedIn&&(!!r||!pedestrianArea(p))
    const nearby=!canMount||r?-1:act?.kind==='car'?act.ref:chapterAction||talk?g.nearestRide():-1
    const parked=g.crowd.parked[nearby]?.kind
    const target=r||parked||'board'
    const mountIcon=target==='bike'||target==='scooter'?'bike':target==='fork'||target==='board'?target:'car'
    const vehicle=parked?'使用'+rides[parked].name:canMount?r?'下车':'取长板':''
    const glyph=talk?.kind==='meetup'&&talk.ref===0?'phone':talk?.kind==='concert'?'music':talk?.kind==='cat'?'paw':
      talk?.kind==='diningChair'||talk?.kind==='buffet'?'bowl':talk?.kind==='photo'||talk?.kind==='springPhoto'||talk?.kind==='aerial'?'camera':
      talk?.kind==='street'?'navigation':'check'
    // Touch has one real mount button. Never duplicate it in the context row.
    update(el('context'),interactionMarkup(chapterAction||talk?.label||'',touch?'':vehicle,chapterAction?'person':glyph,mountIcon))
    const mode=p.gliding?'wings':r||'foot'
    if(mode!==this.oldMode){this.oldMode=mode;this.rideAt=t}
    if(!isDriving&&g.currentSpeed>.4)this.walked=true
    let help=''
    if(g.park.charge>0)help=`<b>${g.park.nearBall(p)?'射门':'纸飞机'}</b><span class="power">${bar(g.park.charge,'#ffda45')}</span>${Math.round(g.park.charge*100)}%`
    else if(act?.kind==='spray'&&g.spray>0&&!g.heatLevel){
      const timer=`水柱 ${Math.ceil(g.spray)} 秒　·　`
      help=timer+(g.canJetJump?touch?'点起飞，再点纸翼':key('空格')+' 水上飞　'+key('G')+' 展翼':'跳进池内，靠近池心的水柱')
    }
    else if(!a&&r&&g.heatLevel&&g.soundwave&&g.echo<=0&&g.crowd.police.some(v=>v.visible&&dist(p,v)<12.5)){
      help=touch?'点鸣笛 · 让巡逻车减速':key('Q')+' 扩音铃 · 让巡逻车减速'
    }
    else if(g.parcels){
      const q=g.parcels
      help=q.returning?'回进门左手边的蓝色服务台':q.near(p)<0?'面对货架　← A B C D　　E F G H →':'核对分区　要取 '+zoneName(q.wanted)
    }
    else if(hall&&!a&&!g.heatLevel)help=studyHint(g,hall)
    else if(inside&&!b.reading){
      const leg=b.leg
      if(b.active){
        help=act?.kind==='library'&&act.ref===1?'核对书脊　'+b.entry.code:
          leg?.via==='end'?'找 '+b.entry.code+'　·　'+b.entry.to.name:leg?.label||''
      }else if(!act){
        if(b.destination||g.waypoint)help=leg?.label||''
        else if(inLower(localLibrary(p),b.level))help='沿书库中央后梯回 2 楼'
        else if(b.level===1)help='大厅中央楼梯上 2 楼 · 左侧电梯到 5 楼'
        else if(b.level===2)help='大厅中央借书 · 右侧楼梯上 3 楼'
        else help='走廊尽头有楼梯 · '+(touch?'点左上角查看导览':key('L')+' 查看楼层导览')
      }
    }
    else if(!r&&p.z> -504&&p.z< -468&&abs(p.x-2)<11&&abovePad(p)<1.76&&!a&&!g.heatLevel)help='图书馆开放 · 上二楼找漂流借书卡'
    else if(g.tower.guiding)help=touch?'上推摇杆 · 沿阶上楼':key('W')+' 沿阶上楼 · 自动转弯'
    else if(g.hike.window)help=touch?'现在点跳跃 · 冲刺！':`${key('空格')} 现在加速！`
    else if(g.hike.surge>0)help='顺风冲刺 · '+g.hike.surge.toFixed(1)+' 秒'
    else if(g.hike.running&&g.hike.until<68&&g.hike.step<700)help='还有 '+max(0,g.hike.until-19)+' 阶进入加速区'
    else if(a?.countdown&&j?.time)help=''
    else if(a?.meetup){
      const m=a.meetup
      if(m.guiding&&!m.found(p))help=touch?'上推摇杆沿阶走 · 横推退出':key('W')+' 沿阶上楼 · 左右移动退出'
      else if(a.index===2&&!m.guiding&&m.atStair(p)&&!m.found(p))help='铁梯折返两次 · 三楼右转'
    }
    else if(a?.cargo)help=forkHint(a.cargo,p,touch,g.options.assist)
    else if(r==='fork')help=g.fork.load?(touch?'点落叉轻放 · 点抛出投掷':key('空格')+' 放下 '+key('Q')+' 抛出'):
      g.fork.near?(touch?'对准了 · 点叉起':'已对准 · '+key('空格')+' 叉起'):touch?'对准纸箱或路锥 · 点货叉':key('空格')+' 升降货叉 · 靠近纸箱或路锥'
    else if(a?.climb&&a.elapsed<5.51&&!a.climb.missed)help=touch?'点冲刺开关 · 亮带上点车铃':key('W')+' 骑行 '+key('Shift')+' 加速 '+key('Q')+' 响铃'
    else if(a?.descent&&a.elapsed<7.34)help=touch?'摇杆左右换道 · 松手回中':`${key('A')} 向左 ${key('D')} 向右 · 松手回中`
    else if(id==='football')help=a!.ballTime>0?'准备下一球':touch?'拖动瞄准 · 按住射门蓄力':`拖动瞄准 ${key('Q')} 蓄力射门 ${key('R')} 摆球`
    else if(id==='flight'&&a!.elapsed<8)help=touch?'左摇杆转弯和俯仰 · 按住爬升':`${key('S')} 抬头 ${key('W')} 俯冲 ${key('Shift')} 爬升`
    else if(goal&&(goal.kind==='drop'||goal.kind==='passenger')&&dist(p,goal)<45)help=touch?'向下拉摇杆，减速至 12 km/h 以下':`${key('S')} 减速至 12 km/h 以下`
    else if(id==='cats'&&p.ride&&u&&dist(p,u)<14)help='下车后靠近猫咪'
    else if(id==='photo'&&goal&&dist(p,goal)<goal.r)help=touch?'点相机取景':`${key('P')} 打开相机 · 拍下${goal.label}`
    else if(id==='race'&&a!.elapsed<5)help=touch?'直道按住加速，弯道轻推摇杆':`${key('Shift')} 直道加速 · 弯道轻点方向`
    else if(!a&&!g.heatLevel){
      if(r&&radiusOf(p)>.7&&p.grounded&&dist(p,PLACES[22])<20.24){
        help='小桥门限步行、骑行　汽车请走北面的新桥门'
      }else if(r&&p.grounded&&dist(p,PLACES[43])<16.43){
        help='老和山门 · 下车步行，登上 719 阶'
      }else if(r&&radiusOf(p)>.7&&p.grounded&&(dist(p,PLACES[15])<18||dist(p,PLACES[36])<18)){
        help='前方有车止柱　可下车步行或骑车通过'
      }else if(oldFoyer.inside(p)){
        if(!act)help='门厅尽头的展板上有一幅校园拼图'
      }else if(inWard(p.x,p.z)&&abovePad(p)<3.45){
        help='住院部 · 接待厅　出门右转可到门诊大厅'
      }else if(inClinic(p.x,p.z)&&abovePad(p)<3.6){
        if(act?.kind!=='eagle')help='穿过候诊区，在两个窗口之间挑战求是鹰眼'
      }else if(inShop(p.x,p.z)&&abovePad(p)<3.6&&act?.kind!=='shop'){
        const shop=inShop(p.x,p.z)
        help=r?'先下车，再走近柜台':shop==='market'?'到门口的收银台或自助机领取探索补给':shop==='coffee'?'向里走，靠近吧台点咖啡':shop==='yugu'?'到临街收银台领补给，靠近门口就行':shop==='post'?'到取件服务台帮忙找包裹':'古茗在进门右边，超市收银台在左边'
      }else if(inFirst(p.x,p.z)&&abovePad(p)<3.4){
        if(act?.kind!=='season')help=r?'先下车，到窗口点餐':'一食堂 · 靠近窗口尝尝节气菜'
      }else if(inFourth(p)){
        const {d,u}=fourthLocal(p)
        if(act?.kind!=='buffet'){
          if(u<fourthStairs.end&&d>fourthStairs.d)help='四食堂西侧楼梯 · 在半层平台转身'
          else if(abovePad(p)>fourthDeck-.32)help=d>19.47?'食天一隅 · 包厢区，出门可到点餐台':'食天一隅 · 过道旁自助称重，靠里点餐'
          else help=u<7.8?'四食堂 · 西门旁楼梯通往二楼食天一隅':'四食堂一楼 · 大众餐，西侧可上楼'
        }
      }else if(inEthnic(p)){
        if(act?.kind!=='buffet')help='民族餐厅 · 穿过中间过道，到窗口用餐'
      }else if(insideYishan(p)){
        const {u,d}=yLocal(p),meal=g.canteen
        if(meal.eating)help=meal.dish+'　·　食堂印章 '+meal.progress
        else if(meal.place)help='坐下歇会儿　·　靠近窗口可以取餐'
        else if(meal.carrying)help=meal.dish+'　·　找空椅坐下，出门自动打包'
        else if(act?.kind==='buffet')help='食堂印章 '+meal.progress+'　·　取餐后坐下盖章'
        else {
          if(d>29.71)help=p.y-yBase>yDeck-.32?'二楼东侧窗座 · 沿楼梯旁的通道回大厅':'一楼西侧窗座 · 沿楼梯旁的通道回大厅'
          else if(d<yFront.mid&&abs(u)>yFront.start&&p.y-yBase<1.293)help='怡膳堂 · 梯下避雨处，沿花格墙去正门'
          else if(d<0&&abs(u)>7.835||d>22.938&&abs(u)>24.18)help='怡膳堂 · 到平台转身，接着走另一段楼梯'
          else if(p.y-yBase>yDeck-.32)help='怡膳堂二楼 · 玫瑰简餐、怡家馆、小乐惠'
          else if(d<1.63)help='怡膳堂 · 直进一楼，向左或向右走外梯上二楼'
          else help='怡膳堂一楼 · 沿过道去风味窗口，两端有楼梯'
        }
      }else if(inDiner(p.x,p.z)&&abovePad(p)<8.7){
        if(abovePad(p)<.21&&act?.kind!=='lunch'&&act?.kind!=='shop')help='西边生活空间点咖啡、玩拉花，西餐台右侧上二楼'
        else if(abovePad(p)>4.5&&act?.kind!=='buffet')help=dineLocal(p.x,p.z).u<6?'窗前两边是自选餐和风味明档':'二楼自选餐厅 · 沿中间过道去取餐台'
      }else if(!p.grounded&&!p.gliding&&p.y-groundY(p.x,p.z)>1.58)help=touch?'点纸翼展开滑翔':`${key('G')} 展开纸翼`
      else if(!r&&g.park.nearBall(p))help=touch?'按住射门蓄力':`${key('Q')} 蓄力射门`
      else if(r&&g.soundwave&&t-this.rideAt<4)help=g.echo>.1?'扩音铃冷却 '+g.echo.toFixed(1)+' 秒':touch?'鸣笛触发扩音铃':`${key('Q')} 扩音铃 · 震飞路锥和纸箱`
      else if(!isDriving&&!chapterAction&&!talk&&g.introTime>39&&!this.walked)help=movementTip(touch,g.options)
      else if(!isDriving&&!chapterAction&&!talk&&g.introTime>54&&!touch)help=`${key('Shift')} 奔跑　${key('空格')} 跳跃`
      else if(isDriving&&r!=='board'&&t-this.rideAt>3.46&&t-this.rideAt<9.15&&!touch)help=p.gliding?'A / D 转弯 · Shift 爬升':`${key('Shift')} 加速 ${key('空格')} 手刹`
    }
    update(el('prompt'),prompt(help))
    update(el('combo'),g.chain?`<b>${g.combo} ×${g.chain}</b><span>${g.trick}</span>${bar(g.comboTTL/3.6,'#ffda45')}`:'')
    update(el('countdown'),a&&j?.time&&a.countdown>0?`<b>${Math.ceil(a.countdown)}</b><small>${j.type}</small>`:a&&j?.time&&a.elapsed<.56?'<b>GO!</b>':'')
    if(isDriving){
      const km=Math.round(g.currentSpeed*3.6),slope=r?slopeReading(p):0
      const hill=abs(slope)>=2?`<em class="grade-meter ${slope>0?'up':'down'}">${slope>0?'↗':'↘'} ${abs(slope)}%</em>`:''
      const mode=p.speed<-.44?'R':p.sliding?'DRIFT':p.boosting?'BOOST':''
      const meter=`<p>${icon(a?.descent?'book':'bolt',17)}<span class="fuel">${Array.from({length:a?.descent?totalPages:14},(_,i)=>`<i class="${(a?.descent?i<a.descent.count:p.boost>i*100/14)?'on':''}"></i>`).join('')}</span></p>`
      update(el('drive'),gauge(km,r?rides[r].name:'纸翼滑翔',mode,hill,meter))
    }else update(el('drive'),'')
    const canThrow=!this.rig.selfie&&(id==='football'||g.canThrowPlane)
    if(touch){
      const ball=g.park.nearBall(p)
      const labels=[r?'下车':target==='board'?'长板':'上车',r&&r!=='board'?'刹车':'跳跃',a?.climb?(a.climb.autoSprint?'冲刺中':'冲刺'):p.gliding?'爬升':r?'加速':'奔跑',a?.climb?'车铃':r?'鸣笛':ball?'射门':'纸机',p.gliding?'收翼':'纸翼']
      if(g.canJetJump)labels[1]='起飞'
      if(r==='fork'){
        labels[1]=a?.cargo?a.cargo.carrying?'码放':'叉起':g.fork.load?'落叉':g.fork.near?'叉起':g.fork.lift>.1?'落叉':'起叉'
        if(g.fork.load)labels[3]='抛出'
      }
      const flying=g.canTakeOff||p.y-groundY(p.x,p.z)>1.58
      const footOnly=inside||!!hall&&!a
      const state=[...labels,mountIcon,vehicle,canMount,flying,g.lockedIn,!!a?.descent,!!a?.cargo,footOnly,g.studying,canThrow].join()
      if(this.touchLabels!==state){
        const syms=[mountIcon,r==='fork'?'fork':r&&r!=='board'?'brake':'jump','bolt',r==='fork'&&g.fork.load?'plane':a?.climb?'bell':r?'speaker':ball?'ball':'plane','plane']
        el('actions').querySelectorAll<HTMLButtonElement>('button').forEach((b,i)=>{
          if(i===0){
            b.setAttribute('aria-label',vehicle||'使用长板')
          }
          if(i===2){
            b.title=a?.climb?'切换冲刺':'按住'+labels[i]+'（Shift）'
            if(a?.climb)b.setAttribute('aria-pressed',String(a.climb.autoSprint))
            else b.removeAttribute('aria-pressed')
          }
          update(b,icon(syms[i],21)+'<span>'+labels[i]+'</span>')
          if(i===3&&!r&&!canThrow)b.hidden=true
          else if(footOnly)b.hidden=i===0||i===4||i===3&&g.studying
          else if(a?.descent)b.hidden=i!==1
          else if(a?.cargo)b.hidden=i!==1&&i!==2
          else if(i===0)b.hidden=!canMount
          else if(i===4)b.hidden=inside||g.lockedIn||!flying&&!p.gliding
          else b.hidden=p.gliding&&(i===1||i===3)
        })
        this.touchLabels=state
      }
    }
  }
  private project(yaw:number){
    const {g}=this,{p,active}=g,c=this.rig.city.camera
    const w=viewport.width,h=viewport.height,used=new Set<string>(),target=g.target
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
        put(id,xx,yy,'edge',color,`<i><span style="transform:rotate(${a}rad)">${icon('navigation',19)}</span></i><b>${text||meters(dist(v,p))}</b>`)
        return
      }
      put(id,x,y,kind,color,(text?`<b>${text}</b>`:'')+(sym?`<i>${icon(sym,18)}</i>`:''))
    }
    if(g.books.available||g.seminar.available||insideTheatre(p)||!active&&insideStudy(p)){
      const b=g.books,hint=b.leg,to=b.target
      if(to&&hint&&hint.length>1.6&&!b.reading&&!b.near(to)){
        const q=hint.path.find(v=>dist(p,libPoint(v.u,v.d))>1.57)||hint.goal
        const next=libPoint(q.u,q.d)
        if(hint.length>2.36){
          const text=hint.via==='steps'&&b.level===1&&!b.active&&!b.destination&&!g.waypoint?'主楼梯 · 上 2F':
            q===hint.path.at(-1)?hint.label:meters(hint.length)
          mark('obj',next,p.y+1.211,'navigation','#ffdf68',text,'target')
        }
      }
      if(b.available&&!b.active&&!b.reading&&!b.destination&&!g.waypoint){
        const f=b.level,at=localLibrary(p)
        const sign=(id:string,u:number,d:number,label:string)=>{
          const v=libPoint(u,d),metres=dist(p,v)
          if(metres>2.5&&metres<24)mark(id,v,levels[f]+1.54,id,'#83f4d4',label,'lib-sign')
        }
        if(inLower(at,f))sign('stairs',flights[2].u,flights[2].from,'后梯 · 上 2F')
        else if(at.d<27.5){
          const lift=atLift(f)
          sign('lift',lift.u,lift.d,'电梯 · 1–5F')
          if(f>1){
            const s=flights.find(s=>s.bottom===f||f===5&&s.top===5)!
            sign('stairs',s.u,f===5?s.to:s.from,'楼梯 · '+(f===5?'下 4F':'上 '+s.top+'F'))
          }
        }
      }
      for(const [id,n] of this.positions)if(!used.has(id)){n.remove();this.positions.delete(id)}
      return
    }
    if(target&&!active?.cargo&&!active?.descent&&(!active?.climb||active.climb.missed)&&active?.job.id!=='football'){
      const d=dist(p,target),air=g.goal?.kind==='air'
      if(active?.meetup&&active.index===2&&active.meetup.atStair(p)){
        const y='y' in target&&typeof target.y==='number'?target.y:p.y
        if(!active.meetup.guiding&&!active.meetup.found(p)&&d>1.08)mark('obj',target,y+.783,'navigation','#77e5cc',d>6?'302':'','target')
      }else{
        const top=air?(g.goal?.y||0)+(g.goal?.r||6)+.6:groundY(target.x,target.z)+clamp(3.1+d*.018,2.9,13.4)
        const left=g.waypoint&&g.route.length>1&&!p.gliding?remaining(p,g.route):d
        if(d>(air?22:2.9))mark('obj',target,top,active?.meetup?'phone':'flag',active?.meetup?'#77e5cc':'#ffdb48',meters(left),'target')
      }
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
      if(inDiner(p.x,p.z)&&abovePad(p)<2.7&&!g.heatLevel){
        const cafe=dist(p,coffee)
        if(cafe>3.156&&cafe<19.4)mark('latte',coffee,1.91,'tea','#ffd4a6','生活空间 · 拉花','job')
      }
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
