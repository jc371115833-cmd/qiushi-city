import {riverBank} from './campus'

// A compressed diorama beyond the boundary. The upper road and lower single
// track share the same span. Distances are game units, not survey values.
export const crossing={
  north:{x:440,z:riverBank},south:{x:192,z:471},spans:16,
  rail:7.2,deck:12.1,pierWidth:2.3,pierDepth:6.4,
  capWidth:3.06,capDepth:6.92,column:2.36,columnWidth:.89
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
