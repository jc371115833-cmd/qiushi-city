import {track} from './campus'

// Texture space of the oval in landscape.ts. Use the same radii to move a
// runner, draw all six stripes and test the swept arc. The anisotropic
// scale of the texture is small but visible at the straight/curve joint.
export const oval={width:1024,height:576,radius:222,half:228,lane:14}
const sx=track.w/oval.width,sz=track.d/oval.height
const {radius,half,lane}=oval
export const runners=[
  {lane:5,speed:3.57,phase:.084},{lane:3,speed:4.18,phase:.118},
  {lane:1,speed:4.86,phase:.519}
]
export const laneRadius=(n:number)=>radius+lane*(n-3.5)
export const circuit=(n:number)=>half*4+Math.PI*2*laneRadius(n)
export function ovalPoint(n:number,fraction:number){
  const radius=laneRadius(n)
  const u=((fraction%1+1)%1)*circuit(n)
  const turn=u>=half*2+Math.PI*radius
  const v=turn?u-half*2-Math.PI*radius:u
  const angle=Math.max(0,(v-half*2)/radius),sign=turn?-1:1
  const x=(Math.min(v,half*2)-half+radius*Math.sin(angle))*sign
  const z=radius*Math.cos(angle)*sign
  return {x:track.x+x*sx,z:track.z+z*sz,yaw:Math.atan2(sx*Math.cos(angle)*sign,-sz*Math.sin(angle)*sign)}
}
export function runnerAt(r:typeof runners[number],time:number){
  const distance=time*r.speed,lap=circuit(r.lane)*(sx+sz)/2
  return {...ovalPoint(r.lane,r.phase+distance/lap),distance}
}
