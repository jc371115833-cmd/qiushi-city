import {Vector3} from 'three'
import {EVASION,respond,shouldYield,stepReaction,type Response} from '../../../gameplay/reaction'
import type {Reaction} from '../../../gameplay/interaction'
import {dist,ground,track,walkers,type Point} from './campus'
import {clear} from './route'
import {runners,runnerAt} from './track'

// Keep identities and path clocks in the simulation. A pooled model may
// change owner while a kick is in flight, but the intended target must not.
class Classmate{
  readonly position=new Vector3()
  yaw=0
  distance=0
  private time=0
  private route=0
  private direction=1
  panic=0
  action?:Response
  constructor(readonly index:number,readonly runner?:typeof runners[number]){}
  step(dt:number,observer:Point){
    if(this.action){
      if(stepReaction(this.action,this.position,dt))return
      if(!this.runner&&this.action.kind!=='wave')this.panic=EVASION.seconds
      this.action=undefined
    }
    const p=this.position
    if(this.runner){
      this.time+=dt
      const at=runnerAt(this.runner,this.time)
      p.x=at.x;p.z=at.z
      this.distance=at.distance
      this.yaw=at.yaw
    }else{
      const {a,b}=walkers[this.index]
      const length=dist(a,b)
      const stride=(this.panic>0?EVASION.speed:1.32)*dt
      // Reflect along the original segment instead of cutting across lawns.
      const phase=(this.route+this.direction*stride)/length+Math.abs(a.x)*.214
      const t=(phase%2+2)%2,u=1-Math.abs(t-1)
      const next={x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u}
      const justHit=this.panic===EVASION.seconds
      this.panic=Math.max(0,this.panic-dt)
      if(this.distance>0&&shouldYield(p,next,observer,justHit?EVASION.speed:EVASION.clearance)){
        if(justHit)this.direction*=-1
        return
      }
      this.distance+=stride
      this.route+=this.direction*stride
      p.x=next.x;p.z=next.z
      this.yaw=Math.atan2(b.x-a.x,b.z-a.z)+((t>=1)!==(this.direction<0)?Math.PI:0)
    }
  }
  react(kind:Reaction,from:Point){
    if(this.action?.kind==='fall')return false
    this.panic=0
    const {x,z}=this.position
    this.yaw=Math.atan2(from.x-x,from.z-z)
    let previous=ground(x,z)
    this.action=respond(kind,this.position,from,this.index,(u,v)=>{
      const y=ground(u,v)
      if(Math.abs(y-previous)>.22||!clear(this.position,{x:u,z:v}))return false
      previous=y
      return true
    })
    return true
  }
}

export const crowdSize=4
export class Classmates{
  private readonly all=[...runners.map((r,i)=>new Classmate(i,r)),...walkers.map((_,i)=>new Classmate(i))]
  readonly visible:Classmate[]=[]
  step(dt:number,observer:Point){
    const nearTrack=dist(observer,track)<116
    this.visible.length=0
    for(const p of this.all){
      p.step(dt,observer)
      if(p.runner?nearTrack:dist(observer,p.position)<60)this.visible.push(p)
    }
    if(this.visible.length>crowdSize){
      this.visible.sort((a,b)=>dist(observer,a.position)-dist(observer,b.position))
      this.visible.length=crowdSize
    }
    for(const {position:p} of this.visible)p.y=ground(p.x,p.z)
  }
}
