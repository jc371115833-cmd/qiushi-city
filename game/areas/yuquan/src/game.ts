import {PERSONAL_RANGE,stopWheels} from '../../../engine/physics/wheels'
import {oldFoyer} from './world/buildings/gateHalls'
import {keyLabel} from '../../../engine/controls'
import {spectator} from './world/sports/stadium'
import {northGoal,fieldAt,shootingU} from './world/sports/athletics'
import {Reading,pages} from './activities/study/reading'
import {alertLevel} from './simulation/pursuit'
import {advancePursuit,clearAlert,createIncidentWindow,IMPACT_SPEED,raiseAlert,
  STOP_SECONDS,remainingStop,pursuitPace} from '../../../gameplay/pursuit'
import {WaveRun} from './activities/study/pendulum'
import {inMathHall,waveSpot,liftStops,terraceLift,mathDatum,decks,foyer,onMathTerrace,maths} from './world/buildings/mathCentre'
import {pedestrianArea} from './world/access'
import {indoors} from './world/shelter'
import {inFourth,fourthOrder,portions} from './world/dining/fourth'
import {inEthnic,ethnicOrder} from './world/dining/ethnic'
import {insideYishan,yOrder,yStalls} from './world/dining/yishan'
import {insidePing} from './world/sports/pingHall'
import {insideTheatre,hallLocal,houseVisit,onStage} from './world/buildings/theatre'
import {Flight} from './activities/flight/flight'
import {atLaunch,labStop} from './activities/flight/shots'
import {Encore} from './activities/concert/encore'
import {insideScience} from './world/buildings/scienceHall'
import {Forklift,StackRun,goldTime,silverTime} from './activities/delivery/loader'
import {RadioClub} from './activities/remote/remote'
import {Seminar} from './activities/study/seminar'
import {passMark} from './activities/study/defense'
import {insideLibrary} from './world/buildings/library'
import {insideStudy,studyFloor,studyLocal,studyPoint,type StudyHall} from './world/buildings/studyHalls'
import {studyCourses,studyName} from './world/buildings/studyDesks'
import {roomSeats,wingAt} from './world/buildings/studyWings'
import {Climb,isClimb} from './activities/sports/cycling'
import {Downhill,PAGE_TARGET,rollMap} from './activities/sports/downhill'
import type {HillChallenge} from './activities/sports/downhillChallenge'
import {guideposts,nearbyGuide} from './navigation/wayfinding'
import {HighFive} from './activities/study/highFive'
import {Meetup,meetingFriend} from './activities/study/meetup'
import {byWorksStair} from './world/buildings/worksStair'
import {inFlights} from './world/buildings/hillHalls'
import {padY,abovePad} from './world/grades'
import {type EagleRound,EAGLE_TARGET} from './activities/study/eagle'
import {eyeBoard,inClinic} from './world/buildings/clinic'
import type {LatteArt} from './activities/dining/latte'
import {ParcelRun,PARCEL_TIME,TEA_TIME,atCounter,zoneName,activityLabels,drinks,supplies} from './activities/delivery/errands'
import {TowerWalk,onTower,lakeHeading} from './world/buildings/towerWalk'
import {Hike} from './activities/sports/hike'
import {groundY} from './world/relief'
import {acceptPhoto,countSteps} from './activities/campusLife'
import {Campus,benchSites} from './world/campus'
import {Navigator} from './navigation/navigation'
import {walkGate,transferToTrail} from './navigation/trailMap'
import {Crowd} from './simulation/crowd'
import {campusInteraction} from './simulation/gestures'
import {striking,type Gesture} from '../../../gameplay/interaction'
import {shopFloor} from './world/streets/service'
import {blocksLine} from './world/streets/perimeter'
import {Playground} from './simulation/playground'
import type {FlightSuit} from './simulation/flightSuit'
import {drive,radiusOf,ridePoint,parkedY,speedOf,startGlide,stopPlayer} from './simulation/motion'
import {clamp,dist,abs,cos,sin,PI,max,min,hypot,heading,point,xy,move,wrap,vec,rng,nearestAlong,line,lerp,type V2} from './math'
import {underCherries} from './world/scenery/cherryBank'
import {advanceHour} from '../../../engine/daylight'
import {approachPitch,driveEntrances,PINS,PLACES,PHOTOS,SEALS,CATS,blossomShot} from './world/places'
import {JOBS,JOB_TARGET,idleLines,jobFor,rides,boardHint,type Job,type JobId} from './content'
import {type Journal,type Options,fresh,defaults} from './save'
import {addOnce,badgeCount,achievements} from './progress'
import {type Controls,type Event,type Sfx,type Ride,type Season,type Action,type SolidProp,spawnPlayer,neutral} from './state'
import {vehicleSpecs,type RideKind} from './simulation/vehicleSpecs'
import {SPECIAL_SECONDS,windows,specials,courseOf} from './activities/dining/seasons'
import {inFirst,menuPoints} from './world/dining/refectory'
import {inDiner,serving,buffetSide,LEVEL,stairsY} from './world/dining/dining'
import {poolAt,poolExit} from './activities/sports/freeSwim'
import {pools,deckY} from './world/sports/swimming'
import {SwimMeet,heatNames,poolSide} from './activities/sports/swim'
import {HALF_COURTS,Hoops,HOOPS_TARGET,nearCourt} from './activities/sports/hoops'
import {sites} from './world/survey'
import {poolSeat,works as poolSculptures} from './world/buildings/libraryPools'
import {inShallows,landing} from './world/scenery/jadePond'
import {Canteen} from './activities/dining/canteen'
import {LUNCH_TARGET} from './activities/dining/lunch'
export {ESCAPE_TIME} from '../../../gameplay/pursuit'
export const RIVAL_TIME=48
export class Game{
  suit?:FlightSuit
  concert:Encore|null=null
  wave:WaveRun|null=null
  aerial:Flight|null=null
  readonly fork=new Forklift()
  readonly rc=new RadioClub(this)
  readonly seminar=new Seminar(this)
  readonly books=new Reading(this)
  private studyExit?:{x:number,y:number,z:number,yaw:number}
  get studying(){return this.p.action==='bench'&&!!this.studyExit}
  readonly canteen=new Canteen(this)
  readonly hike=new Hike()
  readonly tower=new TowerWalk()
  public nav:Navigator
  public crowd:Crowd
  readonly interaction:ReturnType<typeof campusInteraction>
  public park:Playground
  p=spawnPlayer()
  events:Event[]=[]
  send=(e:Event)=>{this.events.push(e)}
  clock=0
  hour=9.3
  active:Season|null=null
  place=0
  route:V2[]=[]
  waypoint:(V2&{label:string;life?:boolean})|null=null
  private afterGate:{to:V2,path:V2[]}|null=null
  get walkAfterGate(){
    const to=this.waypoint
    if(!to||!this.changeAtGate)return []
    if(this.afterGate?.to!==to)this.afterGate={to,path:this.nav.path(walkGate,to)}
    return this.afterGate.path
  }
  heat=0
  private readonly incidents=createIncidentWindow()
  cooling=0
  capture=0
  stopRemaining=0
  seen=false
  combo=0
  chain=0
  comboTTL=0
  drift=0
  trick=''
  overrideHour:number|null=null
  fireworks=0
  drink=-1
  teaSeconds=0
  parcels:ParcelRun|null=null
  get teaActive(){return this.teaSeconds>0&&!this.active&&!this.parcels&&!this.hoops&&!this.hike.running}
  get brew(){return this.teaActive?drinks[this.drink]?.flavor:-1}
  get shop(){
    const p=this.p
    return p.grounded&&!p.gliding&&!p.ride&&abovePad(p)<.71&&!this.parcels&&!this.hoops&&!this.heatLevel&&!this.active?atCounter(p):-1
  }
  shopAction(counter:number,id:number,cup?:LatteArt){
    if(cup&&(counter!==8||!cup.strokes.length))return false
    if(counter!==this.shop||counter<0||!Number.isInteger(id)||id<0||id>2)return false
    const j=this.journal
    if(counter===0||counter===4||counter===6||counter===7||counter===8){
      const coffee=counter>=6
      const art=cup?.record(j)
      this.drink=coffee?id+3:id;this.teaSeconds=TEA_TIME+(art?.bonus||0)
      const v=drinks[this.drink],first=!coffee&&addOnce(j.teas,id)
      this.fx('heart',this.p,this.p.y+1.69,.899)
      const extra=first?'　新杯贴 +25 灵感':art?.prize?'　初次拉花 +'+art.prize+' 灵感':art?.bonus?'　拉花成功':''
      this.toast(v.name+' · '+v.effect,this.teaSeconds+' 秒内有效'+extra,'gold')
      if(first)j.score+=25
      if(first||art?.improved)this.save()
    }else if(counter===2){
      this.parcels=new ParcelRun(this.random)
      this.waypoint=null;this.route=[];this.park.charge=0
      this.face(-.04959,.114)
      this.toast('先找 '+this.parcels.name,'靠近带字母的蓝色货架牌，按互动键取件。','ok')
    }else{
      const goods=id===0?this.crowd.pets.map((v,i)=>({x:v.x,z:v.z,label:'找猫 · '+v.name,done:j.cats.includes(i)})):
        id===1?SEALS.map(([x,z],i)=>({x,z,label:'纪念章 '+(i+1),done:j.seals.includes(i)})):
        PHOTOS.map((v,i)=>({x:v.from.x,z:v.from.z,label:'取景 · '+v.name,done:j.photos.includes(i)}))
      const pending=goods.filter(v=>!v.done)
      if(!pending.length){this.toast(supplies[id].name+' · 已全部收集','换一种补给试试吧');return true}
      const item=pending.reduce((a,b)=>dist(a,this.p)<dist(b,this.p)?a:b)
      this.showMapTarget(item.x,item.z,item.label)
      this.toast('拿到'+supplies[id].name,'已标在地图上　'+item.label,'ok')
    }
    this.introTime=0;this.sfx('collect')
    return true
  }
  private pickParcel(){
    const r=this.parcels
    if(!r)return
    const event=r.take(this.p)
    if(event==='finish'){
      const t=Math.max(.01,PARCEL_TIME-r.remaining),j=this.journal
      const record=j.parcelBest===0||j.parcelBest>t
      j.parcelBest=record?t:j.parcelBest
      const points=80+(record?50:0)+Math.round(r.remaining)
      j.score+=points;this.parcels=null
      this.sfx('success');this.fx('confetti',this.p,this.p.y+1.55,1.285)
      this.toast('三件签收 · '+t.toFixed(2)+' 秒',(record?'新纪录！':'谢谢同学！')+'　+'+points+' 灵感','gold')
      this.save()
    }else if(event==='wrong'){
      this.sfx('fail',.51)
      this.toast('找错货架 · 扣 3 秒','这件是 '+zoneName(r.wanted),'bad')
    }else if(event==='picked'){
      this.sfx('collect');this.fx('spark',this.p,this.p.y+1.32,.69)
      this.toast('已取 '+r.index+' / 3',r.returning?'回到进门左边的取件台交件':'下一件去 '+zoneName(r.wanted),'ok')
    }
  }
  meal=-1
  remainingMeal=0
  get mealActive(){return this.remainingMeal>0&&!this.parcels&&!this.active&&!this.hoops&&!this.hike.running}
  get flavor(){return this.mealActive?courseOf(this.meal):-1}
  private counter(){
    const p=this.p
    if(p.ride||p.gliding||!p.grounded||abovePad(p)>.6||this.active||this.hoops||this.heatLevel||!inFirst(p.x,p.z))return -1
    let nearest=-1,best=4.48
    for(const [i,spot] of menuPoints.entries()){
      const delta=dist(p,spot)
      if(delta<best){best=delta;nearest=i}
    }
    return nearest
  }
  taste(id:number){
    if(!Number.isInteger(id)||!specials[id]||courseOf(id)!==this.counter())return false
    this.meal=id;this.remainingMeal=SPECIAL_SECONDS
    const effect=windows[courseOf(id)]
    const first=addOnce(this.journal.dishes,id)
    this.sfx('collect');this.fx('confetti',this.p,this.p.y+1.72,.81)
    this.toast(`${specials[id][1]} · ${effect.effect}`,effect.text+(first?'  +15 灵感':''),'gold')
    if(first){this.journal.score+=15;this.save()}
    return true
  }
  moon=false
  endless=false
  paintStorm=false
  hoops:Hoops|null=null
  swim:SwimMeet|null=null
  spring=false
  private springSpent=false
  soundwave=false
  echo=0
  spray=0
  cameraMode=0
  touch=false
  friendly=false
  introTime=0
  private nearCheck=0
  private routeCheck=0
  private routeRetry=0
  private routeStart=xy(0,0)
  private marked=''
  private gateCheck=0
  private fence=0
  private bigImpact=0
  private lastSound=-Infinity
  private lastStep=0
  private timeSinceSave=0
  private resettle=0
  private random=rng(7806)
  private lastPlace=0
  constructor(public world:Campus,public journal:Journal=fresh(),public options:Options=defaults()){
    this.nav=new Navigator(world);this.crowd=new Crowd(world,this.nav)
    this.interaction=campusInteraction(this,()=>this.reportIncident())
    this.nav.setParking(this.crowd.parked)
    this.park=new Playground(world)
    this.hour=options.clock
    this.seminar.gold=journal.paperBest>=passMark
    this.spring=journal.hoopsBest>=HOOPS_TARGET
    this.soundwave=journal.lunchBest>=LUNCH_TARGET
  }
  get goal(){return this.active?.job.goals[this.active.index]||null}
  get changeAtGate(){
    return !!(this.p.ride&&this.waypoint&&!this.active&&transferToTrail(this.p,this.waypoint))
  }
  get target(): (V2&{label:string})|null {
    const a=this.active
    if(a){
      if(a.meetup)return a.meetup.target(this.p,a.index)
      if(a.job.id==='escape'&&a.index===1)return null
      if(a.job.id==='football')return {...this.park.ball,label:'足球'}
      if(a.job.id==='cats'&&this.goal){const p=this.crowd.pets[this.goal.ref!];return {...p,label:this.goal.label}}
      if(a.job.id==='escape'){
        const p=this.park.things.filter(v=>v.course&&!v.knocked).sort((u,v)=>dist(this.p,u)-dist(this.p,v))[0]
        if(p)return {...p,label:'条纹路锥'}
      }
      return this.goal
    }
    return this.changeAtGate?walkGate:this.waypoint
  }
  get heatLevel(){return alertLevel(this.heat)}
  get progress(){return badgeCount(this.journal)}
  get currentSpeed(){return this.active?.descent?this.p.speed:speedOf(this.p)}
  private get handsFree(){
    const p=this.p
    return !this.stopRemaining&&!this.suit?.active&&p.grounded&&!p.ride&&!p.gliding&&p.action==='none'&&!this.lockedIn&&!this.books.available&&
      !this.canteen.carrying&&!this.hike.running&&!this.tower.guiding&&!this.tower.landing
  }
  get canGesture(){return this.handsFree&&!this.park.charge}
  // Charging occupies the hands for gestures but must not cancel its own release.
  get canThrowPlane(){return this.handsFree&&!striking(this.interaction.action)&&!indoors(this.p)}
  perform(kind:Gesture,yaw:number){
    if(!this.canGesture||!this.interaction.begin(kind,yaw))return false
    if(striking(this.interaction.action))this.p.vx=this.p.vz=this.p.speed=0
    if(kind!=='wave')this.sfx('swoosh',.5)
    return true
  }
  get lockedIn(){return !!this.active?.meetup?.greeting||!!this.swim||!!this.concert||!!this.wave||!!this.aerial||this.rc.open||!!this.seminar.round||!!this.parcels||!!this.hoops||!!this.active?.climb||!!this.active&&['morning','race','escape','finale','football','soup','flight','downhill','cargo'].includes(this.active.job.id)}
  get ridgeLaunch(){return this.journal.hikeBest>0&&dist(this.p,sites.ridge)<13.6&&!this.active}
  get canTakeOff(){return this.unlockedFlight||this.brew===5||this.ridgeLaunch||(!this.active&&onTower(this.p))}
  get unlockedFlight(){return !!this.journal.jobs.flight}
  isLocked(j:Job){return j.id==='finale'&&this.progress<JOB_TARGET}
  get hasRecord(){return this.journal.score>0||this.journal.km>.015||this.progress>0||this.journal.life.plan!=='free'}
  sfx(name:Sfx,vol=1){this.send({type:'sfx',name,vol})}
  toast(title:string,comment?:string,tone:'ok'|'bad'|'plain'|'gold'='plain'){this.send({type:'toast',title,comment,tone})}
  fx(kind:'confetti'|'spark'|'air'|'paper'|'heart'|'smoke'|'firework'|'dust',at:V2=this.p,y=1,size=1){
    this.send({type:'fx',kind,x:at.x,z:at.z,y,size})
  }
  save(){
    this.awardAchievements()
    this.queueSave()
  }
  private queueSave(){
    this.timeSinceSave=0
    this.send({type:'save'})
  }
  private awardAchievements(){
    const j=this.journal
    let changed=false
    for(const {name,description,count,target} of achievements){
      if(j.achievements.includes(name)||count(j)<target)continue
      j.achievements.push(name)
      j.score+=80;changed=true
      this.toast('成就 · '+name,description+'   +80 灵感','gold')
      this.sfx('collect',.9)
    }
    return changed
  }
  begin(landing=0,quickRide?:{challenge?:HillChallenge}){
    // A direct arrival must never announce the gate before its real stop.
    // As with map travel, the first simulation step records the visit.
    this.gateCheck=0
    // A quick ride goes straight to the library. Save the introduction for
    // the player's first ordinary arrival at the gate.
    if(quickRide){this.start('downhill',quickRide.challenge);return}
    const stop=PLACES[landing]
    const arrived=landing>0&&stop&&this.travel(stop,stop.yaw,false,approachPitch[landing])
    if(!arrived){
      this.send({type:'camera',yaw:0,pitch:.042})
      this.send({type:'place',placeId:0,name:'正大门',zone:'浙大路 38 号',first:false})
    }
    if(!this.journal.intro){
      if(!arrived)this.introTime=60
      this.journal.intro=true;this.save()
    }
  }
  private face(yaw:number,pitch?:number){this.p.yaw=yaw;this.send({type:'camera',yaw,pitch})}
  private dropTemp(){
    const parked=this.crowd.parked
    for(let i=parked.length-1;i>=0;i--)if(parked[i].temporary)parked.splice(i,1)
  }
  private mount(r:Ride,announce=true){
    const p=this.p
    stopPlayer(p)
    if(p.ride?.kind==='fork')this.fork.release(p)
    p.ride=r;p.x=r.x;p.z=r.z;p.y=parkedY(r);p.boost=100
    this.nav.setParking(this.crowd.parked,r)
    this.face(r.yaw);this.park.charge=0
    if(this.waypoint){this.marked='';this.updateRoute()}
    // Short rides can end before autosave. Capture the vehicle while it is
    // still mounted so the shared profile and the local journal agree.
    if(addOnce(this.journal.rides,r.kind))this.save()
    this.sfx('start',.69)
    if(announce){
      this.introTime=0
      const key=keyLabel('mount')
      if(r.kind==='board')this.toast(...boardHint(this.touch),'ok')
      else this.toast(rides[r.kind].name,r.kind==='fork'
        ? this.touch?'货叉对准纸箱 · 点叉起和抛出':'空格升降货叉 · Q 抛出纸箱 · '+key+' 下车'
        : this.touch?'上推摇杆加油 · 向下刹车或倒车':'W 加速 · S 刹车或倒车 · '+key+' 下车','ok')
    }
    if(this.active?.job.id==='cats')this.toast('到猫附近先下车',this.touch?'靠近后点摸猫按钮':'步行靠近后按 E 摸猫')
  }
  private dismount(announce=true){
    const p=this.p,r=p.ride
    if(!r)return
    const height=p.y
    const u=move(p,p.yaw,0,vehicleSpecs[r.kind].width*.5+.84)
    if(r.kind==='fork')this.fork.release(p)
    p.ride=null;stopPlayer(p)
    this.nav.setParking(this.crowd.parked)
    const tread=stairsY(u.x,u.z)
    if(r.deck!==undefined||height-padY(p.x,p.z)>.2&&inDiner(p.x,p.z)){
      p.y=height
      if(!this.world.hit(u.x,u.z,.42,height)&&Math.abs((tread!==null?tread+padY(u.x,u.z):this.world.roof(u.x,u.z,height))-height)<.22){p.x=u.x;p.z=u.z}
    }else{Object.assign(p,this.world.clearSpot(u.x,u.z,.42,p));p.y=groundY(p.x,p.z)}
    this.sfx('tap')
    const joining=this.waypoint&&dist(p,walkGate)<12&&transferToTrail(p,this.waypoint)
    if(this.waypoint){this.marked='';this.updateRoute()}
    if(announce)this.toast(joining?'接续步行导航':'已下车',joining?'穿过老和山门，沿求是小路上山':r.kind==='board'?'长板随时可取':'停在原地的车可以再骑')
  }
  nearestRide(){
    let best=PERSONAL_RANGE,index=-1
    for(let i=0;i<this.crowd.parked.length;i++){
      const ride=this.crowd.parked[i]
      const personal=ride.kind==='bike'||ride.kind==='scooter'||ride.kind==='board'
      const d=personal?dist(this.p,ride):ridePoint(this.p,ride)
      if(!personal&&d>=3.32)continue
      if(d<best&&abs(parkedY(ride)-this.p.y)<1.24&&!blocksLine(this.p,ride)){best=d;index=i}
    }
    return index
  }
  private canCollectRide(){
    const area=pedestrianArea(this.p)
    if(!area)return true
    this.toast(...area.walk)
    return false
  }
  toggleRide(){
    if(this.stopRemaining)return
    if(this.suit?.active){this.toast('卸甲后可以骑车','地面按 G 卸甲，空中再按穿甲键卸甲、G 穿甲拉起');return}
    if(this.lockedIn){this.toast('这次挑战有指定玩法','可从暂停菜单重试或退出');return}
    if(this.p.gliding||!this.p.grounded){this.toast('着地后再换车');return}
    if(this.p.ride){this.dismount();return}
    const i=this.nearestRide()
    if(i<0)this.summon('board')
    else if(this.canCollectRide())this.mount(this.crowd.parked[i])
  }
  summon(kind:RideKind,force=false,at:V2=this.p,yaw=this.p.yaw){
    if(this.stopRemaining&&!force)return false
    if(this.suit?.active&&!force){this.toast('请先降落并卸甲');return false}
    if(!force&&(this.lockedIn||this.p.gliding||!this.p.grounded)){this.toast('当前无法换车');return false}
    if(!force&&!this.canCollectRide())return false
    if(kind==='fork'&&!this.journal.jobs.cargo&&!force){
      this.toast('完成「师兄说就一箱」解锁叉车','去液压楼门前找阿策');return false
    }
    if(kind==='patrol'&&!this.journal.jobs.escape&&!force){
      this.toast('完成「路锥大作战」即可呼叫','也可以找找校园里的巡游体验车');return false
    }
    const radius=max(.41,vehicleSpecs[kind].length*.5)
    const p=this.p
    let pos:V2,deck:number|undefined
    if(!force&&p.y>groundY(p.x,p.z)+.76){
      // Test the footprint on the current floor before spawning. The
      // nearest clear patch at street level may be many storeys below.
      deck=p.y
      pos={x:p.x,z:p.z}
      const clear=[-1,0,1].every(sign=>{
        const q=move(p,yaw,sign*(radius-.38))
        return !this.world.hit(q.x,q.z,Math.max(.39,vehicleSpecs[kind].width*.51),p.y+.025)
          &&abs(this.world.roof(q.x,q.z,p.y)-p.y)<.22
      })
      if(!clear){this.toast('这里没有足够的空间','到开阔的平地再换车');return false}
    }else pos=this.world.clearSpot(at.x,at.z,radius,at)
    this.dropTemp()
    const ride:Ride={...pos,deck,yaw,kind,temporary:true}
    this.crowd.parked.push(ride)
    this.mount(ride,!force);return true
  }
  toggleWings(){
    if(this.stopRemaining)return
    if(this.suit?.falling){this.suit.rearm();return}
    if(this.suit?.active){this.suit.unequip();return}
    if(this.lockedIn){this.toast('挑战中暂时收好纸翼');return}
    const p=this.p
    if(p.gliding){p.gliding=false;this.toast('已收起纸翼','再次展开可滑翔');return}
    if(byWorksStair(p)){this.toast('离开外廊再展开纸翼');return}
    if(inFlights(p.x,p.z)&&abovePad(p)<29.98){this.toast('到楼顶再展开纸翼');return}
    if(onMathTerrace(p)&&this.world.ceiling(p.x,p.z,p.y+1.76,p.y+17)<Infinity){this.toast('走出格架再展开纸翼');return}
    if(indoors(p)){this.toast('室外才能展开纸翼');return}
    const launched=p.grounded
    if(!this.canTakeOff&&(launched||p.y-groundY(p.x,p.z)<1.58)){
      this.toast('升空后展开纸翼','踩薄荷色弹跳盘升空，或完成「老和山来信」解锁平地起飞')
      return
    }
    const initialClimb=p.vy
    if(p.ride?.kind==='fork')this.fork.release(p)
    if(p.ride){p.ride=null;this.nav.setParking(this.crowd.parked)}
    this.tower.reset()
    startGlide(p)
    if(launched){p.vy=29;p.y+=.55}
    else p.vy=clamp(initialClimb,-2.8,17)
    this.sfx('whoosh');this.toast('纸翼已展开',this.touch?'左右转向 · 下拉抬头 · 按住爬升':'A / D 转弯 · W 俯冲 · S 抬头 · Shift 爬升')
    this.face(p.yaw)
  }
  showMapTarget(x:number,z:number,label:string,life=false){
    if(this.active){this.toast('当前正在追踪委托','先完成委托，或从暂停菜单退出');return}
    if(this.books.available)this.books.pause()
    const pt=this.world.clearSpot(x,z,1.35)
    this.waypoint={...pt,label}
    if(life)this.waypoint.life=true
    this.marked='';this.routeCheck=0;this.introTime=0
    this.updateRoute()
    this.sfx('tap')
  }
  // Travel and returning to the menu both leave any activity tied to a
  // location. Pause reading before replacing the player so its bookmark lives.
  private leaveLocation(){
    this.interaction.cancel()
    this.suit?.reset()
    this.studyExit=undefined
    this.exitCourt();this.leaveSwim();this.leaveConcert();this.leaveWave();this.leaveFlight();this.rc.leave()
    this.seminar.leave();this.seminar.stand();this.books.pause(false);this.canteen.reset()
    this.hike.reset();this.tower.reset();this.parcels=null
    if(this.p.ride?.kind==='fork')this.fork.release(this.p)
  }
  returnToTitle(){
    this.leaveJob('replace');this.leaveLocation();this.clearHeat()
    this.p=spawnPlayer()
    this.dropTemp()
    this.crowd.resetParking()
    this.park.planes.length=0
    this.park.charge=this.park.cooldown=0
    for(const item of this.park.things)this.park.reset(item)
    this.place=this.lastPlace=this.nearCheck=this.routeCheck=this.resettle=0
    this.route=[];this.waypoint=this.afterGate=null;this.marked=''
    this.teaSeconds=this.remainingMeal=this.introTime=this.fireworks=0
    this.echo=this.spray=this.cameraMode=this.fence=this.bigImpact=0
    this.combo=this.chain=this.comboTTL=this.drift=0
    this.trick='';this.overrideHour=null;this.springSpent=false;this.lastSound=-Infinity
    this.events.length=0
  }
  travel(v:V2,yaw=0,force=false,pitch?:number){
    if(!force&&(this.swim||this.concert||this.wave||this.aerial||this.rc.open||this.seminar.round||this.parcels||this.hoops||this.active||this.heatLevel)){this.toast('挑战或追逐中无法传送');return false}
    const p=this.p
    this.leaveLocation()
    if(p.ride){p.ride=null;this.nav.setParking(this.crowd.parked)}
    const next=this.world.clearSpot(v.x,v.z,.67)
    stopPlayer(p);Object.assign(p,next)
    p.jumpLock=p.padLock=0
    this.resettle=this.bigImpact=this.fence=0
    this.park.charge=this.park.cooldown=0
    const floor=shopFloor(p.x,p.z)
    p.y=max(groundY(p.x,p.z),floor>0?padY(p.x,p.z)+floor:0);p.boost=100
    this.face(yaw,pitch)
    this.sfx('whoosh',.83)
    this.routeCheck=0;this.nearCheck=0;this.introTime=0
    // The HUD may render a travel frame before the first physics step.
    // Update its label now. Collection and rewards remain tick-driven.
    this.place=this.closestPlace().next
    this.lastPlace=-1
    return true
  }
  pinSpot(){
    const p=this.p
    if(!this.canGesture||this.active||this.heatLevel||indoors(p)||abs(p.y-groundY(p.x,p.z))>.75){
      this.toast('请在自由探索时到室外站稳再存点')
      return
    }
    this.journal.pin={x:p.x,z:p.z,yaw:p.yaw}
    this.save()
    this.toast('已记下当前位置','Shift+R 返回个人存点')
  }
  recallSpot(){
    const pin=this.journal.pin
    if(!pin){this.toast('步行时按 '+keyLabel('pin')+' 保存个人存点');return false}
    if(this.suit?.active||this.hike.running||this.tower.guiding||this.tower.landing||this.canteen.carrying){
      this.toast('请先结束当前活动或卸甲');return false
    }
    if(!this.travel(pin,pin.yaw))return false
    this.toast('已返回个人存点')
    return true
  }
  rescue(){
    if(this.heatLevel&&!this.active){this.toast('请先摆脱追逐');return}
    this.interaction.cancel()
    this.suit?.reset()
    if(this.active?.meetup?.greeting)return
    if(this.swim){this.leaveSwim();return}
    if(this.concert){this.leaveConcert();return}
    if(this.aerial){this.leaveFlight();return}
    if(this.wave){this.leaveWave();return}
    if(this.rc.open){this.rc.run?.recall();return}
    const a=this.active,p=this.p
    if(this.seminar.round){this.seminar.leave();return}
    if(this.parcels){this.parcels=null;this.toast('已结束取件');return}
    if(a?.meetup&&a.index===2&&a.meetup.atStair(p)){
      if(this.resettle>0)return
      this.resettle=.64
      stopPlayer(p)
      Object.assign(p,a.meetup.regroup())
      this.face(heading(p,a.meetup.corner),.139)
      this.toast('已回到外梯平台','继续沿外廊前进')
      return
    }
    if(a?.job.id==='football'){this.resetBall();this.toast('重新摆球');return}
    if(a?.job.id==='flight'){this.relaunch();return}
    if(a?.cargo){
      if(a.countdown||this.resettle>0||a.cargo.moving)return
      this.resettle=.761;stopPlayer(p);a.cargo.reset(p)
      this.face(p.yaw,.581);a.elapsed+=2;a.remaining=a.job.time-a.elapsed
      this.toast('回到作业区','保留已码放的箱子 · 加时 2 秒')
      return
    }
    if(p.ride?.kind==='fork')this.fork.release(p)
    if(a?.descent){this.start('downhill',a.descent.challenge);return}
    if(a?.climb){
      if(this.resettle>0||a.countdown)return
      this.resettle=1.3
      const {x,z,yaw,h}=a.climb.respawn()
      stopPlayer(p);Object.assign(p,{x,z,y:h})
      if(p.ride)Object.assign(p.ride,{x,z,yaw,deck:undefined})
      this.face(yaw);this.updateRoute()
      this.toast(a.index?'回到第 '+a.index+' 道旗门':'回到起点','计时继续')
      return
    }
    if(this.capture>.16){this.toast('先摆脱围堵');return}
    if(!a&&!this.heatLevel){
      const area=pedestrianArea(p)
      if(area?.exit){
        this.travel(area.exit,area.exit.yaw,true)
        this.toast('回到'+area.exit.label)
        return
      }
    }
    if(this.resettle>0)return
    this.hike.reset();this.tower.reset()
    this.resettle=1.8
    let low=Infinity,spot:V2|null=null,angle=p.yaw
    for(const {a,b,road} of this.world.paths){
      if(road.w<5)continue
      const t=nearestAlong(p.x,p.z,a,b),pt=vec(line(a,b,t)),d=dist(p,pt)
      if(d>=low||this.world.hit(pt.x,pt.z,1.5)||blocksLine(p,pt))continue
      low=d;spot=pt;angle=heading(vec(a),vec(b))
    }
    if(!spot){this.toast('附近没有可用道路','请靠近同一侧的道路再试');return}
    if(abs(wrap(angle-p.yaw))>PI*.5)angle+=PI
    stopPlayer(p);Object.assign(p,spot);p.y=groundY(p.x,p.z)
    this.face(angle)
    if(p.ride)Object.assign(p.ride,spot,{yaw:angle,deck:undefined})
    this.toast('回到最近的道路','已扶正朝向')
  }
  start(id:JobId,challenge?:HillChallenge){
    if(this.stopRemaining){this.toast('请等待停车劝导结束');return false}
    const j=jobFor(id)
    if(this.isLocked(j)){this.toast('毕业展还差 '+(JOB_TARGET-this.progress)+' 枚签名','完成不同委托可以获得签名');return false}
    this.leaveJob('replace')
    this.clearHeat()
    this.fireworks=0;this.overrideHour=null
    this.waypoint=null;this.combo=0;this.chain=0;this.drift=0
    const [x,z,yaw]=j.starts
    this.travel({x,z},yaw,true)
    this.active={job:j,index:0,elapsed:0,remaining:j.time,spilled:0,cones:0,countdown:j.time?2.25:.48,warning:0,strikes:0,lap:[],ballTime:0}
    if(j.ride)this.summon(j.ride,true,{x,z},yaw)
    if(id==='meetup')this.active.meetup=new Meetup()
    if(id==='cargo'){this.active.cargo=new StackRun();this.face(yaw,.581)}
    if(isClimb(id))this.active.climb=new Climb(id,this.journal.bikeRuns[id])
    if(j.id==='downhill'){this.active.descent=new Downhill(challenge);this.p.boost=0}
    if(j.id==='escape')this.park.startCourse()
    if(j.id==='football')this.resetBall()
    if(j.id==='flight'){
      startGlide(this.p,55+padY(this.p.x,this.p.z));this.face(PI)
    }
    if(j.id==='finale')this.overrideHour=18.35
    if(j.id==='cats')for(let i=0;i<CATS.length;i++)Object.assign(this.crowd.pets[i],CATS[i])
    this.routeCheck=0;this.marked='';this.updateRoute()
    this.send({type:'jobState',id,status:'start'})
    this.sfx('ring')
    return true
  }
  abort(announce=true){
    if(!this.active)return
    this.leaveJob('abort')
    if(announce)this.toast('已返回自由探索','随时可以从委托册重新开始')
  }
  private leaveJob(reason:'replace'|'abort'|'win'|'loss'){
    const a=this.active
    if(!a)return
    this.send({type:'jobState',id:a.job.id,status:reason})
    this.active=null;this.overrideHour=null;this.route=[];this.waypoint=null
    if(a.job.id==='escape')this.clearHeat()
    if(a.cargo)this.stowForklift()
    if(a.descent||a.climb){stopPlayer(this.p);this.p.boost=100}
    // A win keeps the wings open. Replacing the session supplies its own spawn.
    if(a.job.id==='flight'&&(reason==='abort'||reason==='loss')){
      const [x,z,yaw]=a.job.starts
      this.travel({x,z},yaw,true)
    }
  }
  private stowForklift(){
    // Loaner belongs to the yard. It must not bypass the unlock when
    // leaving early or remain under the next run's first pallet.
    if(this.p.ride?.kind!=='fork')return
    this.dismount(false);this.dropTemp()
    this.nav.setParking(this.crowd.parked)
    this.face(this.p.yaw,.15)
  }
  private end(win:boolean,reason:string){
    const a=this.active
    if(!a)return
    const {job,elapsed}=a
    const record=this.journal.jobs[job.id],first=!record
    const b=a.descent,hill=b?{pages:b.count,peak:b.peak,chain:b.bestChain,missed:b.missed,challenge:b.challenge}:undefined
    const cargo=a.cargo?.score(elapsed)
    const climb=a.climb?.score(record?.best)
    const best=win&&(!record||(b&&b.count!==this.journal.hillPages?b.count>this.journal.hillPages:record.best>elapsed))
    const ratio=job.time?elapsed/job.time:0
    const medal=!win?0:cargo?(elapsed<=goldTime?3:elapsed<=silverTime?2:1):a.climb?(elapsed<=a.climb.course.gold?3:elapsed<=a.climb.course.silver?2:1):b?(b.count>=16?3:b.count>=12?2:1):(ratio<.65&&a.spilled<27?3:ratio<.86?2:1)
    const prize=win?Math.round((first?1:.33)*job.prize)+medal*20:0
    if(win){
      this.journal.jobs[job.id]={time:elapsed,best:best?elapsed:record!.best,medal:max(medal,record?.medal||0),count:(record?.count||0)+1}
      this.journal.score+=prize
      if(job.id==='race'&&best)this.journal.lap=a.lap
      if(a.climb&&best)this.journal.bikeRuns[a.climb.id]={splits:a.climb.splits,trail:a.climb.trail}
      if(b&&best){this.journal.hillPages=b.count;this.journal.hillLap=b.trail}
      if(job.id==='cats')this.journal.buddy=0
      this.fx('confetti',this.p,this.p.y+1.75,3.11)
      this.sfx('success')
    }else this.sfx('fail')
    this.leaveJob(win?'win':'loss')
    if(job.id==='finale'&&win){
      this.fireworks=58;this.overrideHour=19.45;this.send({type:'celebrate'})
    }
    this.save()
    this.send({type:'result',result:{job,win,reason,calls:a.meetup?.calls,time:elapsed,best,prize,medal,first,hill,climb,cargo}})
  }
  private advance(){
    const a=this.active
    if(!a)return
    const current=this.goal
    this.sfx('ring')
    this.fx(current?.kind==='air'?'air':'confetti',this.p,this.p.y+1.1,1.2)
    a.index++;a.warning=0
    if(!a.climb)this.p.boost=clamp(this.p.boost+28,0,100)
    if(a.index>=a.job.goals.length){
      if(a.job.id==='race'&&a.elapsed>=RIVAL_TIME)this.end(false,'小伍抢先冲线。直道持续加速，弯道提前松开方向。')
      else this.end(true,a.job.outro)
    }else{
      this.routeCheck=0;this.marked='';this.updateRoute()
      if(a.job.id==='flight')this.p.vy=max(this.p.vy,-1.4)
      if(current?.kind==='drop')this.toast('热汤送达','下一站 · '+this.goal?.label,'ok')
      if(current?.kind==='passenger')this.toast('已上车 '+a.index+' / 4','下一站 · '+this.goal?.label,'ok')
    }
  }
  resetBall(){
    const phase=this.active?.index||0,spot=fieldAt(shootingU,[0,-5.4,5.4][phase]??0)
    this.park.reset(this.park.ball,spot.x,spot.z)
    const yaw=heading(this.park.ball,northGoal),p=this.p
    stopPlayer(p);Object.assign(p,move(this.park.ball,yaw,-1.8));p.y=groundY(p.x,p.z);this.face(yaw)
    if(this.active)this.active.ballTime=0
    this.sfx('whistle',.45)
  }
  private relaunch(){
    const g=this.goal
    if(!g)return
    const p=this.p
    stopPlayer(p)
    p.x=g.x;p.z=g.z-47
    startGlide(p,(g.y||12)+4.3)
    p.boost=100;this.face(PI)
    this.toast('重新起飞','瞄准前面的风环')
  }
  leaveFlight(){
    if(!this.aerial)return
    this.aerial=null
    this.send({type:'aerial'})
  }
  shootAerial(){
    const ref=this.aerial?.framed()??-1
    if(!this.aerial)return false
    this.sfx('shutter')
    if(ref<0||!addOnce(this.journal.aerial,ref))return false
    this.journal.score+=60
    this.save()
    return true
  }
  photograph(ref:number){
    this.sfx('shutter')
    if(!this.active&&acceptPhoto(this.journal.life,ref))this.finishClub()
    if(ref<0){
      if(this.active?.job.id==='photo')this.toast('还没有拍到目标','把目标地标对准画面中央，试着拉远一点')
      return
    }
    if(addOnce(this.journal.photos,ref)){
      this.journal.score+=50;this.toast('影集 · '+PHOTOS[ref].name,'首次拍摄 +50 灵感','gold');this.save()
    }
    if(this.active?.job.id==='photo'&&this.goal?.ref===ref)this.advance()
  }
  private finishClub(){
    const dorm=PLACES[10]
    this.showMapTarget(dorm.x,dorm.z,'一舍 · 回宿舍',true)
    this.toast('社团活动完成','回一舍，找室友写下今天的日记。','gold')
    this.sfx('success');this.save()
  }
  private activities(dt:number,impact:number){
    const a=this.active,g=this.goal,p=this.p
    if(!a||!g)return
    a.elapsed+=dt;a.warning=max(0,a.warning-dt)
    if(a.job.time){
      a.remaining=a.job.time-a.elapsed
      if(a.remaining<=0){this.end(false,'时间到了。熟悉路线后再跑一次吧。');return}
    }
    if(a.meetup){
      const shared=a.meetup.shared
      if(a.meetup.step(p,a.index,dt)){
        this.advance()
        if(a.index===1)this.toast('麦芽 · 我刚上楼了！','我在红楼 302，左边有铁楼梯。','ok')
        else this.toast('找到外梯','沿铁梯折返两次，三楼右转。')
      }else if(shared&&!a.meetup.shared){this.route=[];this.marked=''}
      return
    }
    if(a.cargo){
      if(a.cargo.step(p,dt,this.world,this.send))this.advance()
      return
    }
    if(a.climb){
      if(a.climb.step(p,dt,a.elapsed))this.advance()
      return
    }
    const id=a.job.id,d=dist(p,g)
    if(id==='race'){
      if(a.elapsed*10>=a.lap.length)a.lap.push([p.x,p.y,p.z,p.yaw].map(v=>+v.toFixed(3)))
      if(a.elapsed>=RIVAL_TIME){this.end(false,'小伍率先冲线。过弯前松一下加速，直道再冲！');return}
    }
    if(id==='soup'){
      const hardTurn=abs(p.steer)*this.currentSpeed
      if(impact>2.55)a.spilled+=min(31,(impact-1)*2.02)
      if(hardTurn>11.5)a.spilled+=dt*clamp((hardTurn-11.5)*1.43,0,16)
      if(a.spilled>=100){this.end(false,'汤洒光了。减速过弯，避开路旁的树。');return}
    }
    if(id==='football'){
      if(a.ballTime>0){
        a.ballTime-=dt
        if(a.ballTime<=0)this.resetBall()
      }
      return
    }
    if(id==='finale')this.overrideHour=18.35+clamp(a.elapsed/150)*.92
    if(id==='escape'){
      if(a.index===0&&a.cones>=6){
        this.trouble(68)
        this.advance();this.toast('六锥全倒！','甩开巡逻车，清空关注度','gold')
      }else if(a.index===1&&this.heat<=0)this.advance()
      return
    }
    if(g.kind==='pet'||g.kind==='photo')return
    if(g.kind==='air'){
      if(hypot(d,p.y-g.y!)<g.r)this.advance()
      else if(p.z>g.z+14||!p.gliding||abovePad(p)<3.5)this.relaunch()
      return
    }
    if(d>g.r)return
    if((g.kind==='passenger'||g.kind==='drop')&&this.currentSpeed>3.35){
      if(!a.warning){this.toast('减速停靠','低于 12 km/h 自动完成');a.warning=3.5}
      return
    }
    this.advance()
  }
  private skate(a:Season,b:Downhill,input:Controls,dt:number){
    const p=this.p,d=b.d
    a.elapsed+=dt;a.remaining=max(0,a.job.time-a.elapsed)
    let finished=false
    b.step(p,input,dt,a.elapsed,e=>{
      if(e==='finish'){finished=true;return}
      if(e==='leap'){this.sfx('whoosh',.48);this.journal.jumps++;return}
      if(e==='land'){this.sfx('land',.51);this.fx('dust',p,p.y+.06,.54);return}
      if(e==='miss'){this.sfx('tap',.41);return}
      this.fx('spark',p,p.y+1.3,1.25)
      if(e==='double'){this.fx('confetti',p,p.y+1.45,1.6);this.sfx('boost',.73)}
      this.sfx(e==='double'?'ring':'collect',.72)
    })
    this.journal.km+=(b.d-d)*.001
    this.journal.topSpeed=max(this.journal.topSpeed,b.peak)
    a.index=b.cursor
    this.crowd.update(p,dt,this.send,true,-1)
    if(this.routeCheck<=0){this.routeCheck=.105;this.updateRoute()}
    if(this.nearCheck<=0){this.nearCheck=.22;this.nearby()}
    if(finished||a.remaining<=0){
      const won=finished&&b.count>=PAGE_TARGET
      this.end(won,won?a.job.outro:finished?'离过关还差 '+(PAGE_TARGET-b.count)+' 页。先瞄准金色讲义，松手就能回中。':'下课铃响了，再试一趟吧。')
    }
  }
  private updateRoute(){
    if(this.books.available){this.route=[];this.marked='';return}
    const a=this.active
    if(a?.meetup&&a.index===2&&a.meetup.atStair(this.p)){
      this.route=[];this.marked='';return
    }
    if(this.active?.climb){this.route=this.active.climb.route(this.p);return}
    const b=this.active?.descent
    if(b){this.route=[xy(this.p.x,this.p.z),...rollMap.filter(p=>p.d>b.d)];return}
    const t=this.target,id=this.active?.job.id
    if(!t||id==='flight'||id==='football'||id==='escape'||id==='cargo'){this.route=[];return}
    if(id==='race'){this.route=[xy(this.p.x,this.p.z),t];return}
    const compact=radiusOf(this.p)<.701
    const marker=t.label+'|'+t.x.toFixed(0)+'|'+t.z.toFixed(0)+'|'+Number(compact)
    const drift=dist(this.p,this.routeStart)
    const short=this.route.length<2
    const retry=short&&(!!a||drift>5||this.clock>=this.routeRetry)
    let recalc=this.marked!==marker||retry||drift>72
    if(!recalc&&!short&&drift>1.2){
      const [a,b]=this.route
      const u=nearestAlong(this.p.x,this.p.z,point(a),point(b))
      const gap=hypot(this.p.x-lerp(a.x,b.x,u),this.p.z-lerp(a.z,b.z,u))
      // Keep the same course while following it. Changing lanes should
      // not reverse an instruction on the last few metres of a turn.
      recalc=gap>(compact?4.1:5.3)||!this.nav.clear(this.p,b,compact?.34:.92)
    }
    if(recalc){
      this.marked=marker;this.routeStart=xy(this.p.x,this.p.z)
      this.route=this.nav.path(this.p,t,compact)
      // A personal pin across an impassable gap is a bearing only. Never
      // label the last reachable cell as the destination. Retry after a
      // move or vehicle change, or occasionally if an obstruction moves.
      if(!a&&(this.route.length<2||dist(this.route[this.route.length-1],t)>4)){
        this.route=[]
        this.routeRetry=this.clock+6
      }
    }
    this.routeCheck=this.p.ride?.23:.38
  }
  beginSwim(i:number,landing=false){
    const p=this.p,heat=heatNames[i]
    if(!heat||!p.grounded||p.ride||p.gliding||this.heatLevel||this.active||this.hike.running)return false
    if(this.swim){
      if(!this.swim.end&&this.swim.phase!=='select')return false
    }else if(this.lockedIn||poolSide(p)<0||abovePad(p)>.92)return false
    // Racing returns to the starting spot. Free swim exits at a ladder.
    const y=p.y
    stopPlayer(p);p.y=y;this.park.charge=0
    this.swim=new SwimMeet(heat,this.send)
    if(landing){
      this.swim.roam(p)
      Object.assign(p,poolExit(this.world,this.swim.pool,p))
      p.y=padY(p.x,p.z)+deckY
    }
    this.introTime=0
    this.send({type:'swim'})
    return true
  }
  leaveSwim(){
    if(!this.swim)return
    const free=this.swim.free
    if(free){
      const p=this.p,at=free.position
      Object.assign(p,poolExit(this.world,free.b,at))
      p.y=padY(p.x,p.z)+deckY
      p.yaw=heading(p,at)
      this.routeCheck=0
      this.sfx('swish',.436)
    }
    this.swim=null;this.nearCheck=0
    this.face(this.p.yaw);this.send({type:'swim'})
  }
  private poolLanding(i:number){
    const p=this.p
    if(!p.ride&&this.beginSwim(i,true))return true
    // A delivery, a chase or a vehicle can't join a swim. Keep its state
    // and timer intact, and move the entire vehicle off the narrow deck.
    const gate=PLACES[37],ride=p.ride
    const q=ride?this.world.clearSpot(gate.x,gate.z,vehicleSpecs[ride.kind].length*.53+.177):
      poolExit(this.world,pools[i],p)
    Object.assign(p,q);stopPlayer(p)
    if(ride)Object.assign(ride,q,{deck:undefined})
    else p.y=padY(p.x,p.z)+deckY
    this.face(p.yaw);this.routeCheck=0
    this.sfx('swish',.741)
    this.toast('水花满分',ride?'载具已扶到泳池入口':'先完成手头的事，再来游一圈')
    return false
  }
  private swimStep(round:SwimMeet,dt:number,input:Controls){
    round.step(dt,input)
    this.crowd.update(this.p,dt,this.send,false,this.journal.buddy)
    const prize=round.credit(this.journal.swimBest)
    if(prize){
      this.journal.score+=prize
      this.save()
    }
  }
  beginCourt(i:number){
    const h=HALF_COURTS[i]
    if(!h||this.swim||this.seminar.round||this.seminar.seated||this.active||this.heatLevel||this.p.ride||!this.p.grounded)return false
    this.hoops=new Hoops(h,this.send)
    stopPlayer(this.p)
    Object.assign(this.p,this.hoops.player);this.p.y=groundY(this.p.x,this.p.z)
    this.route=[];this.waypoint=null;this.introTime=0;this.park.charge=0
    this.sfx('whistle',.56)
    this.face(this.p.yaw)
    this.send({type:'court'})
    return true
  }
  exitCourt(){
    if(!this.hoops)return
    this.hoops=null
    this.face(this.p.yaw);this.sfx('tap');this.nearCheck=0
    this.send({type:'court'})
  }
  private playCourt(round:Hoops,dt:number,input:Controls){
    this.p.clock+=dt
    const done=round.end
    round.step(dt,input)
    Object.assign(this.p,round.player);this.p.y=groundY(this.p.x,this.p.z)
    this.crowd.update(this.p,dt,this.send,false,this.journal.buddy)
    if(!done&&round.end){
      const j=this.journal
      round.record=round.score>j.hoopsBest
      round.justUnlocked=j.hoopsBest<HOOPS_TARGET&&round.score>=HOOPS_TARGET
      if(round.justUnlocked)this.spring=true
      round.paid=round.score*6+(round.record?60:0)
      j.hoopsBest=max(j.hoopsBest,round.score)
      j.score+=round.paid
      this.save()
    }
  }
  leaveConcert(){
    if(!this.concert)return
    this.concert=null
    this.send({type:'concert'})
  }
  finishConcert(){
    const r=this.concert
    if(!r||r.state!=='result'||r.credited)return
    r.credited=true
    const j=this.journal
    r.record=r.score>j.gigs[r.mode]
    r.paid=Math.round(r.score*(r.mode==='solo'?.0027:.002))+(r.record?52:0)+(r.full?88:0)
    j.score+=r.paid
    if(r.record)j.gigs[r.mode]=r.score
    this.save()
  }
  leaveWave(){
    if(!this.wave)return
    this.wave=null
    this.send({type:'wave'})
  }
  finishWave(){
    const r=this.wave
    if(!r||r.frames.length!==3||r.credited)return
    r.credited=true
    this.journal.score+=r.prize
    this.journal.waveBest=max(this.journal.waveBest,r.score)
    this.save()
  }
  get canJetJump(){
    const p=this.p
    return this.spray>0&&!this.active&&!this.lockedIn&&!this.heatLevel&&!p.ride&&p.grounded&&
      !p.gliding&&inShallows(p)&&dist(p,sites.fountain)<landing+.639
  }
  get longLens(){return this.journal.eagleBest>=EAGLE_TARGET}
  finishEagle(round:EagleRound){
    if(round.mode!=='score'||round.credited)return
    round.credited=true
    this.journal.score+=round.prize
    this.journal.eagleBest=max(this.journal.eagleBest,round.right)
    this.sfx(round.right>=EAGLE_TARGET?'success':'bell')
    this.save()
  }
  private studySeat(hall:StudyHall):Action|null{
    const p=this.p,level=studyFloor(hall,p),{u,d}=studyLocal(hall,p)
    // Stay inside the classroom. Never select through a wall or across a desk.
    if(d<3.88||abs(p.y-hall.datum-hall.levels[level-1])>.12)return null
    const wing=wingAt(hall.no,level,u),lounge=hall.no>=3&&d>14.63
    if(!wing&&!lounge&&(abs(u)<2.23||d>11.82))return null
    const seats=roomSeats(hall.no,level)
    let best=1.52,index=-1
    for(const [i,seat] of seats.entries()){
      if((seat.d>14.55)!==lounge||wing!==wingAt(hall.no,level,seat.u))continue
      if(d>seat.d+.08)continue
      const distance=hypot(u-seat.u,d-(seat.d-.45))
      if(distance<best){best=distance;index=i}
    }
    if(index<0)return null
    return {kind:'studySeat',ref:index,label:seats[index].study?'坐下自习':'坐下听课 · '+(wing?.title??studyCourses[hall.no][level-1])}
  }
  action():Action|null{
    if(this.stopRemaining||this.suit?.active)return null
    const p=this.p,a=this.active
    if(p.action==='bench')return {kind:'stand',ref:0,label:this.canteen.eating?'吃完起身':'起身'}
    if(p.gliding||!p.grounded)return null
    if(a?.meetup)return a.countdown>0?null:a.meetup.action(p,a.index)
    if(a?.job.id==='photo'&&this.goal&&dist(p,this.goal)<this.goal.r)return {kind:'photo',ref:this.goal.ref!,label:'打开相机'}
    if(a?.job.id==='football')return {kind:'ball',ref:0,label:'重新摆球'}
    if(this.parcels){
      const i=this.parcels.near(p)
      return i<0?null:{kind:'parcel',ref:i,label:i===8?'交给店员 · 签收':zoneName(i)+' · 取件'}
    }
    if(this.lockedIn)return null
    if(!a&&!this.heatLevel&&!p.ride&&!this.hike.running){
      if(atLaunch(p)&&abovePad(p)<1.213)return {kind:'aerial',ref:labStop,label:'云上玉泉 · 起飞航拍'}
      if(underCherries(p.x,p.z)&&abovePad(p)<1.35)return {kind:'springPhoto',ref:blossomShot,label:'樱花合影 · 迎风接花'}
      const pool=poolSide(p)
      if(pool>=0&&abovePad(p)<.92)return {kind:'swim',label:'七舍浪花杯 · 自由泳',ref:pool}
      const at=insideTheatre(p)
      if(at||dist(p,houseVisit)<7.42&&abovePad(p)<1.216)
        return {kind:'concert',ref:0,label:onStage(p)?'上台 · 散场前再来一首':at&&hallLocal(p).d>31?'加入校园乐队':'永谦乐队专场 · 入场'}
    }
    if(!p.ride&&!a&&!this.heatLevel&&!this.waypoint&&dist(PLACES[49],p)<4.68&&abovePad(p)<.61)
      return {kind:'printRoute',label:'找校史展板 · 导航去教十一侧门',ref:49}
    if(!p.ride&&!a&&!this.heatLevel&&oldFoyer.inside(p)&&dist(p,oldFoyer.display)<4.31)
      return {kind:'print',label:'玉泉记忆 · 看展板与拼图',ref:49}
    const rc=this.rc.action()
    if(rc)return rc
    if(!p.ride&&!this.heatLevel&&!a&&(inMathHall(p)||onMathTerrace(p))){
      if(inMathHall(p)&&dist(p,waveSpot)<4.737&&abs(p.y-mathDatum-foyer)<.244)
        return {kind:'wave',ref:0,label:'摆波快照 · 抓拍队形'}
      const upstairs=abs(p.y-mathDatum-decks[2])<.24
      if((upstairs||abs(p.y-mathDatum-foyer)<.24)&&dist(p,upstairs?maths.spot(terraceLift.u,terraceLift.top+1.721):liftStops[0])<2.247)
        return {kind:'mathLift',ref:upstairs?0:1,label:upstairs?'乘电梯 · 回到一楼':'乘电梯 · 格架露台'}
      return null
    }
    if(insideScience(p))return this.seminar.action()
    if(insideLibrary(p))return this.books.action()
    const hall=insideStudy(p)
    if(hall&&!a&&!this.heatLevel&&!p.ride&&!this.hike.running)return this.studySeat(hall)
    const shop=this.shop
    if(shop>=0)return {kind:'shop',ref:shop,label:activityLabels[shop]}
    const q=this.crowd
    if(!p.ride){
      for(let i=0;i<q.pets.length;i++)if(dist(p,q.pets[i])<3.9&&abs(p.y-groundY(q.pets[i].x,q.pets[i].z))<1.46)return {kind:'cat',label:'摸摸'+q.pets[i].name,ref:i}
    }
    if(!a){
      if(!p.ride&&!this.heatLevel&&abovePad(p)<.52&&inClinic(p.x,p.z)&&dist(p,eyeBoard)<3.462)
        return {kind:'eagle',label:'求是鹰眼 · 辨方向',ref:0}
      if(!p.ride&&!this.heatLevel&&!this.tower.guiding&&onTower(p))
        return {kind:'soar',label:'展开纸翼 · 飞过情人坡',ref:1}
      if(!this.heatLevel&&this.tower.near(p))return {kind:'outsideSteps',label:this.tower.guiding?'自由转向':'教七外梯 · 沿阶上楼',ref:0}
      if(!this.heatLevel&&this.hike.canGuide(p))return {kind:'hike',label:this.hike.guide?'自由转向':this.hike.running?'沿阶领跑':'求是小路 · 沿阶领跑',ref:0}
      if(!p.ride&&this.ridgeLaunch)return {kind:'soar',label:'迎风起飞 · 飞回玉泉',ref:0}
      if(!p.ride&&abovePad(p)<.32&&!this.heatLevel){
        const court=nearCourt(p)
        if(court>=0)return {kind:'hoops',label:'课后七球 · 投篮挑战',ref:court}
      }
      if(!p.ride&&abovePad(p)<.68&&dist(p,sites.fountain)<12.5)return {kind:'spray',ref:0,label:this.spray>0?'关水 · 看倒影':'许愿 · 让碧玉池喷水'}
      if(!this.heatLevel&&abovePad(p)<.63&&this.currentSpeed<2.25){
        const index=nearbyGuide(p)
        if(index>=0)return {kind:'street',label:'看路牌 · '+guideposts[index].across.name,ref:index}
      }
      const counter=this.counter()
      if(counter!==-1)return {kind:'season',ref:counter,label:windows[counter].name+' · 节气菜单'}
      if(!p.ride&&abovePad(p)<.58&&dist(p,serving)<3.62)return {kind:'lunch',label:'帮忙打饭 · 限时挑战',ref:0}
      if(!p.ride&&p.grounded&&abs(abovePad(p)-LEVEL)<.26&&inDiner(p.x,p.z)){
        const side=buffetSide(p)
        if(side)return {kind:'buffet',label:(side===1?'二楼自选餐':'风味明档')+' · 用餐半小时',ref:1-side}
      }
      const portion=!p.ride&&p.grounded?fourthOrder(p):undefined
      if(portion)return {kind:'buffet',label:portion.label+' · 用餐半小时',ref:portion.ref}
      if(!p.ride&&p.grounded&&ethnicOrder(p))return {kind:'buffet',label:'民族餐厅 · 用餐半小时',ref:-2}
      const order=!p.ride&&p.grounded?yOrder(p):-1
      if(order!==-1){
        const name=yStalls[order].name
        return {kind:'buffet',label:name+(this.journal.canteen.includes(name)?' ✓':'')+' · 用餐半小时',ref:1+order}
      }
      if(!p.ride){
        const chair=this.canteen.action()
        if(chair)return chair
      }
      let nearest=-1,low=5.33
      for(const [i,j] of JOBS.entries())if(dist(j,p)<low&&abs(p.y-groundY(j.x,j.z))<1.64){low=dist(j,p);nearest=i}
      if(nearest>=0)return {kind:'offer',ref:nearest,label:JOBS[nearest].title}
    }
    if(!p.ride){
      if(dist(p,PLACES[3])<5.44&&p.y-groundY(p.x,p.z)<1.34)return {kind:'bell',ref:0,label:'在教二门口模仿下课铃'}
      for(const [i,n] of q.peers.entries()){
        if(n.npc||n.panic>0||n.reaction&&n.reaction.kind!=='wave')continue
        if(dist(p,n)<2.3&&Math.abs(p.y-groundY(n.x,n.z))<1.38)return {kind:'talk',ref:i,label:'和'+n.name+'聊聊'}
      }
      if(!a&&oldFoyer.seat(p))return {kind:'bench',ref:-1,label:'在教十一歇一会儿'}
      if(p.grounded&&!a&&spectator(p))return {kind:'bench',ref:-1,label:'坐下看比赛'}
      for(const [i,b] of benchSites.entries())if(dist(p,b)<2.09&&abs(p.y-groundY(b.x,b.z))<1.04)return {kind:'bench',ref:i,label:poolSeat(b)<0?'坐一会儿':'坐下看双泉'}
      const r=this.nearestRide()
      if(r>=0&&!pedestrianArea(p))return {kind:'car',ref:r,label:'使用'+rides[q.parked[r].kind].name}
    }
    return null
  }
  interact(){
    if(this.active?.meetup?.greeting)return
    if(this.swim){this.leaveSwim();return}
    if(this.concert){this.leaveConcert();return}
    if(this.aerial){this.leaveFlight();return}
    if(this.wave){this.leaveWave();return}
    if(this.rc.open){this.rc.leave();return}
    if(this.seminar.round){this.seminar.leave();return}
    if(this.hoops){this.exitCourt();return}
    const action=this.action()
    if(!action){this.emote();return}
    const p=this.p,r=action.ref
    switch(action.kind){
      case 'meetup':{
        const a=this.active,m=a?.meetup
        if(!m)return
        if(r===0&&m.call()){
          this.routeCheck=0;this.marked='';this.updateRoute()
          this.sfx('ring');this.toast('麦芽 · 位置共享 10 秒',m.hint(p),'ok')
        }else if(r===1)this.dismount(false)
        else if(r===2){
          m.toggle(p)
          if(m.guiding)this.face(heading(p,m.corner),.139)
          this.sfx('tap')
        }else if(r===3&&m.found(p)){
          stopPlayer(p);p.y=meetingFriend.y
          m.greeting=new HighFive(p,meetingFriend)
          this.route=[]
        }
        break
      }
      case 'hike':{
        this.hike.guide=!this.hike.guide
        if(this.hike.guide){
          this.face(this.hike.direction(p),-.158)
          this.toast('求是小路 · 719 阶',this.touch?'摇杆上推沿阶跑，看到提示点跳跃加速':'按住 W 沿阶跑，出现提示时按空格加速')
        }
        this.sfx('tap')
        break
      }
      case 'outsideSteps':{
        if(this.tower.guiding)this.tower.reset()
        else{
          this.tower.begin(p)
          this.face(1.527,.081)
          this.toast('教七外梯 · 192 阶',this.touch?'上推摇杆自动转弯，左右拨动恢复自由行走':'按住 W 自动转弯，按 A 或 D 恢复自由行走')
        }
        this.sfx('tap')
        break
      }
      case 'soar':{
        p.yaw=heading(p,r?lakeHeading:sites.fountain)
        this.toggleWings()
        break
      }
      case 'spray':{
        this.spray=this.spray?0:36
        this.sfx(this.spray?'ring':'tap')
        if(this.spray)this.toast('许愿成功 · 水柱开启 36 秒','跳进池里，在喷水处起跳，试试飞去图书馆。','gold')
        break
      }
      case 'swim':this.beginSwim(r);break
      case 'hoops':this.beginCourt(r);break
      case 'library':this.send({type:'library',page:pages[r]});break
      case 'rc':this.rc.enter();break
      case 'lecture':this.seminar.start();break
      case 'lectureSeat':this.seminar.sit(r);break
      case 'concert':{
        const level=p.y
        stopPlayer(p);p.y=level
        this.concert=new Encore();this.introTime=0
        this.send({type:'concert'});break
      }
      case 'aerial':{
        const y=p.y
        stopPlayer(p);p.y=y
        this.aerial=new Flight(this.world)
        this.introTime=0
        this.send({type:'aerial'});break
      }
      case 'wave':
        stopPlayer(p);p.y=mathDatum+foyer
        this.wave=new WaveRun();this.introTime=0
        this.send({type:'wave'});break
      case 'mathLift':{
        stopPlayer(p);Object.assign(p,liftStops[r])
        p.y=mathDatum+(r?decks[2]:foyer)
        this.send({type:'lift'});this.face(heading(p,r?maths.spot(24.16,-8.251):maths.spot(40.51,-2)),.09)
        this.sfx('bell',.6)
        this.toast(r?'六层 · 格架露台':'一层 · 数学科学图书馆',r?'顺着栏杆，沿台阶去下两层露台':'馆藏仅供室内阅览')
        break
      }
      case 'readingChair':this.books.sit(r);break
      case 'studySeat':{
        const hall=insideStudy(p)
        if(!hall)return
        const level=studyFloor(hall,p),seat=roomSeats(hall.no,level)[r]
        const name=wingAt(hall.no,level,seat.u)?.title??(seat.d>14.55?'智慧自习室':seat.study?'自习室':studyCourses[hall.no][level-1])
        this.studyExit={x:p.x,y:p.y,z:p.z,yaw:p.yaw}
        stopPlayer(p);this.park.charge=0
        Object.assign(p,studyPoint(hall,seat.u,seat.d-.45))
        p.y=hall.datum+hall.levels[level-1];p.action='bench';p.motion=999999
        this.face(-hall.yaw,.03)
        const room=studyName(hall.no)+' · '+level+'F'
        this.toast(room+' · '+name,
          this.touch?'点「起身」或推动摇杆离座':'按 E 或移动起身','ok')
        break
      }
      case 'street':this.send({type:'street',post:r});break
      case 'shop':this.send({type:'shop',counter:r});break
      case 'parcel':this.pickParcel();break
      case 'season':this.send({type:'season',counter:r});break
      case 'printRoute':{
        const {x,z}=oldFoyer.exit
        this.showMapTarget(x,z,'教十一侧门')
        this.toast('展板在教十一的侧门里','沿导航走进小院，穿过中间的玻璃门')
        break
      }
      case 'print':this.send({type:'print'});break
      case 'eagle':this.send({type:'eagle'});break
      case 'lunch':this.send({type:'lunch'});break
      case 'diningChair':this.canteen.sit();break
      case 'buffet':{
        this.overrideHour=null;this.fireworks=0
        this.hour=(this.hour+.5)%24;this.sfx('ring')
        const portion=portions.find(q=>q.ref===r)
        if(portion)this.toast(portion.label,portion.note,'ok')
        else if(r>0)this.canteen.take(r-1)
        else if(r===-2)this.toast('民族餐厅','吃好了，趁窗边还有空位坐一会儿。','ok')
        else if(r===-1)this.toast('风味明档','等师傅现做了一碗面，吃完正好回去上课。','ok')
        else this.toast('二楼自选餐厅','吃完一盘小份菜，顺手把餐盘送回去。','ok')
        break
      }
      case 'offer':this.send({type:'activity',job:JOBS[r]});break
      case 'cat':{
        const cat=this.crowd.pets[r]
        p.yaw=heading(p,cat);p.action='wave';p.motion=1
        this.fx('heart',cat,groundY(cat.x,cat.z)+1,1.4);this.sfx('cat')
        const first=addOnce(this.journal.cats,r)
        if(first){this.journal.score+=45;this.save()}
        this.toast(cat.name+' · 喵！',first?'第一次见面 +45 灵感':'它还记得你','ok')
        if(this.active?.job.id==='cats'&&this.goal?.ref===r)this.advance()
        break
      }
      case 'talk':{
        this.interaction.cancel()
        const n=this.crowd.peers[r];n.reaction=undefined;n.talk=2.44;n.angle=heading(n,p);p.yaw=heading(p,n)
        const [name,text]=n.line?[n.name,n.line]:idleLines[n.seed%idleLines.length]
        this.journal.talk++;this.send({type:'talk',name,text,face:n.seed})
        break
      }
      case 'car':this.toggleRide();break
      case 'bench':{
        if(r===-1){
          const chair=oldFoyer.seat(p),seat=chair??spectator(p)
          if(!seat)return
          stopPlayer(p)
          p.x=seat.x;p.y=seat.y;p.z=seat.z;p.yaw=seat.yaw;p.action='bench';p.motion=999999
          if(chair)this.send({type:'camera',yaw:p.yaw+PI-.61,pitch:.143})
          else this.face(p.yaw,.12)
          this.toast(chair?'课间十分钟':'看台上吹会儿风',this.touch?'拖动视角，点起身离开':'拖动视角，按 E 起身')
          break
        }
        const b=benchSites[r]
        stopPlayer(p);Object.assign(p,move(b,b.yaw,.02));p.y=groundY(p.x,p.z);p.yaw=b.yaw;p.action='bench';p.motion=999999
        const pool=poolSeat(b)
        if(pool>=0){
          this.send({type:'camera',yaw:heading(p,poolSculptures[pool]),pitch:pool?-.218:-.051})
          this.toast('团结向上 · 双泉',this.touch?'拖动看水花，点起身离开':'拖动看水花，按 E 起身')
          break
        }
        this.send({type:'camera',yaw:p.yaw+PI-.57,pitch:.13})
        this.toast('偷得浮生半日闲',this.touch?'拖动视角看风景，点起身离开':'按 E 起身，拖动视角看风景')
        break
      }
      case 'stand':this.leaveSeat();break
      case 'bell':this.sfx('bell');this.crowd.provoke(p,this.send);this.toast('提前下课！','有人已经冲向了食堂。','gold');this.trouble(12);break
      case 'ball':this.resetBall();break
      case 'springPhoto':this.send({type:'photo',blossom:true});break
      case 'photo':this.send({type:'photo'});break
    }
  }
  private leaveSeat(){
    const p=this.p
    if(p.action!=='bench'||this.seminar.stand()||this.books.stand()||this.canteen.stand())return
    if(this.studyExit){
      Object.assign(p,this.studyExit,{action:'none',motion:0})
      this.studyExit=undefined;this.face(p.yaw,.1)
      return
    }
    const seat=oldFoyer.seat(p)??spectator(p)
    if(seat)Object.assign(p,seat.leave)
    else{Object.assign(p,move(p,p.yaw,1.14));p.y=groundY(p.x,p.z)}
    p.action='none';p.motion=0;this.face(p.yaw)
  }
  emote(){
    if(this.stopRemaining)return
    if(this.active?.meetup?.greeting)return
    this.leaveSeat()
    if(this.p.ride){this.horn();return}
    this.p.action=this.p.action==='dance'?'wave':'dance';this.p.motion=this.p.action==='dance'?4:.92
    this.fx('confetti',this.p,this.p.y+1.5,.94);this.sfx('tap')
  }
  horn(){
    if(this.stopRemaining||!this.p.ride)return
    if(this.active?.cargo)return
    if(this.p.ride.kind==='fork'&&this.fork.load){
      this.fork.release(this.p,true);this.sfx('whoosh',.77)
      this.fx('air',move(this.p,this.p.yaw,1.47),this.p.y+1.69,1.1);return
    }
    const race=this.active?.climb
    if(race){
      if(this.active!.countdown||race.lock||race.rung)return
      const hit=race.ring(this.p)
      this.sfx('bell',hit?.89:.38)
      if(hit){this.fx('air',this.p,this.p.y+.91,1.4);this.sfx('collect',.58)}
      return
    }
    this.sfx(this.p.ride.kind==='bike'?'bell':'horn',.61)
    this.crowd.provoke(this.p,this.send)
    if(!this.active&&this.soundwave&&this.echo<=0&&this.journal.lunchBest>=LUNCH_TARGET){
      this.echo=3.5;this.park.shockwave(this.p,this.hit)
      const braking=this.crowd.patrol.ring(this.p)
      if(braking){this.stunt('借过一下！',32*braking);this.sfx('bell',.83)}
      this.send({type:'fx',kind:'wave',x:this.p.x,y:this.p.y+.249,z:this.p.z,size:12.5})
      this.sfx('whoosh',.85)
    }
    if(this.clock-this.lastSound<1.71)this.trouble(8)
    this.lastSound=this.clock
  }
  private get freePlay(){
    return !this.friendly&&!this.active&&!this.lockedIn&&!this.books.active&&!this.hike.running&&
      !this.tower.guiding&&!this.tower.landing&&!this.canteen.carrying
  }
  private reportIncident(){
    if(!this.freePlay)return
    const delta=this.incidents.record(this.heat>0)
    if(delta)this.trouble(delta)
  }
  private trouble(delta:number){
    if(this.active?this.active.job.id!=='escape':this.friendly)return
    const old=this.heatLevel
    raiseAlert(this,delta)
    this.crowd.patrol.report(this.p)
    if(this.heatLevel>old){
      this.sfx('alarm',.54)
      this.toast(['','巡逻车出动','注意，增援到了','全校关注'][this.heatLevel],'摆脱视线或拉开距离','bad')
    }
  }
  clearHeat(){
    this.stopRemaining=0
    this.incidents.reset()
    clearAlert(this);this.crowd.patrol.reset()
  }
  private chase(dt:number,distance:number){
    if(this.heat<=0)return
    const p=this.p
    const observation=this.crowd.pursuit(p,this.heat,dt,this.overrideHour??this.hour,this.options.weather)
    const {bump,passes}=observation
    if(passes){
      p.boost=min(100,p.boost+22*passes)
      this.sfx('whoosh',.92);this.fx('air',p,p.y+.717,1.35)
      this.stunt('极限错车 · 回能',82*passes)
    }
    if(bump>2.3&&p.ride&&this.bigImpact<=0){
      this.sfx('crash',min(.716,bump*.043));this.bigImpact=.367
      this.send({type:'shake',power:clamp(bump*.009,.051,.217)})
      this.fx('spark',p,p.y+.353,.62)
    }
    const result=advancePursuit(this,observation,pursuitPace(this.currentSpeed,distance,dt),dt)
    if(result==='stopped'){
      this.comboTTL=0;this.chain=this.combo=0
      if(this.active?.job.id==='escape'){
        this.clearHeat()
        this.end(false,'被巡逻车拦下了。多拐几个弯，别停在树下。')
      }else{
        // Keep the current mount and floor, including upper decks and ramps.
        this.stopRemaining=STOP_SECONDS
        this.interaction.cancel();this.park.charge=0
        stopWheels(p)
        this.toast('巡逻车已拦停 · 安全讲座','请注意行人','bad')
        this.sfx('whistle')
      }
    }else if(result==='escaped'){
      this.journal.escaped++
      this.journal.score+=75*this.heatLevel
      this.toast('成功溜走','+'+75*this.heatLevel+' 灵感 · 校园恢复宁静','ok')
      this.sfx('success',.76);this.clearHeat();this.save()
    }
  }
  private stunt(label:string,points:number){
    this.trick=label;this.chain=min(8,this.chain+1)
    this.combo+=Math.ceil(points*(1+.26*(this.chain-1)));this.comboTTL=3.6
    this.journal.bestCombo=max(this.journal.bestCombo,this.combo)
  }
  private hit=(t:SolidProp,speed:number,plane:boolean)=>{
    const first=!t.knocked
    if(t.course&&this.active?.job.id==='escape'&&first)this.active.cones++
    if(!first||speed<2||!this.p.ride&&!plane&&speed<5.65)return
    this.fx(this.paintStorm?'confetti':t.kind==='box'?'paper':'spark',t,groundY(t.x,t.z)+t.y+.64,1)
    this.stunt(plane?'纸机命中':t.kind==='box'?'拆快递':t.kind==='cone'?'路锥起飞':'物理实验',plane?55:22)
    if(this.active?.job.id==='escape')this.trouble(t.course?2.4:plane?5:8.7)
    else if(plane)this.trouble(5)
    else if(this.p.ride&&this.currentSpeed>=IMPACT_SPEED)this.reportIncident()
  }
  private closestPlace(){
    const p=this.p
    // On the far decks a dorm entrance across the fence can be nearer
    // than either swimming marker. Stay at the pool until we leave it.
    if(poolSide(p)>=0&&abovePad(p)<4.1)return {next:37,low:0}
    let next=0,low=Infinity
    PLACES.forEach((place,i)=>{
      const drive=driveEntrances[i]
      const d=min(dist(p,place),dist(p,PINS[i]),drive?dist(p,drive):Infinity)
      if(d<low){low=d;next=i}
    })
    const indoor=inFourth(p)?57:inEthnic(p)?60:insideYishan(p)?59:insidePing(p)?63:inDiner(p.x,p.z)&&abovePad(p)<9?12:-1
    if(indoor>=0&&p.grounded){next=indoor;low=0}
    return {next,low}
  }
  private nearby(){
    const p=this.p,{next,low}=this.closestPlace()
    this.place=next
    if(low<31&&p.y-groundY(p.x,p.z)<48){
      const first=addOnce(this.journal.places,next)
      if(first){this.journal.score+=25;this.save()}
      if(first||next!==this.lastPlace&&this.gateCheck<=0){
        this.lastPlace=next
        this.gateCheck=6.1
        this.send({type:'place',placeId:next,name:PLACES[next].name,zone:PLACES[next].zone,first})
      }
    }
    if(!this.active?.descent&&p.y-groundY(p.x,p.z)<2.87)SEALS.forEach(([x,z],i)=>{
      if(hypot(p.x-x,p.z-z)>2.38||!addOnce(this.journal.seals,i))return
      this.journal.score+=50;this.fx('confetti',xy(x,z),groundY(x,z)+1.66,1.3)
      this.toast(`纪念章 ${this.journal.seals.length} / ${SEALS.length}`,'拾取成功  +50 灵感','gold');this.sfx('collect');this.save()
    })
    if(this.waypoint&&dist(p,this.waypoint)<4.8&&p.grounded&&
      abs(p.y-groundY(this.waypoint.x,this.waypoint.z))<3&&this.nav.clear(p,this.waypoint,.15)){
      this.toast('已抵达 · '+this.waypoint.label);this.waypoint=null;this.route=[];this.sfx('tap')
    }
    // Speed and distance can cross a target between explicit saves.
    if(this.awardAchievements())this.queueSave()
  }
  tick(dt:number,input:Controls){
    this.incidents.step(dt,this.freePlay)
    if(this.interaction.action&&!this.canGesture)this.interaction.cancel()
    if(this.suit?.active)input=this.suit.control(input,dt)
    if(this.wave||this.aerial||this.concert||this.swim?.paused)return
    const p=this.p,a=this.active
    const walking=!a&&!this.lockedIn&&!p.ride&&!p.gliding&&p.grounded&&this.journal.life.plan==='day'&&this.journal.life.day==='run'
    const startX=p.x,startZ=p.z
    this.clock+=dt
    this.journal.hours+=dt/3600
    if(this.stopRemaining){
      if(dt>0)this.crowd.update(p,dt,this.send,false,this.journal.buddy)
      this.stopRemaining=remainingStop(this.stopRemaining,dt)
      if(!this.stopRemaining){
        this.clearHeat()
        this.toast('劝导结束 · 请减速礼让')
      }
      return
    }
    this.canteen.tick(dt)
    if(this.swim){this.swimStep(this.swim,dt,input);return}
    if(this.rc.open){this.rc.step(dt,input);return}
    if(this.seminar.round){this.seminar.step(dt,input);return}
    this.resettle=max(0,this.resettle-dt)
    if(this.parcels){
      const event=this.parcels.step(dt,p)
      if(event){
        this.parcels=null;this.sfx('fail',.58)
        this.toast(event==='timeout'?'取件时间到了':'已离开驿站','回服务台可以再来一次')
      }
    }
    if(this.teaActive){
      this.teaSeconds=max(0,this.teaSeconds-dt)
      if(this.teaSeconds===0)this.toast(this.drink>2?'咖啡喝完了':'茶喝完了',this.drink>2?'二食堂生活空间和两家瑞幸都能续杯。':'两家古茗还有另外两款，等你来尝。')
    }
    if(this.mealActive){
      this.remainingMeal=max(0,this.remainingMeal-dt)
      if(this.remainingMeal===0)this.toast(windows[courseOf(this.meal)].effect+'已结束','回一食堂试试另一道菜')
    }
    this.echo=max(0,this.echo-dt)
    this.spray=max(0,this.spray-dt)
    this.introTime=max(0,this.introTime-dt)
    if(this.options.autoTime)this.hour=advanceHour(this.hour,dt)
    if(this.fireworks>0){
      this.fireworks-=dt
      if(this.fireworks<=0)this.overrideHour=null
      else if(this.random()<dt*1.4){
        this.fx('firework',xy(306+this.random()*60,-340+this.random()*55),35+this.random()*40,3.1);this.sfx('firework',.21)
      }
    }
    if(this.hoops){this.playCourt(this.hoops,dt,input);return}
    if(a&&a.countdown>0){
      const last=Math.ceil(a.countdown)
      a.countdown=max(0,a.countdown-dt)
      if(!a.countdown)this.sfx('start')
      else if(last>Math.ceil(a.countdown))this.sfx('tap')
      return
    }
    this.timeSinceSave+=dt
    if(this.timeSinceSave>18)this.save()
    this.nearCheck-=dt;this.routeCheck-=dt;this.gateCheck-=dt;this.fence-=dt;this.bigImpact-=dt
    if(a?.meetup?.greeting){
      // Stop the quest timer at the button press, before the two poses meet.
      const scene=a.meetup.greeting,beat=scene.step(p,dt)
      if(beat==='clap'){
        this.sfx('clap');this.fx('heart',scene.impact,scene.impact.y,.443)
      }else if(beat==='done'){
        this.face(p.yaw,.076)
        this.advance()
      }
      return
    }
    if(a?.descent){this.skate(a,a.descent,input,dt);return}
    this.interaction.tick(dt)
    if(this.interaction.action?.kind==='wave'&&input.jump)this.interaction.cancel()
    const gesture=this.interaction.action
    if(gesture?.kind==='wave'&&!input.x&&!input.forward)p.yaw=gesture.angle
    if(gesture&&striking(gesture)){
      p.yaw=gesture.angle
      p.vx=p.vz=p.speed=0
      input=neutral(p.yaw)
    }
    if(p.action==='bench'){
      if(abs(input.x)+abs(input.forward)>.1||input.jump)this.interact()
      else p.clock+=dt
    }
    let impact=0
    if(p.action!=='bench'){
      if(a||p.ride||p.gliding||this.heatLevel){
        if(this.hike.guide||this.hike.armed)this.hike.reset()
        this.tower.reset()
      }else if(this.tower.guiding||this.tower.landing){
        input=this.tower.steer(p,input,dt)
      }else if(p.z< -705){
        input=this.hike.steer(p,input)
        if(input.jump&&this.hike.pulse()){
          input={...input,jump:false}
          this.sfx('boost',.82);this.fx('air',p,p.y+.35,1.15)
        }
      }
      if(p.grounded)this.springSpent=false
      if(input.jump&&!p.jumpLock&&this.canJetJump){
        p.grounded=false;p.air=0;p.airStart={x:p.x,z:p.z}
        p.jumpLock=.34;p.vy=24.48
        this.fx('air',p,p.y+.313,1.56)
        this.sfx('splash');this.sfx('boost',.764)
        this.toast('碧玉池 · 水上飞',this.touch?'点纸翼展开滑翔':'按 G 展开纸翼','ok')
      }
      if((this.spring||this.brew===4)&&!a&&!p.ride&&!p.gliding&&!p.grounded&&input.jump&&!this.springSpent&&p.air>.112&&p.vy<6.9){
        p.vy=this.moon||this.flavor===0||this.brew===0?12.95:8.26;this.springSpent=true;p.jumpLock=.166
        this.sfx('boost',.76);this.fx('air',p,p.y+.17,1.6)
      }
      if(a?.meetup)input=a.meetup.steer(p,input)
      if(a?.cargo)input=a.cargo.controls(p,input,dt,this.options.assist,this.send)
      else if(p.ride?.kind==='fork'){
        this.fork.step(p,input,dt,this.world,this.park.things,this.send)
        input=this.fork.controls(p,input,this.options.assist)
      }
      if(a?.climb)input=a.climb.steer(p,input,this.options.assist)
      if(p.ride?.kind==='fork'){
        const height=a?.cargo?.lift??this.fork.lift
        p.ride.raised=max(2.231+.5*height,height+1.324)
      }
      const stats=drive(p,input,dt,this.world,this.send,(this.moon&&!a)||this.flavor===0||this.brew===0,!a?.climb&&((this.endless&&!a)||this.flavor===3||this.brew===3),!a&&this.options.weather==='rain',this.options.stunts&&!a&&!this.suit?.active,this.hike.surge>0||this.flavor===1||this.brew===1,gesture?.advance,this.suit)
      const wearingSuit=this.suit?.active
      if(wearingSuit)this.suit?.afterDrive()
      if(p.grounded&&p.x>194&&p.x<278&&p.z> -28&&p.z< -3&&abovePad(p)<.552){
        const i=poolAt(p)
        if(i>=0){
          if(this.poolLanding(i))return
          stats.land=stats.impact=0
        }
      }
      if(this.tower.finished(p)){
        p.vx=p.vz=p.speed=0
        this.face(heading(p,lakeHeading),.342)
        this.toast('教七 · 从空中看情人坡','展开纸翼，向教八的方向飞吧','ok')
        this.sfx('ring')
      }
      impact=stats.impact
      if(this.bigImpact<=0){
        for(const vehicle of [...this.crowd.traffic,...this.crowd.parked]){
          if(vehicle===p.ride||dist(vehicle,p)>5||abs(p.y-parkedY(vehicle))>1.65)continue
          const spec=vehicleSpecs[vehicle.kind]
          const dx=p.x-vehicle.x,dz=p.z-vehicle.z
          const along=clamp(dx*sin(vehicle.yaw)-dz*cos(vehicle.yaw),-(spec.length-spec.width)*.48,(spec.length-spec.width)*.48)
          const contact=move(vehicle,vehicle.yaw,along)
          const sep=dist(p,contact),rad=radiusOf(p)+spec.width*.47
          if(sep>=rad||!sep)continue
          const nx=(p.x-contact.x)/sep,nz=(p.z-contact.z)/sep
          const delta=rad-sep
          const toward=-(p.vx*nx+p.vz*nz)
          if(p.ride&&toward>2.4){
            impact=max(impact,toward)
            p.vx+=nx*toward*.57;p.vz+=nz*toward*.57
            if('pause' in vehicle){vehicle.pause=1.63}
            else{
              const u=vehicle.x-nx*.77,v=vehicle.z-nz*.77
              if(!this.world.hit(u,v,spec.width/2)){
                vehicle.x=u;vehicle.z=v;this.nav.setParking(this.crowd.parked,p.ride)
              }
            }
          }
          if(!this.world.hit(p.x+nx*delta,p.z+nz*delta,radiusOf(p))&&!blocksLine(p,{x:p.x+nx*delta,z:p.z+nz*delta})){
            p.x+=nx*delta;p.z+=nz*delta
          }
        }
      }
      if(stats.edge&&this.fence<=0){this.toast('到达本次漫游边界','转身继续探索玉泉，或打开地图');this.fence=5}
      if(p.stuck>1.28&&!a?.cargo&&this.fence<=0){this.toast('卡住了？',this.touch?'点右上角的重置按钮回到道路':'按 R 回到就近道路');this.fence=8}
      if(impact>3.84&&this.bigImpact<=0&&p.ride){
        this.sfx('crash',min(.96,impact*.083));this.bigImpact=.43
        this.send({type:'shake',power:clamp(impact*.018,.059,.34)})
        this.fx('spark',p,p.y+.49)
        // The cone course has its own heat budget. Landing or catching a
        // stunt ramp is not a second road collision during free exploration.
        if(a?.job.id==='escape'){
          if(impact>8.2)this.trouble(9)
        }else if(impact>=IMPACT_SPEED&&stats.groundTag!=='跳台')this.reportIncident()
      }
      if(stats.land>.47&&!wearingSuit){
        const jump=dist(p,p.airStart)
        if(jump>2.84){
          this.journal.jumps++;this.journal.longJump=max(this.journal.longJump,jump)
          this.stunt('飞跃 '+Math.floor(jump)+' 米',min(200,12+jump*3.6))
          if(!inShallows(p))this.fx('dust',p,p.y+.2,1.25)
        }
      }
      if(p.sliding&&abs(p.steer)>.15){
        this.drift+=stats.moved
        if(this.drift>4){this.stunt('漂移',26);this.drift=0}
      }else this.drift=0
      if(!p.ride&&p.grounded&&this.currentSpeed>1.6&&this.clock-this.lastStep>clamp(1.46/this.currentSpeed,.235,.43)){
        this.sfx(inShallows(p)?'splash':'step',.24);this.lastStep=this.clock
      }
      this.journal.km+=stats.moved*.001
      this.journal.topSpeed=max(this.journal.topSpeed,this.currentSpeed*3.6)
    }
    if(this.comboTTL>0){
      this.comboTTL-=dt
      if(this.comboTTL<=0){this.journal.score+=Math.round(this.combo*.21);this.combo=this.chain=0}
    }
    this.crowd.update(p,dt,this.send,false,a?.job.id==='cats'?-1:this.journal.buddy,gesture&&!gesture.done?gesture.target?.peer:undefined)
    if(gesture){
      if(this.canGesture)this.interaction.resolve()
      else this.interaction.cancel()
    }
    if(p.ride?.kind==='fork')this.fork.follow(p)
    const match=a?.job.id==='football'
    const goal=this.park.update(p,this.seminar.seated||this.studying?{...input,aim:false,release:false}:input,dt,match,this.clock,this.send,this.hit,this.flavor===2||this.brew===2)
    if(goal==='goal'&&(!match||!a.ballTime)){
      this.journal.goals++;this.fx('confetti',this.park.ball,groundY(this.park.ball.x,this.park.ball.z)+1.71,2.43);this.stunt('球进了',125)
      if(match){this.advance();if(this.active)this.active.ballTime=1.25}
      else{this.park.reset(this.park.ball);this.sfx('success');this.toast('好球！','去南弯道挑战移动门将','gold')}
    }else if(goal&&match&&!a.ballTime){a.ballTime=1.17;this.toast(goal==='save'?'门将扑出！':'差一点！','重新摆球中')}
    if(!this.active&&!this.heatLevel&&(p.z< -705||this.hike.armed||this.hike.guide)){
      const progress=this.hike.after(dt,p)
      if(progress==='off')this.toast('已离开石阶','回到求是小路入口可重新计时')
      if(progress==='finish'){
        const t=this.hike.elapsed,best=this.journal.hikeBest
        const record=!best||t<best
        if(record)this.journal.hikeBest=t
        this.journal.score+=60+10*this.hike.hits+(best?0:100)
        this.fx('confetti',p,p.y+1.82,2.12);this.sfx('success')
        this.toast((record?'登阶新纪录 · ':'登阶完成 · ')+t.toFixed(2)+' 秒','加速 '+this.hike.hits+' / 7　·　山脊可乘纸翼回校','gold')
        this.hike.reset();this.save()
      }
    }
    this.books.update(dt)
    this.chase(dt,hypot(p.x-startX,p.z-startZ))
    if(walking&&!p.ride&&!p.gliding&&p.grounded&&(input.forward||input.x)&&
       countSteps(this.journal.life,hypot(p.x-startX,p.z-startZ),dt))this.finishClub()
    if(this.active)this.activities(dt,impact)
    if(this.nearCheck<=0){this.nearCheck=.11;this.nearby()}
    if(this.routeCheck<=0){this.routeCheck=a?.climb?.12:.61;this.updateRoute()}
    if(this.route.length>1&&!a?.climb){
      // The minimap and ground arrows share the same remaining path.
      while(this.route.length>2){
        const [a,b,next]=this.route
        if(dist(p,b)>2.45&&(p.x-b.x)*(b.x-a.x)+(p.z-b.z)*(b.z-a.z)<0)break
        if(dist(p,b)>8.5&&dist(p,next)>dist(b,next))break
        if(!this.nav.clear(p,next,radiusOf(p),true)){
          if(dist(p,b)<.63)this.routeCheck=Math.min(this.routeCheck,.097)
          break
        }
        this.route.shift()
      }
    }
  }
}
