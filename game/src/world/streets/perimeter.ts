import data from '../../data/yuquan.json'
import {sites} from '../survey'
import {gatesAt} from './entries'
import {groundY} from '../relief'
import {type Point,type V2,eachEdge,line,distance,vec,point,segmentDistance,heading} from '../../math'

// Campus cadastral limits include outlying lots across Shihushan Rd. The
// fence enclosing the teaching grounds follows the inside verge there.
// Consecutive runs end *on* the gate pillars. No collision gap is inferred
// merely from the absence of a mapped wall or from a road meeting a parcel.
const boundary=data.boundary as Point[]
const part=(start:number,end:number)=>boundary.slice(start,end+1)
const wall=(id:number)=>data.walls.find(t=>t.id===id)!.p as Point[]
const entrance=(name:string)=>gatesAt.find(v=>v.key===name)!
const north=entrance('north'),south=entrance('south'),west=entrance('west')
const small=entrance('xiaoqiao'),newBridge=entrance('xinqiao')
const trail=sites.trailGate
const walk=point(sites.trailHead)
const length=distance(walk,point(trail))
const dx=(trail.x-walk[0])/length,dz=(trail.z-walk[1])/length
function hillside(u:number,d:number):Point{
  return [trail.x-dz*u-dx*d,trail.z+dx*u-dz*d]
}
export const hillEntry={
  pos:hillside,
  wings:[-1,1].map(k=>[hillside(k*2.07,0),hillside(k*.764,0)] as [Point,Point]),
  yaw:Math.atan2(-dx,-dz),center:trail,
  posts:[-1,1].map(side=>[trail.x+dz*side*2.07,trail.z-dx*side*2.07] as Point)
}
const eastSouth=wall(1551732329)
const terrace=sites.adjacentSchool.p
const streetside:Point[]=[
  // Between the uphill road and the laboratory blocks. Avoid placing a
  // wall across the public switchback or through the research buildings.
  [-194.54,-585.6],[-193.23,-600.7],[-190.72,-618.98],[-186.13,-636.75],
  [-183.6,-658.87],[-174.9,-688.81],[-165.9,-717.03],[-156.61,-740.15],
  [-148.77,-760.49],[-132.57,-763.62],...part(75,77),
  [-99.45,-732.07],[-98.59,-714.32],[-62.87,-713.06],[-63.89,-693.14]
]
// The school shares an edge with the university, including its eastern
// corner, while the small running track remains outside the enclosure.
export const fenceRuns:Point[][]=[
  [north.posts[0],...part(4,5),
    terrace[8],terrace[7],terrace[6],terrace[5],
    ...wall(1551732325).slice(1),...wall(1551732326),newBridge.posts[1]],
  [newBridge.posts[0],...wall(1551732327),small.posts[1]],
  [small.posts[0],...wall(1551732328).slice(0,-1),[34.29,7.34],[33.73,4.7],[24.91,4.7]],
  [[-24.91,4.7],[-33.73,4.7],[-34.08,6.97],...eastSouth.slice(1,5),[-176.1,-18.94],[-171.74,-19.55],[-171.12,-36.56],
    ...eastSouth.slice(6,-1),south.posts[1]],
  [south.posts[0],...part(40,44),[-232.4,-563.87],west.posts[1]],
  [west.posts[0],...streetside,...part(80,87),hillEntry.posts[0]],
  [hillEntry.posts[1],...part(88,118),...part(1,2),north.posts[1]]
]
// Walk clockwise along the physical fence, closing a run only across a portal.
// This outline also drives the map fill and "inside/outside" checks.
export const enclosure=fenceRuns.flat()
export const portalNames=['新桥门','小桥门','正大门','南门','西门','求是小路','北门']
export const openings=fenceRuns.map((path,i)=>{
  const a=path[path.length-1],b=fenceRuns[(i+1)%fenceRuns.length][0]
  return {a,b,at:vec(line(a,b,.5)),w:distance(a,b),name:portalNames[i],yaw:heading(vec(a),vec(b))}
})
export type Fence={a:Point,b:Point,lo:number,hi:number,style:'rail'|'brick'|'hill'|'gate'}
export const panels:Fence[]=[]
export const wallLines:[Point,Point][]=[]
for(const run of fenceRuns)eachEdge(run,(a,b)=>{
  if(distance(a,b)<.02)return
  wallLines.push([a,b])
  const onGate=Math.abs(a[1]-4.7)<.01&&Math.abs(b[1]-4.7)<.01
  const hill=Math.min(a[1],b[1])< -585
  const style=onGate?'gate':hill?'hill':a[0]<-125&&a[1]<0||a[1]<-450?'brick':'rail'
  const count=Math.ceil(distance(a,b)/(hill?2.26:11.54))
  let prev=a,lo=groundY(...a)
  for(let i=1;i<=count;i++){
    const next=i===count?b:line(a,b,i/count),hi=groundY(...next)
    panels.push({a:prev,b:next,lo,hi,style})
    prev=next;lo=hi
  }
})
// Use a segment test even for short moves. A coarse navigation grid would
// otherwise skip narrow fences on a diagonal or when snapping to its nodes.
export function blocksLine(a:V2,b:V2,margin=0){
  const left=Math.min(a.x,b.x)-margin,right=Math.max(a.x,b.x)+margin
  const top=Math.min(a.z,b.z)-margin,bottom=Math.max(a.z,b.z)+margin
  for(const [c,d] of wallLines){
    if(Math.max(c[0],d[0])<left||Math.min(c[0],d[0])>right||
       Math.max(c[1],d[1])<top||Math.min(c[1],d[1])>bottom)continue
    const u=(d[0]-c[0])*(a.z-c[1])-(d[1]-c[1])*(a.x-c[0])
    const v=(d[0]-c[0])*(b.z-c[1])-(d[1]-c[1])*(b.x-c[0])
    const l=(b.x-a.x)*(c[1]-a.z)-(b.z-a.z)*(c[0]-a.x)
    const r=(b.x-a.x)*(d[1]-a.z)-(b.z-a.z)*(d[0]-a.x)
    if(u*v<=0&&l*r<=0)return true
    if(margin>0&&(segmentDistance(a.x,a.z,c,d)<margin||segmentDistance(b.x,b.z,c,d)<margin||
      segmentDistance(...c,point(a),point(b))<margin||segmentDistance(...d,point(a),point(b))<margin))return true
  }
  return false
}
