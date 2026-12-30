import {bridge,clamp,dist,ground,inBox,passable,race,type Point} from './campus'
import {incline} from '../../../engine/physics/walking'
import {gradeSpeed} from '../../../engine/physics/wheels'
import {gripFactor} from '../../../engine/vehicles/drivetrain.js'

// A guided line from the riverside gate to the bridge, using the very same
// road junctions as the bike race. Corner rounding stays inside the roadway.
const vertices:Point[]=[
  ...race.slice(0,8),{x:82,z:115},{x:112,z:115},{x:112,z:77},
  {x:112,z:39},{x:82,z:52},{x:52,z:39},race[11],{x:55,z:22},...race.slice(12),
  {x:202,z:2},{x:217,z:-8},{x:243,z:-3},{x:254,z:7},{x:274,z:33},{x:276,z:55}
]
const sights=[
  {x:-23,z:204,text:'之江正门　从江边出发，沿山路上行。'},
  {x:36,z:171,text:'右前方的石阶通向钟楼拱门，步行才能通过。'},
  {x:52,z:115,text:'右侧是同怀堂，另一边的草坪通向慎思堂。'},
  {x:112,z:92,text:'右侧是东斋，沿草坪东边转向主楼。'},
  {x:95,z:46,text:'右侧是慎思堂。看白柱上方，有一行英文。'},
  {x:95,z:-11,text:'左前方的小礼堂有灰色石墙和方塔。'},
  {x:162,z:2,text:'留意左侧图书馆二层的高窗和栏杆。'},
  {x:243,z:-3,text:'穿过前面的树林，就到情人桥了。'},
  {x:276,z:55,text:'情人桥　下车向左，步行到桥上看水。'}
]

function pointAt(a:Point,b:Point,t:number){return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}}
function smooth(){
  const curve=[vertices[0]]
  for(let i=1;i<vertices.length-1;i++){
    const a=vertices[i-1],b=vertices[i],c=vertices[i+1]
    const r=Math.min(6.3,dist(a,b)*.4,dist(c,b)*.4)
    const before=pointAt(b,a,r/dist(a,b)),after=pointAt(b,c,r/dist(b,c))
    for(let j=0;j<=12;j++){
      const t=j/12
      curve.push(pointAt(pointAt(before,b,t),pointAt(b,after,t),t))
    }
  }
  curve.push(vertices.at(-1)!)
  return curve
}
export const excursion=smooth()
const distances=[0]
for(let i=1;i<excursion.length;i++)distances.push(distances[i-1]+dist(excursion[i],excursion[i-1]))
export const tourLength=distances.at(-1)!
function point(metres:number){
  if(metres<=0)return excursion[0]
  if(metres>=tourLength)return excursion.at(-1)!
  let low=0,high=distances.length-1
  while(high-low>1){
    const mid=(low+high)>>1
    if(distances[mid]>metres)high=mid
    else low=mid
  }
  return pointAt(excursion[low],excursion[high],(metres-distances[low])/(distances[high]-distances[low]))
}
function heading(metres:number){
  const a=point(metres-1.16),b=point(metres+1.16)
  return Math.atan2(b.x-a.x,a.z-b.z)
}
const delta=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle))

// Cover both axles, overhangs and cabin. The wooden footbridge is for
// pedestrians and bicycles, not the shuttle.
export function cartFits(x:number,z:number,yaw:number){
  for(const v of [-1.36,-.68,0,.68,1.36]){
    const u=x+v*Math.sin(yaw),w=z-v*Math.cos(yaw)
    if(inBox(bridge,u,w,.97)||!passable(u,w,.95,true))return false
  }
  return true
}

export class Tour{
  x=excursion[0].x
  z=excursion[0].z
  yaw=0
  speed=0
  metres=0
  steering=0
  sight=0
  automatic=true
  stopped=false
  get arrived(){return this.metres>=tourLength}
  get caption(){return this.automatic?sights[this.sight].text:'自由驾驶　·　遇到台阶和木桥请下车'}
  pause(){if(this.automatic)this.stopped=!this.stopped}
  step(dt:number,forward:number,right:number,run:boolean,brake=false,wet=false){
    if(Math.abs(forward)>.14||Math.abs(right)>.14)this.automatic=false
    if(!this.automatic){
      const desired=brake?0:clamp(forward,-.42,1)*(run?12:8)
      const grip=gripFactor(wet,brake&&Math.abs(this.speed)>4.3)
      const accel=desired*this.speed<0||Math.abs(desired)<.01?11*grip:5
      this.speed+=clamp(desired-this.speed,-accel*dt,accel*dt)
      if(!brake){
        const hill=incline({x:this.x,z:this.z,y:ground(this.x,this.z)},this.yaw,ground,1.1)
        this.speed=clamp(gradeSpeed(this.speed,forward,hill,dt),-5.04,12)
      }
      this.steering+=(right*.58-this.steering)*(1-Math.exp(-(Math.abs(right)>.02?8.7:11)*grip*dt))
      // A bicycle model with a 2.2 m wheelbase. Substep the swept body
      // through bends so that reversing follows the same arc.
      const steps=Math.max(1,Math.ceil(Math.abs(this.speed*dt)/.14))
      const move=this.speed*dt/steps
      for(let i=0;i<steps;i++){
        const turn=move*Math.tan(this.steering)/2.2
        const x=this.x+Math.sin(this.yaw+turn*.5)*move
        const z=this.z-Math.cos(this.yaw+turn*.5)*move
        if(!cartFits(x,z,this.yaw+turn)){this.speed=0;break}
        this.x=x;this.z=z;this.yaw+=turn
      }
      return
    }
    const angle=Math.abs(delta(heading(this.metres+6)-this.yaw))
    const limit=Math.min(run?12:8.4,Math.sqrt(11*(tourLength-this.metres)),9/(1+angle*1.6))
    this.speed+=clamp((this.stopped?0:limit)-this.speed,-dt*9,dt*4.7)
    this.metres=Math.min(tourLength,this.metres+this.speed*dt)
    if(tourLength-this.metres<.02){this.speed=0;this.metres=tourLength}
    const at=point(this.metres),yaw=heading(this.metres)
    this.x=at.x;this.z=at.z;this.yaw+=delta(yaw-this.yaw)
    this.steering=clamp(delta(heading(this.metres+1.8)-yaw),-.53,.53)
    if(this.sight<sights.length-1&&dist(sights[this.sight+1],this)<6)this.sight++
  }
}
