import './ui/styles/style.css'
import {createFootKit} from '../../../ui/roaming/footKit.js'
import {groundY} from './world/relief'
import {PLACES} from './world/places'
import {chooseView,preferredView} from '../../../engine/camera/views'
import './ui/styles/panels.css'
import './ui/styles/guide.css'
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
import {bindHome,chooseAnchor,consumeResume,createMuteToggle,refreshHome} from '../../../ui/menu/home'
import {reportCampusError} from '../../../platform/recovery'
import {RenderPace} from '../../../platform/renderPace'
import {graphics,setGraphics,hasGraphics,pixelBudget} from '../../../platform/graphics'
import {CargoCard} from './ui/media/cargoCard'
import {SwimCard} from './ui/media/swimCard'
import {HillCard} from './ui/media/downhillCard'
import {CourtUI} from './ui/games/courtUI'
import {HALF_COURTS} from './activities/sports/hoops'
import {GameLoop,type SceneFrame} from '../../../engine/timing'
import {bindPlayerOutfit,preparePlayerOutfit} from '../../../ui/session/outfit'
import {portraitImage} from '../../../ui/portraitMenu'
import {visiblePortrait} from '../../../engine/avatar/selection'
import {openProfile,type Profile} from '../../../gameplay/profile'
import {arrival} from '../../../gameplay/travel'
import type {WorldRoute} from '../../../ui/world'
import {createSession} from '../../../ui/session/index'
import {type Quality} from './environment'
import {yuquanSettings} from './ui/preferences'
import {createCity} from './art/city'
import {watchFlight} from '../../../ui/workshop/flight'
import {flightHost} from './simulation/flightSuit'
import {CameraRig} from './client/camera'
import {Game} from './game'
import {Actors} from './art/actors'
import {Effects} from './art/effects'
import {AudioBus} from './client/sound'
import {Cartography} from './ui/map/map'
import {Hud} from './ui/hud'
import {LifePanel} from './ui/life'
import {Input} from './client/input'
import {GameDisplay,viewport} from '../../../platform/viewport'
import {Panels,type Tab} from './ui/panels'
import {meetupCard} from './ui/media/meetupCard'
import {FlightStudio} from './ui/media/flightStudio'
import {PhotoStudio} from './ui/media/photo'
import {Graduation,SCREEN_TIME,PHOTO_AT} from './ui/media/graduation'
import {el,hint,flash} from './ui/ui'
import {SAVE,openJournal,openOptions,type SaveStatus} from './save'
import {shell,downhillShortcut} from './ui/templates'
import {type Result} from './state'
import {min,max,PI} from './math'

function progress(f:number){
  if(el('load').classList.contains('error'))return
  const message=f<.22?'校对建筑轮廓':f<.41?'铺好求是路的地砖':f<.58?'搭起教学楼的大屋顶':f<.71?'修整操场和车棚':f<.79?'种下林荫道':f<.88?'叫醒校园里的猫':'准备放学'
  el('bar').style.width=Math.round(100*f)+'%'
  el('phase').textContent=message
}
async function begin(params:URLSearchParams,fromLobby:boolean,profile:Profile){
  el('app').insertAdjacentHTML('beforeend',shell)
  const quickRide=downhillShortcut(el('title'))
  const stats=bindHome()
  if(el('load').classList.contains('error'))return
  const canvas=el<HTMLCanvasElement>('game')
  const {state:options,save:saveOptions}=openOptions()
  const pace=new RenderPace(),loop=new GameLoop(canvas,reportCampusError)
  if(hasGraphics()){
    if(graphics()==='high')options.quality='high'
    else if(options.quality==='high')options.quality='auto'
  }
  document.documentElement.dataset.graphics=options.quality==='high'?'high':'standard'
  const [city]=await Promise.all([createCity(canvas,options.quality,progress),preparePlayerOutfit(profile.portrait)])
  const applyPortrait=bindPlayerOutfit(profile,(look,face,portrait)=>city.avatar.select(look,face,portrait))
  await applyPortrait()
  if(city.avatar.usesHazumi||city.avatar.guest!==undefined)await city.avatar.prepare(true,'selected')
  if(loop.stopped||el('load').classList.contains('error'))return
  const {renderer,camera}=city
  const journal=openJournal()
  const g=new Game(city.world,journal.state,options)
  const rig=new CameraRig(city,g),map=new Cartography(g,el('mini'),el('big-map'))
  const actors=new Actors(city,g),fx=new Effects(city,g)
  const sound=new AudioBus(g),hud=new Hud(g,rig,map),photo=new PhotoStudio(g,rig)
  let now=0,look=false
  let curtain=0,deferred:Result|null=null,shutter=false
  let lastWarning:SaveStatus='ok'
  let ready=false,quality:Quality=options.quality,ratio=1,preferred=1
  let performanceTime=0,frames=0,fps=60,settle=2
  const toggleMute=createMuteToggle()
  let graduation:Graduation|undefined
  let rcStreet:RCStreet|undefined
  const concert=new ConcertStudio(city,g)
  const wave=new WaveStudio(city,g)
  const remote=new RemoteUI(),rcMemory=new RCMemory()
  const defense=new DefenseUI(),court=new CourtUI(),swim=new SwimUI(),swimCard=new SwimCard(),hillCard=new HillCard(),cargoCard=new CargoCard()
  const opening=el('curtain')
  const home=():boolean=>!session.playing()
  const life=new LifePanel(g,city,()=>{input.clear();loop.reset();look=false},openPhoto,
    ()=>profile.state.portrait?.name||'新同学')
  const mode=()=>panel.current||life.open?'panel':home()?'title':curtain?'celebrate':g.concert?'concert':g.wave?'wave':g.aerial?flight.reviewing?'airAlbum':'drone':photo.album?'album':rig.photo?'camera':'game'
  const footKit=createFootKit({
    scene:city.scene,floor:groundY,spots:PLACES.slice(1,10).map(p=>[p.x,p.z]),native:true,
    invite:()=>g.interaction.action?.invite,
    signal:cue=>sound.paper(cue),
    free:()=>!g.active&&!g.heatLevel&&!g.park.nearBall(g.p)&&g.cameraMode!==1,
    allowed:()=>mode()==='game'&&!rig.selfie&&g.canThrowPlane&&!g.park.charge,
  })
  const input:Input=new Input(g,rig,mode,act,()=>{if(ready)sound.unlock()},()=>!!life.action)
  const armor=watchFlight((module,settings,signal)=>{
    const suit=g.suit=new module.FlightSuit(flightHost(g),settings)
    let launch:{x:number,z:number,yaw:number}|undefined
    function toggle(){
      if(mode()!=='game')return
      if(suit.available){
        launch={x:g.p.x,z:g.p.z,yaw:g.p.yaw}
        suit.cinematic=settings.animation&&!matchMedia('(prefers-reduced-motion: reduce)').matches
      }
      sound.unlock()
      act('suit')
    }
    const show=module.roamingFlightHud(toggle,()=>false,settings,signal)
    input.suitInput=module.flightInputs(canvas,suit,()=>mode()==='game',signal)
    sound.setFlightAudio((ctx,master)=>new module.ThrusterAudio(ctx,master,settings,signal))
    actors.flight=new module.FlightPilot(actors.root,settings,suit)
    return {suit,toggle,show,dispose(){
      if(suit.active){
        // Keep raised floors and stepped roofs when grounded. In mid-air
        // only the last take-off point is guaranteed to be walkable.
        if(!g.p.grounded||g.p.gliding)g.travel(launch??g.p,launch?.yaw??g.p.yaw,true)
        suit.reset()
        input.clear()
        look=false
        rig.snap(g.p.yaw)
        actors.hero.root.visible=true
      }
      actors.flight?.dispose()
      actors.flight=undefined
      input.suitInput=undefined
      sound.setFlightAudio()
      g.suit=undefined
    }}
  })
  const flight:FlightStudio=new FlightStudio(city,g,input)
  const panel:Panels=new Panels(g,map,{
    home,resume,clear:()=>{input.clear();loop.reset();look=false},
    exit:()=>session.confirmExit(),configure,save,touch:()=>input.touch,
    portrait:()=>{
      const {look,face,portrait}=profile
      if(look>=3&&face===0&&(!portrait||portrait.original))return look-3
      return portraitImage(look,face,visiblePortrait(portrait))
    },
    meetupCard:r=>meetupCard(city,g,[actors.root,fx.group],r,now)
  })
  // The original scene orders its far and first-person views differently.
  const cameraModes=[0,2,1]
  function applyProfile(persist:boolean){
    const {camera,clock,autoTime,weather,volume,music,sensitivity}=profile.state
    Object.assign(options,{clock,autoTime,weather,volume,music,sensitivity})
    g.hour=clock;g.cameraMode=cameraModes[preferredView(camera)]
    applyPortrait()
    configure(false)
    if(persist)saveOptions()
  }
  function localPanel(tab:Tab){
    if(home()&&tab!=='how')start()
    panel.open(tab)
  }
  progress(.94)
  const display=new GameDisplay(el('viewport'))
  const session=createSession({
    area:'yuquan',profile,loop,display,stats,resize:()=>onResize(),
    clear(){input.clear();look=false},
    stage:()=>profile.stage({clock:g.hour}),
    checkpoint:journal.save,
    report:reportStorage,
    apply:applyProfile,
    release:goHome,
    silence:paused=>sound.silence(paused||document.hidden),
    world:{
      applyPortrait,
      blocked:()=>g.heatLevel?'请先摆脱追逐，再跨校旅行。':undefined,
      abandon:()=>g.active?'出发将放弃本次「'+g.active.job.title+'」，已完成的成绩会保留。':
        g.parcels||g.hike.running||g.lockedIn?'出发将结束当前活动。':undefined,
      map:()=>localPanel('map'),tasks:()=>localPanel('missions'),garage:()=>localPanel('garage'),
      recallKey:()=> 'Shift+R',spot:act,story:()=>{life.command('life');events()},
      borrow(kind){
        if(g.p.ride)return g.toast('请先下车')
        input.clear()
        g.summon(kind)
        events()
      },
      settings:()=>yuquanSettings(g,changedQuality=>{
        configure(false)
        const shared=!changedQuality||setGraphics(options.quality==='high'?'high':'standard')
        return saveOptions()&&shared?'ok':'blocked'
      },journal.status()),
      help:()=>localPanel('how'),
    },
  })
  const {menu:worldMenu,open:handbook}=session
  function titleControls(){
    refreshHome(g.hasRecord||profile.state.journey.visited.includes('yuquan'),display.portraitMenu,options.volume)
  }
  const onResize=()=>{
    if(loop.stopped)return
    if(display.resize())input.clear()
    if(home())titleControls()
    const {width:w,height:h}=viewport
    preferred=quality==='light'||quality==='balanced'
      ?min(devicePixelRatio||1,quality==='light'?1:1.52,Math.sqrt((quality==='light'?840000:1660000)/(w*h)))
      :pixelBudget(w,h,devicePixelRatio,input.touch,quality==='high')
    ratio=preferred
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)
    camera.aspect=w/h;camera.updateProjectionMatrix()
    map.render();settle=2
  }
  window.addEventListener('resize',onResize)
  onResize()
  function reportStorage(status:SaveStatus){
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
    if(home())titleControls()
    if(persist){
      const {weather,volume,music,sensitivity,autoTime}=options
      const status=profile.update({weather,volume,music,sensitivity,autoTime,clock:g.hour})
      if(!saveOptions()||status!=='ok')hint('设置未能保存，本次游玩仍然有效')
    }
  }
  function resume(){
    loop.reset()
    el('title').hidden=!home();el('hud').hidden=home()||rig.photo||!!g.concert||!!g.wave||!!g.aerial||!!curtain||g.rc.open||!!g.hoops||!!g.swim||!!g.seminar.round
    if(home())titleControls()
  }
  function goHome(travelling:boolean){
    el('hud').classList.remove('hud-off')
    const hadConcert=!!g.concert,hadWave=!!g.wave,wasFlying=!!g.aerial
    rig.endSelfie()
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
    if(travelling)panel.close()
  }
  function start({landscape=true,anchor,plan=null,downhill=false}:{
    landscape?:boolean,anchor?:string,plan?:string|null,downhill?:boolean
  }={}){
    if(!home()||!session.enter(landscape))return
    hud.reset();resume()
    const i=session.arrival(anchor)
    const ride=downhill&&i===null
    g.begin(i??0,ride?quickRide():undefined)
    sound.play('start',.76);flash(true)
    if(!ride)life.start(i===null?plan:null)
    // The shared outfit prompt opens after placement, in a microtask.
    // Keep the initial receipts queued until the first unpaused tick.
    if(!profile.needsChoice)events()
    input.enter()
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
    // Leave initial receipts in order until the legacy outfit decision is settled.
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
    if(name==='boost'){footKit.activate();return}
    if(state==='game'&&g.suit?.active&&(name==='life'||name==='selfie'))return
    if(state==='game'&&rig.selfie&&name==='wave'&&g.canGesture)
      return g.interaction.portraitWave(g.p.yaw,()=>rig.selfie)
    if(state==='game'&&rig.selfie&&!['photo','hideHud','full'].includes(name)){
      rig.endSelfie()
      if(name==='selfie'||name==='escape')return
    }
    if(name.startsWith('world.')&&(state==='game'||state==='title'||state==='panel'&&['pause','map','garage','missions','progress','how'].includes(panel.current!))){
      const paused=panel.current==='pause'
      if(paused||panel.current==='map')panel.close()
      handbook(name.slice(6) as WorldRoute,paused?()=>{
        panel.open('pause')
        const opener=name==='world.weather'?'world.settings':name
        document.querySelector<HTMLButtonElement>('.qs-pause [data-act="'+opener+'"]')?.focus({preventScroll:true})
      }:undefined)
      return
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
      if(name==='settings'||name==='weather'){handbook(name);return}
      if(name==='cargoSave'&&panel.cargoResult){cargoCard.save(panel.cargoResult);return}
      if(name==='rollSave'&&panel.hillResult){hillCard.save(panel.hillResult);return}
      if(name==='groupSave'){graduation?.save();return}
      if(name==='groupPlay'&&g.journal.jobs.finale){
        panel.close();openingNight();return
      }
      if(name==='escape'||name===panel.current)panel.back()
      else if(name==='enter')panel.enter()
      else if(home()&&['map','missions','garage','pause'].includes(name))return
      else if(!['result','keepsake','talk','offer','leave'].includes(panel.current!)||!['map','missions','garage','how'].includes(name)||name==='missions'&&panel.current==='result')panel.action(name)
      events()
      return
    }
    if(state==='title'){
      if(['enter','start'].includes(name))start()
      else if(name==='downhill')start({downhill:true})
      else if(name==='lobby')location.assign(location.href.split(/[?#]/)[0]+'#home')
      else if(name==='portrait')start({landscape:false})
      else if(name==='setup')chooseAnchor('yuquan',(anchor,landscape)=>start({anchor,landscape}),()=>handbook('character'))
      else if(name==='how')handbook('help')
      else if(name==='weather'||name==='settings')handbook(name)
      else if(name==='credits')panel.open('credits')
      else if(name==='mute'){
        options.volume=toggleMute(options.volume)
        if(options.volume)sound.play('tap')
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
    else if(name==='escape'||name==='pause'){session.pause();panel.open('pause')}
    else if(g.active?.meetup?.greeting)return
    else if(name==='life')handbook('journal')
    else if(name==='interact'&&life.action)life.command(name)
    else if(name==='garage')handbook('garage')
    else if(name==='settings')handbook('settings')
    else if(['map','missions','how','progress'].includes(name))panel.open(name as Tab)
    else if(name==='character')handbook('character')
    else if(name==='travel')handbook('travel')
    else if(name==='hideHud')el('hud').classList.toggle('hud-off')
    else if(name==='buildings'){
      panel.open('map')
      el('buildingTab')?.click()
    }
    else if(name==='selfie'){
      if(!g.canGesture)return hint('请先回到室外步行状态')
      input.clear();look=false
      rig.startSelfie()
      if(document.pointerLockElement===canvas)document.exitPointerLock()
    }
    else if(name==='photo')openPhoto()
    else if(name==='bookFloors')g.books.openLift()
    else if(name==='bookGuide')panel.showLibrary(g.books.active?'progress':'guide')
    else if(name==='pin')g.pinSpot()
    else if(name==='recall'){if(g.recallSpot())input.clear()}
    else if(name==='reset')g.rescue()
    else if(name==='dance')g.emote()
    else if(name==='mount')g.toggleRide()
    else if(name==='interact')g.interact()
    else if(name==='suit'&&state==='game')g.suit?.toggle()
    else if(name==='wings')g.toggleWings()
    else if(name==='wave'||name==='punch'||name==='kick')g.perform(name,rig.yaw)
    else if(name==='perspective'||name==='view0'||name==='view1'||name==='view2'){
      const camera=chooseView(cameraModes[g.cameraMode],profile.state.camera,name)
      g.cameraMode=cameraModes[camera]
      if(camera!==2)profile.update({camera})
      if(g.canteen.place)g.canteen.frame()
      else rig.snap(rig.yaw,g.cameraMode===2?.012:.16)
      g.toast(['标准跟随','远景跟随','第一人称'][g.cameraMode])
    }else if(name==='weather'){
      handbook('weather')
    }else if(name==='music'){
      options.music=!options.music
      configure();g.toast(options.music?'玉泉电台开启':'已关闭音乐')
    }
    events()
  }
  let detail:Quality='auto'
  const writeFPS=(dt:number)=>{
    if(dt<=0||dt>.29||life.open||panel.current||photo.album||flight.reviewing||document.hidden)return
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
  function paint({dt,playing}:SceneFrame){
    const home=!session.playing(),inMenu=home&&!panel.current
    const live=mode()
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
      rig.update(live==='panel'?0:dt,look,rig.selfie?actors.selfieFrame():undefined)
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
    if(!curtain&&!g.concert)actors.update(now,home,!!g.wave||!home&&!g.aerial&&rig.hideHero(),!home&&!g.wave&&!g.aerial&&rig.seated,rig.portrait,frozen?0:dt)
    fx.update(now,frozen?0:dt,home||rig.photo||!!g.concert||!!g.wave||!!g.aerial||!!curtain||g.rc.open||!!g.swim||!!g.seminar.round,rig.yaw)
    sound.update(dt,frozen||home||rig.photo,look?rig.yaw+PI:rig.yaw,skyWeather)
    if(live==='camera')photo.view()
    if(g.rc.open)remote.sync(g.rc,input.touch)
    if(g.seminar.round)defense.sync(g.seminar.round,g.journal.paperBest,camera,input.touch)
    if(g.swim)swim.sync(g.swim,g.journal.swimBest)
    if(g.hoops)court.sync(g.hoops,g.journal.hoopsBest)
    armor.current?.show({p:g.p,suit:armor.current.suit,touch:input.touch},playing&&!el('hud').hidden&&!el('hud').classList.contains('hud-off'))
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
  // An idle title screen must not create or repair a journal on tab changes.
  function checkpoint(){
    if(home()||worldMenu.active&&profile.needsChoice)return
    if(g.concert)concert.pause()
    save();session.suspend()
  }
  const arcade=()=>panel.current==='lunch'||panel.current==='eagle'
  session.apply()
  resume()
  progress(1)
  loop.start({
    stats,
    clear(){input.clear();look=false},
    playing:()=>mode()==='game'&&!worldMenu.active,
    active:()=>!home()&&!life.open&&!worldMenu.active&&!rig.photo&&!photo.album&&!flight.reviewing&&
      (!panel.current||arcade())&&g.concert?.state!=='pause'&&!g.wave?.paused&&!g.swim?.paused&&!g.rc.run?.paused,
    sample(stamp){
      if(!ready&&el('load').classList.contains('error'))return loop.stop()
      pace.sampleFrame(stamp)
      // The timed lunch counter and eye chart remain responsive even when
      // the 3D background behind their panels is only drawn every 110 ms.
      if(arcade()){
        panel.tickArcade(stamp,worldMenu.active)
        if(g.events.length)events()
      }
    },
    interval:()=>worldMenu.active?Infinity:life.open||panel.current||photo.album||flight.reviewing?110:home()?22:0,
    before({playing,dt,delta}){
      if(!home()||panel.current)writeFPS(delta)
      if(!life.open&&!panel.current&&!photo.album&&!flight.reviewing)now+=dt
      if(playing)input.look(dt)
    },
    update(step){
      if(rig.selfie&&!g.canGesture)rig.endSelfie()
      const ctrl=input.sample();look=ctrl.look&&!g.suit?.active
      footKit.intercept?.(ctrl)
      ctrl.dash=footKit.update(step,g.p,rig.yaw,!ctrl.aim,Math.hypot(ctrl.x,ctrl.forward)>.04)
      if(g.seminar.round)defense.control(ctrl)
      g.tick(step,ctrl)
      if(g.events.length)events()
    },
    render(frame){
      paint(frame)
      if(ready||loop.stopped)return
      window.dispatchEvent(new Event('campus-ready'))
      el('load').classList.add('done')
      ready=true
      if(consumeResume('yuquan')||arrival('yuquan'))start()
      else if(params.get('play')==='1'){
        // The link records the initial choice. Reloading after a switch should
        // resume the current bookmark, even in a file:// portable copy.
        const nav=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined
        const returning=!fromLobby&&(nav?.type==='reload'||nav?.type==='back_forward')
        start({landscape:params.get('portrait')!=='1',plan:returning&&journal.hasLife?null:params.get('plan')})
      }
      reportStorage(journal.status())
      window.setTimeout(()=>{if(!loop.stopped)el('load').hidden=true},510)
    },
    blur(){g.swim?.pause(true)},
    suspend(stamp){
      shutter=false
      panel.tickArcade(stamp,true)
      sound.silence(true)
      checkpoint()
      if(g.wave?.state==='playing')g.wave.paused=true
      g.swim?.pause(true)
      if(g.rc.run&&!g.rc.run.paused&&!g.rc.run.end){g.rc.pause(true);events()}
      if(!worldMenu.active&&mode()==='game'&&!g.wave&&!g.rc.open&&!g.hoops&&!g.swim&&!g.seminar.round)panel.open('pause')
    },
    resume(stamp){
      panel.tickArcade(stamp,true)
      sound.silence(worldMenu.active)
      reportStorage(journal.status())
    },
    restore(){
      session.restore()
      if(home())panel.close()
    },
    failure(){
      ready=false
      sound.silence(true)
      checkpoint()
    },
  })
  if(import.meta.env.DEV&&location.search.includes('inspect')){
    Object.assign(window,{client:{g,life,profile,worldMenu,actors,rig,map,city,fx,photo,flight,panel,input,act,mode,events,frameRate:()=>({fps,ratio,cap:pace.cap,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls})}})
  }
}
export function launch(params:URLSearchParams,fromLobby=false,profile=openProfile('yuquan')){
  void begin(params,fromLobby,profile).catch(reportCampusError)
}
