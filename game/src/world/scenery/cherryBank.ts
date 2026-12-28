import {clamp,heading,lerp,smooth,type Point} from '../../math'
import type {Campus} from '../campus'
import {cornerLamp} from '../buildings/researchCourt'
import {padY} from '../grades'
import {coordinateFrame} from '../shopFrame'

// Walk uphill from Zhiquan Road. Positive d is the bank on the right.
// Keep both surveyed junctions and the curve into the west gate approach.
export const cherryLane=515866862
export const cherryBend:Point[]=[[-203.977,-442.119],[-204.914,-483.611],[-205.031,-496.448],
  [-204.388,-503.148],[-202.836,-507.664],[-200.959,-510.845],[-199.214,-515.506]]
export const trailAxis=coordinateFrame([[-204.4,-382.5],[-203.8,-421.3]])
const f=trailAxis
export const lip=6.408,face=.529
export type Bank={side:number,start:number,end:number,back:number}
export const cherryBanks:Bank[]=[
  {side:1,start:7.184,end:43.492,back:11.579},
  {side:-1,start:7.715,end:32.223,back:16.715}
]
export const wallWeight=(b:Bank,u:number)=>smooth((u-b.start)/4.6)*smooth((b.end-u)/5.761)
// The wall terminates in a shallow walk-in ramp at each end. Back off the
// extra height where the base terrain is already rising towards the math wing.
export function plantingHeight(b:Bank,u:number,d:number,x:number,z:number){
  const base=padY(x,z)
  const wt=wallWeight(b,u)
  if(wt===0||d<lip||d>=b.back)return base
  const road=padY(...f.pt(u,0))
  const top=clamp(1.074-(base-road)*.76,.748,1.08)
  const rise=lerp(face-.028,top,smooth((d-lip)/2.71))
  return base+wt*rise*smooth((b.back-d)/(b.side>0?2.286:3.519))
}
export function cherryHeight(x:number,z:number){
  if(x< -222||x> -191||z< -427||z> -389)return 0
  const {u,d}=f.toLocal(x,z),b=cherryBanks[d>0?0:1],width=Math.abs(d)
  if(u<b.start||u>b.end||width<lip||width>b.back)return 0
  return plantingHeight(b,u,width,x,z)
}
export function inCherryGarden(x:number,z:number){
  if(x< -223||x> -191||z< -429||z> -387)return false
  const {u,d}=f.toLocal(x,z)
  return u>6&&u<(d>0?45:33.16)
}

// Mature, low-branching trees along the bank, then a second group of
// younger stems. Scale, fork angle and positions are estimates from photos.
const trunks=[
  [11.094,8.915,.875,.649],[17.373,8.451,1.064,1.513],[24.812,8.616,1.13,1.182],
  [31.711,8.796,.992,2.166],[39.218,9.262,.896,1.239],
  [11.78,-9.128,.702,-1.22],[19.37,-8.929,.814,-1.78],[26.581,-9.384,.768,-1.882],
  [14.71,-13.745,.95,.279],[23.585,-14.689,.877,3.338],
  // The crowns in the neighbouring island read as one stand from above.
  [13.273,-31.547,.893,-1.736],[17.521,-37.768,1.011,.374],[24.451,-33.51,.989,-1.397],
  [23.19,-42.267,1.057,1.624],[14.11,-47.463,.9,.576]
]
export const cherries=trunks.map(([u,d,scale,rot],i)=>({...f.spot(u,d),u,d,scale,rot,r:.303*scale,variant:i%3}))
export const gardenLamps=[...[9.628,16.947,24.368,31.78,39.154].map(u=>f.spot(u,4.66)),cornerLamp]
export const lanternY=3.619
export function underCherries(x:number,z:number){
  if(!inCherryGarden(x,z))return false
  const {u,d}=f.toLocal(x,z)
  return u>8&&u<(d>0?41.6:30.7)&&d> -14.85&&d<10.4
}

const stop=f.spot(9.63,-2.411)
export const cherryStop={name:'樱花林',zone:'邵科馆东侧 · 智泉路口',...stop,yaw:heading(stop,f.spot(25.733,4.46))}

export function bankSolids(world:Campus,populate:boolean){
  for(const b of cherryBanks){
    for(let j=0,n=Math.ceil(b.end-b.start);j<n;j++){
      const u=lerp(b.start,b.end,j/n),v=lerp(b.start,b.end,(j+1)/n)
      const height=.047+face*wallWeight(b,(u+v)*.5)
      if(height>.184)world.solid(f.box(u,v,b.side*(lip-.172),b.side*(lip+.137)),height,'樱花坡石坎')
    }
  }
  if(!populate)return
  for(const {x,z} of gardenLamps)world.post(x,z,.096,lanternY+.351,'庭灯')
  for(const {x,z,r,scale} of cherries)world.post(x,z,r,4.89*scale,'樱树')
}
