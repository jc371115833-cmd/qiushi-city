import {focusGame} from '../../../platform/gameKeys'
import {consumeResume,rememberArea} from '../../../ui/menu/home'
import {createPauseDialog} from '../../../ui/pause'
import {GameDisplay,viewport} from '../../../platform/viewport'
import {openSlot,type SaveStatus} from '../../../platform/storage'
import {createWorldMenu,type WorldTab} from '../../../ui/world'
import {keyLabel,setControlScheme} from '../../../engine/controls'
import {FixedClock} from '../../../engine/timing'
import {openProfile} from '../../../gameplay/profile'
import {byId,dist,nearConsole,places,race,type Place} from './campus'
import {arrivalPoint,mountainTime} from './session'
import {finish,restore,saveKey} from './journal'
import {Game} from './game'
import {atHouse} from './sketches'
import {nearbyTree} from './grove'
import {aim,collect,subjects} from './photography'
import {createView,type Shot} from './view'
import {panels} from './panels'
import {hillsideHome} from './home'
import {get,makeHud} from './hud'
import {campusMap} from './map'
import {bindInput} from './input'
import {Cinema,cuts} from './cinema'
import {helmPanel} from './helm'
import {recordVoyage} from './voyage'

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
  const readout=makeHud(game,display.mobile)
  const canvas=get<HTMLCanvasElement>('world')
  const map=campusMap(game,get('mini'))
  const view=await createView(canvas,game,display.mobile,map.guide,profile,day)
  if(document.documentElement.classList.contains('failed'))return
  const home=hillsideHome(game,profile,{
    portrait:()=>display.portraitMenu,open:world,full:()=>get('fullscreen').click(),
    start:(wide,point)=>begin(wide,undefined,point),resume:point=>begin(true,point),
    preview:map.preview,apply:applyProfile,
  })
  const stats=home.stats
  const strike=bell(),chime=()=>strike(profile.state.volume)
  let title=true,low=false,muted=false,toastUntil=0,celebrate=0
  let shot:Shot|undefined
  let previousView=game.view,previousPitch=0
  let centering=false,hideHud=false
  const input=bindInput(game,()=>!title&&!ui.open&&!menu.active&&!pause.active&&!shot&&!celebrate,act,()=>profile.state.sensitivity,notify)
  function resize(){
    display.resize();helm.reset()
    view.resize(viewport.width,viewport.height)
    if(!get('shade').hidden&&get('panel').classList.contains('drawing'))observe()
    if(title)home.refresh()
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
    get('toast').textContent=text;get('toast').hidden=hideHud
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
  const helm=helmPanel(game,{
    reset:input.reset,read:input.helm,photo:()=>view.postcard('钱塘巡桥','walk'),
    leave(log){
      simulation.reset()
      get('hud').hidden=hideHud
      if(!log)return
      const record=recordVoyage(journal.voyage,log)
      if(journal.voyage!==record){journal.voyage=record;save()}
      view.draw(0,performance.now()/1000,'walk')
      ui.voyage(log)
    }
  })
  const ui=panels(game,map,{
    speak:view.speak,expose:view.expose,
    sail(span){
      game.resetMotion();simulation.reset()
      get('hud').hidden=get('toast').hidden=true
      helm.start(span)
    },
    pause(){input.reset();game.resetMotion();get('toast').hidden=true},
    notify,save,travel,observe,openTravel:()=>world('travel'),openJournal:()=>world('journal'),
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
    ride(index){
      if(game.riding===index){notify('你已在这辆单车上');return}
      stopRace()
      if(game.borrow(index)){
        applyCamera();profile.ride('bike')
        notify('已骑上单车 · 留意台阶和狭窄山路')
      }else notify('此处无法骑行，请选择另一辆单车')
    },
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
    document.documentElement.dataset.sky=profile.state.weather
    setControlScheme(profile.state.keys)
    if(title)home.refresh()
    for(const [id,command,label] of [['n','missions','手记'],['h','how','帮助'],['c','character','角色']] as const){
      const button=document.querySelector<HTMLButtonElement>('[data-key="'+id+'"]')!
      button.title=label+' ('+keyLabel(command)+')'
    }
  }
  const menu=createWorldMenu({
    area:'zhijiang',profile,apply:applyProfile,applyPortrait:view.applyPortrait,playing:()=>!title,
    recallKey:scheme=>keyLabel('reset',scheme),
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
    map:()=>ui.locationMenu(),garage:ui.fleet,help:ui.guide,
    explore:id=>ui.locationMenu(byId(id),false,'古树寻访'),
    tasks:ui.journal,anchor:()=>titlePage(true),
  })
  function world(tab:WorldTab){
    day.stage()
    menu.open(tab)
  }
  function suspend(){
    helm.pause();input.reset();simulation.reset()
    if(title||menu.active)return
    day.stage()
    profile.save()
  }
  function titlePage(setup=false){
    if(!title)suspend()
    hideHud=false
    stats?.update(performance.now(),false)
    title=true;ui.close();input.reset();game.resetMotion()
    get('hud').hidden=true;get('toast').hidden=true
    display.leave();home.show(setup);resize()
    showStatus(slot.status())
  }
  const pause=createPauseDialog(get('stage'),()=>({
    place:'之江 · '+get('location').textContent,
    task:{name:get('quest').querySelector('strong')!.textContent!,detail:game.tour?.caption??game.near?.note},
    activity:game.checkpoint>=0?[['stop','结束骑行计时','flag']]:
      game.tour?[['dismount','离开观光车','door']]:[['river','钱塘巡桥','route'],['album','古建复拍','camera']],
    extras:[['full','全屏','full']],
  }),id=>{
    switch(id){
      case 'map':ui.locationMenu();break
      case 'garage':ui.fleet();break
      case 'missions':ui.journal();break
      case 'how':ui.guide();break
      case 'exit':titlePage();break
      case 'stop':stopRace();break
      case 'dismount':act('f');break
      case 'river':ui.voyage();break
      case 'album':ui.album();break
      case 'full':act('full');break
      default:if(id.startsWith('world.'))world(id.slice(6) as WorldTab)
    }
  },()=>{
    day.stage()
    const local=checkpoint(),shared=profile.save()
    if(local==='changed'||shared==='changed')return '另一页已更新，请刷新后再试。'
    stopRace();game.travel(journal.anchor)
    stats?.exit(performance.now())
    return undefined
  })
  function begin(wide:boolean,arrival?:Place,point=byId(journal.anchor)){
    if(!title||ui.open||menu.active)return
    get('home').hidden=true;get('hud').hidden=false
    focusGame(canvas)
    stopRace()
    title=false;display.enter(wide);resize()
    if(!arrival)journal.anchor=point.id
    game.travel(arrival?.id??point.id)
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
    const desk=game.pressDesk
    if(desk)return '校刊 · 找'+desk.person
    if(game.nearBasket)return '定点投篮'
    if(nearConsole(game))return '钱塘巡桥 · 驾驶模型艇'
    if(game.near?.id==='gallery')return '月轮桥廊 · 查看航线'
    const tree=nearbyTree(game)
    if(tree)return '叶拓 · '+tree.species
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
    if(menu.active||pause.active)return
    if(ui.open){if(key==='escape')ui.close();return}
    if(title){
      if(key==='enter'&&!document.querySelector('button:focus'))home.play.click()
      return
    }
    if(celebrate){if(key==='escape')celebrate=0;return}
    if(shot)return
    if(game.voyage){helm.act(key);return}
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
        input.reset();simulation.reset();get('toast').hidden=true
        stats?.update(performance.now(),false);pause.open();break
      case 'c':world('character');break
      case 'garage':ui.fleet();break
      case 'travel':case 'settings':world(key);break
      case 'hide':
        hideHud=!hideHud
        if(hideHud)get('toast').hidden=true
        break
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
        if(!change)notify(game.onBike?'请移到开阔处再下车':'按 '+keyLabel('garage')+' 打开地图找车')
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
        else if(game.pressDesk)ui.paper()
        else if(game.nearBasket)ui.basketball()
        else if(nearConsole(game)||game.near?.id==='gallery')ui.voyage()
        else if(nearbyTree(game))ui.rubLeaf()
        else if(game.nearBike>=0)act('f')
        else if(atHouse(game))ui.drawHouse()
        else if(game.near)notify(game.near.note)
        else notify('靠近门口、单车或金色路标后互动')
        break
    }
  }
  const cameras=Array.from(get('viewBar').querySelectorAll('button'))
  const taskText=get('quest').querySelector('strong')!
  function write(el:HTMLElement,s:string){
    if(el.textContent!==s)el.textContent=s
  }
  function updateHud(){
    const {near,station,target,inVehicle,checkpoint,room,tour}=game
    const doorway=room?undefined:game.nearDoor
    write(get('location'),room?game.interior+(game.lower?' · 负一层':' · 一层'):
      doorway?doorway.name+'入口':near?.name??nearestName())
    readout(day.hour)
    get('drive').hidden=!inVehicle
    get('hud').classList.toggle('driving',inVehicle)
    if(inVehicle){
      write(get('speed'),String(Math.round(Math.abs(game.speed)*3.6)))
      write(get('drive').querySelector<HTMLElement>('.vehicle-name')!,tour?'山路观光车':'单车')
    }
    get('rideInfo').hidden=!tour
    if(tour)write(get('rideInfo'),tour.caption)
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
    write(get('jump').querySelector('span')!,tour?tour.stopped?'继续':'停车':'跳')
    write(get('dash').querySelector('span')!,inVehicle?'加速':'跑')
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
    write(get('action').querySelector('kbd')!,keyLabel(game.inVehicle||label==='骑上单车'?'mount':'interact'))
    write(get('action').querySelector('span')!,label)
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
  }
  function nearestName(){
    let closest=places[0]
    for(const p of places)if(dist(p,game)<dist(closest,game))closest=p
    return closest.name+'附近'
  }
  get('clock').onclick=()=>act('settings')
  get('leaveLens').onclick=()=>act('escape')
  get('centerLens').onclick=()=>{centering=true}
  get('shutter').onclick=()=>act('p')
  get('changeLight').onclick=()=>act('t')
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
      pause.close();profile.refresh();menu.restore();applyProfile()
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
    view.sample(now,(now-last)/1000,!title&&!ui.open&&!menu.active&&!pause.active&&!celebrate&&!game.lens&&!game.film&&!game.voyage?.paused)
    if(now-last<(title?42:low?32:0))return
    const dt=Math.min(.1,Math.max(.0001,(now-last)/1000))
    last=now
    if(now>toastUntil)get('toast').hidden=true
    const blocked=menu.active||pause.active
    if(!title)stats?.update(now,!ui.open&&!blocked&&!game.film?.paused&&!game.voyage?.paused)
    if(blocked)return
    if(ui.open){ui.update(dt);return}
    if(game.voyage){
      helm.step(dt)
      if(game.voyage)view.draw(game.voyage.paused?0:dt,now/1000,'walk')
      return
    }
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
