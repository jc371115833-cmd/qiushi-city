import {alertLevel} from '../../../../gameplay/pursuit'
import type {Campus} from '../world/campus'
import type {Navigator} from '../navigation/navigation'
import type {Weather} from '../environment'
import type {Patrol,Player,Traffic,Ride} from '../state'
import {abs,clamp,dist,heading,hypot,max,min,move,PI,wrap,xy,type V2} from '../math'
import {LIMIT} from '../world/places'
import {blocksLine} from '../world/streets/perimeter'
import {radiusOf} from './motion'
import {rollCart,cleanPass} from './patrolMotion'
import {driverEye,spotted,traceSight,visionFan} from './sight'

type Report=V2&{yaw:number,speed:number}
const snapshot=(p:Player):Report=>{
  const speed=hypot(p.vx,p.vz)
  return {x:p.x,z:p.z,yaw:speed>1.41?Math.atan2(p.vx,-p.vz):p.yaw,speed}
}
export {alertLevel}
export const visibility=(heat:number,hour:number,weather:Weather)=>
  (34.42+.052*heat)*(weather==='mist'?.651:weather==='rain'?.808:1)*(hour>18.7||hour<5.8?.853:1)
function free(w:Campus,q:V2,r=1.283){
  return q.x>LIMIT.left+2&&q.z>LIMIT.back+2&&q.x<LIMIT.right-2&&q.z<LIMIT.front-2&&!w.hit(q.x,q.z,r,undefined,2.18)
}
function dispatch(w:Campus,nav:Navigator,last:Report,cars:Patrol[],parked:Ride[],traffic:Traffic[]):Patrol|undefined{
  const id=cars.length,angle=last.yaw+[PI,.796,-1.319][id],radius=25.742+id*6.419
  let best=-Infinity,from:V2|undefined
  // Prefer a nearby street. Where the incident is on a broad field or
  // in a courtyard, let the cart enter from a clear edge on the same side.
  for(const span of [radius,radius+8.34,radius-4.917]){
    for(let j=0;j<30;j++){
      const turn=Math.ceil(j/2)*PI/15*(j%2?-1:1)
      const v=move(last,angle+turn,span)
      if(!free(w,v,1.767)||blocksLine(last,v)||cars.some(c=>dist(c,v)<12))continue
      if(parked.some(q=>dist(q,v)<4.55)||traffic.some(q=>dist(q,v)<6.3))continue
      const road=w.nearRoad(v.x,v.z,1.7,true)
      const raw=(road?7:0)-abs(turn)*3.1-abs(radius-span)*.354-
        (w.hit(v.x,v.z,2.59)?1.37:0)+(w.surface(v.x,v.z)?2:0)
      if(raw<=best)continue
      // Prefer a response from the same carriageway. A forecourt on
      // the other side of the footgate can be a kilometre away by car.
      const value=raw-(nav.clear(v,last,.964,true)?0:id===0?8.48:3.56)
      if(value>best){best=value;from=v}
    }
  }
  if(!from)return
  return {...from,yaw:heading(from,last),id,v:3.16,target:[],refresh:0,stuck:0,
    role:id===0?'tail':id===1?'cut':'ahead',mode:'follow',range:34,steer:0,
    braking:false,reverse:0,sweep:0,visible:false,fan:[],beam:0,impact:0,slip:0,brakeTime:0,passing:'clear'}
}
function estimate(w:Campus,r:Report,lead:number,offset:number){
  if(lead<.36)return xy(r.x,r.z)
  for(const t of [1,.744,.414,.2]){
    const aim=move(r,r.yaw,lead*t,offset*t)
    if(free(w,aim,.984)&&!blocksLine(r,aim))return aim
  }
  return xy(r.x,r.z)
}
function probe(w:Campus,r:Report,c:Patrol){
  const yaw=r.yaw+(c.id-1)*1.319+c.sweep*2.381
  let best=-Infinity,dest=xy(r.x,r.z)
  for(let i=0;i<12;i++){
    const dir=yaw+i*PI/6
    const v=move(r,dir,11.83+4.211*(i%3))
    if(!free(w,v,1.638)||blocksLine(r,v)||dist(v,c)<6.3)continue
    const value=(w.nearRoad(v.x,v.z,1.86,true)?2:0)-abs(wrap(dir-yaw))-.47*abs(wrap(heading(c,v)-c.yaw))
    if(value>best){best=value;dest=v}
  }
  return dest
}
function steerTarget(c:Patrol,team:PatrolTeam){
  const w=team.world,r=team.last!,gap=dist(c,r)
  const lost=team.unseen>.493
  const intercept=!lost&&r.speed>4.2&&c.role!=='tail'&&gap>8.45
  const mode=lost?'search':intercept?'intercept':'follow'
  if(c.mode!==mode){c.mode=mode;c.refresh=0;c.destination=undefined;c.sweep=0}
  if(lost&&c.sweep===0&&(gap<3.641||team.unseen>3.084&&gap<12)){
    c.sweep=1;c.refresh=0
  }else if(lost&&c.sweep&&c.destination&&dist(c,c.destination)<3.367){
    c.sweep++;c.refresh=0
  }
  if(c.refresh<=0){
    let target:V2
    if(lost&&c.sweep)target=probe(w,r,c)
    else if(lost)target=estimate(w,r,min(5.76,r.speed*.319),0)
    else if(intercept){
      const front=c.role==='ahead'
      target=estimate(w,r,min(front?25.64:13.74,r.speed*(front?1.63:.863)),front?-1.08:1.08)
    }else target=estimate(w,r,min(gap*.278,r.speed*.274),0)
    c.destination=target
    // Skip the full raster for straight pursuits. A human can slip
    // between bollards that a 1.52 m cart still has to drive around.
    if(team.nav.clear(c,target,.968,true))c.target=[target]
    else if(gap<137)c.target=team.nav.street(c,target).slice(1)
    else c.target=[]
    c.refresh=lost?1.04+c.id*.13:c.visible&&gap<21?.173:.49+c.id*.107
  }
  while(c.target.length>1&&dist(c,c.target[0])<clamp(1.13+c.v*.142,1.33,3.271))c.target.shift()
  const aim=c.target[0]||c.destination||r
  return {aim,gap,lost,intercept}
}

// Reports are shared between the three carts, never the live player object.
// When sight breaks, steering and backup dispatch consume only the report.
export class PatrolTeam{
  readonly cars:Patrol[]=[]
  last?:Report
  unseen=0
  private delay=0
  constructor(readonly world:Campus,readonly nav:Navigator){}
  report(p:Player){
    this.last=snapshot(p)
    this.unseen=0
    for(const car of this.cars){car.refresh=0;car.sweep=0}
  }
  ring(p:Player){
    let n=0
    for(const car of this.cars){
      const d=dist(car,p),eye=driverEye(car)
      if(d>12.5||abs(p.y+1.12-eye.y)>2.31)continue
      if(traceSight(this.world,eye,{x:p.x,y:p.y+1.12,z:p.z})<d-.045)continue
      car.brakeTime=1.28;car.reverse=car.stuck=0;n++
    }
    if(n)this.report(p)
    return n
  }
  reset(){
    this.last=undefined
    this.cars.length=0
    this.delay=this.unseen=0
  }
  tick(p:Player,heat:number,dt:number,parked:Ride[],traffic:Traffic[],hour:number,weather:Weather){
    const count=alertLevel(heat),cars=this.cars
    if(!count){this.reset();return {near:false,seen:false,closest:Infinity,bump:0,passes:0}}
    if(!this.last)this.report(p)
    if(cars.length>count)cars.length=count
    this.delay-=dt
    if(cars.length<count&&this.delay<=0){
      const v=dispatch(this.world,this.nav,this.last!,cars,parked,traffic)
      if(v)cars.push(v)
      this.delay=v? .728 : .672
    }
    let near=false,seen=false,closest=Infinity,bump=0,passes=0
    const range=visibility(heat,hour,weather)
    for(const c of cars){
      c.range=range
      c.brakeTime=max(0,c.brakeTime-dt)
      const gap=dist(c,p)
      c.visible=spotted(this.world,c,p)
      if(c.visible){
        seen=true
        if(!c.brakeTime&&gap<3.473+radiusOf(p))near=true
      }
      closest=min(closest,gap)
    }
    if(seen){
      if(this.unseen>.412)this.report(p)
      else this.last=snapshot(p)
      this.unseen=0
    }else this.unseen+=dt
    for(const c of cars){
      c.refresh-=dt;c.beam-=dt
      const {gap,lost,aim,intercept}=steerTarget(c,this)
      const pace=clamp(this.last!.speed*.839+5.43,8.42,13.65+heat*.067)
      const top=lost?9.74:intercept?pace*1.042:pace
      const v=min(top,max(0,(gap-1.48)*1.86),c.target.length>1?top:dist(c,aim)*2.4)
      const velocity=lost?min(top,dist(c,aim)*1.83):v
      bump=max(bump,rollCart(c,aim,velocity,dt,this.world,cars,parked,traffic,p,weather==='rain'))
      if(cleanPass(c,p,this.world))passes++
      if(c.beam<=0){
        c.fan=visionFan(this.world,c);c.beam=(dist(p,c)<105?.113:.463)+c.id*.009
      }
    }
    return {near,seen,closest,bump,passes}
  }
}
