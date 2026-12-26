import {type V2,type V3,clamp,dist,abs,hypot,cos,sin,PI,move,heading,lerp,smooth,max,min} from './math'
import {padY} from './grades'
import {sites} from './survey'
import type {Controls,Dispatch,Sfx} from './state'

export const HOOPS_TARGET=13
const west=sites.basketball
export const COURTS=[
  ...Array.from({length:10},(_,i)=>({x:138+i%5*18.2,z:-276.2-Math.floor(i/5)*28})),
  ...Array.from({length:4},(_,i)=>({x:west.x+(i-1.5)*15.02,z:west.z-(i-1.5)*.51}))
]
export const HALF_COURTS=COURTS.flatMap(({x,z},i)=>[-1,1].map(side=>({x,z:z+12.11*side,side,id:i})))
export type Hoop=typeof HALF_COURTS[number]
export const MAIN_COURT=COURTS[2]
export const RIM=3.06
const radius=.121,ring=.235,rimWire=.012,floor=.064
const G=9.81
const releaseY=2.333
type Flight=V3&{vx:number,vy:number,vz:number}
export const SHOTS=[
  {name:'罚球线',value:2,d:4.25,u:0,power:.5,width:.087},
  {name:'侧翼中投',value:2,d:3.52,u:-3.31,power:.58,width:.079},
  {name:'左翼三分',value:3,d:5.53,u:-4.41,power:.756,width:.064},
  {name:'右侧底角',value:3,d:2.27,u:6.52,power:.641,width:.065},
  {name:'左侧底角',value:3,d:2.4,u:-6.53,power:.813,width:.059},
  {name:'弧顶三分',value:3,d:7.04,u:1.12,power:.711,width:.059},
  {name:'超远压哨',value:4,d:9.1,u:0,power:.894,width:.047}
]
export function nearCourt(p:V2){
  if(p.x<129||p.x>484||p.z< -445||p.z> -262)return -1
  const i=COURTS.findIndex(c=>abs(c.x-p.x)<=7.64&&abs(c.z-p.z)<=13.09)
  if(i<0)return -1
  return 2*i+Number(p.z>COURTS[i].z)
}
function dot(p:Flight,x:number,y:number,z:number,r:number,bounce:number){
  const n=hypot(x,y,z)
  if(n>r||n<1e-6)return false
  x/=n;y/=n;z/=n
  const d=r-n+.0001
  p.x+=x*d;p.y+=y*d;p.z+=z*d
  const speed=p.vx*x+p.vy*y+p.vz*z
  if(speed>=0)return false
  const impulse=(1+bounce)*speed
  p.vx-=impulse*x;p.vy-=impulse*y;p.vz-=impulse*z
  return speed<-.27
}
function mix(a:number,b:number,f:number){return lerp(a,b,smooth(f))}
export type HoopsPhase='ready'|'charge'|'launch'|'fly'|'next'|'done'

/** A rack of seven attempts. The player's release only sets the launch vector.
 *  A point requires a descending centre crossing through the physical hoop. */
export class Hoops {
  phase:HoopsPhase='ready'
  player={x:0,z:0,yaw:0}
  time=0
  elapsed=0
  index=0
  score=0
  results:number[]=[]
  meter=0
  points=0
  ball:Flight={x:0,y:0,z:0,vx:0,vy:0,vz:0}
  firstTouch=''
  feedback=''
  swish=0
  spin=0
  rebound=0
  paid=0
  record=false
  justUnlocked=false
  private lastCollision=-1
  private made=false
  constructor(public hoop:Hoop,private send:Dispatch){
    this.setShot()
  }
  get shot(){return SHOTS[this.index]}
  get end(){return this.phase==='done'}
  get waiting(){return this.phase==='ready'||this.phase==='charge'}
  get perfect(){return abs(this.meter-this.shot.power)<=this.shot.width}
  get distance(){return dist(this.player,this.hoop)}
  get effort(){return this.phase==='ready'?0:this.phase==='charge'?clamp(this.time*5):this.phase==='launch'?1:0}
  get extension(){return this.phase==='launch'?smooth(this.time/.18):this.phase==='fly'?1-smooth((this.time-.235)/.46):0}
  get reach(){
    const t=this.phase==='launch'?this.time:this.phase==='fly'?this.time+.18:-1
    return t>0&&t<.55?Math.sin(t/.55*PI)*.259:0
  }
  private change(phase:HoopsPhase){
    this.phase=phase;this.time=0
  }
  private sound(name:Sfx,vol=1){
    this.send({type:'sfx',name,vol})
  }
  private setShot(){
    const {u,d}=this.shot,h=this.hoop
    const x=h.x-h.side*u,z=h.z-h.side*d
    this.player={x,z,yaw:heading({x,z},h)}
    this.meter=0;this.made=false;this.points=0;this.rebound=0;this.swish=0
    this.spin=0;this.feedback='';this.firstTouch=''
    this.change('ready')
    this.hold()
  }
  private hold(){
    const k=this.extension,e=this.effort
    const p=move(this.player,this.player.yaw,lerp(.438-e*.056,.351,k),lerp(.032,.079,k))
    Object.assign(this.ball,p,{y:lerp(1.412+e*.128,releaseY-.222,k)+this.reach,vx:0,vy:0,vz:0})
  }
  private throw(){
    const {hoop:h,ball:b,shot:s}=this
    const relative=(this.meter-s.power)/s.width
    // Stable, symmetric target zone, with increasing power/azimuth penalties past the edge.
    const err=clamp(relative*.072+Math.sign(relative)*max(0,abs(relative)-1)**1.35*.078,-4.41,4.02)
    const landing=move(h,this.player.yaw,err,.19*err)
    const flight=1.009+this.distance*.053
    const origin=move(this.player,this.player.yaw,.351,.079)
    Object.assign(b,origin,{y:releaseY,vx:(landing.x-origin.x)/flight,vz:(landing.z-origin.z)/flight,
      vy:(RIM-releaseY+.5*G*flight**2)/flight})
    this.sound('swoosh',.58)
    this.change('fly')
  }
  private hit(kind:string,noise:Sfx,vol:number){
    if(!this.firstTouch)this.firstTouch=kind
    if(this.elapsed-this.lastCollision<.109)return
    this.lastCollision=this.elapsed
    this.sound(noise,vol)
  }
  private sink(){
    if(this.made||this.rebound>0)return
    this.made=true
    this.score+=this.shot.value;this.points=this.shot.value
    this.feedback=this.firstTouch==='打板'?'擦板进球':this.firstTouch?'弹框命中':'空心入网'
    this.swish=1
    this.sound('swish',.84);this.sound('collect',.62)
    this.send({type:'fx',x:this.hoop.x,z:this.hoop.z,y:RIM+padY(this.hoop.x,this.hoop.z),kind:'confetti',size:this.shot.value===4?1.45:.66})
  }
  private physical(dt:number){
    const h=this.hoop,b=this.ball,last=b.y
    b.vy-=G*dt*.5
    b.x+=b.vx*dt;b.z+=b.vz*dt;b.y+=b.vy*dt
    b.vy-=G*dt*.5
    this.spin+=dt*(this.made?6:14)
    const dx=b.x-h.x,dz=b.z-h.z,dy=b.y-RIM
    const planar=hypot(dx,dz)
    // Closest point on a torus centreline. Allows rattles and back-rim bounces.
    if(abs(dy)<radius+rimWire&&planar>1e-5&&planar<.39){
      const n=1-ring/planar
      if(dot(b,dx*n,dy,dz*n,radius+rimWire,.63))this.hit('碰圈','rim',.91)
    }
    // The board is a shallow box. Evaluate against the closest point including the edges.
    if(abs(dx)<1.1&&abs(dy-.435)<.71){
      const d=dz-h.side*.39
      if(dot(b,dx-clamp(dx,-.91,.91),b.y-clamp(b.y,2.96,4.04),d-clamp(d,-.038,.038),radius,.706)){
        this.hit('打板','bounce',.67)
      }
    }
    if(last>RIM&&b.y<=RIM&&b.vy<0&&dist(b,h)<ring-radius+.001)this.sink()
    if(this.made&&b.y<RIM&&b.y>RIM-.5){
      const f=Math.exp(-dt*28)
      b.vx=(b.vx-dx*dt*106)*f;b.vz=(b.vz-dz*dt*106)*f
      b.vy*=Math.exp(-dt*3.6)
    }
    if(b.y<floor+radius&&b.vy<0){
      b.y=floor+radius;b.vy*=-.748;b.vx*=.78;b.vz*=.78
      this.rebound++
      this.hit('落地','bounce',min(.72,b.vy*.11))
    }
  }
  cancelCharge(){
    if(this.phase==='charge'){this.meter=0;this.change('ready')}
  }
  step(dt:number,input:Controls){
    this.time+=dt;this.elapsed+=dt
    this.swish=max(0,this.swish-dt*2.75)
    if(this.phase==='done')return
    if(this.phase==='ready'&&input.aim){this.change('charge')}
    if(this.phase==='charge'){
      // The bar travels back down if held too long, so missed releases can be recovered.
      const cycle=(this.time/(this.index>4?.94:1.06))%2
      if(input.release||!input.aim){this.change('launch')}
      else this.meter=cycle<1?cycle:2-cycle
    }else if(this.phase==='ready'&&input.release){this.change('launch')}
    if(this.waiting||this.phase==='launch')this.hold()
    if(this.phase==='launch'&&this.time>=.18)this.throw()
    if(this.phase==='fly'||this.phase==='next'){
      const steps=Math.ceil(dt*240)
      for(let i=0;i<steps;i++)this.physical(dt/steps)
      if(this.phase==='fly'&&(this.rebound||this.time>3.52)){
        if(!this.made){
          this.feedback=this.meter<this.shot.power?'力道不足':'力道稍大'
          if(this.firstTouch==='碰圈'&&abs(this.meter-this.shot.power)<this.shot.width*1.8)this.feedback='弹框而出'
        }
        this.results.push(this.points)
        this.change('next')
      }
      if(this.phase==='next'&&this.time>.41){
        if(this.index+1===SHOTS.length){
          this.change('done');this.sound(this.score>=HOOPS_TARGET?'success':'whistle',.9)
        }else{this.index++;this.setShot();this.sound('bounce',.46)}
      }
    }
  }
}
