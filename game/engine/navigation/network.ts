import {type Position,type Pair,dist,lerp} from './geometry'
import {StreetGrid,type Location,type Wall,type Terrain,type Permit} from './terrain'

type Ramp={
  underground:Terrain
  lower:Position
  upper:Position
  below:(x:number,z:number,y?:number)=>boolean
  contains:Permit
  height:(x:number,z:number)=>number
}
type Options={ground:Terrain,ramp?:Ramp,footway?:Pair[]}
export interface Itinerary{
  // As in the campus atlas, the first leg may also be a walking route.
  // A separate walk leg denotes a dismount instruction.
  ride:Location[]
  walk:Location[]
  path:Location[]
  complete:boolean
  reason:string
}
export function unavailable(reason='无安全路线 · 仅显示方位'):Itinerary{
  return {ride:[],walk:[],path:[],complete:false,reason}
}
function join(...parts:Location[][]){
  const path:Location[]=[]
  for(const part of parts){
    if(!part.length)return []
    const start=path.length&&dist(path[path.length-1],part[0])<.04?1:0
    for(let i=start;i<part.length;i++)path.push(part[i])
  }
  return path
}
function trip(ride:Location[],walk:Location[]=[]):Itinerary{
  return {ride,walk,path:walk.length?join(ride,walk):ride,complete:true,reason:''}
}

export class RouteNetwork{
  readonly ground:StreetGrid
  readonly underground?:StreetGrid
  private trail:Location[]
  constructor(private options:Options){
    this.ground=new StreetGrid(options.ground)
    if(options.ramp)this.underground=new StreetGrid(options.ramp.underground)
    this.trail=(options.footway??[]).map(([x,z])=>({x,z,y:options.ground.height(x,z)}))
  }
  // Each floor advances independently, including single-floor fleet previews.
  get parkingVersion(){return this.ground.parkingVersion+(this.underground?.parkingVersion??0)}
  changed(){return this.ground.changed()||!!this.underground?.changed()}
  lower(p:Location){return !!this.options.ramp?.below(p.x,p.z,p.y)}
  roadMap(p:Location){return this.lower(p)?this.underground!:this.ground}
  onRamp(p:Position){return !!this.options.ramp?.contains(p.x,p.z)}
  sameFloor(a:Location,b:Location){
    const height=(p:Location)=>p.y??this.roadMap(p).site.height(p.x,p.z)
    return this.lower(a)===this.lower(b)&&Math.abs(height(a)-height(b))<2.8
  }
  private trailIndex(p:Position){
    let nearest=-1,limit=4.6
    for(let i=0;i<this.trail.length;i++){
      const d=dist(this.trail[i],p)
      if(d<limit){nearest=i;limit=d}
    }
    return nearest
  }
  // The surveyed trail is narrower than the raster. Enter it at its real
  // junction and walk its sampled bends in either direction, including when
  // a mission target is a checkpoint halfway up the hill.
  private surface(a:Location,b:Location,walk:boolean):Location[]{
    const net=this.ground
    const i=this.trailIndex(a),j=this.trailIndex(b)
    if(i<6&&j<6)return net.path(a,b,walk)
    if(!walk)return []
    const start=Math.max(0,i),end=Math.max(0,j)
    const top=({x,z}:Position)=>({x,z,y:net.site.height(x,z)})
    const approach=i<0?net.path(a,this.trail[0]):[top(a),this.trail[start]]
    const tail=j<0?net.path(this.trail[0],b):[this.trail[end],top(b)]
    const corridor=this.trail.slice(Math.min(start,end),Math.max(start,end)+1)
    if(start>end)corridor.reverse()
    const path=join(approach,corridor,tail)
    if(path.length&&path.every((p,k)=>!k||net.clear(path[k-1],p)))return path
    return net.path(a,b)
  }
  private rampPath(a:Position,b:Position,walk:boolean){
    const ramp=this.options.ramp!
    const n=Math.max(1,Math.ceil(dist(a,b)/.53))
    const out:Location[]=[]
    for(let i=0;i<=n;i++){
      const x=lerp(a.x,b.x,i/n),z=lerp(a.z,b.z,i/n)
      const y=ramp.height(x,z)
      const surface=this.roadMap({x,z,y})
      const r=walk?.38:surface.driveRadius
      if(!Number.isFinite(y)||!(ramp.contains(x,z)?surface.clearance(x,z,r):surface.open(x,z,r,true,!walk)))return []
      out.push({x,z,y})
    }
    return out
  }
  private route(a:Location,b:Location,walk:boolean):Location[]{
    const ramp=this.options.ramp
    if(!ramp)return this.surface(a,b,walk)
    const lowA=this.lower(a),lowB=this.lower(b)
    const portal=(low:boolean)=>low?ramp.lower:ramp.upper
    const leg=(from:Location,to:Location,low:boolean)=>low
      ?this.underground!.path(from,to,walk):this.surface(from,to,walk)
    if(this.onRamp(a)&&this.onRamp(b))return this.rampPath(a,b,walk)
    if(this.onRamp(a))return join(this.rampPath(a,portal(lowB),walk),leg(portal(lowB),b,lowB))
    if(this.onRamp(b))return join(leg(a,portal(lowA),lowA),this.rampPath(portal(lowA),b,walk))
    if(lowA===lowB)return leg(a,b,lowA)
    const start=portal(lowA),end=portal(lowB)
    return join(leg(a,start,lowA),this.rampPath(start,end,walk),leg(end,b,lowB))
  }
  clear(a:Location,b:Location,r=.38){
    if(this.onRamp(a)||this.onRamp(b)){
      const ramp=this.options.ramp!
      if(![a,b].every(p=>this.onRamp(p)||dist(p,ramp.upper)<3||dist(p,ramp.lower)<3))return false
      return !!this.rampPath(a,b,r<.8).length
    }
    return this.lower(a)===this.lower(b)&&this.roadMap(a).clear(a,b,r)
  }
  itinerary(a:Location,b:Location,vehicle?:Wall):Itinerary{
    if(![a.x,a.z,a.y??0,b.x,b.z,b.y??0].every(Number.isFinite))return unavailable('目标位置不可用')
    this.ground.refreshParking(vehicle)
    this.underground?.refreshParking(vehicle)
    if(vehicle){
      const route=this.route(a,b,false)
      if(route.length>1)return trip(route)
    }
    const walk=this.route(a,b,true)
    if(walk.length<2)return unavailable()
    if(!vehicle)return trip(walk)
    // Try only a handful of legal drop-offs. An unreachable vehicle
    // destination must not send a car across turf, a staircase or water.
    let attempts=0
    for(let i=walk.length-2;i>0;i--){
      const p=walk[i]
      if(this.onRamp(p)||!this.roadMap(p).open(p.x,p.z,1.38))continue
      if(this.trailIndex(p)>=6)continue
      const route=this.route(a,p,false)
      if(route.length>1)return trip(route,walk.slice(i))
      if(++attempts>=3)break
    }
    return trip([walk[0]],walk)
  }
}
