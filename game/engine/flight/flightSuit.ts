import {CannonMouse} from './cannonMouse'
import {ShoulderRack} from './microMissiles'
import {FlightCall,type CallKind,type Difficulty} from './flightCall'

const clamp=(v:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v))
const ease=(a:number,b:number,rate:number,dt:number)=>a+(b-a)*(1-Math.exp(-rate*dt))
const turn=(a:number,b:number,rate:number,dt:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*(1-Math.exp(-rate*dt))

export type FlightOptions={hotkey:'8'|'F7'|'F9',animation:boolean,effects:boolean,volume:number}
export type FlightInput={
  x:number,forward:number,yaw:number,pitch:number,fast:boolean,brake:boolean,jump:boolean,aim:boolean,
  release:boolean,look:boolean,chest:boolean,chestRelease:boolean
}
export type FlightPlayer=Point&{
  vx:number,vy:number,vz:number,yaw:number,speed:number,steer:number,lean:number,tilt:number,
  grounded:boolean,gliding:boolean,boosting:boolean,
  air?:number,airStart?:{x:number,z:number},action?:string,motion?:number
}
export type FlightSound='impact'
export type FlightHost={
  readonly p:FlightPlayer
  readonly world:{
    hit(x:number,z:number,r:number,y:number,head:number):unknown
    ceiling(x:number,z:number,from:number,to:number):number
  }
  readonly park?:{charge:number}
  unavailableHint?:string
  available():boolean
  blocked():boolean
  readonly landmarks?:readonly import('./flightRoute').Landmark[]
  supportsSite?(x:number,z:number):boolean
  groundY(x:number,z:number):number
  sfx(name:FlightSound,vol:number):void
  toast(title:string,comment:string):void
  send(event:{type:'shake',power:number}):void
}

type Phase='off'|'equip'|'ready'|'takeoff'|'fly'|'land'|'release'|'shed'|'fall'|'refit'
type Weapon='palm'|'chest'
type Point={x:number,y:number,z:number}
export type Beacon=Point&{radius:number,cool:number}
export type Impact=Point&{travel:number,kind:'ground'|'wall'|'beacon'|'miss'}
export const chestCooldownSeconds=2.4
export const flightCruiseSpeed=90/3.6
export const flightBoostSpeed=300/3.6
export const shedSeconds=.48
export const levelFraction=.24

// Simulation owns inputs, impulses and targets. The renderer supplies a camera
// ray only once per discharge, after the camera and the arm have been posed.
export class FlightSuit{
  phase:Phase='off'
  white=false
  cinematic=false
  progress=0
  height=0
  lift=0
  turbo=false
  fire=false
  chestFire=false
  readonly mouse=new CannonMouse()
  chestCooldown=0
  weapon:Weapon='palm'
  shotWeapon:Weapon='palm'
  boost=0
  charge=0
  aim=0
  shot=0
  hit=0
  power=0
  shotId=0
  hits=0
  landing=0
  targets:Beacon[]=[]
  private queued=false
  private ascent=0
  private held=false
  private refitTime=.85
  private cooldown=0
  private impact?:Impact
  readonly missiles:ShoulderRack
  constructor(private game:FlightHost,private settings?:FlightOptions){this.missiles=new ShoulderRack(game)}
  toggleMissileAim(){
    if(!this.canShoot||!this.missiles.loaded)return
    if(this.mouse.palm||this.mouse.chest){
      this.mouse.clear()
      this.held=false
      this.charge=0
    }
    this.missiles.toggleAim()
  }
  salvo(){if(this.canShoot)this.missiles.trigger(this)}
  private shake(power:number){
    if(this.settings?.effects!==false)this.game.send({type:'shake',power})
  }
  get active(){return this.phase!=='off'}
  private get piloting(){return this.phase==='fly'||this.phase==='ready'||this.phase==='takeoff'}
  get canShoot(){return this.piloting&&!this.call?.failed}
  get falling(){return this.phase==='shed'||this.phase==='fall'}
  get recovering(){return this.phase==='refit'}
  get fit(){
    if(this.phase==='equip'||this.recovering)return this.progress
    // Give the shell time to turn upright before revealing the standing
    // pilot. The same coverage drives both masks and an interrupted recall.
    if(this.phase==='shed')return 1-clamp((this.progress-levelFraction)/(1-levelFraction))
    if(this.phase==='release')return 1-this.progress
    return this.active&&this.phase!=='fall'?1:0
  }
  get airborne(){return this.phase==='takeoff'||this.phase==='fly'||this.falling||this.recovering}
  get available(){return !this.active&&this.game.available()}
  private enter(next:Phase){
    this.phase=next;this.progress=0
    if(!this.canShoot)this.missiles.clear(next==='off')
  }
  cancelInput(){
    this.missiles.cancelAim()
    this.mouse.clear()
    this.fire=this.chestFire=this.held=this.turbo=this.queued=false
    this.lift=this.ascent=this.charge=0
  }
  reset(){
    if(this.airborne)this.game.p.gliding=this.game.p.boosting=false
    this.enter('off');this.cancelInput()
    this.aim=this.boost=this.height=this.landing=this.shot=this.hit=this.cooldown=0
    this.chestCooldown=this.power=0
    this.weapon=this.shotWeapon='palm'
    this.impact=undefined
    this.call=undefined
    this.targets=[]
  }
  toggle(){
    const g=this.game,p=g.p
    if(this.phase==='off'){
      if(!this.available){g.toast('凌霄 · 暂不可用',g.unavailableHint??'请结束活动，在步行漫游时穿甲');return}
      // A wall immediately in front of the pilot can block the reverse
      // angle. Keep the normal collision-aware follow camera in tight spaces.
      if(this.cinematic){
        for(let d=.35;d<=2.5;d+=.3){
          if(g.world.hit(p.x+Math.sin(p.yaw)*d,p.z-Math.cos(p.yaw)*d,.18,p.y+.81,.76)){
            this.cinematic=false
            break
          }
        }
      }
      this.enter('equip')
      if(this.settings?.animation===false)this.progress=1
      if('action' in p)p.action='none'
      if('motion' in p)p.motion=0
      if(g.park)g.park.charge=0
    }else if(this.phase==='equip'){
      this.queued=true
      if(this.cinematic)this.progress=1
    }else if(this.phase==='ready')this.launch()
    else if(this.phase==='fly'||this.phase==='takeoff'){
      // Keep ownership of flight physics, including collisions and roof
      // detection, until touchdown or a mid-air recall.
      this.call?.interrupt()
      this.enter('shed');this.cancelInput()
      p.boosting=false
      this.boost=this.shot=this.aim=this.hit=0
      this.impact=undefined
      p.steer=p.lean=0
    }
  }
  rearm(){
    const p=this.game.p
    if(!this.falling||p.grounded)return
    // Reverse immediately from the current coverage, even halfway through
    // shedding. Lock the horizontal position, then brake before ignition.
    const fitted=this.fit
    this.cancelInput()
    this.refitTime=.35+.5*clamp(this.height/5)
    this.enter('refit')
    this.progress=fitted
    p.vx=p.vz=p.speed=p.steer=p.lean=0
    p.vy=Math.min(0,p.vy)
    this.shake(.048)
  }
  // A separate ground exit also works in enclosed spaces.
  unequip(){
    if(this.phase!=='ready')return
    this.cancelInput();this.enter('release')
  }
  private launch(){
    const g=this.game,p=g.p
    this.queued=false
    if(!p.grounded)return
    if(g.world.ceiling(p.x,p.z,p.y+1.6,p.y+5)<Infinity){
      g.toast('上方空间不足','到室外起飞，或按 G 卸甲');return
    }
    this.enter('takeoff')
    p.grounded=false;p.gliding=true
    if('air' in p)p.air=0
    if('airStart' in p)p.airStart={x:p.x,z:p.z}
    p.vy=5;p.vx=p.vz=0
    this.shake(.12)
  }
  get position(){return this.game.p}
  call?:FlightCall
  dispatch(kind?:CallKind,difficulty:Difficulty='easy'){
    if(this.phase!=='equip'&&this.phase!=='ready'&&this.phase!=='fly')return false
    const yaw=this.phase==='equip'?this.game.p.yaw:this.missiles.heading*Math.PI/180
    const call=kind&&FlightCall.plan(this.game,kind,yaw,difficulty)
    if(kind&&!call)return false
    this.cancelInput()
    this.missiles.clear()
    this.shot=0
    this.call=call
    if(call)this.targets=call.targets
    else this.markRange(yaw)
    return true
  }
  private markRange(yaw:number){
    const p=this.game.p,s=Math.sin(yaw),c=Math.cos(yaw)
    this.targets=[[10,.88,1.12,.9],[22,-6,11.6,1.6],[31,9,14,1.9],[43,-2,19,2.3]].map(([d,side,alt,radius])=>({
      x:p.x+s*d+c*side,z:p.z-c*d+s*side,y:p.y+alt,radius,cool:0
    }))
  }
  strike(b:Beacon,weapon:Weapon|'missile'=this.shotWeapon){
    if(b.cool>0||!this.active)return
    if(this.call&&!this.call.hit(b,weapon,this.power,this.missiles.volley))return
    if(!this.call)b.cool=2.4
    this.hit=1;this.hits++
  }
  resolveShot(muzzle:Point,camera:Point,dir:Point):Impact{
    if(!this.shot)return {x:muzzle.x,y:muzzle.y,z:muzzle.z,travel:0,kind:'miss'}
    if(this.impact)return this.impact
    // Acquire along the crosshair, then trace from the actual emitter so a
    // third-person camera cannot shoot through cover. Only beacons score.
    let best:Beacon|undefined,reach=this.shotWeapon==='chest'?170:130
    for(const b of this.targets){
      if(b.cool>0)continue
      const x=b.x-camera.x,y=b.y-camera.y,z=b.z-camera.z
      const d=x*dir.x+y*dir.y+z*dir.z
      if(d>0&&d<reach&&Math.hypot(x-dir.x*d,y-dir.y*d,z-dir.z*d)<b.radius*1.15+.14){
        best=b;reach=d
      }
    }
    const end=best??{x:camera.x+dir.x*reach,y:camera.y+dir.y*reach,z:camera.z+dir.z*reach}
    const dx=end.x-muzzle.x,dy=end.y-muzzle.y,dz=end.z-muzzle.z
    const length=Math.hypot(dx,dy,dz)
    const blast=(travel:number)=>{
      const level=(this.shotWeapon==='chest'?1:.65)*(.65+.35*this.power)
      this.game.sfx('impact',level/(1+travel/58))
    }
    const contact=(travel:number)=>{
      const u=travel/length
      const x=muzzle.x+dx*u,y=muzzle.y+dy*u,z=muzzle.z+dz*u
      if(y<=this.game.groundY(x,z)+.03)return 'ground'
      if(this.game.world.hit(x,z,.091,y,.126))return 'wall'
      return null
    }
    for(let t=0;t<length;t+=.16){
      let lo=t,hi=Math.min(length,t+.16)
      const kind=contact(hi)
      if(!kind)continue
      // Resolve the surface to a centimetre so the flash stays above grade.
      for(let i=0;i<4;i++){
        const mid=(lo+hi)/2
        if(contact(mid))hi=mid
        else lo=mid
      }
      const u=hi/length
      blast(hi)
      return this.impact={x:muzzle.x+dx*u,y:muzzle.y+dy*u,z:muzzle.z+dz*u,travel:hi,kind}
    }
    if(best){this.strike(best);blast(length)}
    return this.impact={x:end.x,y:end.y,z:end.z,travel:length,kind:best?'beacon':'miss'}
  }
  control(input:FlightInput,dt:number):FlightInput{
    if(!this.active)return input
    const g=this.game,p=g.p
    if(g.blocked()){this.reset();return input}
    this.shot=Math.max(0,this.shot-dt*(this.shotWeapon==='chest'?1.7:2.9))
    this.hit=Math.max(0,this.hit-dt*1.8)
    this.cooldown=Math.max(0,this.cooldown-dt)
    this.chestCooldown=Math.max(0,this.chestCooldown-dt)
    this.missiles.tick(dt)
    for(const b of this.targets)b.cool=Math.max(0,b.cool-dt)
    const phase=this.phase
    if(phase==='equip'){
      this.queued ||= input.jump
      this.progress=this.settings?.animation===false?1:clamp(this.progress+dt/(this.cinematic?4.8:1.45))
      if(this.progress===1){
        this.enter('ready')
        if(!this.call)this.markRange(input.yaw)
        if(this.queued)this.launch()
      }
    }else if(phase==='ready'){
      if(input.jump||this.lift>0)this.launch()
    }else if(phase==='takeoff'){
      this.progress=clamp(this.progress+dt/.86)
      if(this.progress===1)this.enter('fly')
    }else if(phase==='shed'){
      this.progress=clamp(this.progress+dt/shedSeconds)
      if(this.progress===1)this.enter('fall')
    }else if(phase==='refit'){
      this.progress=clamp(this.progress+dt/this.refitTime)
      if(this.progress===1){
        this.enter('takeoff')
        p.vy=5
        this.shake(.16)
      }
    }else if(phase==='land'){
      this.progress=clamp(this.progress+dt/.72)
      this.landing=Math.sin(Math.PI*Math.sqrt(this.progress))
      if(this.progress===1){this.landing=0;this.enter('release')}
    }else if(phase==='release'){
      this.progress=this.settings?.animation===false?1:clamp(this.progress+dt/.94)
      if(this.progress===1)this.reset()
    }
    if(this.call&&(this.piloting||this.falling||this.recovering)){
      const boss=this.call.boss
      const hull=boss?.hull
      const lost=this.call.failed
      this.call.update(p,this.phase==='fly',dt,!this.piloting,this.charge)
      if(boss&&hull!==boss.hull){
        this.shake(.15)
        g.sfx('impact',.95)
      }
      if(!lost&&this.call.failed){
        this.cancelInput()
        this.missiles.clear()
        this.shot=0
        this.targets=[]
      }
      if(this.call.settled>=7)this.dispatch()
    }
    this.ascent=clamp(Number(input.brake)-Number(input.look)+this.lift,-1,1)
    const canShoot=this.canShoot
    if(input.chest||this.chestFire)this.mouse.latched=false
    const chest=input.chest||this.chestFire||this.mouse.chest,palm=input.aim||this.fire||this.mouse.palm
    // Keep the current trigger until release. A competing trigger never
    // inherits its charge, even when both buttons change on the same tick.
    if(canShoot&&!this.held){
      if(!this.chestCooldown&&(chest||input.chestRelease))this.weapon='chest'
      else if(palm||input.release)this.weapon='palm'
    }
    const heavy=this.weapon==='chest'
    const ready=canShoot&&(!heavy||!this.chestCooldown)
    const pressing=ready&&(heavy?chest:palm)
    if(pressing)this.charge=clamp(this.charge+dt/(heavy?1.25:.85))
    else{
      if(ready&&!this.cooldown&&(this.held||(heavy?input.chestRelease:input.release))){
        this.shotWeapon=this.weapon;this.impact=undefined
        this.power=this.charge;this.shot=1;this.shotId++;this.cooldown=heavy?.59:.21
        if(heavy)this.chestCooldown=chestCooldownSeconds
        this.shake(heavy?.11+this.power*.14:.03+this.power*.08)
      }
      this.charge=0
    }
    this.held=pressing
    this.aim=this.shot>.47?1:ease(this.aim,pressing?1:0,16,dt)
    if(this.aim>.1)p.yaw=turn(p.yaw,input.yaw,32,dt)
    const move=this.phase==='ready'||this.phase==='fly'
    return {...input,forward:move?input.forward:0,x:move?input.x:0,jump:false,look:false,aim:false,release:false,chest:false,chestRelease:false}
  }
  steer(p:FlightPlayer,c:FlightInput,dt:number){
    if(this.falling||this.recovering){
      p.boosting=false
      if(this.falling){
        // Keep a little forward momentum on separation. Both rigs integrate
        // this velocity against their own terrain and obstacle geometry.
        p.vx*=Math.exp(-2.7*dt);p.vz*=Math.exp(-2.7*dt)
        p.vy=Math.max(-24,p.vy-10.6*dt)
      }else{
        // Limit the first braking step to a fraction of remaining clearance,
        // even if G was pressed just above a roof on a slow frame.
        const clearance=Math.max(0,this.height-.12)
        p.vy=Math.max(p.vy*Math.exp(-9*dt),-clearance*Math.min(4,.75/Math.max(.001,dt)))
      }
      p.speed=Math.hypot(p.vx,p.vz)
      p.tilt=ease(p.tilt,0,9,dt)
      return
    }
    const flying=this.phase==='fly',launch=this.phase==='takeoff'
    const amount=Math.hypot(c.forward,c.x)
    const loaded=this.call?.carrying
    p.boosting=flying&&!loaded&&(c.fast||this.turbo)&&(amount>.01||this.ascent>0)
    this.boost=ease(this.boost,p.boosting?1:0,6,dt)
    const v=(loaded?13:p.boosting?flightBoostSpeed:flightCruiseSpeed)/Math.max(1,amount)
    const s=Math.sin(c.yaw),cs=Math.cos(c.yaw)
    const response=amount>.01?6:9
    p.vx=ease(p.vx,(c.forward*s+c.x*cs)*v,response,dt)
    p.vz=ease(p.vz,(c.x*s-c.forward*cs)*v,response,dt)
    if(flying&&amount>.01||this.aim>.05)p.yaw=turn(p.yaw,c.yaw,18,dt)
    p.steer=ease(p.steer,c.x,8,dt);p.lean=p.steer*.45
    const above=p.y-this.game.groundY(p.x,p.z)
    let rise=launch?14:this.ascent*(9+this.boost*9)
    if(loaded){
      rise=Math.max(rise,Math.min(9,(4.5-above)*3))
      if(this.call!.clearance>0&&amount>.01&&this.ascent>=0&&above<91)rise=Math.max(rise,5)
    }
    if(above>91)rise=Math.min(rise,Math.max(0,(96-above)*3))
    p.vy=ease(p.vy,rise,launch?11:9,dt)
    // Reserve the vertical component first so climbing at top speed still
    // gives the pilot full altitude control without exceeding 300 km/h.
    const horizontalLimit=Math.sqrt(Math.max(0,flightBoostSpeed**2-p.vy**2))
    p.speed=Math.hypot(p.vx,p.vz)
    if(p.speed>horizontalLimit){
      const scale=horizontalLimit/p.speed
      p.vx*=scale;p.vz*=scale;p.speed=horizontalLimit
    }
    if(loaded){
      // Hold short of walls with the full suspended load, even when the
      // pilot alone could clear a roof. Vertical controls remain available.
      const x=p.x+p.vx*dt,z=p.z+p.vz*dt,bottom=p.y+p.vy*dt-3.5
      if(bottom<this.game.groundY(x,z)||this.game.world.hit(x,z,1.35,bottom,3.55)){
        p.vx=p.vz=p.speed=0
        p.vy=Math.max(0,p.vy)
        if(amount>.01&&this.ascent>=0&&above<91)this.call!.clearance=.35
      }
    }
    p.tilt=ease(p.tilt,clamp(p.vy*.029,-.38,.38),7,dt)
  }
  afterDrive(){
    const p=this.game.p
    if(this.airborne&&p.grounded){
      p.vx=p.vy=p.vz=p.speed=this.boost=0;p.boosting=p.gliding=false
      if(this.falling){
        this.reset()
        this.shake(.105)
        return
      }
      if(this.call){
        this.call.interrupt()
        this.enter('ready');this.cancelInput()
        return
      }
      this.enter('land');this.cancelInput()
      this.shake(.17)
    }
  }
}
