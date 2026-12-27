import {abs,clamp,cos,hypot,PI,TAU,sin,type Point,type V2} from '../../math'
import {sites} from '../survey'

// Longitudinal u points toward the new bridge end of the campus, v toward
// the dorms. Average each pair of painted grass edges, not the roof outline.
const [nw,sw,se,ne]=sites.field.p
const mean=(a:Point,b:Point):Point=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5]
const north=mean(nw,ne),south=mean(sw,se),west=mean(nw,sw),east=mean(ne,se)
const [x,z]=mean(north,south)
export const rotation=Math.atan2(north[1]-south[1],north[0]-south[0])
const cs=cos(rotation),sn=sin(rotation)
export const stadium={x,z,rotation}
export const turf={u:hypot(north[0]-south[0],north[1]-south[1])/2,v:hypot(east[0]-west[0],east[1]-west[1])/2}
export const fieldPoint=(u:number,v:number):Point=>[x+u*cs-v*sn,z+u*sn+v*cs]
export const fieldAt=(u:number,v:number)=>({x:x+u*cs-v*sn,z:z+u*sn+v*cs})
export const onField=(a:number,b:number)=>({u:(a-x)*cs+(b-z)*sn,v:(b-z)*cs-(a-x)*sn})
export const fieldBox=(a:number,b:number,c:number,d:number)=>[fieldPoint(a,c),fieldPoint(b,c),fieldPoint(b,d),fieldPoint(a,d)]

// Standard eight-lane 400 m track. The first measurement line is 300 mm
// outside the raised curb. Other lanes are measured 200 mm from their edge.
export const halfStraight=42.195,curb=36.5,laneWidth=1.22,lanes=8
export const rim=curb+lanes*laneWidth
export const laneRadius=(lane:number)=>curb+(lane-1)*laneWidth+(lane===1?.3:.2)
export const lapLength=(radius:number)=>4*halfStraight+TAU*radius
export const sprint={start:-halfStraight+100,start110:-halfStraight+110,finish:-halfStraight,runOut:-74.618,back:81.848}
export function lap(t:number,radius=curb+4*laneWidth){
  // Parameterisation starts halfway along the east straight. Both the
  // ghost and the runners travel by arc length, including the bends.
  const half=lapLength(radius)/2,a=halfStraight
  let d=((t%1+1)%1*2*half+a)%(2*half)
  const side=d>half?-1:1
  if(side<0)d-=half
  const turn=Math.max(0,(d-2*a)/radius)
  const u=side*(d<=2*a?d-a:a+sin(turn)*radius),v=side*radius*cos(turn)
  return {...fieldAt(u,v),yaw:rotation-turn+side*PI/2}
}
export function trackRadius(p:V2){
  const {u,v}=onField(p.x,p.z)
  return hypot(u-clamp(u,-halfStraight,halfStraight),v)
}

export const pitch={half:52.5,wide:32.38,goal:7.32,bar:2.44,post:.059,net:2.043}
export const northGoal=fieldAt(pitch.half,0)
export const keeperU=pitch.half-1.946
export const shootingU=26.97
export const smallGoals=[-22.21,22.158].flatMap(u=>[-1,1].map(side=>({u,side})))
export const jumpMats=[{u:-61.591,v:21.324,w:7.962,d:6.73},{u:57.881,v:14.382,w:6.426,d:5.037}]
export const trackSpring=fieldPoint(jumpMats[0].u,jumpMats[0].v)
export function matRise(x:number,z:number){
  if(x<124||x>262||z< -169||z> -147)return 0
  const p=onField(x,z)
  for(const m of jumpMats){
    const edge=Math.min(m.w*.5-abs(m.u-p.u),m.d*.5-abs(m.v-p.v))
    if(edge>0)return .448*clamp(edge/.441)
  }
  return 0
}

export const ballRadius=.159
export const homeBall=fieldAt(18.491,0)
export const raceStart=lap(0)
export const goalFrames=[
  ...[-1,1].map(side=>({u:side*pitch.half,v:0,au:side,av:0,width:pitch.goal,height:pitch.bar,depth:pitch.net})),
  ...smallGoals.map(({u,side})=>({u,v:side*31.831,au:0,av:side,width:4.79,height:1.863,depth:1.276}))
]
export type GoalFrame=typeof goalFrames[number]
export function goalPoint(g:GoalFrame,across:number,back:number){
  return fieldPoint(g.u+g.au*back-g.av*across,g.v+g.av*back+g.au*across)
}

// Resolve the shot where its trajectory intersects the goal plane. A ball
// that has already cleared the bar must stay out even if it descends behind it.
export function crossedGoal(a:V2,h0:number,b:V2,h1:number,match:boolean){
  const side=b.x>x?1:-1
  if(match&&side<0)return
  const first=onField(a.x,a.z),next=onField(b.x,b.z)
  const from=side*first.u,to=side*next.u
  if(from>=pitch.half||to<pitch.half)return
  const t=(pitch.half-from)/(to-from)
  const width=abs(first.v+t*(next.v-first.v)),bottom=h0+t*(h1-h0)
  if(width+ballRadius<=pitch.goal/2&&bottom+2*ballRadius<=pitch.bar)return 'goal'
  return match?'out':undefined
}
