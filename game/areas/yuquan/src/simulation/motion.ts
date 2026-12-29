import type {Player,Controls,Ride,Dispatch} from '../state'
import {inShallows} from '../world/scenery/jadePond'
import {standFloor} from '../world/sports/stadium'
import {matRise} from '../world/sports/athletics'
import {vehicleSpecs} from './vehicleSpecs'
import {blocksLine} from '../world/streets/perimeter'
import {padY} from '../world/grades'
import {onGallery} from '../world/buildings/worksStair'
import {inFlights,laboratorySteps} from '../world/buildings/hillHalls'
import {inStudyApproach} from '../world/buildings/studyHalls'
import {groundY,grade,onWalk} from '../world/relief'
import {type Campus,rampGround} from '../world/campus'
import {rides} from '../content'
import {ease,turn,clamp,abs,hypot,min,max,sin,cos,move,dist} from '../math'
import {poolWalk} from '../world/sports/swimming'
import {landscapeFloor} from '../world/survey'
import {JUMP_PADS,LIMIT,gymFloor} from '../world/places'
import {shopFloor} from '../world/streets/service'
import {westSteps} from '../world/buildings/westLabs'
import {mathSteps} from '../world/buildings/mathCentre'
import {zhiSteps} from '../world/buildings/zhiquan'
import {gateSteps} from '../world/buildings/gateHalls'
import {labSteps} from '../world/buildings/researchCourt'
import {caoStairs} from '../world/buildings/cao'
import {managementSteps} from '../world/streets/south'
import {pingFloor} from '../world/sports/pingHall'
import {fourthSteps} from '../world/dining/fourth'
import {yStairs} from '../world/dining/yishan'
import {theatreFloor} from '../world/buildings/theatre'
import {scienceFloor} from '../world/buildings/scienceHall'
import {stairsY} from '../world/dining/dining'

export function startGlide(p:Player,height=0){
  p.ride=null;p.gliding=true;p.grounded=false
  p.y=max(height,p.y);p.vy=height>5?-.4:15
  p.vx=sin(p.yaw)*18;p.vz=-cos(p.yaw)*18;p.speed=18;p.air=0
  p.action='none';p.motion=0;p.airStart={x:p.x,z:p.z};p.steer=0;p.tilt=0;p.lean=0
}
export function stopPlayer(p:Player){
  p.vx=p.vy=p.vz=p.steer=p.lean=p.tilt=p.speed=p.motion=p.air=p.flip=0
  p.braking=p.boosting=p.gliding=p.sliding=false
  p.action='none';p.grounded=true;p.y=groundY(p.x,p.z);p.stuck=0
}
export const radiusOf=(p:Player)=>p.ride?max(.386,vehicleSpecs[p.ride.kind].width*.5):.32
export const speedOf=(p:Player)=>hypot(p.vx,p.vz)
export const parkedY=(r:Ride)=>r.deck??groundY(r.x,r.z)
export function ridePoint(p:Player,r:Ride){
  const l=vehicleSpecs[r.kind].length*.35
  const front=move(r,r.yaw,l),back=move(r,r.yaw,-l)
  return min(dist(p,r),dist(p,front),dist(p,back))
}
export function drive(p:Player,c:Controls,dt:number,world:Campus,send:Dispatch,moon:boolean,unlimited:boolean,wet=false,stunts=false,surge=false){
  const ride=p.ride,spec=ride?vehicleSpecs[ride.kind]:null,model=ride?rides[ride.kind]:null
  const prevBoost=p.boosting,oldSpeed=speedOf(p),lastX=p.x,lastZ=p.z
  const input=clamp(hypot(c.forward,c.x))
  let impact=0,land=0,groundTag='',edge=false,liftOff=false
  p.jumpLock=max(0,p.jumpLock-dt);p.padLock=max(0,p.padLock-dt)
  if(p.motion>0){p.motion-=dt;if(p.motion<=0)p.action='none'}
  if(p.action==='bench'&&(input>.1||c.jump)){p.action='none';p.motion=0}
  p.sliding=false;p.braking=false
  if(p.gliding){
    p.steer=ease(p.steer,c.x,6.9,dt)
    p.yaw+=p.steer*1.84*dt
    p.lean=ease(p.lean,p.steer*.61,6,dt)
    p.boosting=c.fast&&p.boost>1.5
    p.speed=ease(p.speed,18+3.5*c.forward+(p.boosting?7:0),2.8,dt)
    p.vy=ease(p.vy,(p.boosting?4.3:-2.68)-c.forward*4.65,2.4,dt)
    if(p.y>groundY(p.x,p.z)+83)p.vy=min(-.25,p.vy)
    p.tilt=ease(p.tilt,p.vy*.049,7,dt)
    p.vx=sin(p.yaw)*p.speed;p.vz=-cos(p.yaw)*p.speed
    p.boost=clamp(p.boost+(p.boosting?-25:c.forward<-.1?-2:6)*dt,0,100)
    if(c.forward<-.1&&p.boost<=0)p.vy-=dt*9
  }else if(ride&&model&&spec){
    const board=ride.kind==='board',fork=ride.kind==='fork',slim=spec.width<1
    let v=p.vx*sin(p.yaw)-p.vz*cos(p.yaw)
    const backwards=v<-.52
    const gas=c.forward
    p.braking=(!board&&c.brake)||v*gas<-.5
    p.boosting=c.fast&&p.boost>.4&&gas>.15&&!p.braking
    const drift=!board&&c.brake&&abs(v)>4.3&&p.grounded
    p.sliding=drift
    p.steer=ease(p.steer,c.x,abs(c.x)>.02?8.7:11,dt)
    const steerStrength=model.turn*clamp(abs(v)*.28+(abs(gas)>.01?.24:0),0,1)*clamp(1.26-abs(v)*.022,.55,1)
    // A rear-steered chassis pivots near its fixed front axle. At a
    // crawl the yaw rate follows wheelbase and steering angle. Limit
    // the high-speed rate so the truck cannot spin in place on boost.
    const yawRate=fork?clamp(v*Math.tan(p.steer*.978/(1+abs(v)*.059))/1.352,-2.06,2.06)
      :p.steer*steerStrength*(backwards?-1:1)*(drift?1.41:1)
    p.yaw+=dt*yawRate*(p.grounded?1:.52)
    const fx=sin(p.yaw),fz=-cos(p.yaw),rx=-fz,rz=fx
    v=p.vx*fx+p.vz*fz
    let lateral=p.vx*rx+p.vz*rz
    const grip=(drift?2.1:model.grip)*(wet?drift?.76:.82:1)
    const material=world.surface(p.x,p.z,1.8)?1:.85
    // The drive model is longitudinal in metres and seconds. Resolve
    // gravity along the wheelbase and leave enough rolling resistance to
    // stop without a brake on a level path. A stopped vehicle stays parked.
    const hill=p.grounded?sin(grade(p.x,p.z,p.yaw,Math.max(.86,spec.length*.397))):0
    const traction=board?2.96:ride.kind==='bike'?2.62:slim?1.71:1.23
    const limit=model.top*(p.boosting?1.48:1)*material*clamp(1-hill*traction,.49,1.32)
    if(p.grounded){
      if(abs(gas)>.04){
        if(v*gas<-.42)v+=Math.sign(gas)*min(abs(v),dt*model.power*2.27)
        else if((gas>0&&v<limit)||(gas<0&&v>-model.reverse)){
          const factor=gas<0?.73:p.boosting?1.64:1
          v+=gas*model.power*factor*dt*clamp(1.21-.72*abs(v)/limit,.45,1)
        }
      }else{
        // Freewheels roll under gravity on a real descent. Use rolling
        // resistance plus air drag, with a gentle foot stop at a crawl.
        // Powered vehicles keep their stronger engine braking.
        const free=board||ride.kind==='bike'
        const idle=clamp((1.74-abs(v))/1.38)
        const resistance=free
          ?(board?.104:.13)+(board?.00392:.00472)*v*v+idle*idle*.96+(material<1?.67:0)
          :fork?1.266*abs(v)+2.384:(slim?.659:.61)*abs(v)+(slim?.35:.58)
        v-=Math.sign(v)*min(abs(v),resistance*(wet?1.12:1)*dt)
      }
      if(!c.brake&&(abs(v)>.16||abs(gas)>.04)){
        const gravity=9.81*hill*dt
        v=abs(gas)<.04&&v*(v-gravity)<0?0:v-gravity
      }
      if(v>limit)v=ease(v,limit,1.62,dt)
      if(v<-model.reverse)v=ease(v,-model.reverse,3,dt)
      if(c.brake){
        v=ease(v,0,board?5.62:drift?1.04:4.8,dt)
        if(abs(v)<.18&&abs(gas)<.04)v=0
      }
      if(!drift)v-=abs(lateral)*.074*dt*Math.sign(v)
      lateral=fork?-.129*yawRate:lateral*Math.exp(-dt*grip*material)
      p.vx=fx*v+rx*lateral;p.vz=fz*v+rz*lateral
      if(board&&c.jump&&!p.jumpLock){
        p.grounded=false;p.vy=moon?8.8:5.65;p.jumpLock=.4;liftOff=true
      }
    }
    p.speed=v
    p.lean=ease(p.lean,p.steer*clamp(v*.071,-.6,1)*(slim?.31:board?.23:-.049),9,dt)
    p.boost=clamp(p.boost+(p.boosting?-22.5:drift?26:9.4)*dt,0,100)
  }else{
    p.lean=ease(p.lean,0,15,dt);p.boosting=false;p.steer=0
    p.boost=clamp(p.boost+dt*12,0,100)
    const dir=c.yaw+Math.atan2(c.x,c.forward),force=(c.fast?8.24:4.84)*(surge?1.48:1)
    // The 719-step trail times, strides and boosts are calibrated on its
    // measured stair profile. Apply the street walking model off the steps.
    const climb=p.grounded&&input>.01&&!(p.z< -700&&onWalk(p.x,p.z))?sin(grade(p.x,p.z,dir,1.24)):0
    const speed=input*force*(c.aim?.56:1)*clamp(1-climb*(climb>0?1.41:.83),.56,1.118)
    if(input>.01)p.yaw=turn(p.yaw,dir,14.2,dt)
    if(c.aim)p.yaw=turn(p.yaw,c.yaw,21,dt)
    const k=p.grounded?input>.01?13:16.5:3.8
    p.vx=ease(p.vx,sin(dir)*speed,k,dt);p.vz=ease(p.vz,-cos(dir)*speed,k,dt)
    p.speed=hypot(p.vx,p.vz)
    if(c.jump&&p.grounded&&!p.jumpLock){
      p.grounded=false;p.jumpLock=.23;p.vy=moon?10.1:5.96;liftOff=true
    }
    if(p.action==='dance'&&input>.1){p.action='none';p.motion=0}
  }
  if(unlimited)p.boost=100
  if(!prevBoost&&p.boosting)send({type:'sfx',name:'boost',vol:.68})
  const r=radiusOf(p),axle=spec?max(0,spec.length*.486-r):0
  const span=spec?max(1.3,spec.height,ride?.raised||0):1.77
  const steps=max(1,Math.ceil(speedOf(p)*dt/.44))
  for(let i=0;i<steps;i++){
    p.x+=p.vx*dt/steps;p.z+=p.vz*dt/steps
    const x=clamp(p.x,LIMIT.left+r,LIMIT.right-r),z=clamp(p.z,LIMIT.back+r,LIMIT.front-r)
    if(p.x!==x){p.x=x;p.vx*=-.37;edge=true}
    if(p.z!==z){p.z=z;p.vz*=-.37;edge=true}
    const ends=axle>.21?[-axle,axle,0]:[0]
    for(const offset of ends){
      const u=p.x+sin(p.yaw)*offset,v=p.z-cos(p.yaw)*offset
      const hit=world.hit(u,v,r,max(p.y,.02),span)
      if(!hit)continue
      // Roof lips catch gliders from above without shoving them through a façade.
      if(p.vy<=0&&p.y>hit.h-.14){p.y=hit.h;continue}
      p.x+=hit.nx*(hit.d+.002);p.z+=hit.nz*(hit.d+.002)
      const into=p.vx*hit.nx+p.vz*hit.nz
      if(into<0){
        if(-into>impact){impact=-into;groundTag=hit.tag}
        const bounce=ride&&into<-3?.24:0
        p.vx-=(1+bounce)*into*hit.nx;p.vz-=(1+bounce)*into*hit.nz
        if(ride&&into<-3){p.vx*=.84;p.vz*=.84}
      }
    }
  }
  // Prevent a rotating vehicle, a low jump, or an adjacent prop from
  // resolving through the opposite side of a thin wall. Paper wings can
  // still overfly the grounds.
  if(!p.gliding&&blocksLine({x:lastX,z:lastZ},p)){
    p.x=lastX;p.z=lastZ;p.vx*=-.085;p.vz*=-.085
    groundTag='校园围墙';impact=max(impact,oldSpeed*.64)
  }
  const slope=stunts?rampGround(p.x,p.z):null,prior=stunts?rampGround(lastX,lastZ):null
  const datum=padY(p.x,p.z),base=p.y-datum>.12||inFlights(p.x,p.z)||onGallery(p.x,p.z)||inStudyApproach(p.x,p.z)?world.roof(p.x,p.z,p.y):0
  const soil=groundY(p.x,p.z)
  const level=max(standFloor(p.x,p.z,p.y-datum),matRise(p.x,p.z),fourthSteps(p.x,p.z),yStairs(p.x,p.z,p.y),pingFloor(p.x,p.z),theatreFloor(p.x,p.z,p.y-datum),westSteps(p.x,p.z),mathSteps(p.x,p.z,p.y-datum),labSteps(p.x,p.z),gateSteps(p.x,p.z),zhiSteps(p.x,p.z),scienceFloor(p.x,p.z,p.y-datum),laboratorySteps(p.x,p.z),caoStairs(p.x,p.z),managementSteps(p.x,p.z),shopFloor(p.x,p.z),gymFloor(p.x,p.z),poolWalk(p.x,p.z),landscapeFloor(p.x,p.z))
  let floor=max(base,soil,level>0?datum+level:0),tilt=grade(p.x,p.z,p.yaw,spec?max(.86,spec.length*.397):1)
  const tread=stairsY(p.x,p.z)
  if(tread!==null)floor=max(floor,datum+tread)
  if(slope){
    const {ramp}=slope
    if(slope.y<p.y+.57||prior&&p.grounded){
      floor=max(floor,slope.y)
      tilt+=Math.atan(ramp.h/ramp.len)*cos(ramp.yaw-p.yaw)
    }else if(p.grounded&&slope.y>soil+.55){
      p.x=lastX;p.z=lastZ
      p.vx*=-.26;p.vz*=-.26;impact=max(impact,oldSpeed*.56);groundTag='跳台'
    }
  }
  if(prior&&!slope&&p.grounded&&p.y-groundY(lastX,lastZ)>prior.ramp.h*.71){
    const forward=p.vx*sin(prior.ramp.yaw)-p.vz*cos(prior.ramp.yaw)
    if(forward>2.5){p.grounded=false;p.vy=clamp(forward*.48,4.6,13.4);liftOff=true}
  }
  if(stunts&&p.grounded&&!p.padLock&&JUMP_PADS.some(([x,z])=>hypot(p.x-x,p.z-z)<1.54)){
    p.vy=moon?28.4:19.8;p.grounded=false;p.padLock=1.01;liftOff=true
    send({type:'fx',kind:'air',x:p.x,y:soil+.3,z:p.z,size:2})
  }
  if(p.grounded&&p.y>floor+max(.239,dt*oldSpeed*1.24))p.grounded=false
  if(liftOff){
    p.air=0;p.airStart={x:p.x,z:p.z};send({type:'sfx',name:'whoosh',vol:.54})
  }
  if(!p.grounded){
    p.air+=dt
    if(!p.gliding)p.vy-=(moon?6.1:15.8)*dt
    const top=p.y+span
    p.y+=p.vy*dt
    if(p.vy>0){
      const ceiling=world.ceiling(p.x,p.z,top,p.y+span+.03)
      if(ceiling<Infinity){p.y=ceiling-span-.031;p.vy=0}
    }
    if(p.y<=floor&&(p.vy<=0||soil>p.y+.12)){
      land=p.air;p.grounded=true;p.vy=0;p.gliding=false;p.air=0
      if(land>.3)send({type:'sfx',name:inShallows({x:p.x,y:floor,z:p.z})?'splash':'land',vol:min(1,.28+land*.3)})
    }
  }
  if(p.grounded)p.y=floor
  if(!p.gliding)p.tilt=ease(p.tilt,p.grounded?tilt:clamp(p.vy*.027,-.29,.36),12,dt)
  if(p.ride){
    p.ride.x=p.x;p.ride.z=p.z;p.ride.yaw=p.yaw
    // Dismounting, fast travel or unfolding the wing leaves the vehicle
    // on its last support, never below a roof or hanging in mid-air.
    p.ride.deck=floor>soil+.16?floor:undefined
  }
  p.clock+=dt*(p.ride||p.speed<.2?1:clamp(p.speed/(p.speed>2.7?3.95:1.49),.57,1.56))
  p.stuck=input>.41&&hypot(p.x-lastX,p.z-lastZ)<dt*.75&&p.grounded?p.stuck+dt:0
  return {impact,land,groundTag,edge,moved:hypot(lastX-p.x,lastZ-p.z)}
}
