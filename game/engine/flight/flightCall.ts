import type {Beacon,FlightHost,FlightPlayer} from './flightSuit'
import {distance,droneCount,patrolRadius,sitesFor,waves,type Site} from './flightRoute'
import {Falcon,type WeaponHit} from './falcon'

export type CallKind='cargo'|'relay'|'intercept'
// Seconds of active play. The cargo budget includes three speed-limited legs.
export const timeLimits:Record<CallKind,number>={cargo:240,relay:120,intercept:270}
export class FlightCall{
  static plan(host:FlightHost,kind:CallKind,yaw:number){
    // A valid first leg can leave no room for the last one on narrow campuses.
    // Change only the heading preference. Keep every clearance and distance check.
    for(const turn of [0,Math.PI/2,Math.PI]){
      const sites=sitesFor(host,kind,yaw+turn)
      if(sites)return new FlightCall(kind,sites,host)
    }
    return undefined
  }
  readonly total:number
  readonly legs:number[]
  readonly targets:Beacon[]=[]
  elapsed=0
  paused=false
  done=0
  hold=0
  carrying=false
  clearance=0
  settled=0
  wave=1
  boss?:Falcon
  private patrolTime=0
  private constructor(readonly kind:CallKind,readonly sites:Site[],private host:FlightHost){
    this.legs=sites.map((s,i)=>distance(s,sites[i-1]??host.p))
    this.total=kind==='intercept'?droneCount+1:kind==='cargo'?sites.length/2:sites.length
    if(kind==='intercept')this.deploy()
  }
  private deploy(){
    if(this.wave>waves.length){
      this.boss=new Falcon(this.station!,this.host)
      this.targets.splice(0,this.targets.length,this.boss)
      return
    }
    const squad=Array.from({length:waves[this.wave-1]},()=>({...this.station!,radius:1.9,cool:0}))
    this.targets.splice(0,this.targets.length,...squad)
    this.patrolTime=0
    this.patrol()
  }
  private patrol(){
    const origin=this.station!
    const t=this.patrolTime
    // Keep a staggered formation. Each wave has a different speed and direction.
    const speed=(this.wave===2?-1:1)*(.18+.085*this.wave)
    for(let i=0;i<this.targets.length;i++){
      const b=this.targets[i]
      if(b.cool)continue
      const a=t*speed+i*2*Math.PI/this.targets.length+this.wave
      const r=patrolRadius+2.6*Math.sin(2*a+t*.28)
      b.x=origin.x+Math.cos(a)*r
      b.z=origin.z+Math.sin(a)*r
      b.y=origin.y+5*Math.sin(2*a+i+t*.42)
    }
  }
  get finished(){return this.done===this.total}
  get remaining(){return Math.max(0,timeLimits[this.kind]-this.elapsed)}
  get timedOut(){return !this.finished&&this.remaining===0}
  get failed(){return this.timedOut||this.boss?.hull===0}
  get ended(){return this.finished||this.failed}
  get showResult(){return this.ended&&this.settled<5&&!(this.finished&&this.boss&&this.settled<.65)}
  get index(){return this.kind==='intercept'?this.wave-1:this.kind==='relay'?this.done:2*this.done+Number(this.carrying)}
  get station():Site|undefined{return this.sites[this.index]}
  get goal():Site|undefined{
    if(this.ended)return
    if(this.kind==='intercept')return this.targets.find(t=>!t.cool)
    return this.station
  }
  get distanceLimit(){return this.kind==='cargo'?5:6}
  get seconds(){return this.kind==='cargo'?.95:1.65}
  hit(target:Beacon,weapon:WeaponHit='palm',power=0,volley=0){
    if(this.kind!=='intercept'||this.paused||this.ended||!this.targets.includes(target)||target.cool)return false
    if(this.boss){
      if(!this.boss.hit(weapon,power,volley))return false
      if(!this.boss.hp)this.done++
      return true
    }
    target.cool=Infinity
    this.done++
    if(!this.finished&&this.targets.every(t=>t.cool)){
      this.wave++
      this.deploy()
    }
    return true
  }
  interrupt(){
    this.hold=0
    this.carrying=false
    this.clearance=0
  }
  update(p:FlightPlayer,flying:boolean,dt:number,transition=false){
    if(this.paused)return
    if(this.ended){this.settled+=dt;return}
    this.elapsed=Math.min(this.elapsed+dt,timeLimits[this.kind])
    if(this.timedOut){
      this.interrupt()
      this.targets.length=0
      return
    }
    if(transition)return
    this.clearance=Math.max(0,this.clearance-dt)
    if(this.kind==='intercept'){
      if(this.boss){this.boss.update(p,dt);return}
      this.patrolTime+=dt
      this.patrol()
      return
    }
    const goal=this.goal!
    const height=p.y-goal.y
    const level=this.kind==='cargo'?height>=4&&height<=19:Math.abs(height)<=5
    if(!flying||!level||distance(p,goal)>this.distanceLimit||Math.hypot(p.vx,p.vy,p.vz)>5.5){
      this.hold=0
      return
    }
    this.hold=Math.min(1,this.hold+dt/this.seconds)
    if(this.hold<1)return
    this.hold=0
    if(this.kind==='cargo'){
      this.clearance=0
      this.carrying=!this.carrying
      if(this.carrying)return
    }
    this.done++
  }
}
