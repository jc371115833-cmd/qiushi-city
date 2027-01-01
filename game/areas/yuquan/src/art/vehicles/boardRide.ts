import {WALK} from '../../../../../engine/physics/walking'
import type {Player} from '../../state'
import {abs,clamp,min,sin,smooth,PI,TAU} from '../../math'

export type BoardPose=Readonly<{lift:number,front:number,rear:number,twist:number,compression:number}>

// Rider and deck share the simulation clock, but only the deck rotates.
// Never write back to steering, camera, records or the ghost trajectory.
export class BoardRide implements BoardPose{
  lift=0
  front=0
  rear=0
  twist=0
  compression=0
  spin=0
  drop=0
  private lastAir=0
  private lastVy=0
  private clearance=0
  private lastClock=0
  private steering=0
  private direction=0
  private start=0
  private duration=0
  private impact=0
  private landed=0

  reset(){
    this.lastAir=this.lastVy=this.lastClock=this.clearance=this.steering=this.direction=this.impact=0
    this.lift=this.front=this.rear=this.twist=this.compression=this.spin=this.drop=0
  }

  update(p:Readonly<Player>,height:number,lane?:number){
    const {air,clock,grounded}=p
    const rescued=grounded&&this.lastAir>0&&!p.speed&&!p.jumpLock
    if(clock<this.lastClock||clock-this.lastClock>.23||rescued)this.reset()
    if(clock===this.lastClock&&air===this.lastAir)return this
    const dt=clock-this.lastClock
    const x=lane??p.steer
    // A rising road reduces the available flight time. Use the approach
    // speed relative to that surface, including for the landing response.
    const vertical=!grounded&&this.lastAir>0&&dt>0
      ?clamp((height-this.clearance)/dt-.5*WALK.gravity*dt,p.vy-3,p.vy+3):p.vy
    const vy=min(p.vy,vertical)
    this.lift=grounded?0:clamp(height*.764)
    this.front=this.rear=this.twist=this.compression=this.spin=this.drop=0
    if(grounded){
      if(this.lastAir>.16&&this.lastVy< -1.5){
        this.impact=clamp((-this.lastVy-1.5)/4.75)
        this.landed=clock
      }
      this.direction=0
      // Bend on contact, transfer the load to the legs, then settle.
      const t=clock-this.landed
      if(t<.48&&this.impact){
        const load=(.16+.84*smooth(t/.09))*smooth((.342-t)/.244)
        const spring=.108*smooth((t-.24)/.105)*smooth((.48-t)/.135)
        this.compression=this.impact*(load-spring)
      }
    }else{
      this.impact=0
      if(air<this.lastAir)this.direction=0
      // An intentional jump plus a firm carve. Ignore recentering, small
      // steering corrections, ramp exits and automatic spring pads.
      const turning=abs(x)>.61&&abs(x)+.008>=abs(this.steering)
      if(!this.direction&&air>=.078&&air<=.185&&height>.31&&vy>2.15&&p.speed>2.75&&
        (lane!==undefined||p.jumpLock>0)&&turning){
        const remaining=(vy+Math.sqrt(vy*vy+2*WALK.gravity*height))/WALK.gravity
        if(remaining>.433){
          this.direction=Math.sign(x)
          this.start=air
          this.duration=min(.64,remaining*.79)
        }
      }
      if(this.direction){
        const t=clamp((air-this.start)/this.duration)
        // Almost constant angular momentum between a short scoop and catch.
        const turn=t<.1 ? 5*t*t : t>.9 ? .9-5*(1-t)**2 : t-.05
        this.spin=-this.direction*TAU*turn/.9
        this.twist=this.direction*sin(PI*t)
        this.drop=.042*sin(PI*t)
        // Lead shoe catches first. Feet are planted again before touchdown.
        this.front=.124*smooth(t/.17)*smooth((.94-t)/.19)
        this.rear=.182*smooth(t/.2)*smooth((1-t)/.2)
      }
    }
    this.lastAir=air
    this.lastVy=vertical
    this.clearance=height
    this.lastClock=clock
    this.steering=x
    return this
  }
}
