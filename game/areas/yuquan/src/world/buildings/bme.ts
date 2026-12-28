import type {Campus} from '../campus'
import {shopFrame} from '../shopFrame'
import {abovePad} from '../grades'
import {heading,type V2} from '../../math'

// East elevation on Tiyuan Rd. Preserve way/255607739. The covered court
// follows the roof light. The door widths and exhibition are playable estimates.
export const BIO=255607739
export const bio=shopFrame(BIO,2,1)
export const bmeHeight=23.63,roofLight=20.74
export const skyCourt={l:16.14,r:35.86,front:-11.63,back:-37.19}
export const outerDoor={l:22.64,r:30.08},doorAxis=(outerDoor.l+outerDoor.r)*.5
export const backDoor={l:18.34,r:25.51}
export const crossing={start:-22.26,end:-27.64}
export const westPortico=[17.76,26.09]
export const bioPaving=bio.box(-4.52,55.17,-49.2,16.19)
export const planters=[[18.276,-15.893],[33.712,-15.893],[18.276,-33.693],[33.712,-33.693]]
export const displayPlinth={u:26,d:-24.81,r:1.62}
export const biocars=[
  [8.03,6.84,3.087,'#b1bac1'],[14.11,6.74,-.034,'#894343'],
  [17.18,6.81,3.158,'#303841'],[35.71,6.7,3.17,'#394956'],
  [42.02,6.77,.048,'#d6d8d4']
] as const
const approach=bio.spot(14.875,24.75)
export const bioArrival={...approach,name:'周亦卿科技大楼',yaw:heading(approach,bio.spot(doorAxis,-4.813)),zone:'生仪大楼 · 体苑路'}
export function inBio(x:number,z:number,margin=0){
  if(x< -246-margin||x> -191+margin||z< -312-margin||z> -261+margin)return false
  const {u,d}=bio.toLocal(x,z)
  return d<=margin&&d>=-45.64-margin&&u>=-margin&&u<=50.39+margin
}
export function inAtrium(p:V2&{y:number},margin=0){
  if(!inBio(p.x,p.z,margin))return false
  const {u,d}=bio.toLocal(p.x,p.z)
  const {l,r,front,back}=skyCourt
  return abovePad(p)<(u>l&&u<r&&d<front&&d>back?roofLight:5.63)
}
export const bmeRooms:[number,number,number,number,number,number][]=[]
const {l,r,front,back}=skyCourt
// The same boxes form cut-outs in the renderer, the routes and the physics world.
// u increases along the street, d is negative inside the building.
for(const [a,b] of [[0,l],[r,50.38]]){
  bmeRooms.push([a,b,-45.64,crossing.end,0,bmeHeight],[a,b,crossing.start,-3.04,0,bmeHeight],
    [a,b,crossing.end,crossing.start,4.68,bmeHeight],[a,b,-3.04,-1.62,0,19.84])
}
for(const [low,high,gate] of [[backDoor.l,backDoor.r,0],[outerDoor.l,outerDoor.r,1]]){
  const a=gate?front:-45.64,b=gate?-1.62:back
  bmeRooms.push([l,low,a,b,0,19.84],[high,r,a,b,0,19.84],[low,high,a,gate?-6.27:b,gate?6.81:4.68,19.84])
}
bmeRooms.push([outerDoor.l,outerDoor.r,-6.27,-1.62,6.81,8.12],[outerDoor.l,outerDoor.r,-6.27,-1.62,16.84,19.84])
export const passagePosts=[7.01,10.79,14.58,18.36,22.14,30.58,34.36,38.14,41.92,45.7,49.48]
export function bioSolids(w:Campus){
  for(const [a,b,c,d,y,h] of bmeRooms)w.solid(bio.box(a,b,c,d),h,'周亦卿楼',y===0?-1:y)
  for(const u of passagePosts)w.solid(bio.box(u-.464,u+.464,-1.68,.11),7.92,'砖柱')
  w.solid(bio.box(0,6.73,-1.68,-.43),19.66,'生仪楼山墙')
  for(const [a,b,y,h] of [[6.53,22.64,6.98,19.94],[30.08,49.88,6.98,19.94],[22.64,30.08,6.98,8.12],[22.64,30.08,16.84,19.94]])
    w.solid(bio.box(a,b,-1.67,0),h,'清水砖墙',y)
  w.solid(bio.box(6.39,49.91,-.28,3.13),3.87,'门前玻璃雨棚',3.64)
  w.solid(bio.box(6.09,50,-.47,.25),4.19,'雨棚横梁',3.45)
  w.solid(bio.box(westPortico[0],westPortico[1],-51.92,-45.55),4.92,'西侧连廊',4.46)
  w.solid(bio.box(l-.1,r+.1,back-.1,front+.1),roofLight,'中庭采光顶',19.65)
  w.solid(bio.box(38,45.91,-1.1,1.48),21.98,'玻璃悬窗',11.04)
  for(const [u,d] of planters)w.solid(bio.box(u-1.19,u+1.19,d-1.87,d+1.87),.69,'中庭树池')
  for(const u of [23.491,29.229])w.solid(bio.box(u-.843,u+.843,-2.062,-1.883),3.25,'门厅玻璃')
  for(const u of [18.04,25.81])w.solid(bio.box(u-.27,u+.27,-51.75,-51.19),4.53,'连廊柱')
  const t=displayPlinth,p=bio.spot(t.u,t.d)
  w.post(p.x,p.z,t.r,10.19,'双螺旋展台')
  // Walkers and the camera fit through the portals. Vehicles stop outside.
  for(const [a,b,d] of [[outerDoor.l,outerDoor.r,-1.85],[backDoor.l,backDoor.r,-45.11]]){
    w.solid(bio.box(a,b,d-.11,d+.11),2.31,'展厅请步行',-1,.367)
  }
  for(const u of [1.19,49.39])w.solid(bio.box(u-.1,u+.1,crossing.end,crossing.start),2.31,'展厅请步行',-1,.367)
}
