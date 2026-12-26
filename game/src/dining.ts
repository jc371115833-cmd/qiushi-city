import {xy,clamp,type Point,type V2,PI,hypot} from './math'
import type {Campus} from './campus'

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
export const study=dxy(11.5,8.57)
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
  for(const d of [3.19,8.25])tables.push({u,d,w:2.87,l:1.98,y:0,booth:d<4})
  if(u<=15||u>43)tables.push({u,d:13.76,w:2.72,l:1.91,y:0,booth:true})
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
  slab(0,.44,0,DEPTH,9.1,'楼宇')
  slab(HALL-.44,HALL,0,DEPTH,9.1,'楼宇')
  slab(0,21.92,0,.37,9.1,'楼宇')
  slab(29.5,HALL,0,.37,9.1,'楼宇')
  slab(21.92,29.5,0,.38,9.1,'门楣',3.61)
  const {start,end,lip,edge,wall}=stair
  slab(0,HALL,0,edge,LEVEL,'楼板',LEVEL-.34)
  slab(0,start,edge,DEPTH,LEVEL,'楼板',LEVEL-.34)
  slab(lip,HALL,edge,DEPTH,LEVEL,'楼板',LEVEL-.34)
  slab(0,HALL,wall,DEPTH,LEVEL,'楼板',LEVEL-.34)
  slab(start-.04,lip,edge-.158,edge,LEVEL+1.02,'楼梯护栏')
  slab(start-.18,start,edge,wall,LEVEL+1.02,'楼梯护栏',LEVEL-.34)
  slab(start,lip,wall,wall+.16,LEVEL+1.02,'楼梯护栏')
  slab(lip-.12,lip+.23,edge,wall,LEVEL,'楼梯平台',0)
  slab(19,31,11.85,17.54,1.75,'餐台')
  slab(.4,2.28,1,16.7,LEVEL+1.5,'餐台',LEVEL)
  for(const t of tables)world.solid(dRect(t.u,t.d,t.w,t.l),t.y+(t.booth?1.22:.99),'餐桌',t.y-.02)
}
