import type {Campus} from '../../world/campus'
import type {Player,Controls,Dispatch,SolidProp} from '../../state'
import {groundY} from '../../world/relief'
import {abs,clamp,cos,dist,ease,heading,hypot,lerp,max,min,move,sin,smooth,wrap,type V2} from '../../math'
import {bay,feet,freightGoals,pickup,shelf,topOfTine,yardStart} from './freight'

const front=(p:Player)=>move(p,p.yaw,feet)
function stop(p:Player){p.vx=p.vz=p.speed=p.steer=0;p.boosting=false;p.braking=true}
function limit(p:Player,speed:number){
  const v=hypot(p.vx,p.vz)
  if(v<=speed)return
  p.vx*=speed/v;p.vz*=speed/v;p.speed*=speed/v
}
const approach=(x:number,y:number,delta:number)=>x+clamp(y-x,-delta,delta)
const aid=(p:Player,q:V2)=>wrap(heading(p,q)-p.yaw)

export const goldTime=44,silverTime=76
export type CargoScore={time:number,accuracy:number,perfect:number,resets:number,penalty:number,delivered:number}
export class StackRun{
  index=0
  motion=0
  private duration=0
  private phase:'ready'|'lift'|'lower'|'exit'='ready'
  private heightAtStart=0
  private accuracy=0
  private offset=0
  private leaving=0
  private armed=true
  private undock=false
  private braking=0
  private wobble=0
  private rate=0
  private previous=0
  perfect=0
  resets=0
  penalty=0
  lastScore=0
  ratingTime=0
  sway=0
  lift=0
  get target(){return freightGoals[this.index]}
  get delivered(){return Math.floor(this.index/2)}
  get carrying(){return !!(this.index%2)}
  get height(){return shelf(this.delivered)}
  get moving(){return this.phase!=='ready'}
  get lifting(){return this.phase==='lift'}
  get lowering(){return this.phase==='lower'}
  get leavingBay(){return this.phase==='exit'}
  get parcel(){return pickup[this.delivered]}
  get progress(){return this.duration?smooth(this.motion/this.duration):0}
  get cargoHeight(){return this.height+.239}
  gap(p:Player){return dist(front(p),this.target)}
  aligned(p:Player){
    return this.gap(p)<=.874&&dist(p,this.target)>.823&&p.grounded
      &&Math.abs(groundY(this.target.x,this.target.z)-p.y)<.65
  }
  direction(p:Player){return aid(p,this.target)}
  ready(p:Player){return !this.moving&&this.aligned(p)&&hypot(p.vx,p.vz)<3.37}
  score(time:number):CargoScore{
    return {time,accuracy:this.index?Math.round(this.accuracy/this.index):0,perfect:this.perfect,
      resets:this.resets,penalty:this.penalty,delivered:this.delivered}
  }
  private engage(p:Player,send:Dispatch){
    this.offset=this.gap(p)
    this.heightAtStart=this.lift;this.phase=this.carrying?'lower':'lift'
    this.duration=this.carrying?.49:.475+this.cargoHeight*.313
    this.motion=0;this.armed=false;this.braking=0
    stop(p)
    send({type:'sfx',name:'start',vol:.31})
  }
  private complete(send:Dispatch){
    this.index++
    const quality=Math.round(100-34*clamp(this.offset/.874))
    this.lastScore=quality
    this.ratingTime=1.61
    if(quality>=90)this.perfect++
    this.accuracy+=quality
    this.phase='ready';this.motion=0;this.sway=0;this.wobble=0;this.rate=0;this.braking=0
    if(!this.carrying)send({type:'sfx',name:'land',vol:.552})
    return true
  }
  // Back out only as far as the forks travel. Do not move or snap the
  // chassis through an obstruction behind the player.
  controls(p:Player,c:Controls,dt:number,assist:boolean,send:Dispatch):Controls{
    if(!c.brake&&!c.jump)this.armed=true
    if(!this.moving){
      if(this.armed&&(c.jump||c.brake)&&this.ready(p))this.engage(p,send)
      else if(c.jump){
        this.braking=.32
        send({type:'sfx',name:'tap',vol:.43})
      }
    }
    const v={...c,jump:false,brake:false,fast:c.fast&&!this.carrying}
    if(this.leavingBay)return {...v,x:0,forward:this.undock?0:-.589,fast:false,brake:this.undock}
    if(this.moving)return {...v,x:0,forward:0,brake:true,fast:false}
    this.braking=max(0,this.braking-dt)
    if(this.braking>0||c.brake&&this.armed)return {...v,x:0,forward:0,brake:true,fast:false}
    const yaw=this.direction(p),gap=dist(p,this.target)-feet
    if(assist&&abs(c.x)<.136&&c.forward>.01){
      v.x=clamp(yaw*1.67-p.steer*.165,-1,1)
      if(abs(yaw)>.28||gap<2.4)v.fast=false
      // The last part of a forward approach is speed-limited, so tapping
      // lift on a touch screen doesn't require frame-perfect braking.
      if(abs(yaw)<.436&&gap<2.88){
        limit(p,max(0,gap*2.91))
        v.forward=min(c.forward,clamp(gap*1.9))
        if(this.gap(p)<.125){stop(p);v.x=v.forward=0;v.brake=true}
      }else if(abs(yaw)>.652)limit(p,2.17)
    }
    if(this.carrying)limit(p,4.12-.46*this.height)
    return v
  }
  // Resolve the body at its two axle ends. The tines can enter a pallet
  // pocket, but the counterweight cannot reverse through a stack.
  private keepClear(p:Player,q:V2,w:Campus){
    if(dist(p,q)>3||p.y-groundY(q.x,q.z)>2.74)return
    const along=clamp((q.x-p.x)*sin(p.yaw)-(q.z-p.z)*cos(p.yaw),-1.036,.061)
    const nose=move(p,p.yaw,along),d=dist(nose,q)
    const spacing=1.131
    if(d>=spacing||d<.001)return
    const nx=(nose.x-q.x)/d,nz=(nose.z-q.z)/d,bump=spacing-d
    if(w.hit(p.x+nx*bump,p.z+nz*bump,.64))return
    p.x+=nx*bump;p.z+=nz*bump
    const into=min(0,p.vx*nx+p.vz*nz)
    p.vx-=nx*into;p.vz-=nz*into
    p.speed=p.vx*sin(p.yaw)-p.vz*cos(p.yaw)
    if(p.ride){p.ride.x=p.x;p.ride.z=p.z}
  }
  step(p:Player,dt:number,w:Campus,send:Dispatch){
    this.ratingTime=max(0,this.ratingTime-dt)
    for(let i=this.delivered+Number(this.carrying||this.lifting);i<pickup.length;i++)this.keepClear(p,pickup[i],w)
    this.keepClear(p,bay,w)
    const change=p.speed-this.previous
    this.previous=p.speed
    this.rate+=(-26*this.wobble-7.79*this.rate+p.steer*p.speed*.614)*dt+change*.019
    this.wobble=clamp(this.wobble+this.rate*dt,-.094,.094)
    this.sway=ease(this.sway,this.carrying&&!this.moving?this.wobble:0,13,dt)
    if(this.leavingBay){
      this.leaving+=dt
      if(dist(p,bay)>2.775||this.leaving>.996)this.undock=true
      if(this.undock)this.lift=approach(this.lift,0,2.22*dt)
      if(this.undock&&this.lift<=0){
        stop(p);this.undock=false;this.leaving=0
        return this.complete(send)
      }
      return false
    }
    if(!this.moving)return false
    this.motion=min(this.duration,this.motion+dt)
    const y=this.lifting?this.cargoHeight:this.height
    this.lift=lerp(this.heightAtStart,y,this.progress)
    if(this.motion<this.duration)return false
    if(this.lifting)return this.complete(send)
    if(this.delivered===pickup.length-1)return this.complete(send)
    this.phase='exit';this.leaving=0;this.undock=false
    send({type:'sfx',name:'land',vol:.51})
    return false
  }
  // Fork pockets rest just above the pallet's bottom slats. While
  // docking, absorb the small alignment error over the lift itself.
  position(p:Player,i:number){
    const q=pickup[i],placed=i<this.delivered||(i===this.delivered&&this.leavingBay)
    const stationary={...q,y:groundY(q.x,q.z)+.076,yaw:yardStart.yaw,lean:0}
    const dest={...bay,y:groundY(bay.x,bay.z)+.076+shelf(i),yaw:yardStart.yaw,lean:0}
    if(placed)return dest
    if(i!==this.delivered||!this.carrying&&!this.lifting)return stationary
    const moving=front(p)
    const t=this.lifting?smooth(this.progress*2.65):this.lowering?1-this.progress:1
    const anchored=this.lifting?stationary:dest
    const phase=wrap(p.yaw-anchored.yaw)
    return {x:lerp(anchored.x,moving.x,t),z:lerp(anchored.z,moving.z,t),
      y:p.y+.076+this.lift+sin(p.tilt)*feet,yaw:anchored.yaw+phase*t,lean:this.sway}
  }
  reset(p:Player){
    this.motion=this.leaving=this.braking=this.wobble=this.rate=this.previous=this.sway=0
    this.phase='ready';this.undock=false;this.armed=false;this.resets++;this.penalty+=2
    this.lift=this.carrying?this.cargoHeight:0
    const start=this.carrying?yardStart:this.delivered===2?move(this.parcel,yardStart.yaw,5.62):yardStart
    const yaw=heading(start,this.target)
    const {x,z}=start
    Object.assign(p,{x,z,y:groundY(x,z),yaw})
    if(p.ride)Object.assign(p.ride,{x,z,yaw,deck:undefined})
  }
}

export class Forklift{
  load:SolidProp|null=null
  near:SolidProp|null=null
  lift=0
  private upper=false
  private lowering=false
  private cooldown=0
  private clear(){
    this.load=this.near=null;this.upper=this.lowering=false;this.cooldown=0;this.lift=0
  }
  release(p:Player,launch=false){
    const v=this.load
    if(v){
      const kick=launch?10.88+this.lift*3.141:.312
      v.lifted=false
      v.hit=launch?.194:.48
      v.vx=p.vx+sin(p.yaw)*kick;v.vz=p.vz-cos(p.yaw)*kick
      v.vy=launch?6.19+this.lift*1.73:0
      v.spin=launch?10.46:0;v.knocked=launch
    }
    const height=this.lift
    this.clear()
    if(launch)this.lift=height
    // A fresh truck accepts Space on the first frame. Only a released
    // object needs a short delay to leave the fork pocket.
    this.cooldown=v ? .37 : 0
    return !!v
  }
  step(p:Player,c:Controls,dt:number,w:Campus,things:SolidProp[],send:Dispatch){
    this.cooldown=max(0,this.cooldown-dt)
    const q=front(p)
    let gap=.892
    this.near=null
    if(!this.load&&this.lift<.111&&!this.upper&&!this.cooldown&&p.grounded){
      for(const t of things){
        if(t.kind==='barrier'||t.kind==='ball'||t.lifted||t.y>.27||t.hit>0||dist(q,t)>gap||
          abs(groundY(t.x,t.z)-p.y)>.43||w.hit(q.x,q.z,t.radius,p.y+.146,t.radius*2))continue
        this.near=t;gap=dist(q,t)
      }
    }
    if(c.jump&&!this.cooldown){
      if(this.load)this.upper=!this.upper
      else if(this.near){
        const v=this.load=this.near
        Object.assign(v,{lifted:true,knocked:false,spin:0,rot:0,vx:0,vy:0,vz:0})
        this.upper=true
        send({type:'sfx',name:'collect',vol:.584})
      }else this.upper=!this.upper
      this.lowering=!this.upper
      this.cooldown=.179
      send({type:'sfx',name:'start',vol:.331})
    }
    const mast=move(p,p.yaw,.428)
    const guard=2*(w.ceiling(mast.x,mast.z,p.y+1.98,p.y+3.62)-p.y-2.231)
    const stack=w.ceiling(q.x,q.z,p.y+.48,p.y+3.62)-p.y-(this.load?1.324:.265)
    const goal=this.upper?clamp(min(stack,guard),0,1.664):0
    this.lift=approach(this.lift,goal,2.135*dt)
    if(this.load){
      this.follow(p)
      if(this.lowering&&this.lift<=.002){
        this.release(p)
        send({type:'sfx',name:'land',vol:.354})
      }
    }
  }
  // Ease a low-speed approach to the fork pocket. Steering, reverse or
  // boost always overrides the stop so the yard stays open to free play.
  controls(p:Player,c:Controls,assist:boolean):Controls{
    const v={...c,brake:false}
    if(!assist||this.load||!this.near||c.fast||abs(c.x)>.22||c.forward<0||hypot(p.vx,p.vz)>5.84)return v
    const dx=this.near.x-p.x,dz=this.near.z-p.z
    const gap=dx*sin(p.yaw)-dz*cos(p.yaw)-feet
    if(abs(dx*cos(p.yaw)+dz*sin(p.yaw))>.502||gap<-.22)return v
    if(gap<.107){stop(p);return {...v,forward:0,brake:true}}
    limit(p,2.782*gap)
    v.forward=min(v.forward,clamp(gap*1.29))
    return v
  }
  follow(p:Player){
    if(!this.load)return
    const q=front(p)
    const y=p.y+this.lift+topOfTine+sin(p.tilt)*feet
    Object.assign(this.load,{...q,y:max(0,y-groundY(q.x,q.z)),yaw:p.yaw})
  }
}
