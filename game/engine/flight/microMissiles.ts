import {MathUtils,Vector3,type Camera,type Object3D} from 'three'
import type {Beacon,FlightHost,FlightSuit} from './flightSuit'

export const reloadSeconds=2.8
const lockSeconds=.25
const reach=145
const {clamp}=MathUtils
type Surface='ground'|'wall'|'beacon'
type Burst=(point:Vector3,from:Vector3,kind:Surface)=>void

// Two reusable projectiles, independent of the pilot's movement after launch.
// A short curved departure keeps the two trails apart in the helmet view.
export class MicroMissile{
  readonly start=new Vector3()
  readonly end=new Vector3()
  readonly point=new Vector3()
  readonly bow=new Vector3()
  private next=new Vector3()
  private previousEnd=new Vector3()
  private duration=1
  private target?:Beacon
  age=0
  active=false
  launch(port:Object3D,to:Vector3,side:number,yaw:number,boost:number,target?:Beacon){
    port.getWorldPosition(this.start)
    this.end.copy(to)
    this.point.copy(this.start)
    const length=this.start.distanceTo(to)
    const width=Math.min(3.6,length*.135)
    this.bow.set(side*Math.cos(yaw)*width,width*.87,side*Math.sin(yaw)*width)
    this.target=target
    this.duration=Math.max(.12,Math.min(1.54,.30*(1-boost)+length/135))
    this.age=0
    this.active=true
  }
  sample(t:number,out:Vector3){
    t=clamp(t,0,1)
    return out.lerpVectors(this.start,this.end,t).addScaledVector(this.bow,4*t*(1-t))
  }
  get trail(){return Math.min(.55,.17/this.duration)}
  advance(dt:number,contact:(point:Vector3)=>Surface|null,burst:Burst){
    if(!this.active)return
    const from=this.age,to=Math.min(1,from+dt/this.duration)
    // A locked drone keeps moving after launch. Sweep the change of endpoint
    // as well as progress along the arc so guidance cannot skip a thin wall.
    const b=this.target
    this.previousEnd.copy(this.end)
    const drift=b&&!b.cool?Math.hypot(b.x-this.end.x,b.y-this.end.y,b.z-this.end.z):0
    const length=this.start.distanceTo(this.end)+drift+4*this.bow.length()
    const steps=Math.max(1,Math.ceil(((to-from)*length+drift)/.15))
    // Sweep the entire curve segment even on a slow frame. A blocked salvo
    // bursts on the scenery and can never score through a wall.
    for(let i=1;i<=steps;i++){
      this.age=from+(to-from)*i/steps
      if(b&&drift)this.end.copy(this.previousEnd).lerp(b,i/steps)
      this.sample(this.age,this.next)
      const hit=contact(this.next)
      this.point.copy(this.next)
      if(hit){
        this.active=false
        burst(this.point,this.start,hit)
        return
      }
    }
    if(to===1){
      this.active=false
      if(this.target)burst(this.point,this.start,'beacon')
    }
  }
}

export class ShoulderRack{
  readonly rounds=[new MicroMissile(),new MicroMissile()]
  private delta=new Vector3()
  private aim=new Vector3()
  private ray=new Vector3()
  private camera?:Camera
  get viewCamera(){return this.camera}
  private deployment=0
  aiming=false
  private target?:Beacon
  private assigned?:Beacon
  private jammed=false
  private next=2
  private firedYaw=0
  readonly screen=new Vector3()
  distance=0
  index=-1
  lock=0
  heading=0
  pitch=0
  roll=0
  cooldown=0
  volley=0
  constructor(private game:FlightHost){}
  get open(){return MathUtils.smoothstep(this.deployment,0,1)}
  get loaded(){return this.cooldown===0}
  toggleAim(){
    if(!this.loaded)return
    if(this.aiming)this.cancelAim()
    else this.aiming=true
  }
  cancelAim(){
    this.aiming=false
    this.index=-1
    this.lock=0
    this.target=undefined
  }
  trigger(s:FlightSuit){
    const camera=this.camera
    if(!this.aiming||!this.loaded||!camera)return
    // Both tubes retain the selected target or static aim point even if the player turns.
    const ray=camera.getWorldDirection(this.ray)
    this.track(s,camera,ray,0)
    const b=this.target
    this.assigned=b
    this.jammed=!!b&&s.call?.boss===b&&s.call.boss.evade()
    this.firedYaw=Math.atan2(ray.x,-ray.z)
    if(b)this.aim.set(b.x,b.y,b.z)
    else{
      // Converge both arcs at the visible surface under the sight, including
      // nearby walls. Each actual flight is still checked for obstructions.
      for(let i=1;i<=Math.ceil(reach/.16);i++){
        this.aim.copy(camera.position).addScaledVector(ray,Math.min(reach,i*.16))
        if(this.contact(this.aim))break
      }
    }
    this.cancelAim()
    this.cooldown=reloadSeconds
    this.volley++
    this.next=0
  }
  tick(dt:number){
    this.cooldown=Math.max(0,this.cooldown-dt)
    const hold=this.aiming||this.cooldown>reloadSeconds-.44
    this.deployment=clamp(this.deployment+dt*(hold?1/.13:-1/.28),0,1)
  }
  clear(reset=false){
    this.cancelAim()
    this.deployment=0
    this.camera=undefined
    this.next=2
    this.assigned=undefined
    for(const r of this.rounds)r.active=false
    if(reset)this.cooldown=0
  }
  private contact=(p:Vector3)=>{
    if(p.y<=this.game.groundY(p.x,p.z)+.03)return 'ground'
    return this.game.world.hit(p.x,p.z,.085,p.y,.12)?'wall':null
  }
  private clearSight(camera:Vector3,b:Beacon,d:number){
    const p=this.delta
    for(let t=0;t<d;t+=.18){
      const u=Math.min(d,t+.18)/d
      p.set(camera.x+(b.x-camera.x)*u,camera.y+(b.y-camera.y)*u,camera.z+(b.z-camera.z)*u)
      if(this.contact(p))return false
    }
    return true
  }
  private track(s:FlightSuit,camera:Camera,dir:Vector3,dt:number){
    let best:Beacon|undefined,score=1
    for(const b of s.targets){
      if(b.cool>0)continue
      const v=this.delta.set(b.x,b.y,b.z).sub(camera.position)
      const d=v.length(),depth=v.dot(dir)
      if(depth<=0||d>reach)continue
      const error=v.addScaledVector(dir,-depth).length()/(b.radius+depth*.075)
      if(error>=score||!this.clearSight(camera.position,b,d))continue
      v.set(b.x,b.y,b.z).project(camera)
      if(Math.abs(v.x)>.96||Math.abs(v.y)>.94||Math.abs(v.z)>1)continue
      score=error
      this.screen.copy(v)
      this.distance=d
      best=b
    }
    this.lock=best&&best===this.target?Math.min(1,this.lock+dt/lockSeconds):0
    this.target=best
    this.index=best?s.targets.indexOf(best):-1
  }
  update(s:FlightSuit,camera:Camera,dir:Vector3,ports:Object3D[],dt:number,burst:Burst){
    if(!s.canShoot){this.clear();return}
    this.camera=camera
    const e=camera.matrixWorld.elements
    this.heading=(Math.atan2(dir.x,-dir.z)*180/Math.PI+360)%360
    this.pitch=Math.asin(clamp(dir.y,-1,1))*180/Math.PI
    this.roll=Math.atan2(e[1],e[5])*180/Math.PI
    if(this.aiming)this.track(s,camera,dir,dt)
    const elapsed=reloadSeconds-this.cooldown
    while(this.next<2&&elapsed>=.13+.10*this.next){
      const i=this.next++
      this.rounds[i].launch(ports[i],this.aim,i?-1:1,this.firedYaw,s.boost,this.jammed?undefined:this.assigned)
    }
    for(const r of this.rounds){
      if(!r.active)continue
      r.advance(dt,this.contact,(point,from,kind)=>{
        // Both tubes can hit one ring. Its own cooldown gives one award.
        if(kind==='beacon'&&this.assigned)s.strike(this.assigned,'missile')
        this.game.sfx('impact',.78/(1+point.distanceTo(camera.position)/52))
        burst(point,from,kind)
      })
    }
  }
}
