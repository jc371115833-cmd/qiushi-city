import {cherryHeight} from './scenery/cherryBank'
import {embankment} from './streets/hillRoads'
import {gardenContour,parkDeck} from './scenery/hollow'
import {padY,benchSeam,westBench} from './grades'
import survey from '../data/relief.json'
import features from '../data/yuquan.json'
import {sites} from './survey'
import {clearings} from './scenery/ridge'
import {type Point,abs,min,max,clamp,lerp,smooth,hypot,distance,nearestAlong,line} from '../math'

// The SRTM tile and the OSM plans are projected through the same origin. Radar
// measures canopy/roofs too, so keep the building pads level and blend into it.
export function sampledElevation(x:number,z:number){
  const {width:w,depth:d,step,samples:s}=survey
  const u=clamp((x-survey.x)/step,0,w-1.00001),v=clamp((z-survey.z)/step,0,d-1.00001)
  const i=Math.floor(u),j=Math.floor(v),k=j*w+i
  return lerp(lerp(s[k],s[k+1],u-i),lerp(s[k+w],s[k+w+1],u-i),v-j)
}
const ref=24
function surveyed(x:number,z:number){
  const h=sampledElevation(x,z)-ref
  return max(0,h)*smooth(h/16)
}
export const pathsOnHill=new Set([138576175,587423837])
const trail:Point[]=[...(features.roads.find(r=>r.id===138576175)!.p as Point[])].reverse()
trail.push([sites.ridge.x,sites.ridge.z])
export const walk=trail
export const accum=[0]
for(let j=1;j<trail.length;j++)accum.push(accum[j-1]+distance(trail[j],trail[j-1]))
export const trailLength=accum[accum.length-1]
export const treadCount=719
export const interval=trailLength/treadCount
export function alongWalk(s:number){
  s=clamp(s,0,trailLength)
  let j=1
  while(accum[j]<s)j++
  const t=(s-accum[j-1])/(accum[j]-accum[j-1])
  return line(trail[j-1],trail[j],t)
}
// Smooth the 30 m measurements in path distance, then interpolate individual
// risers. The exact position/height of each stair is a reconstruction.
const firstLevel=9.62+westBench,lastLevel=surveyed(sites.ridge.x,sites.ridge.z)+westBench
const profile:number[]=[]
for(let j=0;j<=treadCount;j++){
  const t=j/treadCount
  let avg=0
  for(let i=-6;i<=6;i++){
    const q=alongWalk(t*trailLength+i*5)
    avg+=(surveyed(...q)+westBench)*(7-abs(i))
  }
  avg/=49
  const linear=lerp(firstLevel,lastLevel,t)
  const ideal=lerp(linear,avg,.36*smooth(t*6)*smooth((1-t)*6))
  const left=treadCount-j
  profile.push(j===0?firstLevel:clamp(ideal,max(profile[j-1]+.073,lastLevel-left*.219),min(profile[j-1]+.219,lastLevel-left*.073)))
}
export const riserHeight=(i:number)=>profile[clamp(i,0,treadCount)]
export function onWalk(x:number,z:number){
  if(x<67||x>158||z> -701||z< -1018)return null
  let d=20*20,s=0
  for(let i=1;i<trail.length;i++){
    const a=trail[i-1],b=trail[i]
    if(abs(x-a[0])>43||abs(z-a[1])>55)continue
    const t=nearestAlong(x,z,a,b)
    const dd=(x-lerp(a[0],b[0],t))**2+(z-lerp(a[1],b[1],t))**2
    if(dd<d){d=dd;s=lerp(accum[i-1],accum[i],t)}
  }
  if(d>=400)return null
  const q=clamp(s/interval,0,treadCount),i=Math.floor(q)
  return {d:Math.sqrt(d),s,i,h:lerp(riserHeight(i),riserHeight(i+1),q-i)}
}
const qinLevel=168-ref+westBench
function unclipped(x:number,z:number){
  const u=-z
  const datum=padY(x,z)
  if(u<557)return datum
  // A gently rising garden behind the library. The verge blends back to
  // the neighbouring laboratory pads on both sides.
  const hill=smooth((u-599)/88)*smooth((x+59)/34)*smooth((116-x)/36)
  const slope=hill*(5.46+1.04*Math.cos((x+u*.14)/28))
  const west=smooth((x+59)/109)
  const north=smooth((x-86)/85)
  const lip=lerp(798,lerp(665,624,north),west)
  const ramp=smooth((u-lip)/lerp(97,146,west))
  let h=lerp(slope,surveyed(x,z),ramp)
  if(u>596&&u<646&&x>82&&x<116)h*=1-smooth((x-82)/8)*smooth((646-u)/10)
  // The tea slopes rise just behind the upper residences.
  const tea=smooth((x-309)/54)*smooth((811-x)/111)*smooth((u-565)/96)
  h=datum+lerp(h,surveyed(x,z),tea)
  if(u>700){
    const t=onWalk(x,z)
    if(t)h=lerp(t.h,h,smooth((t.d-2.4)/15.7))
    const q=hypot(x-sites.qin.x,z-sites.qin.z)
    if(q<61)h=lerp(qinLevel,h,smooth((q-10.21)/50.79))
    const a=clearings[0],b=clearings[1]
    const top=hypot(x-a.x,z-a.z),look=hypot(x-b.x,z-b.z)
    // Blend the smoothed radar surface into the summit reported at
    // about 156 m. Avoid a discontinuity at the horizon mesh.
    if(top<56)h=lerp(156-ref+westBench,h,smooth((top-10.9)/45.1))
    // Keep the step-free platform rim while letting the southeast slope
    // drop away from the sight line toward the library and the track.
    if(look<39){
      const rim=Math.max(abs(x-b.x)-11.05,abs(z-b.z)-7.62)
      const lip=Math.min(h,qinLevel-.397*Math.max(z-b.z-7.62,0))
      const bank=lerp(qinLevel,lip,smooth(rim/9.5))
      h=lerp(bank,h,smooth((look-26)/13))
    }
  }
  return embankment(x,z,gardenContour(x,z,h))
}
// A shared triangulation keeps shoes, car tyres, roadside details and asphalt
// in contact with one surface. A finer grid follows the narrow stairway.
// Refine only the switchbacks, fork and stair approach. All seams lie
// on the outer grid. Both the road triangulator and the soil use this list.
export const hillPatches:[number,number,number,number][]=[
  [-402,-96,-948,-684],[-36,66,-756,-684],[66,162,-1008,-684],[-36,114,-684,-612]
]
export function finePatch(x:number,z:number){
  for(const [x0,x1,z0,z1] of hillPatches)
    if(x>=x0&&x<x1&&z>=z0&&z<z1)return true
  return false
}
export const bankPatch=(x:number,z:number)=>x>=-42&&x<24&&z>=-612&&z< -567
export function gardenCell(x:number,z:number){
  const size=bankPatch(x,z)?.75:finePatch(x,z)?1.5:z>=benchSeam?3:6
  return {x:size*Math.floor(x/size),z:size*Math.floor(z/size),size}
}
const points=new Map<number,number>()
export function gridAltitude(x:number,z:number):number{
  if(z> -556)return padY(x,z)
  // Odd vertices on a shared edge must follow the coarsest neighbour.
  // Otherwise a tiny visible crack opens along the lip above the road.
  if(z<=-612&&(x%6||z%6)){
    const grain=(a:number,b:number)=>finePatch(a,b)?1.5:b<benchSeam?6:3
    const g=Math.max(grain(x,z),grain(x-.1,z),grain(x,z-.1),grain(x-.1,z-.1))
    if(x%g&&z%g===0){
      const a=g*Math.floor(x/g)
      return lerp(gridAltitude(a,z),gridAltitude(a+g,z),(x-a)/g)
    }
    if(z%g&&x%g===0){
      const b=g*Math.floor(z/g)
      return lerp(gridAltitude(x,b),gridAltitude(x,b+g),(z-b)/g)
    }
  }
  const key=x*16384+z
  const known=points.get(key)
  if(known!==undefined)return known
  // A sub-metre patch keeps the waterline and the stone approaches on the
  // correct side of the terrain. Interpolate perimeter vertices along the
  // 3 m outer edges, so the two meshes agree even on a steep bank.
  if((x===-42||x===24)&&z>=-612&&z<=-567&&z%3){
    const v=Math.floor(z/3)*3
    return lerp(gridAltitude(x,v),gridAltitude(x,v+3),(z-v)/3)
  }
  if((z===-612||z===-567)&&x>=-42&&x<=24&&x%3){
    const u=Math.floor(x/3)*3
    return lerp(gridAltitude(u,z),gridAltitude(u+3,z),(x-u)/3)
  }
  const h=gardenY(x,z)
  points.set(key,h);return h
}
export function drape(x:number,z:number):number{
  if(z>=-552)return padY(x,z)
  const {x:a,z:b,size:w}=gardenCell(x,z)
  const u=(x-a)/w,v=(z-b)/w
  const near=gridAltitude(a,b),far=gridAltitude(a+w,b+w)
  return u>v?(1-u)*near+v*far+(u-v)*gridAltitude(a+w,b):(1-v)*near+u*far+(v-u)*gridAltitude(a,b+w)
}
export function landscapeY(x:number,z:number){
  if(z>=-552)return padY(x,z)
  return unclipped(x,z)
}
import {courtStep} from './buildings/westCourts'
export function groundY(x:number,z:number){
  if(z>=-552){
    const h=cherryHeight(x,z)||padY(x,z)
    return z< -397&&z> -462&&x>453&&x<502?Math.max(h,courtStep(x,z)):h
  }
  const t=onWalk(x,z)
  if(t&&t.d<=1.24)return riserHeight(t.i)+.075
  return Math.max(0,drape(x,z),parkDeck(x,z))
}
// Remove the soil under steps so that vertical faces are not z-fighting.
export function gardenY(x:number,z:number){
  const w=onWalk(x,z)
  return unclipped(x,z)-(w ? .229*smooth((2.93-w.d)/1.48) : 0)
}
function atSlope(x:number,z:number){return cherryHeight(x,z)||Math.max(drape(x,z),parkDeck(x,z))}
export function grade(x:number,z:number,yaw:number,length=1){
  if(!Number.isFinite(yaw))return 0
  const u=Math.sin(yaw)*length,v=-Math.cos(yaw)*length
  return Math.atan((atSlope(x+u,z+v)-atSlope(x-u,z-v))/(length*2))
}
export function backdropY(x:number,z:number){
  const m=surveyed(x,z)
  // Beyond the playable zone, retain the measured Hangzhou skyline and west hills.
  const west=smooth((-z-548)/293),south=smooth((-x-505)/232),north=smooth((x-905)/250)
  const urban=max(smooth((z-196)/350)*.62,north*.55)
  const coast=smooth((-z-655)/370)
  return max(0,m)*max(west,urban,south*(.67+.33*coast))+westBench*max(west,.78*coast*south)
}
