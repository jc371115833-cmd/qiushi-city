import type {FlightSuit} from '../../engine/flight/flightSuit'
import {reloadSeconds} from '../../engine/flight/microMissiles'
import './visor.css'

const rim=`<svg class="lx-rim" viewBox="0 0 1600 900" preserveAspectRatio="none" fill="none">
  <defs>
    <linearGradient id="lx-alloy" x2="0" y2="1">
      <stop stop-color="#405867"/><stop offset=".2" stop-color="#122634"/>
      <stop offset=".72" stop-color="#071018"/><stop offset="1" stop-color="#304754"/>
    </linearGradient>
    <g id="lx-cheek">
      <path fill="#030c14" d="M0 0H275L179 12H95L22 84V234L0 263Z"/>
      <path fill="url(#lx-alloy)" stroke="#719ba7" stroke-width="1.3" d="M0 0H207L152 7H87L15 79V219L0 236Z"/>
      <path stroke="#3d9cae" stroke-width="1.2" d="M28 204V91L100 19H213L254 10H435"/>
      <path stroke="#81f5ff" stroke-width="3" d="M24 172V86L46 64M70 40L95 15H155"/>
      <path fill="#98f8ff" d="M30 62L61 31 40 44Z"/>
      <path stroke="#779dad" stroke-width="2" d="M12 190h-8m8 6h-8m8 6h-8"/>
    </g>
    <g id="lx-temple">
      <path d="M0 222L15 253V344L27 372V474L15 510V643L0 677Z" fill="#07131df2" stroke="#5e808d"/>
      <path d="M1 290L10 310V355L19 375V456L7 494V574H1" fill="url(#lx-alloy)"/>
      <path stroke="#70eeff" stroke-width="3" d="M15 359L23 376V411M23 418V440M23 446V452"/>
      <path stroke="#ffaf53" stroke-width="3" d="M9 530v24m0 6v9"/>
      <path stroke="#85bfd1" stroke-width="1.2" d="M18 277V333L33 367V481L19 523V597"/>
    </g>
  </defs>
  <use href="#lx-cheek"/><use href="#lx-cheek" transform="translate(1600) scale(-1 1)"/>
  <use href="#lx-cheek" transform="translate(0 900) scale(1 -1)"/>
  <use href="#lx-cheek" transform="translate(1600 900) scale(-1 -1)"/>
  <use href="#lx-temple"/><use href="#lx-temple" transform="translate(1600) scale(-1 1)"/>
  <path stroke="#9bf8ff" opacity=".7" d="M504 9h99l41 22h312l41-22h99M512 890h102l30-17h312l30 17h102"/>
  <path stroke="#8be8ed" opacity=".6" stroke-width="3" d="M538 15h62m400 0h62M578 885h38m368 0h38"/>
</svg>`

const gauges=['speed','height'].map((id,i)=>`<div class="lx-gauge lx-${id}">
  <i></i><strong>${i?'AGL':'SPD'}</strong><b>0</b><small>${i?'M':'KM/H'}</small>
  <svg viewBox="0 0 14 16"><path fill="currentColor" d="M0 0l14 8L0 16Z"/></svg>
</div>`).join('')

const visor=`<div class="lx-glass" aria-hidden="true">
  ${rim}
  <div class="lx-heading"><div></div><b></b></div>
  ${gauges}
  <div class="lx-attitude">
    <svg viewBox="0 0 420 170" fill="none" stroke="currentColor">
      <path stroke-width="1.7" d="M11 80v5h130m138 0h130v-5M139 80v10m142-10v10"/>
      <path stroke-dasharray="5 5" d="M60 48h54v6m192 0v-6h54M60 122h54v-6m192 0v6h54"/>
      <path d="M84 10h21m210 0h21M84 160h21m210 0h21"/>
    </svg><b></b>
  </div>
</div>
<div class="lx-tracks" aria-hidden="true">
  <svg id="lx-seeker" viewBox="0 0 88 88" fill="none" stroke="currentColor" stroke-width="2">
    <path d="M32 15 15 32m0 24 17 17m24 0 17-17m0-24L56 15" stroke-width="3"/>
    <circle cx="44" cy="44" r="21" opacity=".75" stroke-width="1" stroke-dasharray="13 4 2 3"/>
    <path d="M44 4v16m0 48v16M4 44h16m48 0h16"/>
    <path d="M36 44l8-8 8 8-8 8Z" stroke-width="1.5"/>
    <circle cx="44" cy="44" r="2.3" fill="white" stroke="none"/>
  </svg>
  <div class="lx-track selected" hidden><i></i><span></span></div>
</div>
<div id="lx-lock" hidden><i></i><b></b></div>`

function set(node:Element,label:string){
  if(node.textContent!==label)node.textContent=label
}

export function mountVisor(root:HTMLElement,tr:(value:string)=>string){
  root.insertAdjacentHTML('afterbegin',visor)
  const get=(selector:string)=>root.querySelector<HTMLElement>(selector)!
  const heading=get('.lx-heading b'),tape=get('.lx-heading div')
  const attitude=get('.lx-attitude'),pitchAngle=get('.lx-attitude b')
  const directions=['N','NE','E','SE','S','SW','W','NW']
  // Render an extra 90 degrees on both sides of north so the tape can wrap.
  tape.innerHTML=Array.from({length:37},(_,i)=>{
    const degrees=((i-6)*15+360)%360
    return '<span>'+(degrees%45?degrees:directions[degrees/45])+'</span>'
  }).join('')
  const instruments=['.lx-speed','.lx-height'].map(sel=>({
    readout:get(sel+' b'),scale:get(sel+' i')
  }))
  function gauge(index:number,n:number){
    const g=instruments[index]
    set(g.readout,index&&n<9.95?n.toFixed(1):String(Math.round(n)).padStart(3,'0'))
    g.scale.style.backgroundPositionY=(n*3%30)+'px'
  }
  const track=get('.lx-track'),label=get('.lx-track span')
  const lock=get('#lx-lock'),message=get('#lx-lock b'),progress=get('#lx-lock i')
  const camera=get('#lx-camera'),switchKey=get('#lx-camera kbd'),next=get('#lx-camera b')
  const launcher=get('#lx-salvo'),status=get('#lx-salvo b'),fill=get('#lx-salvo i')
  const touch=get('#lx-launch'),button=get('#lx-launch span')
  return (s:FlightSuit,first:boolean,speed:number)=>{
    const rack=s.missiles,helmet=first&&s.canShoot
    root.classList.toggle('lx-helmet',helmet)
    set(switchKey,first?'1':'2')
    set(next,tr(first?'跟随':'头盔'))
    if(camera.getAttribute('aria-pressed')!==String(first))camera.setAttribute('aria-pressed',String(first))
    if(helmet){
      set(heading,String(Math.round(rack.heading)%360).padStart(3,'0')+'°')
      tape.style.transform='translateX('+(-6.5-rack.heading/15)*42+'px)'
      attitude.style.transform='translate(-50%,-50%) rotate('+rack.roll+'deg)'
      set(pitchAngle,(rack.pitch>.5?'+':'')+Math.round(rack.pitch)+'°')
      gauge(0,speed);gauge(1,Math.max(0,s.height))
    }
    const cooling=rack.cooldown>0,aiming=rack.aiming&&s.canShoot
    root.classList.toggle('lx-aiming',aiming)
    const action=tr(aiming?'发射肩部微型导弹':'瞄准肩部微型导弹')
    if(launcher.getAttribute('aria-pressed')!==String(aiming))launcher.setAttribute('aria-pressed',String(aiming))
    if(touch.getAttribute('aria-label')!==action)touch.setAttribute('aria-label',action)
    set(button,tr(aiming?'发射':'导弹'))
    launcher.hidden=!s.canShoot
    launcher.classList.toggle('reloading',cooling)
    touch.classList.toggle('reloading',cooling)
    const remaining=(Math.ceil(rack.cooldown*10)/10).toFixed(1)+' s'
    set(status,cooling?remaining:tr(aiming?'取消':'就绪'))
    fill.style.transform='scaleX('+(1-rack.cooldown/reloadSeconds)+')'
    const tracking=aiming&&rack.index>=0
    const locked=tracking&&rack.lock===1
    track.hidden=lock.hidden=!tracking
    root.classList.toggle('lx-locked',locked)
    if(tracking){
      const id=s.call?.boss?'BOSS':'T0'+(rack.index+1)
      const left=(50+rack.screen.x*50)+'%'
      track.style.left=left
      track.classList.toggle('at-right',rack.screen.x>.65)
      lock.style.left='clamp(13%,'+left+',87%)'
      const top=(50-rack.screen.y*50)+'%'
      track.style.top=top
      lock.style.setProperty('--target-y',top)
      set(label,id+' · '+Math.round(rack.distance)+' m')
      set(message,tr(locked?'导弹锁定':'已选中')+'  '+id)
      progress.style.transform='scaleX('+rack.lock+')'
    }
  }
}
