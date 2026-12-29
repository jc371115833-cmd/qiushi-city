export type Position={x:number,z:number}
export type Pair=[number,number]
export const clamp=(v:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v))
export const lerp=(a:number,b:number,k:number)=>a+(b-a)*k
export const xy=(x:number,z:number):Position=>({x,z})
export const dist=(a:Position,b:Position)=>Math.hypot(b.x-a.x,b.z-a.z)
export const heading=(a:Position,b:Position)=>Math.atan2(b.x-a.x,a.z-b.z)
export const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
export function segmentDistance(x:number,z:number,a:Pair,b:Pair){
  const u=b[0]-a[0],v=b[1]-a[1]
  const t=clamp(((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1))
  return Math.hypot(x-lerp(a[0],b[0],t),z-lerp(a[1],b[1],t))
}
