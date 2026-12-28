import {PI,abs,cos,sin,heading,clamp,type V2,type V3,type Point} from '../../math'
import {padY} from '../grades'
import type {Campus} from '../campus'

// Long hall between Xinqiao football field and the canal, OSM 28907124.
// d follows the touchline. u crosses the two parallel rows of tables.
export const PING=28907124,pingYaw=PI/2-.00673,depth=84.92,half=9.633
export const frontX=495.174,frontZ=-6.714,base=padY(536,-7)
const s=sin(pingYaw),c=cos(pingYaw)
export const hallPoint=(u:number,d:number):Point=>[frontX+c*u+s*d,frontZ+s*u-c*d]
export const pingAt=(u:number,d:number)=>{const [x,z]=hallPoint(u,d);return {x,z}}
export function pingLocal({x,z}:V2){
  return {u:c*(x-frontX)+s*(z-frontZ),d:s*(x-frontX)-c*(z-frontZ)}
}
export const block=(l:number,r:number,a:number,b:number):Point[]=>[hallPoint(l,a),hallPoint(r,a),hallPoint(r,b),hallPoint(l,b)]
export const pingFootprint=block(-half,half,0,depth)
export const hallEnd=10.48,entryWidth=2.061,passWidth=1.714
export const counterAt=-3.62,benchU=8.982,apron=block(-half,half,-5.341,.27)
export const frontHeight=4.733,wallHeight=5.809,roofY=7.243
export const floorY=.076
export const pingGate=pingAt(0,0)
const approach=pingAt(-1.954,-11.524)
export const pingVisit={...approach,yaw:heading(approach,pingGate),name:'乒乓球房',zone:'新桥门足球场旁'}
export const pingWalk:Point[]=[[468.7,-6.1],[471.639,-7.207],hallPoint(-1.954,-11.524),hallPoint(0,-4.11),hallPoint(0,-.741)]
export const hallPhoto={...pingAt(0,.21),y:3.76}
export const laneU=4.95,pitch=5.372,firstD=14.943,nRows=13
export const tableLength=2.74,tableWidth=1.525,netHeight=.1525,tableHeight=.76
export const rowD=(i:number)=>firstD+i*pitch
export const guardU=1.096,guardHalf=1.616
export const tableNumber=(row:number,side:number)=>row*2+(side>0?2:1)
export type PingTable={u:number,d:number,row:number,no:number,side:number}
export const pingTables:PingTable[]=Array.from({length:nRows},(_,row)=>[-1,1].map(side=>({
  u:laneU*side,d:rowD(row),row,no:tableNumber(row,side),side
}))).flat()
export const benches=[1,4,7,10].flatMap(i=>[-1,1].map(side=>({u:side*benchU,d:rowD(i)+pitch*.5})))
export function insidePing(p:V3,margin=0){
  if(p.x<frontX-2-margin||p.x>frontX+depth+2+margin||p.z< -18-margin||p.z>4+margin)return false
  const {u,d}=pingLocal(p)
  return d>=-margin&&d<=depth+margin&&abs(u)<half+margin&&p.y<base+(d<hallEnd?frontHeight-.4:wallHeight-.12)+margin
}
export function pingFloor(x:number,z:number){
  if(x<494||x>581||z< -18||z>4)return 0
  const {u,d}=pingLocal({x,z})
  return abs(u)<half&&d>=-.073&&d<=depth?base-padY(x,z):0
}
export const tableNear=({u,d}:{u:number,d:number})=>{
  const row=clamp(Math.round((d-firstD)/pitch),0,nRows-1)
  return pingTables[2*row+(u>0?1:0)]
}
export function pingSolids(w:Campus){
  function put(l:number,r:number,a:number,b:number,h:number,tag:string,low=-1,limit=0){
    w.solid(block(l,r,a,b),h,tag,low,limit,base)
  }
  const entry=(u:number,d:number,h:number)=>{
    for(const k of [-1,1])put(k*u,k*half,d,d+.277,h,'球房门厅')
    put(-u,u,d,d+.277,h,'球房门楣',2.822)
  }
  entry(entryWidth,0,frontHeight);entry(passWidth,hallEnd,wallHeight)
  put(-entryWidth,entryWidth,0,.453,3,'球房步行入口',-1,.366)
  put(-half,half,depth-.271,depth,wallHeight,'球房后墙')
  put(-half,half,0,hallEnd,frontHeight, '球房门厅屋顶',3.796)
  put(-5.524,5.524,-2.914,.142,3.409,'球房门廊',3.09)
  for(let i=-4;i<4;i++){
    const edge=half/4,y=roofY-Math.min(abs(i),abs(i+1))*.374
    put(edge*i,edge*(i+1),hallEnd,depth,y,'球房屋顶',5.623)
  }
  for(const k of [-1,1]){
    put(k*(half-.231),k*half,0,hallEnd,frontHeight,'球房侧墙')
    put(k*(half-.231),k*half,hallEnd,depth,wallHeight,'球房侧墙')
    put(k*4.324,k*8.94,hallEnd-.75,hallEnd,2.402,'储物柜')
    put(k*(half-.311),k*(half-.611),2.8,8.82,2.234,'球房公告栏')
    for(const d of [1.17,8.774,depth-1.177])
      put(k*7.861-.345,k*7.861+.345,d-.347,d+.347,1.743,'盆栽')
  }
  put(-7.48,counterAt,4.69,5.642,1.223,'球拍借用处')
  put(3.68,7.666,3.775,4.276,1.02,'球房长凳')
  for(const {u,d} of benches)put(u-.263,u+.263,d-1.616,d+1.616,.956,'球房长凳')
  for(const {u,d,side} of pingTables){
    put(u-tableLength/2,u+tableLength/2,d-tableWidth/2,d+tableWidth/2,floorY+tableHeight,'乒乓球台')
    put(u-.041,u+.041,d-.913,d+.913,floorY+tableHeight+netHeight,'球网')
    put(side*guardU-.052,side*guardU+.052,d-guardHalf,d+guardHalf,.821,'挡球板')
  }
}
