import {inClinic,clinicFloor,inWard,wardLobby} from '../buildings/clinic'
import {MARKET,market,espressoCounters,inCoffee,cafeTile} from './highStreet'
export {MARKET,market} from './highStreet'
import {inArcade,yuguPoint,arcadeFloor} from './yuguShops'
import {goodmePoint} from './xixi'
import {shopFrame} from '../shopFrame'
export {shopFrame} from '../shopFrame'
import {heading} from '../../math'
import type {Campus} from '../campus'

export const QIYUAN=529015032,POST=541829401,SECOND=529015031
export const store=shopFrame(QIYUAN,0,1)
export const post=shopFrame(POST,2,1)
export const dormTwo=shopFrame(SECOND,0,1)
export const department=new Set([QIYUAN,POST,MARKET,SECOND])
export const shopHeights={[QIYUAN]:4.93,[POST]:8.28,[MARKET]:6.617,[SECOND]:16.29}
export const qDoors=[[-.61,1.72],[5.29,7.34],[7.71,10.22]]
export const marketRows=[16.973,20.084,23.137,26.203,29.267,32.343,35.487]
export const groceryShelves=[.53,3.84,6.95]
export const parcelShelves=[5.41,9.34,13.27,17.20,23.41,27.34,31.27,35.2]
import {coffee,dineYaw} from '../dining/dining'
export const counters=[
  {...store.spot(8.99,-1.42),name:'古茗',yaw:heading(store.spot(8.99,0),store.spot(8.99,-2))},
  {...store.spot(3.33,-1.48),name:'启园店',yaw:heading(store.spot(3.33,0),store.spot(3.33,-2))},
  {...post.spot(16.15,-2.34),name:'菜鸟驿站',yaw:heading(post.spot(16.15,0),post.spot(16.15,-2))},
  {...market.spot(26.83,-2.164),name:'求是生活',yaw:heading(market.spot(26.83,2),market.spot(26.83,0))},
  goodmePoint,yuguPoint,...espressoCounters,{...coffee,name:'生活空间',yaw:dineYaw}
]
function visit(s:typeof store,u:number,d:number,name:string,zone:string){
  const plot=s.spot(u,-.67),pos=s.spot(u,d)
  return {...pos,yaw:heading(pos,plot),name,zone,frontage:plot}
}
export const shopVisits=[
  visit(store,9.25,6.79,'古茗','永谦对面 · 启园店右侧'),
  visit(store,.59,7.39,'求是生活启园店','浙大超市 · 一舍与二舍之间'),
  visit(post,20.24,12.75,'菜鸟驿站','浙江大学邮递服务站 · 智泉路北段'),
  visit(market,26.83,11.85,'求是生活玉泉店','浙大超市 · 竺可桢学院对面'),
  visit(dormTwo,8.12,7.14,'二舍','启园店南侧')
]
export const shopWalks=[
  store.box(-1.75,13.56,-.7,6.57),post.box(-.14,40.36,0,8.84),market.box(0,49.43,0,8.85)
]
export function inShop(x:number,z:number,extra=0){
  if(x>369-extra&&x<404+extra&&z<-233+extra&&z>-265-extra){
    const {u,d}=store.toLocal(x,z)
    if(u>=-1.22-extra&&u<=11.37+extra&&d>=-14.83-extra&&d<1.31+extra)return 'store'
  }
  if(x>=680-extra&&x<732+extra&&z>-432-extra&&z<-405+extra){
    const {u,d}=post.toLocal(x,z)
    if(u>=-extra&&u<=40.35+extra&&d>=-12.63-extra&&d<=.28+extra)return 'post'
  }
  if(inClinic(x,z,extra))return 'clinic'
  if(inCoffee(x,z,extra))return 'coffee'
  if(x>=632-extra&&x<659+extra&&z> -437-extra&&z< -414+extra){
    const {u,d}=market.toLocal(x,z)
    if(u>14.066-extra&&u<38.282+extra&&d> -18.781-extra&&d<.473+extra)return 'market'
  }
  if(inArcade(x,z,extra))return 'yugu'
  return ''
}
export function shopFloor(x:number,z:number){
  if(z>52)return arcadeFloor(x,z)
  if(x>596&&x<609&&z< -298&&z> -319)return clinicFloor(x,z)
  if(inWard(x,z))return wardLobby.level
  if(x>449&&x<633){const high=cafeTile(x,z);if(high)return high}
  if(x>368&&x<404&&z<-234&&z>-265){
    const {u,d}=store.toLocal(x,z)
    if(u>=-1.21&&u<=(d<.01?11.36:12.93)&&d>=-14.86&&d<=2.42)return .193
  }else if(x>=680&&x<733&&z>-433&&z<-404){
    const {u,d}=post.toLocal(x,z)
    if(d<.37&&u>0&&u<40.45&&d>-12.83||d<3.68&&d>=.37&&u>14.32&&u<25.99){
      return d>3.33?.163:d>2.98?.285:.413
    }
  }else if(x>626&&x<662&&z>-437&&z<-407){
    const {u,d}=market.toLocal(x,z)
    if(d<=.341&&d>-18.761&&u>14.062&&u<38.291)return .384
    if(d>.01&&d<3.16&&u>14.5&&u<37.8)return d>2.63?.155:d>2.14?.263:.384
  }
  return 0
}
export function serviceWalls(w:Campus){
  const fit=(s:typeof store)=>(u:number,v:number,d:number,e:number,h:number,tag='楼宇',low=-1)=>
    w.solid(s.box(u,v,d,e),h,tag,low)
  const q=fit(store),p=fit(post),m=fit(market)
  q(-1.23,11.38,-14.85,1.51,shopHeights[QIYUAN],'店顶',2.94)
  q(-1.18,13.15,1.28,1.65,4.91,'启园店招',2.93)
  q(-1.23,11.35,-14.83,-14.48,3)
  q(-1.23,-.93,-14.6,.07,3)
  q(11.08,11.38,-14.6,.07,3)
  let u=-1.23
  for(const [a,b] of qDoors){q(u,a,-.19,.19,3);u=b}
  q(u,11.38,-.19,.19,3)
  q(13.28,15.64,-.37,1.89,2.96,'宿舍值班室')
  q(2.14,4.68,-3.82,-2.65,1.19,'收银台')
  q(7.68,11.12,-3.51,-2.45,1.27,'取茶台')
  q(7.75,11.12,-5.67,-3.51,2.93,'操作间')
  q(1.96,4.87,-.64,-.12,1.36,'陈列柜')
  for(const x of groceryShelves)q(x-.502,x+.502,-11.38,-5.91,1.93,'货架')
  q(-.95,11.12,-14.52,-13.81,2.26,'冷藏柜')
  q(4.632,5.235,.21,.94,.84,'周转箱')
  q(10.26,10.93,.18,.86,.97,'饮品立牌')
  p(-.02,40.35,-12.34,.32,shopHeights[POST],'邮站二楼',3.854)
  p(.01,40.3,-12.11,-11.68,4)
  p(0,.34,-12.26,.03,4)
  p(39.96,40.33,-12.26,.03,4)
  p(0,18.66,-.31,.28,4)
  p(21.83,40.33,-.31,.28,4)
  p(14.58,25.95,.11,2.91,5.02,'邮站雨棚',3.81)
  for(const u of [15.12,25.42])p(u-.26,u+.26,.11,2.79,3.91,'邮站门柱')
  p(14.12,18.14,-4.41,-3.53,1.48,'服务台')
  p(14.195,14.807,-3.393,-2.888,1.446,'包裹')
  p(22.34,24.25,.29,1.16,1.28,'服务台')
  p(15.684,18.128,.29,1.366,1.61,'寄件柜')
  for(const u of parcelShelves)p(u-.617,u+.617,-9.47,-5.81,2.74,'包裹架')
  p(26.49,31.74,2.27,2.97,1.968,'驿站标识')
  p(.35,14.29,.64,1.64,.96,'绿篱')
  p(26.47,39.97,.64,1.64,.96,'绿篱')
  // The supermarket entrance sits at the back of the recessed court.
  // 24.2 m x 18.6 m, a reconstruction of the reported 450 m² sales floor.
  m(0,14.121,-21.087,.1,shopHeights[MARKET])
  m(38.204,49.443,-21.081,.1,shopHeights[MARKET])
  m(14.069,38.298,-21.16,-18.647,shopHeights[MARKET])
  m(14.073,38.238,-18.801,.332,shopHeights[MARKET],'超市屋顶',3.651)
  m(14.046,24.831,-.149,.689,3.732,'超市橱窗')
  m(27.683,38.263,-.149,.689,3.732,'超市橱窗')
  m(24.416,28.295,-4.615,-3.311,1.36,'收银台')
  for(const x of [17.412,19.259,21.106])m(x-.586,x+.596,-4.157,-3.021,1.82,'自助收银台')
  m(14.131,38.211,-18.662,-17.674,2.956,'冰柜')
  m(14.122,14.993,-15.139,-5.499,2.832,'冰柜')
  m(37.343,38.238,-15.139,-5.499,2.832,'冰柜')
  for(const x of marketRows)m(x-.554,x+.554,-13.612,-6.877,2.582,'货架')
  m(14.44,37.92,0,2.24,6.14,'商店檐口',3.65)
  m(16.353,17.955,3.442,4.298,1.716,'促销摊')
  m(15.508,18.797,2.262,5.555,3.028,'遮阳伞',2.374)
  for(const v of [19.63,32.61])m(v-.576,v+.576,2.36,3.39,1.48,'门口花盆')
}
