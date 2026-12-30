import {openSlot,readLocal,writeLocal} from '../../../platform/storage'
import {newLife,restoreLife,type Life} from './activities/campusLife'
import {swimTimes,type SwimTimes} from './activities/sports/swim'
import {fewestMoves} from './activities/study/campusPrint'
import {validRC,type Notebook} from './activities/remote/rcCourse'
import {validNotes,validBest} from './activities/study/margins'
import {type BikeBook,validBikeBook} from './activities/sports/cycling'
import {validGig,type Results} from './activities/concert/encore'
import {patterns,count as pendulums} from './activities/study/pendulum'
import {specials} from './activities/dining/seasons'
import {LIMIT,PHOTOS,PLACES,SEALS,CATS} from './world/places'
import {flavors} from './activities/delivery/errands'
import {type Weather,type Quality,isWeather,isQuality} from './environment'
import {totalPages} from './activities/sports/downhill'
import {JOBS,jobFor,outfits,rideOrder,type JobId} from './content'
import {flightCount} from './activities/flight/shots'
import {designs} from './activities/dining/latte'
import {canteenCard} from './activities/dining/tables'
import {achievements} from './progress'
export type RecordBook=Partial<Record<JobId,{time:number,best:number,medal:number,count:number}>>
export interface Journal {
  life:Life
  pin?:{x:number,z:number,yaw:number}
  score:number
  jobs:RecordBook
  seals:number[]
  cats:number[]
  places:number[]
  photos:number[]
  aerial:number[]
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
  canteen:string[]
  latte:number[]
  lunchBest:number
  paperBest:number
  waveBest:number
  gigs:Results
  eagleBest:number
  printBest:number
  bookBest:number[]
  bookNotes:number[][]
  hoopsBest:number
  swimBest:SwimTimes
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
  life:newLife(),
  score:0,jobs:{},teas:[],parcelBest:0,dishes:[],canteen:[],latte:designs.map(()=>0),seals:[],cats:[],places:[0],photos:[],aerial:[],outfit:0,buddy:-1,intro:false,achievements:[],
  km:0,jumps:0,longJump:0,topSpeed:0,bestCombo:0,escaped:0,goals:0,lunchBest:0,eagleBest:0,printBest:0,waveBest:0,gigs:validGig(null),paperBest:0,bookBest:validBest([]),bookNotes:validNotes([]),hoopsBest:0,swimBest:swimTimes(null),hikeBest:0,hours:0,talk:0,rides:[],rc:{},bikeRuns:{},hillPages:0,hillLap:[],lap:[]
})
export type Options={stunts:boolean,weather:Weather,volume:number,music:boolean,quality:Quality,sensitivity:number,autoTime:boolean,clock:number,shake:boolean,assist:boolean,touch:boolean,arrowWalk:boolean,mouseLook:boolean}
export const defaults=():Options=>({stunts:false,weather:'sun',volume:.58,music:true,quality:'auto',sensitivity:1,autoTime:true,clock:9.3,shake:true,assist:true,touch:false,arrowWalk:true,mouseLook:true})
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
  j.life=restoreLife(data.life)
  const pin=data.pin
  if(object(pin)&&valid(pin.x,LIMIT.left,LIMIT.right)&&valid(pin.z,LIMIT.back,LIMIT.front)&&valid(pin.yaw,-Number.MAX_SAFE_INTEGER)){
    j.pin={x:pin.x,z:pin.z,yaw:pin.yaw}
  }
  for(const name of ['score','jumps','bestCombo','escaped','goals','lunchBest','eagleBest','hoopsBest','talk'] as const)
    j[name]=integer(data[name])
  for(const name of ['km','longJump','topSpeed','hikeBest','hours','parcelBest'] as const){
    const v=data[name]
    if(valid(v))j[name]=v
  }
  j.swimBest=swimTimes(data.swimBest)
  j.printBest=integer(data.printBest,fewestMoves)
  j.jobs=records(data.jobs)
  j.seals=ids(data.seals,SEALS.length)
  j.cats=ids(data.cats,CATS.length)
  j.places=ids(data.places,PLACES.length,[0])
  j.photos=ids(data.photos,PHOTOS.length)
  j.aerial=ids(data.aerial,flightCount)
  j.outfit=integer(data.outfit,0,outfits.length-1)
  j.buddy=integer(data.buddy,-1,CATS.length-1,-1)
  j.achievements=labels(data.achievements,achievements.map(a=>a.name))
  j.intro=data.intro===true
  j.teas=ids(data.teas,flavors.length)
  j.dishes=ids(data.dishes,specials.length)
  j.canteen=labels(data.canteen,canteenCard)
  const latte=data.latte
  if(Array.isArray(latte))j.latte=designs.map((_,i)=>integer(latte[i],0,100))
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
  for(const key of ['stunts','music','autoTime','shake','assist','touch','mouseLook'] as const){
    const v=data[key]
    if(typeof v==='boolean')o[key]=v
  }
  // Earlier previews saved arrowWalk=false implicitly. Apply the new walking
  // default once, then respect either choice from the updated controls menu.
  if(typeof data.mouseLook==='boolean'&&typeof data.arrowWalk==='boolean')o.arrowWalk=data.arrowWalk
  const {volume,sensitivity,weather,clock,quality}=data
  if(valid(volume,0,1))o.volume=volume
  if(valid(sensitivity,.35,2.1))o.sensitivity=sensitivity
  if(valid(clock,0,24)&&clock<24)o.clock=clock
  if(isWeather(weather))o.weather=weather
  if(isQuality(quality))o.quality=quality
  return o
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
  const data=decode(readLocal(key))
  if(!data)return fallback
  return 'jobs' in fallback?journal(data,fallback):settings(data,fallback)
}

export type {SaveStatus} from '../../../platform/storage'

export function openJournal(){
  const slot=openSlot(SAVE)
  const data=decode(slot.initial)
  const state=data?journal(data,fresh()):fresh()
  return {state,hasLife:object(data?.life),status:slot.status,save:()=>slot.save(state)}
}
export function persistOptions(options:Partial<Options>){
  try{
    const raw=JSON.stringify(options)
    return writeLocal(OPTIONS,raw)&&readLocal(OPTIONS)===raw
  }catch{return false}
}

// A tab may stay open while another changes unrelated preferences. Merge
// only this tab's edits. Treat automatic time and its anchor as one setting.
export function openOptions(){
  const state=restore(OPTIONS,defaults())
  let previous={...state}
  function save(){
    const changed=(Object.keys(state) as (keyof Options)[]).filter(k=>state[k]!==previous[k])
    if(!changed.length)return true
    const raw=readLocal(OPTIONS)
    if(raw===undefined)return false
    // Read defaults into the game, not back into a sparse legacy record.
    // Keep unknown options intact when patching fields owned by this tab.
    const latest:Partial<Options>=decode(raw)??defaults()
    if(changed.includes('autoTime')||changed.includes('clock'))changed.push('autoTime','clock')
    // Old previews used arrowWalk=false before mouseLook marked an explicit choice.
    if(typeof latest.mouseLook!=='boolean'&&(changed.includes('arrowWalk')||changed.includes('mouseLook'))){
      changed.push('arrowWalk','mouseLook')
    }
    for(const key of changed)Object.assign(latest,{[key]:state[key]})
    if(readLocal(OPTIONS)!==raw||!persistOptions(latest))return false
    previous={...state}
    return true
  }
  return {state,save}
}
