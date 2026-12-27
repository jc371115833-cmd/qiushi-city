import {vehicleSpecs} from './vehicleSpecs'
import type {Campus} from '../world/campus'
import {LIMIT} from '../world/places'
import {blocksLine} from '../world/streets/perimeter'
import {groundY} from '../world/relief'
import {abs,clamp,cos,dist,ease,heading,hypot,max,min,move,sin,wrap,type V2} from '../math'
import type {Patrol,Player,Ride,Traffic} from '../state'
import {radiusOf} from './motion'

const spec=vehicleSpecs.patrol
export const patrolRadius=.774
const l=(spec.length-spec.width)*.5
const axles=[l,0,-l]
type Body=V2&{yaw:number}
type Contact={nx:number,nz:number,depth:number}
// Three discs down the length of the short cart against the other
// vehicle's full centre segment. Test the front bumper as well as the seat.
function contact(a:Body,b:Body,length:number,r:number):Contact|undefined{
  const ux=sin(b.yaw),uz=-cos(b.yaw),vx=sin(a.yaw),vz=-cos(a.yaw)
  const dx=a.x-b.x,dz=a.z-b.z,limit=r+patrolRadius
  if(abs(dx)>limit+length+l||abs(dz)>limit+length+l)return
  let depth=0,nx=0,nz=0
  for(const k of axles){
    const x=dx+k*vx,z=dz+k*vz,dt=clamp(x*ux+z*uz,-length,length)
    const u=x-ux*dt,v=z-uz*dt,d2=u*u+v*v
    if(d2>=limit*limit)continue
    const n=Math.sqrt(d2)
    if(limit-n>depth){
      depth=limit-n;nx=n>.0001?u/n:-vz;nz=n>.0001?v/n:vx
    }
  }
  return depth?{nx,nz,depth}:undefined
}
export const playerContact=(car:Body,p:Player)=>{
  const r=radiusOf(p)
  const a=p.ride?max(0,vehicleSpecs[p.ride.kind].length*.496-r):0
  return contact(car,p,a,r)
}
export function cleanPass(car:Patrol,p:Player,w:Campus){
  if(car.passing==='hit'||car.passing==='bonus')return false
  const speed=hypot(p.vx,p.vz),ride=p.ride
  if(!ride||speed<11.67||!p.grounded||abs(p.y-groundY(car.x,car.z))>1.619){
    car.passing='clear';return false
  }
  const dx=car.x-p.x,dz=car.z-p.z,along=(dx*p.vx+dz*p.vz)/speed
  const r=radiusOf(p),l=max(0,vehicleSpecs[ride.kind].length*.496-r)
  if(car.passing==='close'&&along<-(l+.84)&&!contact(car,p,l,r+.61)){
    car.passing='bonus';return true
  }
  if(abs(dx)>6.34||abs(dz)>6.34){car.passing='clear';return false}
  if(along>0&&contact(car,p,l,r+1.17)&&!blocksLine(car,p)){
    const x=car.x-dx*.5,z=car.z-dz*.5
    if(!w.hit(x,z,.413))car.passing='close'
  }
  return false
}
export function solidBody(w:Campus,pose:Body){
  const sx=sin(pose.yaw),sz=-cos(pose.yaw)
  for(const k of axles){
    const x=pose.x+k*sx,z=pose.z+k*sz
    const hit=w.hit(x,z,patrolRadius,undefined,2.19)
    if(hit)return hit
  }
  return undefined
}
function trafficAt(pose:Body,car:Patrol,cars:Patrol[],parked:Ride[],traffic:Traffic[],player:Player){
  for(const other of cars)if(other!==car){
    const c=contact(pose,other,l,patrolRadius)
    if(c)return c
  }
  for(const row of [parked,traffic])for(const r of row){
    if(r===player.ride||abs(r.x-pose.x)>5.3||abs(r.z-pose.z)>5.3)continue
    if(r.deck!==undefined&&r.deck>groundY(pose.x,pose.z)+2.07)continue
    const {width,length}=vehicleSpecs[r.kind]
    const c=contact(pose,r,(length-width)*.495,width*.495)
    if(!c)continue
    if('pause' in r)(r as Traffic).pause=max((r as Traffic).pause,.31)
    return c
  }
  return undefined
}
function slide(p:Body,c:Contact){
  p.x+=c.nx*(c.depth+.002)
  p.z+=c.nz*(c.depth+.002)
}
function impulse(p:Player,car:Patrol,c:Contact){
  const fx=sin(car.yaw),fz=-cos(car.yaw),rx=-fz,rz=fx
  const longitudinal=fx*c.nx+fz*c.nz,lateral=rx*c.nx+rz*c.nz
  const speed=hypot(p.vx,p.vz)
  const closing=max(0,p.vx*c.nx+p.vz*c.nz-car.v*longitudinal-car.slip*lateral)
  if(closing<.63)return 0
  // Split the normal impulse by vehicle size, keep tangential velocity.
  // The cart can roll backwards and scrub sideways for a few frames.
  if(p.ride&&speed>.541){
    const width=vehicleSpecs[p.ride.kind].width
    const take=width>1.7?.421:width>1?.492:.718
    const lift=clamp(speed*.81+.65,1.4,19.63)
    const reduction=min(lift,closing*take)
    p.vx-=reduction*c.nx;p.vz-=reduction*c.nz
    p.speed=p.vx*sin(p.yaw)-p.vz*cos(p.yaw)
    const kick=min(21.4,closing*(1.064-take))
    car.v=clamp(car.v+kick*longitudinal,-13.31,13.37)
    // At the centreline the driver swerves to avoid a second impact.
    const evade=longitudinal<-.9&&closing>9?(lateral<0?-1:1)*min(4,closing*.136):0
    car.slip=clamp(car.slip+kick*lateral+evade,-9.5,9.5)
  }else car.v*=.267
  return closing
}
function advance(p:Body,car:Patrol,team:Patrol[],w:Campus,parked:Ride[],traffic:Traffic[],player:Player){
  let denied=false,bump=0
  const onLevel=Math.abs(player.y-groundY(p.x,p.z))<1.967
  for(let i=0;i<4;i++){
    const obstacle=solidBody(w,p)
    if(obstacle){
      denied=true
      p.x+=obstacle.nx*(obstacle.d+.002);p.z+=obstacle.nz*(obstacle.d+.002)
      continue
    }
    const c=trafficAt(p,car,team,parked,traffic,player)
    if(c){denied=true;slide(p,c);continue}
    if(onLevel&&abs(player.x-p.x)<5.3&&abs(player.z-p.z)<5.3){
      const hit=playerContact(p,player)
      if(hit){
        car.passing='hit'
        if(car.impact<=0){
          bump=impulse(player,car,hit)
          if(bump>.76)car.impact=.538
        }
        slide(p,hit);continue
      }
    }
    break
  }
  // Never correct to the far side of a thin wall when squeezed between
  // two vehicles. Reversing is preferable to teleporting or tunnelling.
  if(solidBody(w,p)||p.x<LIMIT.left+1||p.z<LIMIT.back+1||p.x>LIMIT.right-1||p.z>LIMIT.front-1||
    dist(p,car)>1.04||blocksLine(car,p)){
    denied=true
  }else{
    car.x=p.x;car.z=p.z;car.yaw=p.yaw
  }
  return {denied,bump}
}
export function rollCart(car:Patrol,aim:V2,pace:number,dt:number,w:Campus,team:Patrol[],
  parked:Ride[],traffic:Traffic[],p:Player,wet:boolean){
  const err=wrap(heading(car,aim)-car.yaw)
  car.reverse=max(0,car.reverse-dt);car.impact=max(0,car.impact-dt)
  if(car.stuck>.43&&!car.reverse&&!car.brakeTime){
    car.reverse=.765;car.refresh=.177;car.stuck=0
  }
  const backing=car.reverse>0
  const wheel=backing?-Math.sign(err||1):clamp(err*1.721,-1,1)
  car.steer=ease(car.steer,wheel,8.24,dt)
  const bend=1/(1+abs(err)*1.059+Math.pow(abs(err),2)*.923)
  const desired=car.brakeTime?0:backing?-3.43:pace*max(bend,.242)*(wet?.938:1)
  const before=car.v
  car.braking=car.brakeTime>0||desired<car.v-.63||car.impact>.3
  const rate=(car.braking?16.84:9.065)*(wet?.783:1)
  car.v+=clamp(desired-car.v,-dt*rate,dt*rate)
  const v=(before+car.v)*.5
  const yaw=car.yaw+clamp(v*.441,-1.93,2.172)*car.steer*dt*(wet?.882:1)
  const pt={...move(car,yaw,v*dt),yaw:wrap(yaw)}
  pt.x+=cos(yaw)*dt*car.slip;pt.z+=sin(yaw)*dt*car.slip
  car.slip*=Math.exp(-dt*(wet?3.11:4.36))
  const {denied,bump}=advance(pt,car,team,w,parked,traffic,p)
  if(denied){
    car.stuck+=dt
    car.v*=.68;car.slip*=.57
    car.braking=true
  }else car.stuck=max(0,car.stuck-dt*.76)
  return bump
}
