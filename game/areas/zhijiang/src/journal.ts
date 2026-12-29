import {places,passable,times} from './campus'
import {mountainLooks} from '../../../gameplay/profile'
import {subjects} from './photography'
import {restoreSketches} from './sketches'
import {readPrints,type PlateId} from './plates'
import {restoreClips} from './screening'

export const saveKey='zhijiang.journal.1'
export const stations=[
  {id:'main',clue:'早课八点一刻开始，提前十分钟在白柱前集合。',hour:8,minute:5},
  {id:'library',clue:'正午借到一本书，读了两小时四十分钟，合上书时是几点？',hour:2,minute:40},
  {id:'bridge',clue:'傍晚六点整，桥上的照片恰好拍在十五分钟前。',hour:5,minute:45}
]
export const goalIds=[...stations.map(s=>s.id),'clock']
export const jobs=[{id:'chime',title:'之江校时'},{id:'ascent',title:'骑上月轮山'}]
export type View=1|2|3
export type Bookmark={x:number,z:number,yaw:number,pitch:number,view:View}
export type Journal={
  anchor:string,look:number,time:number,visited:string[],next:number,complete:boolean,
  loan?:PlateId,prints?:PlateId[],
  best:number,baskets:number,sketches:string[],photos:string[],clips:string[],cover?:string,bookmark?:Bookmark
}
export function restore(raw:string|null|undefined):Journal{
  let data:Partial<Journal>={}
  try{
    const parsed=JSON.parse(raw||'{}')
    if(parsed&&typeof parsed==='object')data=parsed
  }catch{/* Unreadable content stays untouched until play begins. */}
  function index(value:unknown,length:number,fallback=0){
    return typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<length?value:fallback
  }
  const known=(id:string)=>places.some(p=>p.id===id)
  const bookmark=data.bookmark
  const valid=bookmark&&[bookmark.x,bookmark.z,bookmark.yaw,bookmark.pitch].every(Number.isFinite)&&
    Math.abs(bookmark.pitch)<=.88&&[1,2,3].includes(bookmark.view)&&passable(bookmark.x,bookmark.z)
  return {
    ...(valid?{bookmark:{x:bookmark.x,z:bookmark.z,yaw:bookmark.yaw,pitch:bookmark.pitch,view:bookmark.view}}:{}),
    anchor:data.anchor&&known(data.anchor)?data.anchor:places[0].id,
    look:index(data.look,mountainLooks.length),time:index(data.time,times.length),
    visited:Array.isArray(data.visited)?Array.from(new Set(data.visited.filter(known))):[],
    photos:Array.isArray(data.photos)?Array.from(new Set(data.photos.filter(id=>subjects.some(s=>s.id===id)))):[],
    sketches:restoreSketches(data.sketches),
    clips:restoreClips(data.clips),
    ...readPrints(data),
    ...(subjects.some(s=>s.id===data.cover)?{cover:data.cover}:{}),
    next:index(data.next,goalIds.length,-1),complete:data.complete===true,
    best:typeof data.best==='number'&&Number.isFinite(data.best)&&data.best>0?data.best:0,
    baskets:index(data.baskets,Number.MAX_SAFE_INTEGER)
  }
}

export function calibrate(journal:Journal,id:string,hour:number,minute:number){
  const target=stations[journal.next]
  if(!target||target.id!==id||hour!==target.hour||minute!==target.minute)return false
  journal.next++
  return true
}
export function finish(journal:Journal){
  if(journal.next!==stations.length)return false
  journal.complete=true
  journal.next=-1
  return true
}
