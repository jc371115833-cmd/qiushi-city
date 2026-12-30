import {icon} from '../icons'
import {chestCooldownSeconds,type FlightSuit,type FlightPlayer} from '../../engine/flight/flightSuit'
import './flightHud.css'

type FlightScene={
  p:Pick<FlightPlayer,'vx'|'vy'|'vz'|'yaw'|'tilt'>
  suit:FlightSuit
  touch:boolean
}

const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T

const phaseLabel={off:'',equip:'穿甲中',ready:'就绪',takeoff:'起飞中',fly:'飞行',land:'降落中',release:'卸甲中'}
const compass=['北','东北','东','东南','南','西南','西','西北']
const crest=`<svg viewBox="0 0 32 24" aria-hidden="true" width="25" height="19" fill="currentColor">
  <path d="M0 6 10 9 16 1 22 9 32 6 28 12 20 14 16 8 12 14 4 12Z"/>
  <path d="M7 15 13 17 16 12 19 17 25 15 16 23Z" opacity=".72"/></svg>`
const panel=`
  <div class="lx-dial">
    <div class="lx-head">${crest}<strong>凌霄</strong><span id="lx-state"></span><span>命中 <b id="lx-hits"></b></span></div>
    <div class="lx-metres">
      <div>速度 <b id="lx-speed"></b><small>km/h</small></div>
      <div>离地 <b id="lx-alt"></b><small>m</small></div>
    </div>
    <div class="lx-core"><span>胸炮</span><i></i><b id="lx-core-state"></b></div>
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
  <div id="lx-sequence"><div><strong></strong><b></b></div><i></i></div>
  <div id="lx-guide">
    <div class="lx-keys">
      <span><kbd>WASD</kbd>方向</span>
      <span class="lx-air"><kbd>空格</kbd>升高</span>
      <span class="lx-air"><kbd>X</kbd>下降</span>
      <span class="lx-air"><kbd>Shift</kbd>助推</span>
      <span><kbd>Q</kbd> / 左键 掌心炮</span>
      <span><kbd>4</kbd> / 右键 胸炮</span>
      <span>按住蓄力，松开发射</span>
    </div>
    <div class="lx-switch">
      <span class="lx-ground"><kbd>空格</kbd>起飞</span>
      <button id="lx-release" aria-keyshortcuts="G"><kbd>G</kbd>卸甲</button>
    </div>
    <small>按住蓄能，松开发射</small>
  </div>
  <div class="lx-pad">
    <button data-lx="up" class="lx-air">${icon('arrow')}升高</button>
    <button data-lx="down" class="lx-air">${icon('arrow')}下降</button>
    <button data-lx="boost" class="lx-air">${icon('bolt')}助推</button>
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
function holdButtons(root:HTMLElement){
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
  window.addEventListener('blur',clear)
  window.addEventListener('resize',clear)
  document.addEventListener('visibilitychange',clear)
  return (next?:FlightSuit)=>{
    if(next!==suit)clear()
    suit=next
  }
}

const labels:Record<string,string>={
  '凌霄':'LX','命中':'Hits','速度':'Speed','离地':'Alt','俯仰':'Pitch','胸炮':'Core','手炮':'Palm',
  '方向':'Move','空格':'Space','升高':'Up','下降':'Down','助推':'Boost','或':'or','卸甲':'Remove',
  '/ 左键 掌心炮':'/ LMB Palm','/ 右键 胸炮':'/ RMB Core',
  '按住蓄力，松开发射':'Hold to charge, release to fire',
  '按住蓄能，松开发射':'Hold to charge, release to fire',
  '穿甲中':'Suiting up','就绪':'Ready','起飞中':'Launching','飞行':'Flying','降落中':'Landing','卸甲中':'Removing',
  '蓄力':'Charging','松开发射':'Release to fire','起飞':'Take off','降落卸甲':'Land',
}
const compassEn=['N','NE','E','SE','S','SW','W','NW']

export function roamingFlightHud(toggle:()=>void,english=()=>false){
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
  const tr=(value:string)=>english()?labels[value]:value
  let translated:boolean|undefined
  function translate(){
    translated=english()
    for(const [node,label] of fields)node.nodeValue=label.replace(label.trim(),tr(label.trim()))
    text(entryLabel,translated?'Suit':'机甲')
    delete entry.dataset.available
    for(const [key,name] of [['chest','胸炮'],['fire','手炮']]){
      root.querySelector('[data-lx="'+key+'"]')!.setAttribute('aria-label',tr(name)+' · '+tr('按住蓄能，松开发射'))
    }
    delete root.dataset.phase
  }
  const controls=holdButtons(root)
  let current:FlightSuit|undefined
  tap(entry,()=>{if(current?.phase==='off')toggle()})
  tap(action,()=>{if(current?.phase==='ready'||current?.phase==='fly')toggle()})
  tap(el('lx-release'),()=>current?.unequip())

  return (game:FlightScene,visible:boolean)=>{
    if(translated!==english())translate()
    const {suit,p}=game,{phase}=suit
    const show=visible&&!hud.hidden&&!hud.inert&&!hud.matches('.hud-off,.greeting,.off')
    const active=show&&phase!=='off',manual=active&&(phase==='ready'||phase==='fly')
    if(slot.hidden===show)slot.hidden=!show
    if(entry.hidden!==active)entry.hidden=active
    if(action.hidden===active)action.hidden=!active
    if(show&&!active){
      const available=suit.available
      if(entry.dataset.available!==String(available)){
        entry.dataset.available=String(available)
        // A tap on the dimmed control still asks the suit for the reason.
        entry.title=available?(translated?'Equip flight suit · 8':'穿上凌霄机甲 · 8')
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
    controls(canFire&&(game.touch||hud.parentElement?.classList.contains('touch'))?suit:undefined)
    if(!active)return

    if(root.dataset.phase!==phase){
      root.dataset.phase=phase
      guide.hidden=!manual
      reticle.hidden=!canFire
      sequence.hidden=manual
      text(sequence.querySelector('strong')!,tr(phaseLabel[phase]))
      const label=tr(manual?(phase==='ready'?'起飞':'降落卸甲'):phaseLabel[phase])
      action.disabled=!manual
      action.title=manual?label+' · 8':label
      action.setAttribute('aria-label',action.title)
      text(actionLabel,manual?label:'…')
    }
    if(!manual){
      const descent=phase==='land'&&suit.airborne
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
      pulse.style.opacity=String(suit.shot)
      text(charge,(heavy?tr('胸炮')+' · ':'')+(energy===100?tr('松开发射'):energy?energy+'%':''))
      reticle.classList.toggle('charged',energy===100)
    }

    const fast=phase==='fly'&&suit.boost>.1
    root.classList.toggle('boosting',fast)
    text(state,tr(fast?'助推':phaseLabel[phase]))
    text(hits,String(suit.hits))
    text(speed,String(Math.round(Math.hypot(p.vx,p.vy,p.vz)*3.6)))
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
