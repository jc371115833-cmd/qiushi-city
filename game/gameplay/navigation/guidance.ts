import {directions,manoeuvreText,remaining,type Turn} from '../../engine/navigation/directions'
import {dist,heading,segmentDistance,wrap} from '../../engine/navigation/geometry'
import {type Itinerary,type RouteNetwork,unavailable} from '../../engine/navigation/network'
import type {Location,Wall} from '../../engine/navigation/terrain'

export type Destination=Location&{label:string,radius?:number,kind?:string,id?:string}
export type Journey={
  pos:Location
  yaw:number
  vehicle?:{body?:Wall,yaw?:number,kayak?:boolean}|null
  airborne?:boolean
  mode?:number
  room?:unknown
  deck?:boolean
}
export type DirectionInfo={
  mission:boolean,label:string,kind:Turn|'bearing',text:string,remaining:number,
  heading:number,angle:number,street:string,transfer:boolean,gap?:number
}
const copy=({x,z,y}:Location)=>({x,z,y})
const valid=({x,z,y}:Location)=>Number.isFinite(x)&&Number.isFinite(z)&&(y===undefined||Number.isFinite(y))
function equal(a:Destination|null,b:Destination|null){
  return a===b||!!a&&!!b&&a.x===b.x&&a.z===b.z&&a.y===b.y&&
    a.label===b.label&&a.id===b.id&&a.kind===b.kind&&a.radius===b.radius
}

export function lengthOf(path:Location[]){
  return path.length?remaining(path[0],path):0
}

// Keep private waypoints while the local adventure temporarily controls
// directions. There is no persistent route state to migrate between saves.
export class Guidance{
  personal:Destination|null=null
  mission:Destination|null=null
  active=false
  info:DirectionInfo|null=null
  route:Itinerary|null=null
  private last?:Location
  private previous?:Location
  private yaw=0
  private body?:Wall
  private kayak=false
  private anchor?:Location
  private nextUpdate=0
  private nextSearch=0
  private nextScan=0
  private parkingVersion=-1
  private paused=false
  private near=false
  constructor(private network:()=>RouteNetwork,private arrived:(label:string)=>void){}
  get target(){return this.active?this.mission:this.personal}
  mark(point:Destination|null,active=!!point){
    if(point&&!valid(point))point=null
    if(equal(this.mission,point)&&this.active===active)return false
    this.mission=point?{...point}:null
    this.active=active
    this.reset()
    return true
  }
  set(point:Destination|null){
    this.personal=point&&valid(point)?{...point}:null
    if(!this.active)this.reset()
  }
  private reset(){
    this.info=this.route=null
    this.previous=this.last=this.anchor=undefined
    this.nextUpdate=this.nextSearch=0
    this.paused=this.near=false
  }
  preview(frame:Journey,target:Destination){
    if(frame.mode===2)return unavailable('切回地面视角后规划路线')
    if(frame.room||frame.deck)return unavailable('出楼后规划路线')
    if(frame.vehicle?.kayak)return unavailable('上岸后规划路线')
    if(target.kind==='water')return unavailable('水上目标 · 跟随航标')
    return this.network().itinerary(copy(frame.pos),target,frame.vehicle?.body)
  }
  // A changed vehicle invalidates the lane width and parking exclusions.
  // Keep the previous planning origin for rejoining an existing segment.
  private plan(frame:Journey,target:Destination,time:number){
    this.last=this.anchor=copy(frame.pos)
    this.body=frame.vehicle?.body
    this.kayak=!!frame.vehicle?.kayak
    this.nextSearch=time+500
    this.nextScan=time+2200
    this.route=this.preview(frame,target)
    this.parkingVersion=this.network().parkingVersion
    return this.route
  }
  private advance(net:RouteNetwork,p:Location,route:Itinerary,r:number){
    const road=route.ride
    if(road.length<2)return dist(p,road[0])<4
    const end=road[1],anchor=this.anchor!
    const gap=segmentDistance(p.x,p.z,[anchor.x,anchor.z],[end.x,end.z])
    if(gap>5.5)return false
    // Only step around a bend if the connector is actually clear. Do not
    // skip a ramp boundary or round a tight corner through a wall.
    while(road.length>2&&dist(p,road[1])<Math.max(2.3,r*4)&&net.clear(p,road[2],r)){
      this.anchor=road[1]
      road.splice(1,1)
    }
    if(!net.clear(p,road[1],r))return false
    road[0]=copy(p)
    route.path=route.walk.length?[...road,...route.walk.slice(1)]:road
    return true
  }
  // Keep the cached route while the player and obstruction set are unchanged.
  // Looking around updates the bearing without starting another graph search.
  tick(frame:Journey,time:number){
    const target=this.target
    if(!target)return false
    const {pos,vehicle}=frame
    const suspended=!!(frame.room||frame.deck||frame.mode===2||frame.airborne||!valid(pos))
    if(suspended){
      if(this.paused)return false
      this.reset()
      this.paused=true
      return true
    }
    const change=this.body!==vehicle?.body||this.kayak!==!!vehicle?.kayak||this.paused
    if(!change&&time<this.nextUpdate)return false
    this.paused=false
    this.nextUpdate=time+100
    const yaw=vehicle?.yaw??frame.yaw
    const net=this.network(),gap=dist(pos,target)
    const byWater=target.kind==='water'||!!vehicle?.kayak
    const end=this.route?.path.at(-1)??target
    if(!byWater&&gap<=(target.radius??4.25)&&net.sameFloor(pos,end)&&net.clear(pos,end)){
      if(this.active){
        if(this.near)return false
        this.info=this.route=null
        this.near=true
      }else{
        this.set(null)
        this.arrived(target.label)
      }
      return true
    }
    this.near=false
    let route=this.route
    // A map preview can refresh the grid before the next periodic scan.
    // Only a live plan acknowledges that version for this journey.
    const changed=!byWater&&(this.parkingVersion!==net.parkingVersion||time>=this.nextScan&&net.changed())
    if(time>=this.nextScan)this.nextScan=time+2200
    if(route&&!change&&!changed&&this.previous&&dist(pos,this.previous)<.04&&
      Math.abs((pos.y??0)-(this.previous.y??0))<.04&&Math.abs(wrap(yaw-this.yaw))<.01)return false
    this.yaw=yaw
    if(!route||change||changed||!this.last||!this.previous||dist(pos,this.previous)>15||
      !route.complete&&dist(pos,this.last)>6&&time>=this.nextSearch){
      route=this.plan(frame,target,time)
    }else if(route.complete&&dist(pos,this.previous)>.04&&!this.advance(net,pos,route,this.body?1.07:.38)){
      if(time>=this.nextSearch)route=this.plan(frame,target,time)
      else{
        // Never draw the previous route from across a wall during cooldown.
        this.info=this.route=null
        this.nextUpdate=this.nextSearch
        return true
      }
    }
    this.previous=copy(pos)
    const common={mission:this.active,label:target.label}
    if(!route.complete){
      const bearing=heading(pos,target)
      this.info={...common,kind:'bearing',text:route.reason,remaining:gap,heading:bearing,
        angle:wrap(bearing-yaw),street:'',transfer:false}
    }else{
      const transfer=!!route.walk.length
      const turn=directions(net.roadMap(pos),pos,yaw,route.ride,transfer)
      const bearing=heading(pos,route.ride[1]??route.walk[1]??target)
      this.info={...common,kind:turn?.kind??'walk',gap:turn?.gap,text:turn?manoeuvreText(turn):'请下车步行',
        remaining:(turn?.total??0)+lengthOf(route.walk),heading:bearing,angle:wrap(bearing-yaw),
        street:turn?.onto||turn?.here||'',transfer}
    }
    return true
  }
}
