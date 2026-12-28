import {sites} from '../survey'
import {poolApron,poolFence,poolGates,meshHeight} from './swimming'
import {type Point,distance,line,sin,cos,PI} from '../../math'

// Field-local axes, with the long edge pointing along local Z.
function court(x:number,z:number,angle:number,w:number,d:number){
  const at=(u:number,v:number):Point=>[x+u*cos(angle)+v*sin(angle),z-u*sin(angle)+v*cos(angle)]
  return {x,z,angle,w,d,at}
}
export type Pitch=ReturnType<typeof court>
const {xishan:x,shuren:s}=sites
export const miniPitches=Array.from({length:4},(_,i)=>court(x.x+(i-1.5)*24.13,x.z+(i-1.5)*.526,-.022,20.1,35.86))
export const northPitch=court(s.x,s.z,PI/2+.007,53.99,86.24)
// Six newer pitch centre points take precedence over the older campus-wide
// polygons. The third court sits perpendicular to the other two by Xinqiao.
const exact=(q:{x:number,z:number},angle:number)=>court(q.x,q.z,angle,10.97,23.77)
export const tennis=[
  exact(sites.tenA,PI/2+.003),exact(sites.tenB,PI/2+.003),exact(sites.tenC,.01),
  ...[0,1,2].map(i=>court(369.98+i*29.13,-165.76-7.035*i,PI/2+.248,10.97,23.77)),
  exact(sites.tenD,PI/2+.021),exact(sites.tenE,PI/2+.021),exact(sites.tenF,PI/2+.021)
]
export const northApron:Point[]=[[588.7,-78.8],[639.6,-78.9],[639.6,-42.3],[626.1,-41.8],[626.29,-5.02],[589.03,-4.91]]
export const clubApron:Point[]=[[560.7,-204.67],[595.2,-205.51],[596.56,-150.33],[561.69,-149.64]]
// The two marks between dorm 7 and the track have no explicit sport tag.
export const dormPads=[sites.fieldEastA,sites.fieldEastB].map(p=>court(p.x,p.z,PI/2+.014,12.89,20.86))
export const courtOutline=(p:Pitch)=>[p.at(-p.w/2,-p.d/2),p.at(p.w/2,-p.d/2),p.at(p.w/2,p.d/2),p.at(-p.w/2,p.d/2)]
export const sportsAdditions=[northApron,clubApron,...dormPads.map(courtOutline),sites.adjacentTrack.p]
export const fieldFences:[number,number,number,number,number][]=[]
function run(a:Point,b:Point,h=4.36,door=0){
  const length=distance(a,b)
  if(door){
    run(a,line(a,b,.5-door/(2*length)),h)
    run(line(a,b,.5+door/(2*length)),b,h)
    return
  }
  const n=Math.ceil(length/4.91)
  for(let i=0;i<n;i++)fieldFences.push([...line(a,b,i/n),...line(a,b,(i+1)/n),h])
}
for(const [i,p] of miniPitches.entries()){
  const edge=12.065
  if(i===0)run(p.at(-edge,-19.19),p.at(-edge,19.19),4.63,4.21)
  run(p.at(edge,-19.19),p.at(edge,19.19),4.63,4.21)
  for(const d of [-19.19,19.19])run(p.at(-edge,d),p.at(edge,d),4.63)
}
for(const v of [-1,1]){
  run(northPitch.at(32.39*v,-46.5),northPitch.at(32.39*v,46.5),4.12,5.76)
  run(northPitch.at(-32.39,46.5*v),northPitch.at(32.39,46.5*v),4.12,5.76)
  if(v===1)run([129.2,-317.4],[219.5,-316.8],4.47,4.44)
  run([v>0?219.5:129.2,-316.8],[v>0?219.1:128.8,-262.92],4.47,5.99)
  run([v>0?219.1:128.8,-262.92],[v>0?177.56:171.31,-263.14],4.03,5.4)
  const wall=sites.basketball.p
  run(wall[v>0?1:2],wall[v>0?0:3],3.98,5.72)
  // Keep the two openings centred on the lane to dorm 8.
  const a=wall[v>0?2:3],b=wall[v>0?1:0],u=v>0?456.05:456.18
  run(a,line(a,b,(u-3.17-a[0])/(b[0]-a[0])),3.98)
  run(line(a,b,(u+3.17-a[0])/(b[0]-a[0])),b,3.98)
}
for(const p of [clubApron,northApron])for(let i=0;i<p.length;i++)run(p[i],p[(i+1)%p.length],3.74,i===p.length-1||i===1?5.59:0)
// Two gates on the dorm walk, and a south opening beside the service room.
const [a,b]=poolGates,west=(x:number):Point=>[x,poolFence(x)]
run(poolApron[0],west(a[0]),meshHeight)
run(west(a[1]),west(b[0]),meshHeight)
run(west(b[1]),poolApron[1],meshHeight)
run(poolApron[1],poolApron[2],meshHeight)
run(poolApron[2],poolApron[3],meshHeight)
run(poolApron[3],[188.5,-19.27],meshHeight)
run([188.56,-23.17],poolApron[0],meshHeight)
export const gameLights:[number,number,number,number][]=[]
function lamps(a:Point,b:Point,n:number,h:number,yaw:number){
  for(let i=0;i<n;i++)gameLights.push([...line(a,b,(i+.5)/n),h,yaw])
}
for(const i of [-1,1]){
  lamps([131.4,-290+i*26.49],[216.5,-289.43+i*26.49],6,10.39,i>0?PI:0)
  lamps([425,-424.1+i*17.74],[482.13,-426+i*17.74],4,9.71,i>0?PI:0)
  lamps([566.6,-178.4+i*27.02],[590.57,-178.87+i*27.02],2,8.42,i>0?PI:0)
  lamps([578.8+i*16.72,-203.4],[578.96+i*16.72,-151.58],3,8.28,-i*PI/2)
  lamps([357.83,-163+i*8.95],[438.9,-184.86+i*9.42],4,8.54,(i>0?PI:0)+.248)
  lamps([531+i*45.86,-81.4],[531.27+i*45.86,-22.1],4,12.18,-i*PI/2)
  lamps([591,-59.7+i*18.34],[638,-59.72+i*18.34],4,8.11,i>0?PI:0)
}
export const netSegments=tennis.map(p=>[p.at(-6.04,0),p.at(6.04,0)] as const)
