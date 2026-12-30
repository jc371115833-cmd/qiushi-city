import {Vector3} from 'three'
import {durations} from '../../../engine/avatar/gestures.js'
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
  action?:{kind:'wave'|'hit',time:number}
  private push=0
  constructor(readonly index:number,readonly runner?:typeof runners[number]){}
  step(dt:number){
    if(this.action){
      this.action.time+=dt
      if(this.action.time>=durations[this.action.kind])this.action=undefined
    }else this.time+=dt
    const p=this.position
    if(this.runner){
      const at=runnerAt(this.runner,this.time)
      p.x=at.x;p.z=at.z
      this.distance=at.distance
      if(!this.action)this.yaw=at.yaw
    }else{
      const {a,b}=walkers[this.index]
      this.distance=this.time*1.32
      const t=(this.distance/dist(a,b)+Math.abs(a.x)*.214)%2,u=1-Math.abs(t-1)
      p.x=a.x+(b.x-a.x)*u;p.z=a.z+(b.z-a.z)*u
      if(!this.action)this.yaw=Math.atan2(b.x-a.x,b.z-a.z)+(t>=1?Math.PI:0)
    }
    if(this.action?.kind==='hit'){
      const d=this.push*Math.sin(Math.PI*this.action.time/durations.hit)
      p.x-=d*Math.sin(this.yaw);p.z-=d*Math.cos(this.yaw)
    }
  }
  react(kind:Reaction,from:Point){
    if(this.action?.kind==='hit')return false
    const {x,z}=this.position
    this.yaw=Math.atan2(from.x-x,from.z-z)
    this.action={kind:kind==='wave'?'wave':'hit',time:0}
    const push=kind==='kick'?.7:kind==='hit'?.32:0
    this.push=push&&clear(this.position,{x:x-push*Math.sin(this.yaw),z:z-push*Math.cos(this.yaw)})?push:0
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
      p.step(dt)
      if(p.runner?nearTrack:dist(observer,p.position)<60)this.visible.push(p)
    }
    if(this.visible.length>crowdSize){
      this.visible.sort((a,b)=>dist(observer,a.position)-dist(observer,b.position))
      this.visible.length=crowdSize
    }
    for(const {position:p} of this.visible)p.y=ground(p.x,p.z)
  }
}
