import {cos,sin,inPoly,type Point} from '../../math'
import data from '../../data/yuquan.json'
import {coordinateFrame} from '../shopFrame'
import type {Campus} from '../campus'

// Run both pools south to north. Moving the near end in from the mapped
// water outline leaves space for the ladders and the poolside path.
function basin(x:number,z:number,length:number,angle:number){
  const dx=length*cos(angle)/2,dz=length*sin(angle)/2
  const frame=coordinateFrame([[x-dx,z-dz],[x+dx,z+dz]])
  const half=10,lanes=8
  const lane=(n:number)=>(n+.5)*2*half/lanes-half
  return {...frame,x,z,length,angle,half,lanes,lane,outline:frame.box(0,length,-half,half)}
}
export type Basin=ReturnType<typeof basin>
export const longPool=basin(data.sites.swim.x,data.sites.swim.z+.922,50,.018)
export const trainingPool=basin(263.732,-14.901,25,.022)
export const pools=[longPool,trainingPool]
export const poolApron:Point[]=[[188.61,-28.7],[283.1,-27.37],[282.63,-1.31],[188.41,-3.82]]
export const waterY=.128,deckY=.166
export const blockEdge=longPool.length+.235
const longLadders=[2.201,19.447,33.927,47.88]
export const poolGates=[[217.916,222.771],[246.397,250.003]] as const
export const meshHeight=2.119
export const poolFence=(x:number)=>{
  const [a,b]=poolApron
  return a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0])
}
export const hedgeRuns=[[192.314,217.758],[222.956,246.204],[250.264,278.032]] as const

// The short pool is under a tensile roof with four bays in each direction.
// The lower chord sets headroom, and the same profile bounds the camera.
export const canopy={start:-1.709,spacing:7.111,span:11.429,bays:4,peak:1.106,chord:.662}
export const ribs=Array.from({length:canopy.bays+1},(_,i)=>canopy.start+i*canopy.spacing)
export const arch=(v:number)=>4.168+1.967*(1-(v/canopy.span)**2)
export const poolRooms=[
  {p:trainingPool.box(27.165,31.37,-11.353,10.95),h:5.691,levels:2},
  {p:longPool.box(-6.724,-3.83,.591,11.375),h:3.148,levels:1}
]
export const steps={u:-5.327,w:1.576,start:-4.916,end:-.028,count:18}
export const stairAt=(i:number)=>steps.start+(steps.end-steps.start)*i/steps.count
export const stairHeight=(i:number)=>deckY+(poolRooms[1].h-deckY)*i/steps.count
export function poolWalk(x:number,z:number){
  if(x<188||x>284||z< -29||z> -1||!inPoly(x,z,poolApron))return 0
  if(x<192){
    const {u,d}=longPool.toLocal(x,z),s=steps
    if(Math.abs(u-s.u)<s.w/2+.07&&d>=s.start&&d<=s.end+.728){
      return stairHeight(Math.min(s.count,1+Math.floor((d-s.start)/(s.end-s.start)*s.count)))
    }
  }
  return deckY
}
export const poolLights=[3.923,18.18,33.31,46.64].flatMap((u,i)=>[-1,1].map(side=>{
  const [x,z]=longPool.pt(u,side*11.591)
  return {x,z,side,h:i%3?7.59:6.35}
}))
export const stands=[longPool.spot(11.38,11.224),longPool.spot(39.781,11.224)]
export const poolTrees=[
  [187.142,-12.04,1.11,0],[188.767,-1.983,1.261,5],[192.494,3.651,1.332,3],
  [198.046,.147,1.237,5],[204.711,2.008,1.307,0],[212.253,1.561,1.291,3],
  [219.141,.374,1.086,5],[228.367,3.261,1.252,0],[233.12,.185,1.142,5],
  [242.834,1.568,1.154,3],[248.176,1.547,1.176,0],[254.44,3.111,1.157,5],
  [261.319,2.978,1.454,3],[269.135,3.141,1.131,5],[277.274,3.451,1.151,0],
  [284.991,3.863,1.404,3],[288.212,-4.264,1.349,5]
] as const
export function poolSolids(w:Campus){
  const l=longPool,t=trainingPool,{span,peak,chord}=canopy
  for(const [left,right] of poolGates){
    for(const x of [left,right])w.post(x,poolFence(x),.087,2.746,'泳池门柱')
    w.solid([[left,poolFence(left)-.114],[right,poolFence(right)-.114],
      [right,poolFence(right)+.114],[left,poolFence(left)+.114]],2.909,'泳池门楣',2.321)
  }
  for(const {x,z,h} of poolLights)w.post(x,z,.129,h,'泳池照明')
  for(const {x,z} of stands)w.post(x,z,.491,2.289,'救生椅')
  for(const {p,h} of poolRooms)w.solid(p,h,'泳池用房')
  for(const s of [-1,1]){
    const x=steps.u+s*steps.w/2
    for(let i=0;i<steps.count;i+=3)w.solid(l.box(x-.057,x+.057,stairAt(i),stairAt(i+3)),stairHeight(i+3)+.947,'泳池楼梯栏杆')
  }
  for(const [a,b] of hedgeRuns)w.solid([[a,poolFence(a)],[b,poolFence(b)],
    [b,poolFence(b)+.43],[a,poolFence(a)+.43]],.673,'泳池绿篱')
  for(const u of ribs)for(const s of [-1,1])w.post(...t.pt(u,s*span),.194,arch(span),'泳棚立柱')
  for(let j=0;j<12;j++){
    const a=span*(j/6-1),b=span*((j+1)/6-1)
    const p=t.box(ribs[0]-.149,ribs.at(-1)!+.149,a,b)
    w.solid(p,Math.max(arch(a),arch(b))+chord+peak,'泳棚',Math.min(arch(a),arch(b))-.096)
  }
  for(let i=0;i<l.lanes;i++){
    const d=l.lane(i)
    w.solid(l.box(l.length,blockEdge+.384,d-.324,d+.324),.811,'出发台')
  }
  for(const pool of pools)for(const u of ladderPositions(pool))for(const s of [-1,1]){
    const d=s*pool.half
    w.solid(pool.box(u-.319,u+.319,Math.min(d,d+s*.56),Math.max(d,d+s*.56)),.946,'泳池扶梯')
  }
}
export function ladderPositions(p:Basin){return p===longPool?longLadders:[2.6,22.4]}
