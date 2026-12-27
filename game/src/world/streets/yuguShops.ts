import {coordinateFrame,shopFrame} from '../shopFrame'
import {heading,type Point} from '../../math'
import type {Campus} from '../campus'

// Yugu Road, looking east from the university. Work along the measured
// façades: higher street numbers lie to the customer's left.
export const HUANG=28722014,ORANGE=28664318,MAIL=28537965
export const huang=shopFrame(HUANG,1,0),hotel=shopFrame(ORANGE,3,2),postal=shopFrame(MAIL,1,0)
export const lobby=coordinateFrame([hotel.p[0],hotel.p[5]])
export const facades:Record<number,number>={[HUANG]:36.41,[ORANGE]:22.285,[MAIL]:17.94}
export const arcadeAprons:Point[][]=[
  huang.box(-11,huang.w+3.6,-.47,10.223),hotel.box(-7,hotel.w+9.07,-.496,8.76),
  postal.box(-9.8,postal.w+7.81,-.401,14.731),lobby.box(-.63,lobby.w+1.04,-.014,7.69),
  [[15,47.5],[55.5,46.61],[54,81],[15.7,86]]
]
export const aisles=[72.395,75.83,79.275,82.72,86.165]
export const register=huang.spot(78.503,-2.365)
export const yuguPoint={...register,name:'浙大超市',yaw:heading(register,huang.spot(78.503,-5.5))}
function stop(f:typeof huang,u:number,d:number,name:string,zone:string){
  const p=f.spot(u,d),frontage=f.spot(u,-.727)
  return {...p,name,zone,frontage,yaw:heading(p,frontage)}
}
export const cornerShops=[
  stop(huang,78.487,7.4,'求是生活玉古路店','玉古路 144 号 · 正门斜对面'),
  stop(huang,61.312,7.98,'科海书店','玉古路 145 号 · 浙大超市旁'),
  stop(huang,39.155,6.69,'大谢复印店','玉古路 147 号 · 综合楼'),
  stop(lobby,8.04,8.49,'桔子酒店','玉古路 149 号 · 南侧入口'),
  stop(hotel,4.64,7.25,'可莎蜜儿','玉古路 149-1 号 · 玉泉店'),
  stop(postal,6.747,8.43,'玉古路邮政所','玉古路 157 号 · 校外'),
  stop(huang,28,7.31,'黄鸿年科技综合大楼','玉古路 143 号 · 求是村西侧')
]
export function inArcade(x:number,z:number,extra=0){
  if(x<50-extra||x>72+extra||z<53-extra||z>77+extra)return false
  const {u,d}=huang.toLocal(x,z)
  return u>70.18-extra&&u<87.61+extra&&d<.41+extra&&d>-17.75-extra
}
export function arcadeFloor(x:number,z:number){
  if(z<53||z>81||x<50||x>163)return 0
  if(x<72){
    const {u,d}=huang.toLocal(x,z)
    if(u>70.19&&u<87.61&&d<1.037&&d>-17.848)return .177
  }else if(x>147){
    const {u,d}=lobby.toLocal(x,z)
    if(u>1.46&&u<lobby.w-.221&&d>-.015&&d<2.341)
      return d<1.177?.614:d<1.565?.473:d<1.953?.329:.177
  }
  return 0
}
export function arcadeWalls(world:Campus){
  const wall=(a:number,b:number,d:number,e:number,y:number,tag='综合楼',low=-1)=>
    world.solid(huang.box(a,b,d,e),y,tag,low)
  // A real, traversable ground floor. The tower steps back from the
  // southern and northern ends. Leave the aisle ends open at both ends.
  wall(0,22.1,-18.71,.54,9.162)
  wall(22.1,70.18,-18.71,.52,facades[HUANG])
  wall(70.18,79.84,-18.71,0,facades[HUANG],'综合楼上层',3.72)
  wall(79.84,huang.w,-18.71,0,18.46,'综合楼裙房',3.72)
  wall(70.15,87.64,-18.71,-17.59,4)
  wall(87.61,huang.w,-18.71,.217,4)
  wall(70.14,70.435,-17.6,1.21,3.84)
  wall(87.36,87.67,-17.6,1.21,3.84)
  wall(70.13,87.64,-.43,1.43,5.36,'超市檐口',3.367)
  for(const [a,b] of [[70.42,77.092],[79.9,84.749],[86.848,87.58]])
    wall(a,b,-.162,.173,3.47,'橱窗')
  wall(76.53,79.886,-4.647,-3.503,1.114,'收银台')
  wall(73.98,75.655,-4.6,-3.56,1.317,'促销堆头')
  wall(81.255,83.427,-4.485,-3.57,1.343,'促销堆头')
  for(const u of aisles)wall(u-.529,u+.529,-13.563,-6.94,2.361,'货架')
  wall(70.411,71.27,-14.915,-5.334,2.531,'冷柜')
  wall(86.842,87.452,-14.93,-5.34,2.462,'文具架')
  wall(70.436,87.47,-17.69,-16.703,2.295,'冷柜')
  for(const f of [hotel,postal])world.solid(f.box(0,f.w,-.06,.533),4.614,'沿街店面')
  for(const u of [1.767,7.567])world.solid(hotel.box(u-1.2,u+1.2,.42,1.045),2.065,'面包橱窗')
  world.solid(lobby.box(.649,15.34,.026,.691),4.991,'酒店门厅')
  world.solid(lobby.box(.649,15.34,.691,2.078),4.587,'酒店檐口',3.532)
  world.solid(huang.box(huang.w-.04,huang.w+1.326,-17.657,-11.122),15.698,'侧门')
  world.solid(postal.box(.02,13.22,.443,1.553),4.606,'邮政所雨棚',3.111)
  for(const u of [3.619,12.411])world.solid(lobby.box(u-1.881,u+1.881,1.914,2.802),1.315,'花池')
  for(const u of [1.167,12.44])world.solid(postal.box(u-.32,u+.32,.005,1.188),3.727,'邮政所门柱')
  const p=postal.spot(11.575,2.02)
  world.post(p.x,p.z,.29,1.449,'邮筒')
}
