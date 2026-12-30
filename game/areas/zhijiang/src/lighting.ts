import * as T from 'three'
import {daylight,placeSun,type Weather} from '../../../engine/daylight'
import {skyBearing,skyBlend} from '../../../engine/scene/night.js'
import type {Art} from './art'
import {ground,type Point} from './campus'

type Weights=ReturnType<typeof daylight>
const palette=(...hex:number[])=>hex.map(c=>new T.Color(c))
const diffuse=palette(0xd2ecff,0xb1c3fc,0x7799de)
const earth=palette(0xffe1bb,0xffa571,0x655475)
const direct=palette(0xffe7be,0xff9942,0x91baff)
const horizon=palette(0xd3e7ed,0xefaf90,0x233954)
const glazing=palette(0x18222a,0x18222a,0x0b1524)
const windows=palette(0x19252c,0x8d5026,0xffbd5b)
const lamps=palette(0x705938,0xffbf68,0xffd775)
const interior=palette(0xfff4e0,0xfff4e0,0xffe2c5)
const [amber,rain,mist]=palette(0xffc88c,0xa8becb,0xe8eee8)

// Match the local painted moon at (405,347) on the 2048 × 1024 panorama.
const moon=new T.Vector3().setFromSphericalCoords(1,Math.PI*347/1024,Math.PI*(1.5-405/1024))

function mix(color:T.Color,[day,dusk,night]:T.Color[],w:Weights){
  return color.copy(day).lerp(dusk,w.dusk/(w.day+w.dusk||1)).lerp(night,w.night)
}

type Materials=Pick<Art,'glass'|'lit'|'lantern'>&{maps:Pick<Art['maps'],'skies'>}
export function mountainLight(scene:T.Scene,art:Materials,mobile:boolean,high=false,maxTextureSize=Infinity){
  const light=new T.HemisphereLight(),sun=new T.DirectionalLight()
  const fog=scene.fog=new T.FogExp2(0xd3e7ed,.0029)
  scene.add(light,sun,sun.target)
  sun.castShadow=true
  const size=Math.min(maxTextureSize,(mobile?1024:2048)*(high?2:1))
  sun.shadow.mapSize.set(size,size)
  Object.assign(sun.shadow.camera,{near:1,far:218,left:-57,right:57,top:57,bottom:-57})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.042;sun.shadow.bias=-.00016
  const direction=new T.Vector3(),across=new T.Vector3(),up=new T.Vector3()
  const [sky,sunset,stars]=art.maps.skies
  for(const map of art.maps.skies)map.mapping=T.EquirectangularReflectionMapping
  const background=skyBlend(scene,sky,sunset)
  let previous=-1,indoors=false,forecast:Weather|undefined
  let weights=daylight(10)
  function paint(hour:number,inside:boolean,weather:Weather){
    previous=hour;indoors=inside;forecast=weather
    weights=daylight(hour,weather)
    const {day,dusk,night,east,elevation,autumn}=weights
    const evening=dusk>day,dark=night>Math.max(day,dusk)
    scene.background=dark?stars:evening?sunset:sky
    scene.backgroundRotation.y=dark?0:evening?skyBearing.dusk:skyBearing.day
    scene.backgroundIntensity=1+.23*dusk
    background.blend(weights,stars)
    // Rotate east and south into the local map's coordinate frame.
    direction.set(.788*1.45*east-.616*.535,elevation,.616*1.45*east+.788*.535)
      .normalize().lerp(moon,night).normalize()
    mix(sun.color,direct,weights).lerp(amber,.37*autumn)
    sun.intensity=inside?0:(2.31*day+2.13*dusk+.94*night)*weights.direct
    mix(light.color,inside?interior:diffuse,weights)
    if(inside)light.groundColor.setHex(0xd8b292)
    else mix(light.groundColor,earth,weights)
    light.intensity=inside?2.12-.65*night:(1.82*day+1.58*dusk+1.17*night)*weights.diffuse
    mix(art.glass.emissive,glazing,weights)
    mix(art.lit.emissive,windows,weights)
    mix(art.lantern.emissive,lamps,weights)
    mix(fog.color,horizon,weights).lerp(weather==='rain'?rain:mist,weights.haze)
  }
  return {
    fog,
    update(hour:number,inside:boolean,weather:Weather,focus:Point,altitude=0,height=ground(focus.x,focus.z)){
      const step=weights.day===1||weights.night===1?.018:.001
      if(Math.abs(hour-previous)>step||indoors!==inside||weather!==forecast)paint(hour,inside,weather)
      const fade=altitude?Math.max(.28,Math.min(1,165/altitude)):1
      fog.density=(.0029*weights.day+.0038*weights.dusk+.005*weights.night)*fade
      placeSun(sun,direction,across,up,focus.x,height,focus.z,104)
      return weights
    },
    expose(){background.expose(scene.backgroundIntensity)},
  }
}
