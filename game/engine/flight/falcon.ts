import {patrolRadius,type Site} from './flightRoute'
import type {Beacon,FlightHost,FlightPlayer} from './flightSuit'
import {StormWeapons,stormMax,stormMissileChance,trialDamage} from './storm'

export type WeaponHit='palm'|'chest'|'missile'
type Stage='patrol'|'tracking'|'fixed'|'beam'|'vent'
export const hullMax=100
export const falconMax=600
const reach=184
const beamRadius=3.2

// The command aircraft stays inside the same checked annulus as the scouts.
// World time, not render frames, governs the tell, the snapshot and the hit.
export class Falcon implements Beacon{
  readonly radius:number
  readonly storm?:StormWeapons
  x=0
  y=0
  z=0
  cool=0
  hp=falconMax
  hull=hullMax
  stage:Stage='patrol'
  remaining=1.6
  readonly aim={x:0,y:0,z:0}
  private angle=0
  private direction=1
  private dodgeTime=0
  private dashDuration=.39
  private reacted=false
  private dodgeStart=0
  private dodgeLock=0
  private evadeNext=true
  private lastVolley=-1
  decoy=0
  hurt=0
  flash=0
  damage=0
  shots=0
  engaged=false
  constructor(private site:Site,private host:FlightHost,trial=false){
    this.radius=trial?3.55:4.35
    if(trial){
      this.storm=new StormWeapons()
      this.hp=stormMax
    }
    this.move()
  }
  get fierce(){return this.storm?this.storm.form>0:this.hp<=falconMax/2}
  get vulnerable(){return this.stage==='vent'}
  get dodging(){return this.dodgeTime>0}
  get charging(){return this.stage==='tracking'||this.stage==='fixed'}
  get warning(){return this.stage==='tracking'?this.remaining+(this.storm?.lockTime??.8):this.stage==='fixed'?this.remaining:0}
  private move(){
    this.x=this.site.x+patrolRadius*Math.sin(this.angle)
    this.z=this.site.z+patrolRadius*Math.cos(this.angle)
    this.y=this.site.y+4*Math.sin(2*this.angle)
  }
  private dodge(){
    this.dodgeTime=this.dashDuration=this.storm?.dashSeconds??.39
    this.dodgeStart=this.angle
    this.dodgeLock=this.storm ? .53 : 1.1
    this.direction*=-1
  }
  // One roll per *volley*, never per frame or per missile. A successful
  // countermeasure leaves both missiles following the old coordinates.
  evade(random=Math.random){
    if(this.storm){
      // Decoys stay online even while cooling. One roll covers both tubes.
      if(!this.hp||!this.hull||random()<stormMissileChance)return false
      this.decoy=1.15
      if(!this.dodging&&(this.stage==='patrol'||this.stage==='tracking'))this.dodge()
      return true
    }
    if(!this.hp||!this.hull||this.stage!=='patrol'&&this.stage!=='tracking'||this.dodgeLock>0)return false
    if(random()>=(this.fierce?.62:.42))return false
    this.decoy=1.15
    this.dodge()
    return true
  }
  hit(weapon:WeaponHit,power:number,volley:number){
    if(!this.hp||!this.hull)return false
    if(weapon==='missile'){
      if(this.lastVolley===volley)return false
      this.lastVolley=volley
    }
    const base=this.storm?trialDamage(weapon,power):weapon==='missile'?100:weapon==='chest'?60+70*power:11+33*power
    this.damage=Math.min(this.hp,Math.round(base*(this.vulnerable?1.5:1)))
    this.hp-=this.damage
    if(this.storm)this.storm.form=this.hp>1000?0:this.hp>500?1:2
    this.flash=.48
    if(!this.hp)this.cool=Infinity
    return true
  }
  private target(p:FlightPlayer){
    this.storm?.track(p)
    this.aim.x=p.x
    this.aim.y=p.y+1
    this.aim.z=p.z
  }
  private fire(p:FlightPlayer){
    this.shots++
    if(this.storm&&this.storm.attack!=='lance'){
      if(this.storm.begin(this,p))this.storm.damagePilot(this)
      return
    }
    const dx=this.aim.x-this.x,dy=this.aim.y-this.y,dz=this.aim.z-this.z
    const len=Math.hypot(dx,dy,dz)||1
    const ux=dx/len,uy=dy/len,uz=dz/len
    const px=p.x-this.x,py=p.y+1-this.y,pz=p.z-this.z
    const depth=px*ux+py*uy+pz*uz
    const contact=depth>=0&&depth<=reach&&Math.hypot(px-depth*ux,py-depth*uy,pz-depth*uz)<=beamRadius
    let end=contact?depth:reach
    for(let i=.18;i<end;i+=.18){
      const x=this.x+i*ux,y=this.y+i*uy,z=this.z+i*uz
      if(y<=this.host.groundY(x,z)||this.host.world.hit(x,z,.1,y,.16)){end=i;break}
    }
    this.aim.x=this.x+ux*end
    this.aim.y=this.y+uy*end
    this.aim.z=this.z+uz*end
    if(contact&&end===depth){
      if(this.storm){this.storm.damagePilot(this);return}
      this.hull=Math.max(0,this.hull-(this.fierce?25:20))
      this.hurt=.56
    }
  }
  private enter(next:Stage,seconds:number){
    this.stage=next
    this.remaining=seconds
  }
  update(p:FlightPlayer,dt:number,charge=0){
    if(!this.hp||!this.hull)return
    this.flash=Math.max(0,this.flash-dt)
    this.hurt=Math.max(0,this.hurt-dt)
    this.decoy=Math.max(0,this.decoy-dt)
    this.dodgeLock=Math.max(0,this.dodgeLock-dt)
    const storm=this.storm
    if(storm&&this.stage==='beam'&&storm.attack==='pulse'){
      this.remaining=Math.max(0,this.remaining-dt)
      storm.pulse(this,p,this.host)
      if(!this.remaining)this.enter('vent',storm.vent)
      return
    }
    if(charge===0)this.reacted=false
    if(storm&&this.engaged&&charge>=.55&&!this.reacted&&!this.dodgeLock&&(this.stage==='patrol'||this.stage==='tracking')){
      this.reacted=true
      this.dodge()
    }
    const wasDodging=this.dodging
    if(wasDodging){
      this.dodgeTime=Math.max(0,this.dodgeTime-dt)
      const t=1-this.dodgeTime/this.dashDuration
      this.angle=this.dodgeStart+this.direction*1.08*t*t*(3-2*t)
    }else if(this.stage==='patrol'||this.stage==='tracking'){
      this.angle+=this.direction*dt*(storm?.closingSpeed??(this.fierce?.72:.55))
    }
    this.move()
    const range=Math.hypot(p.x-this.x,p.y+1-this.y,p.z-this.z)
    this.engaged=range<=reach
    if(this.stage==='patrol'&&!this.engaged)return
    this.remaining-=dt
    if(this.stage==='tracking')this.target(p)
    if(this.stage==='patrol'&&this.evadeNext&&!this.dodgeLock&&this.remaining<.82){
      this.dodge()
      this.evadeNext=false
    }
    if(this.remaining>0||this.dodging)return
    switch(this.stage){
      case 'patrol':
        storm?.start()
        this.target(p)
        this.enter('tracking',storm?.pursuit??(this.fierce?.85:1.25))
        break
      case 'tracking':
        this.enter('fixed',storm?.lockTime??.8)
        break
      case 'fixed':
        this.fire(p)
        this.enter('beam',storm?.duration??.22)
        break
      case 'beam':
        this.enter('vent',storm?.vent??(this.fierce?1.35:1.7))
        break
      case 'vent':
        this.evadeNext=true
        this.enter('patrol',storm?.patrol??(this.fierce?1.1:1.65))
    }
  }
}
