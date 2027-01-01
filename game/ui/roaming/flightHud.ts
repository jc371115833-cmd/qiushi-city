import {icon} from '../icons'
import {gameKey,typingIn} from '../../platform/gameKeys'
import {chestCooldownSeconds,type FlightOptions,type FlightSuit,type FlightPlayer} from '../../engine/flight/flightSuit'
import './flightHud.css'
import {mountVisor} from './visor'
import {mountDispatch} from './dispatch'

type FlightScene={
  p:Pick<FlightPlayer,'vx'|'vy'|'vz'|'yaw'|'tilt'>
  suit:FlightSuit
  touch:boolean
}

const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T

const phaseLabel={
  off:'',equip:'穿甲中',ready:'就绪',takeoff:'起飞中',fly:'飞行',land:'降落中',release:'卸甲中',
  shed:'空中卸甲',fall:'自由下坠',refit:'空中穿甲',
}
const compass=['北','东北','东','东南','南','西南','西','西北']
const crest=`<svg viewBox="0 0 32 24" aria-hidden="true" width="25" height="19" fill="currentColor">
  <path d="M0 6 10 9 16 1 22 9 32 6 28 12 20 14 16 8 12 14 4 12Z"/>
  <path d="M7 15 13 17 16 12 19 17 25 15 16 23Z" opacity=".72"/></svg>`
const salvoIcon=`<svg viewBox="0 0 26 20" width="25" height="19" aria-hidden="true" fill="currentColor">
  <path d="M2 18v-5l2-3V6l3-5 3 5v4l2 3v5l-4-3H6Z"/>
  <path transform="translate(12 0)" d="M2 18v-5l2-3V6l3-5 3 5v4l2 3v5l-4-3H6Z"/></svg>`
const panel=`
  <div class="lx-dial">
    <div class="lx-head">${crest}<strong>凌霄</strong><span id="lx-state"></span><span>命中 <b id="lx-hits"></b></span></div>
    <div class="lx-metres">
      <div>速度 <b id="lx-speed"></b><small>km/h</small></div>
      <div>离地 <b id="lx-alt"></b><small>m</small></div>
    </div>
    <div class="lx-core"><span>胸炮</span><i></i><b id="lx-core-state"></b></div>
    <button id="lx-salvo" aria-keyshortcuts="5" title="肩部微型导弹 · 瞄准 / 取消">
      <kbd>5</kbd> 微型导弹 ${salvoIcon}<i></i><b></b>
    </button>
    <div class="lx-course">
      <div><svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true">
        <circle cx="10" cy="10" r="9" stroke="currentColor" stroke-opacity=".6" fill="none"/>
        <path id="lx-arrow" d="M10 2 14.5 16 10 13 5.5 16Z" fill="currentColor"/>
      </svg><b id="lx-yaw"></b></div>
      <div>俯仰 <b id="lx-pitch"></b></div>
    </div>
  </div>
  <div id="lx-reticle" aria-hidden="true">
    <svg viewBox="-36 -36 72 72" fill="none" stroke="currentColor" stroke-width="1.6">
      <circle r="2" fill="white" stroke="none"/>
      <circle r="16" stroke-opacity=".52" stroke-width="1"/>
      <path d="M-25 0h14M25 0H11M0-25v14M0 25V11"/>
      <circle id="lx-ring" r="21" pathLength="100" stroke-width="3" stroke-dasharray="100" transform="rotate(-90)"/>
      <circle id="lx-pulse" r="30" stroke-width="2.5"/>
      <path id="lx-hit" d="M-12-12l7 7M12-12 5-5M-12 12l7-7M12 12 5 5" stroke-width="3"/>
    </svg>
    <b id="lx-charge"></b>
  </div>
  <div id="lx-sequence">
    <div><strong></strong><b></b></div><i></i>
    <button hidden id="lx-skip" aria-keyshortcuts="8"><kbd>8</kbd> 跳过并起飞</button>
    <button hidden id="lx-drop" aria-keyshortcuts="8"><kbd>8</kbd> 空中卸甲</button>
    <button hidden id="lx-rearm" aria-keyshortcuts="G"><kbd>G</kbd> 穿甲拉起</button>
  </div>
  <div id="lx-guide">
    <div class="lx-aim-guide">
      <strong>导弹瞄准</strong>
      <span>转动视角，用中央准星索敌</span><span><kbd>左键</kbd> 发射</span><span><kbd>5</kbd> 取消</span>
    </div>
    <div class="lx-keys">
      <span><kbd>WASD</kbd>方向</span>
      <span class="lx-air"><kbd>空格</kbd>升高</span>
      <span class="lx-air"><kbd>X</kbd>下降</span>
      <span class="lx-air lx-fast"><kbd>Shift</kbd>助推</span>
      <span><kbd>Q</kbd> / 左键 掌心炮</span>
      <span><kbd>4</kbd> / 中键 胸炮</span>
      <span>右键点按蓄能，再点发射</span>
    </div>
    <div class="lx-switch">
      <span class="lx-ground"><kbd>空格</kbd>起飞</span>
      <button id="lx-camera" aria-keyshortcuts="1 2" aria-label="头盔视角"><kbd>2</kbd><b>头盔</b></button>
      <button id="lx-finish" aria-keyshortcuts="7" title="切换冰瓷白与赤金装甲"><kbd>7</kbd><b></b></button>
      <button id="lx-release" aria-keyshortcuts="G"><kbd>G</kbd>卸甲</button>
    </div>
    <small>按住蓄能，松开发射</small>
    <small class="lx-touch-aim">滑动视角瞄准，点发射</small>
  </div>
  <div class="lx-pad">
    <button data-lx="up" class="lx-air">${icon('arrow')}升高</button>
    <button data-lx="down" class="lx-air">${icon('arrow')}下降</button>
    <button data-lx="boost" class="lx-air">${icon('bolt')}助推</button>
    <button id="lx-launch" aria-label="瞄准肩部微型导弹">${salvoIcon}<span>导弹</span></button>
    <button data-lx="chest" aria-label="胸炮，按住蓄能，松开发射">${icon('bolt',22)}胸炮</button>
    <button data-lx="fire" aria-label="手炮，按住蓄能，松开发射">${icon('target',24)}手炮</button>
  </div>`

function text(node:Element,value:string){
  if(node.textContent!==value)node.textContent=value
}

// A tap with the second thumb while holding the stick does not synthesize a click.
function tap(button:HTMLElement,action:()=>void){
  button.onclick=action
  button.addEventListener('pointerup',e=>{
    if(e.pointerType==='touch'&&!e.isPrimary&&button.contains(document.elementFromPoint(e.clientX,e.clientY)))action()
  })
}

// A finger leaving one button must not cancel the other finger's action.
function holdButtons(root:HTMLElement,signal:AbortSignal){
  const buttons=[...root.querySelectorAll<HTMLButtonElement>('[data-lx]')]
  const held=new Map<number,HTMLButtonElement>()
  let suit:FlightSuit|undefined
  function sync(cancel=false){
    if(!suit)return
    const active=new Set(held.values())
    for(const b of buttons)b.classList.toggle('held',active.has(b))
    const keys=[...active].map(b=>b.dataset.lx)
    // An interrupted hold must not be interpreted as a deliberate discharge.
    if(cancel&&(suit.fire&&!keys.includes('fire')||suit.chestFire&&!keys.includes('chest')))suit.cancelInput()
    suit.chestFire=keys.includes('chest')
    suit.fire=keys.includes('fire')
    suit.turbo=keys.includes('boost')
    const up=keys.includes('up'),down=keys.includes('down')
    suit.lift=up===down?0:up?1:-1
  }
  function clear(){
    if(!held.size)return
    held.clear()
    sync(true)
  }
  function release(e:PointerEvent){
    if(held.delete(e.pointerId))sync(e.type!=='pointerup')
  }
  for(const b of buttons){
    b.addEventListener('pointerdown',e=>{
      if(!suit||e.button!==0||suit.phase!=='fly'&&b.dataset.lx!=='fire'&&b.dataset.lx!=='chest')return
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      held.set(e.pointerId,b)
      sync()
    })
    b.addEventListener('pointerup',release)
    b.addEventListener('pointercancel',release)
    b.addEventListener('lostpointercapture',release)
  }
  window.addEventListener('blur',clear,{signal})
  window.addEventListener('resize',clear,{signal})
  document.addEventListener('visibilitychange',clear,{signal})
  return (next?:FlightSuit)=>{
    if(next!==suit)clear()
    suit=next
  }
}

const labels:Record<string,string>={
  '跟随':'Chase','头盔':'Visor','头盔视角':'Helmet view','微型导弹':'Missiles','导弹':'Aim',
  '导弹瞄准':'Missiles','转动视角，用中央准星索敌':'Turn to aim with the centre sight','左键':'LMB','发射':'Fire',
  '取消':'Cancel','导弹锁定':'Locked','已选中':'Target','滑动视角瞄准，点发射':'Drag to aim, tap Fire',
  '瞄准肩部微型导弹':'Aim shoulder missiles','发射肩部微型导弹':'Fire shoulder missiles',
  '肩部微型导弹 · 瞄准 / 取消':'Shoulder missiles · Aim / cancel','/ 中键 胸炮':'/ MMB Core',
  '右键点按蓄能，再点发射':'Tap RMB to charge, again to fire','再点右键发射':'Tap RMB to fire',
  '凌霄':'LX','命中':'Hits','速度':'Speed','离地':'Alt','俯仰':'Pitch','胸炮':'Core','手炮':'Palm',
  '方向':'Move','空格':'Space','升高':'Up','下降':'Down','助推':'Boost','或':'or','卸甲':'Remove',
  '/ 左键 掌心炮':'/ LMB Palm','/ 右键 胸炮':'/ RMB Core',
  '按住蓄力，松开发射':'Hold to charge, release to fire',
  '按住蓄能，松开发射':'Hold to charge, release to fire',
  '穿甲中':'Suiting up','就绪':'Ready','起飞中':'Launching','飞行':'Flying','降落中':'Landing','卸甲中':'Removing',
  '蓄力':'Charging','松开发射':'Release to fire','起飞':'Launch','空中卸甲':'Eject','自由下坠':'Falling',
  '空中穿甲':'Refitting','跳过并起飞':'Skip & launch','穿甲拉起':'Recover','回穿':'Refit','跳过':'Skip',
  '拍击胸芯':'Core tap','胸背覆甲':'Torso','双臂覆甲':'Arms','腿甲成形':'Legs','头盔闭合':'Helmet',
  '整装就绪':'Ready','冰瓷':'White','赤金':'Gold',
}
const compassEn=['N','NE','E','SE','S','SW','W','NW']

export function roamingFlightHud(toggle:()=>void,english:()=>boolean,settings:FlightOptions,signal:AbortSignal){
  const hud=el('hud'),slot=el('hud-suit'),root=document.createElement('div')
  // Both controls occupy one fixed slot, including during the animation.
  slot.innerHTML=`
    <button type="button" id="lx-entry" aria-keyshortcuts="8"><kbd>8</kbd>${crest}<b></b></button>
    <button type="button" id="lx-toggle" aria-keyshortcuts="8" hidden><kbd>8</kbd><b></b></button>`
  const entry=el<HTMLButtonElement>('lx-entry'),action=el<HTMLButtonElement>('lx-toggle')
  const entryLabel=entry.querySelector('b')!,actionLabel=action.querySelector('b')!
  root.id='lx-hud'
  root.hidden=true
  root.innerHTML=panel
  hud.append(root)

  const state=el('lx-state'),hits=el('lx-hits'),speed=el('lx-speed'),alt=el('lx-alt')
  const arrow=el('lx-arrow'),yaw=el('lx-yaw'),pitch=el('lx-pitch')
  const reticle=el('lx-reticle'),charge=el('lx-charge'),ring=el('lx-ring'),hit=el('lx-hit'),pulse=el('lx-pulse')
  const guide=el('lx-guide'),sequence=el('lx-sequence')
  const progress=sequence.querySelector('i')!,percent=sequence.querySelector('b')!
  const core=el('lx-core-state'),bar=root.querySelector<HTMLElement>('.lx-core i')!
  // Keep button identity and pointer capture across live language changes.
  const fields=new Map<Node,string>()
  const nodes=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
  while(nodes.nextNode()){
    const label=nodes.currentNode.nodeValue!
    if(Object.hasOwn(labels,label.trim()))fields.set(nodes.currentNode,label)
  }
  const tr=(value:string)=>english()?(labels[value]??value):value
  let translated:boolean|undefined
  function translate(){
    translated=english()
    for(const [node,label] of fields)node.nodeValue=label.replace(label.trim(),tr(label.trim()))
    text(entryLabel,translated?'Suit':'机甲')
    finish.title=translated?'Switch between white and gold armor':'切换冰瓷白与赤金装甲'
    el('lx-camera').setAttribute('aria-label',tr('头盔视角'))
    el('lx-salvo').title=tr('肩部微型导弹 · 瞄准 / 取消')
    delete entry.dataset.available
    for(const [key,name] of [['chest','胸炮'],['fire','手炮']]){
      root.querySelector('[data-lx="'+key+'"]')!.setAttribute('aria-label',tr(name)+' · '+tr('按住蓄能，松开发射'))
    }
    delete root.dataset.phase
  }
  const visor=mountVisor(root,tr)
  const dispatch=mountDispatch(root,toggle,english,signal)
  const controls=holdButtons(root,signal)
  let firstPerson=false
  tap(el('lx-camera'),()=>{
    if(current?.canShoot)hud.querySelector<HTMLButtonElement>('[data-mode="'+(firstPerson?0:1)+'"]')?.click()
  })
  tap(el('lx-salvo'),()=>current?.toggleMissileAim())
  tap(el('lx-launch'),()=>current?.missiles.aiming?current.salvo():current?.toggleMissileAim())
  let current:FlightSuit|undefined
  const finish=el('lx-finish')
  const changeFinish=()=>{if(current?.active)current.white=!current.white}
  tap(finish,changeFinish)
  window.addEventListener('keydown',e=>{
    if(!current?.active||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return
    const code=gameKey(e)
    if(code!=='Digit7'&&code!=='Numpad7')return
    if(typingIn(e.target)||hud.inert||document.querySelector('dialog[open]'))return
    e.preventDefault()
    e.stopImmediatePropagation()
    if(!e.repeat)changeFinish()
  },{capture:true,signal})
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
  const skip=el('lx-skip'),drop=el('lx-drop'),rearm=el('lx-rearm')
  tap(skip,()=>{if(current?.phase==='equip')toggle()})
  tap(drop,()=>{if(current?.phase==='takeoff'||current?.phase==='fly')toggle()})
  tap(rearm,()=>current?.rearm())
  tap(entry,()=>{if(current?.phase==='off')toggle()})
  tap(action,()=>{
    if(current?.falling)current.rearm()
    else if(current?.active)toggle()
  })
  tap(el('lx-release'),()=>current?.unequip())
  signal.addEventListener('abort',()=>{
    controls()
    current=undefined
    root.remove()
    slot.replaceChildren()
    slot.hidden=true
    hud.classList.remove('lx-active')
  },{once:true})
  let shortcut=''

  return (game:FlightScene,visible:boolean,first=false)=>{
    firstPerson=first
    if(shortcut!==settings.hotkey){
      shortcut=settings.hotkey
      for(const button of [entry,skip,drop]){
        button.setAttribute('aria-keyshortcuts',shortcut)
        text(button.querySelector('kbd')!,shortcut)
      }
      delete entry.dataset.available
      delete root.dataset.phase
    }
    if(translated!==english())translate()
    const {suit,p}=game,{phase}=suit
    const show=visible&&!hud.hidden&&!hud.inert&&!hud.matches('.hud-off,.greeting,.off')
    const active=show&&phase!=='off',manual=active&&(phase==='ready'||phase==='fly')
    if(slot.hidden===show)slot.hidden=!show
    if(entry.hidden!==active)entry.hidden=active
    if(action.hidden===active)action.hidden=!active
    if(show&&!active){
      const available=suit.available
      if(available)suit.cinematic=settings.animation&&!reduced.matches
      if(entry.dataset.available!==String(available)){
        entry.dataset.available=String(available)
        // A tap on the dimmed control still asks the suit for the reason.
        entry.title=available?(translated?'Equip flight suit · ':'穿上凌霄机甲 · ')+shortcut
          :(translated?'Finish your activity and stand outside on foot':'机甲暂不可用，请结束活动并回到室外步行状态')
        entry.setAttribute('aria-label',entry.title)
      }
    }
    if(root.hidden===active){
      root.hidden=!active
      hud.classList.toggle('lx-active',active)
    }
    const canFire=active&&(manual||phase==='takeoff')
    current=show?suit:undefined
    dispatch(current)
    controls(canFire&&(game.touch||hud.parentElement?.classList.contains('touch'))?suit:undefined)
    if(!active)return

    text(finish.querySelector('b')!,tr(suit.white?'冰瓷':'赤金'))
    const falling=suit.falling
    if(root.dataset.phase!==phase){
      root.dataset.phase=phase
      guide.hidden=!manual
      reticle.hidden=!canFire
      sequence.hidden=manual
      skip.hidden=phase!=='equip'||!suit.cinematic
      drop.hidden=phase!=='takeoff'
      rearm.hidden=!falling
      text(sequence.querySelector('strong')!,tr(phaseLabel[phase]))
      const key=falling?'G':shortcut
      const label=tr(falling?'回穿':phase==='ready'?'起飞':phase==='equip'?'跳过':
        phase==='fly'||phase==='takeoff'?'空中卸甲':phaseLabel[phase])
      action.disabled=!(manual||falling||phase==='takeoff'||phase==='equip'&&suit.cinematic)
      action.title=action.disabled?label:label+' · '+key
      text(action.querySelector('kbd')!,key)
      action.setAttribute('aria-keyshortcuts',key)
      action.setAttribute('aria-label',action.title)
      text(actionLabel,action.disabled?'…':label)
    }
    if(!manual){
      if(phase==='equip'&&suit.cinematic){
        const stage=suit.progress<.145?'拍击胸芯':suit.progress<.36?'胸背覆甲':suit.progress<.57?'双臂覆甲':
          suit.progress<.775?'腿甲成形':suit.progress<.94?'头盔闭合':'整装就绪'
        text(sequence.querySelector('strong')!,tr(stage))
      }
      const descent=falling||phase==='land'&&suit.airborne
      text(percent,descent?suit.height.toFixed(1)+' m':Math.round(suit.progress*100)+'%')
      progress.hidden=descent
      progress.style.transform='scaleX('+suit.progress+')'
    }
    if(canFire){
      const energy=Math.round(suit.charge*100)
      const heavy=suit.weapon==='chest'&&energy>0
      const wait=suit.chestCooldown
      text(core,wait>0?(Math.ceil(wait*10)/10).toFixed(1)+' s':tr(heavy?'蓄力':'就绪'))
      bar.style.transform='scaleX('+(1-wait/chestCooldownSeconds)+')'
      root.classList.toggle('lx-cooling',wait>0)
      reticle.classList.toggle('heavy',heavy)
      ring.setAttribute('stroke-dashoffset',String(100-energy))
      hit.style.opacity=String(suit.hit)
      pulse.style.opacity=String(settings.effects?suit.shot:0)
      text(charge,(heavy?tr('胸炮')+' · ':'')+(energy===100?tr(suit.mouse.latched?'再点右键发射':'松开发射'):energy?energy+'%':''))
      reticle.classList.toggle('charged',energy===100)
    }

    const fast=phase==='fly'&&suit.boost>.1
    root.classList.toggle('boosting',settings.effects&&fast)
    text(state,tr(fast?'助推':phaseLabel[phase]))
    text(hits,String(suit.hits))
    const kmh=Math.hypot(p.vx,p.vy,p.vz)*3.6
    visor(suit,first,kmh)
    text(speed,String(Math.round(kmh)))
    text(alt,Math.max(0,suit.height).toFixed(suit.height<10?1:0))
    const azimuth=(Math.round(p.yaw*180/Math.PI)%360+360)%360
    const angle=Math.round(p.tilt*180/Math.PI)
    const heading=(translated?compassEn:compass)[Math.round(azimuth/45)%8]+' '+String(azimuth).padStart(3,'0')+'°'
    if(yaw.textContent!==heading){
      text(yaw,heading)
      arrow.setAttribute('transform',`rotate(${azimuth} 10 10)`)
    }
    text(pitch,(angle>0?'+':'')+angle+'°')
  }
}
