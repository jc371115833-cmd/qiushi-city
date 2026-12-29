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
    const reset=target!==this.destination||this.riding!==bike||!this.last||dist(this.last,start)>6
    if(!reset&&this.last&&dist(this.last,start)<.3)return
    this.last=start;this.destination=target;this.riding=bike
    let join=-1
    if(!reset){
      for(let i=1;i<Math.min(12,this.line.length);i++){
        const step=this.line[i]
        if(dist(step,start)<6.5&&clear(start,step,bike))join=i
      }
    }
    this.line=join>0?[start,...this.line.slice(join)]:route(start,target,bike)
    this.metres=pathLength(this.line)
  }
  turn(p:Point,yaw:number){
    const next=this.line.find(q=>dist(p,q)>4.6)??this.line.at(-1)
    if(!next||this.metres<3)return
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
