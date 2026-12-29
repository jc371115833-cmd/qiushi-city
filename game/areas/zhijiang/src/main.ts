import {createPauseDialog} from '../../../ui/pause'
import {icon} from '../../../ui/icons'
import {consumeResume,rememberArea} from '../../../ui/menu/home'
import {bindSwitcher} from '../../../platform/switcher'
import {GameDisplay,viewport} from '../../../platform/viewport'
import {enableStats} from '../../../platform/analytics'
import {openSlot,type SaveStatus} from '../../../platform/storage'
import {createWorldMenu,type WorldTab} from '../../../ui/world'
import {keyLabel,setControlScheme} from '../../../engine/controls'
import {looks} from '../../../engine/avatar/wardrobe.js'
import {FixedClock} from '../../../engine/timing'
import {openProfile} from '../../../gameplay/profile'
import {dist,places,times,race,type Place} from './campus'
import {arrivalPoint,mountainTime,starters} from './session'
import {finish,restore,saveKey} from './journal'
import {Game} from './game'
import {atHouse} from './sketches'
import {aim,collect,subjects} from './photography'
import {createView,type Shot} from './view'
import {panels,get} from './panels'
import {campusMap} from './map'
import {bindInput} from './input'
import {Cinema,cuts} from './cinema'

// One struck bell, with exponentially decaying inharmonic partials.
function bell(){
  let ctx:AudioContext|undefined
  return (level:number)=>{
    if(!window.AudioContext||!level)return
    try{
      ctx??=new AudioContext()
      void ctx.resume().catch(()=>{})
      for(const [freq,volume,decay] of [[221,.09,4.2],[445,.07,3.8],[593,.055,2.3],[888,.037,1.8],[1317,.024,1]]){
        const osc=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime
        osc.frequency.value=freq;gain.gain.setValueAtTime(.0001,now)
        gain.gain.exponentialRampToValueAtTime(volume*level,now+.012)
        gain.gain.exponentialRampToValueAtTime(.0001,now+decay)
        osc.connect(gain).connect(ctx.destination);osc.start(now);osc.stop(now+decay)
      }
    }catch{/* Audio is optional. */}
  }
}

async function launch(){
  const slot=openSlot(saveKey)
  const journal=restore(slot.initial),game=new Game(journal)
  const profile=openProfile('zhijiang')
  const day=mountainTime(game,profile),simulation=new FixedClock()
  setControlScheme(profile.state.keys)
  const display=new GameDisplay(get('stage'))
  const spawn=get<HTMLSelectElement>('spawn')
  places.forEach((p,i)=>spawn.add(new Option(String(i+1).padStart(2,'0')+'　'+p.name,p.id)))
  spawn.value=journal.anchor
  let picked:number|undefined
  function select(look:number){
    get('lookLabel').textContent=looks[look].name
    get('looks').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(starters[i]===look)))
  }
  starters.forEach((look,i)=>{
    const b=document.createElement('button'),item=looks[look]
    b.setAttribute('aria-label',item.name);b.style.setProperty('--tint',item.color)
    b.title=item.name
    b.onclick=()=>{picked=look;journal.look=i;select(look)}
    get('looks').append(b)
  })
  select(profile.look)
  const canvas=get<HTMLCanvasElement>('world')
  const map=campusMap(game,get('mini'))
  const view=await createView(canvas,game,display.mobile,map.guide,profile,day)
  if(document.documentElement.classList.contains('failed'))return
  bindSwitcher(document.querySelector('[data-switch-area]'))
  const stats=enableStats(get('help'))
  const strike=bell(),chime=()=>strike(profile.state.volume)
  let title=true,low=false,muted=false,toastUntil=0,celebrate=0
  let shot:Shot|undefined
  let previousView=game.view,previousPitch=0
  let centering=false,hideHud=false
  const input=bindInput(game,()=>!title&&!ui.open&&!menu.active&&!paused.active&&!shot&&!celebrate,act,()=>profile.state.sensitivity)
  function resize(){
    display.resize();input.reset()
    view.resize(viewport.width,viewport.height)
    if(!get('shade').hidden&&get('panel').classList.contains('drawing'))observe()
    get('portrait').hidden=!display.portraitMenu
    get('begin').textContent=display.portraitMenu?'横屏进入校园':'进入校园'
  }
  function observe(){
    if(game.near)view.draw(0,performance.now()/1000,'walk',undefined,true,game.near)
  }
  function showStatus(status:SaveStatus){
    get('warning').hidden=status==='ok'
    get('warning').textContent=status==='changed'?'另一页已更新进度，本页暂停保存。刷新后可读取新进度。':'当前无法保存，请检查浏览器存储空间。'
  }
  function checkpoint(){
    const status=slot.save(journal)
    showStatus(status)
    return status
  }
  function save(){if(!title)checkpoint()}
  function notify(text:string){
    toastUntil=performance.now()+2550
    get('toast').textContent=text;get('toast').hidden=false
  }
  function stopRace(){
    if(game.checkpoint<0)return
    game.checkpoint=-1;game.resetMotion()
    reportRaceExit()
  }
  function reportRaceExit(){
    stats?.job('ascent','abort')
    notify('已结束骑行计时')
    if(game.station)stats?.job('chime','start')
  }
  function travel(p:Place,toDoor=false){
    stopRace()
    game.travel(p.id,toDoor)
    if(!toDoor)applyCamera()
    notify(toDoor?p.name+'入口　·　按互动键进入一层':atHouse(p)?
      p.name+'　·　观察门窗与外廊，再点速写':p.name+'　·　'+p.note)
  }
  const cinema=get('cinema')
  function updateCinema(film:Cinema){
    const heading=get('filmTitle')
    if(cinema.dataset.cut!==String(film.index)){
      cinema.dataset.cut=String(film.index)
      heading.querySelector('strong')!.textContent=film.cut.title
      heading.querySelector('span')!.textContent=film.cut.subtitle
      get<HTMLButtonElement>('pauseFilm').previousElementSibling!.toggleAttribute('disabled',film.index===0)
      get<HTMLButtonElement>('pauseFilm').nextElementSibling!.toggleAttribute('disabled',film.index===cuts.length-1)
    }
    write(get('pauseFilm'),film.paused?'继续':'暂停')
    cinema.style.setProperty('--fade',String(film.frame().fade))
    cinema.style.setProperty('--played',String((film.index+film.fraction)/cuts.length))
  }
  function leaveCinema(){
    game.film=undefined
    get('hud').hidden=false;cinema.hidden=true
    input.reset();updateHud()
  }
  function ring(){
    if(!finish(journal))return
    game.goal=undefined
    if(!muted)chime()
    stats?.job('chime','win');save()
    celebrate=3.8;input.reset()
    notify('之江校时完成　·　钟声明信片已收入手记')
  }
  const ui=panels(game,map,{
    pause(){input.reset();game.resetMotion();get('toast').hidden=true},
    notify,save,travel,observe,openTravel:()=>world('travel'),
    watch(){
      input.reset()
      get('hud').hidden=true;cinema.hidden=false
      game.film=new Cinema(matchMedia('(prefers-reduced-motion: reduce)').matches)
      updateCinema(game.film)
    },
    bookmark(key){act(key)},
    start(){
      if(game.room)game.enter()
      if(game.tour)game.ride()
      game.goal=undefined;journal.next=0;save()
      stats?.job('chime','start')
    },
    abandon(){journal.next=-1;game.goal=undefined;stats?.job('chime','abort');save()},
    startRace(){
      if(game.station)stats?.job('chime','abort')
      game.startRace()
      profile.ride('bike')
      stats?.job('ascent','start')
      notify('穿过金色路标　·　前进加速，左右转向')
    },
    stopRace,ring,
    tour(){
      stopRace()
      game.startTour()
      profile.ride('bus')
      notify('正门 → 情人桥　·　自动游览中，用方向控制接管驾驶')
    },
    photograph(subject){
      game.travel(subject.id)
      game.lens=subject
      // A loose starting frame leaves the player to locate the motif.
      const desired=aim(game,subject),i=subjects.indexOf(subject)
      game.yaw=desired.yaw+(i%2?-.17:.16)
      game.pitch=desired.pitch+(i%3?.12:-.09)
      get('subject').textContent=subject.title
      get('clue').textContent=subject.clue
      get('hud').hidden=true
      get('finder').hidden=false
      get('toast').hidden=true
      centering=false
      input.reset()
      updateFinder(0)
    },
    card(){view.postcard('月轮钟声','postcard')},
    shot(hit){
      const hoop=game.nearBasket
      if(!hoop)return
      previousView=game.view;previousPitch=game.pitch
      if(game.view===3)game.view=1
      game.yaw=Math.atan2(hoop.rim.x-game.x,game.z-hoop.rim.z)
      game.pitch=-Math.atan2(1.5,dist(hoop.rim,game))
      shot={start:{x:game.x,z:game.z},target:hoop.rim,success:hit,age:0}
    },
    quality(){low=!low;view.setLight(low);return low},
    muted:()=>muted,
    toggleSound(){muted=!muted;if(!muted)chime()}
  })
  function applyCamera(){
    if(!game.room)game.view=profile.state.camera===2?3:profile.state.camera===1?2:1
  }
  function applyProfile(){
    view.applyPortrait()
    day.apply();applyCamera()
    setControlScheme(profile.state.keys)
    if(title&&picked===undefined)select(profile.look)
    for(const [id,command,label] of [['n','missions','手记'],['h','how','帮助'],['c','character','角色']] as const){
      const button=document.querySelector<HTMLButtonElement>('[data-key="'+id+'"]')!
      button.title=label+' ('+keyLabel(command)+')'
    }
  }
  const menu=createWorldMenu({
    area:'zhijiang',profile,playing:()=>!title,apply:applyProfile,applyPortrait:view.applyPortrait,
    pause(open){
      input.reset();simulation.reset()
      if(open){get('toast').hidden=true;stats?.update(performance.now(),false)}
    },
    abandon:()=>game.checkpoint>=0?'出发会中止本次骑行计时，原有最佳成绩仍会保留。':undefined,
    save:checkpoint,
    leave(){
      if(game.checkpoint>=0)stopRace()
      game.travel(journal.anchor)
    },
    recallKey:scheme=>keyLabel('reset',scheme),
    map:()=>ui.locationMenu(),garage:()=>ui.locationMenu(),help:ui.guide,
    tasks:ui.journal,anchor:titlePage,
  })
  const paused=createPauseDialog(get('stage'),()=>({
    place:get('location').textContent??'之江校区',
    task:{name:get('quest').textContent??'之江手记'},
  }),id=>{
    if(id==='exit')titlePage()
    else if(id==='map')ui.locationMenu()
    else if(id==='missions')ui.journal()
    else if(id==='how')ui.guide()
    else if(id==='garage')world('garage')
    else if(id==='world.travel')world('travel')
    else if(id==='world.settings')world('settings')
    else if(id==='world.journal')world('journal')
    else if(id==='world.character')world('character')
  },()=>{
    day.stage()
    const local=checkpoint(),shared=profile.save()
    if(local==='changed'||shared==='changed')return '另一页面更新了档案，请刷新后再试。'
    return undefined
  })
  get('hudPause').innerHTML=icon('pause',18)
  function world(tab:WorldTab){
    day.stage()
    menu.open(tab)
  }
  function suspend(){
    input.reset();simulation.reset()
    if(title||menu.active)return
    day.stage()
    profile.save()
  }
  function titlePage(){
    if(!title)suspend()
    stopRace()
    picked=undefined;hideHud=false
    select(profile.look)
    if(!title)stats?.exit(performance.now())
    title=true;ui.close();input.reset();game.resetMotion()
    get('title').hidden=false;get('hud').hidden=true;get('toast').hidden=true
    get('resume').textContent=game.station?'校时进度已记录　·　下一站 '+game.station.name:
      journal.complete?'已解锁　·　月轮钟声明信片':''
    display.leave();resize()
    showStatus(slot.status())
  }
  function begin(wide:boolean,arrival?:Place){
    if(!title||ui.open)return
    get('title').hidden=true;get('hud').hidden=false
    title=false;display.enter(wide);resize()
    if(!arrival)journal.anchor=spawn.value
    game.travel(arrival?.id??spawn.value)
    if(picked!==undefined&&profile.choose(picked,profile.face)==='changed')
      notify('另一页已修改角色，已保留原有档案')
    rememberArea('zhijiang')
    const status=profile.visit()
    profile.refresh()
    applyProfile()
    save()
    if(status!=='ok')showStatus(status)
    stats?.enter(performance.now())
    if(game.station)stats?.job('chime','start')
    updateHud()
    if(arrival)notify('抵达之江校区　·　'+arrival.name)
    menu.prompt()
  }
  function actionLabel(){
    if(game.inVehicle)return '下车'
    if(game.atCounter)return game.atCounter.action
    if(game.room)return '离开'+game.room.name
    if(game.atStation)return game.station!.id==='clock'?'敲响钟楼':'拨准旧表'
    if(game.nearDoor)return '进入'+game.nearDoor.name
    if(game.nearBasket)return '定点投篮'
    if(game.nearBike>=0)return '骑上单车'
    const house=atHouse(game)
    if(house)return (journal.sketches.includes(house.id)?'查看速写 · ':'速写 · ')+game.near!.name
    if(game.near)return '了解'+game.near.name
    return ''
  }
  function updateFinder(dt:number){
    const s=game.lens!
    if(centering){
      const {dx,dy}=aim(game,s),factor=1-Math.exp(-8*dt)
      game.yaw+=dx*factor;game.pitch+=dy*factor
      if(Math.abs(dx)+Math.abs(dy)<.003)centering=false
    }
    const {tip,ready}=aim(game,s)
    get('finder').classList.toggle('ready',ready)
    get('hint').textContent=tip
  }
  function leaveFinder(){
    get('finder').hidden=true;get('hud').hidden=false
    game.travel(game.lens!.id)
    input.reset()
  }
  function act(key:string){
    if(menu.active||paused.active)return
    if(ui.open){if(key==='escape')ui.close();return}
    if(title){
      if(key==='enter'&&!document.querySelector('button:focus'))begin(true)
      return
    }
    if(celebrate){if(key==='escape')celebrate=0;return}
    if(shot)return
    if(game.film){
      const film=game.film
      if(key==='escape'){leaveCinema();return}
      if(key===' ')film.paused=!film.paused
      if(key==='arrowleft'||key==='arrowright')film.move(key==='arrowleft'?-1:1)
      if(key==='p')view.postcard('之江一日-'+film.cut.title,'walk')
      updateCinema(film)
      return
    }
    if(game.lens&&key!=='t'){
      if(key==='escape'){leaveFinder();ui.album()}
      if(['e','p',' '].includes(key)){
        const s=game.lens
        if(!collect(journal.photos,game,s)){notify('圆环变金色时，再按一次快门');return}
        const print=view.capture(s.title,'walk')
        save();leaveFinder();ui.review(s,print)
      }
      return
    }
    switch(key){
      case 'm':ui.locationMenu();break
      case 'n':ui.journal();break
      case 'h':ui.guide();break
      case 'escape':
        if(hideHud){hideHud=false;break}
        input.reset();simulation.reset()
        stats?.update(performance.now(),false)
        paused.open()
        break
      case 'c':world('character');break
      case 'garage':case 'travel':case 'settings':world(key);break
      case 'hide':hideHud=!hideHud;break
      case 'full':get('fullscreen').click();break
      case 'v':case '1':case '2':case '3':
        if(!game.room){
          game.view=key==='v'?game.view===1?2:game.view===2?3:1:key==='1'?1:key==='2'?2:3
          day.stage()
          profile.update({camera:game.view-1})
          notify(['跟随视角','第一人称','俯瞰视角'][game.view-1])
        }
        break
      case 'k':
        if(!game.mark()){notify('请先在室外步行时存点');break}
        save()
        notify(slot.status()==='ok'?'已保存当前位置和视角 · R 返回':'已在本次游玩中临时存点')
        break
      case 'r':
        if(game.checkpoint>=0){notify('请先结束骑行计时');break}
        notify(game.recall()?'已返回个人存点':'还没有可用的存点 · 步行时按 '+keyLabel('pin')+' 保存')
        break
      case ' ':if(game.tour)game.tour.pause();else game.jump();break
      case 'p':
        view.postcard(game.interior??game.near?.name??view.nearest(),'walk')
        notify('已拍摄 · 之江校区');break
      case 'l':
        if(game.changeFloor()){
          input.reset();get('toast').hidden=true
          updateHud()
        }
        break
      case 'g':
        if(game.approach()){input.reset();get('toast').hidden=true}
        break
      case 't':{
        const status=day.cycle()
        save()
        if(status!=='ok')showStatus(status)
        break
      }
      case 'b':
        if(!game.enter())ui.locationMenu(undefined,true)
        else{get('toast').hidden=true;applyCamera()}
        break
      case 'f':{
        const change=game.ride()
        if(!change)notify(game.onBike?'请移到开阔处再下车':'按 M 打开地图，选择「找车」')
        else if(change==='aborted')reportRaceExit()
        else if(change==='bike')profile.ride('bike')
        break
      }
      case 'e':
        if(game.inVehicle)act('f')
        else if(game.atCounter)ui.interact()
        else if(game.room)act('b')
        else if(game.atStation)ui.clock()
        else if(game.nearDoor)act('b')
        else if(game.nearBasket)ui.basketball()
        else if(game.nearBike>=0)act('f')
        else if(atHouse(game))ui.drawHouse()
        else if(game.near)notify(game.near.note)
        else notify('靠近门口、单车或金色路标后互动')
        break
    }
  }
  const cameras=Array.from(get('viewBar').querySelectorAll('button'))
  const periodSwitch=document.querySelector<HTMLElement>('[data-key="t"]')!
  const taskText=get('quest').querySelector('span')!
  function write(el:HTMLElement,s:string){
    if(el.textContent!==s)el.textContent=s
  }
  function updateHud(){
    const {near,station,target,inVehicle,checkpoint,room,tour}=game
    const doorway=room?undefined:game.nearDoor
    write(get('location'),room?game.interior+(game.lower?' · 负一层':' · 一层'):
      doorway?doorway.name+'入口':near?.name??nearestName())
    get('speed').textContent=inVehicle?Math.round(Math.abs(game.speed)*3.6)+' km/h':''
    get('rideInfo').hidden=!tour
    if(tour)get('rideInfo').textContent=tour.caption
    const counter=game.counter
    get('indoor').hidden=!counter
    if(counter){
      const button=get('toDesk')
      button.hidden=!!game.atCounter
      button.textContent=(display.mobile?'':'G　')+'到'+counter.event.fixture
      if(!game.floors&&game.atCounter)get('indoor').hidden=true
      button.nextElementSibling!.toggleAttribute('hidden',!game.floors)
    }
    get('jump').hidden=!!room||inVehicle&&(!tour?.automatic||tour.arrived)
    get('jump').textContent=tour?tour.stopped?'继续':'停车':'跳'
    get('dash').textContent=inVehicle?'加速':'跑'
    get('keys').textContent=room?'WASD 移动　拖动转向　'+(game.floors?'L 换层　':'') +keyLabel('buildings')+' 出楼':tour?tour.automatic?'空格 停车 / 继续　Shift 加速　WASD 接管驾驶　2 车内视角':
      'W / S 前进倒车　A / D 转向　E 下车　2 车内视角':game.onBike?
      'W / S 前进倒车　A / D 转向　Shift 加速　'+keyLabel('mount')+' 下车':
      'WASD 移动　Shift 加速　拖动转向　空格 跳跃　'+keyLabel('perspective')+' 视角　Y 旅行'
    get('fp').hidden=!!room
    get('viewBar').hidden=!!room
    if(get('hud').dataset.view!==String(game.view)){
      get('hud').dataset.view=String(game.view)
      cameras.forEach((button,index)=>button.setAttribute('aria-pressed',String(index===game.view-1)))
    }
    get('dash').hidden=!!room
    const label=actionLabel()
    get('action').textContent=(display.mobile?'':keyLabel(game.inVehicle||label==='骑上单车'?'mount':'interact')+'　')+label
    get('action').hidden=!label
    map.update()
    const dest=target??station
    const turn=map.guide.turn(game,game.yaw)
    const name=dest?.name??'单车'
    const quest=checkpoint>=0?'骑上月轮山　'+checkpoint+' / '+(race.length-1)+'　'+game.elapsed.toFixed(1)+' 秒':
      tour?(tour.automatic?tour.arrived?'到达桥头 · 点击下车':tour.stopped?'已停车 · 点击继续':'自动游览 · 点击停车':'自由驾驶 · 点击下车'):
      game.floors?(game.lower?'↑ 一楼 · '+game.floors[0]:'↓ 负一楼 · '+game.floors[1]):room?'离开 · '+room.name:
      dest?(dest===station?'校时 · ':'前往 ')+name+'　'+Math.round(map.guide.metres||dist(game,dest))+' 米':
      '之江手记　'+journal.visited.length+' / '+places.length+'　›'
    const badge=get('quest')
    write(taskText,quest)
    badge.classList.toggle('guiding',turn!==undefined)
    if(turn!==undefined)badge.style.setProperty('--turn',turn+'rad')
    badge.onclick=()=>act(tour?tour.automatic&&!tour.arrived?' ':'e':game.floors?'l':room?'b':game.goal?'m':'n')
    write(periodSwitch.querySelector('span')!,times[journal.time])
    const labelTime=times[journal.time]+' · 点击切换时段，T 打开设置'
    if(periodSwitch.title!==labelTime){
      periodSwitch.title=labelTime
      periodSwitch.setAttribute('aria-label',labelTime)
      periodSwitch.querySelector('path')!.setAttribute('d',[
        'M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Z M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
        'M1 17h22M4 21h16M6 17a6 6 0 0 1 12 0M12 3v4M4 7l2 2M18 9l2-2',
        'M21 14A9.5 9.5 0 1 1 10 3A8.5 8.5 0 0 0 21 14Z M17 3v5m-2.5-2.5h5'
      ][journal.time])
    }
  }
  function nearestName(){
    let closest=places[0]
    for(const p of places)if(dist(p,game)<dist(closest,game))closest=p
    return closest.name+'附近'
  }
  get('begin').onclick=()=>begin(true)
  get('leaveLens').onclick=()=>act('escape')
  get('centerLens').onclick=()=>{centering=true}
  get('shutter').onclick=()=>act('p')
  get('changeLight').onclick=()=>act('t')
  get('portrait').onclick=()=>begin(false)
  get('help').onclick=ui.guide
  get('fullscreen').hidden=!document.fullscreenEnabled
  get('fullscreen').onclick=()=>void display.toggleFullscreen().catch(()=>notify('浏览器暂不支持全屏'))
  get('minimap').onclick=()=>act('m')
  get('action').onclick=()=>act('e')
  get('jump').onclick=()=>act(' ')
  get('fp').onclick=()=>act('v')
  for(const b of document.querySelectorAll<HTMLButtonElement>('[data-key]'))b.onclick=()=>act(b.dataset.key!)
  window.addEventListener('resize',resize)
  window.addEventListener('storage',()=>showStatus(slot.status()))
  window.addEventListener('pageshow',event=>{
    if(event.persisted){
      paused.close();profile.refresh();menu.restore();applyProfile()
      input.reset();simulation.reset()
    }
    showStatus(slot.status())
  })
  window.addEventListener('pagehide',suspend)
  canvas.addEventListener('webglcontextlost',()=>{
    window.dispatchEvent(new CustomEvent('campus-load-error',{detail:'图形设备已断开，请重新载入校园。'}))
  })
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){suspend();stats?.update(performance.now(),false)}
  })
  titlePage()
  applyProfile()
  const arrival=arrivalPoint()
  const resume=consumeResume('zhijiang')
  if(arrival||resume)begin(true,arrival??undefined)
  let last=0,update=0
  function render(now:number){
    if(document.documentElement.classList.contains('failed'))return
    requestAnimationFrame(render)
    if(document.hidden)return
    view.sample(now,(now-last)/1000,!title&&!ui.open&&!menu.active&&!paused.active&&!celebrate&&!game.lens&&!game.film)
    if(now-last<(title?42:low?32:0))return
    const dt=Math.min(.1,Math.max(.0001,(now-last)/1000))
    last=now
    if(now>toastUntil)get('toast').hidden=true
    if(!title)stats?.update(now,!ui.open&&!menu.active&&!paused.active&&!game.film?.paused)
    if(menu.active||paused.active)return
    if(ui.open){ui.update(dt);return}
    if(game.film){
      const movie=game.film
      movie.step(dt)
      if(movie.finished){leaveCinema();notify('放映结束 · 在放映机前可以重看')}
      else updateCinema(movie)
      view.draw(movie.paused?0:dt,now/1000,'walk')
      return
    }
    if(!title){
      if(game.lens){
        input.sample(dt)
        updateFinder(dt)
      }else if(celebrate){
        celebrate=Math.max(0,celebrate-dt)
        if(!celebrate)ui.journal()
      }else if(shot){
        shot.age+=dt
        if(shot.age>1.72){
          if(shot.success){journal.baskets++;save()}
          notify(shot.success?'空心入网！累计命中 '+journal.baskets+' 球':'擦筐而过，再来一次')
          shot=undefined;game.pitch=previousPitch;game.view=previousView
        }
      }else{
        simulation.advance(dt,step=>{
          day.tick(step)
          const result=game.step(step,input.sample(step))
          if(result==='win'){
            stats?.job('ascent','win')
            if(game.station)stats?.job('chime','start')
            notify('抵达图书馆！用时 '+game.elapsed.toFixed(2)+' 秒')
            save()
            return false
          }
          if(result){stats?.place(places.indexOf(result));save()}
          return true
        })
      }
      if(!game.lens&&now-update>=70){updateHud();update=now}
      get('hud').hidden=hideHud||!!celebrate||!!game.lens
    }
    view.draw(dt,now/1000,title?'title':celebrate?'postcard':'walk',shot)
  }
  render(performance.now())
  const boot=document.querySelector<HTMLElement>('[data-boot]')!
  boot.classList.add('done')
  boot.hidden=true
  window.dispatchEvent(new Event('campus-ready'))
}
launch().catch(error=>{
  console.error(error)
  window.dispatchEvent(new CustomEvent('campus-load-error',{detail:'未能加载之江校区。请检查网络和浏览器 WebGL 2 支持后重试。'}))
})
