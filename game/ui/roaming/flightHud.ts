import {icon} from '../icons'
import {chestCooldownSeconds,type FlightSuit,type FlightPlayer} from '../../engine/flight/flightSuit'
import './flightHud.css'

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
  <div id="lx-sequence">
    <div><strong></strong><b></b></div><i></i>
    <button hidden id="lx-skip" aria-keyshortcuts="8"><kbd>8</kbd> 跳过并起飞</button>
    <button hidden id="lx-drop" aria-keyshortcuts="8"><kbd>8</kbd> 空中卸甲</button>
    <button hidden id="lx-rearm" aria-keyshortcuts="G"><kbd>G</kbd> 穿甲拉起</button>
  </div>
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
      <button id="lx-toggle" aria-keyshortcuts="8"><kbd>8</kbd><span>或 <kbd>空格</kbd></span><b></b></button>
      <button id="lx-finish" aria-keyshortcuts="7" title="切换冰瓷白与赤金装甲"><kbd>7</kbd><b></b></button>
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

export function roamingFlightHud(toggle:()=>void){
  const hud=el('hud'),entry=document.createElement('button'),root=document.createElement('div')
  entry.id='lx-entry'
  entry.hidden=true
  entry.setAttribute('aria-keyshortcuts','8')
  entry.title='穿上凌霄机甲 · 8'
  entry.innerHTML=`<kbd>8</kbd>${crest}机甲`
  // Yuquan uses a shortcut strip under the mission card. The other
  // campuses keep a tool row next to the clock, camera and pause buttons.
  const shortcuts=hud.querySelector('.hud-shortcuts')
  if(shortcuts)shortcuts.append(entry)
  else hud.querySelector('.hud-tools > div.tools')!.prepend(entry)
  root.id='lx-hud'
  root.hidden=true
  root.innerHTML=panel
  hud.append(root)

  const state=el('lx-state'),hits=el('lx-hits'),speed=el('lx-speed'),alt=el('lx-alt')
  const arrow=el('lx-arrow'),yaw=el('lx-yaw'),pitch=el('lx-pitch')
  const reticle=el('lx-reticle'),charge=el('lx-charge'),ring=el('lx-ring'),hit=el('lx-hit'),pulse=el('lx-pulse')
  const guide=el('lx-guide'),action=el<HTMLButtonElement>('lx-toggle'),sequence=el('lx-sequence')
  const progress=sequence.querySelector('i')!,percent=sequence.querySelector('b')!
  const core=el('lx-core-state'),bar=root.querySelector<HTMLElement>('.lx-core i')!
  const controls=holdButtons(root)
  let current:FlightSuit|undefined
  const finish=el('lx-finish')
  const changeFinish=()=>{if(current)current.white=!current.white}
  tap(finish,changeFinish)
  window.addEventListener('keydown',e=>{
    if(!current||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return
    if(e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable]'))return
    if(e.code==='Digit7'||e.code==='Numpad7')changeFinish()
  })
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
  const skip=el('lx-skip'),drop=el('lx-drop'),rearm=el('lx-rearm')
  tap(skip,()=>{if(current?.phase==='equip')toggle()})
  tap(drop,()=>{if(current?.phase==='takeoff'||current?.phase==='fly')toggle()})
  tap(rearm,()=>current?.rearm())
  tap(entry,toggle)
  tap(action,toggle)
  tap(el('lx-release'),()=>current?.unequip())

  return (game:FlightScene,visible:boolean)=>{
    const {suit,p}=game,{phase}=suit
    const show=visible&&!hud.hidden&&!hud.inert&&!hud.matches('.hud-off,.greeting,.off')
    const active=show&&phase!=='off',manual=active&&(phase==='ready'||phase==='fly')
    const available=show&&phase==='off'&&suit.available
    if(available)suit.cinematic=!reduced.matches
    if(entry.hidden===available)entry.hidden=!available
    if(root.hidden===active){
      root.hidden=!active
      hud.classList.toggle('lx-active',active)
    }
    const canFire=active&&(manual||phase==='takeoff')
    current=active?suit:undefined
    controls(canFire&&game.touch?suit:undefined)
    if(!active)return

    text(finish.querySelector('b')!,suit.white?'冰瓷':'赤金')
    const falling=phase==='shed'||phase==='fall'
    if(root.dataset.phase!==phase){
      root.dataset.phase=phase
      guide.hidden=!manual
      reticle.hidden=!canFire
      sequence.hidden=manual
      skip.hidden=phase!=='equip'||!suit.cinematic
      drop.hidden=phase!=='takeoff'
      rearm.hidden=!falling
      text(sequence.querySelector('strong')!,phaseLabel[phase])
      text(action.querySelector('b')!,phase==='ready'?'起飞':'空中卸甲')
    }
    if(!manual){
      if(phase==='equip'&&suit.cinematic){
        const stage=suit.progress<.145?'拍击胸芯':suit.progress<.36?'胸背覆甲':suit.progress<.57?'双臂覆甲':
          suit.progress<.775?'腿甲成形':suit.progress<.94?'头盔闭合':'整装就绪'
        text(sequence.querySelector('strong')!,stage)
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
      text(core,wait>0?(Math.ceil(wait*10)/10).toFixed(1)+' s':heavy?'蓄力':'就绪')
      bar.style.transform='scaleX('+(1-wait/chestCooldownSeconds)+')'
      root.classList.toggle('lx-cooling',wait>0)
      reticle.classList.toggle('heavy',heavy)
      ring.setAttribute('stroke-dashoffset',String(100-energy))
      hit.style.opacity=String(suit.hit)
      pulse.style.opacity=String(suit.shot)
      text(charge,(heavy?'胸炮 · ':'')+(energy===100?'松开发射':energy?energy+'%':''))
      reticle.classList.toggle('charged',energy===100)
    }

    const fast=phase==='fly'&&suit.boost>.1
    root.classList.toggle('boosting',fast)
    text(state,fast?'助推':phaseLabel[phase])
    text(hits,String(suit.hits))
    text(speed,String(Math.round(Math.hypot(p.vx,p.vy,p.vz)*3.6)))
    text(alt,Math.max(0,suit.height).toFixed(suit.height<10?1:0))
    const azimuth=(Math.round(p.yaw*180/Math.PI)%360+360)%360
    const angle=Math.round(p.tilt*180/Math.PI)
    const heading=compass[Math.round(azimuth/45)%8]+' '+String(azimuth).padStart(3,'0')+'°'
    if(yaw.textContent!==heading){
      text(yaw,heading)
      arrow.setAttribute('transform',`rotate(${azimuth} 10 10)`)
    }
    text(pitch,(angle>0?'+':'')+angle+'°')
  }
}
