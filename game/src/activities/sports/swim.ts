import {dist,lerp,inPoly,type V2} from '../../math'
import {FreeSwim} from './freeSwim'
import type {Controls,Dispatch} from '../../state'
import {longPool,trainingPool,poolApron,poolGates,poolFence} from '../../world/sports/swimming'

export const events={
  sprint:{basin:longPool,title:'露天长池',limit:64,rivals:[30.72,39.55],window:.216,launch:1.13},
  practice:{basin:trainingPool,title:'棚下短池',limit:38,rivals:[17.85,22.12],window:.283,launch:.738}
}
export type Heat=keyof typeof events
export type SwimTimes=Record<Heat,number>
export const heatNames:Heat[]=['sprint','practice']
export const poolTime=(t:number)=>t?t.toFixed(2)+' 秒':'暂无纪录'
const maxSpeed=2.092
// Stored times are rounded to a hundredth. Keep each distance independent
// so an invalid entry can't erase the other swim.
export function swimTimes(raw:unknown):SwimTimes{
  const scores={sprint:0,practice:0}
  if(!raw||typeof raw!=='object')return scores
  for(const key of heatNames){
    const t=(raw as Record<string,unknown>)[key],{basin,limit}=events[key]
    if(typeof t==='number'&&Number.isFinite(t)&&t>(basin.length-4)/maxSpeed&&t<=limit)
      scores[key]=Math.round(t*100)/100
  }
  return scores
}
export function poolSide(p:V2){
  if(p.x<188||p.x>284||p.z< -33.7||p.z> -1)return -1
  const inside=inPoly(p.x,p.z,poolApron)
  const gate=poolGates.some(([a,b])=>p.x>=a-.716&&p.x<=b+.716&&p.z>poolFence(p.x)-5.38)
  return inside||gate?+(dist(p,trainingPool)<dist(p,longPool)):-1
}

type Phase='select'|'ready'|'swimming'|'result'|'free'
export type Stroke='perfect'|'good'|'early'|'late'|''
export class SwimMeet {
  phase:Phase='select'
  free?:FreeSwim
  paused=false
  sideView=false
  held=false
  elapsed=0
  resultTime=0
  countdown=0
  distance=0
  speed=0
  // One beat is a single hand entry. The period follows the swimmer,
  // so the pose and the target ring cannot drift on a slow device.
  beat=0
  flow=0
  strokes=0
  perfect=0
  chain=0
  longest=0
  feedback:Stroke=''
  flash=0
  paid=0
  record=false
  previous=0
  credited=false
  private consumed=0
  private checked=0
  private lastHit=-10
  private lastTap=-10
  constructor(public heat:Heat,private send:Dispatch){}
  get info(){return events[this.heat]}
  get pool(){return this.info.basin}
  get end(){return this.phase==='result'}
  get finished(){return this.distance>=this.pool.length}
  get rank(){return 1+this.info.rivals.filter((_,i)=>this.rival(i)>this.distance+1e-5||this.finished&&this.info.rivals[i]<this.elapsed).length}
  get period(){return (this.heat==='sprint'?.826:.906)-.171*this.flow}
  get sweet(){return this.beat>=1-this.info.window&&Math.abs(this.beat-Math.round(this.beat))<=this.info.window&&Math.round(this.beat)>this.consumed}
  get time(){return Math.round(this.elapsed*100)/100}
  get next(){return Math.max(1,this.consumed+1,Math.ceil(this.beat-this.info.window))-this.beat}
  private sound(name:'tap'|'start'|'swish'|'ring'|'success'|'fail'|'whistle',vol:number){
    this.send({type:'sfx',name,vol})
  }
  roam(at?:V2&{yaw:number}){
    if(this.phase!=='select')return
    this.phase='free';this.free=new FreeSwim(this.pool,this.send,at)
    this.sound('swish',.699)
  }
  start(){
    if(this.phase!=='select')return
    this.phase='ready';this.countdown=2.4
    this.sound('whistle',.42)
  }
  pause(on:boolean){
    this.paused=on&&this.phase!=='select'&&!this.end
  }
  // Closed form makes results independent of how often the view requests
  // a rival position. Smooth shared takeoff, then two distinct paces.
  rival(i:number){
    const {length}=this.pool,t=Math.min(this.info.rivals[i],this.elapsed)
    const start=this.heat==='sprint'?1.47:.674
    const glide=(s:number)=>start*(1-Math.exp(-2.201*s))
    return Math.min(length,glide(t)+(length-glide(this.info.rivals[i]))*t/this.info.rivals[i])
  }
  private stroke(){
    if(this.elapsed-this.lastTap<.184)return
    const n=Math.round(this.beat),off=this.beat-n
    if(n===this.consumed&&off<=this.info.window)return
    this.lastTap=this.elapsed
    this.flash=.35
    if(n>this.consumed&&Math.abs(off)<=this.info.window){
      const perfect=Math.abs(off)<this.info.window*.46
      this.consumed=n;this.lastHit=this.elapsed
      this.strokes++
      if(perfect)this.perfect++
      this.longest=Math.max(this.longest,++this.chain)
      this.flow=Math.min(1,this.flow+(perfect?.257:.151))
      this.feedback=perfect?'perfect':'good'
      this.sound(perfect&&this.chain%5===0?'ring':'swish',perfect?.39:.25)
    }else{
      this.flow=Math.max(0,this.flow-.204)
      this.chain=0
      this.feedback=off<0?'early':'late'
    }
  }
  step(dt:number,input:Controls){
    if(this.paused||dt<=0)return
    if(this.end){this.resultTime=Math.min(3,this.resultTime+dt);return}
    if(this.free){this.free.step(dt,input);return}
    this.held=input.brake
    if(this.phase==='select'){
      if(input.jump)this.start()
      return
    }
    if(this.phase==='ready'){
      const was=Math.ceil(this.countdown/.8)
      this.countdown-=dt
      if(this.countdown>1e-7){
        if(Math.ceil(this.countdown/.8)<was)this.sound('tap',.45)
        return
      }
      dt=Math.max(0,-this.countdown);this.countdown=0
      this.phase='swimming'
      this.speed=this.heat==='sprint'?4.25:2.972
      this.sound('start',.63)
    }
    const {limit,window,launch}=this.info
    dt=Math.min(dt,limit-this.elapsed)
    const next=this.elapsed+dt
    this.flash=Math.max(0,this.flash-dt)
    if(this.elapsed<launch&&next>=launch)this.sound('swish',.58)
    if(this.elapsed>=launch&&input.jump)this.stroke()
    if(next>launch){
      this.beat+=Math.min(dt,next-launch)/this.period
      const passed=Math.floor(this.beat-window)
      if(passed>this.checked){
        this.checked=passed
        if(this.consumed<passed){this.chain=0;this.flow*=.611}
      }
      this.flow=Math.max(0,this.flow-.085*dt)
    }
    // Holding the stroke key gives a steady accessible pace. Tapping in
    // time can overtake both rivals. Repeated off-beat taps drain flow.
    const active=input.brake||next-this.lastHit<1.151
    const target=next<launch?1.856:active?1.367+(maxSpeed-1.367)*this.flow:0
    const old=this.speed
    this.speed=lerp(old,target,1-Math.exp(-(next<launch?1.077:2.875)*dt))
    const travel=(old+this.speed)*.5*dt,remaining=this.pool.length-this.distance
    if(travel>=remaining){
      this.elapsed+=dt*remaining/travel
      this.distance=this.pool.length
      this.phase='result';this.sound('success',.691)
    }else{
      this.distance+=travel;this.elapsed=next
      if(next>=limit){this.phase='result';this.sound('fail',.51)}
    }
  }
  credit(times:SwimTimes){
    if(!this.finished||this.credited)return 0
    this.credited=true
    this.previous=times[this.heat]
    this.record=!this.previous||this.time<this.previous
    if(this.record)times[this.heat]=this.time
    this.paid=(this.heat==='sprint'?48:20)+(this.rank===1?32:0)+(this.record?45:0)
    return this.paid
  }
}
