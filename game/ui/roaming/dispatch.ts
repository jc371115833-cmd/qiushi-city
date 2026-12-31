import {Vector3} from 'three'
import type {FlightSuit} from '../../engine/flight/flightSuit'
import {timeLimits,type CallKind,type FlightCall} from '../../engine/flight/flightCall'
import {gameKey,typingIn} from '../../platform/gameKeys'
import {readLocal,writeLocal} from '../../platform/storage'
import {falconMax,hullMax} from '../../engine/flight/falcon'
import {mountResult} from './missionResult'
import './dispatch.css'

const calls:CallKind[]=['cargo','relay','intercept']
const title={
  cargo:['雨前抢运','Before the storm'],relay:['失联信标','Lost signal'],intercept:['净空行动','Clear skies'],
}
const briefs={
  cargo:['6 站 · 跨区吊运三台水泵。飞到标记上方停稳，依次取货和卸货。','6 stops · Hover over each pump, then deliver it to the next district.'],
  relay:['5 站 · 校园通信中断。依次赶往五处地标，升降至指定高度并悬停校准。','5 stops · Match the altitude and hover to restore each relay.'],
  intercept:['4 个空域 · 拦截 12 架无人机，再击落「玄隼」。红线锁定时横移，核心变青时反击。','4 sectors · Intercept 12 drones and defeat the Falcon. Strafe on red, counter on cyan.'],
}
const status={
  cargo:['抢险车道已畅通','Route cleared'],relay:['校园通信已恢复','Back online'],intercept:['救援航道已清空','Airspace clear'],
}
// Times from the former three-sector patrol remain on disk, in their own category.
const rankKey=(kind:CallKind)=>'qiushi.lingxiao.'+(kind==='intercept'?'route3.':'route2.')+document.documentElement.dataset.area+'.'+kind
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
    bar(0,tr('玄隼','Falcon')+(b.fierce?' Ⅱ':' Ⅰ'),b.hp,falconMax)
    bar(1,tr('装甲','Armor'),b.hull,hullMax)
    duel.dataset.stage=b.stage
    duel.classList.toggle('low',b.hull<=25)
    const dodge=b.stage==='fixed'
    const line=b.charging?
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
    const enemy=task.kind==='intercept'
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
  const best=new Map<CallKind,number>()
  for(const k of calls){
    const n=Number(readLocal(rankKey(k)))
    if(Number.isFinite(n)&&n>0)best.set(k,n)
  }
  function close(){
    dialog.close()
    if(owner?.call)owner.call.paused=false
    owner=undefined
    document.querySelector('#game,#world')?.dispatchEvent(new Event('qiushi:aim'))
  }
  function select(kind?:CallKind){
    const suit=owner
    if(!suit)return
    // The roaming campuses deliberately reject gameplay commands under a modal.
    dialog.close()
    if(suit.phase==='off')toggle()
    if(!suit.dispatch(kind)){
      dialog.showModal()
      dialog.querySelector('output')!.textContent=tr('此处没有足够空地，请移到开阔处再接单。','Move to an open area and try again.')
      return
    }
    close()
  }
  function open(){
    if(!current||document.querySelector('dialog[open]')||!(current.available||current.phase==='ready'||current.phase==='fly'))return
    owner=current
    owner.cancelInput()
    if(owner.call)owner.call.paused=true
    const running=owner.call&&!owner.call.ended
    dialog.innerHTML=`
      <header><div><small>LINGXIAO　/　01 — 03</small>
        <h2 id="lx-board-title">${tr('校园应急调度','Campus dispatch')}</h2></div>
        <button data-close aria-label="${tr('关闭','Close')}">×</button></header>
      <div class="lx-jobs">${calls.map((k,i)=>`
        <button data-call="${k}">
          <kbd>${i+1}</kbd><span><strong>${title[k][lang()]}</strong> <time>${tr('限时 ','Limit ')+countdown(timeLimits[k])}</time>
          <small>${briefs[k][lang()]}</small></span>
          <b>${best.has(k)?'✓ '+clock(best.get(k)!):tr('接单','Start')+' →'}</b>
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
        const type=task.kind==='cargo'?(i%2?tr('卸货','Drop'):tr('取货','Lift')):task.kind==='relay'?tr('信标','Relay'):i===3?tr('玄隼','Falcon'):tr('空域','Air')
        step.textContent=(i<task.index?'✓ ':i+1+' ')+type+' · '+place(task,i)+'  '+Math.round(task.legs[i])+' m'
        route.append(step)
      })
      dialog.querySelector('header')!.after(route)
    }
    if(document.pointerLockElement)document.exitPointerLock()
    dialog.showModal()
  }
  radio.onclick=button.onclick=open
  dialog.onclick=e=>{
    const target=(e.target as Element).closest('button')
    if(!target)return
    if(target.hasAttribute('data-close'))close()
    else if(target.hasAttribute('data-stop'))select()
    else if(target.dataset.call)select(target.dataset.call as CallKind)
  }
  dialog.oncancel=e=>{e.preventDefault();close()}
  window.addEventListener('keydown',e=>{
    if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||typingIn(e.target))return
    const code=gameKey(e)
    if(dialog.open){
      const n=/^(?:Digit|Numpad)([123])$/.exec(code)
      if(code!=='F2'&&!n)return
      e.preventDefault();e.stopImmediatePropagation()
      if(!e.repeat)n?select(calls[Number(n[1])-1]):close()
    }else if(code==='F2'&&current&&!document.querySelector('dialog[open]')){
      e.preventDefault();e.stopImmediatePropagation()
      if(!e.repeat)open()
    }
  },{capture:true,signal})
  signal.addEventListener('abort',()=>{dialog.close();dialog.remove();radio.remove()},{once:true})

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
    result(visible?task:undefined,task?title[task.kind][lang()]:'',english(),task?clock(task.elapsed):'')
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
      text(counter,best.size+' / 3')
      return
    }
    if(charted!==task){
      charted=task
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
        if(time<(best.get(kind)??Infinity)){
          best.set(kind,time)
          writeLocal(rankKey(kind),String(time))
        }
      }
      text(hint,status[kind][lang()]+' · '+clock(task.elapsed))
      return
    }
    if(!goal)return
    markers(suit,task)
    const p=suit.position
    const station=task.station!
    const far=kind==='intercept'&&Math.hypot(station.x-p.x,station.z-p.z)>120
    const aim=far?station:goal
    const dx=aim.x-p.x,dz=aim.z-p.z,dist=Math.hypot(dx,dz)
    const dy=aim.y-p.y
    const angle=Math.atan2(dx,-dz)*180/Math.PI-suit.missiles.heading
    const cargo=kind==='cargo',enemy=kind==='intercept'
    const delta=cargo?(dy> -4?dy+5:dy< -19?dy+18:0):dy
    nav.hidden=false
    nav.classList.toggle('enemy',enemy)
    const step=task.boss?tr('决战','Final'):enemy?tr('空域','Sector'):cargo?(task.carrying?tr('卸货','Drop'):tr('取货','Lift')):tr('信标','Relay')
    text(nav.querySelector('strong')!,step+' '+(task.index+1)+'/'+task.sites.length+' · '+place(task,task.index))
    nav.querySelector('b')!.style.transform='rotate('+(angle-90)+'deg)'
    const alt=Math.abs(delta)>(cargo?0:enemy?2:5)?'  '+(delta>0?'↑':'↓')+Math.ceil(Math.abs(delta))+' m':''
    text(nav.querySelector('span')!,Math.round(dist)+' m'+alt+(far?tr('　接近巡航区','　Approach sector'):''))
    const action=cargo?(task.carrying?tr('放下水泵','Lower pump'):tr('吊起水泵','Lift pump')):tr('校准信标','Sync relay')
    const line=suit.phase==='ready'?tr('按空格或点起飞','Launch to begin'):
      task.boss?tr('指挥机 · 玄隼','Commander · Falcon'):
      enemy?tr('第 '+task.wave+' 波 · 双炮或导弹','Wave '+task.wave+' · Intercept'):
      task.clearance?tr('吊物避障 · 自动升高','Lifting past obstacle'):
      task.hold? action+' '+Math.floor(task.hold*100)+'%':
      dist>task.distanceLimit?(cargo?(task.carrying?tr('送往卸货位 · 悬停','Deliver & hover'):tr('飞至水泵上方悬停','Hover over pump')):tr('飞向信标','Reach relay')):
      alt?(delta>0?tr('升高','Climb'):tr('降低高度','Descend')):tr('松开方向键悬停','Hover here')
    text(hint,line)
  }
}
