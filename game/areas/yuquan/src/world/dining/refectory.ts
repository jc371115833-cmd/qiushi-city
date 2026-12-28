import {type Point,type V2,clamp,line,vec} from '../../math'
import type {Campus} from '../campus'
import campus from '../../data/yuquan.json'

export const FIRST=253573020,WIDTH=40.32,SPAN=24.31
const p=campus.buildings.find(b=>b.id===FIRST)!.p as Point[]
// u runs along the glazed eastern side, d towards the back of the refectory.
// Both end walls of the measured footprint deviate a little from a rectangle.
export function hallPoint(u:number,d:number):Point{
  return line(line(p[2],p[1],u/WIDTH),line(p[3],p[0],u/WIDTH),d/SPAN)
}
export function hallRect(u:number,d:number,w:number,depth:number):Point[]{
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>hallPoint(u+w*a*.5,d+depth*b*.5))
}
export function inFirst(x:number,z:number,margin=0){
  if(x<332-margin||x>374+margin||z< -476-margin||z> -449+margin)return false
  const u=clamp((x-332.3)/40.2)
  return x>=332.46-margin&&x<=372.7+margin&&z<=-449.3-2.1*u+margin&&z>=-474.1-1.1*u-margin
}
export const vault=(d:number)=>8.45-4.16*(1-2*d/SPAN)**2
export const doors=[4.88,WIDTH-4.88]
export const menuPoints:V2[]=[8.19,16.02,24.3,32.13].map(u=>vec(hallPoint(u,13.75)))
export const seating:{u:number,d:number}[]=[]
for(const u of [1.49,9.03,12.39,15.75,24.57,27.93,31.29,38.83]){
  for(const d of [2.72,6.56,10.4])seating.push({u,d})
}
export const firstPlaza=hallRect(WIDTH/2,-1.39,WIDTH+2.4,3.53)
export function firstWalls(world:Campus){
  const slab=(u:number,d:number,w:number,l:number,h:number,tag:string,bottom=-1)=>
    world.solid(hallRect(u,d,w,l),h,tag,bottom)
  const mid=WIDTH/2
  for(let i=0;i<24;i++){
    const d=SPAN*(i+.5)/24
    slab(mid,d,WIDTH+.19,SPAN/24+.04,vault(d)+.17,'弧形屋顶',vault(d)-.48)
  }
  for(const u of [.19,WIDTH-.19])slab(u,SPAN/2,.38,SPAN,4.44,'山墙')
  for(const u of [1.225,WIDTH-1.225])slab(u,.13,2.45,.25,4.22,'玻璃窗')
  slab(mid,.13,WIDTH-14.62,.25,4.22,'玻璃窗')
  slab(mid,-.87,WIDTH+1.2,2.48,4.39,'雨棚',3.61)
  for(const u of doors)slab(u,.13,4.86,.28,4.31,'门楣',3.08)
  slab(mid,SPAN-2.52,WIDTH,5.04,4.33,'后厨')
  slab(mid,17.71,30.95,4.92,1.31,'餐线')
  slab(mid,17.43,32.04,6.44,4.19,'吊楣',2.75)
  for(const u of [4.89,12.53,20.16,27.79,35.43])slab(u,15.49,.44,.59,4.15,'餐厅立柱')
  for(const {u,d} of seating)slab(u,d,2.16,2.13,.86,'餐桌')
}
