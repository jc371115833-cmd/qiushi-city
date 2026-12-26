import {sites,gates} from './survey'
import {type Point,PI,cos,sin,dist} from './math'
const specs={
  north:[PI/2-.119,10.58,-1],south:[-PI/2+.017,2.37,1],
  west:[PI,3.32,-1],xiaoqiao:[-.05578,2.87,-1],xinqiao:[0,5.1,-1]
}
// yaw points out of the campus. The scanner aisle and road stay open.
export const gatesAt=gates.map(key=>{
  const anchor=sites[key],[yaw,edge,side]=specs[key]
  const pos=(u:number,d:number):Point=>[anchor.x+cos(yaw)*u+sin(yaw)*d,anchor.z-sin(yaw)*u+cos(yaw)*d]
  const patch=(u:number,d:number,w:number,l:number)=>[
    pos(u-w*.5,d-l*.5),pos(u+w*.5,d-l*.5),pos(u+w*.5,d+l*.5),pos(u-w*.5,d+l*.5)
  ]
  const booth=key==='north'||key==='xinqiao'
  const posts=key==='north'?[pos(-edge,11.67),pos(edge,13.23)]:[pos(-edge,0),pos(edge,0)]
  return {key,name:anchor.name,anchor,yaw,edge,side,booth,pos,patch,posts}
})
export const liftGates=[
  {at:sites.gateIn,yaw:0,dir:1,gap:2.22},{at:sites.gateOut,yaw:0,dir:-1,gap:2.26},
  {at:sites.gateSide,yaw:PI/2,dir:-1,gap:2.12},
  {at:sites.bridgeIn,yaw:-.016,dir:1,gap:1.8},{at:sites.bridgeOut,yaw:-.016,dir:-1,gap:1.8},
  ...gatesAt.filter(v=>v.key==='xinqiao').map(v=>({at:v.anchor,yaw:v.yaw,dir:-v.side,gap:v.edge-.48}))
].map(({at,yaw,dir,gap})=>({x:at.x+gap*dir*cos(yaw),z:at.z-gap*dir*sin(yaw),yaw,dir}))
