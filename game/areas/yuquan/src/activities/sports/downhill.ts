import {groundY} from '../../world/relief'
import {type Point,type V2,clamp,dist,ease,heading,line,lerp,move,turn,vec,wrap} from '../../math'
import type {Player,Controls} from '../../state'
import {hillTarget,type HillChallenge} from './downhillChallenge'

// Centreline along Qiushi North, around the pond, through the two lawns
// and across the entrance square. The board follows bends. Players choose
// where on the width of the road to ride and when to ollie.
const anchors:Point[]=[
  [20.19,-474.67],[20.04,-405.65],[20.41,-397.17],[28.241,-393.006],
  [33.047,-385.412],[33.506,-374.99],[31.375,-369.863],[25.918,-364.29],
  [26.08,-342],[25.975,-255],[25.612,-172],[25.456,-116.795],[1.336,-117.532],
  [1.827,-72.816],[20.729,-73.611],[20.821,-18.884],[.017,-18.091],[0,12.27]
]
export const descentStart=vec(anchors[0])
const path:{x:number,z:number,d:number}[]=[]
function add(q:Point){
  const p=vec(q),prev=path.at(-1)
  if(!prev){path.push({...p,d:0});return}
  const len=dist(prev,p)
  if(len<.005)return
  const n=Math.max(1,Math.ceil(len/.621))
  for(let i=1;i<=n;i++)path.push({x:lerp(prev.x,p.x,i/n),z:lerp(prev.z,p.z,i/n),d:prev.d+len*i/n})
}
add(anchors[0])
for(let i=1;i<anchors.length-1;i++){
  const p=anchors[i],prev=anchors[i-1],next=anchors[i+1]
  const along=(a:Point)=>line(p,a,Math.min(.484,10.76/dist(vec(p),vec(a))))
  const a=along(prev),b=along(next)
  add(a)
  for(let j=1;j<=38;j++){
    const t=j/38
    add(line(line(a,p,t),line(p,b,t),t))
  }
}
add(anchors.at(-1)!)
export const courseLength=path.at(-1)!.d
function at(d:number){
  if(d<=0)return path[0]
  if(d>=courseLength)return path[path.length-1]
  let a=0,b=path.length-1
  while(b>a+1){
    const k=(a+b)>>1
    if(path[k].d<d)a=k
    else b=k
  }
  const p=path[a],q=path[b],t=(d-p.d)/(q.d-p.d)
  return {x:lerp(p.x,q.x,t),z:lerp(p.z,q.z,t),d}
}
export function coursePoint(d:number,sway=0){
  d=clamp(d,0,courseLength)
  const p=at(d),yaw=heading(at(d-.84),at(d+.84))
  const curve=wrap(heading(p,at(Math.min(courseLength,d+6.2)))-heading(at(d-6.2),p))
  const corner=d<.02||d>=courseLength-.02?0:Math.abs(curve)
  const spread=(2.626-clamp(corner*1.242)*1.884)*(1-clamp((d-507)/9)*.397)
  const q=move(p,yaw,0,spread*sway)
  return {...q,yaw,corner,spread,y:groundY(q.x,q.z)}
}
export const rollMap=[...path.filter((_,i)=>i%6===0),path.at(-1)!]
// The closed course gets a narrow buffer for moving scooters and spectators.
// Bin the samples by street section so visibility checks stay local.
const corridor=new Map<number,typeof path>()
for(const [i,p] of path.entries()){
  if(i%2)continue
  for(let cell=Math.floor((p.z-7)/10);cell<=Math.floor((p.z+7)/10);cell++){
    if(!corridor.has(cell))corridor.set(cell,[])
    corridor.get(cell)!.push(p)
  }
}
export function onCourse(q:V2,r=0){
  if(q.x< -8||q.x>42)return false
  const reach=(3.78+r)**2
  return corridor.get(Math.floor(q.z/10))?.some(p=>(q.x-p.x)**2+(q.z-p.z)**2<reach)??false
}
export const slopeDrop=groundY(descentStart.x,descentStart.z)-coursePoint(courseLength).y
export const courseCamera=(d:number)=>heading(at(Math.max(0,d-2.58)),at(Math.min(courseLength,d+9.59)))


export const PAGE_TARGET=8
// Lateral offsets are fractions of the usable width of this stretch of road.
// Landing zones are well away from the curved sections and gate masonry.
const sheetLocations:[number,number,boolean?][]=[
  [22,0],[49,1],[69,-1],[100,0],[133,0,true],[161,-1],[193,1],
  [224,-1,true],[250,0],[277,1],[305,-1],[338,1,true],
  [399,-1],[424,0],[456,1],[481,-1,true],[524,0]
]
export const pages=sheetLocations.map(([d,side,jump=false],index)=>({
  ...coursePoint(d,side),d,side,jump,index,label:(side>0?'右':side<0?'左':'中')+(jump?' · 起跳':' · 讲义')
}))
export const totalPages=pages.length
export const rollGoals=[...pages.map(p=>({x:p.x,z:p.z,r:1.3,label:p.label})),{...coursePoint(courseLength),r:1.93,label:'正门冲线'}]
export type DescentEvent='leap'|'land'|'page'|'double'|'miss'|'finish'
export class Downhill{
  readonly challenge?:HillChallenge
  constructor(challenge?:HillChallenge){
    if(challenge)this.challenge=hillTarget(challenge.pages,challenge.centiseconds)
  }
  d=0
  speed=6.84
  side=0
  rise=0
  up=0
  heat=0
  count=0
  peak=0
  chain=0
  bestChain=0
  cursor=0
  flash=0
  caught=false
  trail:number[][]=[]
  missed:number[]=[]
  get next(){return pages[this.cursor] as (typeof pages)[number]|undefined}
  get gap(){return (this.next?.d??courseLength)-this.d}
  get eta(){return this.gap/Math.max(this.speed,1)}
  get cue(){return !!this.next?.jump&&this.eta<.818&&this.eta>.061}
  step(p:Player,input:Controls,dt:number,elapsed:number,signal:(v:DescentEvent)=>void){
    this.heat=Math.max(0,this.heat-dt)
    this.flash=Math.max(0,this.flash-dt)
    const q=coursePoint(this.d,this.side)
    const ahead=coursePoint(this.d+2.3,this.side),back=coursePoint(this.d-2.3,this.side)
    // Convert potential energy to speed along the road. Steering cannot
    // climb back up a crossfall to manufacture speed. Cap lateral G in bends.
    const along=dist(ahead,back),dh=back.y-ahead.y
    const gravity=9.81*dh/Math.max(.001,Math.hypot(along,dh))
    const rolling=.051+.001049*this.speed*this.speed
    const limit=16.77-8.18*clamp(Math.max(q.corner,ahead.corner)*1.19)
    const gain=p.grounded?gravity-rolling:0
    this.speed=clamp(this.speed+dt*gain,4.91,17.62)
    if(this.speed>limit)this.speed=ease(this.speed,limit,3.48,dt)
    this.d=Math.min(courseLength,this.d+this.speed*dt)
    const oldSide=this.side
    this.side=ease(this.side,clamp(input.x*1.28,-1,1),p.grounded?5.62:3.71,dt)
    const here=coursePoint(this.d,this.side)
    if(input.jump&&p.grounded){
      this.up=6.831;this.rise=.002
      p.airStart={x:p.x,z:p.z};p.air=0;p.grounded=false
      signal('leap')
    }
    if(!p.grounded){
      p.air+=dt
      this.up-=14.21*dt;this.rise+=this.up*dt
      if(this.rise<=0){p.grounded=true;p.air=0;this.rise=0;this.up=0;signal('land')}
    }
    p.vx=(here.x-p.x)/dt;p.vz=(here.z-p.z)/dt
    p.x=here.x;p.z=here.z;p.y=here.y+this.rise;p.vy=this.up
    const carving=clamp((this.side-oldSide)/dt*.157,-1,1)
    p.yaw=turn(p.yaw,here.yaw+carving*.287,18.476,dt)
    p.tilt=ease(p.tilt,p.grounded?Math.atan2(-dh,along):this.up*.0195,14,dt)
    p.steer=ease(p.steer,carving,11.53,dt)
    p.lean=clamp(carving*.24+wrap(ahead.yaw-back.yaw)*.504,-.41,.41)
    p.speed=this.speed;p.boosting=this.heat>0;p.boost=100*this.count/totalPages
    p.clock+=dt
    this.peak=Math.max(this.peak,this.speed*3.6)
    if(p.ride)Object.assign(p.ride,{x:p.x,z:p.z,yaw:p.yaw})
    if(elapsed*10>=this.trail.length)this.trail.push([p.x,p.y,p.z,p.yaw].map(v=>+v.toFixed(3)))
    const next=this.next
    if(next&&this.gap<=0){
      this.flash=.583
      this.caught=Math.abs(this.side-next.side)*next.spread<=1.38&&(!next.jump||this.rise>=.58)
      this.cursor++
      if(this.caught){
        this.count++
        this.chain++
        this.bestChain=Math.max(this.chain,this.bestChain)
        const boost=this.chain%3===0
        this.heat=boost?.815:.238
        this.speed=Math.min(17.62,this.speed+(boost?1.81:.588))
        signal(boost?'double':'page')
      }else{this.missed.push(next.index);this.chain=0;signal('miss')}
    }
    if(this.d>=courseLength)signal('finish')
  }
}
