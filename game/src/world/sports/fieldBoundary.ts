import {type Point,cos,sin,abs} from '../../math'
import {rotation,fieldPoint as pt,fieldBox,halfStraight as a} from './athletics'
import {strip} from '../survey'
import type {Campus} from '../campus'

// The south service strip and its exercise racks run straight across the
// end of the track. The long eastern fence has a gate at the dormitory
// crossing, and ends before the paths around the two curves.
export const racks=[-32.57,-25.81,-19.11,-12.36,12.352,19.12,25.826,32.587]
export const poles=[-5.121,-1.432,2.267]
export const southEdge=-92.317
export const perimeter:[number,number,number,number,number][]=[]
function line(u:number,v:number,end:number,d:number,h:number){
  const n=Math.ceil(Math.hypot(end-u,d-v)/3.821)
  const p=(j:number)=>pt(u+(end-u)*j/n,v+(d-v)*j/n)
  for(let j=0;j<n;j++)perimeter.push([...p(j),...p(j+1),h])
}
line(southEdge,-44.63,southEdge,-3.178,3.293)
line(southEdge,3.806,southEdge,41.758,3.293)
line(-71.437,51.736,-2.759,51.761,2.637)
line(4.188,51.761,64.256,51.726,2.637)
line(89.713,-41.684,89.718,-21.604,2.617)
line(89.718,-21.604,89.711,-6.181,2.617)
line(89.711,.318,89.717,18.033,2.617)

// A low ochre storeroom and projecting wire enclosure stand tangent
// to the NE bend in the old relay photos. Positive d goes away from it.
const angle=.7397,s=sin(angle),c=cos(angle),offset=52.255
export const storeYaw=angle+rotation
export function storeAt(x:number,d:number):Point{
  return pt(a+(offset+d)*c-s*x,(offset+d)*s+c*x)
}
export const storeOutline=(l:number,r:number,d:number,e:number)=>
  [storeAt(l,d),storeAt(r,d),storeAt(r,e),storeAt(l,e)]
export const shedGrid=[-2.61,1.016,4.628,8.237,11.83]

export const cagePosts:Point[]=[[54.991,24.437],[56.375,26.286],[60.373,26.111],
  [63.347,23.568],[63.622,19.637],[61.436,17.353],[58.171,17.218]]
export const throwCircle:Point=[59.546,21.797]

export function fieldObjects(w:Campus){
  for(let i=1;i<cagePosts.length;i++)w.solid(strip(pt(...cagePosts[i-1]),pt(...cagePosts[i]),.089),5.438,'投掷护笼')
  for(const v of racks)w.solid(fieldBox(southEdge+.693,southEdge+.999,v-3.055,v+3.055),2.433,'肋木')
  for(const v of poles)w.post(...pt(southEdge-1.075,v),.117,10.5,'场边旗杆')
  w.solid(storeOutline(-8.214,9.397,0,4.805),3.634,'田径场器材房')
  w.solid(storeOutline(-2.814,12.062,-5.059,.883),4.378,'器材棚',3.452)
  w.solid(storeOutline(1.027,11.824,-4.521,.01),2.196,'器材围栏')
  for(const u of [-2.626,11.821])w.post(...storeAt(u,-4.467),.108,4.021,'器材棚柱')
}

// Trees are an edge treatment, not scatter on the competition surface.
// Both dorm gates, the southern footpath and the aisles stay unobstructed.
export const fieldTrees:[number,number,number,number][]=[]
function plant(u:number,v:number,scale:number,kind=0){
  const [x,z]=pt(u,v)
  fieldTrees.push([x,z,scale,kind])
}
for(let i=0;i<20;i++){
  const u=-68.752+7.392*i
  if(abs(u)<5.5||abs(u+14.2)<3)continue
  plant(u,49.619+.719*sin(i*21.837),1.135+.155*cos(i*8.418),i%5===2?5:0)
  if(i%4!==0)plant(u+3.56,54.565+1.163*cos(i*4.13),.926+.176*cos(1.965*i),i%3?0:2)
}
for(let i=0;i<14;i++){
  const v=-50.646+i*7.676
  if(abs(v)<4.25)continue
  plant(-102.657+1.229*cos(i*4.178),v,(abs(v)<40?.565:.894)+.104*sin(i*9.751),abs(v)<40?0:5)
}
for(let i=0;i<15;i++){
  const v=-41.38+4.046*i
  if(v<.16&&v> -6)continue
  const u=abs(v)>17?87.615:90.063
  plant(u-1.292*abs(sin(i*3.734)),v,1.153+.147*sin(i*5.176),i%5===0?5:i%4===2?2:0)
}
for(let i=0;i<13;i++){
  const u=-75.42+12.536*i
  if(abs(u)<29||abs(u)>73)continue
  plant(u, -66.641-cos(i*3),1.301+.171*sin(i*7.583),5)
}
for(const [u,v,r,k] of [
  [-86.216,-46.921,1.351,5],[-88.377,-42.594,.917,0],[-93.52,-51.034,1.197,0],
  [-90.477,44.063,1.15,5],[-88.827,50.06,1.257,0],[-83.376,53.24,1.06,0],
  [-84.143,47.416,.991,2],[-69.785,45.849,1.197,5],[-62.455,46.091,1.096,0],
  [67.336,47.224,1.228,5],[72.973,48.841,1.317,0],[76.07,52.044,.953,2],
  [77.677,43.036,1.173,0],[83.676,45.557,.917,0],[87.178,51.243,1.065,5],
  [83.111,-50.893,1.12,0],[85.655,-35.265,1.037,2],[78.843,-31.281,1.132,0],
  [83.804,-25.565,1.18,5],[86.536,17.6,.914,2],[97.667,26.018,1.27,5],
  [100.172,-19.236,1.193,0],[99.615,-9.487,1.291,5],
  [-95.788,-34.548,.562,1],[-96.275,43.461,1.11,0],[-92.859,53.219,.981,0]
])plant(u,v,r,k)
