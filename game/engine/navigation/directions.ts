import {type Position as V2,type Pair,clamp,dist,heading,lerp,segmentDistance,wrap} from './geometry'
const {PI,abs,cos,max,min}=Math

export interface RoadSegment{road:{name?:string,w:number},a:Pair,b:Pair}
export interface RoadLookup{strips:{at(x:number,z:number):Iterable<RoadSegment>}}
export type Turn='left'|'right'|'uturn'|'straight'|'arrive'|'walk'
export type Direction={kind:Turn,gap:number,total:number,here:string,onto:string,at:V2}
const CUTOFF=41*PI/180

/** Retain the actual endpoint. The first vertex of a live route is
 * the last starting point and can now be several metres behind the rider. */
export function remaining(p:V2,route:V2[]){
  let d=0
  for(let i=1;i<route.length;i++)d+=dist(i===1?p:route[i-1],route[i])
  return d
}

export function streetAt(world:RoadLookup,p:V2,yaw?:number){
  let score=8,name=''
  for(const {road,a,b} of world.strips.at(p.x,p.z)){
    if(!road.name)continue
    const offset=segmentDistance(p.x,p.z,a,b)
    if(offset>road.w*.5+3.9)continue
    const angle=Math.atan2(b[0]-a[0],a[1]-b[1])
    const alignment=yaw===undefined?1:abs(cos(yaw-angle))
    if(alignment<.6)continue
    const value=offset*.66+5*(1-alignment)
    if(value<score){name=road.name;score=value}
  }
  return name
}

// A right turn can cut across both lanes. Count down to the road
// intersection, not to a raster vertex already in the outgoing lane.
function atJunction(world:RoadLookup,p:V2,dir:number,road:string,near:V2){
  let best=21,distance=-1
  for(const {a,b,road:r} of world.strips.at(near.x,near.z)){
    if(r.name!==road)continue
    const dx=b[0]-a[0],dz=b[1]-a[1],fx=Math.sin(dir),fz=-cos(dir),cross=fx*dz-fz*dx
    if(abs(cross)<Math.hypot(dx,dz)*.6)continue
    const t=((a[0]-p.x)*dz-(a[1]-p.z)*dx)/cross
    const x=p.x+fx*t,z=p.z+fz*t
    const error=Math.hypot(x-near.x,z-near.z)+segmentDistance(x,z,a,b)
    if(error<best&&t>=-4){distance=max(0,t);best=error}
  }
  return distance
}

/** Find one manoeuvre at a time. Sample a few metres on either side
 * of the corner, so small lane shifts and a grid join at the destination
 * aren't announced as successive left/right turns. */
export function directions(world:RoadLookup,p:V2,yaw:number,path:V2[],transfer=false,lead?:V2):Direction|null{
  if(path.length<2)return null
  const stations=[0],start=p,goal=path[path.length-1]
  const get=(i:number)=>i===0?start:path[i]
  for(let i=1;i<path.length;i++)stations.push(stations[i-1]+dist(get(i-1),path[i]))
  const total=stations[stations.length-1]
  function along(d:number,index=1){
    let i=max(1,index)
    while(i>1&&d<stations[i-1])i--
    while(i<path.length-1&&d>stations[i])i++
    const a=get(i-1),b=path[i],k=clamp((d-stations[i-1])/(stations[i]-stations[i-1]||1))
    return {x:lerp(a.x,b.x,k),z:lerp(a.z,b.z,k)}
  }
  // A short dogleg can put the destination directly behind a wall. Prefer
  // the first usable leg over a sightline to the far side of the obstacle.
  const close=total<16
  const next=lead??(close?path.find((_,i)=>stations[i]>.35):undefined)
  const aim=next??along(min(11,total))
  const bearing=heading(start,aim)
  const here=streetAt(world,p,bearing)
  const advice=(kind:Turn,gap:number,at:V2,onto=''):Direction=>({kind,gap,at,total,here,onto})
  if(total<1)return advice(transfer?'walk':'arrive',total,goal)
  const begin=wrap(bearing-yaw)
  if(abs(begin)>2.4)return advice('uturn',0,next??along(4),here)
  const approach=streetAt(world,p,yaw)
  const first=abs(begin)>.885
  // At an oblique junction the first 11 m already point across the
  // centre line. Keep the street we are entering in view for the countdown.
  if(first&&(close||!approach||abs(begin)>1.87))return advice(begin>0?'right':'left',0,next??along(6),here)
  for(let i=1;i<path.length-1;i++){
    const d=stations[i]
    if(d>222||total-d<(close?.6:9))break
    if(d<.38||stations[i+1]-d<.25)continue
    const at=path[i]
    // A grid sample a metre ahead in the adjacent lane can appear to be
    // perpendicular to travel. Use the current heading for that short
    // approach, blending the route back in over the next few metres.
    const incoming=heading(along(d-14,i),at)
    const blend=approach?clamp((d-13)/8):clamp((d-4)/8)
    const before=close?heading(get(i-1),at):yaw+wrap(incoming-yaw)*blend
    const after=heading(at,close?get(i+1):along(d+18,i))
    const delta=wrap(after-before)
    if(abs(delta)<CUTOFF)continue
    // Ignore a pronounced sideways kink when a lane or a short bollard
    // chicane returns to the same direction a few metres farther on.
    const exit=along(d+27,i),outgoing=heading(at,exit)
    if(!close&&abs(wrap(outgoing-before))<.455)continue
    const next=streetAt(world,along(d+14,i),outgoing)||streetAt(world,along(d+7,i),after)
    const kind=abs(delta)>2.55?'uturn':delta>0?'right':'left'
    if(first&&d>21)break
    const cross=next&&next!==approach&&d<58&&abs(wrap(outgoing-yaw))>.78?
      atJunction(world,p,yaw,next,at):-1
    return advice(kind,cross<0?d:cross,at,next)
  }
  if(first)return advice(begin>0?'right':'left',0,along(6),here)
  if(total<=47)return advice(transfer?'walk':'arrive',total,goal)
  return advice('straight',min(total,200),along(23),here)
}
const words:Record<Turn,string>={left:'左转',right:'右转',uturn:'掉头',straight:'直行',walk:'下车步行',arrive:'即将到达'}
export const glyphs:Record<Turn,string>={
  right:'M7 27V15Q7 10 12 10H27M20 3L27 10 20 17',
  left:'M25 27V15Q25 10 20 10H5M12 3L5 10 12 17',
  straight:'M16 28V4M7 13L16 4 25 13',
  uturn:'M25 28V13A9 9 0 0 0 7 13V21M2 16L7 22 13 16',
  walk:'M20 5A1 1 0 1 1 18 5A1 1 0 1 1 20 5M6 16L9 12 16 10 21 15 26 15M16 11L13 19 20 22 21 29M13 19L10 25 5 28',
  arrive:'M7 28V5Q12 2 17 5T27 5V18Q22 21 17 18T7 18'
}
export function manoeuvreText(a:Direction){
  const word=words[a.kind]
  if(a.kind==='arrive')return word
  if(a.kind==='straight')return a.here?'沿'+a.here+'直行':'沿路线直行'
  const distance=a.gap<5?'':Math.round(a.gap)+' m 后'
  return distance+word
}
export function manoeuvreIcon(kind:Turn){
  return `<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.4" aria-hidden="true"><path d="${glyphs[kind]}"/></svg>`
}
