import {Vector3} from 'three'
import type {FlightSuit} from '../../engine/flight/flightSuit'
import {timeLimits,type CallKind,type Difficulty,type ScoreKey,type FlightCall} from '../../engine/flight/flightCall'
import {stormMax} from '../../engine/flight/storm'
import {playBriefing} from './stormIntro'
import {gameKey,typingIn} from '../../platform/gameKeys'
import {readLocal,writeLocal} from '../../platform/storage'
import {falconMax,hullMax} from '../../engine/flight/falcon'
import {mountResult} from './missionResult'
import './dispatch.css'

const calls:CallKind[]=['cargo','relay','intercept','storm']
const title={
  storm:['风暴守校','Campus storm'],
  cargo:['雨前抢运','Before the storm'],relay:['失联信标','Lost signal'],intercept:['净空行动','Clear skies'],
}
const briefs={
  storm:['高难度 · 解除疏散通道和抢修路线的封锁，阻止三形态母机「雷枭」切断避险点供电。','Elite · Clear two routes and defend the shelter from three forms of Tempest.'],
  cargo:['6 站 · 跨区吊运三台水泵。飞到标记上方停稳，依次取货和卸货。','6 stops · Hover over each pump, then deliver it to the next district.'],
  relay:['5 站 · 校园通信中断。依次赶往五处地标，升降至指定高度并悬停校准。','5 stops · Match the altitude and hover to restore each relay.'],
  intercept:['4 个空域 · 拦截 12 架无人机，再击落「玄隼」。红线锁定时横移，核心变青时反击。','4 sectors · Intercept 12 drones and defeat the Falcon. Strafe on red, counter on cyan.'],
}
const status={
  storm:['避险点供电稳定','Shelter powered'],
  cargo:['抢险车道已畅通','Route cleared'],relay:['校园通信已恢复','Back online'],intercept:['救援航道已清空','Airspace clear'],
}
// Times from the former three-sector patrol remain on disk, in their own category.
const rankKey=(kind:ScoreKey)=>'qiushi.lingxiao.'+(kind==='intercept'?'route3.':'route2.')+document.documentElement.dataset.area+'.'+kind
function clock(t:number){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+'.'+Math.floor(t*10)%10}
function countdown(seconds:number){
  const n=Math.ceil(seconds)
  return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
}
function text(el:Element,s:string){if(el.textContent!==s)el.textContent=s}

// Dispatch only exists while the optional workshop module is enabled.
export function mountDispatch(root:HTMLElement,toggle:()=>void,english:()=>boolean,signal:AbortSignal){
  const lang=()=>english()?1:0
  const tr=(zh:string,en:string)=>english()?en:zh
  const button=document.createElement('button')
  button.id='lx-dispatch'
  button.setAttribute('aria-keyshortcuts','F2')
  button.innerHTML='<kbd>F2</kbd><strong></strong><small></small><span></span><time role="timer" hidden></time><i></i>'
  const timer=button.querySelector('time')!
  root.querySelector('.lx-dial')!.append(button)
  const name=button.querySelector('strong')!,counter=button.querySelector('small')!
  const hint=button.querySelector('span')!,progress=button.querySelector('i')!
  const nav=document.createElement('div')
  nav.id='lx-waypoint'
  nav.hidden=true
  nav.innerHTML='<b>➤</b><div><strong></strong><span></span></div>'
  root.append(nav)
  const result=mountResult(root)
  const radioLine=document.createElement('div')
  radioLine.className='lx-transmission'
  radioLine.innerHTML='<b></b><span></span>'
  radioLine.hidden=true
  root.append(radioLine)
  let lastSector='',until=0
  const duel=document.createElement('div')
  duel.id='lx-duel'
  duel.hidden=true
  duel.innerHTML='<div><strong></strong><b></b><i></i></div><div><strong></strong><b></b><i></i></div><span></span>'
  root.append(duel)
  const bars=Array.from(duel.querySelectorAll('div'))
  function bar(i:number,label:string,n:number,max:number){
    const row=bars[i]
    text(row.querySelector('strong')!,label)
    text(row.querySelector('b')!,n+' / '+max)
    row.querySelector('i')!.style.transform='scaleX('+n/max+')'
  }
  function battle(task:FlightCall){
    const b=task.boss!
    const w=b.storm
    bar(0,w?tr('雷枭','Tempest')+[' Ⅰ',' Ⅱ',' Ⅲ'][w.form]:tr('玄隼','Falcon')+(b.fierce?' Ⅱ':' Ⅰ'),b.hp,w?stormMax:falconMax)
    bar(1,tr('装甲','Armor'),b.hull,hullMax)
    duel.dataset.stage=b.stage
    duel.classList.toggle('low',b.hull<=25)
    const dodge=b.stage==='fixed'
    const evade=w?.attack==='pulse'?tr('脉冲 · 升降避开','Pulse · Climb/dive'):
      w?.attack==='bolt'?tr('落雷 · 冲出光柱','Storm · Leave columns'):tr('贯穿炮 · 横移','Lance · Strafe')
    const line=w&&b.charging?(dodge?'⚠ ':'')+evade+'  '+b.warning.toFixed(1)+' s':
      w&&b.stage==='beam'?evade:
      b.charging?
      (dodge?tr('射线锁定 · 立即横移','Locked · Strafe now'):tr('追踪中 · 准备闪避','Tracking · Get ready'))+'  '+b.warning.toFixed(1)+' s':
      b.stage==='beam'?tr('光束发射','Beam fired'):
      b.vulnerable?tr('核心散热 · 伤害 ×1.5','Venting · Damage ×1.5')+'  '+b.remaining.toFixed(1)+' s':
      !b.engaged?tr('前往最后空域','Approach final sector'):
      b.dodging?tr('高速侧闪','Evasive roll'):tr('注意闪避 · 保持机动','Keep moving')
    const hit=b.hurt?tr('装甲受损','Armor hit'):b.decoy?tr('导弹已被甩开','Missiles evaded'):b.flash?'-'+b.damage:''
    text(duel.querySelector('span')!,line+(hit?'　'+hit:''))
  }
  const radio=document.createElement('button')
  radio.id='lx-radio'
  radio.setAttribute('aria-keyshortcuts','F2')
  radio.hidden=true
  root.parentElement!.append(radio)
  const pins=Array.from({length:5},()=>{
    const pin=document.createElement('div')
    pin.className='lx-mission-pin'
    pin.hidden=true
    pin.innerHTML='<i></i><span></span>'
    root.append(pin)
    return pin
  })
  const projection=new Vector3()
  let charted:FlightCall|undefined
  function place(task:FlightCall,i:number){
    const site=task.sites[i]
    const label=english()?site.en||site.name:site.name
    return label||tr('作业区 ','Zone ')+(i+1)
  }
  function markers(suit:FlightSuit,task:FlightCall){
    const camera=suit.missiles.viewCamera
    if(!camera)return
    const enemy=task.combat
    for(let i=0;i<pins.length;i++){
      const point=enemy?task.targets[i]:i===0?task.goal:undefined
      if(!point||enemy&&task.targets[i].cool)continue
      const d=Math.hypot(point.x-suit.position.x,point.z-suit.position.z)
      if(!enemy&&d<7)continue
      projection.set(point.x,point.y+(task.kind==='cargo'?1.6:0),point.z)
        .applyMatrix4(camera.matrixWorldInverse)
      const behind=projection.z>=0
      if(behind){
        projection.x=projection.x<0?-2:2
        projection.y=0
      }else projection.applyMatrix4(camera.projectionMatrix)
      const outside=behind||Math.abs(projection.x)>.84||Math.abs(projection.y)>.63
      if(outside&&enemy&&task.goal!==point)continue
      if(enemy&&!outside&&d<95)continue // near the target, keep the sights clear
      const pin=pins[i]
      pin.hidden=false
      pin.classList.toggle('enemy',enemy)
      pin.classList.toggle('outside',outside)
      const k=Math.max(1,Math.abs(projection.x)/.84,Math.abs(projection.y)/.63)
      pin.style.left=(50+50*projection.x/k)+'%'
      pin.style.top=(50-50*projection.y/k)+'%'
      pin.style.setProperty('--heading',Math.atan2(-projection.y,projection.x)+'rad')
      text(pin.querySelector('span')!,task.boss?'BOSS':enemy?'T0'+(i+1):tr('目标 ','GO ')+(task.index+1))
    }
  }
  const dialog=document.createElement('dialog')
  dialog.id='lx-board'
  dialog.setAttribute('aria-labelledby','lx-board-title')
  document.body.append(dialog)
  let current:FlightSuit|undefined,owner:FlightSuit|undefined,recorded:FlightCall|undefined
  const best=new Map<ScoreKey,number>()
  for(const k of [...calls,'stormHard'] as const){
    const n=Number(readLocal(rankKey(k)))
    if(Number.isFinite(n)&&n>0)best.set(k,n)
  }
  let stopFilm:(()=>void)|undefined
  let selection:Difficulty='easy'
  const mode=(level:Difficulty)=>level==='hard'?tr('困难','Hard'):tr('简单','Easy')
  function close(){
    stopFilm?.()
    stopFilm=undefined
    dialog.close()
    if(owner?.call)owner.call.paused=false
    owner=undefined
    document.querySelector('#game,#world')?.dispatchEvent(new Event('qiushi:aim'))
  }
  function select(kind?:CallKind,level:Difficulty='easy'){
    const suit=owner
    if(!suit)return
    // The roaming campuses deliberately reject gameplay commands under a modal.
    dialog.close()
    if(suit.phase==='off')toggle()
    if(!suit.dispatch(kind,level)){
      dialog.showModal()
      dialog.querySelector('output')!.textContent=tr('此处没有足够空地，请移到开阔处再接单。','Move to an open area and try again.')
      return
    }
    close()
  }
  function difficulties(){
    dialog.innerHTML=`<header><div><small>LINGXIAO　/　04</small><h2 id="lx-board-title">${title.storm[lang()]}</h2></div>
      <button data-close aria-label="${tr('关闭','Close')}">×</button></header>
      <p class="lx-story-help">${tr('雷暴导致应急机群失控。护送师生撤离，接应抢修车队，保住避险点供电。两档敌人强度相同，倒计时从出发时开始。','Clear two routes and save the shelter. Same enemies, different time limits.')}</p>
      <div class="lx-jobs">${(['easy','hard'] as const).map((level,i)=>{
        const key=i?'stormHard':'storm'
        return `<button data-level="${level}"><kbd>${i+1}</kbd><span><strong>${mode(level)}</strong> <time>${countdown(timeLimits[key])}</time>
          <small>${i?tr('分秒必争，适合熟悉蓄力与闪避后挑战。','For experienced pilots. Every second counts.'):tr('有时间观察三种攻击，练习躲避再反击。','Time to practice dodging each attack.')}</small></span>
          <b>${best.has(key)?'✓ '+clock(best.get(key)!):'→'}</b></button>`
      }).join('')}</div>
      <footer><output>${tr('肩弹命中率 30% · 点射伤害低，建议提前蓄力','Missiles 30% · Charge your shots')}</output>
      <button data-back>${tr('返回','Back')}</button></footer>`
    dialog.scrollTop=0
  }
  function launch(){
    if(!stopFilm)return
    stopFilm()
    stopFilm=undefined
    select('storm',selection)
    if(dialog.open){
      difficulties()
      text(dialog.querySelector('output')!,tr('此处无法规划路线，请移到开阔处。','Move to open ground.'))
    }
  }
  function story(level:Difficulty){
    selection=level
    stopFilm=playBriefing(dialog,level,english(),launch)
    dialog.scrollTop=0
  }
  function open(){
    if(!current||document.querySelector('dialog[open]')||!(current.available||current.phase==='ready'||current.phase==='fly'))return
    owner=current
    owner.cancelInput()
    if(owner.call)owner.call.paused=true
    jobs()
    document.querySelector('#game,#world')?.dispatchEvent(new Event('qiushi:release-aim'))
    dialog.showModal()
  }
  function jobs(){
    if(!owner)return
    const running=owner.call&&!owner.call.ended
    dialog.innerHTML=`
      <header><div><small>LINGXIAO　/　01 — 04</small>
        <h2 id="lx-board-title">${tr('校园应急调度','Campus dispatch')}</h2></div>
        <button data-close aria-label="${tr('关闭','Close')}">×</button></header>
      <div class="lx-jobs">${calls.map((k,i)=>`
        <button data-call="${k}">
          <kbd>${i+1}</kbd><span><strong>${title[k][lang()]}</strong> <time>${k==='storm'?tr('简单 / 困难','Easy / Hard'):tr('限时 ','Limit ')+countdown(timeLimits[k])}</time>
          <small>${briefs[k][lang()]}</small></span>
          <b>${k==='storm'?tr('选难度','Select')+' →':best.has(k)?'✓ '+clock(best.get(k)!):tr('接单','Start')+' →'}</b>
        </button>`).join('')}</div>
      <footer><output>${running?tr('重新接单将重置当前进度','Starting a call replaces this one'):tr('按数字键接单，或直接点选','Press a number or select a call')}</output>
      ${owner.call?'<button data-stop>'+tr('返回自由飞行','Free flight')+'</button>':''}</footer>`
    if(running&&owner.call){
      const task=owner.call
      text(dialog.querySelector('header small')!,tr('已暂停　剩余 ','Paused　Time left ')+countdown(task.remaining))
      const route=document.createElement('ol')
      route.className='lx-route'
      task.sites.forEach((_,i)=>{
        const step=document.createElement('li')
        if(i===task.index)step.setAttribute('aria-current','step')
        const type=task.kind==='storm'?[tr('疏散','Evacuate'),tr('抢修','Repair'),tr('保供','Defend')][i]:
          task.kind==='cargo'?(i%2?tr('卸货','Drop'):tr('取货','Lift')):task.kind==='relay'?tr('信标','Relay'):i===3?tr('玄隼','Falcon'):tr('空域','Air')
        step.textContent=(i<task.index?'✓ ':i+1+' ')+type+' · '+place(task,i)+'  '+Math.round(task.legs[i])+' m'
        route.append(step)
      })
      dialog.querySelector('header')!.after(route)
    }
    dialog.scrollTop=0
  }
  radio.onclick=button.onclick=open
  dialog.onclick=e=>{
    const target=(e.target as Element).closest('button')
    if(!target)return
    if(target.hasAttribute('data-close'))close()
    else if(target.hasAttribute('data-back'))jobs()
    else if(target.hasAttribute('data-start'))launch()
    else if(target.dataset.level)story(target.dataset.level as Difficulty)
    else if(target.dataset.call==='storm')difficulties()
    else if(target.hasAttribute('data-stop'))select()
    else if(target.dataset.call)select(target.dataset.call as CallKind)
  }
  dialog.oncancel=e=>{e.preventDefault();close()}
  window.addEventListener('keydown',e=>{
    if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||typingIn(e.target))return
    const code=gameKey(e)
    if(dialog.open){
      const n=/^(?:Digit|Numpad)([1234])$/.exec(code)
      if(code!=='F2'&&!n&&!(stopFilm&&['Space','Enter','NumpadEnter'].includes(code)))return
      e.preventDefault();e.stopImmediatePropagation()
      if(e.repeat)return
      if(code==='F2')close()
      else if(stopFilm){if(!n)launch()}
      else if(n&&dialog.querySelector('[data-level]')){
        if(n[1]==='1'||n[1]==='2')story(n[1]==='2'?'hard':'easy')
      }else if(n)n[1]==='4'?difficulties():select(calls[Number(n[1])-1])
    }else if(code==='F2'&&current&&!document.querySelector('dialog[open]')){
      e.preventDefault();e.stopImmediatePropagation()
      if(!e.repeat)open()
    }
  },{capture:true,signal})
  signal.addEventListener('abort',()=>{stopFilm?.();dialog.close();dialog.remove();radio.remove()},{once:true})

  return (suit?:FlightSuit)=>{
    current=suit
    const task=suit?.call
    const visible=!!suit&&(suit.phase==='ready'||suit.phase==='fly')
    timer.hidden=!task||task.ended
    if(task&&!task.ended){
      text(timer,countdown(task.remaining))
      timer.classList.toggle('urgent',task.remaining<=30)
    }
    duel.hidden=!(visible&&task?.boss&&!task.ended)
    if(!duel.hidden&&task)battle(task)
    root.classList.toggle('lx-dueling',!duel.hidden)
    root.classList.toggle('lx-damaged',!duel.hidden&&!!task?.boss?.hurt)
    const storm=task?.kind==='storm'
    const label=task?title[task.kind][lang()]+(storm?' · '+mode(task.difficulty):''):''
    result(visible?task:undefined,label,english(),task?clock(task.elapsed):'')
    radioLine.hidden=true
    root.classList.toggle('lx-loaded',!!task?.carrying)
    button.hidden=!visible
    nav.hidden=true
    radio.hidden=!suit?.available
    if(!radio.hidden)text(radio,tr('F2　校园救援','F2　Dispatch'))
    for(const pin of pins)pin.hidden=true
    if(!visible||!suit)return
    button.classList.toggle('running',!!task)
    button.classList.toggle('complete',!!task?.finished)
    button.classList.toggle('failed',!!task?.failed)
    if(!task){
      text(name,tr('校园救援','Dispatch'))
      text(counter,calls.filter(k=>best.has(k)||k==='storm'&&best.has('stormHard')).length+' / 4')
      return
    }
    if(charted!==task){
      charted=task
      lastSector=''
      button.dataset.legs=task.legs.map(Math.round).join(',')
    }
    const {kind,done,total,goal}=task
    text(name,title[kind][lang()])
    text(counter,task.boss&&!task.ended?'BOSS':done+' / '+total)
    progress.style.transform='scaleX('+((done+(task.carrying?.5:0)+task.hold*(kind==='cargo'?.5:1))/total)+')'
    if(task.failed){
      text(hint,task.timedOut?tr('超时 · F2 重试','Time up · F2 to retry'):tr('任务失败 · F2 重新挑战','Failed · F2 to retry'))
      return
    }
    if(task.finished){
      if(recorded!==task){
        recorded=task
        const time=Math.max(.1,task.elapsed)
        if(time<(best.get(task.scoreKey)??Infinity)){
          best.set(task.scoreKey,time)
          writeLocal(rankKey(task.scoreKey),String(time))
        }
      }
      text(hint,status[kind][lang()]+' · '+clock(task.elapsed))
      return
    }
    if(!goal)return
    markers(suit,task)
    const p=suit.position
    const station=task.station!
    const far=task.combat&&Math.hypot(station.x-p.x,station.z-p.z)>120
    if(storm){
      const sector=String(task.wave)
      if(lastSector!==sector){
        lastSector=sector
        until=task.elapsed+5
        text(radioLine.querySelector('b')!,tr('应急广播','Dispatch'))
        text(radioLine.querySelector('span')!,[
          tr('校车正等候撤离。请用蓄力炮解除三架护卫机的封锁。','The shuttle is waiting. Charge your cannon to disable three guards.'),
          tr('师生已撤离。抢修车队被四架护卫机拦住，请前往支援！','Evacuation complete. Four guards are blocking the repair convoy!'),
          tr('抢修车已抵达。雷枭逼近备用电源，趁核心变青时蓄力反击！','Crew in place. Stop Tempest at the backup supply. Fire when the core turns cyan.'),
        ][task.index])
      }
      radioLine.hidden=task.elapsed>until||!!task.boss?.engaged
    }
    const aim=far?station:goal
    const dx=aim.x-p.x,dz=aim.z-p.z,dist=Math.hypot(dx,dz)
    const dy=aim.y-p.y
    const angle=Math.atan2(dx,-dz)*180/Math.PI-suit.missiles.heading
    const cargo=kind==='cargo',enemy=task.combat
    const delta=cargo?(dy> -4?dy+5:dy< -19?dy+18:0):dy
    nav.hidden=false
    nav.classList.toggle('enemy',enemy)
    const step=storm?[tr('疏散','Evacuate'),tr('抢修','Repair'),tr('保供','Defend')][task.index]:
      task.boss?tr('决战','Final'):enemy?tr('空域','Sector'):cargo?(task.carrying?tr('卸货','Drop'):tr('取货','Lift')):tr('信标','Relay')
    text(nav.querySelector('strong')!,step+' '+(task.index+1)+'/'+task.sites.length+' · '+place(task,task.index))
    nav.querySelector('b')!.style.transform='rotate('+(angle-90)+'deg)'
    const alt=Math.abs(delta)>(cargo?0:enemy?2:5)?'  '+(delta>0?'↑':'↓')+Math.ceil(Math.abs(delta))+' m':''
    text(nav.querySelector('span')!,Math.round(dist)+' m'+alt+(far?tr('　接近巡航区','　Approach sector'):''))
    const action=cargo?(task.carrying?tr('放下水泵','Lower pump'):tr('吊起水泵','Lift pump')):tr('校准信标','Sync relay')
    const line=suit.phase==='ready'?tr('按空格或点起飞','Launch to begin'):
      storm?(task.jam?tr('导弹已被甩开','Missiles evaded'):mode(task.difficulty)+' · '+(task.boss?tr('雷枭','Tempest'):tr('蓄力破甲','Charge'))):
      task.boss?tr('指挥机 · 玄隼','Commander · Falcon'):
      enemy?tr('第 '+task.wave+' 波 · 双炮或导弹','Wave '+task.wave+' · Intercept'):
      task.clearance?tr('吊物避障 · 自动升高','Lifting past obstacle'):
      task.hold? action+' '+Math.floor(task.hold*100)+'%':
      dist>task.distanceLimit?(cargo?(task.carrying?tr('送往卸货位 · 悬停','Deliver & hover'):tr('飞至水泵上方悬停','Hover over pump')):tr('飞向信标','Reach relay')):
      alt?(delta>0?tr('升高','Climb'):tr('降低高度','Descend')):tr('松开方向键悬停','Hover here')
    text(hint,line)
  }
}
