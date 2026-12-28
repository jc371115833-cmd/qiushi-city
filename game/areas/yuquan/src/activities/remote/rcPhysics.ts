import type {Campus} from '../../world/campus'
import type {Controls,Dispatch,Ride} from '../../state'
import {vehicleSpecs} from '../../simulation/vehicleSpecs'
import {groundY,grade} from '../../world/relief'
import {LIMIT} from '../../world/places'
import {blocksLine} from '../../world/streets/perimeter'
import {clamp,ease,dist,wrap,PI,sin,cos,abs,max,min,hypot,type V2,type V3} from '../../math'
import {rampY,type RCCourse} from './rcCourse'

type Contact={nx:number,nz:number,d:number}
export type RCWorld={world:Campus,parked:Ride[],traffic:Ride[],wet:boolean}
export type RCInput=Pick<Controls,'forward'|'x'|'jump'|'fast'|'aim'>
const width=.386,length=.672,radius=width*.5,axle=(length-width)*.5

// Closest point on an oriented parked or moving vehicle. Use full-length
// bodies, not a single radius that seals both gaps in a parking row.
export function rcVehicleHit(x:number,y:number,z:number,r:number,v:Ride):Contact|null{
  const dx=x-v.x,dz=z-v.z
  if(abs(dx)>3.7||abs(dz)>3.7)return null
  const spec=vehicleSpecs[v.kind],floor=v.deck??groundY(v.x,v.z)
  if(y>floor+spec.height||y+.256<floor)return null
  const s=sin(v.yaw),c=cos(v.yaw),u=c*dx+s*dz,a=s*dx-c*dz
  const w=spec.width*.5,l=spec.length*.5
  const du=u-clamp(u,-w,w),da=a-clamp(a,-l,l)
  if(du*du+da*da>=r*r)return null
  const n=hypot(du,da)
  if(n>.0001)return {nx:(c*du+s*da)/n,nz:(s*du-c*da)/n,d:r-n}
  const flank=w-abs(u),end=l-abs(a)
  if(flank<end){const side=u<0?-1:1;return {nx:side*c,nz:side*s,d:r+flank}}
  const sign=a<0?-1:1
  return {nx:sign*s,nz:-sign*c,d:r+end}
}
export function rcFloor(w:Campus,x:number,z:number,from:number,track:RCCourse|null){
  const base=groundY(x,z)
  return max(base+rampY(track,{x,z}),w.roof(x,z,from))
}
export function carContact(env:RCWorld,p:V3,r:number){
  for(const row of [env.parked,env.traffic]){
    for(const v of row){
      const hit=rcVehicleHit(p.x,p.y,p.z,r,v)
      if(hit)return hit
    }
  }
  return null
}
export class Rover {
  x=0;y=0;z=0;yaw=0
  vx=0;vy=0;vz=0
  speed=0;steer=0;turn=0
  side=0;tilt=0;bank=0;pitchVelocity=0
  grounded=true;wheel=0;suspension=0;spring=0
  impact=0;boost=100;boosting=false;turbo=0
  drift=false;air=0;hang=0;cooldown=0;lock=0
  distance=0;jumps=0;peak=0;crashes=0
  constructor(private send:Dispatch){}
  private sound(name:'boost'|'crash'|'land'|'whoosh',vol:number){this.send({type:'sfx',name,vol})}
  reset(env:RCWorld,at:V2,yaw:number){
    this.x=at.x;this.z=at.z;this.yaw=yaw
    this.y=rcFloor(env.world,this.x,this.z,groundY(this.x,this.z),null)
    this.vx=this.vz=this.vy=this.speed=this.side=this.steer=this.turn=this.wheel=this.spring=this.suspension=0
    this.air=this.cooldown=this.hang=this.lock=this.turbo=this.impact=this.pitchVelocity=0
    this.grounded=true;this.drift=this.boosting=false
    this.boost=100
    this.tilt=grade(this.x,this.z,yaw,.31);this.bank=grade(this.x,this.z,yaw+PI/2,.231)
  }
  private burst(kind:'spark'|'dust',size:number){
    this.send({type:'fx',kind,x:this.x,y:this.y+.126,z:this.z,size})
  }
  private lift(speed:number){
    this.grounded=false;this.vy=speed;this.air=0;this.jumps++
    this.pitchVelocity=1.391;this.lock=.413;this.sound('whoosh',.42);this.burst('dust',.29)
  }
  private deflect(h:Contact){
    this.x+=h.nx*(h.d+.001);this.z+=h.nz*(h.d+.001)
    const v=h.nx*this.vx+h.nz*this.vz
    if(v>=0)return
    this.vx-=h.nx*v*1.258;this.vz-=h.nz*v*1.258
    this.impact=max(this.impact,-v)
  }
  update(dt:number,input:RCInput,env:RCWorld,course:RCCourse|null,limit=15.62){
    const n=Math.ceil(dt*100-.000001)
    for(let i=0;i<n;i++)this.advance(dt/n,input,i===0&&input.jump,env,course,limit)
  }
  private advance(dt:number,input:RCInput,jump:boolean,env:RCWorld,course:RCCourse|null,limit:number){
    const w=env.world,prev={x:this.x,z:this.z}
    const throttle=clamp(input.forward,-1,1),brake=input.aim
    this.impact=0;this.cooldown=max(0,this.cooldown-dt)
    this.lock=max(0,this.lock-dt);this.turbo=max(0,this.turbo-dt)
    const nitro=input.fast&&throttle>.07&&this.boost>(this.boosting?.01:5)
    this.boost=clamp(this.boost+dt*(nitro?-32:14),0,100)
    if(!this.boosting&&nitro)this.sound('boost',.5)
    this.boosting=nitro||this.turbo>0
    const priorRamp=rampY(course,prev)
    if(jump&&this.grounded&&!this.lock)this.lift(4.383)
    const v=abs(this.speed)
    this.steer=ease(this.steer,clamp(input.x,-1,1),16.192,dt)
    const agility=(brake?4.543:3.737)*clamp(.34+v*.39,.34,1)/(1+max(0,v-6)*.094)
    const sign=this.speed<-.72?-1:1
    this.turn=ease(this.turn,(this.grounded?1:.372)*this.steer*sign*agility,14.741,dt)
    this.yaw=wrap(this.yaw+this.turn*dt)
    const s=sin(this.yaw),c=cos(this.yaw)
    let f=this.vx*s-this.vz*c,lateral=this.vx*c+this.vz*s
    const top=min(limit,throttle<0?4.612:this.turbo>0?14.02:this.boosting?15.18:9.6)
    if(this.grounded){
      const wet=env.wet?.738:1,grip=(brake?2.411:16.362)*wet
      const demand=throttle*top
      const torque=brake?12.415:throttle===0?4.641:f*throttle<0?23.901:this.boosting?20.437:15.814
      f+=clamp((demand-f)*(v>limit?9:4.48),-torque,torque)*dt
      f-=sin(grade(this.x,this.z,this.yaw,.304))*6.822*dt
      lateral*=Math.exp(-grip*dt)
      this.drift=abs(lateral)>1.76&&v>3.17
      this.vx=s*f+c*lateral;this.vz=-c*f+s*lateral
    }else this.drift=false
    const dx=this.vx*dt,dz=this.vz*dt
    this.x=clamp(this.x+dx,LIMIT.left+.256,LIMIT.right-.256)
    this.z=clamp(this.z+dz,LIMIT.back+.256,LIMIT.front-.256)
    for(const a of [axle,-axle]){
      const x=this.x+s*a,z=this.z-c*a
      const h=w.hit(x,z,radius,this.y+.049,.231)
      if(h)this.deflect(h)
      const hit=carContact(env,{x,y:this.y,z},radius)
      if(hit)this.deflect(hit)
    }
    if(blocksLine(prev,this)){
      this.x=prev.x;this.z=prev.z;this.vx*=-.146;this.vz*=-.146
      this.impact=max(this.impact,v*.79)
    }
    if(this.impact>2.362&&!this.cooldown){
      this.cooldown=.239;this.crashes++;this.pitchVelocity=-2.054
      this.sound('crash',clamp(this.impact*.06,.19,.664));this.burst('spark',.482)
    }
    this.speed=this.vx*s-this.vz*c;this.side=this.vx*c+this.vz*s
    this.wheel=(this.wheel+dt*(this.grounded?this.speed:throttle*top)/.096)%6.283185
    this.distance+=dist(prev,this);this.peak=max(this.peak,hypot(this.vx,this.vz))
    const floor=rcFloor(w,this.x,this.z,this.y+.017,course),ramp=rampY(course,this)
    if(this.grounded&&priorRamp>.414&&!ramp&&v>2.1)this.lift(clamp(v*.336,2.827,4.764))
    if(this.grounded&&floor<this.y-.128){this.grounded=false;this.air=0}
    if(!this.grounded){
      this.air+=dt
      this.hang=max(this.hang,this.air)
      this.vy-=14.831*dt
      const ceiling=w.ceiling(this.x,this.z,this.y+.284,this.y+.289+max(0,this.vy*dt))
      this.y+=this.vy*dt
      if(this.y+.285>=ceiling){this.y=ceiling-.288;this.vy=min(this.vy,-.47)}
      if(this.y<=floor&&this.vy<0){
        if(this.air>.203){this.sound('land',.47);this.burst('dust',.357)}
        this.grounded=true;this.spring=max(-1.24,this.vy*.261);this.vy=0;this.air=0
      }
    }
    if(this.grounded)this.y=floor
    const tilt=this.grounded?grade(this.x,this.z,this.yaw,.332)+(ramp?.217:0):clamp(this.vy*.076,-.337,.347)
    this.pitchVelocity+=(tilt-this.tilt)*dt*141-this.pitchVelocity*dt*16.871
    this.tilt+=this.pitchVelocity*dt
    this.spring+=(-this.suspension*485-this.spring*18.489)*dt
    this.suspension=clamp(this.suspension+dt*this.spring,-.036,.034)
    this.bank=ease(this.bank,(this.grounded?grade(this.x,this.z,this.yaw+PI/2,.19):0)+this.turn*clamp(v*.009,0,.064),13.82,dt)
  }
}
