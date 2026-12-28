import {summer} from './scenery/gardenLayout'
import {longPool} from './sports/swimming'
import data from '../data/yuquan.json'
import {type Point,type V2,rect,lerp,eachEdge,line,distance} from '../math'

export type SiteId=keyof typeof data.sites
export type Site=V2&{p:Point[],source:string,name:string}
// One metre per unit. X runs towards the sports field, -Z towards the library.
// Keep the extract untouched. Replace the swim footprint once, upstream of
// the pin, the minimap, the water surface and the physical barrier.
const mapped=data.sites as unknown as Record<SiteId,Site>
export const sites={...mapped,swim:{...mapped.swim,x:longPool.x,z:longPool.z,p:longPool.outline}}
export const lawns=['entranceLawn','eastLawn','westLawn','poolIsland','libraryLawn',
  'qiushiLawn','garden','northLawn','hill'] as const
export const pitches=['track','court','shuren','tennis','xishan','basketball','southTennis','dormPitch'] as const
export const waters=['libraryNorth','librarySouth','westPond','swim','fountain'] as const
export const gates=['north','south','west','xiaoqiao','xinqiao'] as const
export const sculptures=['monument','zhu','qiushi','westward','family','infinity','unity','ascent','fei'] as const

// Areas visible in overhead imagery but lacking separate polygons in the open extract.
// Anchor details to mapped features to keep the composition when updating the dataset.
const {monument:m,zhu:v,fei:f}=sites
// Seven broad front risers, then a landing. The upper approach is split by
// the central retaining wall, as seen from the road in the 2017/18 photographs.
// Widths and heights are estimates. Physics and drawing share both flights.
export const terrace={
  steps:7,rise:.167,tread:.389,half:16.748,front:15.735,back:10.291,
  upper:{steps:6,rise:.157,tread:.351,front:6.762,back:7.648,inner:8.453,outer:12.556,half:14.32}
}
export const stoneSquare:Point[]=[
  [m.x-17.956,-249.79],[m.x+18.113,-249.05],[m.x+18.42,m.z-6.2],
  [m.x+13.32,m.z-10.59],[m.x-13.32,m.z-10.59],[m.x-17.86,m.z-6.2]
]
export const terraceLanding=terrace.steps*terrace.rise
export const terraceTop=terraceLanding+terrace.upper.steps*terrace.upper.rise
const up=terrace.upper
type Element={x:number,z:number,w:number,d:number}
export const terraceWalls:Element[]=[],terracePots:Element[]=[]
for(const side of [-1,1]){
  const w=up.half-up.outer,d=up.back+up.front
  terraceWalls.push({x:m.x+side*(up.outer+w/2),z:m.z+(up.front-up.back)/2,w,d})
  for(const u of [2.347,6.488,10.608,14.62])terracePots.push({x:m.x+side*u,z:m.z+18.363,w:1.361,d:.687})
  terracePots.push({x:m.x+side*17.426,z:m.z+10.881,w:.665,d:1.329})
}
terraceWalls.push({x:m.x,z:m.z+up.front-up.steps*up.tread*.5,w:up.inner*2,d:up.steps*up.tread},
  {x:m.x,z:m.z-up.back+.75,w:up.outer*2,d:1.5})
export const terraceLight={x:m.x+15.483,z:m.z+21.139}
// Library garden. The bronze itself measures 3.2 m per Zhejiang University.
// Remaining dimensions come from proportions in the front / three-quarter
// views. Positive local d is toward the lawn and the pool.
export const bronzeCourt={steps:3,rise:.122,base:.043,tread:.398,front:3.339,back:1.679,width:5.837,
  plinthW:3.792,plinthD:2.842,plinthH:.473,height:3.2,screen:3.157}
export const bronzeLevel=bronzeCourt.base+bronzeCourt.steps*bronzeCourt.rise
export const bronzeBase=bronzeLevel+bronzeCourt.plinthH
export function bronzeWalk(x:number,z:number){
  const s=bronzeCourt,d=z-sites.zhu.z
  if(d< -s.back||d>s.front||Math.abs(x-sites.zhu.x)>s.width*.5)return 0
  return s.base+Math.min(s.steps,1+Math.floor((s.front-d)/s.tread))*s.rise
}
export function landscapeFloor(x:number,z:number){
  if(z< -441&&z> -455&&Math.abs(x-sites.zhu.x)<3.9)return bronzeWalk(x,z)
  if(z< -498.60&&z> -504.5&&Math.abs(x-2)<14.098)
    return .0685+.098*Math.min(7,Math.floor((-498.60-z)/.47))
  if(Math.abs(x-summer.x)<3.44&&Math.abs(z-summer.z)<3.44){
    const r=Math.hypot(x-summer.x,z-summer.z)
    if(r<3.43)return r>3.15?.135:.265
  }
  const u=Math.abs(x-m.x),v=z-m.z,t=terrace
  const inside=Math.min(t.half-u,t.front-v,t.back+v)
  if(u<up.outer&&v<=up.front&&v>=-up.back){
    return terraceLanding+Math.min(up.steps,1+Math.floor((up.front-v)/up.tread))*up.rise
  }
  if(inside>=0)return Math.min(t.steps,1+Math.floor(inside/t.tread))*t.rise
  return 0
}
export const bronzeSquare=rect(v.x,v.z+.262,6.56,6.78)
export const familyIsland:Point[]=[[458.4,-108],[469.1,-108.4],[466.1,-172.8],[457.8,-172.6],[457.7,-139.2]]
export const westwardIsland:Point[]=[[451.5,-286.7],[457.9,-285.3],[464.7,-287],[462.9,-382.4],[449.2,-382.1]]
export const pavilionPool:Point[]=[
  [f.x-9.5,f.z-8.7],[f.x+10.5,f.z-8.7],[f.x+10.5,f.z+8.7],[f.x-9.5,f.z+8.7],
  [f.x-9.5,f.z+1.51],[f.x-3.95,f.z+1.51],[f.x-3.95,f.z+3.94],[f.x+4.15,f.z+3.94],
  [f.x+4.15,f.z-3.94],[f.x-3.95,f.z-3.94],[f.x-3.95,f.z-1.51],[f.x-9.5,f.z-1.51]
]
export const pavilionPath=rect((f.x+80)/2,f.z,f.x-80,3.02)
export const stream=data.stream as Point[]
// Span limits of the bridges (metres along campus X). Leave the deck clear of water collisions.
export const bridges=[[-407.11,-396.665],[-261.6,-250.4],[ -25.6,25.6],[298.19,304.15],[462.362,472.71]]
export const openWater:[Point,Point][]=[]
eachEdge(stream,(a,b)=>{
  for(let i=0;i<=bridges.length;i++){
    const lo=Math.max(a[0],i?bridges[i-1][1]:-Infinity)
    const hi=Math.min(b[0],i===bridges.length?Infinity:bridges[i][0])
    if(hi-lo<.01)continue
    const point=(x:number):Point=>[x,lerp(a[1],b[1],(x-a[0])/(b[0]-a[0]))]
    openWater.push([point(lo),point(hi)])
  }
})
export function bank(a:Point,b:Point,offset:number):[Point,Point]{
  const factor=offset/distance(a,b),dx=(a[1]-b[1])*factor,dz=(b[0]-a[0])*factor
  return [[a[0]+dx,a[1]+dz],[b[0]+dx,b[1]+dz]]
}
export function strip(a:Point,b:Point,width:number):Point[]{
  return [...bank(a,b,width/2),...bank(a,b,-width/2).reverse()]
}
export const bankShapes=openWater.map(([a,b])=>strip(a,b,8.6))
export const bridgeSpans=bridges.map(([left,right])=>{
  const x=(left+right)*.5
  let mid=0
  eachEdge(stream,(a,b)=>{if(a[0]<=x&&x<=b[0])mid=line(a,b,(x-a[0])/(b[0]-a[0]))[1]})
  return {x,z:mid,w:right-left}
})
