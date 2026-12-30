import './ui/styles/style.css'
import './ui/styles/panels.css'
import './ui/styles/guide.css'
import './ui/styles/photo.css'
import './ui/styles/flight.css'
import './ui/styles/mobile.css'
import './ui/styles/lunch.css'
import './ui/styles/eagle.css'
import './ui/styles/print.css'
import './ui/styles/season.css'
import './ui/styles/shop.css'
import './ui/styles/latte.css'
import './ui/styles/street.css'
import './ui/styles/library.css'
import './ui/styles/court.css'
import './ui/styles/swim.css'
import {SwimUI,swimCommand} from './ui/games/swimUI'
import {ConcertStudio} from './ui/media/concertStudio'
import './ui/styles/concert.css'
import './ui/styles/waveStudio.css'
import {WaveStudio} from './ui/media/waveStudio'
import './ui/styles/remote.css'
import {RemoteUI,remoteCommand} from './ui/games/remoteUI'
import {RCStreet} from './art/vehicles/rcStreet'
import {RCMemory} from './ui/media/rcMemory'
import './ui/styles/defense.css'
import {DefenseUI} from './ui/games/defenseUI'
import {saveReport} from './ui/media/defenseCard'
import './ui/styles/downhill.css'
import './ui/styles/fork.css'
import './ui/styles/cycling.css'
import {bindHome,chooseAnchor,consumeResume,refreshHome,rememberArea} from '../../../ui/menu/home'
import {CanvasCapacityError} from '../../../platform/drawing'
import {RenderPace} from '../../../platform/renderPace'
import {graphics,setGraphics,hasGraphics,pixelBudget} from '../../../platform/graphics'
import {pauseAction} from '../../../ui/pause'
import {CargoCard} from './ui/media/cargoCard'
import {SwimCard} from './ui/media/swimCard'
import {HillCard} from './ui/media/downhillCard'
import {CourtUI} from './ui/games/courtUI'
import {HALF_COURTS} from './activities/sports/hoops'
import {type Quality} from './environment'
import {setControlScheme} from '../../../engine/controls'
import {FixedClock} from '../../../engine/timing'
import {prepareProfileGuest} from '../../../engine/avatar/guests'
import {openProfile,type Profile} from '../../../gameplay/profile'
import {consumeArrival,arrival} from '../../../gameplay/travel'
import {createWorldMenu,type WorldTab} from '../../../ui/world'
import {PLACES,approachPitch} from './world/places'
import {createCity} from './art/city'
import {flightHud} from './client/flightHud'
import {CameraRig} from './client/camera'
import {Game} from './game'
import {Actors} from './art/actors'
import {Effects} from './art/effects'
import {AudioBus} from './client/sound'
import {Cartography} from './ui/map/map'
import {Hud} from './ui/hud'
import {LifePanel} from './ui/life'
import {Input} from './client/input'
import {focusGame} from '../../../platform/gameKeys'
import {enterGameFullscreen} from '../../../platform/gameScreen'
import {GameDisplay,viewport} from '../../../platform/viewport'
import {Panels,type Tab} from './ui/panels'
import {meetupCard} from './ui/media/meetupCard'
import {FlightStudio} from './ui/media/flightStudio'
import {PhotoStudio} from './ui/media/photo'
import {Graduation,SCREEN_TIME,PHOTO_AT} from './ui/media/graduation'
import {el,hint,flash} from './ui/ui'
import {SAVE,openJournal,openOptions,type SaveStatus} from './save'
import {shell} from './ui/templates'
import {type Result} from './state'
import {min,max,PI} from './math'

function progress(f:number){
  if(el('load').classList.contains('error'))return
  const message=f<.22?'校对建筑轮廓':f<.41?'铺好求是路的地砖':f<.58?'搭起教学楼的大屋顶':f<.71?'修整操场和车棚':f<.79?'种下林荫道':f<.88?'叫醒校园里的猫':'准备放学'
  el('bar').style.width=Math.round(100*f)+'%'
  el('phase').textContent=message
}
function errorPage(err:unknown){
  console.error(err)
  const text=String(err).toLowerCase()
  const message=err instanceof CanvasCapacityError?'无法为校园画面分配内存。请关闭其他页面后重新载入，或用系统浏览器打开。':
    /webgl|context|gpu/.test(text)?'本游戏需要 WebGL 2。请在支持硬件加速的现代浏览器中打开，关闭占用显存的其他页面后再试。':
    '校园画面加载中断。请重新载入。如果仍然失败，请用系统浏览器打开。'
  window.dispatchEvent(new CustomEvent('campus-load-error',{detail:message}))
}
async function begin(params:URLSearchParams,fromLobby:boolean,profile:Profile){
  el('app').insertAdjacentHTML('beforeend',shell)
  const stats=bindHome()
  if(el('load').classList.contains('error'))return
  const canvas=el<HTMLCanvasElement>('game')
  const {state:options,save:saveOptions}=openOptions()
  const pace=new RenderPace(),simulation=new FixedClock()
  options.quality=(hasGraphics()?graphics()==='high':options.quality==='high')?'high':'auto'
  document.documentElement.dataset.graphics=options.quality==='high'?'high':'standard'
  setControlScheme(profile.state.keys)
  const guestReady=prepareProfileGuest(profile.portrait)
  const city=await createCity(canvas,options.quality,progress)
  if(guestReady)await Promise.all([guestReady,city.avatar.prepare(true)])
  const {renderer,camera}=city
  const journal=openJournal()
  const g=new Game(city.world,journal.state,options)
  const rig=new CameraRig(city,g),map=new Cartography(g,el('mini'),el('big-map'))
  const actors=new Actors(city,g),fx=new Effects(city,g)
  const showSuit=flightHud(()=>act('suit'))
  const sound=new AudioBus(g),hud=new Hud(g,rig,map),photo=new PhotoStudio(g,rig)
  let home=true,now=0,last=performance.now(),background=false,look=false
  let curtain=0,deferred:Result|null=null,shutter=false
  let lastWarning:SaveStatus='ok'
  let ready=false,quality:Quality=options.quality,ratio=1,preferred=1
  let performanceTime=0,frames=0,fps=60,settle=2,wasVolume=.58
  let graduation:Graduation|undefined
  let rcStreet:RCStreet|undefined
  const concert=new ConcertStudio(city,g)
  const wave=new WaveStudio(city,g)
  const remote=new RemoteUI(),rcMemory=new RCMemory()
  const defense=new DefenseUI(),court=new CourtUI(),swim=new SwimUI(),swimCard=new SwimCard(),hillCard=new HillCard(),cargoCard=new CargoCard()
  const opening=el('curtain')
  const life=new LifePanel(g,city,()=>{input.clear();simulation.reset();look=false;last=performance.now()},openPhoto,
    ()=>profile.state.portrait?.name||'新同学')
  const mode=()=>panel.current||life.open?'panel':home?'title':curtain?'celebrate':g.concert?'concert':g.wave?'wave':g.aerial?flight.reviewing?'airAlbum':'drone':photo.album?'album':rig.photo?'camera':'game'
  const input:Input=new Input(g,rig,mode,act,()=>{if(ready)sound.unlock()},()=>!!life.action,pauseAction)
  const flight:FlightStudio=new FlightStudio(city,g,input)
  const panel:Panels=new Panels(g,map,{
    home:()=>home,resume,clear:()=>{input.clear();simulation.reset();look=false},exit:goHome,configure,save,touch:()=>input.touch,
    currentOutfit:()=>profile.look-3,
    outfit:index=>{
      const status=profile.choose(index+3,profile.face)
      if(status!=='ok')reportStorage(status)
      actors.setAppearance(profile.look,profile.face,profile.portrait)
    },
    meetupCard:r=>meetupCard(city,g,[actors.root,fx.group],r,now)
  })
  // The original scene orders its far and first-person views differently.
  const cameraModes=[0,2,1]
  function applyProfile(){
    const {keys,camera,clock,autoTime,weather,volume,music,sensitivity}=profile.state
    setControlScheme(keys)
    Object.assign(options,{clock,autoTime,weather,volume,music,sensitivity})
    g.hour=clock;g.cameraMode=cameraModes[camera]
    actors.setAppearance(profile.look,profile.face,profile.portrait)
    configure(false)
  }
  function localPanel(tab:Tab){
    if(home&&!['how','settings'].includes(tab))start()
    panel.open(tab)
  }
  const worldMenu=createWorldMenu({
    area:'yuquan',profile,playing:()=>!home,apply:()=>{applyProfile();saveOptions()},
    pause:open=>{
      input.clear();simulation.reset();look=false;last=performance.now()
      if(open)stats?.update(last,false)
      sound.silence(open||document.hidden)
    },
    blocked:()=>g.heatLevel?'请先摆脱追逐，再跨校旅行。':undefined,
    abandon:()=>g.active?'出发将放弃本次「'+g.active.job.title+'」，已完成的成绩会保留。':
      g.parcels||g.hike.running||g.lockedIn?'出发将结束当前活动。':undefined,
    save:()=>home?true:journal.save(),
    leave:()=>{if(!home){panel.close();goHome();resume()}},
    map:()=>localPanel('map'),tasks:()=>localPanel('missions'),garage:()=>localPanel('garage'),
    settings:()=>localPanel('settings'),help:()=>localPanel('how')
  })
  function handbook(tab:WorldTab){
    if(!home)profile.stage({clock:g.hour})
    worldMenu.open(tab)
  }
  progress(.94)
  const display=new GameDisplay(el('viewport'))
  function titleControls(){
    refreshHome(g.hasRecord||profile.state.journey.visited.includes('yuquan'),display.portraitMenu,options.volume)
  }
  const onResize=()=>{
    if(display.resize())input.clear()
    if(home)titleControls()
    const {width:w,height:h}=viewport
    preferred=pixelBudget(w,h,devicePixelRatio,input.touch,quality==='high')
    ratio=preferred
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)
    camera.aspect=w/h;camera.updateProjectionMatrix()
    map.render();settle=2
  }
  window.addEventListener('resize',onResize)
  onResize()
  function reportStorage(status:SaveStatus){
    panel.storageStatus(status)
    if(document.hidden||status===lastWarning)return
    if(status==='changed')hint('其他页面已更新存档。本页暂停保存，请刷新读取最新进度。')
    if(status==='blocked')hint('此浏览器无法存档，进度仅保留到关闭页面')
    lastWarning=status
  }
  function save(){
    const status=journal.save()
    reportStorage(status)
    if(status==='ok'&&g.p.ride)profile.ride(g.p.ride.kind)
  }
  function saveTime(){
    profile.stage({clock:g.hour})
    const status=profile.save()
    if(status!=='ok')reportStorage(status)
  }
  window.addEventListener('storage',event=>{
    if(event.key===SAVE||event.key===null)reportStorage(journal.status())
  })
  function configure(persist=true){
    if(quality!==options.quality){
      quality=options.quality;detail=quality;city.configure(quality);onResize()
      const target=quality==='high'?'high':'standard'
      document.documentElement.dataset.graphics=target
      if(persist)setGraphics(target)
    }
    input.refresh()
    if(home)titleControls()
    if(persist){
      const {weather,volume,music,sensitivity,autoTime}=options
      const status=profile.update({weather,volume,music,sensitivity,autoTime,clock:g.hour})
      if(!saveOptions()||status!=='ok')hint('设置未能保存，本次游玩仍然有效')
    }
  }
  function resume(){
    last=performance.now();el('title').hidden=!home;el('hud').hidden=home||rig.photo||!!g.concert||!!g.wave||!!g.aerial||!!curtain||g.rc.open||!!g.hoops||!!g.swim||!!g.seminar.round
    if(home)titleControls()
  }
  function goHome(){
    stats?.exit(performance.now())
    saveTime();home=true;display.leave();onResize()
    el('hud').classList.remove('hud-off')
    const hadConcert=!!g.concert,hadWave=!!g.wave,wasFlying=!!g.aerial
    g.returnToTitle()
    // returnToTitle clears events. Retire the mini-game overlays here so
    // restoring this page via browser Back cannot leave stale touch targets.
    remote.sync(g.rc,input.touch)
    defense.sync(null,g.journal.paperBest,camera,input.touch)
    court.sync(null,g.journal.hoopsBest)
    swim.sync(null,g.journal.swimBest)
    if(wasFlying)flight.show()
    flight.reset()
    if(hadWave)wave.show()
    if(hadConcert)concert.show()
    rig.zoom=1;hud.reset()
    save();flash(true)
  }
  // Embedded browsers may reject replaceState. Consume the travel link only
  // on the first start, never over a later choice on the title screen.
  let checkedArrival=false
  function start(landscape=true,anchor?:string,plan:string|null=null){
    if(!home)return
    home=false
    display.enter(landscape);onResize()
    input.clear();hud.reset();resume()
    if(!input.touch)focusGame(canvas)
    profile.visit()
    applyProfile()
    g.begin()
    rememberArea('yuquan')
    const stop=(checkedArrival?null:consumeArrival('yuquan'))??anchor
    checkedArrival=true
    const i=stop==='library'?4:stop==='stadium'?8:0
    if(i)g.travel(PLACES[i],PLACES[i].yaw,false,approachPitch[i])
    worldMenu.prompt()
    stats?.enter(performance.now());sound.play('start',.76);flash(true)
    life.start(stop?null:plan)
    events()
  }
  function startFromClick(landscape=true,anchor?:string){
    start(landscape,anchor)
    if(!display.mobile)enterGameFullscreen(!input.touch&&options.mouseLook&&mode()==='game'?canvas:undefined)
  }
  function openPhoto(blossom=false){input.clear();look=false;photo.show(blossom);sound.play('tap',.6)}
  function closePhoto(){
    shutter=false;photo.close();input.clear();resume()
    if(deferred){panel.showResult(deferred);deferred=null}
  }
  function openingNight(){
    graduation??=new Graduation(city,g)
    graduation.start()
    curtain=SCREEN_TIME;input.clear()
    el('hud').hidden=true;opening.hidden=false;opening.className='wide'
    actors.root.visible=false;flash(true)
  }
  function endCurtain(){
    graduation?.finish();actors.root.visible=true
    curtain=0;input.clear();rig.snap(g.p.yaw)
    if(deferred){panel.showResult(deferred);deferred=null}
    else resume()
    el('curtain').hidden=true
  }
  function events(){
    // Keep startup receipts queued until the legacy outfit prompt is closed.
    // The first resumed simulation tick will drain them in order.
    if(worldMenu.active&&profile.needsChoice)return
    let needsSave=false
    for(const event of g.events.splice(0)){
      switch(event.type){
        case 'sfx':sound.play(event.name,event.vol);break
        case 'fx':fx.emit(event);break
        case 'shake':rig.shake=max(rig.shake,event.power);break
        case 'save':needsSave=true;break
        case 'camera':rig.snap(event.yaw,event.pitch);break
        case 'activity':panel.offer(event.job);break
        case 'talk':panel.speak(event);break
        case 'photo':openPhoto(event.blossom);break
        case 'library':panel.showLibrary(event.page);break
        case 'lift':flash(true);break
        case 'street':panel.showStreet(event.post);break
        case 'shop':panel.showShop(event.counter);break
        case 'season':panel.showMenu(event.counter);break
        case 'lunch':case 'eagle':case 'print':panel.open(event.type);break
        case 'concert':
          input.clear();look=false;concert.show()
          if(!g.concert)rig.snap(g.p.yaw,.106)
          resume();break
        case 'aerial':
          look=false;flight.show()
          if(!g.aerial)rig.snap(g.p.yaw,.132)
          resume();break
        case 'wave':
          input.clear();look=false;wave.show()
          if(!g.wave)rig.snap(g.p.yaw,.137)
          resume();break
        case 'rc':
          input.clear();look=false;rcStreet??=new RCStreet(city)
          remote.sync(g.rc,input.touch);resume();break
        case 'defense':input.clear();look=false;defense.sync(g.seminar.round,g.journal.paperBest,camera,input.touch);resume();break
        case 'swim':input.clear();look=false;swim.sync(g.swim,g.journal.swimBest);resume();break
        case 'court':input.clear();look=false;court.sync(g.hoops,g.journal.hoopsBest);resume();break
        case 'jobState':stats?.job(event.id,event.status);break
        case 'place':stats?.place(event.placeId);hud.event(event);break
        case 'toast':case 'bubble':hud.event(event);break
        case 'celebrate':openingNight();break
        case 'result':
          if(curtain||rig.photo)deferred=event.result
          else panel.showResult(event.result)
          break
      }
    }
    if(needsSave)save()
  }
  function act(name:string){
    if(!ready||worldMenu.active)return
    const state=mode()
    if(life.open){life.command(name);events();return}
    if(name.startsWith('world.')&&(state==='game'||state==='title'||state==='panel'&&['pause','map','garage','missions','settings','progress','how'].includes(panel.current!))){
      if(panel.current==='pause'||panel.current==='map')panel.close()
      handbook(name.slice(6) as WorldTab);return
    }
    if(state==='title'&&name==='character'){handbook('character');return}
    if(state==='concert'&&name!=='full'){concert.command(name);events();return}
    if(!name.startsWith('orient.')&&!['suit','mount','reset','wings','dance','interact','snap','mute','start','music'].includes(name))sound.play('tap',.4)
    if(name==='full'){
      void display.toggleFullscreen().catch(()=>hint('可在浏览器菜单切换全屏'))
      return
    }
    if(state==='wave'){wave.command(name);events();return}
    if(state==='drone'||state==='airAlbum'){flight.command(name);events();return}
    if(state==='panel'){
      if(name==='cargoSave'&&panel.cargoResult){cargoCard.save(panel.cargoResult);return}
      if(name==='rollSave'&&panel.hillResult){hillCard.save(panel.hillResult);return}
      if(name==='groupSave'){graduation?.save();return}
      if(name==='groupPlay'&&g.journal.jobs.finale){
        panel.close();openingNight();return
      }
      if(name==='escape'||name===panel.current)panel.back()
      else if(name==='enter')panel.enter()
      else if(home&&['map','missions','garage','pause'].includes(name))return
      else if(!['result','keepsake','talk','offer','leave'].includes(panel.current!)||!['map','missions','garage','how'].includes(name)||name==='missions'&&panel.current==='result')panel.action(name)
      events()
      return
    }
    if(state==='title'){
      if(['enter','start'].includes(name))startFromClick()
      else if(name==='lobby')location.assign(location.href.split(/[?#]/)[0]+'#campuses')
      else if(name==='portrait')startFromClick(false)
      else if(name==='setup')chooseAnchor('yuquan',(key,wide)=>startFromClick(wide,key))
      else if(name==='how')handbook('help')
      else if(name==='weather'||name==='settings')handbook('settings')
      else if(name==='credits')panel.open('credits')
      else if(name==='mute'){
        if(options.volume){wasVolume=options.volume;options.volume=0}
        else{options.volume=wasVolume;sound.play('tap')}
        configure()
      }
      events();return
    }
    if(state==='celebrate'){if(name==='groupSave'){graduation?.save();return}if(['escape','enter','skip'].includes(name))curtain=.001;return}
    if(state==='album'||state==='camera'){
      if(name==='escape'||name==='photoBack'||name==='photo'||state==='album'&&name==='enter')closePhoto()
      else if(name==='retake')photo.retake()
      else if(name==='savePicture'||name==='saveClean')photo.save(name==='savePicture')
      else if(state==='camera'){
        if(rig.portrait)photo.control(name)
        if(name==='avatar')photo.toggle()
        if(name==='snap'||name==='enter')shutter=true
        if(name==='photoPlus'||name==='photoMinus')photo.zoom(name==='photoPlus'?-1:1)
      }
      return
    }
    if(g.rc.open){
      remoteCommand(g.rc,name,r=>rcMemory.save(r))
      events();return
    }
    if(g.seminar.round){
      const r=g.seminar.round
      if(name==='escape'||name==='paperLeave')g.seminar.leave()
      else if(name==='paperCard'&&r.end)saveReport(r)
      else if(r.end&&(name==='enter'||name==='paperAgain'))g.seminar.start()
      else if(name==='enter'||name==='interact')r.cast()
      events();return
    }
    if(g.swim){
      if(name==='swimSave'){swimCard.save(g.swim);return}
      swimCommand(g,name,()=>input.clear())
      events();return
    }
    if(g.hoops){
      if(['escape','hoopsLeave','interact'].includes(name))g.exitCourt()
      else if(g.hoops.end&&(name==='enter'||name==='hoopsAgain'))g.beginCourt(HALF_COURTS.indexOf(g.hoops.hoop))
      events();return
    }
    if(name==='escape'&&el('hud').classList.contains('hud-off'))el('hud').classList.remove('hud-off')
    else if(name==='escape'||name==='pause')panel.open('pause')
    else if(g.active?.meetup?.greeting)return
    else if(name==='life'||name==='interact'&&life.action)life.command(name)
    else if(['map','missions','garage','how','settings','progress'].includes(name))panel.open(name as Tab)
    else if(name==='character')handbook('character')
    else if(name==='travel')handbook('travel')
    else if(name==='hideHud')el('hud').classList.toggle('hud-off')
    else if(name==='buildings'){
      panel.open('map')
      el('buildingTab')?.click()
    }
    else if(name==='photo')openPhoto()
    else if(name==='bookFloors')g.books.openLift()
    else if(name==='bookGuide')panel.showLibrary(g.books.active?'progress':'guide')
    else if(name==='reset')g.rescue()
    else if(name==='dance')g.emote()
    else if(name==='mount')g.toggleRide()
    else if(name==='interact')g.interact()
    else if(name==='suit'&&state==='game')g.suit.toggle()
    else if(name==='wings')g.toggleWings()
    else if(name==='perspective'||/^view[012]$/.test(name)){
      const camera=name==='perspective'?(cameraModes[g.cameraMode]+1)%3:Number(name.slice(-1))
      g.cameraMode=cameraModes[camera]
      profile.update({camera})
      if(g.canteen.place)g.canteen.frame()
      else rig.snap(rig.yaw,g.cameraMode===2?.012:.16)
      g.toast(['标准跟随','远景跟随','第一人称'][g.cameraMode])
    }else if(name==='weather'){
      handbook('settings')
    }else if(name==='music'){
      options.music=!options.music
      configure();g.toast(options.music?'玉泉电台开启':'已关闭音乐')
    }
    events()
  }
  let detail:Quality='auto'
  const writeFPS=(dt:number)=>{
    if(dt<=0||dt>.29||panel.current||photo.album||flight.reviewing||document.hidden)return
    if(settle>0){settle-=dt;return}
    performanceTime+=dt;frames++
    if(performanceTime<2.1)return
    fps=frames/performanceTime
    let next=ratio
    if(quality==='auto'){
      const rate=pace.relative(fps)
      if(rate<33||fps<24)detail='light'
      else if(rate<43&&detail!=='light'||rate>49&&detail==='light')detail='balanced'
      else if(rate>=55)detail='auto'
      if(rate<42||fps<26)next=max(preferred*.63,ratio*.90)
      else if(rate>=57)next=min(ratio*1.068,preferred)
    }
    if(Math.abs(next-ratio)>.022){ratio=next;renderer.setPixelRatio(ratio);settle=1}
    performanceTime=frames=0
  }
  let lastRender=0
  const render=(stamp:number)=>{
    if(!document.hidden)pace.sampleFrame(stamp)
    if(panel.current==='lunch'||panel.current==='eagle'){
      panel.tickArcade(stamp,background||document.hidden)
      if(g.events.length)events()
    }
    if(background||worldMenu.active)return
    const inMenu=home&&!panel.current
    if((panel.current||photo.album||flight.reviewing)&&stamp-lastRender<110)return
    if(inMenu&&stamp-lastRender<22)return
    const raw=max(0,(stamp-last)*.001),dt=min(raw,.1)
    last=stamp;lastRender=stamp
    if(!inMenu)writeFPS(raw)
    const live=mode()
    stats?.update(stamp,!home&&!life.open&&(!panel.current||panel.current==='lunch'||panel.current==='eagle')&&g.concert?.state!=='pause'&&!g.wave?.paused&&!g.swim?.paused&&!g.rc.run?.paused)
    const playing=live==='game'
    if(live!=='panel'&&live!=='album'&&live!=='airAlbum')now+=dt
    if(playing){
      input.look(dt)
      simulation.advance(dt,step=>{
        const ctrl=input.sample();look=ctrl.look&&!g.suit.active
        if(g.seminar.round)defense.control(ctrl)
        g.tick(step,ctrl)
        if(g.events.length)events()
        return mode()==='game'&&!worldMenu.active
      })
    }else simulation.reset()
    if((playing||live==='camera')&&g.events.length)events()
    if(home){
      if(inMenu)g.crowd.update(g.p,dt,g.send,true,-1)
      rig.title(now)
    }else if(curtain){
      curtain=max(.001,curtain-dt)
      const t=SCREEN_TIME-curtain
      graduation!.update(t,dt)
      opening.className=t<3.6?'wide':t<PHOTO_AT?'frame':'smile'
      events()
    }else if(g.concert){concert.before(dt);if(g.events.length)events()}
    else if(g.wave)wave.before(dt)
    else if(g.aerial){flight.before(dt);if(g.events.length)events();if(!g.aerial)rig.update(0)}
    else if(!photo.album){
      if(live==='camera')input.look(dt)
      rig.update(live==='panel'?0:dt,look)
    }
    const frozen=live==='panel'||photo.album||flight.reviewing
    const skyHour=home?9.25:curtain?18.934:(g.aerial?.hour??rig.portrait?.light.hour??g.overrideHour??g.hour)
    city.terrain.stunts.visible=options.stunts&&!g.active&&!home&&!curtain&&!rig.photo&&!g.aerial&&!g.wave&&!g.concert&&!g.rc.open&&!g.hoops&&!g.swim&&!g.seminar.round
    const budget=quality==='auto'&&playing?detail:quality
    const skyWeather=home||curtain?'sun':rig.portrait?'spring':(g.aerial?.weather??options.weather)
    city.update(skyHour,now,frozen?0:dt,home,skyWeather,g.spray>0,g.crowd.traffic.at(-1)?.clock,budget,g.p,!!g.seminar.round,g.concert)
    if(playing){
      const mover=g.rc.run?.car??g.p
      city.groundCover.disturb(mover.x,mover.y,mover.z,g.rc.run?Math.abs(mover.speed):g.currentSpeed)
    }
    flight.sync(frozen?0:dt)
    rcStreet?.update(g,now)
    actors.root.visible=!curtain&&!g.concert
    life.update(now,(playing||life.open)&&!el('hud').hidden)
    if(!curtain&&!g.concert)actors.update(now,home,!!g.wave||!home&&!g.aerial&&rig.hideHero(),!home&&!g.wave&&!g.aerial&&rig.seated,rig.portrait)
    fx.update(now,frozen?0:dt,home||rig.photo||!!g.concert||!!g.wave||!!g.aerial||!!curtain||g.rc.open||!!g.swim||!!g.seminar.round,rig.yaw)
    sound.update(dt,frozen||home||rig.photo,look?rig.yaw+PI:rig.yaw,skyWeather)
    if(live==='camera')photo.view()
    if(g.rc.open)remote.sync(g.rc,input.touch)
    if(g.seminar.round)defense.sync(g.seminar.round,g.journal.paperBest,camera,input.touch)
    if(g.swim)swim.sync(g.swim,g.journal.swimBest)
    if(g.hoops)court.sync(g.hoops,g.journal.hoopsBest)
    showSuit(g,playing&&!el('hud').hidden&&!el('hud').classList.contains('hud-off'))
    if(playing&&!el('hud').hidden){
      el('hud').classList.toggle('driving',!!g.p.ride||g.p.gliding)
      el('hud').classList.toggle('chasing',g.heat>0)
      hud.show(now,look?rig.yaw+PI:rig.yaw,input.touch,life.action)
    }
    const reflected=city.puddles(now,fps)
    if(playing&&rig.seated)actors.cab?.reflect(city,g,now,fps,reflected)
    if(curtain&&graduation&&SCREEN_TIME-curtain>=PHOTO_AT&&!graduation.ready){
      graduation.capture();flash();sound.play('shutter')
    }
    city.draw(budget)
    if(g.concert)concert.after(canvas)
    if(g.wave)wave.after(canvas)
    if(g.aerial){flight.after(canvas);if(g.events.length)events()}
    rcMemory.watch(g.rc.run,canvas)
    swimCard.watch(g.swim,canvas)
    if(playing&&g.active?.cargo)cargoCard.watch(g.active.cargo,canvas)
    if(playing&&g.active?.climb)hillCard.watchClimb(g.active.climb,canvas)
    if(playing&&g.active?.descent)hillCard.watch(g.active.descent,canvas)
    if(curtain&&curtain<=.0013)endCurtain()
    if(shutter&&live==='camera'){shutter=false;photo.shutter(canvas);events()}
  }
  let stopped=false
  function stop(error:unknown){
    if(stopped)return
    stopped=true
    input.clear();if(!home)save()
    sound.silence(true);errorPage(error)
  }
  function frame(t:number){
    if(stopped)return
    try{render(t)}catch(error){stop(error);return}
    requestAnimationFrame(frame)
  }
  // An idle title screen must not write a fresh journal or repair an old one
  // just because the player switches tabs. Returning home already saves.
  function checkpoint(){
    if(home||worldMenu.active&&profile.needsChoice)return
    if(g.concert)concert.pause()
    save();saveTime()
  }
  document.addEventListener('visibilitychange',()=>{
    if(stopped)return
    if(panel.current==='lunch'||panel.current==='eagle')panel.tickArcade(performance.now(),true)
    background=document.hidden
    if(background)stats?.update(performance.now(),false)
    sound.silence(background||worldMenu.active)
    if(!background)reportStorage(journal.status())
    if(background){
      input.clear();checkpoint()
      if(g.wave?.state==='playing')g.wave.paused=true
      g.swim?.pause(true)
      if(g.rc.run&&!g.rc.run.paused&&!g.rc.run.end){g.rc.pause(true);events()}
      if(!worldMenu.active&&mode()==='game'&&!g.wave&&!g.rc.open&&!g.hoops&&!g.swim&&!g.seminar.round)panel.open('pause')
    }
    last=performance.now()
  })
  window.addEventListener('blur',()=>g.swim?.pause(true))
  window.addEventListener('pagehide',checkpoint)
  window.addEventListener('pageshow',event=>{
    if(!event.persisted)return
    profile.refresh();worldMenu.restore()
    if(home){panel.close();applyProfile();resume()}
    last=performance.now();simulation.reset()
  })
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stop(new Error('WebGL context lost'))})
  canvas.addEventListener('webglcontextrestored',()=>{location.reload()})
  applyProfile()
  resume()
  progress(1)
  render(performance.now())
  requestAnimationFrame(()=>{
    if(stopped||el('load').classList.contains('error'))return
    window.dispatchEvent(new Event('campus-ready'))
    el('load').classList.add('done')
    ready=true;last=performance.now()
    if(consumeResume('yuquan')||arrival('yuquan'))start()
    else if(params.get('play')==='1'){
      // The link records the initial choice. Reloading after a switch should
      // resume the current bookmark, even in a file:// portable copy.
      const nav=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined
      const returning=!fromLobby&&(nav?.type==='reload'||nav?.type==='back_forward')
      start(params.get('portrait')!=='1',undefined,returning&&journal.hasLife?null:params.get('plan'))
    }
    reportStorage(journal.status())
    window.setTimeout(()=>{if(!stopped)el('load').hidden=true},510)
    requestAnimationFrame(frame)
  })
  if(import.meta.env.DEV&&location.search.includes('inspect')){
    Object.assign(window,{client:{g,profile,worldMenu,actors,rig,map,city,fx,photo,flight,panel,input,act,mode,events,frameRate:()=>({fps,ratio,cap:pace.cap,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls})}})
  }
}
export function launch(params:URLSearchParams,fromLobby=false,profile=openProfile('yuquan')){
  void begin(params,fromLobby,profile).catch(errorPage)
}
