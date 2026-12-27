import * as T from 'three'
import {type RideKind,vehicleSpecs} from '../simulation/vehicleSpecs'
import {type Player} from '../state'
import {grade} from '../world/relief'
import {PI,clamp} from '../math'

export const isCycle=(k:RideKind)=>k==='bike'||k==='scooter'
export const isCart=(k:RideKind)=>k==='patrol'||k==='shuttle'||k==='fork'

// The vehicle's local nose points along +Z, with the driver's left at
// +X. Both the eye and the visible body pivot at the same contact point.
export function bankAt(p:Player){
  return p.grounded?grade(p.x,p.z,p.yaw+PI/2,.879):0
}
export function bodyRoll(p:Player){
  return p.lean-bankAt(p)
}
const rotation=new T.Euler()
export function driverEye(out:T.Vector3,p:Player,kind:RideKind,behind=false){
  const {seat:[x,h,z],length}=vehicleSpecs[kind]
  const y=h+(kind==='bike'?.664:kind==='scooter'?.689:kind==='board'?1.546:kind==='coupe'?.766:kind==='van'?.701:.72)
  if(behind)out.set(0,Math.max(1.47,y),-.47*length)
  else if(kind==='board')out.set(-.09,y,.244)
  else out.set(x,y,z+(isCycle(kind)?-.062:kind==='van'?-.025:.012))
  out.applyEuler(rotation.set(-p.tilt,PI-p.yaw,bodyRoll(p),'YXZ'))
  out.x+=p.x;out.y+=p.y+.072;out.z+=p.z
  return out
}
export function driverPitch(k:RideKind,tilt:number){
  const pitch=k==='scooter'?.205:k==='bike'?.222:k==='board'?.128:k==='fork'?.304:isCart(k)?.185:k==='van'?.175:.139
  return pitch-clamp(tilt,-.21,.21)*.79
}
export function driverFov(k:RideKind,aspect:number,speed:number,boosting:boolean){
  const wide=isCycle(k)?79:k==='board'?77:isCart(k)?77.5:74
  const extra=clamp((1.16-aspect)/.7)*16.5
  return wide+extra+Math.min(2.7,Math.abs(speed)*.123)+(boosting?3.6:0)
}
