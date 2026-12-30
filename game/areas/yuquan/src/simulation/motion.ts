import type {FlightSuit} from './flightSuit'
import {BOARD_IMPULSE,driveChassis,driveWheels,forwardSpeed,stopWheels,vehicleSteps} from '../../../../engine/physics/wheels'
import {WALK,incline,jumpRise,walkStep} from '../../../../engine/physics/walking'
import {campusCars} from '../../../../engine/vehicles/drivetrain.js'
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
import {ease,turn,clamp,hypot,min,max,sin,cos,move,dist} from '../math'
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
  p.braking=p.sliding=p.boosting=false
}
export function stopPlayer(p:Player){
  stopWheels(p)
  p.vy=p.tilt=p.motion=p.air=p.flip=0
  p.gliding=false
  p.action='none';p.grounded=true;p.y=groundY(p.x,p.z);p.stuck=0
  p.jumpLock=p.padLock=0
}
export const radiusOf=(p:Player)=>p.ride?max(.386,vehicleSpecs[p.ride.kind].width*.5):.32
export const speedOf=(p:Player)=>hypot(p.vx,p.vz)
export const parkedY=(r:Ride)=>r.deck??groundY(r.x,r.z)
export function ridePoint(p:Player,r:Ride){
  const l=vehicleSpecs[r.kind].length*.35
  const front=move(r,r.yaw,l),back=move(r,r.yaw,-l)
  return min(dist(p,r),dist(p,front),dist(p,back))
}
export function drive(p:Player,c:Controls,dt:number,world:Campus,send:Dispatch,moon:boolean,unlimited:boolean,wet=false,stunts=false,surge=false,lunge=0,suit?:FlightSuit){
  const ride=p.ride,spec=ride?vehicleSpecs[ride.kind]:null,model=ride?rides[ride.kind]:null
  const chassis=ride&&(ride.kind==='van'||ride.kind==='patrol'||ride.kind==='coupe'||ride.kind==='shuttle')?campusCars[ride.kind]:null
  const lastYaw=p.yaw
  let turning=0
  const prevBoost=p.boosting,oldSpeed=speedOf(p),lastX=p.x,lastZ=p.z
  const input=clamp(hypot(c.forward,c.x))
  let impact=0,land=0,groundTag='',edge=false,liftOff=false
  // Take-off is requested at the start of the tick, before advancing
  // the landing timer, just as in createJump.launch.
  const canJump=p.grounded&&!p.jumpLock
  p.jumpLock=p.jumpLock>dt+1e-9?p.jumpLock-dt:0;p.padLock=max(0,p.padLock-dt)
  if(p.motion>0){p.motion-=dt;if(p.motion<=0)p.action='none'}
  if(p.action==='bench'&&(input>.1||c.jump)){p.action='none';p.motion=0}
  p.sliding=false;p.braking=false
  if(p.gliding&&suit?.airborne){
    suit.steer(p,c,dt)
  }else if(p.gliding){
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
    if(ride.kind==='board'&&canJump&&c.jump){
      p.grounded=false;p.vy=moon?8.8:BOARD_IMPULSE;p.jumpLock=.4;liftOff=true
    }
    const material=world.surface(p.x,p.z,1.8)?1:.85
    if(chassis)turning=driveChassis(p,c,dt,ride.kind,chassis.axle,incline(p,p.yaw,groundY,chassis.axle),wet,material)
    else driveWheels(p,c,dt,model,ride.kind,spec.width<1,
      yaw=>incline(p,yaw,groundY,Math.max(.86,spec.length*.397)),material,wet)
  }else{
    p.lean=ease(p.lean,0,15,dt);p.boosting=false;p.steer=0
    p.boost=clamp(p.boost+dt*12,0,100)
    // The stair challenge has its own measured cadence. Only apply the
    // shared hill penalty outside that course.
    const jumping=c.jump&&canJump
    const stride=walkStep(p.vx,p.vz,c.x,c.forward,c.yaw,c.fast,!p.grounded||jumping,dt,
      dir=>p.z< -700&&onWalk(p.x,p.z)?0:sin(grade(p.x,p.z,dir,WALK.slopeSpan)),
      (surge?1.48:1)*(c.aim?.56:1),c.dash&&!c.aim)
    if(input>.01)p.yaw=turn(p.yaw,stride.dir,WALK.turn,dt)
    if(c.aim)p.yaw=turn(p.yaw,c.yaw,21,dt)
    p.vx=stride.vx;p.vz=stride.vz;p.speed=stride.speed
    if(jumping){
      p.grounded=false;p.jumpLock=WALK.jumpLock;p.vy=moon?10.1:WALK.jumpImpulse;liftOff=true
    }
    if(p.action==='dance'&&input>.1){p.action='none';p.motion=0}
  }
  if(unlimited)p.boost=100
  if(!prevBoost&&p.boosting)send({type:'sfx',name:'boost',vol:.68})
  const r=radiusOf(p),axle=spec?max(0,spec.length*.486-r):0
  const span=spec?max(1.3,spec.height,ride?.raised||0):1.77
  // A kick travels through the ordinary collision solver without retaining speed.
  const steps=ride?vehicleSteps(speedOf(p)*dt):max(1,Math.ceil((speedOf(p)*dt+lunge)/.44))
  const dx=lunge&&sin(p.yaw)*lunge,dz=lunge&&-cos(p.yaw)*lunge
  for(let i=0;i<steps;i++){
    if(turning){
      const middle=lastYaw+(i+.5)*turning/steps
      p.yaw=lastYaw+(i+1)*turning/steps
      p.x+=sin(middle)*p.speed*dt/steps;p.z-=cos(middle)*p.speed*dt/steps
    }else{
      p.x+=(p.vx*dt+dx)/steps;p.z+=(p.vz*dt+dz)/steps
    }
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
        if(ride&&ride.kind!=='fork'&&p.grounded&&-into>speedOf(p)*.6){
          stopWheels(p);p.braking=true;turning=0
          break
        }
        turning=0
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
    const top=p.y+span
    const ordinary=!p.gliding&&!moon&&(!ride||ride.kind==='board')&&!stunts
    const rise=ordinary?jumpRise(p.vy,dt):0
    if(!p.gliding)p.vy-=(moon?6.1:WALK.gravity)*dt
    p.y+=ordinary?rise:p.vy*dt
    if(p.vy>0){
      const ceiling=world.ceiling(p.x,p.z,top,p.y+span+.03)
      if(ceiling<Infinity){p.y=ceiling-span-.031;p.vy=0}
    }
    if(p.y<=floor&&(p.vy<=0||soil>p.y+.12)){
      land=p.air;p.grounded=true;p.vy=0;p.gliding=false;p.air=0
      if(ordinary&&land>.3)p.jumpLock=max(p.jumpLock,WALK.settle)
      if(land>.3)send({type:'sfx',name:inShallows({x:p.x,y:floor,z:p.z})?'splash':'land',vol:min(1,.28+land*.3)})
    }
  }
  if(p.grounded)p.y=floor
  // Reflect the resolved velocity in the same tick as the contact. The
  // speedometer and delivery thresholds should not see pre-impact speed.
  if(!p.gliding&&(impact||edge))p.speed=ride?forwardSpeed(p):speedOf(p)
  if(!p.gliding)p.tilt=ease(p.tilt,p.grounded?tilt:clamp(p.vy*.027,-.29,.36),12,dt)
  if(p.ride){
    p.ride.x=p.x;p.ride.z=p.z;p.ride.yaw=p.yaw
    // Dismounting, fast travel or unfolding the wing leaves the vehicle
    // on its last support, never below a roof or hanging in mid-air.
    p.ride.deck=floor>soil+.16?floor:undefined
  }
  p.clock+=dt*(p.ride||p.speed<.2?1:clamp(p.speed/(p.speed>2.7?3.95:1.49),.57,1.56))
  p.stuck=input>.41&&hypot(p.x-lastX,p.z-lastZ)<dt*.75&&p.grounded?p.stuck+dt:0
  if(suit?.active)suit.height=max(0,p.y-floor)
  return {impact,land,groundTag,edge,moved:hypot(lastX-p.x,lastZ-p.z)}
}
