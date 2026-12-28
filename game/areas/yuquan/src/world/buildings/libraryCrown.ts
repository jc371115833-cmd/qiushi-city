import {rect,type Point} from '../../math'
import type {Campus} from '../campus'

// Heights above the same terrace as the portico. The front is +Z.
// The roof peak lies close to the front eave, not at the footprint centre.
export const crown={
  x:2,left:-9.73,right:13.73,front:-514.32,rear:-537.26,peakZ:-518.43,
  peak:34.81,eave:32.73
}
export const roofTiers=[
  {w:74.96,front:-515.015,rear:-536.625,top:28.114,base:23.134},
  {w:28.54,front:-514.896,rear:-536.816,top:31.202,base:26.48},
  {w:22.16,front:-515.18,rear:-537.04,top:32.445,base:29.258}
]
export const endWalls=[-1,1].map(side=>({
  x:crown.x+side*39.732,w:6.084,z:-521.784,d:13.826,h:28.837
}))

export const copperEdge:Point[]=[
  [crown.left,crown.front],[crown.right,crown.front],
  [crown.right,crown.rear],[crown.left,crown.rear]
]

export function copperRoof(x:number,z:number){
  const c=crown
  if(x<c.left||x>c.right||z<c.rear||z>c.front)return -Infinity
  return c.peak-(c.peak-c.eave)*Math.max(
    Math.abs(x-c.x)/(c.right-c.x),(z-c.peakZ)/(c.front-c.peakZ),(c.peakZ-z)/(c.peakZ-c.rear))
}

export function crownShell(w:Pick<Campus,'solid'>){
  for(const {x,z,w:span,d,h} of endWalls)w.solid(rect(x,z,span,d),h,'图书馆端墙')
  for(let i=0;i<2;i++){
    const {w:span,front,rear,top}=roofTiers[i]
    w.solid(rect(crown.x,(front+rear)/2,span,front-rear),top,'图书馆阅览层',i?roofTiers[0].top-.004:16.61)
  }
  w.solid(copperEdge,crown.eave-.02,'图书馆顶层',30.94)
}
