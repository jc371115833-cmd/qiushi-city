import type {Campus} from '../campus'
import {heading,rect,type Point} from '../../math'
import {sites} from '../survey'
import {eleven,twelve} from '../buildings/gateHalls'

// The 1982 class gift stands on the eastern edge of the long lawn between
// teaching buildings 1 and 2. Its exact set-back is estimated from photos.
const l=sites.eastLawn.p
export const flagPost={x:(l[2][0]+l[3][0])*.5+.302,z:(l[2][1]+l[3][1])*.5-3.878,h:16.687}
export const flagStop=(()=>{
  const p={x:flagPost.x+.436,z:flagPost.z+14.383}
  return {...p,name:'祖国万岁 · 国旗台',zone:'大草坪东端 · 1982 届毕业礼物',plot:flagPost,yaw:heading(p,flagPost)}
})()
export const flagPaving=rect(flagPost.x,flagPost.z+.289,12.293,7.811)
export const lawnSidewalks:Point[][]=[]
export const lawnHedges:[number,number,number,number,number][]=[]
for(const s of [-1,1]){
  lawnSidewalks.push(rect(19.541*s,-181.72,3.811,118.156))
  lawnSidewalks.push(rect(32.39*s,-181.498,3.991,118.511))
  // Line the opening in the hedge up with the actual (non-mirrored) doorway.
  const {f,m}=(s>0?eleven:twelve).main
  const z=f.spot(m,8.9).z
  const start=z+2.37,end=z-2.37
  lawnHedges.push([s*11.275,-123.804,10.215,2.064,.653],[s*10.933,-128.589,9.11,.888,.537],
    [s*9.581,-108.274,2.572,6.371,.671],[s*9.637,(start-81.924)/2,2.372,-81.924-start,.637],
    [s*9.581,(end-105.09)/2,2.572,end+105.09,.592])
}
// Parallel spaces leave the transverse path between the doors of halls 1
// and 2 clear. Model the mix of vehicles, not any actual registration numbers.
export const lawnBays=[-134.8,-140.93,-147.06,-153.19,-159.32,-165.45,-192.35,-198.48,-204.61,-210.74,-216.87,-223,-229.13]
export function lawnWalls(w:Campus){
  w.solid(rect(flagPost.x,flagPost.z,1.493,1.26),.387,'旗台')
  w.solid(rect(flagPost.x,flagPost.z,.747,.726),1.431,'旗座')
  w.post(flagPost.x,flagPost.z,.119,flagPost.h,'国旗杆')
  for(const [x,z,u,d,h] of lawnHedges)w.solid(rect(x,z,u,d),h,'花篱')
}
