import {EAGLE_TARGET} from './eagle'
import {sampledWindows} from './seasons'
import {PHOTOS,PLACES} from './places'
import {HOOPS_TARGET} from './hoops'
import type {Weather} from './art/weather'
import type {Quality} from './art/sky'
import {JOBS,type JobId} from './content'
import {clamp} from './math'
export type RecordBook=Partial<Record<JobId,{time:number,best:number,medal:number,count:number}>>
export interface Journal {
  score:number
  jobs:RecordBook
  seals:number[]
  cats:number[]
  places:number[]
  photos:number[]
  outfit:number
  buddy:number
  intro:boolean
  achievements:string[]
  km:number
  jumps:number
  longJump:number
  topSpeed:number
  bestCombo:number
  escaped:number
  goals:number
  teas:number[]
  parcelBest:number
  dishes:number[]
  lunchBest:number
  eagleBest:number
  hoopsBest:number
  hikeBest:number
  hours:number
  talk:number
  rides:string[]
  hillPages:number
  hillLap:number[][]
  lap:number[][]
}
export const fresh=():Journal=>({
  score:0,jobs:{},teas:[],parcelBest:0,dishes:[],seals:[],cats:[],places:[0],photos:[],outfit:0,buddy:-1,intro:false,achievements:[],
  km:0,jumps:0,longJump:0,topSpeed:0,bestCombo:0,escaped:0,goals:0,lunchBest:0,eagleBest:0,hoopsBest:0,hikeBest:0,hours:0,talk:0,rides:[],hillPages:0,hillLap:[],lap:[]
})
export type Options={stunts:boolean,weather:Weather,volume:number,music:boolean,quality:Quality,sensitivity:number,autoTime:boolean,clock:number,shake:boolean,assist:boolean,touch:boolean,units:boolean}
export const defaults=():Options=>({stunts:false,weather:'sun',volume:.58,music:true,quality:'auto',sensitivity:1,autoTime:true,clock:9.3,shake:true,assist:true,touch:false,units:true})
export const SAVE='yuquan.v1.journal',OPTIONS='yuquan.v1.options'
export function restore<T extends object>(key:string,defaultState:T):T{
  try{
    const raw=localStorage.getItem(key)
    if(!raw)return defaultState
    const data=JSON.parse(raw)
    for(const k of Object.keys(defaultState) as (keyof T)[]){
      if(data[k]!==null&&typeof data[k]===typeof defaultState[k]&&Array.isArray(data[k])===Array.isArray(defaultState[k]))defaultState[k]=data[k]
    }
  }catch{}
  return defaultState
}
export function persist(key:string,state:Journal|Options){
  try{localStorage.setItem(key,JSON.stringify(state));return true}catch{return false}
}
export const achList=[
  ['骑车上学','体验 3 种载具'],['车库管理员','体验全部 7 种载具'],['腾空的学分','一次飞跃超过 20 米'],
  ['校园通讯员','和 5 位同学聊天'],['饭后消食','探索 10 个地标'],['玉泉活地图','探索全部 '+PLACES.length+' 个地标'],
  ['猫咪点名','遇见 8 只校园猫'],['路锥终结者','摆脱 3 次追逐'],['橘色闪电','时速突破 100 km/h'],
  ['最佳机位','完成 6 张地标摄影'],['求是集章册','集齐 30 枚纪念章'],['毕业快乐','完成毕业巡游'],
  ['接力王','一次特技连击达到 500 分'],['全勤奖','完成全部委托'],['帽子戏法','累计踢进三球'],['手稳不抖','二食堂单局配好 5 份餐'],['空心三分','露天篮球场七球挑战拿到 13 分'],
  ['玉泉光影志','拍齐 '+PHOTOS.length+' 处地标'],['一路向上','从教七后沿求是小路走完 719 阶'],
  ['四季尝鲜','在一食堂的春夏秋冬四个窗口各吃一道菜'],['节气美食家','收集一食堂的 24 道节气菜'],
  ['新茶研究员','在古茗收齐三款杯贴'],['玉泉快递侠','在菜鸟驿站限时找齐三件包裹，回服务台签收'],
  ['求是鹰眼','在校医院一局看准 '+EAGLE_TARGET+' 个方向']
]
export function achProgress(p:Journal):[number,number][]{
  return [[p.rides.length,3],[p.rides.length,7],[Math.floor(p.longJump),20],[p.talk,5],[p.places.length,10],[p.places.length,PLACES.length],
    [p.cats.length,8],[p.escaped,3],[Math.floor(p.topSpeed),100],[p.photos.length,6],[p.seals.length,30],
    [p.jobs.finale?1:0,1],[p.bestCombo,500],[Object.keys(p.jobs).length,JOBS.length],[p.goals,3],[p.lunchBest,5],[p.hoopsBest,HOOPS_TARGET],[p.photos.length,PHOTOS.length],[p.hikeBest>0?1:0,1],[sampledWindows(p.dishes),4],[p.dishes.length,24],[p.teas.length,3],[p.parcelBest>0?1:0,1],[p.eagleBest,EAGLE_TARGET]]
}
export const addOnce=<T>(a:T[],v:T)=>{if(a.includes(v))return false;a.push(v);return true}
export const badgeCount=(p:Journal)=>Object.keys(p.jobs).filter(id=>id!=='finale').length
export const level=(p:Journal)=>clamp([0,150,600,1600,3200].filter(v=>p.score>=v).length-1,0,4)
