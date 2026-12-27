import {validRC,type Notebook} from './activities/remote/rcCourse'
import {completed,stories,validNotes,validBest} from './activities/study/margins'
import {type BikeBook,validBikeBook} from './activities/sports/cycling'
import {validGig,hitTarget,type Results} from './activities/concert/encore'
import {passScore,patterns,count as pendulums} from './activities/study/pendulum'
import {EAGLE_TARGET} from './activities/study/eagle'
import {sampledWindows,specials} from './activities/dining/seasons'
import {PHOTOS,PLACES,SEALS,CATS} from './world/places'
import {passMark} from './activities/study/defense'
import {HOOPS_TARGET} from './activities/sports/hoops'
import {type Weather,type Quality,weatherNames,qualityNames} from './environment'
import {totalPages} from './activities/sports/downhill'
import {JOBS,jobFor,outfits,rideOrder,type JobId} from './content'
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
  paperBest:number
  waveBest:number
  gigs:Results
  eagleBest:number
  bookBest:number[]
  bookNotes:number[][]
  hoopsBest:number
  hikeBest:number
  hours:number
  talk:number
  rides:string[]
  rc:Notebook
  bikeRuns:BikeBook
  hillPages:number
  hillLap:number[][]
  lap:number[][]
}
export const fresh=():Journal=>({
  score:0,jobs:{},teas:[],parcelBest:0,dishes:[],seals:[],cats:[],places:[0],photos:[],outfit:0,buddy:-1,intro:false,achievements:[],
  km:0,jumps:0,longJump:0,topSpeed:0,bestCombo:0,escaped:0,goals:0,lunchBest:0,eagleBest:0,waveBest:0,gigs:validGig(null),paperBest:0,bookBest:validBest([]),bookNotes:validNotes([]),hoopsBest:0,hikeBest:0,hours:0,talk:0,rides:[],rc:{},bikeRuns:{},hillPages:0,hillLap:[],lap:[]
})
export type Options={stunts:boolean,weather:Weather,volume:number,music:boolean,quality:Quality,sensitivity:number,autoTime:boolean,clock:number,shake:boolean,assist:boolean,touch:boolean}
export const defaults=():Options=>({stunts:false,weather:'sun',volume:.58,music:true,quality:'auto',sensitivity:1,autoTime:true,clock:9.3,shake:true,assist:true,touch:false})
export const SAVE='yuquan.v1.journal',OPTIONS='yuquan.v1.options'
type Fields=Record<string,unknown>
const object=(v:unknown):v is Fields=>!!v&&typeof v==='object'&&!Array.isArray(v)
const valid=(v:unknown,low=0,high=Number.MAX_SAFE_INTEGER):v is number=>
  typeof v==='number'&&Number.isFinite(v)&&v>=low&&v<=high
const integer=(v:unknown,low=0,high=Number.MAX_SAFE_INTEGER,fallback=0)=>
  valid(v,low,high)&&Number.isInteger(v)?v:fallback
function ids(raw:unknown,limit:number,initial:number[]=[]){
  const result=new Set(initial)
  if(Array.isArray(raw))for(const id of raw)if(Number.isInteger(id)&&id>=0&&id<limit)result.add(id)
  return [...result]
}
function labels(raw:unknown,known:readonly string[]){
  return Array.isArray(raw)?[...new Set<string>(raw.filter(s=>known.includes(s)))]:[]
}
function records(raw:unknown){
  const book:RecordBook={}
  if(object(raw))for(const {id} of JOBS){
    const item=raw[id]
    if(!object(item)||!valid(item.best)||!valid(item.time))continue
    book[id]={time:item.time,best:item.best,medal:integer(item.medal,1,3,1),count:integer(item.count,1,Number.MAX_SAFE_INTEGER,1)}
  }
  return book
}
// Replays are sampled at 10 Hz. Dropping individual frames would change
// their timing, so only the bad run is discarded. Its best score survives.
function replay(v:unknown,seconds:number):number[][]{
  if(!Array.isArray(v)||v.length<2||v.length>seconds*10+2)return []
  return v.every(f=>Array.isArray(f)&&f.length===4&&f.every(x=>valid(x,-2048,2048)))?v:[]
}
function journal(data:Fields,j:Journal){
  for(const name of ['score','jumps','bestCombo','escaped','goals','lunchBest','eagleBest','hoopsBest','talk'] as const)
    j[name]=integer(data[name])
  for(const name of ['km','longJump','topSpeed','hikeBest','hours','parcelBest'] as const){
    const v=data[name]
    if(valid(v))j[name]=v
  }
  j.jobs=records(data.jobs)
  j.seals=ids(data.seals,SEALS.length)
  j.cats=ids(data.cats,CATS.length)
  j.places=ids(data.places,PLACES.length,[0])
  j.photos=ids(data.photos,PHOTOS.length)
  j.outfit=integer(data.outfit,0,outfits.length-1)
  j.buddy=integer(data.buddy,-1,CATS.length-1,-1)
  j.achievements=labels(data.achievements,achList.map(([name])=>name))
  j.intro=data.intro===true
  j.teas=ids(data.teas,3)
  j.dishes=ids(data.dishes,specials.length)
  j.paperBest=integer(data.paperBest,0,100)
  j.waveBest=integer(data.waveBest,0,pendulums*patterns.length)
  j.gigs=validGig(data.gigs)
  j.rc=validRC(data.rc)
  j.bikeRuns=validBikeBook(data.bikeRuns)
  j.bookBest=validBest(data.bookBest)
  j.bookNotes=validNotes(data.bookNotes)
  j.rides=labels(data.rides,rideOrder)
  j.hillPages=integer(data.hillPages,0,totalPages)
  j.hillLap=replay(data.hillLap,jobFor('downhill').time)
  j.lap=replay(data.lap,jobFor('race').time)
  return j
}
function settings(data:Fields,o:Options){
  for(const key of ['stunts','music','autoTime','shake','assist','touch'] as const){
    const v=data[key]
    if(typeof v==='boolean')o[key]=v
  }
  const {volume,sensitivity,weather,clock,quality}=data
  if(valid(volume,0,1))o.volume=volume
  if(valid(sensitivity,.35,2.1))o.sensitivity=sensitivity
  if(valid(clock,0,24)&&clock<24)o.clock=clock
  if(typeof weather==='string'&&Object.hasOwn(weatherNames,weather))o.weather=weather as Weather
  if(typeof quality==='string'&&Object.hasOwn(qualityNames,quality))o.quality=quality as Quality
  return o
}
function read(key:string){
  try{return localStorage.getItem(key)}catch{return undefined}
}
function decode(raw:string|null|undefined){
  if(!raw)return null
  try{
    const data:unknown=JSON.parse(raw)
    return object(data)?data:null
  }catch{return null}
}
export function restore(key:typeof SAVE,fallback:Journal):Journal
export function restore(key:typeof OPTIONS,fallback:Options):Options
export function restore(key:string,fallback:Journal|Options){
  const data=decode(read(key))
  if(!data)return fallback
  return 'jobs' in fallback?journal(data,fallback):settings(data,fallback)
}

export type SaveStatus='ok'|'blocked'|'changed'
// A hidden or closing tab can still receive a save request. Compare with
// what this session actually loaded or wrote, even before a storage event.
export function openJournal(){
  let previous=read(SAVE)
  const data=decode(previous)
  const state=data?journal(data,fresh()):fresh()
  let writeFailed=false
  function check():SaveStatus{
    const stored=read(SAVE)
    if(previous===undefined||stored===undefined)return 'blocked'
    return stored===previous?'ok':'changed'
  }
  function status():SaveStatus{
    const current=check()
    return current==='ok'&&writeFailed?'blocked':current
  }
  function save():SaveStatus{
    const current=check()
    if(current!=='ok')return current
    try{
      const raw=JSON.stringify(state)
      if(raw!==previous)localStorage.setItem(SAVE,raw)
      previous=raw;writeFailed=false
      return 'ok'
    }catch{writeFailed=true;return 'blocked'}
  }
  return {state,status,save}
}
export function persistOptions(options:Options){
  try{localStorage.setItem(OPTIONS,JSON.stringify(options));return true}catch{return false}
}
export const achList=[
  ['骑车上学','体验 3 种载具'],['车库管理员','体验全部 '+rideOrder.length+' 种载具'],['腾空的学分','一次飞跃超过 20 米'],
  ['校园通讯员','和 5 位同学聊天'],['饭后消食','探索 10 个地标'],['玉泉活地图','探索全部 '+PLACES.length+' 个地标'],
  ['猫咪点名','遇见 8 只校园猫'],['路锥终结者','摆脱 3 次追逐'],['橘色闪电','时速突破 100 km/h'],
  ['最佳机位','完成 6 张地标摄影'],['求是集章册','集齐 30 枚纪念章'],['毕业快乐','完成毕业巡游'],
  ['接力王','一次特技连击达到 500 分'],['全勤奖','完成全部委托'],['帽子戏法','累计踢进三球'],['手稳不抖','二食堂单局配好 5 份餐'],['空心三分','露天篮球场七球挑战拿到 13 分'],
  ['玉泉光影志','拍齐 '+PHOTOS.length+' 处地标'],['一路向上','从教七后沿求是小路走完 719 阶'],
  ['四季尝鲜','在一食堂的春夏秋冬四个窗口各吃一道菜'],['节气美食家','收集一食堂的 24 道节气菜'],
  ['新茶研究员','在古茗收齐三款杯贴'],['玉泉快递侠','在菜鸟驿站限时找齐三件包裹，回服务台签收'],
  ['求是鹰眼','在校医院一局看准 '+EAGLE_TARGET+' 个方向'],
  ['夹页收藏家','找齐玉泉分馆的三张漂流借书卡'],
  ['纸上谈兵','邵科馆 117 的纸飞机答辩拿到 '+passMark+' 分'],
  ['小车大作业','完成教十的两条遥控赛道'],
  ['神同步','在数学楼的摆波快照中对齐 '+passScore+' 颗摆球'],
  ['返场！','在永谦乐队专场获得 A 或更高评级']
]
export function achProgress(p:Journal):[number,number][]{
  return [[p.rides.length,3],[p.rides.length,rideOrder.length],[Math.floor(p.longJump),20],[p.talk,5],[p.places.length,10],[p.places.length,PLACES.length],
    [p.cats.length,8],[p.escaped,3],[Math.floor(p.topSpeed),100],[p.photos.length,6],[p.seals.length,30],
    [p.jobs.finale?1:0,1],[p.bestCombo,500],[Object.keys(p.jobs).length,JOBS.length],[p.goals,3],[p.lunchBest,5],[p.hoopsBest,HOOPS_TARGET],[p.photos.length,PHOTOS.length],[p.hikeBest>0?1:0,1],[sampledWindows(p.dishes),4],[p.dishes.length,24],[p.teas.length,3],[p.parcelBest>0?1:0,1],[p.eagleBest,EAGLE_TARGET],[completed(p.bookBest),stories.length],[p.paperBest,passMark],[Object.keys(p.rc).length,2],[p.waveBest,passScore],[Math.max(p.gigs.groove,p.gigs.solo),hitTarget]]
}
export const addOnce=<T>(a:T[],v:T)=>{if(a.includes(v))return false;a.push(v);return true}
export const badgeCount=(p:Journal)=>Object.keys(p.jobs).filter(id=>id!=='finale').length
export const level=(p:Journal)=>clamp([0,150,600,1600,3200].filter(v=>p.score>=v).length-1,0,4)
