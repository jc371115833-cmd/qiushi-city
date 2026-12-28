import {abs,sin,cos,PI,TAU,max,min,hypot,clamp,move,dist,heading,rng,xy,wrap,type V2} from '../math'
import type {Controls,Dispatch,Player,SolidProp,Plane} from '../state'
import {Campus} from '../world/campus'
import {groundY,grade} from '../world/relief'
import {radiusOf,speedOf} from './motion'
import {LIMIT} from '../world/places'
import {northGoal,homeBall,ballRadius,keeperU,pitch,onField,fieldAt,crossedGoal} from '../world/sports/athletics'
import {yardProps} from '../activities/delivery/freight'

export class Playground{
  things:SolidProp[]=[]
  planes:Plane[]=[]
  ball:SolidProp
  keeperV=0
  get keeper(){return fieldAt(keeperU,this.keeperV)}
  cooldown=0
  charge=0
  random=rng(156)
  private add(kind:SolidProp['kind'],x:number,z:number,course=false){
    const radius=kind==='ball'?ballRadius:kind==='box'?.44:kind==='bin'?.45:kind==='cone'?.25:.92
    const s:SolidProp={x,y:0,z,kind,vx:0,vy:0,vz:0,home:xy(x,z),rot:0,yaw:this.random()*TAU,spin:0,radius,hit:0,knocked:false,course}
    this.things.push(s)
    return s
  }
  constructor(private world:Campus){
    this.ball=this.add('ball',homeBall.x,homeBall.z)
    for(let i=0;i<10;i++){
      const z=-254-10*i
      // Two short slalom lines on the real south carriageway.
      const x=-24.9+(i*.344)+(i%2?1.24:-1.24)
      this.add('cone',x,z,true)
      this.add('cone',x+(i%2?-1.6:1.6),z-.45,true)
    }
    for(const [x,z,a,n] of [[5,-9,0,4],[-6,-9,0,4],[22,-64,1,4],[28,-122,0,3],[89,-120,1,6],
      [-18,-129,1,3],[20,-178,1,5],[242,-242,0,5],[468,-102,1,9],[308,-126,1,4],[42,-379,0,6],
      [-61,-247,0,4],[299,-349,1,5],[42,-6,0,5],[270,-127,0,6]]){
      for(let i=0;i<n;i++){
        const pt=world.clearSpot(x+(a?0:1)*i*Math.sign(x)*1.43,z-i*1.43*a,.37)
        this.add('cone',pt.x,pt.z)
      }
    }
    for(const [x,z] of [[-23,-27],[28,-54],[109,-122],[362,-238],[459,-200],[473,-270],
      [264,-332],[94,-245],[-28,-189],[-31,-420],[29.36,-584.8],[40,-401],[19,11],[544,-66],
      [269,-226.9],[414,-130],[110,-221.3],[191,-121],[-254,-181]]){
      for(let i=0;i<4;i++){
        const pt=world.clearSpot(x+(i%2)*.99,z+Math.floor(i/2)*.99,.51)
        this.add(i===3?'bin':'box',pt.x,pt.z)
      }
    }
    for(const [x,z] of [[-264,-224],[287,-245],[-369,-388],[446,-271],[4,-71],[-6,-70],
      [27,-263],[451,-376],[127,-119],[-97,-242],[222,-243],[34,29],[-14.164,7.239]])this.add('barrier',x,z)
    for(const t of yardProps)this.add(t.kind,t.x,t.z).yaw=.014
  }
  reset(thing:SolidProp,x=thing.home.x,z=thing.home.z){
    Object.assign(thing,{x,z,y:0,rot:0,spin:0,hit:0,knocked:false,vx:0,vy:0,vz:0})
  }
  startCourse(){for(const t of this.things)if(t.course)this.reset(t)}
  shockwave(p:Player,onHit:(s:SolidProp,speed:number,plane:boolean)=>void){
    for(const s of this.things){
      const d=dist(s,p)
      if(d>12.5||s.hit||s.lifted||abs(groundY(s.x,s.z)+s.y-p.y)>2.3)continue
      let blocked=false
      const angle=heading(p,s)
      for(let i=.45;i<d;i+=.82){
        const spot=move(p,angle,i)
        if(this.world.hit(spot.x,spot.z,.19,p.y+.3,.37,false)){blocked=true;break}
      }
      if(blocked)continue
      const intensity=16-d*.68
      s.vx=sin(angle)*intensity;s.vz=-cos(angle)*intensity;s.vy=3.8+intensity*.24
      s.spin=17;s.yaw=angle;s.hit=.53
      if(s.kind!=='ball')onHit(s,intensity,false)
      s.knocked=true
    }
  }
  nearBall(p:V2){return dist(p,this.ball)<3.7}
  kick(p:Player,c:Controls,degree:number,match:boolean,send:Dispatch,fan=false){
    if(this.cooldown>0)return
    const b=this.ball
    if(this.nearBall(p)&&p.y-groundY(b.x,b.z)<1.7){
      let yaw=c.yaw
      const target=heading(b,northGoal)
      if(match&&abs(wrap(target-yaw))<.38)yaw+=wrap(target-yaw)*.47
      const force=18.1+degree*12
      b.vx=sin(yaw)*force;b.vz=-cos(yaw)*force;b.vy=3.1+degree*4.4
      b.y=max(.12,b.y)
      b.spin=21;b.yaw=yaw;b.hit=.43
      p.action='throw';p.motion=.45;this.cooldown=.36
      send({type:'fx',kind:'dust',x:b.x,y:groundY(b.x,b.z)+.2,z:b.z,size:1})
      send({type:'sfx',name:'kick',vol:.91})
    }else if(!p.ride&&!p.gliding){
      p.yaw=c.yaw;p.action='throw';p.motion=.65;this.cooldown=.47
      const a=move(p,c.yaw,.91),v=19.5+degree*17
      for(let i=fan?-2:0;i<=(fan?2:0);i++){
        const angle=c.yaw+i*.142
        this.planes.push({...a,y:p.y+1.55,vx:sin(angle)*v,vy:3.46+clamp(-c.pitch*6,-3,6)+degree*2.6-.133*abs(i),vz:-cos(angle)*v,life:6.5,hit:false})
      }
      send({type:'sfx',name:'shoot',vol:.71})
    }
  }
  update(p:Player,c:Controls,dt:number,match:boolean,time:number,send:Dispatch,onHit:(s:SolidProp,fast:number,plane:boolean)=>void,fan=false){
    const speed=speedOf(p)
    this.cooldown=max(0,this.cooldown-dt)
    if(c.aim)this.charge=min(1,this.charge+dt*1.31)
    if(c.release){this.kick(p,c,this.charge,match,send,fan);this.charge=0}
    else if(!c.aim)this.charge=0
    this.keeperV=sin(time*1.84)*2.636
    for(const f of this.planes){
      f.life-=dt
      const angle=.18*sin(f.life*3.38)*dt,dx=f.vx
      f.vx=(cos(angle)*f.vx+sin(angle)*f.vz)*(1-.16*dt)
      f.vz=(cos(angle)*f.vz-sin(angle)*dx)*(1-.16*dt)
      f.vy=max(-2.6,f.vy-dt*(f.vy>0?5.71:1.59))
      f.x+=f.vx*dt;f.z+=f.vz*dt;f.y+=f.vy*dt
      if(f.y<groundY(f.x,f.z)+.18||this.world.hit(f.x,f.z,.1,f.y,.1)){
        f.life=0;send({type:'fx',kind:'paper',x:f.x,y:f.y,z:f.z,size:1})
      }
    }
    this.planes=this.planes.filter(f=>f.life>0)
    const radius=radiusOf(p),prior={x:this.ball.x,z:this.ball.z},h0=this.ball.y
    for(const s of this.things){
      if(s.lifted)continue
      if(s.hit>0)s.hit=max(0,s.hit-dt)
      const ball=s.kind==='ball',rest=s.y<=0&&abs(s.vx)+abs(s.vz)+abs(s.vy)<.033&&s.spin===0
      if(ball&&match&&p.ride)continue
      const base=groundY(s.x,s.z),alt=base+s.y
      let d=dist(p,s),air=p.y>alt+(ball?.94:s.kind==='cone'?.72:1.25)
      let impact=0,fx=0,fz=0,plane=false
      if(!s.hit&&d<s.radius+radius+.21&&!air&&speed>.75&&alt<p.y+1.88){
        impact=clamp(speed*(p.ride?1.22:1),2.61,24)
        fx=.42*(s.x-p.x)/(d||1)+.75*p.vx/speed
        fz=.42*(s.z-p.z)/(d||1)+.75*p.vz/speed
        if(ball&&match){impact=min(4,impact);fx=p.vx/speed;fz=p.vz/speed}
      }
      if(!s.hit)for(const f of this.planes){
        if(!f.hit&&dist(f,s)<s.radius+.42&&f.y<alt+1.7){
          const v=hypot(f.vx,f.vz)
          impact=v*.68;fx=f.vx/v;fz=f.vz/v;f.hit=true;f.life=0;plane=true;break
        }
      }
      if(impact>0){
        const force=ball?impact*1.01:impact*(s.kind==='cone'?1.08:.78)
        s.vx=fx*force;s.vz=fz*force;s.vy=ball?min(force*.26,5):2.04+min(6,impact*.34)
        s.yaw=Math.atan2(fx,fz);s.spin=impact*1.23;s.hit=.48
        if(!ball)onHit(s,impact,plane)
        s.knocked=true
        if(impact>1.86)send({type:'sfx',name:ball?'kick':'pop',vol:clamp(impact*.057,.21,.7)})
      }else if(rest)continue
      s.x+=s.vx*dt;s.z+=s.vz*dt
      const ground=groundY(s.x,s.z)
      s.y+=s.vy*dt+(s.y>0||s.vy>.12?base-ground:0)
      s.vy-=(ball?12.8:16)*dt
      if(s.y<=0){
        s.y=0;s.vy=s.vy<-.88?-s.vy*(ball?.55:.28):0
        if(ball){
          s.vx-=dt*9.81*Math.sin(grade(s.x,s.z,Math.PI/2))
          s.vz+=dt*9.81*Math.sin(grade(s.x,s.z,0))
        }
        const damp=Math.exp(-dt*(ball?1.12:4.16))
        s.vx*=damp;s.vz*=damp
        if(!ball)s.spin=0
        else s.spin=hypot(s.vx,s.vz)/s.radius
        if(s.spin<.06)s.spin=0
        if(!ball&&s.knocked)s.rot=PI*.5
      }
      s.rot+=s.spin*dt
      const collision=this.world.hit(s.x,s.z,s.radius,s.y+ground,s.radius*2)
      if(collision){
        const dot=collision.nx*s.vx+collision.nz*s.vz
        if(dot<0){
          s.vx-=collision.nx*dot*1.5;s.vz-=collision.nz*dot*1.5
        }
        s.x+=collision.nx*collision.d;s.z+=collision.nz*collision.d
      }
      if(!ball&&(dist(p,s)>102&&s.knocked&&!s.course||s.x<LIMIT.left||s.x>LIMIT.right||s.z<LIMIT.back||s.z>LIMIT.front))this.reset(s)
    }
    const b=this.ball
    const {u,v}=onField(b.x,b.z)
    if(match&&abs(u-keeperU)<1.124&&abs(v-this.keeperV)<1.159&&b.y<1.927&&b.vx>0){
      b.vx*=-.76;b.vz+=(this.random()-.5)*8
      send({type:'sfx',name:'pop',vol:.98})
      send({type:'bubble',...this.keeper,y:3,text:'纸箱也有梦想！'})
      return 'save'
    }
    const result=crossedGoal(prior,h0,b,b.y,match)
    if(result)return result
    if(!match&&(dist(b,b.home)>99||abs(u)>pitch.half+7))this.reset(b)
    if(match&&(u< -5||u>pitch.half+4||abs(v)>23))return 'out'
    return null
  }
}
