import type {Campus} from './campus'
import {shopFrame} from './shopFrame'
import {type Point,clamp} from './math'

// Local frames follow the surveyed outlines. Heights below are reconstructed
// from the visible storeys. The base of each frame is its building's terrace.
export const seventh=shopFrame(288874057,0,1)
export const eighth=shopFrame(255607737,1,0)
export const chemistry=shopFrame(eighth.id,2,1)
export const stacks=shopFrame(255607738,0,11)
export const towerTop=30.42,wingTop=11.82,labTop=30.19
export const stackEnd=30.372,stackRoof=24.124
export const stairSide=39.21
const {p:q,pt}=seventh
export const towerPlan:Point[]=[pt(stairSide,0),q[1],q[2],[123.891,-566.716],q[8],q[9]]
export const liftBox=seventh.box(39.52,44.29,-10.852,-5.69)
export const chemistryEntrance=10.877
export const chemistryDrive:Point[]=[[-78.336,-549.458],[-87.384,-549.187],[-93.028,-546.809],[-100.116,-545.862],chemistry.pt(chemistryEntrance,7.714),chemistry.pt(chemistryEntrance,3.119)]
export const hillCourts=[chemistry.box(-.34,30.987,.013,12.656),chemistry.box(-.329,24.198,11.927,20.178),
  seventh.box(stairSide-7.32,67.243,-.206,6.733),seventh.box(10.418,stairSide-5.11,-.129,2.671),
  seventh.box(34.554,40.226,4.776,12.278)]
export function laboratorySteps(x:number,z:number){
  if(x< -114||x> -98||z> -551||z< -557.3)return 0
  const {u,d}=chemistry.toLocal(x,z)
  if(Math.abs(u-chemistryEntrance)>6.11||d<.13||d>4.892)return 0
  return .123+Math.min(4,Math.floor((4.892-d)/.388))*.117
}
export const stackPylons=[3.376,stacks.w-3.376]
export const stairCores=[37.159,stacks.w-37.159]
export function hillsideBlocks(w:Campus){
  // The extended portico is much lower than the books and reading rooms.
  const p=stacks.p
  w.solid([p[0],p[1],p[2],p[9],p[10],p[11]],23.8,'楼宇')
  w.solid([p[4],p[5],p[6],p[7]],9.711,'图书馆门廊')
  w.solid([[-35.48,-536.625],[39.48,-536.625],[39.48,-515.015],[-35.48,-515.015]],28.114,'图书馆阅览层')
  w.solid([[-12.27,-536.816],[16.27,-536.816],[16.27,-514.896],[-12.27,-514.896]],31.202,'图书馆阅览层')
  w.solid([[-9.73,-537.26],[13.73,-537.26],[13.73,-514.32],[-9.73,-514.32]],32.71,'图书馆顶层')
  for(const u of stackPylons)w.solid(stacks.box(u-3.386,u+3.386,-10.081,.821),stackEnd,'书库端楼')
  for(const u of stairCores)w.solid(stacks.box(u-4.188,u+4.188,-.029,.99),stackRoof,'书库楼梯间')
  w.solid(stacks.box(4.26,stacks.w-4.26,-6.56,.812),stackRoof,'书库屋檐',22.731)
  // Lecture and screening rooms form a broad, low podium behind the tower.
  w.solid(stacks.box(11.098,27.93,-17.255,-6.993),29.208,'书库机房')
  w.solid(q,wingTop,'楼宇')
  w.solid(towerPlan,towerTop,'教七高楼')
  w.solid(liftBox,33.394,'教七机房')
  towerRails(w)
  w.solid(seventh.box(stairSide,seventh.w,0,.694),towerTop,'教七外墙')
  w.solid(seventh.box(50.42,56.75,.41,1.519),28.926,'教七悬窗',23.93)
  w.solid(eighth.p,labTop,'楼宇')
  w.solid(chemistry.box(.35,23.81,-.08,3.48),4.496,'教八入口雨篷',3.609)
  for(const sign of [-1,1]){
    const u=chemistryEntrance+6.188*sign
    w.solid(chemistry.box(u-.132,u+.132,.35,5.005),.875,'门廊扶手')
  }
  for(const i of [2.58,19.21]){
    const {x,z}=chemistry.spot(i,2.736)
    w.post(x,z,.318,3.81,'门廊柱')
  }
}
// Independent flights share one footprint but not the same altitude. Query
// only the highest tread the soles can reach, not its counterpart one level up.
// Both the collision and mesh use the same riser and landing dimensions.
export const outerSteps={a:32.374,b:33.993,c:37.62,d:stairSide,back:.256,mid:2.129,front:4.011,count:12,levels:8}
export const lift=towerTop/outerSteps.levels,stepHeight=lift/(2*outerSteps.count)
export const nearFlights=(x:number,z:number)=>x>87.61&&x<94.05&&z> -602.91&&z< -593.62
export function inFlights(x:number,z:number){
  if(!nearFlights(x,z))return false
  const {u,d}=seventh.toLocal(x,z),s=outerSteps
  return u>=s.a&&u<=s.d&&d>=s.back&&d<=s.front
}
function treadOffset(x:number,z:number){
  const {u,d}=seventh.toLocal(x,z),s=outerSteps
  const ratio=clamp((s.c-u)/(s.c-s.b))
  return (d>s.mid?Math.ceil(s.count*ratio):2*s.count-Math.floor(s.count*ratio))*stepHeight
}
export function flightFloor(x:number,z:number,y:number){
  if(!inFlights(x,z))return -Infinity
  const a=treadOffset(x,z)%lift
  const h=a+Math.floor((y+.227-a)/lift)*lift
  return Math.min(h,a+(outerSteps.levels-(a<1e-6?0:1))*lift)
}
export function flightCeiling(x:number,z:number,y:number){
  if(!inFlights(x,z))return Infinity
  const a=treadOffset(x,z)%lift-.21
  const h=a+Math.ceil((y-.004-a)/lift)*lift
  return h<=towerTop-.193?h:Infinity
}
function towerRails(w:Campus){
  const {a,b,c,d,back,front,mid}=outerSteps
  const fence=(p:Point[],hi=towerTop+1.07,lo=0,minR=0)=>w.solid(p,hi,'教七外楼梯',lo,minR)
  const box=seventh.box
  fence(box(d-.43,d+4.28,-.638,mid+.051),towerTop,towerTop-.207)
  fence(box(a-.12,a+.061,back-.08,front+.078))
  fence(box(a,d,back-.131,back+.05),towerTop-.01)
  fence(box(d-.067,d+.055,back,front),towerTop-.002)
  fence(box(a,c+.007,front-.051,front+.074))
  fence(box(c,d,front-.051,front+.074),towerTop+1.07,lift-.22)
  fence(box(b-.013,c+.006,back,mid),lift/2)
  fence(box(b+.065,c-.065,mid-.052,mid+.052),towerTop-.93)
  fence(box(c,d,front-.073,front+.084),lift-.221,0,.35)
}
export function copperRoof(x:number,z:number){
  if(x< -9.73||x>13.73||z< -537.26||z> -514.32)return -Infinity
  return 34.81-2.08*Math.max(Math.abs(x-2)/11.73,(z+518.43)/4.11,(-518.43-z)/18.83)
}
export const hallHeights:Record<number,number>={[seventh.id]:towerTop,[eighth.id]:labTop}
