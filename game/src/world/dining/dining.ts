import {clamp,type Point,type V2,hypot} from '../../math'
import type {Campus} from '../campus'

// Local coordinates on the building's long edge. u increases along the windows,
// d goes through the entrance and into the canteen, y is measured from pavement.
export const DINER=28907119
export const LEVEL=4.84, HEIGHT=12, DEPTH=17.8, HALL=hypot(3.1,54.5)
const c=54.5/HALL,s=3.1/HALL
export const dineYaw=Math.atan2(c,s)
export const dinePoint=(u:number,d:number):Point=>[494.7+s*u+c*d,-270.8+c*u-s*d]
export const dxy=(u:number,d:number):V2=>{const [x,z]=dinePoint(u,d);return {x,z}}
export function interior(x:number,z:number){
  const a=x-494.7,b=z+270.8
  return {u:s*a+c*b,d:c*a-s*b}
}
export const inDiner=(x:number,z:number,margin=0)=>{
  if(x<489-margin||x>519+margin||z< -272-margin||z> -215+margin)return false
  const {u,d}=interior(x,z)
  return u>=-margin&&u<=HALL+margin&&d>=-margin&&d<=DEPTH+margin
}
export function dRect(u:number,d:number,w:number,l:number):Point[]{
  return [dinePoint(u-w/2,d-l/2),dinePoint(u-w/2,d+l/2),dinePoint(u+w/2,d+l/2),dinePoint(u+w/2,d-l/2)]
}
export const serving=dxy(26,10.6)
export const coffee=dxy(10.206,11.014)
export const southDoor=[23.176,27.51] as const
export const westDoor=[7.752,10.048] as const
export const canopyPosts=[19.492,23.053,27.637,31.116]
export const westLights=[1.284,3.392,5.47]
export const longTable={u:46.209,d:10.759,length:6.863}
export const loungeColumns=[3.87,7.77,11.669,15.568,19.467,31.161,35.059,38.959,42.858,46.757,50.656]
export const buffet=dxy(3.177,4.139),hotBar=dxy(3.177,13.661)
export function buffetSide(p:V2){
  const {u,d}=interior(p.x,p.z)
  if(u<2.283||u>3.854)return 0
  if(d>1.146&&d<7.146)return 1
  if(d>10.654&&d<16.654)return 2
  return 0
}
export const stair={start:32,end:42.5,lip:43.58,edge:13.84,wall:17.22}
export function stairsY(x:number,z:number){
  if(x<509||x>516.4||z< -241||z> -227.5)return null
  const {u,d}=interior(x,z),a=stair
  if(u<a.start||u>a.lip+.02||d<a.edge||d>a.wall)return null
  return LEVEL*clamp((u-a.start)/(a.end-a.start))
}
export type Table={u:number,d:number,w:number,l:number,y:number,booth:boolean}
export const tables:Table[]=[]
for(const u of [3,7,11,15,19,34,38,42,46,50]){
  for(const d of [2.538,8.108]){
    if((u===3||u===46)&&d>5||d<4&&(u===19||u===34))continue
    tables.push({u,d,w:2.87,l:1.98,y:0,booth:d<4})
  }
  if(u>48)tables.push({u,d:13.76,w:2.72,l:1.91,y:0,booth:true})
}
for(const u of [5.3,9.1,12.9,16.7,20.5,24.3,28.1,31.9,35.7,39.5,43.3,47.1]){
  for(const d of [2.34,5.81,11.95,15.36]){
    if(d>14&&u>30&&u<45)continue
    tables.push({u,d,w:2.63,l:2.06,y:LEVEL,booth:false})
  }
}
export function diningCollision(world:Campus){
  const slab=(u1:number,u2:number,d1:number,d2:number,h:number,tag:string,low=-1)=>
    world.solid(dRect((u1+u2)/2,(d1+d2)/2,u2-u1,d2-d1),h,tag,low)
  // Roof, masonry perimeter, double doors and a suspended floor with a real stairwell.
  slab(0,HALL,0,DEPTH,HEIGHT,'楼宇',9)
  slab(0,HALL,DEPTH-.41,DEPTH,9.1,'楼宇')
  slab(0,.44,0,westDoor[0],9.1,'楼宇')
  slab(0,.44,westDoor[1],DEPTH,9.1,'楼宇')
  slab(0,.44,westDoor[0],westDoor[1],9.1,'门楣',2.947)
  for(const u of canopyPosts)slab(u-.137,u+.137,-3.359,-3.11,3.917,'门廊柱')
  for(const x of loungeColumns)slab(x-.295,x+.295,4.185,4.782,LEVEL,'方柱')
  for(const s of [-1,1]){
    for(const u of westLights){
      const d=DEPTH/2+s*(2.923+u*.077)
      slab(-u-.284,-u+.284,d-.288,d+.288,1.154,'花岗岩灯柱')
    }
    for(const a of [1.263,3.735]){
      const d=DEPTH/2+s*a
      slab(-6.843,-6.465,d-.195,d+.195,.487,'石球')
    }
  }
  slab(19.25,31.41,-3.718,0,4.217,'南廊雨棚',3.868)
  slab(31.342,50.55,-2.725,0,4.216,'东段雨棚',3.812)
  slab(HALL-.44,HALL,0,DEPTH,9.1,'楼宇')
  slab(0,southDoor[0],0,.37,9.1,'楼宇')
  slab(southDoor[1],HALL,0,.37,9.1,'楼宇')
  slab(southDoor[0],southDoor[1],0,.38,9.1,'门楣',3.15)
  // The west double door leads to the café aisle. A second wall
  // upstairs separates the food line from the high gable windows.
  slab(4.077,17.87,11.85,17.54,LEVEL,'生活空间')
  slab(1.068,3.331,14.82,17.33,3.931,'冷柜')
  slab(44.215,48.226,7.128,14.392,3.19,'西餐长桌')
  const {start,lip,edge,wall}=stair
  slab(0,HALL,0,edge,LEVEL,'楼板',LEVEL-.34)
  slab(0,start,edge,DEPTH,LEVEL,'楼板',LEVEL-.34)
  slab(lip,HALL,edge,DEPTH,LEVEL,'楼板',LEVEL-.34)
  slab(0,HALL,wall,DEPTH,LEVEL,'楼板',LEVEL-.34)
  slab(start-.04,lip,edge-.158,edge,LEVEL+1.02,'楼梯护栏')
  slab(start-.18,start,edge,wall,LEVEL+1.02,'楼梯护栏',LEVEL-.34)
  slab(start,lip,wall,wall+.16,LEVEL+1.02,'楼梯护栏')
  slab(lip-.12,lip+.23,edge,wall,LEVEL,'楼梯平台',0)
  slab(19,31,11.85,17.54,1.75,'餐台')
  slab(.4,2.324,1.032,7.245,LEVEL+1.652,'餐台',LEVEL)
  slab(.4,2.324,10.555,16.759,LEVEL+1.652,'餐台',LEVEL)
  slab(HALL-1.13,HALL,0,DEPTH,9.3,'木饰面',LEVEL)
  for(const t of tables)world.solid(dRect(t.u,t.d,t.w,t.l),t.y+(t.booth?1.22:.99),'餐桌',t.y-.02)
}
