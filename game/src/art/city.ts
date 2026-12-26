import {placeOnGrades} from './grading'
import {staticDetail} from './detail'
import * as T from 'three'
import {Campus} from '../campus'
import {architecture} from './architecture'
import {courtEquipment} from './basketball'
import {pools} from './pools'
import {frontLawn} from './lawn'
import {ground} from './ground'
import {gate} from './gate'
import {GroundCover} from './groundcover'
import {Forest} from './trees'
import {Rain,type Weather} from './weather'
import {street} from './street'
import {Sky, type Quality} from './sky'
import {textures,Surfaces} from './surfaces'
import {clamp,min} from '../math'

export type City=Awaited<ReturnType<typeof createCity>>
const breathe=()=>new Promise<void>(resolve=>setTimeout(resolve,0))
export async function createCity(canvas:HTMLCanvasElement,quality:Quality='auto',progress=(phase:number)=>{}){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false})
  renderer.setSize(window.innerWidth,window.innerHeight,false)
  renderer.setPixelRatio(min(devicePixelRatio,1.4))
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,innerWidth/innerHeight,.22,2470)
  const world=new Campus()
  progress(.13)
  const ready=document.fonts.load('32px Brush')
  const maps=await textures()
  await ready
  progress(.24)
  const s=new Surfaces(maps,world),sky=new Sky(scene,renderer,s)
  const entry=gate(s)
  const terrain=ground(s,world)
  const ponds=pools(s)
  const lawn=frontLawn(s,world)
  scene.add(terrain.root,entry.root,ponds.root,lawn.root)
  const nets=courtEquipment(scene,s)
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
  const rain=new Rain(s,scene,renderer,camera,world,ponds.mirror)
  let current=quality,weather:Weather='sun'
  function configure(q:Quality){
    current=q;sky.configure(q)
  }
  function update(hour:number,time:number,dt:number,menu=false,mode:Weather='sun',spray=false,trafficClock=time,budget:Quality=current,visitor?:import('./doorStrips').Visitor){
    weather=mode
    const {x,z}=camera.position
    sky.update(camera.position,hour,time,mode)
    forest.update(camera,time,budget,mode==='fall')
    groundCover.update(camera.position,time,budget,mode==='fall')
    terrain.update(x,z);nets.update(x,z)
    detail(camera.position,budget,camera.fov)
    blocks.update(x,z,sky.night,dt,visitor)
    props.update(x,z,sky.night,trafficClock)
    ponds.update(time,sky.night,camera.position,spray)
    entry.update(x,z,dt,menu,trafficClock,sky.night)
    lawn.update(x,z,time,mode==='rain')
  }
  function puddles(time:number,fps=60){
    const budget=current==='auto'&&fps<45?fps<29?'light':'balanced':current
    rain.update(weather,budget,time,sky.night)
  }
  configure(quality)
  progress(.8)
  return {scene,renderer,camera,world,s,terrain,sky,forest,groundCover,entry,nets,update,configure,puddles}
}
