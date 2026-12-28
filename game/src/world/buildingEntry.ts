import {works,worksEntrance} from './buildings/instrumentWorks'
import {civilTech,entranceRatio} from './buildings/civilTech'
import {court,courtEntry} from './buildings/zhiCourt'
import {OFFICE,officeFace} from './buildings/administration'
import {eleven,twelve} from './buildings/gateHalls'
import {westEntries} from './buildings/westLabs'
import {labApproaches} from './buildings/researchCourt'
import {polygonArea,eachEdge,distance,clamp,hypot,type Point} from '../math'
export type Facing={x:number,z:number,nx:number,nz:number,w:number,i:number}
type Footprint={id:number,name:string,p:Point[],campus:boolean}
export const clockwise=(p:Point[])=>polygonArea(p)>0?[...p].reverse():p
// Index of a street-facing wall in the clockwise ring, then optional position along it.
// These approaches are visual estimates. They do not claim official entrances.
const approaches:Record<number,[number,number?]>={
  [eleven.id]:[eleven.front],[twelve.id]:[twelve.front],288874057:[0,.85],255607737:[6,.352],
  288874059:[5,40.5/68],255607739:[0,.523],...labApproaches,...westEntries,30411677:[20,.715],
  288874058:[11],[court.id]:courtEntry,[civilTech.id]:entranceRatio,[works.id]:worksEntrance,[OFFICE]:officeFace,28728177:[5],
  28664322:[3,.57],28664324:[3],28907124:[3],541829403:[3,.79],
  529027112:[1],28907122:[0]
}
function preference(x:number,z:number,nx:number,nz:number,b:Footprint){
  if(b.id===529027112)return nz>.7?2.6:-1
  if(b.id===28537705)return nz<-.7?1.4:0
  if(b.id===28728155||b.name==='二食堂')return nx<-.7?2:0
  if(b.name==='靓园')return nz>.7?3:0
  return (-x*nx+(-260-z)*nz)/(hypot(x,260+z)||1)
}
export function wallsOf(b:Footprint):Facing[]{
  const out:Facing[]=[],std=approaches[b.id]
  eachEdge(clockwise(b.p),(a,c,i)=>{
    const w=distance(a,c)
    if(w<7.1)return
    const dx=c[0]-a[0],dz=c[1]-a[1],nx=-dz/w,nz=dx/w
    const ratio=std&&std[0]===i?clamp(std[1]??.5,3.54/w,1-3.54/w):.5
    out.push({x:a[0]+dx*ratio,z:a[1]+dz*ratio,nx,nz,w,i})
  },true)
  return out
}
export function buildingDoor(b:Footprint):Facing|undefined{
  if(!b.campus||!b.name)return
  const list=wallsOf(b),main=approaches[b.id]
  if(main){
    const assigned=list.find(f=>f.i===main[0])
    if(assigned)return assigned
  }
  const score=(f:Facing)=>f.w*(1+preference(f.x,f.z,f.nx,f.nz,b))
  return list.sort((a,b)=>score(b)-score(a))[0]
}
