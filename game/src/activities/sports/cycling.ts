import survey from '../../data/yuquan.json'
import {type V2,type Point,abs,clamp,cos,dist,distance,heading,lerp,line,max,min,move,nearestAlong,point,sin,vec,wrap} from '../../math'
import {groundY} from '../../world/relief'
import type {Controls,Player} from '../../state'

export type ClimbId='ascent'|'switchback'
export type BikeRecord={splits:number[],trail:number[][]}
export type BikeBook=Partial<Record<ClimbId,BikeRecord>>
export type ClimbScore={id:ClimbId,hits:number,perfects:number,streak:number,peak:number,splits:number[],bell:number[],previous?:number}
export type Station=V2 & {s:number,yaw:number,h:number}
export type Flag=Station & {side:number,label:string,r:number}
const halfRoad=2.75
export const ribbon=8.6,centre=ribbon/2
export const bellSide=1.17
const round=(x:number)=>Math.round(x*1000)*.001

// Arc length in projected metres on the same two ways used by hillRoads.
// Blend the bends in a 7 m window without moving either endpoint.
export class ClimbCourse{
  points:Station[]=[]
  flags:Flag[]
  mini:Station[]
  height=0
  length:number
  start:[number,number,number]
  constructor(public id:ClimbId,way:number,offset:number,flags:[number,number,string][],public gold:number,public silver:number){
    const waypoints=(survey.roads.find(r=>r.id===way)!.p as Point[]).slice()
    if(offset)waypoints.reverse()
    const cum=[0]
    for(let i=1;i<waypoints.length;i++)cum.push(cum[i-1]+distance(waypoints[i-1],waypoints[i]))
    function at(s:number){
      const d=clamp(s+offset,0,cum.at(-1)!)
      let i=1
      while(i<cum.length-1&&cum[i]<d)i++
      return line(waypoints[i-1],waypoints[i],(d-cum[i-1])/(cum[i]-cum[i-1]))
    }
    this.length=flags.at(-1)![0]
    for(let s=0;s<=this.length+4;s++){
      const v=vec(line(line(at(s-3.5),at(s+3.5),.5),at(s),.5))
      const h=groundY(v.x,v.z)
      if(s&&s<=this.length)this.height+=max(0,h-this.points[s-1].h)
      this.points.push({...v,h,s,yaw:heading(vec(at(s-3)),vec(at(s+3)))})
    }
    const {x,z,yaw}=this.points[0]
    this.start=[x,z,yaw]
    this.flags=flags.map(([s,side,label])=>({...this.points[s],side,label,r:halfRoad}))
    this.mini=this.points.filter(p=>p.s%4===0&&p.s<this.length).concat(this.points[this.length])
  }
  position(s:number){
    const d=clamp(s,0,this.points.length-1),a=this.points[Math.floor(d)],b=this.points[Math.ceil(d)],k=d-a.s
    return {x:lerp(a.x,b.x,k),z:lerp(a.z,b.z,k),h:lerp(a.h,b.h,k),yaw:a.yaw+wrap(b.yaw-a.yaw)*k,s:d}
  }
  project(p:V2){
    let best=Infinity,nearest=0
    for(let i=0;i<this.points.length;i++){
      const v=this.points[i],sq=(p.x-v.x)**2+(p.z-v.z)**2
      if(sq<best){best=sq;nearest=i}
    }
    let s=nearest
    for(let i=max(0,nearest-1);i<min(this.points.length-1,nearest+1);i++){
      const a=this.points[i],b=this.points[i+1]
      const k=nearestAlong(p.x,p.z,point(a),point(b))
      const sq=(p.x-lerp(a.x,b.x,k))**2+(p.z-lerp(a.z,b.z,k))**2
      if(sq<best){best=sq;s=i+k}
    }
    const pos=this.position(s)
    return {s,gap:Math.sqrt(best),side:(p.x-pos.x)*cos(pos.yaw)+(p.z-pos.z)*sin(pos.yaw)}
  }
}
export const climbs={
  ascent:new ClimbCourse('ascent',340272702,0,[
    [31,0,'馆前直道'],[62,0,'左转上坡'],[103,0,'缓坡提速'],[149,0,'蓄力直道'],
    [184,0,'坡底起冲'],[221,0,'教七后坡'],[251,0,'最后一弯'],[282,0,'山门前冲线']
  ],23,29),
  switchback:new ClimbCourse('switchback',340656385,535,[
    [38,1,'西门外直道'],[83,-1,'林间缓弯'],[125,1,'坡前提速'],[166,0,'入左弯'],
    [200,-1,'沿山爬升'],[235,-1,'左弯出口'],[272,1,'外线过弯'],[314,-1,'山腰直道'],
    [353,1,'山脊折线'],[388,0,'准备回头弯'],[424,-1,'弯后再冲'],[461,0,'山路终点']
  ],40,49)
}
export const isClimb=(id:string):id is ClimbId=>id==='ascent'||id==='switchback'
export function validBikeBook(raw:unknown):BikeBook{
  const result:BikeBook={}
  if(!raw||typeof raw!=='object')return result
  for(const id of ['ascent','switchback'] as const){
    const best=(raw as BikeBook)[id]
    if(!best||!Array.isArray(best.trail)||!Array.isArray(best.splits))continue
    const {trail,splits}=best
    if(splits.length!==climbs[id].flags.length||trail.length<2||trail.length>900)continue
    if(!splits.every((t,i)=>Number.isFinite(t)&&t>(i?splits[i-1]:0)&&t<90))continue
    if(!trail.every(v=>Array.isArray(v)&&v.length===4&&v.every(n=>Number.isFinite(n)&&abs(n)<2048)))continue
    if(abs(trail.length-10*splits.at(-1)!)>2)continue
    result[id]={trail,splits}
  }
  return result
}

export class Climb{
  course:ClimbCourse
  s=0
  side=0
  gap=0
  kick=0
  lock=0
  streak=0
  hits=0
  perfects=0
  longest=0
  peak=0
  flash=0
  note=''
  delay=0
  autoSprint=false
  shifted=false
  splits:number[]=[]
  bells:number[]=[]
  trail:number[][]=[]
  constructor(public id:ClimbId,public best?:BikeRecord){this.course=climbs[id]}
  get index(){return this.splits.length}
  get next(){return this.course.flags[this.index]}
  get last(){return this.course.flags[this.index-1]||this.course.points[0]}
  get distance(){return this.next.s-this.s}
  get missed(){return this.distance< -1.2||this.gap>5}
  get rung(){return this.bells.length>this.index}
  get lane(){return !this.next.side||this.side*this.next.side>=.32}
  get ready(){return !this.rung&&this.lane&&this.gap<=halfRoad&&this.distance<=ribbon&&this.distance>=0}
  get precise(){return this.ready&&abs(this.distance-centre)<=1.78}
  get split(){return this.index&&this.best?this.splits[this.index-1]-this.best.splits[this.index-1]:undefined}
  route(p:V2){
    if(this.missed)return [p,this.next]
    return [p,...this.course.mini.filter(v=>v.s>this.s+1.25)]
  }
  locate(p:V2){Object.assign(this,this.course.project(p))}
  respawn(){
    this.kick=this.lock=0;this.shifted=false
    this.locate(this.last)
    this.streak=0
    return this.last
  }
  steer(p:Player,c:Controls,assist:boolean){
    let x=c.x
    // Steering support is a handlebar input, never a teleport or a yaw
    // override. The tyres still have to turn and hold the road under load.
    if(assist&&c.forward>.15&&!this.missed&&this.gap<3.45&&p.speed>=-.1){
      const aim=this.course.position(this.s+clamp(3.8+p.speed*.175,3.8,6.5))
      const err=wrap(heading(p,move(aim,aim.yaw,0,c.x*1.56))-p.yaw)
      if(abs(err)<1.56)x=clamp(err*2.46-.26*p.steer,-1,1)
    }
    const fast=(c.fast||this.autoSprint||this.kick>0)&&p.boost>(this.shifted?1.25:12)
    this.shifted=fast
    return {...c,x,fast}
  }
  ring(p:Player){
    if(this.lock>0||this.rung||!p.grounded||p.speed<1.2)return false
    this.lock=.44
    if(!this.ready){
      this.note=this.distance>ribbon?'早了一点':!this.lane?'换到亮带侧':'对准旗门'
      this.flash=.47
      return false
    }
    const perfect=this.precise
    this.bells.push(perfect?2:1)
    this.hits++;if(perfect)this.perfects++
    this.longest=max(this.longest,++this.streak)
    this.kick=perfect?1.45:1.03
    p.boost=min(100,p.boost+(perfect?37:23)+min(7,this.streak))
    this.flash=.87;this.note=perfect?'正中节拍':'响铃加速'
    return true
  }
  step(p:Player,dt:number,time:number){
    this.locate(p)
    this.peak=max(this.peak,p.speed*3.6)
    this.kick=max(0,this.kick-dt);this.lock=max(0,this.lock-dt);this.flash=max(0,this.flash-dt)
    this.delay=max(0,this.delay-dt)
    if(this.trail.length<=time*10)this.trail.push([p.x,p.y,p.z,p.yaw].map(round))
    const gate=this.next
    const along=(p.x-gate.x)*sin(gate.yaw)-(p.z-gate.z)*cos(gate.yaw)
    if(along<0||along>1.45||dist(p,gate)>gate.r+.14||!p.grounded||abs(p.y-gate.h)>.85)return false
    if(!this.rung){
      this.bells.push(0);this.streak=0
      this.note='通过旗门';this.flash=.55
    }
    this.splits.push(round(time))
    this.delay=1.79
    return true
  }
  score(previous?:number):ClimbScore{
    return {id:this.id,hits:this.hits,perfects:this.perfects,streak:this.longest,peak:this.peak,splits:this.splits,bell:this.bells,previous}
  }
}
