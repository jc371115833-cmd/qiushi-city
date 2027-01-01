import * as T from 'three'
import {createChaseCamera} from '../../../engine/camera/chase.js'
import {guestRigOf} from '../../../engine/avatar/guests'
import {driverFov,rideYaw} from '../../../engine/camera/views'
import {portraitFov,portraitSpan} from '../../../engine/camera/lens'
import {createWeather} from '../../../engine/scene/weather.js'
import type {Profile} from '../../../gameplay/profile'
import {Art,loadMaps,painted,pi} from './art'
import {architecture} from './buildings'
import {roomFloor} from './room-floor'
import {landscape} from './landscape'
import {mountainLight} from './lighting'
import {phaseAt,hours} from './session'
import {modelBoat} from './boatyard'
import {horizon} from './river-surface'
import {actors} from './actors'
import {shuttle} from './shuttle'
import {buildings,obstructsCamera,clock,gallery,dist,ground,inBox,random,times,type Point,type Place} from './campus'
import type {Game} from './game'
import {Fidelity} from './fidelity'
import {graphics,pixelBudget} from '../../../platform/graphics'
import {arrows,type Navigation} from './navigation'
import {ticket} from './folio'
import {treeFraming} from './grove'
import {newsstand} from './newsstand'
import {focusOn,frameDesk,pressCamera,type PressView,type Framing} from './press-camera'

function makeMarker(scene:T.Scene){
  const marker=new T.Group()
  const color=new T.MeshBasicMaterial({color:'#ffce4b'})
  const ring=new T.Mesh(new T.TorusGeometry(2.46,.069,7,48),color)
  ring.rotation.x=pi/2
  marker.add(ring)
  const gem=new T.Mesh(new T.OctahedronGeometry(.46),color)
  gem.scale.y=1.43;marker.add(gem)
  const beam=new T.Mesh(new T.CylinderGeometry(2.45,2.45,.94,40,1,true),
    new T.MeshBasicMaterial({color:'#ffad23',transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide}))
  beam.position.y=.43;marker.add(beam)
  scene.add(marker)
  return (p:Point|undefined,t:number)=>{
    marker.visible=!!p
    if(!p)return
    marker.position.set(p.x,ground(p.x,p.z)+.16,p.z)
    gem.position.y=2.65+.25*Math.sin(t*3);gem.rotation.y=t
  }
}

function waymarks(scene:T.Scene){
  const shape=new T.Shape()
  shape.moveTo(0,.54)
  for(const [x,y] of [[.56,-.12],[.56,-.44],[0,.05],[-.56,-.44],[-.56,-.12]])shape.lineTo(x,y)
  shape.closePath()
  const marks=new T.InstancedMesh(new T.ShapeGeometry(shape).rotateX(-pi/2),
    new T.MeshBasicMaterial({color:'#ffda53',transparent:true,opacity:.86,side:T.DoubleSide,depthWrite:false}),18)
  marks.frustumCulled=false
  scene.add(marks)
  const rig=new T.Object3D()
  let last:Point[]|undefined
  return (line?:Point[])=>{
    marks.visible=!!line&&line.length>1
    if(!line||last===line)return
    last=line;marks.count=0
    for(const {x,y,z,tilt,yaw} of arrows(line)){
      if(dist({x,z},line.at(-1)!)<3)continue
      rig.position.set(x,y,z)
      rig.rotation.set(tilt,yaw,0,'YXZ')
      rig.updateMatrix()
      marks.setMatrixAt(marks.count++,rig.matrix)
    }
    marks.instanceMatrix.needsUpdate=true
  }
}

function drifting(scene:T.Scene){
  const rand=random(148),geo=new T.BufferGeometry()
  const pos=new T.BufferAttribute(new Float32Array(3*145),3)
  geo.setAttribute('position',pos)
  const leaf=painted(64,64,c=>{
    c.fillStyle='#f9b942';c.beginPath();c.ellipse(32,32,11,25,.83,0,pi*2);c.fill()
  })
  const leaves=new T.Points(geo,new T.PointsMaterial({map:leaf,size:.127,transparent:true,depthWrite:false}))
  leaves.frustumCulled=false
  scene.add(leaves)
  const starts=Array.from({length:pos.count},()=>[rand()*42,rand()*16,rand()*42])
  return (t:number,p:Point,hide:boolean)=>{
    leaves.visible=!hide
    if(hide)return
    const wrap=(n:number,center:number)=>n-42*Math.floor((n-center+21)/42)
    starts.forEach(([u,h,v],i)=>{
      const x=wrap(u+t*.53+Math.sin(i+2*t)*.41,p.x),z=wrap(v+t*.56,p.z)
      pos.setXYZ(i,x,ground(x,z)+(h-t*.74)%16+((h-t*.74)<0?16:0),z)
    })
    pos.needsUpdate=true
  }
}

export type Shot={start:Point,target:Point,success:boolean,age:number}
export async function createView(canvas:HTMLCanvasElement,g:Game,mobile:boolean,guide:Navigation,profile:Profile,day:{readonly hour:number},lightMode:boolean){
  const graphicsMode=lightMode?'standard':graphics(),high=graphicsMode==='high'
  document.documentElement.dataset.graphics=graphicsMode
  const renderer=new T.WebGLRenderer({canvas,antialias:high||!mobile,powerPreference:'high-performance'})
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(57,1,.055,1100)
  async function phase(message:string){
    const text=document.querySelector('[data-boot-status]')
    if(text&&!document.documentElement.classList.contains('failed'))text.textContent=message
    await new Promise<void>(resolve=>setTimeout(resolve,0))
  }
  await phase('正在准备人物与材质…')
  const maps=loadMaps(),person=await actors(scene,g,profile)
  // The suit supplies the camera and pose visibility, while the mountain
  // renderer keeps the crowd, weather, lighting and original mixer alive.
  const pilot={
    root:person.model,active:false,hide:false,
    update(dt:number,_speed:number,yaw:number,hide:boolean){
      this.hide=hide
      person.animate(dt,hide,false,undefined,yaw)
    },
    get distance(){return distance*5.65},
  }
  const art=new Art(scene,maps)
  await phase('正在铺设山路、球场与林荫…')
  const water=landscape(art,mobile,camera)
  const launch=modelBoat(scene,art)
  await phase('正在搭建同怀堂与红砖楼群…')
  const drive=shuttle(scene,maps)
  const clockTime=architecture(art)
  const displayIssues=newsstand(art)
  art.flush()
  const marker=makeMarker(scene),leaves=drifting(scene),path=waymarks(scene)
  const lighting=mountainLight(scene,art,mobile,high,renderer.capabilities.maxTextureSize)
  const haze=horizon(scene,lighting.fog)
  // Only one interior can be visited at a time. Reuse a single ceiling
  // bounce and keep its falloff out of unrelated buildings and the street.
  const bounce=new T.PointLight(0xffe3b9,0,16,1.6)
  const weather=createWeather(scene,mobile,high)
  const floor=roomFloor(scene)
  scene.add(bounce)
  renderer.shadowMap.enabled=!lightMode
  renderer.shadowMap.type=T.PCFShadowMap
  const ball=new T.Mesh(new T.SphereGeometry(.123,20,16),new T.MeshLambertMaterial({color:'#d75d19'}))
  const projection=new T.Mesh(new T.PlaneGeometry(7.56,3.1),new T.MeshBasicMaterial())
  projection.position.set(125,ground(125,-44)+3.54,-56.31)
  scene.add(ball,projection)
  let lastCover:string|undefined
  await phase('正在校准光影与取景…')
  await maps.ready()
  const forward=new T.Vector3(),eye=new T.Vector3()
  const fidelity=new Fidelity()
  let sceneTime=0,preferred=1,w=1,h=1,steadyY=0,clockAge=0
  function resize(width:number,height:number){
    w=width;h=height
    preferred=pixelBudget(w,h,devicePixelRatio,mobile,!lightMode&&graphics()==='high')
    fidelity.reset()
    renderer.setPixelRatio(lightMode?Math.min(.73,preferred):preferred)
    renderer.setSize(w,h,false)
    camera.aspect=w/h;camera.updateProjectionMatrix()
  }
  function sample(stamp:number,interval:number,playing:boolean){
    if(!lightMode&&fidelity.tick(stamp,interval,playing))renderer.setPixelRatio(preferred*fidelity.scale)
  }
  // Entries and the low clock arch have non-rectangular openings. The
  // mountain sweep below limits the shared camera boom against those shapes.
  const chase=createChaseCamera(camera,[],ground,{})
  const pos=new T.Vector3(),fly=new T.Vector3()
  const bike={bike:true,cycle:g.cycle,get kind(){return g.rideKind}}
  let distance=1
  let portrait:{orbit:number,tilt:number,height:number}|undefined
  function pose(enabled:boolean){
    if(portrait&&g.interaction.action?.posing)g.interaction.cancel()
    portrait=enabled&&!g.inVehicle&&!g.room?{orbit:g.facing+Math.PI+.14,tilt:.045,height:portraitSpan}:undefined
  }
  function turn(dx:number,dy:number){
    if(portrait){
      portrait.orbit+=dx*.007
      portrait.tilt=T.MathUtils.clamp(portrait.tilt+dy*.004,-.36,.65)
      return
    }
    if(g.flight){
      const factor=.0043*profile.state.sensitivity
      g.flight.turn(dx*factor,dy*factor)
      return
    }
    if(g.inVehicle)g.glance=1.8
    // Retakes move the printed scene under a fixed reticle.
    const factor=(g.lens?-.0022:.0043)*profile.state.sensitivity
    g.yaw+=dx*factor
    g.pitch=T.MathUtils.clamp(g.pitch+dy*factor,-.87,.88)
  }
  function zoom(delta:number){
    if(g.lens||g.room||g.film||g.firstPerson)return
    const factor=Math.exp(delta*.00125)
    if(portrait)portrait.height=T.MathUtils.clamp(portrait.height*factor,.36,1.28)
    else if(g.flight)g.flight.zoom(factor)
    else distance=T.MathUtils.clamp(distance*factor,.62,1.85)
  }
  function follow():boolean{
    if(g.room||g.inVehicle||g.view!==1||g.lens||g.leap.airborne||g.speed>.1)pose(false)
    const {x,z}=g
    const yaw=portrait?.orbit??rideYaw(g.yaw,g.inVehicle&&g.rear),pitch=portrait?.tilt??g.pitch
    const fp=g.firstPerson||!!g.room||!!g.lens
    const y=g.height
    if(Math.abs(steadyY-y)>.5||!inBox({x:82,z:155,w:11,d:37},x,z))steadyY=y
    steadyY+=(y-steadyY)*.28
    const guest=portrait&&guestRigOf(person.model)
    if(guest)guest.faceCenter(eye)
    else eye.set(x,steadyY+(fp?1.61:1.5)+g.lift,z)
    if(g.tour){
      eye.y+=fp?.094:.25
      if(fp){
        const s=Math.sin(g.facing),c=Math.cos(g.facing)
        eye.x+=.29*s-.32*c;eye.z-=.29*c+.32*s
        eye.y+=ground(eye.x,eye.z)-g.height
      }
    }
    forward.set(Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
    let amount=0,side=0
    if(!fp&&!g.flight){
      const length=portrait?1.36:(g.tour?7.2:g.onBike?5.95:4.5)*distance
      const frame=g.inVehicle||portrait?0:treeFraming(g,yaw)
      camera.fov+=frame*(camera.aspect<.91?6:10)
      side=frame*Math.min(1.46,2.3*camera.aspect)/length
      // Use the same shoulder offset for collision probes and rendering.
      for(let d=.15;d<=length;d+=.15){
        const u=x+d*(side*Math.cos(yaw)-forward.x),v=z+d*(side*Math.sin(yaw)-forward.z)
        if(obstructsCamera(u,v))break
        amount=d
      }
    }
    if(g.flight||!g.tour&&!g.room&&!g.lens&&!portrait&&!side){
      const flight=g.flight,angle=flight?.yaw??yaw
      if(flight)fly.set(flight.x,ground(flight.x,flight.z),flight.z)
      chase.aim({
        pos:pos.set(x,steadyY+(g.onBike?g.lift:0),z),yaw:angle,pitch:flight?.pitch??-pitch,bodyAngle:g.facing,
        mode:g.view-1,room:null,deck:false,basement:false,tight:0,vehicle:g.onBike?bike:null,
        cramped:false,distance:amount,fly,drone:flight?.distance??0,selfie:null,kick:g.interaction.action,
        leap:g.leap,s:Math.sin(angle),c:Math.cos(angle),
      })
      if(!flight&&inBox(clock,camera.position.x,camera.position.z,.4))
        camera.position.y=Math.min(camera.position.y,y+3.12)
      if(!flight&&inBox(gallery,camera.position.x,camera.position.z,.4))
        camera.position.y=Math.min(camera.position.y,ground(gallery.x,gallery.z)+2.64)
      return !flight&&(fp||amount<1.75)
    }
    camera.position.copy(eye).addScaledVector(forward,-amount)
    if(!fp){
      camera.position.x+=amount*side*Math.cos(yaw)
      camera.position.z+=amount*side*Math.sin(yaw)
      camera.position.y+=amount*(portrait ? .036 : .214)
      camera.position.y=Math.max(camera.position.y,ground(camera.position.x,camera.position.z)+.52)
      if(inBox(clock,camera.position.x,camera.position.z,.4))camera.position.y=Math.min(camera.position.y,ground(x,z)+3.12)
      if(inBox(gallery,camera.position.x,camera.position.z,.4))camera.position.y=Math.min(camera.position.y,ground(gallery.x,gallery.z)+2.64)
    }
    if(portrait){
      if(amount<.49){pose(false);return follow()}
      camera.lookAt(eye)
      const reach=camera.position.distanceTo(eye)
      camera.fov=portraitFov(reach,camera.aspect,guest,portrait.height)
      bounce.position.copy(camera.position)
      bounce.position.y+=.28
      bounce.intensity=1.36*reach**bounce.decay
      return false
    }
    camera.lookAt(eye.addScaledVector(forward,10))
    return amount<1
  }
  function draw(dt:number,t:number,mode:'title'|'walk'|'postcard',shot?:Shot,clean=false,study?:Place,press?:PressView){
    sceneTime=t
    const frame=g.film?.frame(),boat=g.voyage
    if(boat)t=boat.elapsed
    if(g.film){
      t=g.film.sceneTime
      if(g.film.paused||g.film.still)dt=0
    }
    const meeting=press&&'desk' in press?press.desk:undefined
    const scenic=mode!=='walk'||!!frame||!!study||!!press
    const inside=!!frame?g.film?.index===0:!scenic&&!!g.room
    floor(g,inside)
    if(inside&&g.room){
      const tall=g.room.room==='chapel'
      bounce.position.set(g.room.x,g.height+(tall?5.4:2.7),g.room.z)
      bounce.intensity=tall?45:13
    }else bounce.intensity=0
    const focus=boat??study??frame??(press?focusOn(press):scenic?{x:82,z:107}:g.flight??g)
    camera.near=.055
    const running=g.journal.complete&&g.journal.next<0
    if(!frame&&!press)clockAge=running?clockAge+dt:0
    const wind=1-(1-Math.min(1,clockAge/3.5))**3
    const minutes=day.hour*60
    clockTime(610+wind*((minutes-610+1080)%720-360))
    let hide=scenic
    projection.visible=g.film?.index===0
    if(projection.visible&&(!projection.material.map||lastCover!==g.journal.cover)){
      lastCover=g.journal.cover
      projection.material.map?.dispose()
      const picture=new T.CanvasTexture(ticket(lastCover))
      picture.colorSpace=T.SRGBColorSpace
      projection.material.map=picture
      projection.material.needsUpdate=true
    }
    launch(boat,camera,clean)
    if(boat)hide=true
    else if(press)frameDesk(camera,press,w,h)
    else if(study){
      // A fixed close-up keeps the detail and colour visible even after a
      // player walks in at night, facing away, or from the overhead camera.
      const b=buildings.find(b=>b.name===study.name)!
      const distance=dist(study,{x:b.x,z:b.z+b.d/2})
      const reserve=h<525&&w>600
      const height=Math.max(b.w/(camera.aspect*.87),reserve?18:Math.min(32,15.5/(.94-207/h)))
      camera.fov=2*Math.atan(height/(2*distance))*180/pi
      camera.position.set(study.x,ground(study.x,study.z)+2.41,study.z)
      camera.lookAt(b.x,ground(b.x,b.z)+5.73,b.z+b.d/2)
      camera.setViewOffset(w,h,reserve?w*.082:0,reserve?h*.049:Math.min(104,h*.178),w,h)
    }else if(frame){
      camera.position.set(frame.x,frame.y,frame.z)
      camera.fov=frame.angle
      if(camera.aspect<1)camera.fov=2*Math.atan(Math.tan(frame.angle*pi/360)/camera.aspect)*180/pi
      camera.lookAt(...frame.focus)
    }else if(scenic){
      const narrow=camera.aspect<.91
      const opening=mode==='title'
      const offset=opening&&!narrow?Math.min(12,5.6*camera.aspect):0
      const zoom=mode==='postcard'&&!clean?1-wind:0
      const y=narrow&&opening?26.5:27.6+zoom*8.6
      camera.fov=narrow?64:47
      camera.position.set(85+offset*.47-zoom*2,18.42+zoom*16,(narrow?78:83)+zoom*31)
      camera.lookAt(82+offset,y,127)
    }else{
      // The mountain camera's shorter boom and upward tilt at the clock
      // tower put shoes behind the landscape touch prompt at 52 degrees.
      const touchWalk=mobile&&camera.aspect>=1&&g.view===1&&!g.inVehicle&&!inside&&!pilot.active
      camera.fov=g.lens?g.lens.fov*(camera.aspect<.91?1.45:1):portrait?47:g.flight?56:
        g.firstPerson&&g.inVehicle?driverFov(g.rideKind??'shuttle',camera.aspect,g.speed,g.cycle.boosting):
        g.firstPerson?69:camera.aspect<.91?77:touchWalk?68:52
      hide=pilot.active?pilot.hide:follow()
    }
    camera.updateProjectionMatrix()
    const climate=scenic?'sun':profile.state.weather
    const hour=study||(press&&!meeting)?hours[0]:frame?hours[frame.hours]:day.hour
    const altitude=!boat&&!scenic&&(g.flight||pilot.active)?camera.position.y:0
    const sky=lighting.update(hour,inside,climate,focus,altitude,boat?0:undefined)
    const cart=drive(scenic?undefined:g.tour,dt)
    person.animateCampus(dt)
    if(!pilot.active)person.animate(dt,hide,!scenic&&g.firstPerson,cart)
    person.staffAt(dt,meeting,scenic||!!g.lens)
    displayIssues(g.journal.paper?.issues??[])
    marker(boat||scenic||g.room||g.lens||g.tour||clean?undefined:g.target??g.station,t)
    path(boat||scenic||g.room||g.lens||g.inVehicle&&!g.onBike||clean||g.checkpoint>=0?undefined:guide.line)
    leaves(t,focus,!!boat||inside||sky.night>.8||climate!=='sun')
    weather.update(dt,camera,climate,sky.night,!boat&&!scenic&&g.view===3&&!g.lens,inside)
    haze.position.copy(camera.position)
    lighting.expose()
    water(t,sky.dusk,sky.night,climate,boat?.traffic)
    ball.visible=!!shot
    if(shot){
      const u=shot.age/1.38
      const {start,target}=shot
      const dx=target.x-start.x,dz=target.z-start.z
      const miss=shot.success?0:.57/dist(target,start)
      ball.position.set(start.x+(dx-dz*miss)*u,
        ground(target.x,target.z)+1.68+u*1.37+u*(1-u)*7.8,
        start.z+(dz+dx*miss)*u)
    }
    renderer.render(scene,camera)
    if(study||meeting)camera.clearViewOffset()
  }
  function capture(title:string,mode:'walk'|'postcard'){
    draw(0,sceneTime,mode,undefined,true)
    const c=document.createElement('canvas')
    c.width=canvas.width+64;c.height=canvas.height+146
    const ctx=c.getContext('2d')!
    ctx.fillStyle='#faf5e5';ctx.fillRect(0,0,c.width,c.height)
    ctx.drawImage(canvas,32,32)
    ctx.fillStyle='#163e39';ctx.font='bold 31px serif'
    ctx.fillText('之江  /  '+title,32,c.height-62,c.width-70)
    ctx.fillStyle='#717968';ctx.font='16px system-ui'
    ctx.fillText('求是之城    ·    ZHIJIANG    /    '+times[g.film?.cut.hours??phaseAt(day.hour)],33,c.height-27,c.width-64)
    return c
  }
  function postcard(title:string,mode:'walk'|'postcard'){
    const link=document.createElement('a')
    link.download='之江校区-'+title+'.png';link.href=capture(title,mode).toDataURL();link.click()
  }
  function nearest(){
    return g.room?.name??[...buildings,{...clock,name:'钟楼'}].sort((a,b)=>dist(a,g)-dist(b,g))[0].name
  }
  const expose=pressCamera(renderer,camera,shot=>draw(0,sceneTime,'walk',undefined,true,undefined,shot))
  function speak(framing:Framing,dt:number){
    draw(dt,sceneTime,'walk',undefined,true,undefined,framing)
  }
  function preparePhoto(){
    // Freeze a clean frame with the correct mode even if P followed 1/2/3
    // within one animation frame. First person hides the rig before animating.
    draw(0,sceneTime,'walk',undefined,true)
    if(!person.model.visible)person.model.position.set(g.x,g.height,g.z)
  }
  return {draw,resize,sample,scene,pilot,postcard,capture,nearest,expose,speak,applyPortrait:person.applyPortrait,
    camera,actor:person.model,turn,zoom,pose,get portrait(){return !!portrait},
    preparePhoto,renderPhoto:()=>renderer.render(scene,camera),
    setLight(low:boolean){
      lightMode=low;renderer.shadowMap.enabled=!low
      // A material compiled with the shadow sampler must also be valid
      // when the shadow map is disabled and enabled again.
      resize(w,h)
    }}
}
