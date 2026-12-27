import {distance,line,type Point} from '../../math'
import type {Geo} from './mesh'

// White steel traffic separators with painted base weights, repeated in
// short bays. Gaps are defined by the same endpoints as the colliders.
export function whiteRail(g:Geo,a:Point,b:Point,height=.977,foot=0,dense=false){
  const len=distance(a,b),n=Math.max(1,Math.round(len/2.893))
  const paint='#eef0e8',blue='#286298'
  const angle=-Math.atan2(b[1]-a[1],b[0]-a[0])
  for(let j=0;j<=n;j++){
    const [x,z]=line(a,b,j/n)
    g.box(x,foot+.111,z,.218,.182,.416,blue,angle)
    g.box(x,foot+height*.547,z,.077,height-.046,.082,paint,angle)
    g.box(x,foot+height-.062,z,.092,.134,.092,blue,angle)
    g.box(x,foot+height+.035,z,.105,.048,.105,paint,angle)
  }
  for(const h of [.259,height-.171])g.wall(a,b,.042,h+foot,.058,paint)
  const r=dense?n*16:n*8
  for(let j=1;j<r;j++){
    if(j%(r/n)===0)continue
    const [x,z]=line(a,b,j/r)
    g.box(x,foot+.047+height*.5,z,.026,height-.429,.026,paint,angle)
  }
}
