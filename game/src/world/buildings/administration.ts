import {heading,type Point} from '../../math'
import {entry} from './teachingEntry'
import {shopFrame} from '../shopFrame'
import type {Campus} from '../campus'

// The west court opens into the lane from the running track. The square
// block and the long wing have separate outlines but share a campus card.
export const OFFICE=28728161,ANNEX=28728167
export const officeEntry=entry({id:OFFICE,edge:7,from:0,u:37.19,side:false,
  width:10.076,projection:3.136,depth:4.18,steps:3,top:.49,soffit:3.609,slab:.667,approach:18.63})
export const dormEntry=entry({id:OFFICE,edge:1,side:false,
  width:6.813,projection:2.161,depth:2.97,steps:2,top:.35,soffit:3.103,slab:.4,approach:11.155})
export const officeEntries=[officeEntry,dormEntry]
export const officeWing={p:officeEntry.f.p,levels:6,h:22.746}
export const officeAnnex={p:shopFrame(ANNEX,2,1).p,levels:3,h:11.88}
export const officeBlocks=new Map([[OFFICE,officeWing],[ANNEX,officeAnnex]])
const {f,m,start,door}=officeEntry
export const officeView={...start,yaw:heading(start,door),name:'行政楼',zone:'教十三 · 七舍南侧'}
export const officeFace:[number,number]=[f.p.length-1-f.p.indexOf(f.a),m/f.w]
export const officePitch=3.649
export const blade={pitch:3.358,edge:m-3.5*3.358,depth:1.119,w:.313,base:3.929}
export const officePhoto={
  ...f.spot(m,blade.depth+.1),y:blade.base+officePitch,
  from:f.spot(m+16.026,11.943),near:9,far:46,lens:31,portraitLens:55
}
export const roofRoom={u:12.42,d:-7.717,w:8.736,depth:6.584,h:2.771}
export const officeWalks:Point[][]=[
  f.box(26.013,56.16,1.36,30.163),
  f.box(29.367,45,0,3.571),
  dormEntry.f.box(12.24,37.631,.823,6.678)
]
// A row of parking bays faces the low wing. Preserve the through walk to
// the pool on the far side and the route from the stadium at the west end.
export const officeBays=Array.from({length:6},(_,i)=>{
  const u=28.71,d=7.76+3.082*i,pt=f.spot(u,d)
  return {u,d,pt,empty:i===2,yaw:heading(pt,f.spot(u-2,d))+(i===1?Math.PI:0),
    paint:['#dddcd6','#78412c','#6b786b','#3b464c','#e0e0df','#b6b8b9'][i]}
})
export const officeBikes=Array.from({length:6},(_,i)=>{
  const u=14.97+1.048*i,d=3.91+Math.cos(3*i)*.217,q=dormEntry.f
  const pt=q.spot(u,d)
  return {...pt,kind:i%3?'bike' as const:'scooter' as const,yaw:heading(pt,q.spot(u,0))+.129*Math.sin(i),
    paint:['#2f494b','#e4b055','#7d4942','#cdb889','#589192','#5189a4'][i]}
})
export const officeTrees=[
  [120.113,-81.806,.923,0],[103.316,-81.532,.818,2],[105.992,-45.928,1.04,5],
  [122.476,-45.738,1.081,0],[91.733,-54.48,1.079,0],[91.117,-66.988,1.088,5],
  [91.034,-73.931,.867,0],[150.216,-86.876,1.071,0],[149.58,-56.476,.981,5]
] as const
export function officeCourt(x:number,z:number){
  if(x<96||x>157||z< -97||z> -46)return false
  const {u,d}=dormEntry.f.toLocal(x,z)
  if(d>0)return d<11.6&&u>11.6&&u<38.8
  const yard=f.toLocal(x,z)
  return yard.d>=0&&yard.d<31.13&&yard.u>25.817&&yard.u<56.537
}
export function officeSolids(w:Campus){
  const {depth,pitch,w:width,edge}=blade
  for(let i=0;i<=7;i++){
    const u=edge+i*pitch
    const inDoor=Math.abs(u-m)<officeEntry.half-.1
    w.solid(f.box(u-width/2,u+width/2,-.03,depth),officeWing.h-.37,'遮阳隔板',inDoor?officeEntry.soffit:-1)
  }
  const o=roofRoom,deck=officeWing.h
  w.solid(f.box(o.u-o.w/2,o.u+o.w/2,o.d-o.depth/2,o.d+o.depth/2),deck+o.h,'屋顶机房',deck)
}
