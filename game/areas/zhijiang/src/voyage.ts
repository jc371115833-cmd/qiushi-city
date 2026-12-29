import {clamp,dist,inBox,type Point,type Rect} from './campus'
import {along,bridgeCoordinates,crossing,ferryAt,spanLength} from './river-route'

// The club controls a scale model remotely. The simulation uses the same
// bridge and ferries as the landscape, not the land avatar or its colliders.
export const basin={left:122,right:522,top:crossing.north.z,bottom:crossing.south.z}
export const slip={x:232,z:255},gauge={x:296,z:286},buoy={x:gauge.x,z:gauge.z-8}
export const berth={x:401,z:456},approach={x:berth.x,z:431}
export const wharves:Rect[]=[
  {x:slip.x-8,z:basin.top+5,w:21,d:10},
  {x:berth.x,z:basin.bottom-3,w:22,d:6},
  ...[-1,1].map(s=>({x:berth.x+s*7,z:456,w:2,d:18}))
]
export const surveySteps=['北岸抄表','穿过桥孔','南岸靠泊'] as const
export const validSpan=(span:number)=>Number.isInteger(span)&&span>=1&&span<=crossing.spans
// Turn parallel to the bank for the outer openings. A course normal
// to the bridge would run into land there. Keep clear of the gauge.
export function passage(span:number){
  if(!validSpan(span))return []
  const u=(span-.5)*spanLength,mid=along(u)
  if(span>=5&&span<=14)return [along(u,23),along(u,-19)]
  const line=[{x:mid.x-27,z:mid.z-3},{x:mid.x-12,z:mid.z},{x:mid.x+19,z:mid.z}]
  if(span<=4)line.unshift({x:320,z:286})
  return line
}
// Match the auto pilot's first recommendation, even on a fresh journal.
// A preview still represents waypoints, not a guaranteed or saved track.
function initialOpening(u:number){
  const nearest=clamp(Math.floor(u/spanLength),1,crossing.spans-2)
  return nearest===5?6:nearest===9?8:nearest
}
export function trialRoute(target=0){
  const span=target||initialOpening(bridgeCoordinates(gauge.x,gauge.z).u)+1
  return [slip,gauge,...passage(span),approach,berth]
}
export function pickSpan(p:Point,scale:number){
  const {u,v}=bridgeCoordinates(p.x,p.z)
  if(scale<=0||Math.abs(v)*scale>Math.max(13,5.5*scale)||u<0||u>=spanLength*crossing.spans)return 0
  return Math.floor(u/spanLength)+1
}
const angleTo=(p:Point,q:Point)=>Math.atan2(q.x-p.x,p.z-q.z)
export const bearingError=(from:number,to:number)=>Math.atan2(Math.sin(to-from),Math.cos(to-from))
export function inBasin(x:number,z:number){
  return x>=basin.left&&x<=basin.right&&z>=basin.top+3&&z<=basin.bottom-3
}
export function obstruction(x:number,z:number,traffic:Point[],radius=2.12){
  if(!inBasin(x,z))return '已到模型水域边缘'
  const {u,v}=bridgeCoordinates(x,z)
  const pier=Math.round(u/spanLength)
  if(pier>=0&&pier<=crossing.spans&&Math.abs(u-pier*spanLength)<crossing.capWidth/2+radius&&
    Math.abs(v)<crossing.capDepth/2+radius)return '留意桥墩'
  if(wharves.some(r=>inBox(r,x,z,radius)))return '靠近栈桥'
  if(Math.hypot(x-buoy.x,z-buoy.z)<1.28+radius)return '请绕开标尺'
  if(traffic.some(p=>Math.abs(x-p.x)<13.2+radius&&Math.abs(z-p.z)<3.1+radius))return '留意往来船只'
  return undefined
}

export type WakePoint=[number,number]
export type VoyageLog={seconds:number,metres:number,span:number,track:WakePoint[],surveyed?:number[]}
export function covered(best?:VoyageLog){
  if(!best)return []
  const list=Array.isArray(best.surveyed)?best.surveyed.filter(validSpan):[]
  return [...new Set([best.span,...list])].sort((a,b)=>a-b)
}
export function recordVoyage(best:VoyageLog|undefined,attempt:VoyageLog){
  const surveyed=covered(best)
  if(best&&best.seconds<=attempt.seconds&&surveyed.includes(attempt.span))return best
  if(!surveyed.includes(attempt.span))surveyed.push(attempt.span)
  const fastest=best&&best.seconds<=attempt.seconds?best:attempt
  return {...fastest,surveyed:surveyed.sort((a,b)=>a-b)}
}
export function readVoyage(value:unknown):VoyageLog|undefined{
  if(!value||typeof value!=='object')return
  const {seconds,metres,span,track}=value as VoyageLog
  if(!Number.isFinite(seconds)||seconds<=0||!Number.isFinite(metres)||metres<=0||
    !validSpan(span)||!Array.isArray(track)||
    track.length<2||track.length>180)return
  const clean:WakePoint[]=[]
  for(const p of track){
    if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||!inBasin(p[0],p[1]))return
    clean.push([p[0],p[1]])
  }
  const surveyed=(value as VoyageLog).surveyed
  const saved:VoyageLog={seconds,metres,span,track:clean}
  if(Array.isArray(surveyed)&&surveyed.length<=crossing.spans)saved.surveyed=covered({...saved,surveyed})
  return saved
}

export type Helm={throttle:number,turn:number,brake:boolean}
export class Voyage {
  x=slip.x
  z=slip.z
  yaw=angleTo(slip,gauge)
  speed=0
  turn=0
  assisted=false
  bow=false
  paused=false
  pan=0
  lift=0
  elapsed=0
  metres=0
  stage=0
  span=0
  steady=0
  notice=''
  private ttl=0
  private finalApproach=false
  private course:Point[]
  private leg=0
  constructor(readonly targetSpan=0){this.course=passage(targetSpan)}
  private ferryTimes=[0,0]
  traffic=this.ferryTimes.map(ferryAt)
  readonly track:WakePoint[]=[[slip.x,slip.z]]
  get complete(){return this.stage===surveySteps.length}
  get goal():Point{
    if(this.stage===0)return gauge
    if(this.stage===1){
      if(this.course.length)return this.course[this.leg]
      const {u,v}=bridgeCoordinates(this.x,this.z)
      // Recommend a nearby opening outside the two ferry lanes. A clean
      // transit through any other span counts equally.
      const index=this.span?this.span-1:initialOpening(u)
      return along((index+.5)*spanLength,v>18?11:-19)
    }
    return this.finalApproach?berth:approach
  }
  get error(){return bearingError(this.yaw,angleTo(this,this.goal))}
  get stepLabel(){return surveySteps[this.stage]??'已靠泊'}
  get instruction(){
    if(this.notice)return this.notice
    if(this.steady>0)return this.stage?'保持静止，正在系缆':'保持静止，记录水位'
    if(this.stage===0)return dist(this,gauge)<=8?'按住制动，稳住艇身':'驶到红白标尺旁的金色水域'
    if(this.stage===1){
      if(this.span)return '已穿过桥下，继续向前'
      if(this.course.length)return '沿金圈驶向第 '+this.targetSpan+' 孔'
      return '从任意两座桥墩之间驶过'
    }
    if(!this.finalApproach)return '驶向南岸双栈桥前的引导点'
    return dist(this,berth)<=6?'按住制动，等待系缆':'从开口驶入两座栈桥之间'
  }
  private message(s:string){this.notice=s;this.ttl=1.9}
  private sample(){
    const [u,v]=this.track[this.track.length-1]
    if(!this.complete&&Math.hypot(u-this.x,v-this.z)<2.5)return
    // Bound the saved drawing even when the player spends a long time
    // exploring. Preserve the start and always include the final berth.
    if(this.track.length>=180)this.track.splice(0,180,...this.track.filter((_,i)=>i%2===0))
    this.track.push([Math.round(this.x*10)/10,Math.round(this.z*10)/10])
  }
  step(dt:number,control:Helm){
    if(this.paused||this.complete||dt<=0)return
    // Never step over a pier in a long frame.
    const n=Math.ceil(Math.min(dt,.1)*60)
    for(let i=0;i<n&&!this.complete;i++)this.tick(Math.min(dt,.1)/n,control)
  }
  private tick(dt:number,{throttle,turn,brake}:Helm){
    this.elapsed+=dt
    this.ttl-=dt
    if(this.ttl<=0)this.notice=''
    if(turn)this.assisted=false
    const steer=this.assisted?clamp(this.error*2.6,-1,1):turn
    this.turn+=(steer-this.turn)*(1-Math.exp(-10*dt))
    this.yaw+=this.turn*(1.74-Math.abs(this.speed)*.049)*dt
    const slow=this.stage===2&&this.finalApproach||this.stage===0&&dist(this,gauge)<18||
      this.stage===1&&this.leg<this.course.length-1&&dist(this,this.goal)<16
    const top=slow?5.4:this.assisted&&Math.abs(this.error)>.8?4:12
    // In assisted mode leave a gap for a ferry before crossing its lane.
    // Use closing speed so a boat following a ferry can still move along.
    const vx=Math.sin(this.yaw),vz=-Math.cos(this.yaw)
    const yieldWay=this.assisted&&throttle>0&&this.traffic.some((f,i)=>{
      if(Math.abs(f.z-this.z)>33||Math.abs(f.x-this.x)>52)return false
      if(Math.abs(f.z-this.z)<10&&Math.abs(vz)>.35)return false
      if((f.z-this.z)*vz>0&&Math.abs(f.z-this.z)<18&&Math.abs(f.x-this.x)<36)return true
      for(const t of [.25,.5,.75,1,1.25,1.5,1.75,2]){
        const x=f.x+(i?4.3:-4.3)*t-this.x,z=f.z-this.z
        const r=12*t
        if(Math.abs(x-vx*r)<17&&Math.abs(z-vz*r)<7.7)return true
      }
      return false
    })
    if(yieldWay)this.message('让行中 · 等待船只驶过')
    const target=brake||yieldWay?0:clamp(throttle,-1,1)*(throttle<0?4:top)
    const change=(brake||yieldWay?22:throttle===0?5.4:7.6)*dt
    this.speed+=clamp(target-this.speed,-change,change)

    // Ferries yield rather than pushing a stationary boat through a pier.
    for(let i=0;i<this.traffic.length;i++){
      const f=ferryAt(this.ferryTimes[i]+dt,i)
      if(Math.abs(f.x-this.x)<28&&Math.abs(f.z-this.z)<10&&Math.abs(f.x-this.x)<Math.abs(this.traffic[i].x-this.x))continue
      this.ferryTimes[i]+=dt
      this.traffic[i]=f
    }
    const x=this.x+this.speed*Math.sin(this.yaw)*dt,z=this.z-this.speed*Math.cos(this.yaw)*dt
    const blocked=obstruction(x,z,this.traffic)
    const before=bridgeCoordinates(this.x,this.z)
    if(blocked){
      this.speed=0
      this.assisted=false
      this.message(blocked+'，倒车或转向')
    }else{
      this.metres+=Math.abs(this.speed)*dt
      this.x=x;this.z=z
    }
    if(this.stage===1){
      const {u,v}=bridgeCoordinates(this.x,this.z)
      if(this.leg<this.course.length-1&&dist(this,this.goal)<2.25)this.leg++
      if(before.v>=0&&v<0&&u>0&&u<crossing.spans*spanLength)this.span=Math.floor(u/spanLength)+1
      if(v>=0)this.span=0
      if(this.span&&v<=-8){
        this.stage=2
        this.message('已通过第 '+this.span+' 孔 · 向南岸靠泊')
      }
    }else{
      if(this.stage===2&&dist(this,approach)<10)this.finalApproach=true
      if(this.stage===2&&Math.abs(this.x-berth.x)<4&&this.z>=445)this.finalApproach=true
      const inside=this.stage===0?dist(this,gauge)<=8:this.finalApproach&&dist(this,berth)<=6&&Math.abs(this.x-berth.x)<4
      this.steady=inside&&Math.abs(this.speed)<1?this.steady+dt:0
      if(this.steady>=1.2){
        this.stage++
        this.steady=0
        if(!this.complete)this.message('已抄表 · 航向桥下')
      }
    }
    this.sample()
  }
  result():VoyageLog|undefined{
    if(!this.complete)return undefined
    return {seconds:Math.round(this.elapsed*10)/10,metres:Math.round(this.metres),span:this.span,track:this.track.slice()}
  }
}
