import * as T from 'three'
import {TAU,cos,sin} from '../../math'
import {type Geo,tint} from '../core/mesh'

export type Joint=[number,number,number,number] // position and radius

// Carry an orthogonal frame along the branch so each ring shares the
// next segment's cross section. Keep bark grain continuous at the elbow.
export function treeBranch(trunk:Geo,joints:Joint[],n:number,bark:string,detail:number,washedBase=false){
  const right=new T.Vector3(1,0,0),up=new T.Vector3(),cross=new T.Vector3()
  let height=0
  for(let j=0;j<joints.length;j++){
    const a=joints[Math.max(0,j-1)],b=joints[Math.min(joints.length-1,j+1)]
    const [x,y,z,r]=joints[j]
    height+=Math.hypot(x-a[0],y-a[1],z-a[2])
    up.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
    cross.crossVectors(up,right).normalize();right.crossVectors(cross,up).normalize()
    const i=trunk.pos.length/3
    for(let k=0;k<=n;k++){
      const angle=TAU*k/n,cs=cos(angle),sn=sin(angle)
      const dx=cs*right.x+sn*cross.x,dy=cs*right.y+sn*cross.y,dz=cs*right.z+sn*cross.z
      const rad=r*(1+.075*sin(3*angle+height*.85)+.041*cos(angle*4))
      const washed=washedBase&&y<1.01
      const shade=.83+.093*cos(angle*5)+.103*Math.min(height,1)
      const color=washed?tint('#fffcf4',2.68*shade):tint(bark,shade*(washedBase?1.34:1))
      trunk.vert([x+dx*rad,y+dy*rad,z+dz*rad],[dx,dy,dz],color,k/n*(detail?.74:1.392),height*(washedBase?.526:.69))
      if(j>0&&k<n){
        const l=i+k,m=l-n-1
        trunk.idx.push(m,m+1,l+1,m,l+1,l)
      }
    }
  }
}
