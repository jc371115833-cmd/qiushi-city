import type {Falcon,WeaponHit} from './falcon'
import type {FlightHost,FlightPlayer} from './flightSuit'

export const stormWaves=[3,4] as const
export const stormMax=1500
export const stormMissileChance=.3
export const guardMax=48
export const trialDamage=(weapon:WeaponHit,power:number)=>
  weapon==='missile'?115:Math.round(weapon==='chest'?8+157*power**2:3+69*power**2)

type Attack='lance'|'pulse'|'bolt'
const patterns:Attack[][]=[['lance','pulse'],['bolt','lance','pulse'],['pulse','bolt','lance','bolt']]
export const boltRadius=8
export const pulseWidth=2.8
export const pulseReach=190

// Damage, telegraphs and the HUD read one attack snapshot. Crossing a health
// threshold never shortens the warning or changes the shape of a pending shot.
export class StormWeapons{
  attack:Attack='lance'
  readonly bolts=Array.from({length:3},()=>({x:0,z:0}))
  private count=0
  private lastForm=-1
  private damage=0
  private spent=false
  private previousRange=0
  radius=0
  lockTime=.86
  duration=.23
  form=0
  get formNumber(){return this.form+1}
  get closingSpeed(){return [.94,1.25,1.54][this.form]}
  get dashSeconds(){return [.31,.26,.21][this.form]}
  get pursuit(){return [1.1,.93,.76][this.form]}
  get patrol(){return [1.4,1.08,.86][this.form]}
  get vent(){return [1.45,1.17,.94][this.form]}
  start(){
    if(this.lastForm!==this.form){
      this.lastForm=this.form
      this.count=0
    }
    const moves=patterns[this.form]
    this.attack=moves[this.count++%moves.length]
    this.lockTime=[.86,.76,.66][this.form]
    this.duration=this.attack==='pulse'?1.05:this.attack==='bolt'?.38:.23
    this.damage=[36,44,56][this.form]
    this.spent=false
    this.radius=0
  }
  track(p:FlightPlayer){
    // Strike the marked position and its flanks, leaving the other axis open.
    for(let i=0;i<3;i++){
      this.bolts[i].x=p.x+(i-1)*21
      this.bolts[i].z=p.z
    }
  }
  // The ordinary lance uses the same cover test as the previous commander.
  begin(b:Falcon,p:FlightPlayer){
    this.previousRange=Math.hypot(p.x-b.x,p.z-b.z)
    if(this.attack==='bolt')return this.bolts.some(t=>Math.hypot(p.x-t.x,p.z-t.z)<=boltRadius)
    return false
  }
  pulse(b:Falcon,p:FlightPlayer,host:FlightHost){
    const d=Math.hypot(p.x-b.x,p.z-b.z)
    const prev=this.radius
    this.radius=pulseReach*Math.min(1,1-b.remaining/this.duration)
    // Count a crossing even when the player and the ring move in one slow frame.
    const crossed=(this.previousRange-prev)*(d-this.radius)<=0
    this.previousRange=d
    if(!crossed||this.spent||Math.abs(p.y+1-b.aim.y)>pulseWidth)return
    for(let i=0;i<d;i+=.4){
      const x=b.x+(p.x-b.x)*i/d,z=b.z+(p.z-b.z)*i/d
      if(host.groundY(x,z)>=b.aim.y||host.world.hit(x,z,.12,b.aim.y,.18))return
    }
    this.damagePilot(b)
  }
  damagePilot(b:Falcon){
    if(this.spent)return
    this.spent=true
    b.hull=Math.max(0,b.hull-this.damage)
    b.hurt=.56
  }
}
