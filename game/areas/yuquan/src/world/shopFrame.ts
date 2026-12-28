import features from '../data/yuquan.json'
import {type Point,vec,distance} from '../math'

// Distances along the shopfront run from the customer's left to right.
// The measured frontage is the origin, positive depth goes out to the street.
export function coordinateFrame(p:Point[],i=0,j=1,id=-1){
  const [x,z]=p[i],w=distance(p[i],p[j]),tx=(p[j][0]-x)/w,tz=(p[j][1]-z)/w
  const pt=(u:number,d:number):Point=>[x+tx*u-tz*d,z+tz*u+tx*d]
  const toLocal=(a:number,b:number)=>({u:(a-x)*tx+(b-z)*tz,d:(b-z)*tx-(a-x)*tz})
  const box=(left:number,right:number,back:number,front:number)=>[
    pt(left,back),pt(right,back),pt(right,front),pt(left,front)
  ]
  const spot=(u:number,d:number)=>vec(pt(u,d))
  return {pt,box,toLocal,spot,p,w,id,a:p[i],b:p[j]}
}
export const shopFrame=(id:number,i:number,j:number)=>{
  const p=features.buildings.find(b=>b.id===id)!.p as Point[]
  return coordinateFrame(p,i,j,id)
}
