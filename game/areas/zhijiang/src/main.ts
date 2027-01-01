import {reportCampusError} from '../../../platform/recovery'
import {paperSignal,vehicleSignal} from '../../../platform/signals'
import {chooseView,preferredView} from '../../../engine/camera/views'
import {focusGame} from '../../../platform/gameKeys'
import {consumeResume} from '../../../ui/menu/home'
import {striking} from '../../../gameplay/interaction'
import {createFootKit} from '../../../ui/roaming/footKit.js'
import {bindRoamingFlight} from '../../../ui/workshop/flight'
import {mountainAirspace} from './flight'
import {createRoamingPhoto} from '../../../ui/photo/roaming'
import {createPauseDialog} from '../../../ui/pause'
import {GameDisplay,viewport} from '../../../platform/viewport'
import {openSlot,readLocal,writeLocal,type SaveStatus} from '../../../platform/storage'
import {graphics,setGraphics} from '../../../platform/graphics'
import {createSession} from '../../../ui/session/index'
import {createPursuitDisplay} from '../../../ui/hud/pursuit'
import {keyLabel} from '../../../engine/controls'
import {personalName,type PersonalKind} from '../../../engine/physics/wheels'
import {GameLoop} from '../../../engine/timing'
import {openProfile} from '../../../gameplay/profile'
import {byId,dist,ground,nearConsole,passable,places,type Place} from './campus'
import {mountainTime} from './session'
import {finish,restore,saveKey} from './journal'
import {Game} from './game'
import {mountainPatrol} from './patrol'
import {atHouse} from './sketches'
import {nearbyTree} from './grove'
import {aim,collect,subjects} from './photography'
import {createView,type Shot} from './view'
import {panels} from './panels'
import {hillsideHome} from './home'
import {get,mountainHud} from './hud'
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
  const journal=restore(slot.initial),game=new Game(journal,notify)
  const profile=openProfile('zhijiang')
  const day=mountainTime(game,profile,new URLSearchParams(location.search).get('time'))
  const display=new GameDisplay(get('stage'))
  const canvas=get<HTMLCanvasElement>('world')
  const loop=new GameLoop(canvas,reportCampusError)
  const hud=mountainHud(game,display.mobile,act)
  const map=campusMap(game,get('locator'))
  // Light is local to the mountain renderer. Preserve the two shared
  // graphics levels when the player chooses a lighter walk on this map.
  const lightKey='qiushi.zhijiang.light.1'
  let low=readLocal(lightKey)==='on'
  const view=await createView(canvas,game,display.mobile,map.guide,profile,day,low)
  if(loop.stopped||document.documentElement.classList.contains('failed'))return
  const home=hillsideHome(game,profile,{
    portrait:()=>display.portraitMenu,full:fullscreen,
    open:tab=>tab==='help'?ui.guide():world(tab),cancel:cancelOrigin,
    start:(wide,point)=>begin(wide,undefined,point),resume:point=>begin(true,point),
    preview:map.preview,apply:applyProfile,
  })
  const stats=home.stats
  const bellKey='qiushi.zhijiang.bell.1'
  let bellEnabled=readLocal(bellKey)!=='off'
  const strike=bell(),chime=()=>{if(bellEnabled)strike(profile.state.volume)}
  let landscape=true,toastUntil=0,celebrate=0,redraw=false
  function refresh(){
    if(!get('home').hidden)home.refresh()
  }
  let sceneTime=0
  let shot:Shot|undefined
  let previousView=game.view,previousPitch=0
  let centering=false,hideHud=false
  const input=bindInput(game,()=>exploring()&&!shot&&!celebrate,act,
    ()=>profile.state.sensitivity,view,notify)
  const report=createPursuitDisplay(get<HTMLButtonElement>('heat'),get('approach'),notify)
  const patrol=game.patrol=await mountainPatrol(game,view.actor.parent!,notify,input.reset,reading=>{
    get('hud').classList.toggle('chasing',!!reading)
    if(reading?.bearing!==undefined)reading.bearing-=game.flight?.yaw??game.yaw
    report(reading)
  })
  const photo=createRoamingPhoto({
    area:'zhijiang',canvas,camera:view.camera,hud:get('hud'),actor:view.actor,
    mode:()=>game.view-1,portrait:()=>view.portrait,stops:places.map(p=>[p.name,p.x,p.z,p.view]),
    profile,clear(){input.reset();loop.reset()},notify,
  })
  const suit=bindRoamingFlight({
    landed(p:{x:number,z:number,yaw:number}){
      view.pilot.active=false
      game.x=p.x;game.z=p.z;game.facing=p.yaw
      input.reset()
      game.resetMotion()
      game.pitch=game.view===2?0:.096
    },
    terrain:mountainAirspace,scene:view.scene,canvas,camera:view.camera,walker:view.pilot,mobile:display.mobile,notify,profile,
    active:()=>exploring()&&!game.voyage&&!game.film&&!game.lens&&!shot&&!celebrate,
    available:()=>!game.inVehicle&&!game.room&&!game.flight&&!game.leap.airborne&&!patrol.active&&!patrol.stopped&&!striking(game.interaction.action)&&
      !view.portrait&&game.checkpoint<0&&!game.station&&!game.voyage&&!game.film&&!game.lens&&!shot&&!celebrate,
    prepare(){
      input.reset()
      game.resetMotion()
      game.pitch=.015
      view.actor.position.set(game.x,game.height+.02,game.z)
      return game.yaw
    },
  })
  function disarm(){
    suit.reset()
    view.pilot.active=false
  }
  function resize(){
    if(display.resize()){helm.reset();loop.reset()}
    redraw=true
    view.resize(viewport.width,viewport.height)
    if(!get('shade').hidden&&get('panel').classList.contains('drawing'))observe()
    refresh()
  }
  function observe(){
    if(game.near)view.draw(0,sceneTime,'walk',undefined,true,game.near)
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
  function save(){if(session.playing())checkpoint()}
  function notify(text:string){
    toastUntil=performance.now()+2550
    get('toast').textContent=text;get('toast').hidden=hideHud
  }
  function stopRace(){
    if(game.checkpoint<0)return
    game.checkpoint=-1;game.resetMotion()
    reportRaceExit()
  }
  function recordRide(){
    const kind=game.rideKind
    profile.ride(kind)
    notify(kind==='board'?'已上长板 · 空格起跳，遇台阶请下板':'已骑上'+personalName(kind)+' · 留意台阶和狭窄山路')
  }
  function reportRaceExit(){
    stats?.job('ascent','abort')
    notify('已结束骑行计时')
    if(game.station)stats?.job('chime','start')
  }
  function travel(p:Place,toDoor=false){
    if(patrol.restrict())return
    stopRace()
    disarm()
    view.pose(false)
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
    chime()
    stats?.job('chime','win');save()
    celebrate=3.8;input.reset()
    notify('之江校时完成　·　钟声明信片已收入手记')
  }
  const helm=helmPanel(game,{
    reset:input.reset,read:input.helm,photo:()=>view.postcard('钱塘巡桥','walk'),
    leave(log){
      loop.reset()
      get('hud').hidden=hideHud
      if(!log)return
      const record=recordVoyage(journal.voyage,log)
      if(journal.voyage!==record){journal.voyage=record;save()}
      view.draw(0,sceneTime,'walk')
      ui.voyage(log)
    }
  })
  const ui=panels(game,map,{
    speak:view.speak,expose:view.expose,armored:()=>suit.active,
    sail(span){
      game.resetMotion();loop.reset()
      get('hud').hidden=get('toast').hidden=true
      helm.start(span)
    },
    pause(){session.pause();get('toast').hidden=true},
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
      if(game.riding===index){notify('正在使用这件载具');return}
      stopRace()
      if(game.borrow(index)){
        disarm();applyCamera();recordRide()
      }else notify('此处无法骑行，请选择其他载具')
    },
    tour(){
      stopRace()
      disarm()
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
    settings:()=>world('settings'),
  })
  function applyCamera(){
    if(game.room||game.film||game.lens||game.voyage||shot||suit.active)return
    game.view=preferredView(profile.state.camera)===1?2:1
  }
  function applyProfile(){
    view.applyPortrait()
    day.apply();applyCamera()
    document.documentElement.dataset.sky=profile.state.weather
    refresh()
    hud.refreshKeys()
  }
  const session=createSession({
    area:'zhijiang',profile,loop,display,stats,resize,checkpoint,stage:day.stage,
    clear(){input.reset();suit.clear();hud.close();get('toast').hidden=true},
    report:showStatus,apply:applyProfile,
    release(){
      photo.close()
      disarm()
      patrol.reset()
      game.travel(journal.anchor)
      titlePage()
    },
    world:{
      applyPortrait:view.applyPortrait,
      settings:()=>({
        graphics:{
          current:low?'light':graphics(),
          choices:{light:'流畅',standard:'标准',high:'精细'},
          change(value){
            low=value==='light'
            const next=value==='high'?'high':'standard'
            const saved=low?writeLocal(lightKey,'on'):setGraphics(next)&&writeLocal(lightKey,'off')
            document.documentElement.dataset.graphics=low?'standard':graphics()
            view.setLight(low)
            return saved?'ok':'blocked'
          },
        },
        switches:[{
          id:'bell',label:'之江钟声',group:'display',on:bellEnabled,
          change(on){
            bellEnabled=on
            if(on)chime()
            return writeLocal(bellKey,on?'on':'off')?'ok':'blocked'
          },
        }],
      }),
      blocked:patrol.blocked,
      explore:id=>ui.locationMenu(byId(id),false,'古树寻访'),
      abandon:()=>game.checkpoint>=0?'出发会中止本次骑行计时，原有最佳成绩仍会保留。':undefined,
      spot:id=>act(id==='pin'?'k':id),
      recallKey:scheme=>scheme==='legacy'?'R':'Shift+R',
      map:()=>ui.locationMenu(),garage:ui.garage,borrow:kind=>act('f',kind),help:ui.guide,tasks:ui.journal,anchor:chooseOrigin,
    },
  })
  const {menu,open:world}=session
  const paused=createPauseDialog(get('stage'),()=>({
    place:'之江 · '+get('place').textContent+' · '+get('clock').textContent,
    task:{name:get('missionHub').querySelector('b')?.textContent??'之江手记',detail:game.tour?.caption??game.near?.note},
    activity:game.checkpoint>=0?[['stop','结束骑行计时','flag']]:
      game.tour?[['dismount','离开观光车','door']]:[['river','钱塘巡桥','route'],['album','古建复拍','camera']],
    extras:[['anchor','本校起点','pin'],['full','全屏','full']],
  }),world,id=>{
    switch(id){
      case 'map':ui.locationMenu();break
      case 'missions':ui.journal();break
      case 'how':ui.guide();break
      case 'anchor':chooseOrigin();break
      case 'stop':stopRace();break
      case 'dismount':act('f');break
      case 'river':ui.voyage();break
      case 'album':ui.album();break
      case 'full':act('full');break
    }
  },session.confirmExit)
  function chooseOrigin(){
    if(patrol.restrict())return
    const playing=session.playing()
    if(playing){
      day.stage()
      session.pause()
      get('hud').hidden=true
    }
    home.show(true,playing,landscape)
  }
  function cancelOrigin(){
    home.hide()
    get('hud').hidden=hideHud
    session.pause(false)
    focusGame(canvas)
  }
  function titlePage(){
    hideHud=false;view.pose(false)
    ui.close()
    get('hud').hidden=get('toast').hidden=true
    home.show();resize()
    showStatus(slot.status())
  }
  function begin(wide:boolean,arrival?:Place,point=byId(journal.anchor)){
    if(ui.open||menu.active)return
    if(session.playing())stopRace()
    disarm()
    home.hide();get('hud').hidden=false
    focusGame(canvas)
    hideHud=false;view.pose(false);landscape=wide
    if(!arrival)journal.anchor=point.id
    game.travel(arrival?.id??point.id)
    const fresh=session.enter(wide)
    save()
    if(fresh&&game.station)stats?.job('chime','start')
    updateHud()
    if(arrival)notify('抵达之江校区　·　'+arrival.name)
    if(!display.mobile)input.enter(fresh)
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
    applyCamera()
    input.reset()
  }
  const footKit=createFootKit({
    scene:view.scene,floor:ground,spots:places.slice(1).map(p=>[p.x,p.z]),
    invite:()=>game.interaction.action?.invite,
    signal:cue=>paperSignal(cue,profile.state.volume),
    free:()=>!patrol.active,
    passable:(p:{x:number,z:number})=>passable(p.x,p.z,.06),
    allowed:()=>!suit.active&&!game.inVehicle&&!game.flight&&!game.room&&!game.lens&&!game.film&&!game.voyage&&
      !view.portrait&&!patrol.stopped&&!striking(game.interaction.action)&&!game.leap.airborne&&game.checkpoint<0&&!game.station&&!shot&&!celebrate,
  })
  function act(key:string,kind?:PersonalKind){
    if(menu.active||paused.active||photo.active||home.active)return
    if(ui.open){if(key==='escape')ui.close();return}
    if(key==='anchor'){chooseOrigin();return}
    if(!session.playing()){
      if((key==='enter'||key===' ')&&!document.querySelector('button:focus'))home.play.click()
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
    if(suit.active){
      if(['e','f',' ','punch','g','l','3','6','life','b','r','recall','k'].includes(key))return
    }
    if(key==='boost'){footKit.activate();return}
    if(key==='item'){footKit.launch();return}
    if(game.flight&&(key==='e'||key==='f'||key===' ')){
      notify('航拍中 · 切换到跟随或第一人称后再互动')
      return
    }
    if(patrol.stopped&&key!=='escape'&&key!=='full'&&key!=='hide')return
    if(patrol.active){
      if(key==='k'||key==='recall'||key==='r'||key==='b'){patrol.restrict();return}
      if(key==='e'){
        if(profile.state.keys==='legacy'&&(game.inVehicle||game.nearBike>=0))act('f')
        else patrol.restrict()
        return
      }
    }
    if(!game.room&&(key==='g'||key==='l'||key==='punch')){
      if(key==='g'&&view.portrait)return game.interaction.portraitWave(game.facing,()=>view.portrait)
      if(game.perform(key==='g'?'wave':key==='l'?'kick':'punch'))view.pose(false)
      return
    }
    switch(key){
      case 'm':ui.locationMenu();break
      case 'life':world('journal');break
      case 'n':ui.journal();break
      case 'h':ui.guide();break
      case 'escape':
        if(hideHud){hideHud=false;break}
        session.pause()
        paused.open()
        break
      case 'c':world('character');break
      case 'garage':world('garage');break
      case 'travel':world('travel');break
      case 'settings':world('weather');break
      case 'hide':
        hideHud=!hideHud
        if(hideHud)get('toast').hidden=true
        break
      case 'full':fullscreen();break
      case '6':
        if(game.inVehicle||game.room)break
        if(game.view!==1)act('1')
        view.pose(!view.portrait)
        updateHud()
        break
      case 'v':case '1':case '2':case '3':
        if(!game.room){
          if(game.flight||key==='3')input.reset()
          view.pose(false)
          const action=({v:'perspective',1:'view0',2:'view1',3:'view2'} as const)[key]
          const mode=chooseView(game.view-1,profile.state.camera,action)
          game.view=([1,2,3] as const)[mode]
          day.stage()
          if(mode!==2)profile.update({camera:mode})
          notify(['跟随视角','第一人称','航拍 · 移动镜头，再按 3 返回'][mode])
          updateHud()
        }else notify('进楼后使用第一人称，出楼后可切换镜头')
        break
      case 'k':
        if(!game.mark()){notify('请先在室外步行时存点');break}
        save()
        notify(slot.status()==='ok'?'已保存当前位置和视角 · '+(profile.state.keys==='legacy'?'R':'Shift+R')+' 返回':'已在本次游玩中临时存点')
        break
      case 'r':
        input.reset();loop.reset();view.pose(false);game.recover()
        notify('已就近复位');updateHud()
        break
      case 'recall':
        if(game.checkpoint>=0){notify('请先结束骑行计时');break}
        if(game.recall()){input.reset();loop.reset();view.pose(false);notify('已返回个人存点');updateHud()}
        else notify('还没有可用的存点 · 步行时按 '+keyLabel('pin')+' 保存')
        break
      case ' ':if(game.tour)game.tour.pause();else if(!game.onBike)game.jump();break
      case 'p':
        updateHud();get('toast').hidden=true
        if(!suit.active)view.preparePhoto()
        photo.open();loop.pause()
        break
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
        if(game.flight||!game.enter())ui.locationMenu(undefined,true)
        else{input.reset();get('toast').hidden=true;applyCamera()}
        break
      case 'horn':
        if(game.inVehicle)vehicleSignal(game.rideKind==='bike',profile.state.volume*.61)
        break
      case 'f':{
        const change=game.ride(kind)
        if(change){input.reset();loop.reset();updateHud()}
        if(!change)notify(game.inVehicle?game.lift?'请等长板落地':'请移到开阔处再下车':'请到室外可骑行的开阔处取车，台阶请步行')
        else if(change==='aborted')reportRaceExit()
        else if(change==='bike')recordRide()
        break
      }
      case 'e':
        if(game.inVehicle){if(profile.state.keys==='legacy')act('f')}
        else if(game.atCounter)ui.interact()
        else if(game.room)act('b')
        else if(game.atStation)ui.clock()
        else if(game.nearDoor)act('b')
        else if(game.pressDesk)ui.paper()
        else if(game.nearBasket)ui.basketball()
        else if(nearConsole(game)||game.near?.id==='gallery')ui.voyage()
        else if(nearbyTree(game))ui.rubLeaf()
        else if(profile.state.keys==='legacy'&&game.nearBike>=0)act('f')
        else if(atHouse(game))ui.drawHouse()
        else if(game.near)notify(game.near.note)
        else if(profile.state.keys==='legacy'&&game.canTake)act('f')
        else notify('靠近门口或金色路标后互动')
        break
    }
  }
  function fullscreen(){void display.toggleFullscreen().catch(()=>notify('浏览器暂不支持全屏'))}
  function write(el:HTMLElement,s:string){
    if(el.textContent!==s)el.textContent=s
  }
  function updateHud(){
    map.update()
    hud.update(map.guide,day.hour,view.portrait)
  }
  get('leaveLens').onclick=()=>act('escape')
  get('centerLens').onclick=()=>{centering=true}
  get('shutter').onclick=()=>act('p')
  get('changeLight').onclick=()=>act('t')
  for(const b of cinema.querySelectorAll<HTMLButtonElement>('[data-key]'))b.onclick=()=>act(b.dataset.key!)
  window.addEventListener('resize',resize)
  window.addEventListener('storage',()=>showStatus(slot.status()))
  titlePage()
  applyProfile()
  const arrival=session.arrival()
  const resume=consumeResume('zhijiang')
  if(arrival!==null||resume)begin(true,arrival===null?undefined:places[arrival])
  let ready=false,update=0
  function simulate(step:number){
    // The model boat shares the fixed step, but the campus and clock
    // remain still until the player returns to the terrace.
    if(game.voyage){helm.step(step);return}
    day.tick(step)
    const axes=input.sample(step)
    const armor=suit.current
    view.pilot.active=!!armor?.step(step,sceneTime,true,{x:axes.right,forward:axes.forward},axes.run,
      game.yaw,-game.pitch,game.view-1,view.pilot.distance)
    if(armor&&view.pilot.active){
      game.x=armor.p.x;game.z=armor.p.z;game.facing=armor.p.yaw
      game.classmates.step(step,game)
      return
    }
    const dash=footKit.update(step,{x:game.x,y:game.height,z:game.z},game.yaw,true,Math.hypot(axes.right,axes.forward)>.04)
    const result=game.step(step,{...axes,dash},profile.state.weather==='rain')
    if(result==='win'){
      stats?.job('ascent','win')
      if(game.station)stats?.job('chime','start')
      notify('抵达图书馆！用时 '+game.elapsed.toFixed(2)+' 秒')
      save()
      loop.reset()
    }else if(result){stats?.place(places.indexOf(result));save()}
  }
  function draw(now:number,dt:number){
    if(now>toastUntil)get('toast').hidden=true
    if(menu.active||paused.active||home.active)return
    if(photo.active){photo.frame(view.renderPhoto,redraw,dt);redraw=false;return}
    if(ui.open){ui.update(dt);return}
    if(game.voyage){
      // The pause overlay still accepts orbit controls for a river photo.
      if(game.voyage.paused)helm.step(dt)
      view.draw(game.voyage.paused?0:dt,sceneTime,'walk')
      return
    }
    if(!game.film?.paused)sceneTime+=dt
    if(!session.playing())game.classmates.step(dt,game)
    if(game.film){
      const movie=game.film
      movie.step(dt)
      if(movie.finished){leaveCinema();notify('放映结束 · 在放映机前可以重看')}
      else updateCinema(movie)
      view.draw(movie.paused?0:dt,sceneTime,'walk')
      return
    }
    if(session.playing()){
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
      }
      if(!game.lens&&now-update>=70){updateHud();update=now}
      get('hud').hidden=hideHud||!!celebrate||!!game.lens
    }
    view.draw(dt,sceneTime,!session.playing()?'title':celebrate?'postcard':'walk',shot)
  }
  // A screening, retake or free throw can advance its own controls while
  // the mountain, clock, race and other world state remain frozen.
  function exploring(){return session.playing()&&!home.active&&!ui.open&&!menu.active&&!paused.active&&!photo.active}
  await view.applyPortrait()
  loop.start({
    stats:stats??undefined,
    clear(){input.reset();suit.clear()},
    playing:()=>exploring()&&!game.lens&&!game.film&&!game.voyage?.paused&&!celebrate&&!shot,
    active:()=>exploring()&&!game.film?.paused&&!game.voyage?.paused,
    interval:()=>!session.playing()?42:low?32:0,
    before:({stamp,delta,playing})=>view.sample(stamp,delta,playing),
    update:simulate,
    render({stamp,dt}){
      draw(stamp,dt)
      if(ready)return
      ready=true
      const boot=document.querySelector<HTMLElement>('[data-boot]')!
      boot.classList.add('done')
      boot.hidden=true
      window.dispatchEvent(new Event('campus-ready'))
    },
    suspend(){helm.pause();session.suspend()},
    restore(){
      paused.close();photo.close();session.restore()
      showStatus(slot.status())
    },
    resume:resize,
    failure(){photo.close();session.suspend()},
  })
}
launch().catch(error=>reportCampusError(error,'之江校区未能载入。请检查网络后重试，或切换校区。'))
