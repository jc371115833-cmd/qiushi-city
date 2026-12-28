import * as T from 'three'
import {PI,sin,cos,smooth,clamp,lerp} from '../../math'
import type {SwimMeet} from '../../activities/sports/swim'
import type {Swimmer} from './swimmer'
import {waterY,blockEdge,longPool} from '../../world/sports/swimming'

const V=T.Vector3,forward=new V(0,0,1),across=new V(1,0,0)
const blockTop=.825-waterY
const wristPath=new T.CatmullRomCurve3([
  [.011,.008,.534],[.044,-.177,.489],[.052,-.381,.337],
  [-.037,-.462,.102],[-.112,-.418,-.185],[.014,-.26,-.446],
  [.091,-.091,-.532],[.224,.073,-.423],[.377,.092,-.174],
  [.343,.112,.042],[.253,.143,.242],[.102,.126,.449]
].map(p=>new V(...p)),true,'catmullrom')

export function racePose(r:SwimMeet,id:number,clock=0){
  if(r.free){
    const {elapsed:t,beats:stroke,speed,dive,turn}=r.free
    const swim=smooth(speed/1.174)*(1-.78*sin(PI*turn))
    const y=lerp(-.417+.022*sin(t*3.37),-.076+.012*cos(stroke*PI*2),swim)
    const pitch=lerp(1.18,.166,swim)+.126*sin(turn*2*PI)
    const roll=-.533*sin(PI*stroke)*swim
    return {sprint:false,t,distance:0,hipZ:0,y,pitch,roll,swim,stroke,lean:1,still:0,breath:0,crawl:1,
      touch:0,float:1-swim,salute:0,wave:0,free:true,dive}
  }
  const sprint=r.pool===longPool,t=r.elapsed
  const distance=id?r.rival(id-1):r.distance
  const moving=id||r.speed>1?1:smooth(r.speed)
  const stroke=id?Math.max(0,t-r.info.launch)/(id===1?.752:.866):r.beat
  const lean=smooth((t-.039)/.29),crawl=smooth((t-r.info.launch+.235)/.432)
  const touch=smooth((distance-r.pool.length+1.367)/1.367)
  const still=r.phase==='select'?1:smooth(r.countdown/1.4)
  const salute=id===0&&r.finished?smooth(r.resultTime/.868):0
  const wave=salute*sin(r.resultTime*10.84)*smooth((2.673-r.resultTime)/.754)
  const breath=still*sin(clock*2.8+id*1.795)*.019
  const dive=smooth((t-.43)/.371)
  const rest=(1-moving)*crawl
  // The scoreboard measures to the fingertips. Feet on the step and
  // feet on the wall require different takeoff offsets, then one reach.
  const initial=sprint?longPool.length-blockEdge:.331
  const hipZ=distance+lerp(initial,-1.223,smooth(sprint?t/1.441:distance/3.654))+.345*touch
  const rise=sprint?lerp(blockTop+.676+.53*t-4.79*t*t,-.296,dive):lerp(-.386,-.231,lean)
  let y=lerp(rise,-.076+.012*cos(stroke*PI*2),smooth((t-r.info.launch+.413)/.49))
  const float=Math.max(rest,touch)
  y=lerp(y,-.431+.017*sin(5*t)+.046*salute,float)+breath
  const launch=sprint?lerp(lerp(-.261+.476*still,.101,lean),-.522,smooth((t-.132)/.44)):
    lerp(1.331,-.06,lean)
  const pitch=lerp(lerp(launch,.166,smooth((t-.502)/.473)),1.183,float)
  const swim=crawl*(1-float)
  const roll=-.536*sin(PI*stroke)*swim
  return {sprint,t,distance,hipZ,y,pitch,roll,swim,stroke,lean,still,breath,crawl,touch,float,salute,wave,free:false,dive:0}
}
type Pose=ReturnType<typeof racePose>

const dir=new V(),bend=new V(),mid=new V(),axis=new V(),frame=new T.Matrix4()
function bone(b:T.Bone,from:T.Vector3,to:T.Vector3){
  b.position.copy(from)
  b.quaternion.setFromUnitVectors(forward,axis.subVectors(to,from).normalize())
}
// Two-link IK with a pole vector keeps the elbow high on recovery and the
// knee in front of the ankle while crouching. Clamp at full extension.
function joint(a:T.Bone,b:T.Bone,from:T.Vector3,to:T.Vector3,pole:T.Vector3,l:number,r:number){
  dir.subVectors(to,from)
  const length=clamp(dir.length(),Math.abs(l-r)+.007,l+r-.0002)
  dir.normalize()
  const u=(length*length+l*l-r*r)/(2*length)
  bend.copy(pole).addScaledVector(dir,-dir.dot(pole)).normalize()
  mid.copy(from).addScaledVector(dir,u).addScaledVector(bend,Math.sqrt(Math.max(0,l*l-u*u)))
  to.copy(from).addScaledVector(dir,length)
  bone(a,from,mid);bone(b,mid,to)
}
function extremity(b:T.Bone,from:T.Vector3,angle:T.Vector3){
  b.position.copy(from)
  dir.copy(angle).normalize()
  axis.crossVectors(dir,Math.abs(dir.x)>.95?forward:across).normalize()
  frame.makeBasis(bend.crossVectors(axis,dir),axis,dir)
  b.quaternion.setFromRotationMatrix(frame)
}
export function poseSwimmer(actor:Swimmer,p:Pose){
  const {body,head,limbs}=actor
  const {t,sprint,stroke,y,pitch,roll,swim,lean,still,breath,crawl,touch,float,salute,wave}=p
  body.position.set(0,y,0)
  body.rotation.set(-pitch,1.167*salute,roll,'YXZ')
  const local=(x:number,v:number,z:number)=>new V(x,v,z).applyQuaternion(body.quaternion).add(body.position)
  const air=swim*Math.max(0,sin(PI*(stroke-.063)/2))**4
  head.position.copy(local(0,.031+.052*air,.698))
  head.rotation.set(-pitch-(1-crawl)*(1-lean)*(sprint?.364+.554*still:.221)-.17*air-.197*float,
    2.347*salute,roll+1.253*air+.358*touch-.439*salute,'YXZ')
  for(const {s,upper,lower,hand,thigh,calf,foot} of limbs){
    const shoulder=local(.194*s,0,.464),hip=local(.078*s,0,0)
    const progress=(stroke+(s<0?1:0))*.5%1,cycle=progress*2*PI
    const wrist=wristPath.getPoint(progress)
    wrist.x*=s
    wrist.add(shoulder)
    const glide=local(.071*s,0,1.004)
    const prepare=sprint?new V(s*.206,blockTop+.081+still*.16+breath,.405-still*.094):
      new V(.356*s,-.081,.274)
    const arm=prepare.lerp(glide,lean).lerp(wrist,crawl)
    const hold=s<0&&touch>0?new V(-.223,.054,.706):
      new V(s*(.398+.058*cos(t*3.7)),-.135,.421+.108*sin(t*3.7)*s)
    arm.lerp(hold,float)
    if(s>0)arm.lerp(new V(.221+wave*.068,.466,-.341),salute)
    const elbow=new V(s*.835,.697,-.747).lerp(new V(s*.515,.88,-.269),lean)
    elbow.lerp(new V(s*.484,1,-.799*cos(cycle)),crawl)
    if(s>0)elbow.lerp(new V(.431,-.324,-1),salute)
    joint(upper,lower,shoulder,arm,elbow,.298,.261)
    const digits=new V(0,sprint?-1:-.102,sprint?.16:1).lerp(new V(0,sin(pitch),cos(pitch)),lean)
    const trail=new V().subVectors(arm,lower.position).normalize()
    trail.y-=.291;trail.z+=.166
    digits.lerp(trail,crawl)
    digits.lerp(new V(-.211*s,-.041,1),float)
    if(s>0)digits.lerp(new V(.061+wave*.704,.922,.171),salute)
    extremity(hand,arm,digits)

    const kick=sin(stroke*3*PI+.257)*s*swim
    const ankle=sprint?new V(.105*s,blockTop+.045,(s>0?-.111:.159)-p.distance):
      new V(.126*s,-.541,.067-p.hipZ)
    const stretch=local(.096*s,.321*kick,-.813+.087*Math.abs(kick))
    ankle.lerp(stretch,sprint?smooth((t-.036)/.294):smooth((t-.043)/.489))
    ankle.lerp(new V(.156*s,-.847+.61*p.dive,-.328+.114*sin(t*5.14)*s),float)
    if(!sprint&&!p.free)ankle.z=Math.max(.074-p.hipZ,ankle.z)
    const knee=new V(.148*s,-.067,1).lerp(new V(.071*s,-1,-.053),lean*(1-float))
    joint(thigh,calf,hip,ankle,knee,.427,.405)
    const toes=new V(0,-.049,1).lerp(new V(.035*s,-sin(pitch)-.17-.211*kick,-cos(pitch)),lean)
    toes.lerp(new V(.045*s,-.34,-.82),float)
    if(!sprint&&!p.free&&ankle.z+p.hipZ<.231){
      const limit=clamp((ankle.z+p.hipZ-.043)/.205)
      toes.set(0,-Math.sqrt(1-limit*limit),-limit)
    }
    extremity(foot,ankle,toes)
  }
}
