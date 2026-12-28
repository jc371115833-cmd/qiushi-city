import {rect,TAU,cos,sin,type Point} from '../../math'
import {sites,bronzeCourt as court,bronzeBase,bronzeLevel} from '../survey'
import type {Campus} from '../campus'

const {x,z}=sites.zhu

function bed(u:number,y:number,d:number,w:number,h:number,l:number,color:string,tag:string){
  return {x:x+u,z:z+d,y,w,h,l,color,tag}
}
export const courtBeds=[
  bed(0,bronzeLevel+.076,-2.361,6.877,court.screen-bronzeLevel-.076,1.035,'#78894c','铜像后篱'),
  bed(0,.256,-1.91,7.267,.487,.533,'#8b9e42','台阶花境'),
  ...[-1,1].flatMap(s=>[
    bed(4.42*s,.094,-.823,1.61,.597,1.491,'#aabd5d','金边黄杨'),
    bed(3.996*s,.074,.279,2.021,.451,.611,'#84474e','台阶花境'),
    bed(3.384*s,.092,1.83,.986,.282,3.016,'#7e8d37','台阶花境'),
    bed(4.197*s,.082,1.807,.536,.37,2.76,'#85434d','台阶花境')
  ])
]

// The lawn narrows toward the footpath on the north side.
export const courtShrubs=[-1,1].flatMap(s=>[
  {x:x+s*7.113,z:z-7.338,r:1.338},
  {x:x+s*9.876,z:z-8.209,r:1.741},
  {x:s<0?x-13.431:13.476,z:z-10.824,r:1.393}
])

export function gardenWalls(w:Pick<Campus,'solid'>){
  w.solid(rect(x,z,court.plinthW,court.plinthD),bronzeBase,'黑石台座')
  w.solid(rect(x,z,1.146,1.105),bronzeBase+court.height,sites.zhu.name,bronzeBase-.03)
  for(const b of courtBeds)w.solid(rect(b.x,b.z,b.w,b.l),b.y+b.h,b.tag)
  for(const {x,z,r} of courtShrubs){
    const p=Array.from({length:12},(_,i):Point=>[x+.94*r*cos(i*TAU/12),z+.856*r*sin(i*TAU/12)])
    w.solid(p,r*1.265,'球形灌木')
  }
}
