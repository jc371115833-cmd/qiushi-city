import {rect,type Point} from '../../math'
import {civilSteps} from './civilTech'
import {courtFloor} from './zhiCourt'
import {shopFrame} from '../shopFrame'
import type {Campus} from '../campus'

// Use the southeast façade as datum. u runs along the red house toward
// the vehicle entrance, d runs out toward Zhiquan Road. The historic
// workshop and the newer research wings have separate floor heights.
export const redHouse=shopFrame(526831013,2,3)
export const redHeight=9.741,redRidge=11.817
const f=redHouse
export const portico={
  u:f.w*.5,bays:5,span:3.639,depth:1.382,pier:.565,top:.512,steps:3,tread:.393,
  soffit:4.21,parapet:5.344,lintel:8.647
}
const t=portico
export const bayStart=t.u-t.bays*t.span*.5,bayEnd=bayStart+t.span*t.bays
export const redPiers=Array.from({length:t.bays+1},(_,i)=>bayStart+t.span*i)
export const redApron=f.box(-2.003,f.w+5.924,.037,4.977)
export const redApproach=f.box(t.u-2.34,t.u+2.34,4.893,24.171)
export const redGardenPath=f.box(-1.45,f.w+5.837,10.112,12.573)
export const redPaving=[
  redApron,redApproach,redGardenPath,f.box(-1.536,.843,4.431,11.653),
  f.box(51.283,53.878,4.129,11.143),f.box(-1.576,57.352,20.764,22.069)
]
export const driveway:Point[]=[
  [221.1,-387],[221.352,-395.234],[221.534,-409.875],[221.61,-430.12],
  [221.655,-444.3],[221.728,-461.11],[221.633,-474.49],[221.795,-489.047],[222.042,-503.083],[222.144,-522.477]
]
export const gatePosts=[{x:216.794,z:-400.151,side:1},{x:225.978,z:-399.926,side:-1}]
export const redFences:[number,number,boolean][]=[
  [-1.73,4.217,true],[4.217,11.893,false],[11.893,18.615,true],[18.615,23.867,false],
  [28.927,34.146,false],[34.146,42.26,true],[42.26,49.11,false],[49.11,56.656,true]
]
export const gateLantern=f.spot(50.619,22.143)
export const fenceDepth=15.574
export const lawnBeds=[
  f.box(1.379,23.216,5.512,9.623),f.box(29.468,50.615,5.512,9.623),
  f.box(-1.565,23.735,16.132,20.711),f.box(29.175,56.349,16.132,20.711)
]
const trunkDepth=1.832
export const redCamphor={
  ...f.spot(40.274,trunkDepth),id:'010631200009',height:23,spread:17,diameter:.75,
  rot:Math.atan2(f.a[1]-f.b[1],f.b[0]-f.a[0]),wall:{distance:trunkDepth,top:redRidge}
}
export const eastCamphor={...f.spot(47.796,13.993),id:'010631200010',height:26,spread:21,diameter:.9,rot:2.734}
export const redTrees=[
  {...f.spot(13.513,7.946),scale:1.035,kind:5},
  {...f.spot(3.93,13.952),scale:.93,kind:5},
  {...f.spot(19.124,13.959),scale:.892,kind:5},
  {...f.spot(35.817,13.934),scale:.949,kind:5},
  {...f.spot(49.772,7.983),scale:.704,kind:3}
]

export const porchDepth=t.depth+.14+t.steps*t.tread
export function zhiSteps(x:number,z:number){
  if(x<115||x>255||z> -392||z< -509)return 0
  if(z< -430)return courtFloor(x,z)
  if(x<151)return civilSteps(x,z)
  const {u,d}=f.toLocal(x,z)
  if(u<bayStart-.73||u>bayEnd+.73||d<0||d>porchDepth)return 0
  return t.top*Math.min(t.steps,Math.floor((porchDepth-d)/t.tread)+1)/t.steps
}

export function redHouseSolids(w:Campus){
  // Continuous visual ridge with narrow support strips for glider landings.
  const half=6.183,reach=6.87
  for(let i=0;i<23;i++){
    const a=-reach+i*2*reach/23,b=-reach+(i+1)*2*reach/23
    const h=redRidge-(redRidge-redHeight+.188)*Math.abs((a+b)/2)/reach
    w.solid(f.box(-.535,f.w+.535,a-half,b-half),h,'红楼坡顶',redHeight-.44)
  }
  const main=f.box(bayStart-.382,bayEnd+.382,0,t.depth+.285)
  w.solid(main,redHeight-.37,'红楼檐下',t.lintel)
  w.solid(main,t.parapet,'红楼廊板',t.soffit)
  for(const u of redPiers){
    const r=t.pier*.5
    w.solid(f.box(u-r,u+r,t.depth-r,t.depth+r),t.lintel,'红楼砖柱')
  }
  for(const [u,v,brick] of redFences)
    w.solid(f.box(u,v,fenceDepth-.15,fenceDepth+.15),brick?1.377:1.296,'红楼院墙')
  w.solid(f.box(56.334,56.656,7.531,fenceDepth),1.286,'红楼院墙')
  w.solid(f.box(-1.73,-1.411,0,fenceDepth),1.286,'红楼院墙')
  w.post(gateLantern.x,gateLantern.z,.109,3.963,'智泉庭灯')
  for(const p of gatePosts)w.solid(rect(p.x,p.z,.614,.77),1.246,'智泉道闸')
}
