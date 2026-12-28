import type {Player} from '../../state'
import {dist,lerp,PI,smooth,wrap,type V3} from '../../math'

// Coordinates relative to the visitor on the east side of the gallery.
// Each palm occupies ~2.4 cm in front of the wrist at full extension.
export const palms={hero:.523,friend:.464,depth:.048,height:1.442}
const contact=.85
export class HighFive{
  time=0
  private from:V3
  private turn:number
  readonly mark:V3
  readonly impact:V3
  readonly stride:number
  constructor(p:Player,friend:V3){
    this.mark={x:friend.x-palms.hero-palms.friend-palms.depth,y:friend.y,z:friend.z-.027}
    this.impact={x:friend.x-palms.friend-palms.depth*.5,y:friend.y+palms.height+.127,z:friend.z+.205}
    this.from={x:p.x,y:p.y,z:p.z}
    this.stride=dist(p,this.mark)
    this.turn=wrap(PI/2-p.yaw)
  }
  get extension(){
    return smooth((this.time-.357)/(contact-.357))*(1-smooth((this.time-contact-.1)/.507))
  }
  get walking(){return this.time<.38&&this.stride>.095}
  step(p:Player,dt:number){
    const last=this.time
    this.time+=dt
    p.clock+=dt
    const k=smooth(this.time/.476)
    p.x=lerp(this.from.x,this.mark.x,k)
    p.z=lerp(this.from.z,this.mark.z,k)
    p.y=this.mark.y
    p.yaw=PI/2-this.turn*(1-k)
    if(last<contact&&this.time>=contact)return 'clap'
    return this.time>=1.537?'done':null
  }
}
