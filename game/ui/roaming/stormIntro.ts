import type {Difficulty} from '../../engine/flight/flightCall'
import './stormIntro.css'

const scenes=[
  ['雷暴突袭','Storm over campus','雷击损坏了校园应急无人机的识别系统。母机「雷枭」正把救援车辆当成入侵者。','Lightning damaged the emergency drones. Their carrier, Tempest, now sees rescue crews as intruders.'],
  ['护送师生撤离','Open the escape route','三架护卫封住了疏散通道，另四架拦住抢修车队。先清出两条通道，接应师生！','Three guards block the evacuation route. Four more surround the repair convoy. Clear both sectors!'],
  ['守住最后的电源','Protect emergency power','避险点靠备用电源供电。赶在雷枭切断供电前让它停机。导弹易失锁，趁核心变青时用蓄力炮！','Disable Tempest before it cuts power to the shelter. Missiles are unreliable. Charge your cannon and fire when the core turns cyan!'],
]

// Each layer moves independently. No external footage or scene assets.
function film(en:boolean){
  const windows=Array.from({length:18},(_,i)=>`<path d="M${18+i*45} 192v66" stroke-dasharray="11 10" stroke-width="21"/>`).join('')
  const wing='<path d="M0 1L37 -14L106 -43L81 -3L19 20Z" fill="#13283e" stroke="#98b3cb" stroke-width="2"/><path d="M10 6L74 -12L96 -32L72 -6Z" fill="#bc8aff"/><circle cx="56" cy="0" r="19" fill="#081a2e" stroke="#b894ff" stroke-width="4"/><path d="M44 0h24M56 -12v24" stroke="#796aca" stroke-width="5"/>'
  return `<svg class="storm-film" viewBox="0 0 820 345" aria-hidden="true">
    <defs>
      <linearGradient id="lx-cloud" x2="0" y2="1"><stop stop-color="#09152f"/><stop offset=".7" stop-color="#546396"/><stop offset="1" stop-color="#ef997b"/></linearGradient>
      <linearGradient id="lx-road" x2="0" y2="1"><stop stop-color="#263451"/><stop offset="1" stop-color="#09172c"/></linearGradient>
      <radialGradient id="lx-eye"><stop stop-color="white"/><stop offset=".28" stop-color="#f4baff"/><stop offset=".42" stop-color="#bf68ff"/><stop offset="1" stop-color="#8c31ec" stop-opacity="0"/></radialGradient>
      <pattern id="lx-rain" patternUnits="userSpaceOnUse" width="87" height="87"><path d="M10 10l-6 19M43 34l-4 13M76 61l-7 22" stroke="#bde4ff" opacity=".46"/></pattern>
    </defs>
    <rect width="820" height="345" fill="url(#lx-cloud)"/>
    <path class="storm-flash" d="M560 -12L492 65L525 56L445 147L497 73L463 85Z" fill="white"/>
    <path d="M0 190Q98 60 202 137T410 132T625 154T820 108V282H0" fill="#283951"/>
    <path d="M0 205L88 141L205 189L325 157L472 219L610 152L761 199L820 159V278H0" fill="#1c3044"/>
    <g class="storm-hall">
      <path d="M0 272V171H283V143H360V92H460V143H537V171H820V272" fill="#182642"/>
      <path d="M-30 170H277V142H356V90H464V142H543V170H850" stroke="#7790aa" stroke-width="4" fill="none"/>
      <path d="M410 92V48M401 84H419" stroke="#9db7ce" stroke-width="3"/>
      <circle cx="410" cy="46" r="4" fill="#ff7552"/>
      <circle cx="410" cy="121" r="20" fill="#f5e0a2"/><path d="M411 106V122L400 127" stroke="#0d2036" stroke-width="3" fill="none"/>
      <g stroke="#ffdb83" class="storm-grid">${windows}</g>
      <path d="M238 274V192H582V274H553V229H267V274" fill="#40516b"/>
      <path d="M231 190H589M242 229H578" stroke="#a7c3d1" stroke-width="4"/>
      <text x="410" y="217" font-size="20" letter-spacing="8" text-anchor="middle" font-weight="bold" fill="#fff1cd">${en?'SHELTER':'应急避险点'}</text>
    </g>
    <path d="M0 264H820V345H0" fill="url(#lx-road)"/>
    <path d="M0 303H820M0 331H820" stroke="#a29b8c" stroke-dasharray="52 32" stroke-width="3"/>
    <path d="M0 264H820" stroke="#c2d9f8" stroke-width="3"/>
    <g class="storm-coach">
      <path d="M0 285V219Q0 206 15 206H179Q192 206 200 226L212 256V285Z" fill="#dfebde"/>
      <path d="M0 265H212" stroke="#18a5ad" stroke-width="12"/>
      <path d="M12 216H164V249H12Z M173 216H187L201 250H173Z" fill="#13354b"/>
      <path d="M42 214V252M76 214V252M110 214V252M143 214V252" stroke="#ddeadd" stroke-width="5"/>
      <path d="M211 266L400 306L211 274" fill="#fffac8" opacity=".32"/>
      <circle cx="43" cy="284" r="14" fill="#0c172a" stroke="#466075" stroke-width="5"/><circle cx="172" cy="284" r="14" fill="#0c172a" stroke="#466075" stroke-width="5"/>
      <rect x="135" y="199" width="25" height="7" fill="#ff6244"/>
    </g>
    <g class="storm-guards">${[0,1,2].map(i=>`<g transform="translate(${452+i*114} ${i===1?62:100})">
      <path d="M0 4L-55 195H55Z" fill="#ff4d41" opacity=".23"/>
      <path d="M-32 -7H32L18 10H-18Z" fill="#0d182f"/><path d="M-43 -8H-18M18 -8H43M-10 3H10" stroke="#ff593e" stroke-width="5"/>
    </g>`).join('')}</g>
    <g transform="translate(410 126)"><g class="storm-owl">${wing}<g transform="scale(-1 1)">${wing}</g>
      <path d="M-22 -43L0 -13L22 -43L25 8L0 30L-25 8Z" fill="#2c3256" stroke="#dde4ff"/>
      <circle r="17" fill="#091728" stroke="#be8fff" stroke-width="4"/><circle r="28" fill="url(#lx-eye)"/>
    </g></g>
    <rect class="storm-rain" x="-90" y="-90" width="1050" height="530" fill="url(#lx-rain)"/>
  </svg>`
}

export function playBriefing(dialog:HTMLDialogElement,level:Difficulty,en:boolean,launch:()=>void){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  dialog.classList.add('lx-story')
  dialog.innerHTML=`<header><div><small>LINGXIAO　/　04</small><h2 id="lx-board-title">${en?'Campus storm':'风暴守校'} · ${level==='hard'?(en?'Hard':'困难'):(en?'Easy':'简单')}</h2></div>
    <button data-close aria-label="${en?'Cancel':'取消'}">×</button></header>
    <section>${film(en)}<strong></strong><i></i></section>
    <output aria-live="polite"></output>
    <footer><span>${en?'Mission clock paused':'简报期间不计时'}</span><button data-start></button></footer>`
  const caption=dialog.querySelector('output')!
  const chapter=dialog.querySelector('section strong')!
  const bar=dialog.querySelector<HTMLElement>('section i')!
  const start=dialog.querySelector('[data-start]')!
  let part=-1,elapsed=0,prev=performance.now(),id=0
  function frame(t:number){
    // The first frame timestamp can precede the key event that opened the film.
    if(!document.hidden)elapsed+=Math.max(0,Math.min(t-prev,100))
    prev=t
    const index=Math.min(2,Math.floor(elapsed/4100))
    if(index!==part){
      part=index
      dialog.dataset.part=String(part)
      caption.textContent=scenes[part][en?3:2]
      chapter.textContent='0'+(part+1)+' / 03　'+scenes[part][en?1:0]
      start.textContent=part===2?(en?'Start  ↵':'开始行动  ↵'):(en?'Skip & start  ↵':'跳过并出发  ↵')
    }
    bar.style.transform='scaleX('+Math.min(1,elapsed/12300)+')'
    if(elapsed<12300)id=requestAnimationFrame(frame)
    else if(!reduced&&document.hasFocus())launch()
  }
  frame(prev)
  return ()=>{
    cancelAnimationFrame(id)
    dialog.classList.remove('lx-story')
    delete dialog.dataset.part
  }
}
