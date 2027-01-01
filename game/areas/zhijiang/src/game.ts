import {RecoveryTrail} from '../../../engine/physics/recovery'
import {clipStride,incline,WALK,walkStep} from '../../../engine/physics/walking'
import {createJump} from '../../../engine/physics/jump.js'
import {createInteraction,striking,type Gesture} from '../../../gameplay/interaction'
import {Classmates} from './classmates'
import type {mountainPatrol} from './patrol'
import {PERSONAL_RANGE,parkPersonal,personalKind,ridePersonal,type PersonalKind,type PersonalState} from '../../../engine/physics/wheels'
import {readingObstacles} from './reading-plan'
import {collection,entryYaw,roomPoint,roomDepth,byId,dist,door,entrance,ground,hoops,inBox,lowerStorey,passable,places,race,rentals,rooms,serviceFloors,
  type Building,type Destination,type Point,type Rect} from './campus'
import {goalIds,readBookmark,type Journal,type View} from './journal'
import type {Subject} from './photography'
import {Flight} from './flight'
import {Tour} from './tour'
import {clear} from './route'
import {nearbyTree} from './grove'
import {staff} from './gazette'
import {desk} from './screening'
import type {Cinema} from './cinema'
import type {Voyage} from './voyage'

export type Input={forward:number,right:number,run:boolean,brake?:boolean,dash?:boolean}
export function parcelPosts(b:Building){
  return [-1,1].flatMap(s=>[
    {x:b.x+s*5.47,z:b.z+1,w:.19,d:.33,h:3.11},
    ...[1,2.96].map(v=>({x:b.x+s*1.64,z:b.z+v,w:.12,d:.16,h:2.96}))
  ])
}
export function furniture(b:Building,lower=false){
  if(b.room==='science'||b.room==='seminar')return readingObstacles(b)
  const tables:Rect[]=[]
  if(b.room&&serviceFloors[b.room]){
    const kiosk=b.room==='visitor'
    for(const s of [-1,1]){
      if(kiosk)tables.push({x:b.x+s*4.22,z:b.z-.12,w:2.6,d:1.55})
      else for(const u of [3.9,9.1])tables.push({x:b.x+s*u,z:b.z,w:1.57,d:lower?6:5.3})
    }
    return tables
  }
  for(let z=b.z-b.d/2+4;z<=b.z+b.d/2-4;z+=3.5){
    for(let x=4;x<b.w/2-2;x+=6)for(const s of [-1,1])
      tables.push({x:b.x+s*x,z,w:b.room==='chapel'?4:3,d:b.room==='chapel'?1:1.85})
  }
  return tables
}

export class Game{
  x=0
  z=0
  yaw=0
  facing=0
  pitch=.11
  speed=0
  private readonly recovery=new RecoveryTrail()
  private vx=0
  private vz=0
  readonly leap=createJump()
  get lift(){return this.onBike?(this.cycle.lift??0):this.leap.lift}
  readonly cycle:PersonalState={
    vx:0,vz:0,speed:0,yaw:0,steer:0,lean:0,boost:100,
    grounded:true,braking:false,boosting:false,sliding:false,
  }
  riding=-1
  steer=0
  bikes=rentals.map((p,index)=>({...p,yaw:0,kind:personalKind(index),rolled:0,phase:0}))
  get rolled(){return this.bikes[this.riding]?.rolled??0}
  get rideKind(){return this.bikes[this.riding]?.kind}
  room?:Building
  lower=false
  private tables:Rect[]=[]
  private exit?:Point
  private lastVisit?:string
  goal?:Destination
  checkpoint=-1
  elapsed=0
  private mode:View=1
  flight?:Flight
  get view(){return this.mode}
  set view(value:View){
    if(this.mode===value)return
    if(this.mode===3||value===3)this.clearStride()
    // Aerial movement parks a manual ride in place. Keep race progress,
    // remaining boost and the automatic shuttle's own itinerary intact.
    if(value===3&&this.onBike){
      this.parkCycle()
    }else if(value===3&&this.tour&&!this.tour.automatic){
      this.speed=this.tour.speed=this.tour.steering=0
    }
    this.mode=value
    this.flight=value===3?new Flight(this):undefined
  }
  glance=0
  rear=false
  get firstPerson(){return this.view===2}
  set firstPerson(on:boolean){this.view=on?2:1}
  lens?:Subject
  film?:Cinema
  voyage?:Voyage
  // A single-use chart selection. Travelling to the console keeps it,
  // starting the boat consumes it, and it never enters the journal.
  plannedSpan=0
  tour?:Tour
  readonly classmates=new Classmates()
  patrol?:Awaited<ReturnType<typeof mountainPatrol>>
  readonly interaction
  constructor(readonly journal:Journal,notify:(text:string)=>void=()=>{}){
    this.interaction=createInteraction({
      position:()=>({x:this.x,y:this.height,z:this.z}),
      people:()=>this.classmates.visible,clear,
      onStrike:()=>this.patrol?.strike(),
      react:(p,kind,from,returningPaper)=>{
        if(!p.react(kind,from))return false
        if(returningPaper)return true
        notify(kind==='wave'?'同学也向你挥了挥手':kind==='kick'?'飞踢命中':'挥拳命中')
        return true
      },
      notify,
    })
    this.travel(journal.anchor)
  }
  perform(kind:Gesture){
    if(this.patrol?.stopped||this.room||this.inVehicle||this.flight||this.lens||this.film||this.voyage||this.leap.airborne)return false
    this.classmates.step(0,this)
    if(!this.interaction.begin(kind,this.yaw))return false
    if(striking(this.interaction.action))this.vx=this.vz=this.speed=0
    this.facing=this.interaction.action!.angle
    return true
  }
  get height(){return this.room?ground(this.room.x,this.room.z)+.12-(this.lower?lowerStorey:0):ground(this.x,this.z)}
  get floors(){return this.room?.room?serviceFloors[this.room.room]:undefined}
  get interior(){
    if(this.room?.room==='library')return this.room.name
    return this.floors?.[this.lower?1:0]??collection[this.room?.room??'']??this.room?.name
  }
  get counter(){return this.room&&desk(this.room,this.lower)}
  get atCounter(){
    const p=this.counter
    return p&&dist(this,p)<2.03?p.event:undefined
  }
  approach(){
    const p=this.counter
    if(!p||!this.canMove(p.x,p.z))return false
    this.x=p.x;this.z=p.z;this.yaw=this.facing=entryYaw(this.room!);this.pitch=-.08
    this.resetMotion()
    return true
  }
  get target():Destination|undefined{
    return race[this.checkpoint]??(this.onBike&&this.goal?.cycleEnd||this.goal)
  }
  get station(){const id=goalIds[this.journal.next];return id?byId(id):undefined}
  get onBike(){return this.riding>=0}
  get inVehicle(){return this.onBike||!!this.tour}
  get near(){
    if(this.room)return
    const desk=this.pressDesk
    if(desk)return byId(desk.id)
    const stop=places.find(p=>dist(this,p)<6)
    if(stop)return stop
    const tree=nearbyTree(this)
    return tree?byId(tree.id):undefined
  }
  get nearDoor(){
    return rooms.find(b=>{
      const p=door(b)
      return dist(this,p)<5&&(b.room==='science'?this.x<p.x:this.z>p.z)
    })
  }
  get nearBike(){
    if(this.room||this.leap.airborne||this.flight||this.inVehicle)return -1
    let best=-1,range=PERSONAL_RANGE
    this.bikes.forEach((bike,index)=>{
      const d=dist(this,bike)
      if(d<=range&&clear(this,bike)){
        best=index
        range=d
      }
    })
    return best
  }
  get canTake(){
    return !this.inVehicle&&!this.room&&!this.flight&&!this.leap.airborne&&!this.patrol?.stopped&&passable(this.x,this.z,.57,true)
  }
  get nearBasket(){
    if(this.inVehicle||this.room||this.leap.airborne)return
    return hoops.find(p=>{
      const dx=this.x-p.rim.x,dz=this.z-p.rim.z
      const ux=(p.rim.x-p.x)/1.3,uz=(p.rim.z-p.z)/1.3
      const along=dx*ux+dz*uz
      return along>1&&along<11.2&&Math.abs(dx*uz-dz*ux)<5.8
    })
  }
  // A marker across a bench or a wall can be close in plan view but several
  // turns away. Only finish on the same walkable or rideable surface.
  private reached(point:Point,radius:number){
    return !this.room&&!this.leap.airborne&&dist(this,point)<radius&&clear(this,point,this.onBike)
  }
  get pressDesk(){
    if(this.inVehicle||this.room||this.leap.airborne||this.checkpoint>=0)return
    return staff.find(s=>this.reached(byId(s.id),2.38))
  }
  get atStation(){
    const station=this.station
    return !this.inVehicle&&!!station&&this.reached(station,5)
  }
  clearStride(){
    this.rear=false
    this.interaction.cancel()
    this.vx=this.vz=0
    this.flight?.clear()
    if(!this.inVehicle)this.speed=0
  }
  private parkCycle(){
    parkPersonal(this.cycle)
    this.speed=this.steer=0
  }
  resetMotion(){
    this.recovery.clear()
    this.clearStride()
    this.leap.reset()
    this.parkCycle()
    if(this.tour)this.tour.speed=0
  }
  recover(){
    // Keep the timer, waypoint, exact floor and any mounted vehicle. Only
    // step backwards to a point reached on foot along a still-open segment.
    const target=this.recovery.target({x:this.x,y:this.height,z:this.z})
    if(!this.inVehicle&&target&&!this.leap.airborne){
      const dx=target.x-this.x,dz=target.z-this.z
      let clear=true
      for(let i=1;i<=8&&clear;i++)clear=this.canMove(this.x+dx*i/8,this.z+dz*i/8)
      if(clear){this.x=target.x;this.z=target.z}
    }
    this.resetMotion()
    if(this.tour?.automatic)this.tour.stopped=true
    this.view=this.room?2:1
    this.yaw=this.facing;this.pitch=.11;this.glance=0
  }
  mark(){
    if(this.patrol?.active||this.room||this.inVehicle||this.leap.airborne)return false
    const point=readBookmark(this)
    if(!point)return false
    this.journal.bookmark=point
    return true
  }
  recall(){
    const p=readBookmark(this.journal.bookmark)
    if(this.patrol?.active||!p||this.checkpoint>=0)return false
    this.travel(this.journal.anchor)
    this.x=p.x;this.z=p.z;this.yaw=this.facing=p.yaw
    this.pitch=p.pitch;this.view=p.view
    if(this.flight&&p.flight)Object.assign(this.flight,p.flight)
    return true
  }
  travel(id:string,toDoor=false){
    if(this.patrol?.active)return false
    this.patrol?.reset()
    const p=byId(id)
    this.lastVisit=undefined
    this.glance=0
    this.checkpoint=-1
    this.riding=-1
    this.room=this.exit=this.goal=this.lens=this.tour=this.film=this.voyage=undefined
    this.lower=false
    this.x=p.x;this.z=p.z;this.yaw=this.facing=p.view
    const pitch:Record<string,number>={clock:-.272,library:-.38,chapel:-.22,main:-.085,villa:-.22,
      dorm:-.255,west:-.135,science:-.237,seminar:-.18,zeng:-.258,green:-.176,grey:-.167,white:-.288,lower:-.23,gym:-.116,market:-.18,visitor:-.095,
      east:-.142,north:-.198,bridge:.045,river:.12,gate:-.105,court:-.07,back:-.04,sweetgum:-.48,camphor:-.335,press:.035,promptbook:0,bookcart:-.305}
    this.pitch=pitch[id]??.02;this.firstPerson=false
    if(toDoor){
      const target=entrance(id)
      this.x=target.x;this.z=target.z;this.yaw=this.facing=entryYaw(rooms.find(b=>b.room===id)!);this.pitch=-.1
    }
    this.resetMotion()
    return true
  }
  borrow(index:number){
    const bike=this.bikes[index]
    if(!bike||!passable(bike.x,bike.z,.57,true))return false
    if(!this.travel(this.journal.anchor))return false
    this.riding=index;this.x=bike.x;this.z=bike.z;this.facing=this.yaw=bike.yaw
    this.pitch=.12
    return true
  }
  // Report a race exit only when a free landing was found. Callers must
  // never cancel a timed run while the player is still pinned on the bike.
  ride(kind?:PersonalKind):false|'bike'|'foot'|'aborted'{
    if(this.patrol?.stopped||this.room||this.flight||this.leap.airborne||!!this.cycle.lift||kind&&this.inVehicle)return false
    if(this.tour){
      // The cabin is returned when leaving the ride, so there is always
      // a clear landing inside its collision envelope.
      this.tour=undefined
      this.firstPerson=false
      this.pitch=.08
      this.resetMotion()
      return 'foot'
    }
    if(this.onBike){
      const angles=[Math.PI/2,-Math.PI/2,Math.PI,0]
      for(const a of angles){
        const x=this.x+1.12*Math.sin(this.facing+a),z=this.z-1.12*Math.cos(this.facing+a)
        if(!clear(this,{x,z}))continue
        const timed=this.checkpoint>=0
        this.x=x;this.z=z;this.riding=this.checkpoint=-1;this.resetMotion()
        return timed?'aborted':'foot'
      }
      return false
    }
    let i=kind?-1:this.nearBike
    if(i<0){
      if(!this.canTake)return false
      for(i=this.bikes.length-1;i>=0;i--)if(this.bikes[i].kind===(kind??'board'))break
      if(i<0)return false
      this.bikes[i].x=this.x;this.bikes[i].z=this.z
    }
    const bike=this.bikes[i]
    this.riding=i;this.x=bike.x;this.z=bike.z;this.facing=bike.yaw=this.yaw
    this.resetMotion()
    this.cycle.boost=100
    return 'bike'
  }
  enter(){
    if(this.patrol?.active)return false
    if(this.room&&this.exit){
      this.lower=false
      this.x=this.exit.x;this.z=this.exit.z
      this.yaw=this.facing=entryYaw(this.room)+Math.PI
      this.room=this.exit=undefined;this.firstPerson=false
    }else{
      const b=this.nearDoor
      if(!b||this.inVehicle||this.leap.airborne)return false
      this.exit={x:this.x,z:this.z}
      this.room=b;this.tables=furniture(b);this.pitch=.05
      const start=roomPoint(b,0,roomDepth(b)/2-1.6)
      this.x=start.x;this.z=start.z;this.yaw=this.facing=entryYaw(b);this.firstPerson=true
    }
    this.resetMotion()
    return true
  }
  changeFloor(){
    const b=this.room
    if(!b||!this.floors)return false
    this.lower=!this.lower;this.tables=furniture(b,this.lower)
    if(this.lower&&b.room==='market')this.tables.push(...parcelPosts(b))
    this.x=b.x;this.z=door(b).z-1.74
    this.yaw=this.facing=0;this.pitch=.05
    this.resetMotion()
    return true
  }
  jump(){
    if(!this.patrol?.stopped&&!this.inVehicle&&!this.room&&!striking(this.interaction.action)){
      if(!this.leap.launch(this.height,false))return false
      this.interaction.cancel()
      return true
    }
    return false
  }
  startTour(){
    if(!this.travel('gate'))return
    const tour=this.tour=new Tour()
    this.x=tour.x;this.z=tour.z;this.yaw=this.facing=tour.yaw;this.pitch=.18
  }
  startRace(){
    if(!this.travel('gate'))return
    this.cycle.boost=100
    this.riding=0;this.checkpoint=1;this.elapsed=0;this.yaw=this.facing=0
    this.x=race[0].x;this.z=race[0].z
    Object.assign(this.bikes[0],race[0],{yaw:0})
  }
  canMove(x:number,z:number){
    if(this.room){
      const offset=this.room.room==='science'?this.room.x-x:z-this.room.z
      return inBox(this.room,x,z,-1.35)&&offset+roomDepth(this.room)/2>(this.room.room==='library'?1.5:2.5)&&
        !this.tables.some(t=>inBox(t,x,z,.37))
    }
    return passable(x,z,this.onBike?.57:.37,this.onBike)
  }
  step(dt:number,input:Input,wet=false){
    this.classmates.step(dt,this)
    const result=this.patrol?.stopped?undefined:this.move(dt,input,wet)
    this.patrol?.tick(dt)
    return result
  }
  private move(dt:number,input:Input,wet:boolean){
    const {forward,right,run,brake=false}=input
    this.interaction.tick(dt)
    const action=this.interaction.action
    this.glance=Math.max(0,this.glance-dt)
    if(this.flight){
      this.flight.move(dt,right,forward,run)
      this.leap.step(dt,this.height,false)
      if(this.checkpoint>=0)this.elapsed+=dt
      return this.arrival()
    }
    if(this.tour){
      const ride=this.tour
      ride.step(dt,forward,right,run,brake,wet)
      this.x=ride.x;this.z=ride.z;this.speed=ride.speed
      this.facing=ride.yaw
      const offset=this.facing-this.yaw
      const follow=this.glance?0:ride.automatic?3.4:Math.min(6,Math.abs(ride.speed))
      this.yaw+=Math.atan2(Math.sin(offset),Math.cos(offset))*(1-Math.exp(-dt*follow))
      return this.arrival()
    }
    // Heading is clockwise from -Z. Walk relative to the camera. On the bike
    // steering is independent of the camera so it can turn in a narrow bend.
    const start={x:this.x,z:this.z,y:this.height}
    let dx:number,dz:number
    if(this.onBike){
      const bike=this.cycle,kind=this.rideKind
      bike.yaw=this.facing
      ridePersonal(bike,{forward,x:right,fast:run,brake},dt,kind,dir=>incline(start,dir,ground,.86),wet)
      this.speed=bike.speed
      this.steer=-bike.steer*.4
      this.yaw+=bike.yaw-this.facing
      this.facing=bike.yaw
      const offset=this.facing-this.yaw
      if(!this.glance)this.yaw+=Math.atan2(Math.sin(offset),Math.cos(offset))*Math.min(1,dt*Math.abs(this.speed))
      dx=bike.vx*dt;dz=bike.vz*dt
    }else if(action&&striking(action)){
      this.vx=this.vz=0
      this.facing=action.angle
      dx=Math.sin(action.angle)*action.advance;dz=-Math.cos(action.angle)*action.advance
    }else{
      const stride=walkStep(this.vx,this.vz,right,forward,this.yaw,run&&!this.room,this.leap.airborne,dt,
        this.room?undefined:dir=>incline(start,dir,ground),this.room?WALK.indoor/WALK.speed:1,!this.room&&input.dash)
      this.vx=stride.vx;this.vz=stride.vz
      dx=this.vx*dt;dz=this.vz*dt
      if(stride.speed>.04){
        const offset=Math.atan2(dx,-dz)-this.facing
        this.facing+=Math.atan2(Math.sin(offset),Math.cos(offset))*(1-Math.exp(-WALK.turn*dt))
      }
    }
    // Small sweeps keep the local bridge rails, stair entrances and reading
    // desks solid, including at top speed. Walkers can slide along a wall.
    const steps=Math.ceil(Math.hypot(dx,dz)/.18)
    for(let i=0;i<steps;i++){
      if(this.canMove(this.x+dx/steps,this.z))this.x+=dx/steps
      if(this.canMove(this.x,this.z+dz/steps))this.z+=dz/steps
    }
    if(this.onBike){
      const travelled=dist(start,this)
      const vehicle=this.bikes[this.riding]
      vehicle.rolled+=travelled*Math.sign(this.speed)
      Object.assign(vehicle,{x:this.x,z:this.z,yaw:this.facing})
      if(travelled<Math.hypot(dx,dz)*.6){
        this.patrol?.report(this.speed)
        parkPersonal(this.cycle)
        this.cycle.heldJump=brake
        this.speed=this.steer=0
      }
      // Keep the parked crank on this rental, even after riding another one.
      if(vehicle.kind==='bike')vehicle.phase=(vehicle.phase+(this.cycle.cadence??0)*dt)%(Math.PI*2)
    }else{
      const stride=clipStride(this.vx,this.vz,this.x-start.x,this.z-start.z,dt)
      this.vx=stride.vx;this.vz=stride.vz
      this.speed=Math.hypot(this.vx,this.vz)
      const floor=this.height
      this.leap.step(dt,floor,!!this.room)
      this.interaction.resolve()
      if(!this.leap.airborne)this.recovery.record({x:this.x,y:floor,z:this.z})
    }
    if(this.checkpoint>=0){
      this.elapsed+=dt
      if(dist(this,race[this.checkpoint])<4.3&&++this.checkpoint===race.length){
        this.checkpoint=-1
        this.journal.best=Math.min(this.elapsed,this.journal.best||Infinity)
        this.resetMotion()
        return 'win'
      }
    }
    if(this.goal&&this.target===this.goal&&this.reached(this.goal,2.05))this.goal=undefined
    return this.arrival()
  }
  private arrival(){
    const building=this.room??this.nearDoor
    const p=building?.room?byId(building.room):this.near
    if(!p)this.lastVisit=undefined
    else if(p.id!==this.lastVisit){
      this.lastVisit=p.id
      if(!this.journal.visited.includes(p.id))this.journal.visited.push(p.id)
      return p
    }
    return undefined
  }
}
