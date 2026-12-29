import {riverBank} from './campus'

// A compressed model beyond the walking boundary. The upper road and lower single
// track share the same span. Distances are game units, not survey values.
export const crossing={
  north:{x:440,z:riverBank},south:{x:192,z:471},spans:16,
  rail:7.2,deck:12.1,pierWidth:2.3,pierDepth:6.4,
  capWidth:3.06,capDepth:6.92,column:2.36,columnWidth:.89
}
// A short scenic representation of the cherry-lined riverside track.
// Root positions and the painted lanes use one cross-section.
export const promenade={start:208,end:640,z:crossing.south.z+2.6,y:2.31,offset:.61}
export function bankRunner(i:number,t:number){
  const {start,end,z,y,offset:r}=promenade
  const length=end-start,half=length+Math.PI*r,distance=t*(3.15+.13*i)
  const p=(distance+i*half/4+71)%(2*half)
  const v=p%half,sign=p<half?1:-1,theta=Math.max(0,(v-length)/r)
  const x=(sign>0?start:end)+sign*(Math.min(v,length)+Math.sin(theta)*r)
  return {x,y,z:z-sign*Math.cos(theta)*r,distance,yaw:sign*Math.PI/2-theta}
}
const {north,south,spans}=crossing
const dx=south.x-north.x,dz=south.z-north.z
export const heading=Math.atan2(-dz,dx)
export const bridgeLength=Math.hypot(dx,dz)
export const spanLength=bridgeLength/spans
export function along(metres:number,side=0){
  return {x:north.x+(metres*dx-side*dz)/bridgeLength,z:north.z+(metres*dz+side*dx)/bridgeLength}
}
export const piers=Array.from({length:spans-1},(_,i)=>along(spanLength*(i+1)))
// Both ferries pass through the centre of a clear opening in either direction.
export const shipping=[5.5,9.5].map(index=>along(spanLength*index).z)
export function ferryAt(t:number,i:number){
  return {x:(i?1:-1)*((t*4.3+327+i*260)%970-485),z:shipping[i]}
}
export function bridgeCoordinates(x:number,z:number){
  x-=north.x;z-=north.z
  return {u:(dx*x+dz*z)/bridgeLength,v:(dx*z-dz*x)/bridgeLength}
}

// Carriages disappear separately inside the wooded approaches. The gap
// between trains leaves enough space for the tail to leave the last span.
export const coaches=5
export const coachSpacing=9.7
export const coachRoof={width:2.91,length:9.52,y:2.24,height:.302}
export const railCycle=bridgeLength+50+coachSpacing*(coaches-1)
export function trainAt(t:number,car:number){
  const centre=((t*12+railCycle*.52)%railCycle)-(railCycle-bridgeLength)/2
  const u=centre+(car-(coaches-1)/2)*coachSpacing
  return {...along(u),u,visible:u>-24&&u<bridgeLength+24}
}
