import './style.css'
import './panels.css'
import './guide.css'
import './finder.css'
import './photo.css'
import './mobile.css'
import './lunch.css'
import './eagle.css'
import './season.css'
import './shop.css'
import './court.css'
import './downhill.css'
import {RenderPace} from './renderPace'
import {HillCard} from './downhillCard'
import {CourtUI} from './courtUI'
import {HALF_COURTS} from './hoops'
import {weatherNames,type Weather} from './art/weather'
import {createCity} from './art/city'
import {CameraRig} from './camera'
import {Game} from './game'
import {Actors} from './art/actors'
import {Effects} from './art/effects'
import {AudioBus} from './sound'
import {Cartography} from './map'
import {Hud} from './hud'
import {Input} from './input'
import {Panels,type Tab} from './panels'
import {PhotoStudio} from './photo'
import {Graduation,SCREEN_TIME,PHOTO_AT} from './graduation'
import {el,hint,flash,update} from './ui'
import {icon} from './icons'
import {SAVE,OPTIONS,defaults,fresh,restore,persist} from './save'
import {shell} from './templates'
import {spawnPlayer,type Result} from './state'
import {clamp,min,max,rng,PI,cos,sin} from './math'

el('app').insertAdjacentHTML('beforeend',shell)
function progress(f:number){
  const message=f<.22?'校对建筑轮廓':f<.41?'铺好求是路的地砖':f<.58?'搭起教学楼的大屋顶':f<.71?'修整操场和车棚':f<.79?'种下林荫道':f<.88?'叫醒校园里的猫':'准备放学'
  el('bar').style.width=Math.round(100*f)+'%'
  el('phase').textContent=message
}
function errorPage(err:unknown){
  console.error(err)
  const text=String(err).toLowerCase()
  const message=/webgl|context|gpu/.test(text)?'本游戏需要 WebGL 2。请在支持硬件加速的现代浏览器中打开，关闭占用显存的其他页面后再试。':'校园资源载入失败。请确认文件完整，重新打开网页再试。'
  const box=el('load')
  box.className='error';box.hidden=false
  box.innerHTML=`<b>求是之城</b><span>${message}</span><button id="reload">重新载入</button>`
  el('reload').onclick=()=>location.reload()
}
async function begin(){
  const canvas=el<HTMLCanvasElement>('game')
  const options=restore(OPTIONS,defaults())
  const pace=new RenderPace()
  const city=await createCity(canvas,options.quality,progress)
  await document.fonts.load('800 24px Race')
  const {renderer,camera,scene}=city
  const g=new Game(city.world,restore(SAVE,fresh()),options)
  const rig=new CameraRig(city,g),map=new Cartography(g,el('mini'),el('big-map'))
  const actors=new Actors(city,g),fx=new Effects(city,g)
  const sound=new AudioBus(g),hud=new Hud(g,rig,map),photo=new PhotoStudio(g,rig)
  let home=true,now=0,last=performance.now(),acc=0,background=false,look=false
  let curtain=0,deferred:Result|null=null,shutter=false
  let canSave=true,ready=false,quality=options.quality,ratio=1,preferred=1
  let performanceTime=0,frames=0,fps=60,settle=2,wasVolume=.58
  let graduation:Graduation|undefined
  const court=new CourtUI(),hillCard=new HillCard()
  const opening=el('curtain')
  const pause=el('panel')
  const mode=()=>panel.current?'panel':home?'title':curtain?'celebrate':photo.album?'album':rig.photo?'camera':'game'
  const input:Input=new Input(g,rig,mode,act,()=>{if(ready)sound.unlock()})
  const panel:Panels=new Panels(g,map,{
    home:()=>home,resume,clear:()=>{input.clear();acc=0;look=false},exit:goHome,configure,save,touch:()=>input.touch
  })
  progress(.94)
  const startButton=el('title').querySelector('.start b span')!
  const muteButton=el('title').querySelector<HTMLElement>('[data-act=mute]')!
  const onResize=()=>{
    const w=window.innerWidth,h=window.innerHeight
    const ceil=quality==='light'?840000:quality==='balanced'?1660000:quality==='high'?4100000:input.touch?1250000:2304000
    const dpr=min(devicePixelRatio||1,quality==='high'?2:quality==='light'?1:1.52)
    preferred=min(Math.sqrt(ceil/(w*h)),dpr)
    ratio=preferred
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)
    camera.aspect=w/h;camera.updateProjectionMatrix()
    map.render();settle=2
  }
  window.addEventListener('resize',onResize)
  onResize()
  function save(){
    if(!persist(SAVE,g.journal)){
      if(canSave)hint('此浏览器未允许存档，进度仅保留到关闭页面')
      panel.storageError();canSave=false
    }
  }
  function configure(){
    if(quality!==options.quality){
      quality=options.quality;city.configure(quality);onResize()
    }
    input.refresh()
    update(muteButton,icon(options.volume?'speaker':'mute'))
    muteButton.title=options.volume?'静音':'开启声音'
    muteButton.setAttribute('aria-label',muteButton.title)
    if(!persist(OPTIONS,options))panel.storageError()
  }
  function resume(){
    last=performance.now();el('title').hidden=!home;el('hud').hidden=home||rig.photo||!!curtain||!!g.hoops
    if(home)startButton.textContent=g.hasRecord?'继续探索':'进入校园'
  }
  function goHome(){
    home=true
    g.parcels=null;g.teaSeconds=0;g.remainingMeal=0
    g.exitCourt();g.abort(false);g.clearHeat();g.fireworks=0;g.overrideHour=null
    g.route=[];g.waypoint=null;g.introTime=0
    g.p=spawnPlayer();g.place=0;g.combo=g.chain=g.comboTTL=0
    Object.assign(g.crowd.parked[0],{x:2.68,z:17.6,yaw:-.132})
    g.cameraMode=0;rig.zoom=1;g.events.length=0;hud.reset()
    save();flash(true)
  }
  function start(){
    if(!home)return
    home=false;input.clear();hud.reset();resume()
    g.begin();sound.play('start',.76);flash(true)
  }
  function openPhoto(){input.clear();photo.show();sound.play('tap',.6)}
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
    for(const event of g.events.splice(0)){
      switch(event.type){
        case 'sfx':sound.play(event.name,event.vol);break
        case 'fx':fx.emit(event);break
        case 'shake':rig.shake=max(rig.shake,event.power);break
        case 'save':save();break
        case 'camera':rig.snap(event.yaw,event.pitch);break
        case 'activity':panel.offer(event.job);break
        case 'talk':panel.speak(event);break
        case 'photo':openPhoto();break
        case 'shop':panel.showShop(event.counter);break
        case 'season':panel.showMenu(event.counter);break
        case 'lunch':case 'eagle':panel.open(event.type);break
        case 'court':input.clear();look=false;court.sync(g.hoops,g.journal.hoopsBest);resume();break
        case 'place':case 'toast':case 'bubble':hud.event(event);break
        case 'celebrate':openingNight();break
        case 'result':
          if(curtain||rig.photo)deferred=event.result
          else panel.showResult(event.result)
          break
      }
    }
  }
  function act(name:string){
    if(!ready)return
    const state=mode()
    if(!name.startsWith('orient.')&&!['mount','reset','wings','dance','interact','snap','mute','start','music'].includes(name))sound.play('tap',.4)
    if(name==='full'){
      if(document.fullscreenElement)void document.exitFullscreen().catch(()=>hint('无法退出全屏'))
      else if(document.documentElement.requestFullscreen)void document.documentElement.requestFullscreen().catch(()=>hint('浏览器未允许全屏'))
      else hint('可在浏览器菜单切换全屏')
      return
    }
    if(state==='panel'){
      if(name==='rollSave'&&panel.hillResult){hillCard.save(panel.hillResult);return}
      if(name==='groupSave'){graduation?.save();return}
      if(name==='groupPlay'&&g.journal.jobs.finale){
        panel.close();openingNight();return
      }
      if(name==='escape'||name===panel.current)panel.back()
      else if(name==='enter')panel.enter()
      else if(home&&['map','missions','garage','pause'].includes(name))return
      else if(!['result','talk','offer','leave'].includes(panel.current!)||!['map','missions','garage','how'].includes(name)||name==='missions'&&panel.current==='result')panel.action(name)
      events()
      return
    }
    if(state==='title'){
      if(['enter','start'].includes(name))start()
      else if(['how','settings','credits'].includes(name))panel.open(name as Tab)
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
        if(name==='avatar')photo.toggle()
        if(name==='snap'||name==='enter')shutter=true
        if(name==='photoPlus'||name==='photoMinus')photo.zoom(name==='photoPlus'?-1:1)
      }
      return
    }
    if(g.hoops){
      if(['escape','hoopsLeave','interact'].includes(name))g.exitCourt()
      else if(g.hoops.end&&(name==='enter'||name==='hoopsAgain'))g.beginCourt(HALF_COURTS.indexOf(g.hoops.hoop))
      events();return
    }
    if(name==='escape'||name==='pause')panel.open('pause')
    else if(['map','missions','garage','how','settings','progress'].includes(name))panel.open(name as Tab)
    else if(name==='photo')openPhoto()
    else if(name==='reset')g.rescue()
    else if(name==='dance')g.emote()
    else if(name==='mount')g.toggleRide()
    else if(name==='interact')g.interact()
    else if(name==='wings')g.toggleWings()
    else if(name==='perspective'){
      g.cameraMode=(g.cameraMode+1)%3
      rig.snap(rig.yaw,g.cameraMode===2?.012:.16)
      g.toast(['标准跟随','远景跟随','第一人称'][g.cameraMode])
    }else if(name==='weather'){
      const order=Object.keys(weatherNames) as Weather[]
      options.weather=order[(order.indexOf(options.weather)+1)%order.length]
      configure();g.toast('玉泉 · '+weatherNames[options.weather],options.weather==='rain'?'路面湿滑，转弯提前减速':'可在设置中切换天气')
    }else if(name==='music'){
      options.music=!options.music
      configure();g.toast(options.music?'玉泉电台开启':'已关闭音乐')
    }
    events()
  }
  let detail:typeof quality='auto'
  const writeFPS=(dt:number)=>{
    if(dt<=0||dt>.29||panel.current||photo.album||document.hidden)return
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
  const step=1/60
  let lastRender=0,slowRender=0,cinemaTime=0
  const render=(stamp:number)=>{
    if(!document.hidden)pace.sampleFrame(stamp)
    if(panel.current==='lunch'||panel.current==='eagle'){
      panel.tickArcade(stamp,background||document.hidden)
      if(g.events.length)events()
    }
    if(background)return
    const inMenu=home&&!panel.current
    if((panel.current||photo.album)&&stamp-lastRender<110)return
    if(inMenu&&stamp-lastRender<22)return
    const raw=max(0,(stamp-last)*.001),dt=min(raw,.1)
    last=stamp;lastRender=stamp
    if(!inMenu)writeFPS(raw)
    const live=mode()
    const playing=live==='game'
    if(live!=='panel'&&live!=='album')now+=dt
    if(playing){
      acc+=dt;input.look(dt)
      while(acc+1e-9>=step){
        const ctrl=input.sample();look=ctrl.look
        g.tick(step,ctrl);acc-=step
        if(g.events.length)events()
        if(mode()!=='game'){acc=0;break}
      }
    }else acc=0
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
    }else if(!photo.album){
      if(live==='camera')input.look(dt)
      rig.update(panel.current?0:dt,look)
    }
    const frozen=!!panel.current||photo.album
    const skyHour=home?9.25:curtain?18.934:(g.overrideHour??g.hour)
    city.terrain.stunts.visible=options.stunts&&!g.active&&!home&&!curtain&&!rig.photo&&!g.hoops
    const budget=quality==='auto'&&playing?detail:quality
    city.update(skyHour,now,frozen?0:dt,home,home||curtain?'sun':options.weather,g.spray>0,g.crowd.traffic.at(-1)?.clock,budget,g.p)
    if(playing)city.groundCover.disturb(g.p.x,g.p.y,g.p.z,g.currentSpeed)
    if(!curtain)actors.update(now,home,!home&&rig.hideHero())
    fx.update(now,frozen?0:dt,home||rig.photo||!!curtain,rig.yaw)
    sound.update(dt,frozen||home||rig.photo)
    if(live==='camera')photo.view()
    if(g.hoops)court.sync(g.hoops,g.journal.hoopsBest)
    if(playing&&!el('hud').hidden){
      el('hud').classList.toggle('driving',!!g.p.ride||g.p.gliding)
      el('hud').classList.toggle('chasing',g.heat>0)
      hud.show(now,look?rig.yaw+PI:rig.yaw,input.touch)
    }
    city.puddles(now,fps)
    if(curtain&&graduation&&SCREEN_TIME-curtain>=PHOTO_AT&&!graduation.ready){
      graduation.capture();flash();sound.play('shutter')
    }
    renderer.render(scene,camera)
    if(playing&&g.active?.descent)hillCard.watch(g.active.descent,canvas)
    if(curtain&&curtain<=.0013)endCurtain()
    if(shutter&&live==='camera'){shutter=false;photo.shutter(canvas);events()}
  }
  function frame(t:number){
    try{render(t)}catch(error){save();errorPage(error);return}
    requestAnimationFrame(frame)
  }
  document.addEventListener('visibilitychange',()=>{
    if(panel.current==='lunch'||panel.current==='eagle')panel.tickArcade(performance.now(),true)
    background=document.hidden
    sound.silence(background)
    if(background){
      input.clear();save()
      if(mode()==='game'&&!g.hoops)panel.open('pause')
    }
    last=performance.now()
  })
  window.addEventListener('pagehide',save)
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();save();errorPage(new Error('WebGL context lost'));background=true;sound.silence(true)})
  canvas.addEventListener('webglcontextrestored',()=>{location.reload()})
  configure()
  resume()
  progress(1)
  render(performance.now())
  requestAnimationFrame(()=>{
    el('load').classList.add('done')
    ready=true;last=performance.now()
    window.setTimeout(()=>{el('load').hidden=true},510)
    requestAnimationFrame(frame)
  })
  if(import.meta.env.DEV&&location.search.includes('inspect')){
    Object.assign(window,{client:{g,actors,rig,map,city,fx,photo,panel,input,act,mode,events,frameRate:()=>({fps,ratio,cap:pace.cap,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls})}})
  }
}
begin().catch(errorPage)
