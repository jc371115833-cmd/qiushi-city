import {hydraulics} from './teaching/hydraulics'
import {PlayerVisual} from './people/playerVisual'
import {VisitorView} from './people/visitorView'
import {theatreHall} from './theatre/theatreHall'
import {pingHall} from './sports/pingHall'
import {base as pingBase,pingAt,pingLocal,insidePing,hallEnd,entryWidth,passWidth} from '../world/sports/pingHall'
import {insideTheatre,theatreDoorVisible,hallLocal,baseY as theatreBase,hallPos,entry as foyerEntry} from '../world/buildings/theatre'
import {oldFoyer} from '../world/buildings/gateHalls'
import {insideScience,SX,SZ} from '../world/buildings/scienceHall'
import {insideLibrary,localLibrary,LIB_X,LIB_Z} from '../world/buildings/library'
import {insideStudy,studyLocal} from '../world/buildings/studyHalls'
import {studyInteriors} from './teaching/studyInteriors'
import {padY} from '../world/grades'
import {placeOnGrades} from './core/grading'
import {staticDetail} from './core/detail'
import {ContactLight} from './core/contactLight'
import {Lanterns} from './core/lanterns'
import {blossomWalk} from './landscape/blossomWalk'
import {TerrainView} from './landscape/terrainView'
import {windowWeather} from './library/libraryKit'
import * as T from 'three'
import {Campus} from '../world/campus'
import {architecture} from './architecture'
import {courtEquipment} from './sports/basketball'
import {pools} from './sports/pools'
import {frontLawn} from './landscape/lawn'
import {ground} from './ground'
import {gate} from './streets/gate'
import {GroundCover} from './landscape/groundcover'
import {Forest} from './landscape/trees'
import type {Quality,Weather} from '../environment'
import {Rain,nearWaterMirror} from './core/weather'
import {nearCurtainWall} from './core/curtainWall'
import {street} from './streets/street'
import {Sky} from './core/sky'
import {loadCampusArt} from './core/assets'
import {Surfaces} from './core/surfaces'
import {min} from '../math'

export type City=Awaited<ReturnType<typeof createCity>>
const breathe=()=>new Promise<void>(resolve=>setTimeout(resolve,0))
export async function createCity(canvas:HTMLCanvasElement,quality:Quality='auto',progress=(_phase:number)=>{}){
  const art=loadCampusArt()
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false})
  renderer.setSize(window.innerWidth,window.innerHeight,false)
  renderer.setPixelRatio(min(devicePixelRatio,1.4))
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,innerWidth/innerHeight,.22,2470)
  const world=new Campus()
  progress(.13)
  await breathe()
  const s=new Surfaces(art.maps,world),sky=new Sky(scene,renderer,s)
  await art.fonts
  progress(.24)
  const entry=gate(s)
  const terrain=ground(s,world)
  const ponds=pools(s)
  const lawn=frontLawn(s,world)
  scene.add(terrain.root,entry.root,ponds.root,lawn.root)
  const nets=courtEquipment(scene,s)
  // Rain and lanterns change the shader even in daylight. Install them
  // before asking the driver to link the entrance while we build the rest.
  const rain=new Rain(s,scene,renderer,camera,world,ponds.mirror)
  const lamps=new Lanterns(world)
  const light=new ContactLight(renderer)
  if(renderer.extensions.has('KHR_parallel_shader_compile')){
    lamps.attach(scene)
    s.finish(quality==='high',renderer.capabilities.getMaxAnisotropy(),entry.facing)
    light.compile(scene,camera,quality)
  }
  await breathe()
  progress(.43)
  const blocks=architecture(s)
  scene.add(blocks.root)
  await breathe()
  progress(.62)
  const props=street(s,world)
  placeOnGrades(terrain.root,entry.root,ponds.root,lawn.root,blocks.root,props.root)
  scene.add(props.root)
  await breathe()
  progress(.72)
  const forest=new Forest(s,world)
  const groundCover=new GroundCover(world)
  scene.add(forest.root,groundCover.root)
  const detail=staticDetail(blocks.root,terrain.root,props.root,entry.root,ponds.root)
  const windowGround=new TerrainView(terrain.root,world.blocks,blocks.root,props.root)
  // Keep the neighbourhood in view through the actual entry glazing and
  // reading-room windows. Behind the book stacks the outside is occluded.
  const outside=new T.Group(),exhibition=hydraulics()
  outside.add(exhibition.root)
  const blossom=blossomWalk(s)
  outside.add(blossom.root)
  const avatar=new PlayerVisual()
  const theatre=theatreHall(avatar),ping=pingHall(s)
  const study=studyInteriors()
  scene.add(study.root)
  scene.add(outside,blocks.library,blocks.gateFoyer,blocks.shaw.root,theatre.root,ping.root)
  outside.add(terrain.root,entry.root,ponds.root,lawn.root,blocks.root,props.root,forest.root,groundCover.root)
  const visible=new T.Frustum(),clip=new T.Matrix4(),base=padY(LIB_X,LIB_Z)
  function opening(u0:number,u1:number,d:number,lo:number,hi:number){
    return new T.Box3(new T.Vector3(u0+LIB_X,base+lo,LIB_Z-d-.5),new T.Vector3(u1+LIB_X,base+hi,LIB_Z-d+.5))
  }
  const doors=opening(-17.6,17.6,0,.25,4.6),windows=opening(-33,-21,13.32,10.86,16.5)
  const hallGlazing=new T.Box3(new T.Vector3(SX-10.42,padY(SX,SZ)+2.21,SZ-2.61),new T.Vector3(SX+10.42,padY(SX,SZ)+5.78,SZ-1.77))
  // An axis-aligned box around the diagonal foyer door would stick out
  // several metres behind the camera. Clip the actual door against each plane.
  const exitCorners:T.Vector3[]=[]
  for(const side of [-3.22,3.22]){
    const p=hallPos(side,22.85)
    for(const y of [.88,4.36])exitCorners.push(new T.Vector3(p.x,theatreBase+y,p.z))
  }
  // Check that one common patch of the opening survives all six planes.
  // Different corners can separately pass each plane, especially in the
  // first metre behind a doorway. Reuse the two polygon buffers.
  const aperture=()=>Array.from({length:12},()=>new T.Vector3())
  const front=aperture(),back=aperture()
  const pingDoors=[0,hallEnd].map(d=>{
    const w=d?passWidth:entryWidth,set:T.Vector3[]=[]
    for(const x of [-w,w])for(const y of [.011,2.889]){
      const a=pingAt(x,d+.064)
      set.push(new T.Vector3(a.x,pingBase+y,a.z))
    }
    return set
  })
  const oldDoors:T.Vector3[]=[]
  for(const u of [oldFoyer.l-.15,oldFoyer.r+.15]){
    const {x,z}=oldFoyer.f.spot(u,-.28)
    for(const y of [0,oldFoyer.ceiling+.23])oldDoors.push(new T.Vector3(x,oldFoyer.datum+y,z))
  }
  function throughExit(corners=exitCorners){
    let n=4,src=front,dst=back
    for(let j=0;j<4;j++)src[j].copy(corners[j<2?j:5-j])
    for(const plane of visible.planes){
      let a=src[n-1],da=plane.distanceToPoint(a)+.058,k=0
      for(let j=0;j<n;j++){
        const b=src[j],db=plane.distanceToPoint(b)+.058
        if((da<0)!==(db<0))dst[k++].lerpVectors(a,b,da/(da-db))
        if(db>=0)dst[k++].copy(b)
        a=b;da=db
      }
      if(!k)return false
      n=k;const tmp=src;src=dst;dst=tmp
    }
    return true
  }
  function showCampus(){
    const p=camera.position
    const hall=insideStudy(p)
    if(hall){
      const {u,d}=studyLocal(hall,p)
      // The central stairwell blocks sightlines from both rear lounges.
      // Side rooms open onto a corridor, never directly onto the street.
      if(d>14.55||Math.abs(u)>7.45&&d>3.9||d>.55&&p.y-hall.datum>hall.levels[1])return false
      if(d>.55){
        camera.updateMatrixWorld()
        visible.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
        return visible.intersectsSphere(study.entries.get(hall)!)
      }
    }
    if(oldFoyer.inside(p)&&oldFoyer.f.toLocal(p.x,p.z).d<-.66){
      camera.updateMatrixWorld()
      visible.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      return throughExit(oldDoors)
    }
    if(insidePing(p)){
      const {d}=pingLocal(p)
      if(d>.357){
        camera.updateMatrixWorld()
        visible.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
        return (d<=hallEnd+.337||throughExit(pingDoors[1]))&&throughExit(pingDoors[0])
      }
    }
    if(insideTheatre(p)&&hallLocal(p).d>foyerEntry+.31){
      if(!theatreDoorVisible(p))return false
      camera.updateMatrixWorld()
      visible.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      return throughExit()
    }
    if(insideScience(p)&&p.z<SZ-2.71){
      camera.updateMatrixWorld()
      visible.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      return visible.intersectsBox(hallGlazing)
    }
    if(!insideLibrary(p)||p.y<base+.75)return true
    const {d,u}=localLibrary(p),h=p.y-base
    if(d<.55||d>=50.2||Math.abs(u)>31.86)return true
    camera.updateMatrixWorld()
    visible.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    return h<7.37&&d<28&&visible.intersectsBox(doors)||h>10.49&&d<28&&visible.intersectsBox(windows)
  }
  // Also apply the light pass to the newly constructed buildings and props.
  lamps.attach(scene)
  const visitorView=new VisitorView()
  let current=quality,weather:Weather='sun'
  function draw(budget:Quality=current){
    try{
      if(outside.visible)windowGround.begin(camera)
      // Secondary views reuse the previous shadow map. Cover their entire
      // range even when this frame's camera happens to face away.
      if(visitorView.candidates.length&&!nearWaterMirror(camera.position)&&!nearCurtainWall(camera.position)){
        visitorView.begin(camera,sky.sun)
      }
      light.render(scene,camera,current,budget,sky.night)
    }finally{visitorView.end();windowGround.end()}
  }
  function configure(q:Quality){
    if(current!==q)light.reset()
    current=q;sky.configure(q)
    s.finish(q==='high',renderer.capabilities.getMaxAnisotropy(),entry.facing)
  }
  function update(hour:number,time:number,dt:number,menu=false,mode:Weather='sun',spray=false,trafficClock=time,budget:Quality=current,visitor?:import('./core/doorStrips').Visitor,lecture=false,concert?:import('../activities/concert/encore').Encore|null){
    weather=mode
    const {x,z}=camera.position
    sky.update(camera.position,hour,time,mode)
    lamps.update(sky.night,mode==='rain')
    outside.visible=!lecture&&!concert&&showCampus()
    const local=hallLocal(camera.position)
    theatre.update(local.u,local.d,camera.position.y-theatreBase,sky.night,concert)
    ping.update(camera.position,sky.night)
    exhibition.update(x,z,camera.position.y,time)
    blossom.update(camera.position,time,budget,mode,sky.night,dt,visitor)
    forest.update(camera,time,budget,mode==='fall')
    groundCover.update(camera.position,time,budget,mode==='fall')
    terrain.update(x,z);nets.update(x,z)
    detail(camera.position,budget,camera.fov)
    windowWeather(weather==='rain'?.92:weather==='mist'?.67:0)
    blocks.update(x,z,sky.night,dt,visitor,camera.position.y,hour,lecture)
    study.update(camera.position,sky.night,hour,mode)
    props.update(x,z,sky.night,trafficClock)
    ponds.update(time,sky.night,camera.position,spray,dt,mode==='rain',hour,visitor)
    entry.update(x,z,dt,menu,trafficClock,sky.night)
    lawn.update(x,z,time,mode==='rain')
  }
  function puddles(time:number,fps=60){
    const budget=current==='auto'&&fps<45?fps<29?'light':'balanced':current
    const wet=rain.update(weather,budget,time,sky.night)===true
    const glass=outside.visible&&!insideScience(camera.position)&&blocks.shaw.mirrors(scene,renderer,sky,camera,time,budget,fps,wet)
    return glass||wet
  }
  configure(quality)
  progress(.8)
  await art.ready()
  // Keep profiling independent of the order and reparenting of scene nodes.
  const profileRoots=import.meta.env.DEV?{
    ground:terrain.root,gate:entry.root,pools:ponds.root,lawn:lawn.root,blocks:blocks.root,
    street:props.root,blossom:blossom.root,trees:forest.root,grass:groundCover.root,library:blocks.library,gateFoyer:blocks.gateFoyer,
    lecture:blocks.shaw.root,theatre:theatre.root,ping:ping.root,exhibition:exhibition.root
  }:undefined
  return {scene,renderer,camera,world,s,avatar,visitorView,theatre,petals:blossom.petals,profileRoots,shaw:blocks.shaw,exposure:blocks.exposure,terrain,sky,forest,groundCover,entry,nets,update,configure,puddles,draw,light,lamps,windowGround}
}
