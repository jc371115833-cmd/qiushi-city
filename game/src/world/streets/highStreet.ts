import type {Building,Campus} from '../campus'
import {type Point,type V2,heading} from '../../math'
import {shopFrame,coordinateFrame} from '../shopFrame'
import {strip} from '../survey'

// The food and service units face two different roads. The two projecting
// wings of the old education supermarket aren't in the OSM roof polygon.
export const SHUREN=541829403,BULL=541825906,MARKET=529027115
export const shuren=shopFrame(SHUREN,3,0),bull=shopFrame(BULL,1,2),market=shopFrame(MARKET,2,1)
const wing=(id:number,a:number,b:number,depth:number)=>
  coordinateFrame(market.box(a,b,7.931-depth,7.931),3,2,id)
export const westShops=wing(-3101,-21.4,13.849,12.579)
export const eastShops=wing(-3102,38.498,62.983,13.181)
export const ext=coordinateFrame(market.box(-21.4,0,-18.419,-4.633),3,2,-3103)
export const extraShops:Building[]=[westShops,eastShops,ext].map(({p,id},i)=>({
  id,name:'',kind:'retail',p,h:[4.629,4.8,5.674][i],levels:1,campus:true
}))
export const newBridgeHeight=4.868
export const retailShells=new Set([SHUREN,BULL,...extraShops.map(v=>v.id)])
export const retailAccess=new Set([SHUREN,MARKET,...extraShops.map(v=>v.id)])
export type StreetFrame=typeof shuren
// A shared 3D cafe interior sits behind both frontages. Origins inside
// each storefront are at the middle of the entrance facing the pavement.
export const cafes=[
  {f:shuren,u:34.214,name:'瑞幸咖啡 · 新桥门店',x0:28.32,x1:40.299,title:'新桥门店',height:4.868},
  {f:westShops,u:24.229,name:'瑞幸咖啡 · 智泉路店',x0:19.268,x1:29.19,title:'玉泉校区店',height:4.629}
]
export const espressoCounters=cafes.map(({f,u,name})=>({
  ...f.spot(u,-2.302),name,yaw:heading(f.spot(u,1),f.spot(u,0))
}))
function visit(f:StreetFrame,u:number,d:number,name:string,zone:string,offset=0){
  const pos=f.spot(u+offset,d),frontage=f.spot(u,-.573)
  return {...pos,yaw:heading(pos,frontage),name,zone,frontage}
}
export const newCoffee=visit(shuren,cafes[0].u,12.93,cafes[0].name,'树人路 · 新桥门内、十一舍旁')
export const townVisits=[
  visit(westShops,cafes[1].u,8.823,cafes[1].name,'校医院对面 · 求是便利 7 号'),
  visit(westShops,32.228,7.537,'求是茶业','玉泉超市南侧 · 近似铺位'),
  visit(eastShops,11.338,7.839,'达克布蕾','玉泉超市北侧 · 求是便利 15 号'),
  visit(westShops,6.159,7.363,'果果茶','校医院对面 · 近似铺位'),
  visit(eastShops,3.639,8.371,'亮点眼镜','玉泉超市北侧 · 近似铺位'),
  visit(eastShops,20.074,9.41,'肯德基','玉泉超市北侧 · 求是便利 18 号'),
  visit(shuren,11.641,9.314,'新桥门收发室','树人路 · 旧街景'),
  visit(bull,7.485,9.541,'紫牛社','小桥门旁 · 历史店址'),
  visit(shuren,23.371,5.918,'中国电信','树人路 · 旧街景')
]
export const serviceWalks=[
  shuren.box(4.311,44.391,-.082,3.973),bull.box(-3.001,13.104,0,3.998),
  market.box(-22.92,65.022,-.02,12.79)
]
export const dividerRuns:[Point,Point][]=[
  [[466.935,-13.131],[466.55,-25.414]],[[466.252,-36.109],[466.162,-39.418]],
  [[465.941,-45.705],[465.823,-51.171]],[[465.684,-63.346],[465.211,-86.748]]
]
export const streetLamps:Point[]=[[460.45,-8.813],[460.327,-18.906],[460.116,-38.386],[471.961,-22.78]]
export const shopPlanes:Point[]=[
  [460.978,-5.661],[460.793,-13.338],[460.746,-24.217],[460.465,-35.073],
  [459.421,-55.51],[458.97,-66.42],[458.923,-76.793],[458.681,-86.29],
  [472.688,-7.449],[472.532,-16.43],[472.294,-26.57],[472.19,-36.17],[471.687,-47.068],
  [471.417,-59.555],[471.25,-70.83],[470.872,-82.949],[470.719,-94.235],
  ...[-20.362,-11.419,-3.449,7.343,14.673,38.343,45.531,54.246,63.33].map(v=>market.pt(v,11.711))
]
export function serviceClear(x:number,z:number){
  return (x>457&&x<476&&z> -103&&z<1.5)||(x>596&&x<686&&z> -419&&z< -395)
}
export function inCoffee(x:number,z:number,extra=0){
  const c=x<550?cafes[0]:cafes[1]
  if(x<450-extra||x>631+extra||x<550&&(z< -38-extra||z> -24+extra)||x>=550&&(z< -417-extra||z> -405+extra))return
  const p=c.f.toLocal(x,z)
  if(p.d> -6.096-extra&&p.d<.46+extra&&p.u>c.x0-extra&&p.u<c.x1+extra)return p
  return undefined
}
export function atEspresso(p:V2){
  const v=inCoffee(p.x,p.z)
  if(!v)return -1
  const i=p.x<550?0:1
  return v.d> -3.31&&v.d<-.711&&Math.abs(v.u-cafes[i].u)<2.997?i+6:-1
}
export function cafeTile(x:number,z:number){
  const v=inCoffee(x,z)
  return v?.d!=null&&v.d<.376?.166:0
}
export function streetWalls(w:Campus){
  const wall=(f:StreetFrame)=>(a:number,b:number,d:number,e:number,h:number,name='楼宇',bottom=-1)=>
    w.solid(f.box(a,b,d,e),h,name,bottom)
  for(const c of cafes){
    const {f,x0,x1,height:h,u}=c,b=wall(f)
    const far=f===shuren?-15.04:-12.565
    b(0,x0,far,.104,h)
    if(f.w-x1>.026)b(x1,f.w,far,.104,h)
    if(f!==shuren)b(x0,x1,far,-5.632,h)
    if(f===shuren)b(x0,x1,far,-5.661,h)
    b(x0,x1,-5.721,.541,h,'咖啡店顶',3.135)
    b(x0,x0+.184,-5.831,.098,3.285)
    b(x1-.182,x1,-5.831,.095,3.285)
    b(x0,x1,-5.86,-5.589,3.285)
    b(x0,u-1.229,-.122,.081,3.285,'落地窗')
    b(u+1.229,x1,-.122,.081,3.285,'落地窗')
    b(u-2.622,u+3.274,-4.291,-3.31,1.324,'咖啡吧台')
    b(x0+.13,x1-.131,-5.657,-4.879,2.369,'操作台')
    b(x0+.13,x0+.925,-4.783,-.621,1.126,'靠窗座位')
    b(x1-.806,x1-.152,-4.576,-2.966,2.247,'冷藏柜')
    for(const d of [-1.375,-3.491])w.post(...f.pt(x0+1.463,d),.351,.909,'咖啡桌')
    b(x0+.181,x0+2.197,-.828,-.215,1.168,'窗台')
    b(x0+1.024,x0+1.704,.304,1,1.235,'咖啡立牌')
  }
  wall(eastShops)(0,eastShops.w,-13.129,.126,4.8)
  w.solid(ext.p,5.674,'楼宇')
  wall(market)(14.359,20.763,6.735,10.625,1.262,'超市花坛')
  for(const [x,z] of streetLamps)w.post(x,z,.142,5.497,'路灯')
  for(const [a,b] of dividerRuns)w.solid(strip(a,b,.123),.967,'树人路分隔栏')
}
