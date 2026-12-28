import {flightCount} from './activities/flight/shots'
import type {Journal} from './save'
import {JOBS,rideOrder} from './content'
import {PHOTOS,PLACES,SEALS,CATS} from './world/places'
import {courses} from './activities/remote/rcCourse'
import {completed,stories} from './activities/study/margins'
import {hitTarget} from './activities/concert/encore'
import {passScore} from './activities/study/pendulum'
import {EAGLE_TARGET} from './activities/study/eagle'
import {sampledWindows,specials,windows} from './activities/dining/seasons'
import {flavors} from './activities/delivery/errands'
import {designs,passed,passMark as lattePass} from './activities/dining/latte'
import {canteenCard} from './activities/dining/tables'
import {LUNCH_TARGET} from './activities/dining/lunch'
import {passMark} from './activities/study/defense'
import {HOOPS_TARGET} from './activities/sports/hoops'

export const addOnce=<T>(a:T[],v:T)=>{if(a.includes(v))return false;a.push(v);return true}
export const badgeCount=(p:Journal)=>Object.keys(p.jobs).filter(id=>id!=='finale').length
export const level=(p:Journal)=>[150,600,1600,3200].filter(v=>p.score>=v).length

// Names are persisted in v1 journals. Keep the target, counter and display
// text together so adding an activity can't shift another badge's condition.
const goal=(name:string,description:string,target:number,count:(p:Journal)=>number)=>({name,description,target,count})
export const achievements=[
  goal('骑车上学','体验 3 种载具',3,p=>p.rides.length),
  goal('车库管理员','体验全部 '+rideOrder.length+' 种载具',rideOrder.length,p=>p.rides.length),
  goal('腾空的学分','一次飞跃达到 20 米',20,p=>Math.floor(p.longJump)),
  goal('校园通讯员','和 5 位同学聊天',5,p=>p.talk),
  goal('饭后消食','探索 10 个地标',10,p=>p.places.length),
  goal('玉泉活地图','探索全部 '+PLACES.length+' 个地标',PLACES.length,p=>p.places.length),
  goal('猫咪点名','遇见 '+CATS.length+' 只校园猫',CATS.length,p=>p.cats.length),
  goal('路锥终结者','摆脱 3 次追逐',3,p=>p.escaped),
  goal('橘色闪电','时速达到 100 km/h',100,p=>Math.floor(p.topSpeed)),
  goal('最佳机位','完成 6 张地标摄影',6,p=>p.photos.length),
  goal('求是集章册','集齐 '+SEALS.length+' 枚纪念章',SEALS.length,p=>p.seals.length),
  goal('毕业快乐','完成毕业巡游',1,p=>p.jobs.finale?1:0),
  goal('接力王','一次特技连击达到 500 分',500,p=>p.bestCombo),
  goal('全勤奖','完成全部委托',JOBS.length,p=>Object.keys(p.jobs).length),
  goal('帽子戏法','累计踢进三球',3,p=>p.goals),
  goal('手稳不抖','二食堂单局配好 '+LUNCH_TARGET+' 份餐',LUNCH_TARGET,p=>p.lunchBest),
  goal('空心三分','露天篮球场七球挑战拿到 '+HOOPS_TARGET+' 分',HOOPS_TARGET,p=>p.hoopsBest),
  goal('云上摄影师','从教十八出发，拍齐 '+flightCount+' 张空中风景',flightCount,p=>p.aerial.length),
  goal('玉泉光影志','拍齐 '+PHOTOS.length+' 处地标',PHOTOS.length,p=>p.photos.length),
  goal('一路向上','从教七后沿求是小路走完 719 阶',1,p=>p.hikeBest>0?1:0),
  goal('四季尝鲜','在一食堂的春夏秋冬四个窗口各吃一道菜',windows.length,p=>sampledWindows(p.dishes)),
  goal('怡膳堂常客','在怡膳堂坐下尝遍 '+canteenCard.length+' 家窗口的菜',canteenCard.length,p=>p.canteen.length),
  goal('节气美食家','收集一食堂的 '+specials.length+' 道节气菜',specials.length,p=>p.dishes.length),
  goal('杯中玉泉','二食堂一楼生活空间，每款拉花都拿到 '+lattePass+' 分',designs.length,p=>passed(p.latte)),
  goal('新茶研究员','在古茗收齐三款杯贴',flavors.length,p=>p.teas.length),
  goal('玉泉快递侠','在菜鸟驿站限时找齐三件包裹，回服务台签收',1,p=>p.parcelBest>0?1:0),
  goal('求是鹰眼','在校医院一局看准 '+EAGLE_TARGET+' 个方向',EAGLE_TARGET,p=>p.eagleBest),
  goal('夹页收藏家','找齐玉泉分馆的三张漂流借书卡',stories.length,p=>completed(p.bookBest)),
  goal('纸上谈兵','邵科馆 117 的纸飞机答辩拿到 '+passMark+' 分',passMark,p=>p.paperBest),
  goal('小车大作业','完成教十的两条遥控赛道',Object.keys(courses).length,p=>Object.keys(p.rc).length),
  goal('神同步','在数学楼的摆波快照中对齐 '+passScore+' 颗摆球',passScore,p=>p.waveBest),
  goal('返场！','在永谦乐队专场获得 A 或更高评级',hitTarget,p=>Math.max(p.gigs.groove,p.gigs.solo))
]

// New releases can add jobs, places or vehicles. Keep an earned medal while
// still showing progress towards the larger collection in this version.
export function badgeStatus(p:Journal,badge:typeof achievements[number]){
  const count=badge.count(p),target=badge.target
  const complete=count>=target
  return {count,target,complete,earned:complete||p.achievements.includes(badge.name)}
}
