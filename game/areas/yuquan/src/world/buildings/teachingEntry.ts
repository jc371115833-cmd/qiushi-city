import {padY} from '../grades'
import {shopFrame} from '../shopFrame'

// On both sides of the entrance avenue and in the adjacent office court,
// stairs, walls and glazing are measured along the same outward-facing edge.
type EntryPlan={
  id:number,edge:number,from?:number,u?:number,side:boolean,width:number,projection:number,
  depth:number,steps:number,top:number,soffit:number,slab:number,approach:number
}
export function entry(plan:EntryPlan){
  const {id,edge,depth,steps,approach,top}=plan
  const f=shopFrame(id,plan.from??edge+1,edge),m=plan.u??f.w/2
  const datum=padY(...f.pt(m,0)),foot=padY(...f.pt(m,depth))+.027
  const rise=(datum+top-foot)/steps,tread=.381
  const door=f.spot(m,.74),start=f.spot(m,approach)
  const half=plan.width/2
  const posts=[m-half+.423,m+half-.423]
  return {...plan,f,m,datum,door,start,half,posts,rise,tread}
}
export type GateEntry=ReturnType<typeof entry>
