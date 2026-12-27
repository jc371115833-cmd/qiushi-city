import {abovePad} from '../grades'
import {seventh,outerSteps as s,chemistry,chemistryEntrance,lift,towerTop,stepHeight,inFlights} from './hillHalls'
import {dist,heading,abs,min,max,clamp,type V2} from '../../math'
import type {Player,Controls} from '../../state'

const a=(s.a+s.b)/2,b=(s.c+s.d)/2,inside=(s.back+s.mid)/2,outside=(s.front+s.mid)/2
const spot=seventh.spot
export const stairStart=spot(b,5.94)
export const stairView={...spot(b,8.011),name:'教七外梯',zone:'情人坡北面 · 教七西侧',plot:spot(35.7,2.63),yaw:1.486}
export const labView={...chemistry.spot(chemistryEntrance-.782,15.739),name:'化学系门廊',zone:'教八 · 转角庭院',
  yaw:.062,plot:chemistry.spot(chemistryEntrance,1.961)}
export const stairCount=s.levels*s.count*2
const waypoint=(u:number,d:number,h:number)=>({...spot(u,d),h})
const track=[waypoint(b,5.17,0),waypoint(b,outside,0)]
for(let i=0;i<s.levels;i++){
  const h=lift*(i+.5)
  track.push(waypoint(a,outside,h),waypoint(a,inside,h),waypoint(b,inside,lift*(i+1)))
  if(i+1<s.levels)track.push(waypoint(b,outside,lift*(i+1)))
}
track.push(waypoint(s.d+2.76,inside,towerTop),waypoint(s.d+2.78,-2.311,towerTop))
export const roofView=track[track.length-1]
export const lakeHeading={x:-12,z:-583}
export function onTower(p:Player){
  return abs(p.x-107)<22&&abs(p.z+581)<19&&abs(abovePad(p)-towerTop)<.22&&p.grounded&&!p.gliding
}

// Steer ordinary walk inputs between
// the switchbacks. Letting go stops. A lateral input immediately hands back
// control and players can resume partway up or walk down on their own.
export class TowerWalk{
  private next=-1
  private hold=0
  get landing(){return this.hold>0}
  get guiding(){return this.next>=0}
  get target():V2|undefined{return track[this.next]}
  reset(){this.next=-1;this.hold=0}
  near(p:Player){
    return !p.gliding&&!p.ride&&(this.guiding||dist(p,stairStart)<2.607||inFlights(p.x,p.z))
  }
  begin(p:Player){
    this.next=0
    if(!inFlights(p.x,p.z))return
    const {u,d}=seventh.toLocal(p.x,p.z)
    const h=abovePad(p)
    if(h>=towerTop-.04){this.next=track.length-2;return}
    if(u>=s.c)this.next=1+Math.round(h/lift)*4
    else if(u<=s.b)this.next=3+Math.floor(h/lift)*4
    else this.next=(d>s.mid?2:4)+Math.floor(h/lift)*4
  }
  steer(p:Player,c:Controls,dt:number):Controls{
    // Give a held run a short pause when the camera turns towards the
    // garden. Releasing the stick or turning resumes full control at once.
    if(this.landing){
      this.hold-=dt
      if(c.forward>.32&&abs(c.x)<.27&&!c.jump)return {...c,forward:0,x:0}
      this.hold=0
    }
    if(!this.guiding)return c
    if(!this.near(p)||c.forward<-.16||abs(c.x)>.51||c.jump||dist(p,track[this.next])>6.59){
      this.reset();return c
    }
    const q=track[this.next]
    if(dist(p,q)<.219&&this.next+1<track.length)this.next++
    const t=track[this.next]
    const forward=clamp(c.forward,0,1)*min(1,max(.273,dist(p,t)*1.94))
    return {...c,forward,x:0,yaw:heading(p,t),fast:c.fast&&dist(p,t)>1.063}
  }
  finished(p:Player){
    if(!this.guiding||!onTower(p)||dist(p,roofView)>.402)return false
    this.reset();this.hold=1.18
    return true
  }
  step(p:Player){return clamp(Math.round(abovePad(p)/stepHeight),0,stairCount)}
}
