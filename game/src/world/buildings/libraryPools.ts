import {TAU,PI,cos,sin,eachEdge,rect,type Point,type V2} from '../../math'
import {sites,strip} from '../survey'
import type {Campus} from '../campus'

// The two photo viewpoints face the library along -Z. Retain both
// mapped basins and the centres of the sculptures inside them.
export const libraryPools=[sites.libraryNorth.p,sites.librarySouth.p]
export const poolSeats:[number,number,number][]=[[40.763,-489.023,-PI/2],[-41,-490,PI/2]]
export const works=[sites.unity,sites.ascent]
export const poolLine=.165
export const cage={r:2.093,y:2.602,base:.494,span:3.906}
export const helix={bottom:.52,base:1.583,shoulder:4.461,top:13.669}
export const nozzles={n:26,r:4.213}

export function poolSeat(p:V2){
  if(p.z< -492||p.z> -487)return -1
  return poolSeats.findIndex(([x,z])=>Math.hypot(x-p.x,z-p.z)<.24)
}
export function poolAudience(p?:V2&{action?:string}){
  return p?.action==='bench'?poolSeat(p):-1
}

// Game schedule in campus time. The seats can also call the show on demand.
export function poolShow(hour:number,visitor?:V2&{action?:string}){
  return (hour>=8&&hour<21&&hour<Math.floor(hour)+.2)||poolAudience(visitor)>=0
}

export const poolPosts:{x:number,z:number,h:number,w:number}[]=[]
export const poolEdges:{a:Point,b:Point,h:number,w:number}[]=[]
for(const pool of libraryPools){
  eachEdge(pool,(a,b)=>{
    // The wall adjoining the building is higher than the long low rim
    // beside the footpath. The same segments carry the stonework and feet.
    const x=Math.abs((a[0]+b[0])*.5-2),z=(a[1]+b[1])*.5
    const high=z< -495&&x<30
    poolEdges.push({a,b,h:high?1.116:.567,w:high?.681:.446})
    const inner=a[1]< -495&&Math.abs(a[0]-2)<30
    poolPosts.push({x:a[0],z:a[1],h:inner?1.163:a[1]>-484?.881:.593,w:inner?.826:.742})
  },true)
}
export function libraryPoolSolids(w:Pick<Campus,'solid'>){
  for(const p of libraryPools)w.solid(p,.131,'水池')
  for(const {a,b,w:span,h} of poolEdges)w.solid(strip(a,b,span),h,'图书馆池岸')
  for(const {x,z,w:span,h} of poolPosts)w.solid(rect(x,z,span,span),h,'池岸石柱')
  const [ball,coil]=works
  const ring=(p:V2,r:number)=>Array.from({length:24},(_,i):Point=>
    [p.x+r*cos(i*TAU/24),p.z+r*sin(i*TAU/24)])
  w.solid(rect(ball.x,ball.z,cage.span,cage.span),cage.base,'团结石座')
  // Stepped envelopes taper above and below the widest ring of ball joints.
  for(const [lo,hi,scale] of [[-1,-.76,.637],[-.76,-.45,.882],[-.45,.46,.997],
    [.46,.752,.889],[.752,.915,.617],[.915,.97,.374]]){
    w.solid(ring(ball,cage.r*scale),cage.y+hi*cage.r,ball.name,cage.y+lo*cage.r)
  }
  w.solid(ring(coil,helix.base),helix.bottom,'向上石座')
  w.solid(ring(coil,1.918),helix.shoulder,coil.name,helix.bottom)
  w.solid(ring(coil,1.737),9.412,coil.name,helix.shoulder)
  w.solid(ring(coil,1.324),11.581,coil.name,9.412)
  for(const p of towerPoles){
    if(p.h>11.581)w.solid(ring(p,.091),p.h,coil.name,11.581)
  }
}

// The two tallest rails extend past the free end of the open spiral.
export const towerPoles=[
  [-.88,-.346,12.464],[.041,-.486,helix.top],
  [.583,.96,helix.shoulder],[-.34,1.093,3.872]
].map(([u,d,h])=>({x:sites.ascent.x+u,z:sites.ascent.z+d,h}))
