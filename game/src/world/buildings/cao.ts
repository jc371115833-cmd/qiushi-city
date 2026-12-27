import {shopFrame} from '../shopFrame'
import type {Campus} from '../campus'
import {type Point,heading} from '../../math'

// The V of the main research building is surveyed. Frontage 17 is in the
// reversed ring returned by fronts(). Its axis also places the stairs.
export const CAO=30411677,CAO_EAST=196957747,CAO_WEST=196954487
export const caoLevels:Record<number,number>={[CAO]:6,[CAO_EAST]:6,[CAO_WEST]:7}
export const caoHeights:Record<number,number>={[CAO]:23.892,[CAO_EAST]:23.917,[CAO_WEST]:26.783}
export const entryCao=shopFrame(CAO,7,6)
const {spot,box}=entryCao
const m=entryCao.w*.5
export function caoStairs(x:number,z:number){
  if(x< -390.144||x> -378.228||z< -252.116||z> -233.045)return 0
  const q=entryCao.toLocal(x,z)
  const u=Math.abs(q.u-m),d=q.d
  if(u<3.201||u>8.653||d<-.42||d>9.592)return 0
  if(d<=4.18)return 2.04
  return .19+.152*Math.min(12,Math.max(0,Math.floor((9.592-d)/.417)))
}
export const caoBricks:Point[]=[[-331.492,-251.46],[-331.576,-239.98],[-343.91,-251.674],[-344.17,-240.782]]
export const caoLanding={name:'曹光彪楼',x:-365.72,z:-244.71,yaw:heading({x:-365.72,z:-244.71},spot(m,0)),zone:'高科技大楼 · 主楼正门'}
export const caoCourt:Point[]=[[-391.553,-233.676],[-388.583,-251.661],[-381.821,-258.343],[-369.315,-257.92],
  [-367.664,-250.336],[-367.35,-230.847],[-381.404,-223.26]]
export const clearCao=(x:number,z:number)=>x< -324&&x> -392&&(Math.abs(z+244.5)<(x< -365?12.883:4.498)||
  x> -368&&x< -346&&(Math.abs(z+155)<4.287||Math.abs(z+345)<4.06))
export const caoSides=[
  {name:'曹光彪西楼',x:-349.805,z:-344.913,yaw:-1.656,zone:'软件学院 · 南门内'},
  {name:'曹光彪东楼',x:-349.651,z:-155.424,yaw:-1.536,zone:'玉泉南区'}
]
export function caoSolids(w:Campus){
  for(const sign of [-1,1]){
    const u=m+sign*4.524
    w.solid(box(u-.729,u+.729,2.251,3.85),19.526,'大厅石柱')
    w.solid(box(u-1.06,u+1.06,1.922,4.351),4.019,'门厅柱基')
  }
  w.solid(box(m-5.588,m+5.588,-.208,4.121),24.043,'门厅上檐',18.66)
  w.solid(box(m-4.181,m+4.181,-2.98,3.932),25.76,'门厅山花',22.332)
  w.solid(box(m-3.23,m+3.23,-.123,9.078),2.235,'阶梯')
  w.solid(box(m-2.395,m+2.395,8.76,9.628),2.711,'题名石')
  for(const [x,z] of caoBricks)w.post(x,z,.473,1.14,'庭院石柱')
}
