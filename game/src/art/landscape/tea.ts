import type {Surfaces} from '../core/surfaces'
import {rowsOfTea} from '../../world/scenery/tea'
import {groundY} from '../../world/relief'
import {Geo,type P3,tint} from '../core/mesh'
import {rng,sample} from '../../math'

// Indexed cross sections. Each strip rises with the hillside. Its outer
// leaves droop over the edge to break the silhouette along the contour.
export function teaBeds(s:Surfaces){
  const g=new Geo(),r=rng(7384)
  const crown=[[.378,-.139,0,-.94],[.694,.562,.41,-.8],[.438,.797,.91,-.23],
    [-.351,.846,.95,.24],[-.652,.581,.47,.83],[-.382,-.162,0,.9]]
  const m=crown.length
  for(const row of rowsOfTea()){
    const c=sample(r,['#7c9f4a','#839e46','#7d944c','#80974c','#79955b'])
    const v=.91+.19*r(),a=r()
    for(const [i,[x,z]] of row.entries()){
      const end=!i||i===row.length-1
      const w=(.854+.249*r())*(end?.708:1),h=.871+r()*.231,y=groundY(x,z)
      const shade=.94+r()*.19
      const idx=g.pos.length/3
      for(let j=0;j<m;j++){
        const [off,high,dy,dz]=crown[j]
        const b=z+w*off
        const p:P3=[x,(high<0?groundY(x,b):y)+high*h*(end?.737:1),b]
        const up=dy+.016,front=-dz+.03,n=Math.hypot(up,front)
        g.vert(p,[0,up/n,front/n],tint(c,v*shade*(dy*.59+.536)),a+x*.617,(j-.25)*.336)
        if(i&&j){
          const u=idx+j
          g.idx.push(u-m-1,u-1,u,u-m-1,u,u-m)
        }
      }
      if(end)for(let j=2;j<m;j++){
        if(i)g.idx.push(idx,idx+j-1,idx+j)
        else g.idx.push(idx,idx+j,idx+j-1)
      }
    }
  }
  const out=g.sectors(s.bushes,131,false,true)
  out.userData.surveyed=true
  return out
}
