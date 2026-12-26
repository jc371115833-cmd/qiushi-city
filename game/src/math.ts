export type Point = [number,number]
export type V2 = {x:number,z:number}
export type V3 = V2 & {y:number}
export const TAU=Math.PI*2, PI=Math.PI, DEG=Math.PI/180
export const min=Math.min,max=Math.max,cos=Math.cos,sin=Math.sin,hypot=Math.hypot,abs=Math.abs
export const clamp=(v:number,lo=0,hi=1)=>min(hi,max(lo,v))
export const lerp=(a:number,b:number,k:number)=>a+(b-a)*k
export const smooth=(v:number)=>{v=clamp(v);return v*v*(3-2*v)}
export const ease=(a:number,b:number,rate:number,dt:number)=>lerp(a,b,1-Math.exp(-rate*dt))
export const wrap=(a:number)=>Math.atan2(sin(a),cos(a))
export const turn=(a:number,b:number,rate:number,dt:number)=>a+wrap(b-a)*(1-Math.exp(-rate*dt))
export const dist=(a:V2,b:V2)=>hypot(b.x-a.x,b.z-a.z)
export const distance=(a:Point,b:Point)=>hypot(b[0]-a[0],b[1]-a[1])
export const xy=(x:number,z:number):V2=>({x,z})
export const vec=([x,z]:Point)=>({x,z})
export const point=(v:V2):Point=>[v.x,v.z]
export const heading=(a:V2,b:V2)=>Math.atan2(b.x-a.x,a.z-b.z)
export const move=(p:V2,yaw:number,forward:number,right=0):V2=>({x:p.x+sin(yaw)*forward+cos(yaw)*right,z:p.z-cos(yaw)*forward+sin(yaw)*right})
export function rng(seed:number){
  let s=seed|0
  return ()=>{s=(s+0x6d2b79f5)|0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
}
export const sample=<T>(r:()=>number,arr:readonly T[]):T=>arr[Math.floor(r()*arr.length)]
export function polygonArea(p:Point[]){
  let a=0
  for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[j][1]*p[i][0]
  return a/2
}
export function inPoly(x:number,z:number,p:Point[]){
  let odd=false
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[j], [c,d]=p[i]
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)odd=!odd
  }
  return odd
}
export const rect=(x:number,z:number,w:number,d:number):Point[]=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]]
export function boxOf(p:Point[]){
  let x1=Infinity,z1=Infinity,x2=-Infinity,z2=-Infinity
  for(const [x,z] of p){ x1=min(x1,x);x2=max(x2,x);z1=min(z1,z);z2=max(z2,z) }
  return {x1,z1,x2,z2,x:(x1+x2)/2,z:(z1+z2)/2,w:x2-x1,d:z2-z1}
}
export function nearestAlong(x:number,z:number,a:Point,b:Point){
  const dx=b[0]-a[0],dz=b[1]-a[1]
  return clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))
}
export function segmentDistance(x:number,z:number,a:Point,b:Point){
  const t=nearestAlong(x,z,a,b)
  return hypot(x-lerp(a[0],b[0],t),z-lerp(a[1],b[1],t))
}
export function eachEdge(p:Point[],callback:(a:Point,b:Point,i:number)=>void,closed=false){
  for(let i=1;i<p.length;i++)callback(p[i-1],p[i],i-1)
  if(closed&&p.length>1)callback(p[p.length-1],p[0],p.length-1)
}
export function line(a:Point,b:Point,t:number):Point{return [lerp(a[0],b[0],t),lerp(a[1],b[1],t)]}
export function chain(p:Point[],step:number,offset=0){
  const list:{x:number,z:number,angle:number}[]=[]
  let k=offset
  eachEdge(p,(a,b)=>{
    const d=distance(a,b),angle=Math.atan2(b[0]-a[0],a[1]-b[1])
    if(d<.001)return
    while(k<=d){list.push({...vec(line(a,b,k/d)),angle});k+=step}
    k-=d
  })
  return list
}
export class Grid<T>{
  private cells=new Map<number,T[]>()
  private none:T[]=[]
  constructor(private size=20){}
  put(x1:number,z1:number,x2:number,z2:number,item:T){
    for(let x=Math.floor(x1/this.size);x<=Math.floor(x2/this.size);x++){
      for(let z=Math.floor(z1/this.size);z<=Math.floor(z2/this.size);z++){
        const k=x*65536+z, list=this.cells.get(k)
        if(list)list.push(item)
        else this.cells.set(k,[item])
      }
    }
  }
  at(x:number,z:number){return this.cells.get(Math.floor(x/this.size)*65536+Math.floor(z/this.size))||this.none}
}
export const fmtTime=(t:number,detail=false)=>{
  const v=Math.max(0,detail?Math.floor(t):Math.ceil(t))
  return `${Math.floor(v/60)}:${('0'+v%60).slice(-2)}${detail?'.'+Math.floor(max(t,0)*10)%10:''}`
}
export const fmtDist=(d:number)=> d>999?(d/1000).toFixed(1)+' km':Math.ceil(d)+' m'
