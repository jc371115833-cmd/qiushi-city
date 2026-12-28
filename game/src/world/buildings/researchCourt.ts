import {shopFrame} from '../shopFrame'
import {heading,clamp,type Point} from '../../math'
import {padY} from '../grades'
import type {Campus} from '../campus'

// Original way vertex numbers, walking clockwise along each receiving wall.
// Door fractions are estimates. Keep them shared with buildingEntry().
const labWalls:Record<number,[number,number]>={30411679:[4,.5],30411678:[8,.35],
  30411681:[4,.5],30411680:[5,.804],288874060:[1,.73]}
type Portico={
  id:number,floors:number,h:number,width:number,projection:number,soffit:number,slab:number,
  mouth:number,depth:number,tread:number,top:number,steps:number,span:number,path:number,
  arrival:number,shift:number,name:string,zone:string
}
function portico(plan:Portico){
  const {id,depth,top,steps,shift,arrival,name,zone}=plan
  const [edge,ratio]=labWalls[id],f=shopFrame(id,edge+1,edge)
  const m=f.w*ratio,datum=padY(...f.pt(m,0)),foot=padY(...f.pt(m,depth))+.035
  const rise=(datum+top-foot)/steps
  const view=f.spot(m+shift,arrival),door=f.spot(m,id===288874060?1.03:.69)
  return {...plan,f,edge,ratio,m,datum,rise,door,visit:{...view,name,zone,yaw:heading(view,door)}}
}
export const ninth=portico({
  id:30411679,floors:6,h:23.01,width:10.84,projection:3.48,soffit:3.78,slab:.597,
  mouth:8.736,depth:4.6,tread:.391,top:.603,steps:4,span:4.346,path:15,
  arrival:22.8,shift:-4.69,name:'第九教学楼',zone:'教九 · 曹光彪楼东侧'
})
export const tenth=portico({
  id:30411678,floors:6,h:22.92,width:13.19,projection:5.929,soffit:3.87,slab:.617,
  mouth:10.574,depth:6.293,tread:.397,top:.531,steps:6,span:5.264,path:14.48,
  arrival:23.16,shift:5.99,name:'第十教学楼',zone:'教十 · 求是碑环岛'
})
export const eighteenth=portico({
  id:30411681,floors:3,h:12.84,width:12.274,projection:2.967,soffit:3.567,slab:1.01,
  mouth:10.463,depth:4.529,tread:.411,top:.738,steps:4,span:5.345,path:13.29,
  arrival:15.583,shift:-.801,name:'第十八教学楼',zone:'教十八 · 智泉路'
})
const pad=eighteenth.f.spot(eighteenth.m-4.286,8.618)
export const dronePad={...pad,y:padY(pad.x,pad.z)+.105}
export const control=portico({
  id:30411680,floors:4,h:16.393,width:7.675,projection:3.347,soffit:3.43,slab:.614,
  mouth:6.329,depth:3.936,tread:.35,top:.526,steps:4,span:3.14,path:16.139,
  arrival:19.703,shift:-4.462,name:'工控所楼',zone:'工控老楼 · 智泉路'
})
export const engineering=portico({
  id:288874060,floors:5,h:19.697,width:8.552,projection:2.8,soffit:3.414,slab:.257,
  mouth:7.173,depth:3.814,tread:.381,top:.517,steps:4,span:0,path:5.732,
  arrival:17.565,shift:4.776,name:'工程控制中心楼',zone:'工控新楼 · 邵逸夫科学馆旁'
})
export type Lab=typeof ninth
export const labs=[ninth,tenth,eighteenth,control,engineering]
export const labHeights:Record<number,number>=Object.fromEntries(labs.map(b=>[b.id,b.h]))
export const labApproaches:Record<number,[number,number]>=Object.fromEntries(labs.map(b=>
  [b.id,[b.f.p.length-2-b.edge,b.ratio]]))
export const labPaving:Point[][]=labs.map(({m,width,path,f})=>f.box(m-width*.5-1.33,m+width*.5+1.33,-.117,path))
export const bushes=Array.from({length:6},(_,j)=>({
  u:eighteenth.m+(j<3?-1:1)*(8.83+j%3*3.378),d:2.675+j%3*.161
}))
export const cornerLamp=eighteenth.f.spot(36.378,4.723)
export const cornerMaples=[[39.83,-.256,1.132],[41.75,-4.472,.851],[44.311,-8.931,1.218]]
  .map(([u,d,scale])=>({...eighteenth.f.spot(u,d),u,d,scale}))
export const labRoofs:[Lab,number,number,number,number,number][]=[
  [ninth,0,14.617,4.115,4.87,2.932],[ninth,4,8.368,4.145,5.267,3.374],
  [tenth,5,24.494,16.424,4.239,1.824],[tenth,8,tenth.m,5.711,4.82,1.01],
  [engineering,1,engineering.m,6.605,5.191,2.716]
]
export const parkingRows=[
  {b:ninth,start:2.23,n:4,d:5.573},{b:ninth,start:32.881,n:3,d:5.638},
  {b:tenth,start:2.13,n:3,d:5.884},{b:tenth,start:29.516,n:7,d:6.342},
  {b:control,start:3.371,n:3,d:6.102}
]
const stall=3.036
export const labBays=parkingRows.flatMap(({b,start,n,d},j)=>Array.from({length:n},(_,i)=>{
  const u=start+stall*(i+.5)
  return {b,u,d,j,i,stall,pt:b.f.spot(u,d)}
}))
for(const {b,start,n,d} of parkingRows)labPaving.push(b.f.box(start-.589,start+stall*n+.584,1.157,d+6.133))
labPaving.push(eighteenth.f.box(3.371,33.517,3.791,9.64))
labPaving.push(tenth.f.box(37.888,48.913,12.419,20.362),tenth.f.box(29.116,37.91,14.72,18.893))
// Keep a gap for a manoeuvre at the end of each row.
export const labCars=labBays.filter(({i,j})=>[[0,2],[0,1],[0,2],[0,2,3,5],[0,1]][j].includes(i))
  .map(({b,pt,u,j,i},t)=>({...pt,kind:'coupe' as const,
    yaw:heading(pt,b.f.spot(u,0))+(i%3===0?Math.PI:0)+.039*Math.sin(j+i),
    paint:['#d9d8d0','#283440','#792c29','#495563','#bcc2c8','#e5e1d8','#24413d','#283646','#b9b7aa','#e6e5dc','#3a4656','#e7dfcb'][t]}))
export const labBikes=[[10.218,6.431,-.331],[11.163,6.516,-.389],[26.535,6.683,2.59]]
  .map(([u,d,yaw],i)=>({...eighteenth.f.spot(u,d),kind:i===1?'bike' as const:'scooter' as const,yaw,
    paint:['#933c3a','#956a37','#537e8f'][i]}))
export function labAccess(x:number,z:number){
  if(x< -345||x> -181||z> -203||z< -482)return false
  return labs.some(({m,width,f,path,visit})=>{
    const q=f.toLocal(x,z),v=f.toLocal(visit.x,visit.z)
    if(q.d<0||q.d>v.d+4.1)return false
    return Math.abs(q.u-m-(v.u-m)*q.d/v.d)<(q.d<path?width*.46:3.783)
  })
}
// Only the paving follows the hillside. All risers and the soffit use the
// same level datum, including above the steep camber on 10's forecourt.
export function labSteps(x:number,z:number){
  if(x< -331||x> -193||z> -207.4||z< -460)return 0
  for(const {f,m,mouth,depth,tread,steps,rise,top,datum} of labs){
    const {u,d}=f.toLocal(x,z)
    if(d<-.03||d>depth||Math.abs(u-m)>mouth*.5)continue
    const i=clamp(Math.floor((depth-d)/tread),0,steps-1)
    return Math.max(0,datum+top-(steps-1-i)*rise-padY(x,z))
  }
  return 0
}
export function labSolids(w:Campus){
  for(const b of labs){
    const {m,f,width,projection,soffit,slab,mouth,depth,span,datum}=b
    const name=b.visit.name
    w.solid(f.box(m-width/2,m+width/2,-.1,projection),soffit+slab,name+'雨棚',soffit,0,datum)
    if(span)for(const side of [-1,1]){
      const u=m+side*span,d=projection-.678
      w.solid(f.box(u-.217,u+.217,d-.217,d+.217),soffit,name+'廊柱',-1,0,datum)
    }
    w.solid(f.box(m-mouth/2,m+mouth/2,-.03,depth),b.top,name+'台阶',-1,.366,datum)
  }
  for(const {u,d} of bushes)w.solid(eighteenth.f.box(u-1.593,u+1.593,d-1.191,d+1.191),1.416,'教十八花坛')
  for(const [b,edge,u,width,depth,rise] of labRoofs){
    const f=shopFrame(b.id,edge+1,edge)
    w.solid(f.box(u-width/2,u+width/2,-depth-1.114,-1.114),b.h+rise+.117,'楼顶机房',b.h-.092)
  }
  const f=eighteenth.f
  w.post(dronePad.x,dronePad.z,.596,.425,'航拍起降垫')
  w.solid(f.box(f.w-.06,f.w+.921,-2.595,-.327),1.959,'教十八机座')
  for(const {x,z,scale} of cornerMaples)w.post(x,z,.129*scale,2.879*scale,'教十八红枫')
  const front=shopFrame(ninth.id,1,0),end=shopFrame(tenth.id,6,5)
  w.solid(front.box(0,front.w,-.021,.528),ninth.h,'教九端墙')
  w.solid(end.box(end.w-9.338,end.w-5.581,-.018,.732),22.189,'教十楼梯间')
  w.solid(control.f.box(9.161,13.672,-.016,1.197),20.394,'控制系楼梯间')
  w.solid(engineering.f.box(engineering.m-5.169,engineering.m+5.169,-.016,.451),20.18,'工程控制中心门厅')
}
