import {clamp,heading,line,type Point} from '../../math'
import {padY} from '../grades'
import {elevenFoyer} from './elevenFoyer'
import {entry,type GateEntry} from './teachingEntry'
import {officeEntries,officeCourt,officeWalks} from './administration'
export type {GateEntry} from './teachingEntry'
import type {Campus} from '../campus'

// The main façades look at each other. The long garden façades look into
// two separate courtyards. Indices below refer to the original OSM rings.
const NORTH=28728165,SOUTH=28728176
const front11=entry({id:NORTH,edge:6,side:false,width:8.38,projection:2.84,depth:3.79,steps:3,top:.42,soffit:3.763,slab:.536,approach:11.73})
const front12=entry({id:SOUTH,edge:2,side:false,width:7.72,projection:2.43,depth:3.59,steps:3,top:.317,soffit:3.456,slab:.532,approach:11.97})
export const side11=entry({id:NORTH,edge:2,u:32,side:true,width:9.28,projection:4.161,depth:5.15,steps:2,top:.266,soffit:3.662,slab:.527,approach:40.9})
export const side12=entry({id:SOUTH,edge:6,u:33,side:true,width:7.79,projection:3.015,depth:4.221,steps:3,top:.398,soffit:3.385,slab:.318,approach:39.5})
export const oldFoyer=elevenFoyer(side11)
export const gateEntries=[front11,front12,side11,side12]
const entries=[...gateEntries,...officeEntries]

type Section='tower'|'link'|'spine'|'return'|'annex'
export type GateWing={section:Section,p:Point[],levels:number,h:number}
function wings(north:boolean){
  const p=(north?front11:front12).f.p
  // Each cut terminates exactly on the original outline. A common edge
  // belongs to both adjoining wings so the roof cannot spring a leak.
  const slice=(section:Section,levels:number,...points:(number|Point)[]):GateWing=>({
    section,levels,p:points.map(v=>typeof v==='number'?p[v]:v),
    h:levels*(north?3.857:3.701)+(section==='tower'?.996:.68)
  })
  if(north){
    const a=line(p[9],p[10],.601),b=line(p[9],p[10],.931),c=line(p[1],p[2],.765)
    return [
      slice('tower',4,4,5,6,7,8,9),
      slice('link',4,9,a,3,4),
      slice('spine',5,a,b,16,17,c,2,3),
      slice('return',4,c,17,18,19,0,1),
      slice('annex',3,b,10,11,12,13,14,15,16)
    ]
  }
  const a=line(p[11],p[0],.393),b=line(p[7],p[8],.226)
  return [
    slice('tower',4,0,1,2,3,4,5),
    slice('link',3,5,6,a,0),
    slice('spine',6,a,6,7,b,10,11),
    slice('return',3,b,8,9,10)
  ]
}
function hall(main:GateEntry,side:GateEntry,name:string,zone:string){
  const {id,start,f,edge,door}=main,parts=wings(id===NORTH)
  const visit={...start,yaw:heading(start,door),name,zone}
  const levels=Math.max(...parts.map(p=>p.levels)),h=Math.max(...parts.map(p=>p.h))
  // Draw only the portion of each party wall above its neighbour.
  const faces=parts.flatMap(wing=>wing.p.map((b,i,p)=>{
    const a=p[(i+1)%p.length]
    const neighbour=parts.find(w=>w!==wing&&w.p.includes(a)&&w.p.includes(b))
    const porch=[main,side].find(e=>e.f.a===a&&e.f.b===b)
    return {wing,a,b,bottom:neighbour?.h??0,porch}
  })).filter(w=>w.wing.h>w.bottom)
  return {id,main,side,visit,parts,faces,h,levels,front:f.p.length-2-edge}
}
export const eleven=hall(front11,side11,'第十一教学楼','老行政楼 · 正门内北侧')
export const twelve=hall(front12,side12,'第十二教学楼','教十二 · 正门内南侧')
export const gateHalls=[eleven,twelve]
// Shallow surface units on the two flat roofs, expressed in each garden
// frame. Keep the ridge clear for gliding, with a solid lip under the fan.
export const gardenRoofs=gateHalls.map(({side,parts},j)=>{
  const {h}=parts.find(wing=>wing.section==='spine')!
  const stations=j?[9.63,37.53,48.345]:[7.451,21.463,51.812,59.567]
  const equipment=stations.map((u,i)=>({
    u,d:i%2?-8.26:-5.678,w:i===0?1.851:1.332,depth:1.417,height:i%2?.684:.864
  }))
  return {side,h,equipment}
})
export const gateHallById=new Map(gateHalls.map(h=>[h.id,h]))
export type GateHall=typeof eleven
// Tree clusters from the broad canopy in the two entrance gardens. Keep
// the path from the avenue and the view of the academy stone clear.
export const gateGroves=[
  [41.31,-82.98,1.018,5],[44.37,-74.02,.975,0],[40.416,-66.941,1.16,0],
  [44.07,-53.974,1.061,5],[38.83,-50.22,.752,3],[45.04,-42.11,.849,0],
  [44.181,-32.543,.947,5],[38.606,-28.54,.671,3],
  [-41.74,-83.14,1.198,0],[-37.26,-75.6,.819,3],[-44.02,-70.34,.974,5],
  [-39.74,-65.017,.927,0],[-43.53,-53.484,1.163,0],[-38.41,-48.72,.789,3],
  [-42.76,-41.877,1.114,5],[-39.941,-34.15,.927,0],[-45.712,-30.42,.854,3]
] as const
export const gatePaving:Point[][]=entries.flatMap(({f,m,half,side,depth,approach})=>[
  f.box(m-half-.793,m+half+.793,-.03,depth+.84),
  f.box(m-2.19,m+2.19,depth+.78,approach-.29),
  ...(side?[f.box(5.84,f.w-5.31,1.07,13.6)]:[])
]).concat(officeWalks)
export const courtCars=[side11,side12].flatMap(({f,m},j)=>[9.831,12.952,16.073,m+15.1,m+18.222].map((u,i)=>{
  const d=5.89,park=f.spot(u,d)
  return {f,u,d,park,empty:i===1||i===3||i===4&&!!j,
    yaw:heading(park,f.spot(u,0))+(i===2?Math.PI:0),
    paint:['#dcd8cd','#f6e9ca','#3c4851','#dab368','#547a87'][(i+j)%5]}
}))
export const courtBikes=[side11,side12].flatMap(({f,m},j)=>Array.from({length:9},(_,i)=>{
  const t=i<5?i-11:i+2
  const u=m+t*.984,d=3.87+Math.cos(i*3.96)*.197
  const park=f.spot(u,d)
  return {...park,kind:(i+j)%3===1?'scooter' as const:'bike' as const,
    yaw:heading(park,f.spot(u,0))+(i%4===2?Math.PI:0)+.283*Math.sin(i+1),
    paint:['#5e7f89','#eee7da','#dcac33','#353d45','#92c2bf'][(i+3*j)%5]}
}))
export function inGateCourt(x:number,z:number){
  if(x>65)return officeCourt(x,z)
  if(z< -107||z> -22||x< -65)return false
  for(const {f,m,half,depth,side,approach} of gateEntries){
    const {u,d}=f.toLocal(x,z)
    if(d<-.1||d>approach+1)continue
    if(Math.abs(u-m)<(d<depth+1?half+1.17:2.85))return true
    if(side&&d<14.37&&u>4.5&&u<f.w-4.22)return true
  }
  return false
}
export function gateSteps(x:number,z:number){
  if(oldFoyer.contains(x,z))return Math.max(0,oldFoyer.datum+oldFoyer.top-padY(x,z))
  if(z< -106||z> -53||x>150||x< -63)return 0
  for(const {f,m,depth,half,steps,tread,top,rise,datum} of entries){
    const {u,d}=f.toLocal(x,z)
    if(d<-.03||d>depth||Math.abs(u-m)>half-.16)continue
    const i=clamp(Math.floor((depth-d)/tread),0,steps-1)
    return Math.max(0,datum+top-(steps-1-i)*rise-padY(x,z))
  }
  return 0
}
export function gateHallSolids(w:Campus){
  for(const hall of gateHalls)for(const {p,h,section} of hall.parts){
    if(hall===eleven&&section==='spine')oldFoyer.solids(w,p,h)
    else w.solid(p,h,'楼宇')
  }
  for(const {side:{f},h,equipment} of gardenRoofs)for(const {u,d,w:width,depth,height} of equipment){
    w.solid(f.box(u-width/2,u+width/2,d-depth/2,d+depth/2),h+height,'屋面风机',h)
  }
  for(const {f,m,half,posts,projection,depth,soffit,slab,top,datum} of entries){
    w.solid(f.box(m-half,m+half,-.05,projection),soffit+slab,'门厅雨棚',soffit,0,datum)
    w.solid(f.box(m-half+.16,m+half-.16,-.03,depth),top,'教学楼台阶',-1,.366,datum)
    for(const u of posts){
      w.solid(f.box(u-.162,u+.162,projection-.604,projection-.28),soffit,'门厅立柱',-1,0,datum)
      w.solid(f.box(u-.232,u+.232,projection-.849,depth),top+.631,'台阶翼墙',-1,0,datum)
    }
  }
}
