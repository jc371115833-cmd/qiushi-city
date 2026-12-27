import {shopFrame} from '../shopFrame'
import type {Campus} from '../campus'
import {padY} from '../grades'
import {abs,type V3} from '../../math'
import type {MealSet} from './yishan'

// The building joins the back wall of the second canteen. Frontage
// faces the service lane beside Yishan. Its exact door bay is estimated.
export const ETHNIC=529027112
export const ethnic=shopFrame(ETHNIC,2,1)
const f=ethnic
export const hallFloor=padY(...f.pt(14,0)),hallTop=7.662
export const startBay=8.228,bay=(f.w-startBay-.184)/5,door=startBay+2.5*bay
export const opening=1.084,back=15.874,serving=12.46,deck=3.993
export const facing=Math.atan2(f.b[1]-f.a[1],f.b[0]-f.a[0])
export const ethnicVisit={name:'民族餐厅',...f.spot(door-.87,8.248),yaw:facing+.105,zone:'怡膳堂西侧 · 校园卡服务部旁'}
export const ethnicPath=[f.pt(door-.87,8.248),f.pt(door-.29,4.798),f.pt(door,1.467)]
export const apron=f.box(-.05,f.w+.19,-.473,2.476)
export const posts=Array.from({length:4},(_,j)=>startBay+bay*(j+1))
export const localSeats:MealSet[]=[]
for(const sign of [-1,1])for(const n of [1.888,4.246,6.614])for(const d of [1.862,4.327,6.792,9.257])
  localSeats.push({u:door+sign*n,d,style:n>6?'pair':'oak',across:n>6,upper:false})
export function inEthnic(p:V3,pad=0){
  if(p.x<522-pad||p.x>542+pad||p.z> -217+pad||p.z< -236-pad||p.y>=hallFloor+deck+pad)return false
  const {u,d}=f.toLocal(p.x,p.z)
  return u>startBay-pad&&u<f.w+pad&&d<=pad&&d>=-back-pad
}
export function ethnicOrder(p:V3){
  if(!inEthnic(p)||abs(p.y-hallFloor)>.261)return false
  const {u,d}=f.toLocal(p.x,p.z)
  return d<-10.578&&d>-serving&&abs(u-door)<4.969
}
export function ethnicWalls(w:Campus){
  const wall=(l:number,r:number,d:number,e:number,h:number,tag:string,low=-1,limit=0)=>
    w.solid(f.box(l,r,d,e),h,tag,low,limit,hallFloor)
  const rear=f.p.map(([x,z])=>f.toLocal(x,z))
  w.solid([f.pt(-back*rear[3].u/rear[3].d,-back),f.pt(f.w-(rear[0].u-f.w)*back/rear[0].d,-back),
    f.p[0],f.p[3]],hallTop,'后厨',-1,0,hallFloor)
  w.solid([f.a,f.pt(startBay,0),f.pt(startBay,-back),f.pt(-back*rear[3].u/rear[3].d,-back)],
    hallTop,'后勤用房',-1,0,hallFloor)
  wall(startBay,f.w,-back,0,hallTop,'民族餐厅楼板',deck-.245)
  wall(startBay,door-opening,-.287,0,deck,'一楼窗台')
  wall(door+opening,f.w,-.287,0,deck,'一楼窗台')
  wall(door-opening,door+opening,-.271,.051,deck,'门框',2.668)
  wall(door-opening,door+opening,-.285,1.192,deck,'步行入口',-1,.365)
  wall(f.w-.334,f.w+.063,-back,0,hallTop,'侧墙')
  wall(startBay,f.w,-back,-serving,deck,'风味取餐台')
  wall(startBay,f.w,-.093,1.322,4.587,'廊檐',3.619)
  for(const u of posts){
    const [x,z]=f.pt(u,1.042)
    w.post(x,z,.096,3.704,'拱廊柱')
  }
  for(const s of [-1,1]){
    const u=door+s*opening
    wall(u-.043,u+.043,-.152,1.017,2.607,'餐厅玻璃门')
  }
  for(const {u,d,across} of localSeats){
    const a=across?.92:.792,b=across?.492:.928
    wall(u-a,u+a,-d-b,-d+b,.955,'餐桌')
  }
}
