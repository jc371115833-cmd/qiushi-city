import {clock,clockTree,consoleDesk,gallery,galleryRails,inBox,lawnBed,lawnKerb,lawnSign,places,passable,portal,times} from './campus'
import {mountainLooks} from '../../../gameplay/profile'
import {subjects} from './photography'
import {restoreSketches} from './sketches'
import {readPrints,type PlateId} from './plates'
import {restoreClips} from './screening'
import {flightFrame,type FlightFrame} from './flight'
import {readVoyage,type VoyageLog} from './voyage'
import {grove,leafRecords,type LeafId} from './grove'
import {deskStop,readGazette,staff,type Gazette} from './gazette'

export const saveKey='zhijiang.journal.1'
export const stations=[
  {id:'main',clue:'早课八点一刻开始，提前十分钟在白柱前集合。',hour:8,minute:5},
  {id:'library',clue:'正午借到一本书，读了两小时四十分钟，合上书时是几点？',hour:2,minute:40},
  {id:'bridge',clue:'傍晚六点整，桥上的照片恰好拍在十五分钟前。',hour:5,minute:45}
]
export const goalIds=[...stations.map(s=>s.id),'clock']
export const jobs=[{id:'chime',title:'之江校时'},{id:'ascent',title:'骑上月轮山'}]
export type View=1|2|3
export type Bookmark={x:number,z:number,yaw:number,pitch:number,view:View,flight?:FlightFrame}
export type Journal={
  anchor:string,look:number,time:number,visited:string[],next:number,complete:boolean,
  paper?:Gazette,loan?:PlateId,prints?:PlateId[],voyage?:VoyageLog,leaves?:LeafId[],
  best:number,baskets:number,sketches:string[],photos:string[],clips:string[],cover?:string,bookmark?:Bookmark
}
export function readBookmark(p?:Bookmark):Bookmark|undefined{
  if(!p||![p.x,p.z,p.yaw,p.pitch].every(Number.isFinite)||Math.abs(p.pitch)>.88||![1,2,3].includes(p.view))return
  const {x,z,yaw,pitch,view}=p
  // Only the physical landing moves during migration. Keep a valid aerial
  // framing independent of it, and ignore a corrupt one without losing the pin.
  const flight=view===3?flightFrame(p.flight):undefined
  const pose={yaw,pitch,view,...(flight?{flight}:{})}
  if(passable(x,z))return {x,z,...pose}
  // Pins on the former straight path land on the nearest side of the
  // circular path. Only move pins in the new clock-tower obstacles.
  if(lawnKerb.some(b=>inBox(b,x,z,.37))){
    const angle=Math.atan2(z-lawnBed.z,x-lawnBed.x)
    return {x:lawnBed.x+lawnBed.path*Math.cos(angle),z:lawnBed.z+lawnBed.path*Math.sin(angle),...pose}
  }
  for(const post of [clockTree,lawnSign])if(inBox(post,x,z,.37))return {x:post.x+1,z,...pose}
  if(inBox(clock,x,z,.37)&&Math.abs(x-clock.x)<3){
    return {x:clock.x+Math.sign(x-clock.x)*(portal.half-.42),z,...pose}
  }
  // Older saves can stand where the model-boat desk or a gallery rail is now.
  // Keep the same position along the terrace or crossing and face the same way.
  if(inBox(consoleDesk,x,z,.37)){
    const front=consoleDesk.z-consoleDesk.d/2-.42
    if(passable(x,front))return {x,z:front,...pose}
  }
  if(galleryRails.some(rail=>inBox(rail,x,z,.37))&&passable(x,gallery.z))
    return {x,z:gallery.z,...pose}
  // A new stand may now occupy a personal pin. Move it to the visitor's
  // side without changing the saved yaw or the chosen start.
  for(const s of staff){
    if(Math.abs(x-s.x)>=s.w/2+.37||Math.abs(z-s.z)>=s.d/2+.37)continue
    const stop=deskStop(s)
    if(passable(stop.x,stop.z))return {...stop,...pose}
  }
  // A previously clear spot may be inside the newly widened trunk. Move
  // only this case just outside the trunk and retain the camera pose.
  for(const t of grove){
    const distance=Math.max(Math.abs(x-t.x),Math.abs(z-t.z))
    if(distance<.64||distance>t.width/2+.37)continue
    const k=(t.width/2+.42)/distance
    const u=t.x+(x-t.x)*k,v=t.z+(z-t.z)*k
    if(passable(u,v))return {x:u,z:v,...pose}
  }
  return undefined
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
  const bookmark=readBookmark(data.bookmark),paper=readGazette(data.paper)
  const voyage=readVoyage(data.voyage),leaves=leafRecords(data.leaves)
  return {
    ...(bookmark?{bookmark}:{}),...(paper?{paper}:{}),
    anchor:data.anchor&&known(data.anchor)?data.anchor:places[0].id,
    look:index(data.look,mountainLooks.length),time:index(data.time,times.length),
    visited:Array.isArray(data.visited)?Array.from(new Set(data.visited.filter(known))):[],
    photos:Array.isArray(data.photos)?Array.from(new Set(data.photos.filter(id=>subjects.some(s=>s.id===id)))):[],
    sketches:restoreSketches(data.sketches),
    clips:restoreClips(data.clips),
    ...readPrints(data),...(voyage?{voyage}:{}),...(leaves.length?{leaves}:{}),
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
