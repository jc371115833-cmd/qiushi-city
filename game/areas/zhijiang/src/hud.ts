import {phaseAt,phaseIcon} from '../../../engine/daylight'
import {phaseAt as phaseIndex} from './session'
import {getControlScheme,keyLabel,type GameAction} from '../../../engine/controls'
import {personalName} from '../../../engine/physics/wheels'
import {createTracker,showDirections} from '../../../ui/hud/directions'
import {interactionButtons} from '../../../ui/hud/interaction'
import {bindTouchHud,roamingHudSlots} from '../../../ui/hud/roaming'
import {cycleGauge,cycleGear} from '../../../ui/hud/cycle'
import {bindToolbar} from '../../../ui/hud/toolbar'
import {gauge,hudShell,movementTip,updateClock} from '../../../ui/hud/shell'
import {mountGestures} from '../../../ui/hud/gestures'
import {icon} from '../../../ui/icons'
import {nearbyTree} from './grove'
import {dist,nearConsole,places,race,times} from './campus'
import type {Game} from './game'
import {goalIds} from './journal'
import {atHouse} from './sketches'
import type {Navigation} from './navigation'

export function get<E extends HTMLElement=HTMLElement>(id:string){return document.getElementById(id) as E}
const write=(node:HTMLElement,text:string)=>{if(node.textContent!==text)node.textContent=text}

function nearby(game:Game){
  let closest=places[0]
  for(const p of places)if(dist(p,game)<dist(closest,game))closest=p
  return closest.name+'附近'
}

// Keep the same E priority as act(). When both targets are present the
// separate F/touch button still reaches the bicycle.
function interaction(game:Game){
  if(game.inVehicle)return ''
  if(game.atCounter)return game.atCounter.action
  if(game.room)return '离开'+game.room.name
  if(game.atStation)return game.station!.id==='clock'?'敲响钟楼':'拨准旧表'
  if(game.nearDoor)return '进入'+game.nearDoor.name
  const desk=game.pressDesk
  if(desk)return '校刊 · 找'+desk.person
  if(game.nearBasket)return '定点投篮'
  if(nearConsole(game))return '钱塘巡桥 · 驾驶模型艇'
  if(game.near?.id==='gallery')return '月轮桥廊 · 查看航线'
  const tree=nearbyTree(game)
  if(tree)return '叶拓 · '+tree.species
  if(getControlScheme()==='legacy'&&game.nearBike>=0)return ''
  const house=atHouse(game)
  if(house)return (game.journal.sketches.includes(house.id)?'查看速写 · ':'速写 · ')+game.near!.name
  return game.near?'了解'+game.near.name:''
}

export function mountainHud(game:Game,mobile:boolean,act:(key:string)=>void){
  const hud=get('hud')
  bindTouchHud(get('stage'),mobile)
  hud.innerHTML=hudShell({
    ...roamingHudSlots(),scoreLabel:'探索地点',
    scene:'',
    interactions:`<div id="indoor" class="hud-context" hidden>
      <button id="action" hidden></button>
      <button id="toDesk" hidden><kbd>G</kbd><span></span></button>
      <button id="floor" hidden><kbd>L</kbd><span></span></button>
      <button id="leaveRoom" hidden><kbd data-binding="buildings"></kbd>出楼</button>
    </div>
    <div class="tip" id="prompt"><div class="prompt-card">${movementTip(false)}</div>
      <div class="prompt-card gesture">${movementTip(true)}</div></div>
    <div id="social"><button id="selfie" title="人像（6）" aria-label="人像" aria-pressed="false">
      ${icon('profile')}<span>人像</span><kbd>6</kbd>
    </button></div>`,
    drive:`<div id="rideStatus" hidden>
      <div id="drive">${gauge(0,'','<b id="gear"></b>')}</div>
      <button id="brake" class="touch-btn">${icon('brake')}<span>停车</span><kbd>空格</kbd></button>
    </div>`,
  })
  const showGestures=mountGestures(get('social'),kind=>{
    if(!game.room&&!game.voyage)act(kind==='wave'?'g':kind==='kick'?'l':'punch')
  })
  const place=document.createElement('span')
  place.id='place';get('openMap').append(place)
  const mission=get('missionHub') as HTMLButtonElement
  mission.dataset.bindingTitle='校园委托'
  const tracker=createTracker(mission)
  const choices=interactionButtons(get('action') as HTMLButtonElement,()=>act('e'),()=>act('f'))
  const toolbar=bindToolbar(hud)
  const commands:Record<string,string>={
    perspective:'v',garage:'garage',reset:'r',character:'c',anchor:'anchor',
    weather:'settings',how:'h',buildings:'b',full:'full',view0:'1',view1:'2',view2:'3',
  }
  for(const button of hud.querySelectorAll<HTMLButtonElement>('[data-hud-action]')){
    const key=commands[button.dataset.hudAction!]
    if(key)button.onclick=()=>act(key)
  }
  const period=get('time'),clock=get('clock'),speed=get('drive').querySelector('strong')!
  const dash=get('run'),brake=get('brake'),jump=get('jump') as HTMLButtonElement
  const bicycle=cycleGauge(hud,dash,get('rideStatus'))
  let otherBoost=false
  const buttons:Record<string,string>={
    missionHub:'n',map:'m',openMap:'m',time:'t',clock:'settings',hudPause:'escape',shot:'p',
    selfie:'6',jump:' ',brake:' ',
    toDesk:'g',floor:'l',leaveRoom:'b',
  }
  for(const [id,key] of Object.entries(buttons))get(id).onclick=()=>act(key)
  let previous=''
  function refreshKeys(){
    previous=''
    const reset=hud.querySelector<HTMLButtonElement>('[data-hud-action=reset]')!
    const legacy=getControlScheme()==='legacy'
    reset.title=legacy?'就近复位':'就近复位（R）'
    reset.ariaKeyShortcuts=legacy?null:'R'
    for(const node of hud.querySelectorAll<HTMLElement>('[data-binding]')){
      const key=keyLabel(node.dataset.binding as GameAction)
      if(node.dataset.bindingTitle)node.title=node.dataset.bindingTitle+(key?'（'+key+'）':'')
      else write(node,key)
    }
  }
  function update(guide:Navigation,hour:number,selfie:boolean){
    const {near,station,inVehicle,checkpoint,room,tour,journal}=game
    const flying=!!game.flight
    const door=room?undefined:game.nearDoor
    write(place,room?game.interior+(game.lower?' · 负一层':' · 一层'):
      door?door.name+'入口':near?.name??nearby(game))
    write(get('score'),String(journal.visited.length))
    updateClock(clock,hour)
    const labelTime=times[phaseIndex(hour)]+' · 点击切换时段，T 打开设置'
    if(period.title!==labelTime){
      period.title=labelTime;period.setAttribute('aria-label',labelTime)
      write(period.querySelector('span')!,times[phaseIndex(hour)])
      period.querySelector('i')!.innerHTML=icon(phaseIcon[phaseAt(hour)],16)
    }
    const dialogue=flying?'':interaction(game)
    const kind=inVehicle?game.rideKind:game.bikes[game.nearBike]?.kind
    const take=!kind&&game.canTake
    const board=take||kind==='board'
    const ride=flying?'':inVehicle?board?'下板':'下车':take?'取长板':!room&&kind?board?'上长板':'骑'+personalName(kind):''
    const detail=dialogue+'|'+ride+'|'+!!tour
    if(previous!==detail){
      previous=detail
      choices(dialogue,ride,tour?'car':board?'board':'bike')
    }
    const counter=game.counter
    get('indoor').hidden=!dialogue&&!ride&&!counter
    get('toDesk').hidden=!counter||!!game.atCounter
    if(counter)write(get('toDesk').querySelector('span')!,'到'+counter.event.fixture)
    get('floor').hidden=!game.floors
    if(game.floors)write(get('floor').querySelector('span')!,game.lower?'↑ 一楼 · '+game.floors[0]:'↓ 负一楼 · '+game.floors[1])
    get('leaveRoom').hidden=!game.atCounter
    get('modes').hidden=!!room
    get('social').hidden=!!room||inVehicle||flying
    showGestures(!room&&!inVehicle&&!flying&&!game.leap.airborne)
    get('selfie').setAttribute('aria-pressed',String(selfie))
    if(hud.dataset.view!==String(game.view)){
      hud.dataset.view=String(game.view)
      toolbar.selectView(game.view-1)
    }
    hud.classList.toggle('driving',inVehicle&&!flying)
    get('rideStatus').hidden=!inVehicle||flying
    get('prompt').hidden=!!room||inVehicle
    jump.hidden=!!room||inVehicle||flying
    jump.disabled=!game.leap.ready||!!game.interaction.action
    dash.hidden=!!room
    bicycle.show(game.onBike&&!flying?game:null)
    if(otherBoost!==(!!tour||flying)){
      otherBoost=!!tour||flying
      if(otherBoost){
        write(dash.querySelector('span')!,'加速')
        dash.title='按住加速（Shift）'
      }else bicycle.labels()
    }
    if(inVehicle){
      const cycle=game.cycle
      write(speed,String(Math.round(Math.abs(game.speed)*3.6)))
      write(get('gear'),cycleGear(game))
      write(hud.querySelector('.vehicle-name')!,tour?'山路观光车':personalName(game.rideKind))
      brake.hidden=!!tour?.automatic&&tour.arrived
      brake.classList.toggle('applied',board?game.lift>0:cycle.braking)
      const label=tour?.automatic?(tour.stopped?'继续':'停车'):board?'起跳':'刹车'
      if(brake.dataset.label!==label){
        brake.dataset.label=label
        brake.innerHTML=icon(board?'jump':'brake')+'<span>'+label+'</span><kbd>空格</kbd>'
        brake.title=label+'（空格）'
      }
    }
    const timed=checkpoint>=0
    const mission=!!station&&!game.goal
    showDirections(guide.instruction(game,mission))
    if(timed){
      const next=race[checkpoint]
      tracker({title:'骑上月轮山',hint:'穿过金色路标 · '+checkpoint+' / '+(race.length-1),
        time:game.elapsed.toFixed(1)+' 秒',step:checkpoint-1,total:race.length-1,
        bearing:Math.atan2(next.x-game.x,game.z-next.z)-game.yaw})
    }else if(tour){
      const title=tour.automatic?tour.arrived?'到达桥头 · 请下车':tour.stopped?'已停车 · 继续游览':'自动游览 · 山路观光车':'自由驾驶'
      tracker({title,hint:tour.caption,local:true})
    }else if(room){
      tracker({title:game.interior??room.name,hint:counter?.event.action??'沿过道探索，按互动键出楼',local:true})
    }else if(station&&mission){
      const hint=game.atStation?interaction(game):station.name+' · '+Math.round(guide.metres||dist(game,station))+' m'
      tracker({title:'之江校时 · '+(journal.next+1)+' / '+goalIds.length,hint,
        step:journal.next,total:goalIds.length,local:game.atStation})
    }else{
      tracker({title:'之江手记',hint:station?'校时 · '+station.name:'探索 '+journal.visited.length+' / '+places.length+' 处地点'})
    }
  }
  return {refreshKeys,update,close:toolbar.close}
}
