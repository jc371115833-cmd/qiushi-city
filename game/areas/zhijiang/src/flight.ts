import {aerialView} from '../../../engine/scene/arrival'
import {bounds,clamp,type Point} from './campus'

const overhead=aerialView({...bounds,x:0,z:0,size:600})
const minPitch=-1.54,maxPitch=-.31,minDistance=86
export type FlightFrame=Point&{yaw:number,pitch:number,distance:number}

/** The focus can be over water or roofs. Only the avatar needs passable ground.
 * Copy the framing, never movement velocity or other fields from a saved game. */
export function flightFrame(frame?:FlightFrame):FlightFrame|undefined{
  if(!frame)return
  const {x,z,yaw,pitch,distance}=frame
  if(![x,z,yaw,pitch,distance].every(Number.isFinite)||
    x<overhead.left||x>overhead.right||z<overhead.top||z>overhead.bottom||
    pitch<minPitch||pitch>maxPitch||distance<minDistance||distance>overhead.max)return
  return {x,z,yaw,pitch,distance}
}

/** Aerial framing belongs to the camera, never to the actor's collision
 * position or the route counter. The walking heading survives the flight. */
export class Flight{
  x:number
  z:number
  yaw=overhead.yaw
  pitch=overhead.pitch
  distance=128
  private vx=0
  private vz=0
  constructor(point:Point){
    this.x=point.x;this.z=point.z
  }
  turn(dx:number,dy:number){
    this.yaw+=dx
    this.pitch=clamp(this.pitch-dy,minPitch,maxPitch)
  }
  zoom(factor:number){
    this.distance=clamp(this.distance*factor,minDistance,overhead.max)
  }
  clear(){this.vx=this.vz=0}
  move(dt:number,right:number,forward:number,fast:boolean){
    const s=Math.sin(this.yaw),c=Math.cos(this.yaw)
    const speed=(fast?175:78)/Math.max(1,Math.hypot(right,forward))
    const blend=1-Math.exp(-25*dt)
    this.vx+=((right*c+forward*s)*speed-this.vx)*blend
    this.vz+=((right*s-forward*c)*speed-this.vz)*blend
    if(this.vx**2+this.vz**2<.0016)this.clear()
    this.x=clamp(this.x+this.vx*dt,overhead.left,overhead.right)
    this.z=clamp(this.z+this.vz*dt,overhead.top,overhead.bottom)
  }
}
