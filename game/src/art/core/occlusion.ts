import {TAU,abs,sin,cos,PI,eachEdge,min,max} from '../../math'
import type {Block} from '../../world/campus'

import {padY} from '../../world/grades'
// A wall on a level building pad also hides the full tree
// silhouettes beyond it. For each angular interval store the distance past
// which even the very top of a crown will be below the parapet. No depth
// readback. Never discard a crown unless every interval it covers is hidden.
const N=512, step=TAU/N, rays=Array.from({length:N},(_,i)=>[cos(i*step),sin(i*step)])
const heights=[6,10,13,16,20,24,29,34,42,52,68,83,109,138,180]
type Wall={a:number,b:number,c:number,d:number,h:number}
export class CanopyMask {
  private walls:Wall[]=[]
  private depth=heights.map(()=>new Float32Array(N))
  private active=false
  constructor(blocks:Block[]){
    for(const s of blocks){
      if(s.tag!=='楼宇'||s.h<9||s.bottom>0||s.z1< -570)continue
      // Leave the top storey clear for hip roofs, glazing and parapets.
      const h=s.h*.72-1.2+Math.min(...s.p.map(v=>padY(...v)))
      eachEdge(s.p,([a,b],[c,d])=>{
        if((a-c)**2+(b-d)**2>=9**2)this.walls.push({a,b,c,d,h})
      },true)
    }
  }
  reset(x:number,y:number,z:number){
    this.active=y-padY(x,z)<8&&z> -570
    if(!this.active)return
    for(const row of this.depth)row.fill(Infinity)
    for(const wall of this.walls){
      const h=wall.h-y
      if(h<=2)continue
      const a=wall.a-x,b=wall.b-z,c=wall.c-x,d=wall.d-z
      if(min(a*a+b*b,c*c+d*d)>360**2)continue
      let lo=Math.atan2(b,a),hi=Math.atan2(d,c)
      if(abs(hi-lo)>PI){
        if(lo<0)lo+=TAU
        else hi+=TAU
      }
      if(lo>hi){const tmp=lo;lo=hi;hi=tmp}
      // Shrink each edge by the camera movement since the last refresh.
      const pad=2.15/Math.sqrt(min(a*a+b*b,c*c+d*d))
      const start=Math.ceil((lo+pad)/step),end=Math.floor((hi-pad)/step)
      if(start>=end)continue
      const det=a*d-c*b,dx=c-a,dz=d-b
      function distance(k:number){
        const [u,v]=rays[k&(N-1)]
        return det/(u*dz-v*dx)
      }
      let p=distance(start)
      for(let j=start;j<end;j++){
        const q=distance(j+1),far=max(p,q)+2.17,k=j&(N-1)
        if(min(p,q)>9)for(let i=0;i<heights.length;i++){
          const row=this.depth[i],limit=far*max(1,(heights[i]-y)/h)
          if(limit<row[k])row[k]=limit
        }
        p=q
      }
    }
  }
  behind(dx:number,dz:number,dist:number,radius:number,top:number){
    if(!this.active||dist<=59||top>heights[heights.length-1])return false
    let layer=0
    while(heights[layer]<top)layer++
    const row=this.depth[layer]
    const angle=Math.atan2(dz,dx)/step,span=Math.asin(min(.95,(radius+2.1)/dist))/step
    const near=dist-radius-2.15
    if(row[Math.floor(angle)&(N-1)]>=near)return false
    const end=Math.ceil(angle+span)
    for(let i=Math.floor(angle-span);i<end;i++)if(row[i&(N-1)]>=near)return false
    return true
  }
}
