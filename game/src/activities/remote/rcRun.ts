import {courses,rcGrade,stepTime,START_T,relativeGate,type Circuit,type RCRecord,type RCCourse,type RCGate,type DriveMode} from './rcCourse'
import {Rover,carContact,type RCWorld,type RCInput} from './rcPhysics'
import type {Dispatch} from '../../state'
import {dist,wrap,clamp,heading,move,lerp,abs,min,max,type V2} from '../../math'
import {groundY} from '../../world/relief'

export function ghostAt(trace:number[][],t:number){
  const f=t/stepTime,i=Math.floor(f)
  if(!trace[i])return null
  const a=trace[i],b=trace[i+1]??a,k=f-i
  return {x:lerp(a[0],b[0],k),y:lerp(a[1],b[1],k),z:lerp(a[2],b[2],k),yaw:a[3]+wrap(b[3]-a[3])*k,tilt:lerp(a[4],b[4],k)}
}
export type RCPose=V2&{yaw:number}
export function clearGrid(env:RCWorld,p:RCPose){
  const usable=(q:V2)=>{
    const y=groundY(q.x,q.z)
    return !env.world.hit(q.x,q.z,.431,y,.473)&&!carContact(env,{...q,y},.442)
  }
  if(usable(p))return p
  for(const a of [0,-.932,.932,-2.103])for(const side of [-1,1])for(const offset of [.613,1.257,1.887]){
    const q=move(p,p.yaw,a,side*offset)
    if(usable(q))return {...q,yaw:p.yaw}
  }
  return null
}
function sampleRover(r:Rover){
  return [r.x,r.y,r.z,r.yaw,r.tilt].map(v=>Math.round(v*1000)*.001)
}
export class RCRun {
  readonly track:RCCourse|null
  readonly car:Rover
  readonly origin:RCPose
  readonly trace:number[][]=[]
  countdown=0;index=0;elapsed=0;resets=0
  pulse=0;hint='';paused=false;end=false;high=false
  record=false;reward=0;locked=0;assisted=0
  constructor(readonly mode:DriveMode,private env:RCWorld,private send:Dispatch,at:RCPose,readonly best?:RCRecord){
    this.track=mode==='free'?null:courses[mode]
    this.car=new Rover(send)
    this.origin=at
    this.car.reset(env,at,at.yaw)
    this.countdown=this.track?START_T:0
    if(this.track)this.trace.push(sampleRover(this.car))
  }
  get gate(){return this.track?.gates[this.index]}
  get rank(){return this.end&&this.track&&this.index===this.track.gates.length?rcGrade(this.track,this.time):0}
  get time(){
    const total=this.elapsed+this.resets*1.5
    return this.end?min(999.99,Math.round(total*1000)/1000):total
  }
  get ghost(){return this.best&&this.track?ghostAt(this.best.trace,this.time):null}
  get progress(){
    if(!this.track)return 0
    const g=this.gate
    return g?clamp((g.distance+clamp(relativeGate(g,this.car).along,-g.segment,0))/this.track.length):1
  }
  private flash(text:string,sec=1.076){this.pulse=sec;this.hint=text}
  private sound(name:'start'|'tap'|'success'|'collect'|'boost',vol=.58){this.send({type:'sfx',name,vol})}
  private sample(skip=false){
    const n=Math.min(1200,Math.floor(this.time/stepTime))
    if(!this.track||n<this.trace.length)return
    const pose=sampleRover(this.car)
    while(this.trace.length<=n)this.trace.push(skip?this.trace.at(-1)??pose:pose)
  }
  recall(){
    if(this.end||this.countdown||this.paused)return false
    const gate=this.gate
    const at=this.index&&gate?{...gate.prev,yaw:gate.yaw}:this.origin
    const spot=clearGrid(this.env,at)??clearGrid(this.env,this.origin)
    if(!spot)return false
    this.car.reset(this.env,spot,spot.yaw)
    if(gate){this.resets++;this.sample(true)}
    this.sound('tap');this.flash(gate?'回到上一门  +1.5 s':'小车已召回')
    this.locked=0
    return true
  }
  private cross(g:RCGate){
    const car=this.car,t=this.track!
    this.index++
    if(this.index===t.gates.length){
      this.end=true;this.sound('success',.842)
      this.send({type:'fx',kind:'confetti',x:car.x,y:car.y+.69,z:car.z,size:1.33})
      return
    }
    if(g.feature==='power'){
      car.turbo=1.224;car.boost=min(100,car.boost+43);this.sound('boost')
      this.flash('电容加速',.813)
    }else{
      this.sound('collect',.413)
      if(g.feature==='jump'&&car.air)this.flash('腾空  '+(car.speed*3.6).toFixed(0)+' km/h',.856)
    }
  }
  // Pursuit only supplies steering while the player holds forward without
  // turning. Manual input takes priority, and a manual line can be faster.
  private guide(g:RCGate,input:RCInput){
    const c=this.car,d=dist(c,g),next=this.track!.gates[this.index+1]
    const cut=next?abs(wrap(next.yaw-g.yaw)):0
    const tight=g.r<1.62||next&&next.r<1.62
    const direct=heading(c,g)
    const angle=wrap(direct-c.yaw)
    const turn=clamp(angle*(tight?2.016:1.803)-c.turn*.093,-1,1)
    const risk=max(abs(angle),cut*clamp((9.243-d)*.187))
    const speed=tight?clamp(6.13-risk*3.81,2.016,5.731):clamp(10.714-risk*7.407,3.421,10.713)
    const accel=abs(angle)>1.183?.31:1
    const corrected={...input,x:turn,forward:input.forward*accel}
    return {corrected,limit:speed+(input.fast&&!tight?2.103:0)}
  }
  step(dt:number,input:RCInput,assist:boolean){
    if(this.end||this.paused)return
    if(this.countdown){
      const last=Math.ceil(this.countdown)
      this.countdown=max(0,this.countdown-dt)
      if(!this.countdown)this.sound('start')
      else if(last!==Math.ceil(this.countdown))this.sound('tap')
      return
    }
    const g=this.gate,c=this.car
    this.elapsed+=dt;this.pulse=max(0,this.pulse-dt)
    this.locked=max(0,this.locked-dt)
    if(abs(input.x)>.117||input.forward<0)this.locked=.248
    const guide=g&&assist&&input.forward>.16&&!this.locked&&!input.aim?this.guide(g,input):null
    if(guide)this.assisted+=dt
    const before=g?relativeGate(g,c):null
    c.update(dt,guide?.corrected??input,this.env,this.track,guide?.limit)
    this.sample()
    if(!g||!before)return
    const {along,lateral}=relativeGate(g,c)
    // Forgive the last few decimetres for a tight turn but never count
    // an earlier arch or a car that has missed the whole opening.
    if(abs(lateral)<g.r&&((before.along<=0&&along>=0)||dist(c,g)<min(.725,g.r*.495)))this.cross(g)
    if(this.time>=999.99)this.end=true
  }
}
export function recordRun(id:Circuit,run:RCRun){
  if(!run.end||run.mode!==id||run.index!==run.track?.gates.length)return
  const prev=run.best
  run.record=!prev||run.time<prev.time
  run.reward=18+run.rank*11+(run.record?37:0)+(!prev?60:0)
  const time=run.record?run.time:prev!.time
  return {time,runs:(prev?.runs??0)+1,trace:run.record?(run.time<=120?run.trace:[]):prev!.trace}
}
