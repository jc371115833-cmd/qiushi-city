import {shopFrame} from './shopFrame'
import {heading,line,PI} from './math'
import type {Campus} from './campus'

// Outpatient entrance faces the Fourth Canteen across the north/south lane.
// Use the surveyed outline as the perimeter. The glazed ward and lower
// ancillary wing share a party wall, estimated from the panorama and roofline.
export const HOSPITAL=252081342
export const medical=shopFrame(HOSPITAL,15,14)
const {p,pt,box,spot,toLocal}=medical
const at=(i:number)=>toLocal(...p[i]).u
export const wing=10.49
const seam=line(p[12],p[13],(wing-at(12))/(at(13)-at(12)))
export const wards=[
  {h:12.51,p:[...p.slice(0,13),seam,pt(wing,0),...p.slice(15)]},
  {h:8.28,p:[seam,p[13],p[14],pt(wing,0)]}
]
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
  [631.61,-296.2,.841,0],[636.19,-299.05,.863,2],[642.81,-296.72,.942,0],
  [583.6,-281.42,.893,2],[592.17,-281.61,.866,2],[598.6,-282.24,.798,2],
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
  const lower=[...p.slice(0,13),seam,pt(wing,0),pt(right,0),pt(right,back),pt(left,back),pt(left,0),...p.slice(15)]
  w.solid(lower,ceiling,'楼宇')
  w.solid(wards[0].p,wards[0].h,'楼宇',ceiling)
  w.solid(wards[1].p,wards[1].h,'楼宇')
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
