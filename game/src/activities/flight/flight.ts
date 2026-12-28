import {clamp,cos,dist,ease,heading,lerp,PI,sin,smooth,wrap,type V3} from '../../math'
import type {Campus} from '../../world/campus'
import {LIMIT} from '../../world/places'
import {groundY} from '../../world/relief'
import {airspace} from './airspace'
import {frames,launch,exposures,type AirFrame} from './shots'

export type Pilot={forward:number,x:number,lift:number,fast:boolean}
type Pose=V3&{yaw:number,pitch:number,fov:number}
type Route={
  start:Pose,end:AirFrame,high:number,course:number,oldLight:number,
  lift:number,cruise:number,duration:number,elapsed:number
}

const climbTime=2.14
export const minPitch=-.38,maxPitch=1.556
const arc=(a:number,b:number,t:number)=>a+wrap(b-a)*t

/** The player is still standing at the lab. All pose, time and lens
 * changes live on this object, including during automatic transitions. */
export class Flight implements Pose{
  x=launch.x
  y=launch.y+.111
  z=launch.z
  yaw=frames[0].yaw
  pitch=frames[0].pitch
  fov=frames[0].fov
  private vx=0
  private vz=0
  private vy=0
  private age=0
  private returning=false
  private sinking=0
  private route:Route|null=null
  private field:ReturnType<typeof airspace>
  lean=0
  roll=0
  obstacle=0
  edge=0
  selected=0
  exposure=0
  chase=false
  constructor(world:Campus){this.field=airspace(world)}
  get launchProgress(){return clamp((this.landing?climbTime-this.sinking:this.age)/climbTime)}
  get landing(){return this.sinking>0}
  get landed(){return this.sinking>=climbTime}
  get homebound(){return this.returning}
  get rising(){return this.age<climbTime}
  get guided(){return !!this.route}
  get progress(){return this.route?this.route.elapsed/this.route.duration:0}
  get speed(){return Math.hypot(this.vx,this.vz)}
  get height(){return this.y-groundY(this.x,this.z)}
  get target(){return frames[this.selected]}
  get hour(){
    const r=this.route
    if(!r)return exposures[this.exposure].hour
    return lerp(exposures[r.oldLight].hour,exposures[r.end.exposure].hour,smooth(this.progress*1.76))
  }
  get weather(){return exposures[this.exposure].weather}
  get distance(){return Math.hypot(dist(this,this.target),this.y-this.target.y)}
  private frameFits(v:AirFrame){
    if(Math.hypot(dist(this,v),this.y-v.y)>v.radius)return false
    // Compare the two viewing rays. Near nadir the camera may rotate
    // freely about the vertical while keeping the subject in the centre.
    const d=dist(this,v.aim),pitch=Math.atan2(this.y-v.aim.y,d)
    const match=cos(heading(this,v.aim)-this.yaw)*cos(pitch)*cos(this.pitch)+sin(pitch)*sin(this.pitch)
    return match>cos(Math.min(.279,this.fov*PI/180*.29))&&this.fov>v.fov*.58
  }
  framed(){
    if(this.rising||this.guided||this.landing)return -1
    return frames.findIndex(v=>this.frameFits(v))
  }
  turn(yaw:number,pitch:number){
    if(this.rising||this.landing||!yaw&&!pitch)return
    this.interrupt()
    this.yaw=wrap(this.yaw+yaw)
    this.pitch=clamp(this.pitch+pitch,minPitch,maxPitch)
  }
  zoom(delta:number){
    if(this.rising||this.landing)return
    this.interrupt()
    this.fov=clamp(this.fov+delta,22,81)
  }
  relight(){
    if(this.rising||this.landing)return
    this.interrupt()
    this.exposure=(this.exposure+1)%exposures.length
  }
  private stop(){
    this.vx=this.vz=this.vy=0
    this.obstacle=this.edge=0
  }
  interrupt(){
    if(!this.route)return
    this.stop()
    this.route=null
    this.returning=false
  }
  home(){
    if(this.rising||this.landing)return
    this.guide(0)
    this.returning=true
  }
  guide(index=this.selected){
    if(this.rising||this.landing||!Number.isInteger(index)||!frames[index])return
    this.interrupt()
    const {x,y,z,yaw,pitch,fov}=this
    this.selected=index
    const end=this.target,d=dist(this,end)
    const high=d<.1?Math.max(y,end.y):Math.max(y,end.y,this.field.cruise(this,end))
    const lift=(high-y)/22,drop=(high-end.y)/18
    const cruise=clamp(d/52+.418,.715,32)
    this.route={start:{x,y,z,yaw,pitch,fov},end,high,course:d>39?heading(this,end):yaw,oldLight:this.exposure,
      lift,cruise,duration:lift+cruise+drop,elapsed:0}
    this.stop()
  }
  private follow(dt:number,r:Route){
    r.elapsed=Math.min(r.duration,r.elapsed+dt)
    const {start:a,end:b,high,course,lift,cruise,duration,elapsed:t}=r
    const v=smooth((t-lift)/cruise),pan=smooth(t/(duration*.357)),aim=smooth((t/duration-.457)/.543)
    this.x=lerp(a.x,b.x,v)
    this.z=lerp(a.z,b.z,v)
    const up=lift?smooth(t/lift):1
    const descend=high>b.y?smooth((t-lift-cruise)/(duration-lift-cruise)):0
    this.y=Math.max(this.field.floor(this.x,this.z),lerp(lerp(a.y,high,up),b.y,descend))
    this.yaw=arc(arc(a.yaw,course,pan),b.yaw,aim)
    this.pitch=lerp(lerp(a.pitch,.417,pan),b.pitch,aim)
    this.fov=lerp(lerp(a.fov,63,pan),b.fov,aim)
    if(t>=duration*.37)this.exposure=b.exposure
    if(t>=duration){
      this.route=null
      if(this.returning)this.sinking=.0001
      this.yaw=b.yaw
      this.stop()
    }
  }
  step(dt:number,stick:Pilot){
    if(!(dt>0))return
    // Substeps bound lateral displacement even when a phone skips frames.
    for(let left=Math.min(dt,.152);left>1e-7;){
      const t=Math.min(1/60,left)
      this.fly(t,stick)
      left-=t
    }
  }
  private fly(dt:number,c:Pilot){
    const previous=this.age
    this.age+=dt
    if(this.landing)this.sinking+=dt
    if(previous<climbTime||this.landing){
      this.y=lerp(launch.y+.111,frames[0].y,smooth((this.launchProgress-.116)/.884))
      return
    }
    if(c.x||c.forward||c.lift)this.interrupt()
    if(this.route){
      const x=this.x,z=this.z
      this.follow(dt,this.route)
      if(this.route){
        this.vx=(this.x-x)/dt
        this.vz=(this.z-z)/dt
      }
    }else{
      const speed=(c.fast?32.4:13.6)/Math.max(1,Math.hypot(c.forward,c.x))
      const accel=(!c.forward&&!c.x)?7.5:3.19
      this.vx=ease(this.vx,(c.forward*sin(this.yaw)+c.x*cos(this.yaw))*speed,accel,dt)
      this.vz=ease(this.vz,(-c.forward*cos(this.yaw)+c.x*sin(this.yaw))*speed,accel,dt)
      this.vy=ease(this.vy,c.lift*(c.fast?18.37:10.23),c.lift?4.42:8.6,dt)
      const x=this.x+this.vx*dt,z=this.z+this.vz*dt
      this.x=clamp(x,LIMIT.left+5,LIMIT.right-5)
      this.z=clamp(z,LIMIT.back+5,LIMIT.front-5)
      this.edge=Math.max(0,this.edge-dt)
      if(this.x!==x||this.z!==z){
        if(this.x!==x)this.vx=0
        if(this.z!==z)this.vz=0
        this.edge=.968
      }
      const floor=this.field.floor(this.x,this.z),ceiling=Math.max(151,floor+72)
      this.obstacle=Math.max(0,this.obstacle-dt)
      const y=this.y+this.vy*dt
      // Descend gradually if the pilot takes over above the local height cap.
      this.y=clamp(y,floor,Math.max(ceiling,this.y-6*dt))
      if(this.y!==y){
        if(y<floor-.0001)this.obstacle=.886
        else if(y>ceiling&&c.lift>0)this.edge=.86
        this.vy=0
      }
    }
    this.lean=ease(this.lean,clamp((this.vx*sin(this.yaw)-this.vz*cos(this.yaw))*.011,-.28,.28),5.3,dt)
    this.roll=ease(this.roll,clamp((this.vx*cos(this.yaw)+this.vz*sin(this.yaw))*.014,-.37,.37),6.2,dt)
  }
}
