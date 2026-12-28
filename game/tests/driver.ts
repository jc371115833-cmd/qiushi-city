import type {Game} from '../src/game'
import {neutral,type Result} from '../src/state'
import {radiusOf} from '../src/simulation/motion'
import {xy,clamp,heading,wrap,abs,dist,min,type V2} from '../src/math'
import {type JobId} from '../src/content'

import {northGoal} from '../src/world/sports/athletics'
export class Driver {
  route:V2[]=[]
  goal=''
  stuck=0
  idle=0
  reverse=0
  resets=0
  elapsed=0
  end?:Result
  logs:string[]=[]
  nextReport=0
  constructor(public g:Game,public log=false){}
  take=(id:number)=>this.g.photograph(id)
  pilot(){
    const g=this.g,p=g.p,a=g.active!,id=a.job.id,goal=g.goal!
    const c=neutral(p.yaw)
    this.elapsed+=1/60
    if(a.countdown>0)return c
    if(this.log&&(this.elapsed>this.nextReport||this.goal!==goal.label)){
      this.nextReport=this.elapsed+4
      this.logs.push(`${this.elapsed.toFixed(1)} ${[p.x,p.y,p.z].map(v=>v.toFixed(0))} yaw ${wrap(p.yaw).toFixed(1)} speed ${p.speed.toFixed(1)} goal ${goal.label} ${id==='escape'?a.cones+' cones, '+g.heat.toFixed(1)+' heat, cooldown '+g.cooling.toFixed(1):id==='soup'?a.spilled.toFixed(0)+'% spilt':''}`)
    }
    if(a.meetup){
      if(a.meetup.greeting)return c
      if(!a.index&&!a.meetup.shared)g.interact()
      if(a.index>0&&p.ride){g.interact();this.route=[];return c}
      if(a.index===2&&a.meetup.atStair(p)){
        this.goal=goal.label
        if(a.meetup.found(p)){g.interact();return c}
        if(!a.meetup.guiding)g.interact()
        c.forward=1
        return c
      }
    }
    if(a.cargo){
      const d=a.cargo.gap(p),angle=a.cargo.direction(p)
      c.jump=c.brake=a.cargo.ready(p)&&d<.279
      const wanted=abs(angle)>.74?2:min(5,.75+d*1.56)
      c.forward=g.options.assist?1:p.speed>wanted?0:clamp(wanted*.25,.2,1)
      if(!g.options.assist)c.x=clamp(angle*1.48-p.steer*.09,-1,1)
      this.goal=goal.label
      return c
    }
    if(a.climb){
      const ride=a.climb
      c.forward=1;c.fast=true
      c.x=ride.next.side
      if(ride.precise)g.horn()
      this.goal=goal.label
      return c
    }
    if(a.descent){
      const b=a.descent
      c.x=b.next?.side??0;c.jump=b.cue&&b.eta<.53;this.goal=goal.label;return c
    }
    if(id==='flight'){
      const ahead=clamp((goal.z-p.z)*.6,23,82)
      c.x=clamp(wrap(heading(p,goal)-p.yaw)*1.55,-1,1)
      const desired=(goal.y!-p.y)*18/ahead
      c.forward=clamp((-2.68-desired)/4.65,-1,1)
      this.goal=goal.label
      return c
    }
    if(id==='football'){
      this.goal=goal.label
      c.yaw=heading(g.park.ball,northGoal)
      if(g.park.nearBall(p)&&a.ballTime<=0&&g.park.cooldown<=0){
        if(g.park.charge<.41)c.aim=true
        else c.release=true
      }
      return c
    }
    if(id==='escape'){
      const target=p.z>-340?xy(-24.9+(-254-p.z)*.034,p.z-20):p.x<12?xy(p.x+16,-364):xy(p.x+22,-376)
      c.x=clamp(wrap(heading(p,target)-p.yaw)*1.42,-1,1)
      c.forward=p.z<-340&&p.z>-377&&p.x<-16&&g.currentSpeed>15?-1:1;c.fast=a.index===1&&p.x>0
      this.goal=goal.label
      return c
    }
    const d=dist(p,goal),next=goal.label!==this.goal
    if(next){this.goal=goal.label;this.route=[]}
    if(id==='photo'&&d<goal.r*.66){
      this.take(goal.ref!);return c
    }
    if(id==='cats'&&d<3.67){
      g.interact();return c
    }
    const sp=g.currentSpeed
    if(id==='race'){
      c.x=clamp(wrap(heading(p,goal)-p.yaw)*1.8,-1,1)
      c.forward=1;c.fast=true
      return c
    }
    // The avatar can slide away from the original line while turning or
    // after contact with traffic. Accept the live detour when the leg closes.
    if(this.route.length&&g.route.length>1&&!g.nav.clear(p,this.route[0],radiusOf(p)+.09,true))
      this.route=g.route.slice(1)
    if(this.route.length===0)this.route=g.nav.path(p,goal).slice(1)
    // A fast runner sees the next corner several metres in advance.
    // Do not steer straight through a hedge to get there.
    while(this.route.length>1&&dist(p,this.route[0])<min(6,2.2+sp*.32)&&
      g.nav.clear(p,this.route[1],radiusOf(p)+.12,true))this.route.shift()
    const target=this.route[0]||goal
    let err=wrap(heading(p,target)-p.yaw)
    const danger=abs(err)>.67,hazard=abs(err)>.28
    let speed=danger?3.8:hazard?7.3:15
    if(this.route.length>1&&dist(p,target)<13&&abs(wrap(heading(target,this.route[1])-p.yaw))>.5)speed=min(speed,8.1)
    if(goal.kind==='drop'||goal.kind==='passenger')speed=min(speed,d<5?2.45:Math.sqrt((d-4)*14))
    c.forward=sp<speed?1:sp>speed+1?-1:0
    c.x=clamp(err*1.56,-1,1)
    if(id==='cats'||a.meetup&&!p.ride){
      c.x=0;c.forward=1;c.fast=true;c.yaw=heading(p,target)
    }
    this.stuck=sp<1.52?this.stuck+1/60:0
    if(this.stuck>.76){
      this.route=[]
      this.stuck=0;this.resets++;this.reverse=.79
      if(this.log)this.logs.push(`stuck at ${p.x.toFixed(2)},${p.z.toFixed(2)} target ${target.x.toFixed(2)},${target.z.toFixed(2)}`)
    }
    if(this.reverse>0){
      this.reverse-=1/60
      c.forward=-1;c.x=-c.x*.75
      if(this.reverse<=0)this.route=[]
    }
    return c
  }
  run(id:JobId,limit=240){
    const g=this.g
    if(!g.start(id))throw new Error('Locked '+id)
    for(let i=0;i<limit*60&&g.active;i++){
      const c=this.pilot()
      g.tick(1/60,c)
      for(const e of g.events.splice(0))if(e.type==='result')this.end=e.result
    }
    return this.end
  }
}
