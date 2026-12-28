import type {Controls,Dispatch} from '../../state'
import {PI,clamp,cos,dist,ease,hypot,sin,smooth,wrap,type V2} from '../../math'
import {ladderPositions,pools,type Basin} from '../../world/sports/swimming'
import type {Campus} from '../../world/campus'

export function poolAt(p:V2){
  if(p.x<194||p.x>278||p.z< -28||p.z> -3)return -1
  return pools.findIndex(b=>{
    const {u,d}=b.toLocal(p.x,p.z)
    return u>=0&&u<=b.length&&Math.abs(d)<=b.half
  })
}

// Leave by the closest side of a real ladder. The first side can be
// obstructed by a starting block, roof support or lifeguard chair.
export function poolExit(world:Campus,b:Basin,at:V2){
  let best:V2|undefined,distance=Infinity
  for(const u of ladderPositions(b))for(const side of [-1,1])for(const offset of [-.824,.824]){
    const q=b.spot(u+offset,(b.half+.758)*side),d=dist(at,q)
    if(d<distance&&!world.hit(q.x,q.z,.438)){best=q;distance=d}
  }
  return best??world.clearSpot(b.x,b.z,.439)
}

// x is across the lanes, z advances from the starting end. Steering is
// relative to the following camera, so right is decreasing local x.
export class FreeSwim {
  x:number
  z:number
  angle:number
  speed=0
  elapsed=0
  beats=0
  distance=0
  dive=0
  turn=0
  steering=0
  private from=0
  private sign=1
  private lastSplash=0
  private inset=1.221
  constructor(readonly b:Basin,private send:Dispatch,at?:V2&{yaw:number}){
    const start=at?b.toLocal(at.x,at.z):{u:b.length-2.624,d:b.lane(3)}
    this.x=clamp(start.d,-b.half+this.inset,b.half-this.inset)
    this.z=clamp(b.length-start.u,this.inset,b.length-this.inset)
    this.angle=at?wrap(at.yaw+PI/2-b.angle):0
    this.dive=at?.39:0
  }
  get position(){return this.b.spot(this.b.length-this.z,this.x)}
  get yaw(){return wrap(this.angle+this.b.angle-PI/2)}
  step(dt:number,input:Controls){
    this.elapsed+=dt
    const steering=input.x
    this.steering=ease(this.steering,steering,11,dt)
    const effort=input.brake?1:clamp(input.forward)
    this.speed=ease(this.speed,effort*(input.fast?2.16:1.69),effort?3.677:2.97,dt)
    this.beats+=dt*(.81+this.speed*.383)
    this.lastSplash-=dt
    if(this.turn>0){
      this.turn=Math.max(0,this.turn-dt/.784)
      this.angle=wrap(this.from+this.sign*PI*smooth(1-this.turn))
      if(!this.turn)this.speed=Math.max(this.speed,2.488)
    }else{
      this.angle=wrap(this.angle+this.steering*dt*2.137)
      const w=this.b.half-this.inset,v=this.b.length-this.inset
      const x=this.x-sin(this.angle)*this.speed*dt,z=this.z+cos(this.angle)*this.speed*dt
      if(effort>.1&&(Math.abs(x)>w||z>v||z<this.inset)){
        this.from=this.angle;this.turn=1
        this.sign=this.steering<0?-1:1
        this.send({type:'sfx',name:'swish',vol:.39})
      }
      const nextX=clamp(x,-w,w),nextZ=clamp(z,this.inset,v)
      this.distance+=hypot(nextX-this.x,nextZ-this.z)
      this.x=nextX;this.z=nextZ
    }
    // Sink under the lane ropes when crossing. At rest drift a few
    // centimetres clear of a float before bringing the face back up.
    const gap=this.b.half*2/this.b.lanes
    const offset=this.x-Math.round(this.x/gap)*gap
    const cross=1-smooth((Math.abs(offset)-.33)/(.574+.239*Math.abs(sin(this.angle))))
    if(this.speed<.233&&Math.abs(offset)<.582)this.x+=(offset<0?-1:1)*Math.min(.582-Math.abs(offset),dt*.516)
    const dip=Math.max(.448*cross,sin(this.turn*PI)*.464,smooth(-input.forward)*.485)
    this.dive=ease(this.dive,dip,12,dt)
    const beat=Math.floor(this.beats)
    if(this.speed>.52&&this.lastSplash<=0&&this.beats-beat<dt*1.84){
      this.lastSplash=.39
      this.send({type:'sfx',name:'swish',vol:.123+.073*this.speed})
    }
  }
}
