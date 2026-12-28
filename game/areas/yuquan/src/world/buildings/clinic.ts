import {shopFrame,coordinateFrame} from '../shopFrame'
import {heading,line,PI} from '../../math'
import type {Campus} from '../campus'

// The official building cards show two four-storey blocks and one low
// service wing. Keep the original survey perimeter. Party walls, storey
// heights and the ward entrance are fitted to the game footprint.
export const HOSPITAL=252081342
export const medical=shopFrame(HOSPITAL,15,14)
const {p,pt,box,spot,toLocal}=medical
const at=(i:number)=>toLocal(...p[i]).u
export const wing=10.49
const seam=line(p[12],p[13],(wing-at(12))/(at(13)-at(12)))
const cut=pt(wing,0)
const outpatientPlan=[...p.slice(0,3),...p.slice(8,13),seam,cut,...p.slice(15)]
export const outpatientBlock={h:15.94,levels:4,p:outpatientPlan}
export const serviceBlock={h:4.227,levels:1,p:[seam,p[13],p[14],cut]}
export const inpatientBlock={h:15.94,levels:4,p:p.slice(2,9)}
export const wards=[outpatientBlock,serviceBlock,inpatientBlock]
export const inpatient=coordinateFrame(p,7,6,HOSPITAL)
export const wardEntry=9.246
export const wardPorch={left:wardEntry-4.20,right:wardEntry+4.20,depth:3.86,soffit:3.439,top:4.035}
export const clinicRoofGear=[[-6.13,-17.15],[31.76,-50.06],[38.44,-22.35]]
export const clinicPaths=[
  inpatient.box(wardEntry-4.62,wardEntry+4.62,-.193,4.31),
  inpatient.box(wardEntry-2.693,wardEntry+2.693,4.19,10.329),
  box(25.49,31.68,-28.295,10.325),box(24.62,30.97,-42.65,-27.91),
  box(2.456,25.459,-42.619,-40.07),box(2.474,5.534,-40.088,-23.652),
  box(5.306,25.883,-30.984,-28.377),box(12.934,15.469,-40.231,-36.517)
]
export const clinicSeats=[7.48,20.451].map(u=>({...spot(u,-41.951),yaw:PI}))
export const clinicPots=[inpatient.spot(wardEntry-3.594,3.497),inpatient.spot(wardEntry+3.594,3.497)]
export const wardLobby={left:4.176,right:14.36,back:-8.85,ceiling:3.451,level:.079,half:1.156}
const arrival=inpatient.spot(wardEntry+.293,14.74)
export const wardDoor=inpatient.spot(wardEntry,.50)
export const wardVisit={name:'校医院住院部',zone:'玉泉分院 · 接待厅',...arrival,
  yaw:heading(arrival,wardDoor),plot:inpatient.spot(wardEntry,-3.61)}
export const wardFurniture:[number,number,number,number,number,string][]=[
  [4.19,5.106,-6.473,-2.707,1.138,'等候椅'],
  [4.28,5.074,-2.311,-1.517,1.462,'盆栽'],
  [13.29,14.36,-3.596,-1.49,2.143,'服务柜'],
  [10.172,14.36,-6.782,-5.69,1.279,'接待台'],
  [4.176,10.163,-8.85,-8.45,3.45,'病区门'],
  [13.426,14.36,-7.988,-7.106,1.646,'盆栽']
]
export function inWard(x:number,z:number,extra=0){
  if(x<631-extra||x>645+extra||z< -312-extra||z> -300+extra)return false
  const {u,d}=inpatient.toLocal(x,z),a=wardLobby
  return u>a.left-extra&&u<a.right+extra&&d>a.back-extra&&d<.57+extra
}
export const entryU=4.64
const road=spot(entryU-.56,14.675)
export const visitClinic={name:'玉泉校医院',...road,yaw:heading(road,spot(entryU,0)),
  zone:'浙大医院门诊部 · 四食堂对面',plot:spot(entryU,-3.9)}
export const clinicApron=box(-3.22,10.62,-.12,3.49)
export const clinicDrive=box(-.63,9.87,2.76,11.32)
// Along both edges of the drive, leaving the ambulance approach open.
export const cycleRows:[number,number,number,number][]=[
  [0,6.26,0,5],[9.03,5.88,PI,4]
].map(([u,d,rot,n])=>{const [x,z]=pt(u,d);return [x,z,rot+.012,n]})
export const clinicPlants=[
  [589.02,-296.22,.953,0],[593.57,-302.38,.736,3],[584.62,-298.56,1.01,2],
  [609.72,-295.66,.652,3],[616.24,-296.35,.712,3],[621.78,-294.83,.393,0],
  [631.61,-296.2,.841,0],[630.53,-298.82,.764,2],[642.81,-296.72,.942,0],
  [583.6,-281.42,.893,2],
  [621.77,-283.12,.87,2],[628.43,-282.73,.874,2],[636.54,-283.13,.92,2]
]
// The facade/roof follow the surveyed outline. The lobby is a playable
// interpretation of the public ground floor, not an indoor navigation plan.
export const lobby={left:.277,right:10.207,back:-16.883,ceiling:3.56,half:1.292,level:.146}
export const eyeBoard=spot(5.381,-14.326)
export const lobbyFurniture:[number,number,number,number,number,string][]=[
  [.277,1.175,-3.422,-2.086,1.95,'自助机'],[9.421,10.207,-3.248,-1.902,1.92,'自助机'],
  [.383,1.25,-8.293,-4.542,1.272,'候诊椅'],[9.22,10.109,-8.293,-4.542,1.272,'候诊椅'],
  [.277,3.758,-16.883,-11.331,3.56,'门诊药房'],[7.62,10.207,-16.883,-11.331,3.56,'挂号收费'],
  [.39,1.154,-10.081,-9.34,1.603,'花盆'],[9.417,10.109,-9.99,-9.27,1.664,'花盆'],
  [4.371,6.387,-16.883,-15.958,2.573,'挑战机']
]
export function inClinic(x:number,z:number,extra=0){
  if(x<596-extra||x>609+extra||z< -319-extra||z> -299+extra)return false
  const {u,d}=toLocal(x,z)
  return u>lobby.left-extra&&u<lobby.right+extra&&d>=lobby.back-extra&&d<.759+extra
}
export function clinicFloor(x:number,z:number){
  const {u,d}=toLocal(x,z)
  if(d<.761&&u>lobby.left&&u<lobby.right&&d>=lobby.back)return lobby.level
  if(Math.abs(u-entryU)<3.555&&d<2.77&&d>=.758)return d>2.643?.063:d>2.512?.092:d>2.389?.12:lobby.level
  return 0
}
export function hospitalWalls(w:Campus){
  const {left,right,back,ceiling,half}=lobby
  const lower=[...p.slice(0,3),...p.slice(8,13),seam,cut,pt(right,0),pt(right,back),pt(left,back),pt(left,0),...p.slice(15)]
  w.solid(lower,ceiling,'楼宇')
  w.solid(outpatientBlock.p,outpatientBlock.h,'楼宇',ceiling)
  w.solid(serviceBlock.p,serviceBlock.h,'楼宇')
  const v=wardLobby,ward=inpatient.pt
  const wardBase=[...p.slice(2,7),ward(v.right,0),ward(v.right,v.back),ward(v.left,v.back),ward(v.left,0),p[7],p[8]]
  w.solid(wardBase,v.ceiling,'楼宇')
  w.solid(inpatientBlock.p,inpatientBlock.h,'楼宇',v.ceiling)
  for(const [u,d] of clinicRoofGear)w.solid(box(u-2.17,u+2.17,d-2.04,d+2.04),
    outpatientBlock.h+2.195,'医院屋顶设备',outpatientBlock.h-.06)
  w.solid(box(.06,5.16,-6.365,-2.506),outpatientBlock.h+1.108,'门诊屋顶机房',outpatientBlock.h-.05)
  const a=wardPorch
  w.solid(inpatient.box(a.left,a.right,-.036,a.depth),a.top,'住院部雨棚',a.soffit)
  const west=wardEntry-v.half,east=wardEntry+v.half
  w.solid(inpatient.box(v.left,west,-.112,.569),a.soffit,'住院部玻璃隔断')
  w.solid(inpatient.box(east,v.right,-.112,.569),a.soffit,'住院部玻璃隔断')
  w.solid(inpatient.box(west,east,-.112,.569),a.soffit,'住院部门楣',2.52)
  w.solid(inpatient.box(west,east,.385,.53),2.52,'住院部步行入口',-1,.374)
  for(const [left,right,back,front,h,label] of wardFurniture)w.solid(inpatient.box(left,right,back,front),h,label)
  for(const pt of clinicPots)w.post(pt.x,pt.z,.39,1.51,'住院部花盆')
  const solid=(a:number,b:number,c:number,d:number,h:number,label:string,base=-1)=>
    w.solid(box(a,b,c,d),h,label,base)
  solid(-4.98,entryU-half,-.27,.755,4.683,'门诊大厅')
  solid(entryU+half,10.74,-.27,.755,4.683,'门诊大厅')
  solid(entryU-half,entryU+half,-.27,.755,4.683,'门诊门楣',2.573)
  w.solid(box(entryU-half,entryU+half,.392,.581),2.57,'门诊步行入口',-1,.374)
  for(const item of lobbyFurniture)solid(...item)
  solid(entryU-3.41,entryU+3.41,.42,2.678,3.67,'门诊雨棚',3.391)
  solid(10.53,26.3,0,2.152,4.247,'侧廊',3.964)
  for(const u of [11.24,17.78,24.21])solid(u-.084,u+.084,1.62,1.82,4.028,'廊柱')
  solid(-2.91,-.83,6.56,7.71,2.541,'电话亭')
  for(const [u,d] of [[-.66,3.22],[10.17,3.92]])solid(u-1.46,u+1.46,d-.19,d+.19,2.36,'宣传栏')
  solid(10.014,10.53,7.66,8.174,1.05,'果皮箱')
}
