import {directions,manoeuvreText} from '../../../engine/navigation/directions'
import type {DirectionInfo} from '../../../gameplay/navigation/guidance'
import type {Game} from './game'
import {clamp,dist,ground,type Point} from './campus'
import {clear,route} from './route'

export function pathLength(line:Point[]){
  let sum=0
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i]
    sum+=Math.hypot(dist(a,b),ground(a.x,a.z)-ground(b.x,b.z))
  }
  return sum
}

// Local lanes have no stable road names. Use their geometry to announce
// turns, retaining real slope length and the bicycle-to-stairs handoff.
const paths={strips:{at:()=>[]}}

// Sample long, straight joins too. The ends of a path may be at the
// same height even though it crosses a ravine or a stair landing.
export function reliefProfile(path:Point[]){
  const samples:{metres:number,height:number}[]=[]
  let rise=0,fall=0,metres=0
  for(let i=0;i<path.length;i++){
    const a=path[i-1]??path[i],b=path[i]
    const steps=Math.max(1,Math.ceil(dist(a,b)/1.5))
    for(let j=1;j<=steps;j++){
      const height=ground(a.x+(b.x-a.x)*j/steps,a.z+(b.z-a.z)*j/steps)
      const delta=height-(samples.at(-1)?.height??height)
      rise+=Math.max(delta,0);fall+=Math.max(-delta,0)
      metres+=Math.hypot(dist(a,b)/steps,delta)
      samples.push({metres,height})
    }
  }
  return {samples,rise,fall,metres}
}

// A short straight join lets a walker cut a bend. Check the join against
// exactly the same obstacles as walking or riding before trimming the route.
export class Navigation{
  line:Point[]=[]
  destination?:Point
  metres=0
  private riding=false
  private last?:Point
  update(player:Point,target:Point|undefined,bike:boolean){
    if(!target){
      if(this.destination){this.line=[];this.destination=undefined;this.last=undefined;this.metres=0}
      return
    }
    const start={x:player.x,z:player.z}
    const moved=this.last?dist(this.last,start):Infinity
    const reset=target!==this.destination||this.riding!==bike||moved>6
    if(!reset&&moved<.3&&(!moved||!this.line[1]||clear(start,this.line[1],bike)))return
    this.last=start;this.destination=target;this.riding=bike
    let join=-1
    if(!reset){
      for(let i=1;i<Math.min(12,this.line.length);i++){
        const step=this.line[i]
        if(dist(step,start)<6.5&&clear(start,step,bike))join=i
      }
    }
    this.line=join>0?[start,...this.line.slice(join)]:route(start,target,bike)
    // Smooth short raster steps only when the whole connector is passable.
    // The HUD arrow and the first visible line segment must agree.
    let lead=1
    while(lead+1<this.line.length&&dist(start,this.line[lead])<4.6&&clear(start,this.line[lead+1],bike))lead++
    if(lead>1)this.line.splice(1,lead-1)
    this.metres=pathLength(this.line)
  }
  instruction(player:Game,mission:boolean):DirectionInfo|null{
    const dest=player.target??player.station
    if(!dest||this.destination!==dest)return null
    const transfer=!!player.onBike&&dest===player.goal?.cycleEnd
    const cue=directions(paths,player,player.yaw,this.line,transfer,this.line[1])
    const heading=Math.atan2(dest.x-player.x,player.z-dest.z)
    const angle=this.turn(player,player.yaw)??heading-player.yaw
    return {
      mission,label:dest.name??'单车',heading:angle+player.yaw,angle,street:'',transfer,
      remaining:this.metres||dist(player,dest),kind:cue?.kind??'bearing',
      text:cue?manoeuvreText(cue):transfer?'下车步行':player.onBike?'下车后继续寻路':'朝目标前进',
    }
  }
  turn(p:Point,yaw:number){
    const next=this.line[1]
    if(!next||dist(p,next)<.01)return
    return Math.atan2(next.x-p.x,p.z-next.z)-yaw
  }
}

// Sample at regular intervals, including on the two sets of steps.
export function arrows(line:Point[]){
  const marks=[]
  let travelled=0,next=3
  for(let i=1;i<line.length&&next<=51;i++){
    const a=line[i-1],b=line[i]
    const length=dist(a,b)
    if(length<.001)continue
    const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length
    while(travelled+length>=next&&next<=51){
      const t=clamp(next-travelled,0,length)
      const x=a.x+t*dx,z=a.z+t*dz
      const tilt=Math.atan(ground(x+dx*.5,z+dz*.5)-ground(x-dx*.5,z-dz*.5))
      marks.push({x,z,y:ground(x,z)+.22,tilt,yaw:Math.atan2(-dx,-dz)})
      next+=3
    }
    travelled+=length
  }
  return marks
}
