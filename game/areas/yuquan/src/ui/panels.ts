import {keyLabel,type GameAction} from '../../../../engine/controls'
import {pauseSheet,leaveSheet,type PauseState} from '../../../../ui/pause'
import {elevationChart} from '../navigation/gradient'
import {remaining} from '../navigation/directions'
import type {Game} from '../game'
import {LibraryPanel} from './games/libraryUI'
import type {Page} from '../activities/study/reading'
import {completed,stories} from '../activities/study/margins'
import {StreetPanel} from './streetUI'
import {PlaceFinder} from './finder'
import type {Result,Event} from '../state'
import type {Cartography} from './map/map'
import type {SaveStatus} from '../save'
import {canteenCard} from '../activities/dining/tables'
import {achievements,badgeStatus,level} from '../progress'
import {bikeInfo,cycleResult} from './games/cycleUI'
import {JOBS,JOB_TARGET,portraitOrder,rideOrder,rides,outfits,jobFor,type Job,type JobId} from '../content'
import {CATS,PHOTOS,PINS,PLACES,TROPHY,SEALS,approachPitch,shotView} from '../world/places'
import {bar,btn,el,hint,flash,download} from './ui'
import {duration,meters,timeOfDay} from '../format'
import {dist} from '../math'
import {credits,manual,saveSources} from './handbook'
import {icon} from '../../../../ui/icons'
import {replaceBoard,taskDetail,taskBoard,type TaskItem} from '../../../../ui/tasks/board'
import '../../../../ui/tasks/board.css'
import {LattePanel} from './games/latteUI'
import {designs,passed} from '../activities/dining/latte'
import {shopCard} from './shopUI'
import {seasonCard} from './games/seasonUI'
import {recommend,courseOf} from '../activities/dining/seasons'
import {PrintPanel} from './games/printUI'
import {EaglePanel} from './games/eagleUI'
import {LunchPanel} from './games/lunchUI'
import {flightCount,labStop} from '../activities/flight/shots'
import {weatherNames,qualityNames,nextWeather,isWeather,isQuality} from '../environment'
import {estimatedPlots} from '../world/scenery/gardenLayout'
import {poolTime} from '../activities/sports/swim'
import {lapTime} from '../activities/remote/rcCourse'
import {passMark} from '../activities/study/defense'
import {HOOPS_TARGET} from '../activities/sports/hoops'
import {LUNCH_TARGET} from '../activities/dining/lunch'

export type Tab='pause'|'map'|'missions'|'garage'|'progress'|'how'|'settings'|'credits'|'offer'|'result'|'keepsake'|'talk'|'leave'|'print'|'eagle'|'lunch'|'season'|'shop'|'latte'|'street'|'library'
type Talk=Extract<Event,{type:'talk'}>
type PanelHooks={
  currentOutfit?:()=>number
  outfit?:(index:number)=>void
  meetupCard:(result:Result)=>string
  home:()=>boolean;resume:()=>void;exit:()=>void;clear:()=>void;configure:()=>void;save:()=>void;touch:()=>boolean
}
const tabs:[Tab,string,string,GameAction?][]=[
  ['map','地图','map','map'],['missions','委托','book','missions'],['garage','装备','bag','garage'],['progress','足迹','medal'],['how','操作','gamepad','how'],['settings','设置','gear']
]
const sheet=(name:string,index:number,length:number)=>`<i class="sprite ${name}" style="background-position:${100*index/(length-1)}% center"></i>`
const stars=(n:number)=>`<span class="rank">${'★'.repeat(n)}<i>${'★'.repeat(3-n)}</i></span>`
const plus=(score:number)=>`<span class="award">${icon('stars',16)} +${score}</span>`
const subhead=(name:string,tail='')=>`<div class="subhead"><h3>${name}</h3><span>${tail}</span></div>`
const storageNotes:Record<SaveStatus,string>={
  ok:'进度保存在此浏览器中，包含纪录、签名、收藏和衣橱。',
  blocked:'无法写入存档，本次进度只能保留至关闭页面。',
  changed:'其他页面已更新存档。为保留新进度，本页暂停保存。请关闭多余页面，刷新读取最新存档。'
}
export class Panels{
  current:Tab|null=null
  private previous:Tab|null=null
  private job:Job=JOBS[0]
  private result?:Result
  private keepsake=''
  get cargoResult(){return this.current==='result'&&this.result?.cargo?this.result:undefined}
  get hillResult(){return this.current==='result'&&(this.result?.hill||this.result?.climb)?this.result:undefined}
  private talk?:Talk
  private selectedRide=0
  private section='ride'
  private recordTab='badge'
  private root=el('panel-root')
  private storage:SaveStatus='ok'
  private selection=0
  private shopId=0
  private latte?:LattePanel
  private print?:PrintPanel
  private eagle:EaglePanel
  private lunch:LunchPanel
  private finder:PlaceFinder
  private street?:StreetPanel
  private library?:LibraryPanel
  constructor(public game:Game,private map:Cartography,private hook:PanelHooks){
    this.eagle=new EaglePanel(game)
    this.lunch=new LunchPanel(game)
    this.finder=new PlaceFinder(game,row=>{
      if(row.section!=='fleet'){this.action('viewPlace.'+row.index);return}
      const ride=game.crowd.parked[row.index]
      if(!ride)return
      // Aim beside a parked vehicle, so quick travel never places the player in its chassis.
      const at=game.world.clearSpot(ride.x+Math.cos(ride.yaw)*1.8,ride.z+Math.sin(ride.yaw)*1.8,.67)
      map.select={type:'pin',index:-1,at,label:row.name}
      map.focus(at,4.5);this.mapBox()
    },()=>{
      if(!map.select)return
      map.select=null;map.home();this.mapBox()
    },()=>this.action('travel'))
    map.onSelect=()=>{this.finder.hide();this.mapBox()}
    el('panel').addEventListener('input',e=>{
      const target=e.target
      if(!(target instanceof HTMLInputElement)||target.type!=='range')return
      const value=target.valueAsNumber
      if(target.name==='volume')game.options.volume=value*.01
      if(target.name==='sensitivity')game.options.sensitivity=value*.01
      if(target.name==='clock'){
        game.options.clock=game.hour=value/60
        game.options.autoTime=false
        this.game.overrideHour=null;this.game.fireworks=0
        const switcher=this.root.querySelector('[data-act="toggle.autoTime"]') as HTMLButtonElement
        switcher.classList.remove('on');switcher.setAttribute('aria-pressed','false')
      }
      const output=el('read-'+target.name)
      if(output)output.textContent=target.name==='clock'?timeOfDay(value/60):value+'%'
      this.hook.configure()
    })
  }
  open(tab:Tab){
    this.hook.clear()
    this.finder.hide(tab!=='map')
    if(tab!=='result'&&tab!=='keepsake')this.keepsake=''
    this.previous=this.current
    this.current=tab;this.map.full=tab==='map'
    if(tab==='missions')this.job=this.game.active?.job||JOBS.find(j=>!this.game.journal.jobs[j.id]&&!this.game.isLocked(j))||this.job
    if(tab==='garage'){
      this.section='ride'
      const r=this.game.p.ride
      if(r)this.selectedRide=rideOrder.indexOf(r.kind)
    }
    if(tab==='map'){this.map.select=null;this.finder.reset()}
    if(tab==='latte')this.latte=new LattePanel(this.game,this.selection)
    else this.latte=undefined
    if(tab==='print')this.print=new PrintPanel(this.game)
    if(tab==='eagle')this.eagle.reset(this.hook.touch())
    if(tab==='lunch')this.lunch.reset(this.hook.touch())
    el('panel').hidden=false;el('title').hidden=true;el('hud').hidden=true
    this.draw()
  }
  close(){
    if(this.latte){this.latte=undefined;this.root.replaceChildren()}
    if(this.print){this.print=undefined;this.root.replaceChildren()}
    if(this.keepsake){this.keepsake='';this.root.replaceChildren()}
    this.current=this.previous=null
    this.finder.hide(true)
    this.map.full=false
    el('panel').hidden=true;el('atlas').hidden=true
    // Campus life also suspends input in panel mode, but uses its own sheet.
    delete el('panel').dataset.tab
    this.hook.clear();this.hook.resume()
  }
  back(){
    if(this.current==='latte'){this.open('shop');return}
    if(this.current==='map'&&this.finder.visible){this.finder.hide();return}
    if(this.current==='keepsake'){this.open('result');return}
    if(this.current==='leave'){this.open('pause');return}
    if(this.current==='credits'&&this.previous==='settings'){this.open('settings');return}
    if(this.current==='offer'&&this.previous==='map'){this.open('map');return}
    if(this.current==='result'&&!this.result?.win){this.close();return}
    this.close()
  }
  tickArcade(stamp:number,bg:boolean){
    if(this.current==='lunch')this.lunch.tick(stamp,bg)
    if(this.current==='eagle')this.eagle.tick(stamp,bg)
  }
  showStreet(index:number){
    this.street=new StreetPanel(this.game,index)
    this.open('street')
  }
  showLibrary(page:Page){
    if(!this.game.books.available)return
    this.library=new LibraryPanel(this.game,page)
    this.open('library')
  }
  showShop(counter:number){
    this.shopId=counter
    this.selection=counter===0||counter===4?Math.max(0,[0,1,2].findIndex(i=>!this.game.journal.teas.includes(i))):0
    this.open('shop')
  }
  showMenu(counter:number){
    this.selection=recommend(this.game.journal.dishes,counter)
    this.open('season')
  }
  enter(){
    if(this.current==='library'){this.action('bookEnter');return}
    if(this.current==='street'){this.action('guideGo');return}
    if(this.current==='print'){this.action(this.print!.primary());return}
    if(this.current==='eagle'){
      if(this.eagle.round.mode==='intro')this.action('eyeStart')
      else if(this.eagle.round.mode==='score')this.close()
      return
    }
    if(this.current==='latte'){this.action('cupTake');return}
    if(this.current==='shop'){this.action('shopTake');return}
    if(this.current==='season'){this.action('taste');return}
    if(this.current==='lunch'){
      if(this.lunch.round.mode==='intro')this.action('lunchStart')
      else if(this.lunch.round.mode==='score')this.close()
      return
    }
    if(this.current==='offer'||this.current==='missions')this.action('startJob.'+this.job.id)
    else if(this.current==='result'&&!this.result?.win)this.action('startJob.'+this.result?.job.id)
    else if(this.current==='garage'&&this.section==='ride')this.action('summon')
    else if(this.current!=='leave')this.back()
  }
  showResult(result:Result){
    this.keepsake=''
    this.result=result;this.job=result.job;this.open('result')
  }
  speak(talk:Talk){this.talk=talk;this.open('talk')}
  offer(job:Job){this.job=job;this.open('offer')}
  private mapBox(){
    const {game:g,map}=this,s=map.select
    const box=el('map-box')
    el('atlas').classList.toggle('selected-point',!!s)
    const active=g.active,lock=active||!!g.parcels||g.heatLevel>0
    const foot=g.waypoint&&!active?btn('unpin','取消导航','close'):''
    const profile=map.profile()
    el('map-tools').querySelector<HTMLButtonElement>('[data-act="fitTrip"]')!.hidden=!(s?profile:!active&&g.waypoint&&g.route.length>1)
    const split=map.split
    const legs=split?`<em class="by-road">${g.p.ride?.kind==='bike'||g.p.ride?.kind==='scooter'?'骑行':g.p.ride?.kind==='board'?'滑行':'乘车'} ${meters(split.road)}</em> · <em class="by-foot">步行 ${meters(split.foot)}</em>`:''
    if(!s){
      const guidance=g.waypoint&&!active?g.route.length>1?'剩余路线 '+meters(remaining(g.p,g.route)):
        '仅显示方位 · 直线 '+meters(dist(g.p,g.waypoint)):''
      box.innerHTML=`<div class="map-intro"><strong>${icon('pin',17)}${active?'当前委托 · '+active.job.title:g.waypoint?'导航至 '+g.waypoint.label:'玉泉校区'}</strong><small>${legs||guidance||'拖动浏览 · 缩放查看细节 · 点地图选目的地'}</small></div>${foot}`
      return
    }
    const job=s.type==='job'?JOBS[s.index]:null
    const d=profile?.d??dist(g.p,s.at)
    const selected=s.type==='place'?PLACES[s.index]:null
    const region=selected&&estimatedPlots.find(p=>p===PINS[s.index])
    const next=selected&&s.index===59?canteenCard.find(stall=>!g.journal.canteen.includes(stall)):null
    const where=next?'食堂印章 '+g.canteen.progress+' · 去尝尝'+next:region?region.area+' · 约位（虚线范围）':selected?.zone
    const bearing=!profile&&!active&&!g.parcels
    const how=legs||(bearing?'无安全路线 · 直线 '+meters(d):
      (job?job.type:s.type==='place'?where:s.type==='photo'?(PHOTOS[s.index].night?'夜间拍摄 · 可在设置调时':'按 P 取景'):'地图标记')+' · '+meters(d))
    box.innerHTML=`<div><strong>${icon(job?.icon||(s.type==='photo'?'camera':'pin'),18)}${s.label}</strong><small>${how}</small></div>${profile?elevationChart(profile):''}
      <div class="button-row">${job?btn('offer.'+job.id,'详情','book'):''}${!active?btn('route',bearing?'标记':'导航',bearing?'pin':'navigation','primary'):''}${!lock?btn('travel','快旅','bolt'):''}${active&&!job?btn('missions','查看委托','book'):''}</div>`
  }
  private task(job:Job){
    if(!this.hook.touch())return job.task
    const text:Partial<Record<JobId,string>>={
      cargo:'上推前进，下拉倒车，左右转向。车叉伸到蓝色目标下，亮绿灯点「叉起」，送到黄台点「码放」。摞满三层过关。',
      morning:'骑电瓶车穿过 6 道黄门。摇杆上推加油，直道按住加速，过弯之前松开。',
      photo:'前往取景点，点右上角的相机。拖动取景，识别到目标名称时点快门。',
      cats:'跟随导航找到三只猫。下车走近，点摸猫按钮。完成后能随时叫一只猫跟你散步。',
      football:'靠近足球，拖动视角瞄准。按住射门键蓄力，松开踢球。点重置可重新摆球。',
      ascent:'摇杆上推骑行，穿过 8 道旗门。在亮带上点车铃，越靠近白线补得越多。点冲刺可开关持续加速。',
      meetup:'沿崇德路找老光仪厂。点拨号，共享 10 秒位置。到充电棚旁下车，靠近红楼铁梯后可以开启辅助转弯。上三楼碰头。',
      switchback:'摇杆斜上推靠向亮带，压白线时点车铃。点冲刺开关持续加速。过完 12 道门，漏门点重置。',
      downhill:'长板自动顺坡转弯。摇杆左右换道，松手回中。蓝色讲义点跳跃接，连收三页加速。集齐 8 页过关。',
      flight:'自动起飞。摇杆左右控制转向，上推俯冲，下拉抬头。按住爬升可消耗能量升高。'
    }
    return text[job.id]||job.task
  }
  private taskItem(job:Job):TaskItem{
    const g=this.game,record=g.journal.jobs[job.id]
    return {
      id:job.id,title:job.title,icon:job.icon,color:job.color,
      subtitle:job.type+' · '+job.spot,select:'pickJob.'+job.id,
      active:g.active?.job===job,locked:g.isLocked(job),complete:!!record,
      badge:record?stars(record.medal):undefined,
    }
  }
  private jobDetail(job:Job,offer=false){
    const g=this.game,record=g.journal.jobs[job.id],item=this.taskItem(job)
    const {locked,active}=item
    const missed=active?g.active?.descent?.missed:undefined
    const start=active?'重新挑战':g.active?'换到这项委托':record?'再来一次':'接受委托'
    // The portrait strip is keyed to the cast. Returning students may issue
    // a second assignment without shifting everybody else's frame.
    const art=sheet('actor',portraitOrder.indexOf(job.face),portraitOrder.length)
    const time=job.time?duration(job.id==='race'?48:job.time):'不限时'
    const best=record?`<p class="muted">个人最佳 ${job.id==='downhill'?g.journal.hillPages+' 页 · ':''}${duration(record.best,true)}　·　已完成 ${record.count} 次</p>`:''
    return {
      item,art,category:job.type,byline:job.name+'　/　'+job.spot,
      quote:job.intro,instructions:this.task(job),
      facts:`<span>${icon('time',16)}${time}</span>${plus(record?Math.round(job.prize*.33):job.prize)}${record?stars(record.medal):''}`,
      extra:bikeInfo(job.id)+best,
      warning:locked?`还需 ${JOB_TARGET-g.progress} 位同学的签名`:g.active&&!active?'开始后会离开当前委托':undefined,
      steps:job.goals.map(({label},i)=>missed?.includes(i)?{label,complete:false,note:'漏收'}:{label}),
      current:active?g.active?.index:undefined,
      actions:[
        {action:'startJob.'+job.id,label:start,icon:locked?'lock':active?'retry':'play',disabled:locked},
        ...(active?[{action:'abort',label:'离开委托',icon:'close'}]:g.active?[]:
          [{action:'navigate.'+job.id,label:'带我过去',icon:'navigation'}]),
        ...(offer?[{action:'back',label:'返回'}]:[]),
      ],
    }
  }
  private missions(){
    return taskBoard({
      label:'毕业展签名',completed:this.game.progress,total:JOB_TARGET,
      items:JOBS.map(job=>this.taskItem(job)),detail:this.jobDetail(this.job),
    })
  }
  private garage(){
    const {game:g,section}=this,j=g.journal
    const catUnlocked=!!j.jobs.cats
    const tabs=[['ride','叫车','car'],['kit','衣橱','wardrobe'],['buddy','校园猫','paw'],['toy','小实验','bolt']]
    let area=''
    if(section==='ride'){
      const lock=(k:string)=>k==='fork'&&!j.jobs.cargo?'cargo':k==='patrol'&&!j.jobs.escape?'escape':null
      const kind=rideOrder[this.selectedRide],r=rides[kind],required=lock(kind)
      const opts=rideOrder.map((k,i)=>`<button class="pick-ride ${i===this.selectedRide?'selected':''}" data-act="vehicle.${i}" style="--color:${rides[k].color}">${sheet('ride',i,rideOrder.length)}<b>${rides[k].name}</b>${lock(k)?icon('lock',15):''}</button>`).join('')
      area=`<div class="rides"><div class="ride-select">${opts}</div><div class="ride-preview" style="--color:${r.color}">${sheet('ride',this.selectedRide,rideOrder.length)}<div><h2>${r.name}</h2><p>${kind==='fork'&&this.hook.touch()?'对准纸箱或路锥，点叉起举高。点落叉轻放，点抛出投掷。':r.flavour}</p>
      <div class="mech">${['速度','提速','灵活'].map((v,i)=>`<span>${v}${bar([r.top/28,r.power/13,r.turn/3][i],r.color)}</span>`).join('')}</div></div>
      <div class="button-row">${required?btn('offer.'+required,'完成「'+jobFor(required).title+'」解锁','lock'):btn('summon',g.lockedIn?'本次委托指定载具':!g.p.grounded?'落地后可使用':'现在上车','bolt','primary',g.lockedIn||!g.p.grounded)}
      ${g.p.ride&&!g.lockedIn?btn('dismount','下车'):''}</div></div></div>`
    }else if(section==='kit'){
      const worn=this.hook.currentOutfit?.()??j.outfit
      area=`<div class="button-row">${btn('world.character','查看全部造型与面容','person')}</div><div class="locker">${outfits.map((name,i)=>`<button class="outfit ${i===worn?'selected':''}" data-act="outfit.${i}">${sheet('outfit-view',i,8)}<b>${i===7&&!j.jobs.finale?icon('lock',16):i===worn?icon('check',16):''} ${name}</b></button>`).join('')}</div>
      <p class="muted">${j.jobs.finale?'全套服装已解锁。':'完成毕业巡游，解锁最后一件纪念外套。'}</p>`
    }else if(section==='buddy'){
      area=`<div class="locker pets">${CATS.map((v,i)=>`<button class="outfit ${i===j.buddy?'selected':''}" data-act="buddy.${i}">${sheet('kitten',i,8)}<b>${j.cats.includes(i)?icon('paw',16):''} ${v.name} ${j.buddy===i?'· 同行':''}</b></button>`).join('')}</div>
      <div class="button-row">${catUnlocked?btn('buddy.-1','让跟班休息','paw','',j.buddy===-1):btn('offer.cats','完成寻猫委托解锁同行','lock')}<p class="muted">${catUnlocked?'点一只猫带它散步，靠近没见过的猫可以摸摸它。':'点一只猫可查看它在校园里的位置。'}</p></div>`
    }else{
      area=`<div class="sandbox"><h2>老和山物理实验室</h2><p>这些开关只影响自由探索。参加委托时，重力、能量和追逐规则自动恢复正常。</p>
        <div class="setting"><span><b>小车大作业</b><small>${g.rc.points?'在脚边放下遥控车，或重跑教十赛道':'在教十跑完一条赛道，解锁随身遥控车'}</small></span>${g.rc.points?btn('takeRemote','遥控车','gamepad','',!g.rc.available):btn('viewPlace.64','去教十','pin')}</div>
        ${this.toggle('stunts','特技场地','自由探索时布置 11 座跳台和 8 个弹射盘',g.options.stunts)}
        ${this.toggle('moon','月球重力','跳得更高，落得更慢',g.moon)}
        ${this.toggle('endless','永动机','冲刺能量用之不尽',g.endless)}
        ${this.toggle('paintStorm','彩纸风暴','把道具撞出一场庆典',g.paintStorm)}
        ${this.toggle('soundwave','扩音铃',g.journal.lunchBest<LUNCH_TARGET?'二食堂一楼配餐挑战完成 5 份解锁':'震飞道具，让巡逻车减速 · 冷却 3.5 秒',g.soundwave,g.journal.lunchBest<LUNCH_TARGET)}
        ${this.toggle('gold','金色纸翼',g.journal.paperBest<passMark?'邵科馆纸飞机答辩拿到 '+passMark+' 分解锁':'纸翼与纸飞机换上金色翼尖',g.seminar.gold,g.journal.paperBest<passMark)}
        ${this.toggle('spring','弹簧鞋',g.journal.hoopsBest<HOOPS_TARGET?'篮球场七球挑战达到 13 分解锁':'在空中再跳一次 · 落地重置',g.spring,g.journal.hoopsBest<HOOPS_TARGET)}
        ${this.toggle('friendly','今日免打扰','不再触发巡逻车追逐',g.friendly)}
        <div class="button-row">${g.canTakeOff?btn('useWings',g.p.gliding?'收起纸翼':'原地起飞','plane','primary',g.lockedIn):btn('offer.flight','完成滑翔委托解锁原地起飞','lock')}</div>
      </div>`
    }
    return this.switcher(tabs,'section',section)+area
  }
  private switcher(tabs:string[][],key:string,active:string){
    return `<div class="subnav">${tabs.map(([k,title,sym])=>`<button data-act="${key}.${k}" class="${k===active?'selected':''}">${icon(sym,17)}${title}</button>`).join('')}</div>`
  }
  private profile(){
    const g=this.game,j=g.journal,idx=level(j)
    const metrics=[['行程',j.km.toFixed(2)+' km'],['最高时速',j.topSpeed.toFixed(1)+' km/h'],['最长飞跃',j.longJump.toFixed(1)+' m'],['连击纪录',j.bestCombo+' 分'],['摆脱追逐',j.escaped+' 次'],['游玩时间',Math.round(j.hours*60)+' 分钟']]
    const total=Object.keys(j.jobs).length
    const info=`<div class="profile"><div>${sheet('outfit-view',j.outfit,8)}<div><small>灵感 ${j.score.toLocaleString('zh-CN')}</small><h2>${TROPHY[idx]}</h2><small>委托 ${total} / ${JOBS.length}　·　纪念章 ${j.seals.length} / ${SEALS.length}</small></div></div>
    <div class="stats">${metrics.map(([key,value])=>`<span><small>${key}</small><b>${value}</b></span>`).join('')}</div></div>`
    let area=''
    if(this.recordTab==='badge'){
      area=`<div class="badges">${achievements.map(badge=>{
        const {name,description}=badge
        const {count,target,complete,earned}=badgeStatus(j,badge)
        const status=complete?'已达成':count+' / '+target
        return `<div class="badge ${earned?'earned':''}"><i>${icon(earned?'medal':'lock',27)}</i><div><b>${name}</b><span>${earned&&!complete?'已获得 · 本版':''}${description}</span>${bar(count/target)}</div><small>${status}</small></div>`
      }).join('')}</div>`
    }else{
      const photo=this.recordTab==='picture'
      const points=photo?PHOTOS:PLACES
      area=`<p class="muted">${photo?'从合适的角度拍下地标。按 P 打开相机，识别到地标时会显示名称。':'点地标可在地图中定位。绿色勾号表示已经到访。'}</p><div class="postmarks">${points.map((v,i)=>`<button data-act="${photo?'viewPhoto':'viewPlace'}.${i}" class="${(photo?j.photos:j.places).includes(i)?'visited':''}">${icon((photo?j.photos:j.places).includes(i)?'check':photo?'camera':'pin',17)}${v.name}</button>`).join('')}</div>`
    }
    const courtRecords=`<div class="extra-records"><button data-act="viewPlace.26">${icon('basketball',19)} 课后七球 <b>${j.hoopsBest} 分</b>${icon('pin',16)}</button><button data-act="viewPlace.12">${icon('bowl',19)} 二食堂配餐 <b>${j.lunchBest} 份</b>${icon('pin',16)}</button><button data-act="viewPlace.43">${icon('flag',19)} 719 阶 <b>${j.hikeBest?duration(j.hikeBest,true):'未计时'}</b>${icon('pin',16)}</button>
      <button data-act="viewPlace.${labStop}">${icon('camera',19)} 云上玉泉 <b>${j.aerial.length} / ${flightCount}</b>${icon('pin',16)}</button>
      <button data-act="viewPlace.37">${icon('swimmer',19)} 长池 50 米 <b>${poolTime(j.swimBest.sprint)}</b>${icon('pin',16)}</button>
      <button data-act="viewPlace.37">${icon('swimmer',19)} 短池 25 米 <b>${poolTime(j.swimBest.practice)}</b>${icon('pin',16)}</button>
      <button data-act="viewPlace.4">${icon('book',19)} 漂流借书卡 <b>${completed(j.bookBest)} / ${stories.length}</b>${icon('pin',16)}</button>
      <button data-act="viewPlace.24">${icon('plane',19)} 纸飞机答辩 <b>${j.paperBest} 分</b>${icon('pin',16)}</button>
      <button data-act="viewPlace.64">${icon('gamepad',19)} 遥控环岛 <b>${lapTime(j.rc.island?.time??0)}</b>${icon('pin',16)}</button>
      <button data-act="viewPlace.64">${icon('gamepad',19)} 车缝穿梭 <b>${lapTime(j.rc.garage?.time??0)}</b>${icon('pin',16)}</button>
      <button data-act="viewPlace.9">${icon('music',19)} 永谦乐队专场 <b>${Math.max(j.gigs.groove,j.gigs.solo).toLocaleString('zh-CN')}</b>${icon('pin',16)}</button>
      <button data-act="viewPlace.142">${icon('camera',19)} 摆波快照 <b>${j.waveBest} / 45</b>${icon('pin',16)}</button>
      <button data-act="viewPlace.49">${icon('gate',19)} 玉泉记忆 <b>${j.printBest?j.printBest+' 步':'去教十一'}</b>${icon('pin',16)}</button>
      <button data-act="viewPlace.58">${icon('eye',19)} 求是鹰眼 <b>${j.eagleBest} 次</b>${icon('pin',16)}</button>
      <button data-act="viewPlace.71">${icon('parcel',19)} 菜鸟取件 <b>${j.parcelBest?duration(j.parcelBest,true):'未计时'}</b>${icon('pin',16)}</button>
      <button data-act="viewPlace.69">${icon('tea',19)} 古茗杯贴 <b>${j.teas.length} / 3</b>${icon('pin',16)}</button>
      <button data-act="viewPlace.12">${icon('tea',19)} 杯中玉泉 <b>${passed(j.latte)} / ${designs.length}</b>${icon('pin',16)}</button>
      <button data-act="viewPlace.59">${icon('bowl',19)} 怡膳堂印章 <b>${g.canteen.progress}</b>${icon('pin',16)}</button>
      <button data-act="viewPlace.19">${icon('bowl',19)} 一食堂节气菜 <b>${j.dishes.length} / 24</b>${icon('pin',16)}</button></div>`
    const picture=j.jobs.finale?`<div class="album-replay">${btn('groupPlay','重拍毕业合影','camera')}</div>`:''
    return info+courtRecords+picture+this.switcher([['badge','成就 '+j.achievements.length+'/'+achievements.length,'medal'],['place','地标 '+j.places.length+'/'+PLACES.length,'pin'],['picture','摄影 '+j.photos.length+'/'+PHOTOS.length,'camera']],'record',this.recordTab)+area
  }
  private toggle(key:string,title:string,desc:string,yes:boolean,disabled=false){
    return `<button data-act="toggle.${key}" class="setting ${yes?'on':''}" aria-pressed="${yes}" ${disabled?'disabled':''}><span><b>${title}</b><small>${desc}</small></span><i class="switch"></i></button>`
  }
  private settings(){
    const g=this.game,o=g.options
    const slider=(name:string,title:string,value:number,max:number,min=0,step=1,off=false)=>`<label class="setting range"><span><b>${title}</b><output id="read-${name}">${name==='clock'?timeOfDay(value/60):value+'%'}</output></span><input aria-label="${title}" type="range" name="${name}" min="${min}" max="${max}" step="${step}" value="${value}" ${off?'disabled':''}></label>`
    return `<div class="configuration"><div>
    ${subhead('画面与光照')}
    <div class="quality">${Object.entries(qualityNames).map(([key,label])=>`<button data-act="quality.${key}" aria-pressed="${o.quality===key}" class="${o.quality===key?'selected':''}">${label}</button>`).join('')}</div>
    <p class="muted">自动模式按帧率调整清晰度。精细模式加强路面、石材、树影和雨天反射。流畅模式减少动态阴影。</p>
    ${subhead('天气',this.hook.touch()?'选择校园景色':'按 T 切换')}
      <div class="quality">${Object.entries(weatherNames).map(([key,label])=>`<button data-act="weather.${key}" class="${o.weather===key?'selected':''}">${label}</button>`).join('')}</div>
      ${this.toggle('autoTime','日夜流转','约 29 分钟经历一天',o.autoTime)}
    ${slider('clock','校园时间',Math.round(g.hour*60),1439,0,1,g.active?.job.id==='finale')}
    ${subhead('音乐与声音')}
    ${slider('volume','总音量',Math.round(o.volume*100),100)}
    ${this.toggle('music','玉泉电台','骑行曲和追逐曲随情境切换',o.music)}</div>
    <div>${subhead('操作与辅助')}
    ${this.toggle('arrowWalk','方向键移动','开启时方向键和 WASD 都能走路。关闭后方向键转视角。',o.arrowWalk)}
    ${this.toggle('mouseLook','鼠标跟随','自动隐藏并锁定鼠标，按住 Alt 可点按钮。关闭后按住拖动环视。',o.mouseLook)}
    ${slider('sensitivity','镜头灵敏度',Math.round(o.sensitivity*100),210,35,5)}
    ${this.toggle('assist','路线辅助','地面指引、镜头跟随、单车爬坡和叉车对位',o.assist)}
    ${this.toggle('shake','镜头震动','撞击时轻微晃动',o.shake)}
    ${this.toggle('touch','显示触屏按键','触屏设备默认开启，键盘输入可隐藏',o.touch)}
    <div class="button-row">${btn('full','全屏','full')}${btn('credits','制作与来源','book')}</div>
    <p id="storage-note" class="muted" role="status">${storageNotes[this.storage]}</p></div></div>`
  }
  storageStatus(status:SaveStatus){
    if(this.storage===status)return
    this.storage=status
    const note=document.getElementById('storage-note')
    if(note)note.textContent=storageNotes[status]
  }
  private resultView(){
    const r=this.result!,j=r.job,g=this.game
    const unlocked=r.win&&r.first&&g.progress===JOB_TARGET&&j.id!=='finale'
    const finale=r.win&&j.id==='finale'
    const reward=unlocked?'签名集齐，毕业巡游开启':r.win&&r.first?({cargo:'解锁玉泉小铲 · 在车库叫叉车',flight:'解锁平地起飞',escape:'解锁巡游体验车',cats:'解锁校园猫同行',finale:'解锁毕业纪念外套'} as Record<string,string>)[j.id]||'签名 +1':r.win&&r.best?'个人新纪录':''
    return `<div class="score-card ${!r.win?'fail':''}"><div class="finish"><b>${icon(r.win?'trophy':'retry',36)}</b><div><small>${j.title}</small><h2>${r.hill?`接到 ${r.hill.pages} / 17 页`:finale?'毕业快乐！':r.win?'委托完成！':'再试一次？'}</h2></div></div>
      <div class="result-body"><p>${r.reason}</p>
      ${r.win?`<div class="job-values">${stars(r.medal)}<b>${duration(r.time,true)}</b>${plus(r.prize)}</div>`:`<p class="muted">${this.task(j)}</p>`}
      ${r.cargo?`<div class="roll-score"><span>码放 <b>${r.cargo.delivered} / 3 层</b></span><span>对准 <b>${r.cargo.accuracy} 分</b></span><span>精准 <b>${r.cargo.perfect} 次</b></span></div>`:''}
      ${r.climb?cycleResult(r.climb,r.time,r.win):''}
      ${r.hill?`<div class="roll-score"><span>最多连收 <b>${r.hill.chain} 页</b></span><span>极速 <b>${r.hill.peak.toFixed(1)} km/h</b></span></div>`:''}
      ${reward?`<p class="unlock">${icon('stars',17)} ${reward}</p>`:''}
      ${finale?`<div class="album-replay">${btn('groupSave','保存毕业合影','download')}${btn('groupPlay','重拍','camera')}</div>`:''}
        <div class="button-row">${r.win?btn('back',finale?'去看烟花':'继续探索','play','primary'):''}
        ${btn('startJob.'+j.id,'重新挑战','retry',r.win?'':'primary')}
        ${r.win?r.cargo?btn('cargoSave','保存交接单','download'):r.hill||r.climb?btn('rollSave','保存成绩卡','download'):j.id==='meetup'?btn('meetView','查看合影','camera'):btn('missions','委托册','book'):btn('back','自由探索','home')}</div></div></div>`
  }
  private pause(){
    const g=this.game,a=g.active
    const activity:NonNullable<PauseState['activity']>=[]
    if(a)activity.push(['startJob.'+a.job.id,'重新挑战','retry'],['abort','离开委托','close'])
    if(g.parcels)activity.push(['stopParcels','结束取件','close'])
    if(!a&&!g.lockedIn&&!g.heatLevel)activity.push(['life','校园生活','book'])
    return pauseSheet({
      place:PLACES[g.place].name+' · '+timeOfDay(g.overrideHour??g.hour),
      task:a?{name:a.job.title,detail:this.task(a.job)}:undefined,
      activity,extras:[['progress','本校足迹','medal'],['settings','本校设置','gear']],
    })
  }
  private draw(){
    const tab=this.current!,home=this.hook.home()
    const old=this.root.querySelector('.pages')?.scrollTop||0
    const contents=()=>{
      switch(tab){
        case 'map':return ''
        case 'missions':return this.missions()
        case 'garage':return this.garage()
        case 'progress':return this.profile()
        case 'settings':return this.settings()
        case 'credits':return credits()
        case 'how':return manual(this.hook.touch())
        case 'offer':return taskDetail(this.jobDetail(this.job,true))
        case 'result':return this.resultView()
        case 'keepsake':return `<img alt="两座科工楼和 302 门口的毕业合影"><div class="button-row">${btn('meetSave','保存合影','download','primary')}${btn('back','返回结算','close')}</div>`
        case 'pause':return this.pause()
        case 'library':return this.library!.html(this.hook.touch())
        case 'street':return this.street!.html(this.hook.touch())
        case 'latte':return this.latte!.html(this.hook.touch())
        case 'shop':return shopCard(this.shopId,this.selection,this.game.journal,this.hook.touch())
        case 'season':return seasonCard(courseOf(this.selection),this.selection,this.game.journal.dishes,this.hook.touch())
        case 'print':return this.print!.html(this.hook.touch())
        case 'eagle':return this.eagle.html()
        case 'lunch':return this.lunch.html()
        case 'talk':return `<div class="conversation"><h3>${icon('person')}${this.talk!.name}</h3><p>${this.talk!.text}</p><div class="button-row">${btn('back','回头见','check','primary')}</div></div>`
        case 'leave':return leaveSheet('成就和收藏将保留。下次从正大门开始，当前委托和导航会结束。')
      }
    }
    const modal=['offer','result','keepsake','talk','leave','pause','print','eagle','lunch','season','shop','latte','street','library'].includes(tab)
    const header=home||tab==='credits'?`<strong>${tab==='credits'?'制作与来源':tab==='settings'?'游戏设置':'操作指南'}</strong>`:
      `<nav>${tabs.map(([k,title,sym,key])=>`<button class="${tab===k?'selected':''}" data-act="${k}">${icon(sym)}${title}${key?`<kbd>${keyLabel(key)}</kbd>`:''}</button>`).join('')}</nav>`
    this.root.className=modal?'dialog '+tab:'book'
    this.root.hidden=tab==='map'
    this.root.innerHTML=tab==='map'?'':modal?contents():`<header>${header}<button class="close-book" data-act="back" aria-label="返回">${icon('close',21)}</button></header>
       <div class="pages tab-${tab}">${contents()}</div>`
    if(tab==='pause'||tab==='leave'){
      this.root.scrollTop=0
      this.root.querySelector<HTMLButtonElement>('[data-act="back"]')!.focus({preventScroll:true})
    }
    el('panel').dataset.tab=tab
    if(tab==='library'){
      this.root.scrollTop=0
      this.root.querySelector<HTMLButtonElement>('.lib-lift .next')?.focus({preventScroll:true})
    }
    if(tab==='keepsake')this.root.querySelector('img')!.src=this.keepsake
    if(tab==='latte')this.latte!.paint(this.root)
    if(tab==='print')this.print!.paint(this.root)
    if(tab==='street')this.map.inset(el<HTMLCanvasElement>('street-preview'),this.street!.path)
    el('atlas').hidden=tab!=='map'
    if(tab==='map'){
      this.map.home();this.mapBox()
      if(this.game.waypoint&&!this.game.active)this.map.fitTrip()
    }
    const p=this.root.querySelector('.pages')
    if(p&&this.previous===this.current)p.scrollTop=old
    this.root.querySelector<HTMLElement>('.list-job.selected,.pick-ride.selected')?.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  private rerender(){
    const p=this.root.querySelector<HTMLElement>('.pages'),scroll=p?.scrollTop||0
    this.draw()
    const page=this.root.querySelector<HTMLElement>('.pages')
    if(page)page.scrollTop=scroll
  }
  action(action:string){
    const [op,param]=action.split('.'),g=this.game,j=g.journal,map=this.map
    if(this.current==='library'&&this.library){
      const result=this.library.action(op,param)
      if(result==='draw')this.draw()
      else if(result==='close')this.close()
      return
    }
    if(this.current==='print'&&this.print){
      if(op==='back')this.back()
      else if(this.print.action(op,param))this.draw()
      return
    }
    if(this.current==='eagle'){
      if(op==='back')this.back()
      else if(op==='eyeStart'){this.eagle.start();this.draw()}
      else if(op==='orient')this.eagle.point(+param)
      return
    }
    if(this.current==='street'&&this.street){
      if(op==='guideGo'){if(this.street.go())this.close();return}
      if(op==='guideMap'){this.action('viewPlace.'+this.street.selected);return}
      if(this.street.choose(op,param)){this.draw();return}
    }
    if(this.current==='latte'&&this.latte){
      if(op==='back')this.back()
      else if(op==='cupTake'){if(this.latte.take())this.close()}
      else if(this.latte.action(op,param))this.draw()
      return
    }
    if(this.current==='shop'){
      if(op==='back')this.back()
      else if(op==='latteStart'&&this.shopId===8&&g.shop===8)this.open('latte')
      else if(op==='shopTake'){g.shopAction(this.shopId,this.selection);this.close()}
      else if((op==='choiceKey'||op==='shopPick')&&this.shopId!==2&&['0','1','2'].includes(param)){this.selection=+param;this.draw()}
      return
    }
    if(this.current==='season'){
      if(op==='back')this.back()
      else if(op==='taste'){g.taste(this.selection);this.close()}
      else if(op==='choose'||op==='choiceKey'){
        const group=courseOf(this.selection)
        const id=(op==='choiceKey'?group*6:0)+Number(param)
        if(Number.isInteger(id)&&courseOf(id)===group){this.selection=id;this.draw()}
      }
      return
    }
    if(this.current==='lunch'){
      if(op==='back')this.back()
      else if(op==='dish')this.lunch.add(+param)
      else if(op==='lunchStart'){this.lunch.start();this.draw();this.lunch.order()}
      return
    }
    if((['pause','settings','how','garage','map','missions','progress','credits','leave'] as string[]).includes(op)){
      this.open(op as Tab);return
    }
    switch(op){
      case 'back':this.back();return
      case 'meetView':
        if(this.current==='result'&&this.result?.job.id==='meetup'&&this.result.win){
          try{
            this.keepsake||=this.hook.meetupCard(this.result)
            this.open('keepsake')
          }catch{hint('照片未能冲印，请再试一次')}
        }
        return
      case 'meetSave':
        if(this.current==='keepsake'&&this.keepsake)download(this.keepsake,'求是之城-我就在楼下.jpg')
        return
      case 'exit':this.hook.exit();this.close();return
      case 'offer':this.offer(jobFor(param as JobId));return
      case 'stopParcels':g.parcels=null;this.close();return
      case 'abort':g.abort();this.close();return
      case 'startJob':{
        const job=jobFor(param as JobId)
        if(g.isLocked(job)){hint('还需 '+(JOB_TARGET-g.progress)+' 枚签名');return}
        this.close();g.start(job.id);flash(true);return
      }
      case 'pickJob':{
        const page=this.root.querySelector<HTMLElement>('.pages.tab-missions')
        if(!page)return
        this.job=jobFor(param as JobId)
        replaceBoard(page,this.missions())
        return
      }
      case 'navigate':{
        const job=jobFor(param as JobId)
        this.close();g.showMapTarget(job.x,job.z,job.title);return
      }
      case 'zoomIn':map.changeZoom(1.38);return
      case 'zoomOut':map.changeZoom(.72);return
      case 'fitTrip':map.fitTrip();return
      case 'locate':map.focus(g.p,2.1);return
      case 'mapHome':map.select=null;map.home();this.mapBox();return
      case 'route':case 'travel':{
        const s=map.select
        if(!s)return
        this.close()
        const view=s.type==='photo'?shotView(s.index):null
        const arrival=s.type==='place'?PLACES[s.index]:view??s.at
        if(op==='route')g.showMapTarget(arrival.x,arrival.z,s.label)
        else if(g.travel(arrival,s.type==='place'?PLACES[s.index].yaw:view?.yaw??0,false,s.type==='place'?approachPitch[s.index]:view?.pitch)){
          g.waypoint=null;g.route=[];flash(true)
        }
        return
      }
      case 'unpin':g.waypoint=null;g.route=[];map.render();this.mapBox();return
      case 'viewPlace':case 'viewPhoto':{
        const i=+param,isPlace=op==='viewPlace'
        const pt=isPlace?PINS[i]:PHOTOS[i].from
        if(this.current!=='map')this.open('map')
        map.select={type:isPlace?'place':'photo',index:i,at:pt,label:isPlace?PLACES[i].name:PHOTOS[i].name+'取景点'}
        map.focus(pt,isPlace&&'plot' in PLACES[i]?4.9:2.68);this.mapBox()
        if(map.split)map.fitTrip()
        return
      }
      case 'takeRemote':
        this.close()
        if(!g.rc.enter(true))g.toast('请先结束挑战，到室外步行')
        return
      case 'section':this.section=param;break
      case 'record':this.recordTab=param;break
      case 'vehicle':this.selectedRide=+param;break
      case 'outfit':
        if(+param===7&&!j.jobs.finale){hint('完成毕业巡游即可穿上');return}
        j.outfit=+param;this.hook.outfit?.(j.outfit);this.hook.save();break
      case 'buddy':{
        const n=+param
        if(!j.jobs.cats&&n>=0){
          const cat=g.crowd.pets[n]
          this.open('map');map.select={type:'pin',index:-1,at:cat,label:cat.name};map.focus(cat,2.36);this.mapBox();return
        }
        j.buddy=n;this.hook.save();break
      }
      case 'summon':{
        if(g.lockedIn||!g.p.grounded||rideOrder[this.selectedRide]==='patrol'&&!j.jobs.escape||
          rideOrder[this.selectedRide]==='fork'&&!j.jobs.cargo)return
        this.close();g.summon(rideOrder[this.selectedRide]);flash(true);return
      }
      case 'dismount':this.close();g.toggleRide();return
      case 'useWings':this.close();g.toggleWings();return
      case 'weather':{
        // T has no argument. Only the settings tab advertises this shortcut.
        if(this.current!=='settings')return
        const weather=param??nextWeather(g.options.weather)
        if(!isWeather(weather))return
        g.options.weather=weather;this.hook.configure();break
      }
      case 'quality':
        if(this.current!=='settings'||!isQuality(param))return
        g.options.quality=param;this.hook.configure();break
      case 'toggle':{
        if(param==='gold'){
          if(g.journal.paperBest>=passMark)g.seminar.gold=!g.seminar.gold
        }else if(['moon','endless','friendly','paintStorm','soundwave','spring'].includes(param)){
          const k=param as 'moon'|'endless'|'friendly'|'paintStorm'|'soundwave'|'spring'
          if(k==='friendly'&&g.active?.job.id==='escape'){hint('本次追逐结束后可切换');return}
          g[k]=!g[k];if(g.friendly)g.clearHeat()
        }else{
          const k=param as 'autoTime'|'shake'|'music'|'assist'|'touch'|'stunts'|'arrowWalk'|'mouseLook'
          g.options[k]=!g.options[k]
          if(k==='autoTime'&&!g.options.autoTime)g.options.clock=g.hour
          this.hook.configure()
        }
        break
      }
      case 'licence':case 'data':saveSources(op==='data');return
      default:return
    }
    this.rerender()
  }
}
