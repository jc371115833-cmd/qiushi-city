import {clamp,dist,heading,inPoly,move,xy,type Point,type V2} from '../../math'
import {padY} from '../grades'
import type {Ride} from '../../state'
import type {Campus} from '../campus'

// Roof breaks and wall axes read from the Yuquan map and orthophoto.
// Local u runs to the right on the east frontage, v towards the lawn.
// Unsurveyed entrance widths and courtyard passages are gameplay estimates.
function plan(x:number,z:number,angle:number){
  const a=Math.cos(angle),b=Math.sin(angle)
  const point=(u:number,v:number):Point=>[x+u*a-v*b,z+u*b+v*a]
  const spot=(u:number,v:number)=>{const [x,z]=point(u,v);return {x,z}}
  const local=(p:V2)=>({u:(p.x-x)*a+(p.z-z)*b,v:-(p.x-x)*b+(p.z-z)*a})
  const ring=(list:Point[])=>list.map(([u,v])=>point(u,v))
  const box=(l:number,r:number,d:number,f:number)=>ring([[l,d],[l,f],[r,f],[r,d]])
  return {point,spot,ring,box,local,angle}
}
type Plan=ReturnType<typeof plan>
type BuildingSpec={id:number,name:string,zone:string,frame:Plan,p:Point[],h:number,levels:number,
  edge:number,ratio:number,advance:number,shift:number,span:number,depth:number,rise:number,steps:number}
function site(b:BuildingSpec){
  const {p,edge,ratio,frame,span,depth,advance,shift}=b
  const first=p[edge],next=p[(edge+1)%p.length]
  const axis=xy(first[0]+ratio*(next[0]-first[0]),first[1]+ratio*(next[1]-first[1]))
  const outward=Math.atan2(first[1]-next[1],first[0]-next[0])
  const door=move(axis,outward,.176)
  const view=move(axis,outward,advance,-shift)
  const visit={...view,name:b.name,zone:b.zone,yaw:heading(view,door)}
  const ux=Math.sin(outward),uz=-Math.cos(outward)
  const local=(x:number,z:number)=>({u:uz*(x-axis.x)-ux*(z-axis.z),d:ux*(x-axis.x)+uz*(z-axis.z)})
  const pos=(u:number,d:number)=>move(axis,outward,d,-u)
  const pt=(u:number,d:number):Point=>{const v=pos(u,d);return [v.x,v.z]}
  const datum=padY(...pt(0,0)),top=padY(...pt(0,depth))+.029+b.rise*b.steps-datum
  const entry=frame.local(axis)
  const width=span*.5+.99
  return {...b,door,axis,local,visit,datum,pos,pt,top,entry,
    apron:[pt(-width,-.21),pt(width,-.21),pt(width,depth+1.6),pt(-width,depth+1.6)]}
}

export const works=plan(-171.11,-514.19,-.014)
export const flow=site({id:1052939053,name:'液压楼',zone:'流体传动和控制工程中心',frame:works,
  p:works.ring([[0,0],[0,17.08],[4.23,17.08],[4.23,46.49],[12.96,46.49],[12.96,47.13],
    [25.08,47.13],[25.08,59.77],[43.58,59.77],[43.58,36.38],[40.81,36.38],
    [40.81,1.31],[24.52,1.31],[24.52,0]]),
  h:16.42,levels:4,edge:5,ratio:.5,advance:20.63,shift:-2.87,span:7.92,depth:2.768,steps:3,rise:.155})
export const atrium=works.box(12.96,24.52,17.08,33.08)
type Mass=[l:number,r:number,v0:number,v1:number,h:number,base:number,rows:number]
export const wings:Mass[]=[
  [0,24.52,0,17.08,16.42,-1,4],
  [4.23,12.96,17.08,22.19,16.42,-1,4],
  [4.23,12.96,22.19,26.76,16.42,3.61,3],
  [4.23,12.96,26.76,40.88,16.42,-1,4],
  [4.23,12.96,40.88,46.49,17.09,-1,4],
  [24.52,40.81,1.31,33.08,9.59,-1,2],
  [12.96,16.06,33.08,47.13,12.69,-1,3],
  [16.06,21.98,33.08,47.13,12.69,4.39,2],
  [21.98,25.08,33.08,47.13,12.69,-1,3],
  [25.08,40.81,33.08,36.38,9.59,-1,2],
  [25.08,43.58,36.38,46.73,8.282,-1,2],
  [25.08,43.58,46.73,59.77,4.58,-1,1]
]
const hydrideFrame=plan(-165.3,-625.86,-.01)
export const hydrideWings:Mass[]=[
  [-11.59,0,-6.14,0,4.63,-1,1],
  [0,15.95,-6.14,5.81,11.65,-1,3],
  [0,15.95,5.81,39.48,8.192,-1,2],
  [0,15.95,39.48,49.88,7.031,-1,2]
]
export const hydridePolys=hydrideWings.map(([l,r,v0,v1])=>hydrideFrame.box(l,r,v0,v1))
export const wingPolys=wings.map(([l,r,v0,v1])=>works.box(l,r,v0,v1))
const physicsFrame=plan(-188.17,-567.47,-.006)
export const physics=site({id:1052939640,name:'建筑物理楼',zone:'教八南侧 · 石虎山路口',frame:physicsFrame,
  p:physicsFrame.ring([[0,0],[0,19.2],[4.54,19.2],[4.54,27.24],[40.116,27.24],[40.116,0],
    [26.24,0],[26.24,17.43],[12.4,17.43],[12.4,6.8],[14.23,6.8],[14.23,0]]),
  h:11.96,levels:3,edge:3,ratio:.61,advance:13.82,shift:1.94,span:4.244,depth:2.07,rise:.138,steps:3})
export const hydride=site({id:1052940480,name:'金属氢化物实验楼',zone:'储氢楼 · 教八南侧',frame:hydrideFrame,
  p:hydrideFrame.ring([[0,0],[0,49.88],[15.95,49.88],[15.95,-6.14],[-11.59,-6.14],[-11.59,0]]),
  h:11.65,levels:3,edge:2,ratio:.377,advance:11.704,shift:4.36,span:4.13,depth:1.88,rise:.138,steps:2})
const foundryFrame=plan(-190,-619,.003)
export const foundry=site({id:526831000,name:'铸工实验楼',zone:'石虎山路 · 五人制足球场旁',frame:foundryFrame,
  p:foundryFrame.ring([[0,0],[0,47.96],[11.97,47.96],[11.97,27.7],[10.37,27.7],[10.37,21.04],[11.97,21.04],[11.97,0]]),
  h:8.78,levels:2,edge:0,ratio:.614,advance:2.525,shift:5.08,span:5.89,depth:1.578,rise:.12,steps:1})
const polymerFrame=plan(-169.24,-690.24,.006)
export const polymer=site({id:526830998,name:'新高分子大楼',zone:'石虎山路 · 教八西侧',frame:polymerFrame,
  p:polymerFrame.ring([[0,0],[0,42.04],[-7.13,42.04],[-7.13,52.82],[29.74,52.82],
    [29.74,43.46],[15.16,43.46],[15.16,11.36],[29.74,11.36],[29.74,0]]),
  h:23.93,levels:6,edge:6,ratio:.512,advance:19.21,shift:-4.43,span:7.64,depth:4.1,rise:.151,steps:5})
export type WestSite=typeof flow
export const westLabs=[flow,physics,hydride,foundry,polymer]
export const westIndex=new Map(westLabs.map(b=>[b.id,b]))
export const westEntries:Record<number,[number,number]>=Object.fromEntries(westLabs.map(b=>[b.id,[b.edge,b.ratio]]))
export const westPins=Object.fromEntries(westLabs.map((b,i)=>[i+143,b.id])) as Record<number,number>
export const westDoors=Object.fromEntries(westLabs.map((b,i)=>[i+143,b.door])) as Record<number,V2>
export const westCourt=[
  ...westLabs.map(b=>b.apron),
  works.box(11.49,25.24,16.21,34.87),works.box(-4,14,21.8,27.11),
  works.box(12.51,25.74,32.14,47.4),works.box(1.76,25.44,46.12,76.38),
  works.box(25.13,44.42,59.48,70.39),works.box(44.25,59.12,61.03,67.03),
  works.box(43.02,47.11,37.15,62.16),
  physicsFrame.box(9.48,28.16,0,17.78),physicsFrame.box(20.1,30.5,26.7,46.63),
  hydrideFrame.box(15.8,32.78,24.38,33.991),hydrideFrame.box(15.8,19.94,1,49.22),
  foundryFrame.box(-4.44,.36,23.78,49.43),foundryFrame.box(9.72,25.58,20.9,28.24),
  foundryFrame.box(11.85,25.61,17.379,49.771),foundryFrame.box(15.456,21.456,-14.33,19.07),
  // Keep the bend between the yard fence and the two labs walkable.
  [[-194.72,-577],[-194.72,-569.18],[-192.98,-566.41],[-192.77,-536.55],
    [-187.97,-536.57],[-187.91,-567.61],[-188.32,-571.99],[-190,-577]] as Point[],
  polymerFrame.box(14.83,34.3,19.81,35.04),polymerFrame.box(29.98,40.5,-.397,52.76)
]
const chargerY=21.452
export const chargerRail=foundryFrame.box(13.081,23.44,chargerY-.19,chargerY+.163)
export const supports=[.139,3.356,6.981,10.264]
export const sockets=[14.07,15.28,16.49,17.7,18.91,20.12,21.33,22.54]
export const labRides:Ride[]=sockets.flatMap((u,j):Ride[]=>j===3||j===6?[]:[{
  ...foundryFrame.spot(u,22.978+j%3*.144),yaw:j%2?.117:-.106,
  kind:j%3===1?'bike':'scooter',paint:['#394653','#d9dcd4','#788d87','','#cd8944','#e3ced3','','#6797ad'][j]
}])
labRides.push(
  {...physics.pos(8.82,2.15),kind:'scooter',yaw:-.517,paint:'#9baeb4'},
  {...physics.pos(9.968,2.398),kind:'bike',yaw:-.601,paint:'#4b545f'},
  {...hydride.pos(-7.73,1.931),kind:'bike',yaw:-1.169,paint:'#93644c'},
  {...flow.pos(-7.16,1.886),kind:'bike',yaw:.241,paint:'#54778b'},
  {...flow.pos(-8.31,2.109),kind:'scooter',yaw:.364,paint:'#eae2d0'},
  {...polymer.pos(4.08,11.78),kind:'coupe',yaw:-1.577,paint:'#8e979c'},
  {...polymer.pos(-4.491,12.19),kind:'van',yaw:1.592,paint:'#ece6dd'}
)
export const copse:[number,number,number,number][]=[
  [-160.96,-461.41,.94,0],[-164.12,-449.076,.96,4],[-140.675,-450.67,.862,0],
  [-134.463,-449.04,.94,4],[-128.387,-451.509,.741,1],
  [-183.448,-535.887,.928,0],[-172.543,-535.276,1.04,4],[-167.437,-537.481,.927,4],
  [-154.91,-534.724,.942,4],[-149.853,-533.14,.83,0],
  [-170.942,-556.155,.747,4],[-145.154,-579.774,.844,4],[-142.673,-585.137,.954,0],
  [-144.946,-591.638,.831,4],[-145.684,-612.063,.894,0],[-145.718,-618.324,.84,4],
  [-148.506,-650.713,.92,4],[-136.143,-653.937,.774,0],
  [-149.05,-675.064,.81,0],[-141.849,-673.387,.879,4],[-173.658,-609.337,.71,4]
]
export const link=foundryFrame.box(10.2,25.377,21.16,27.496)
export function westAccess(x:number,z:number){
  if(x> -118||x< -203||z> -431||z< -699)return false
  if(westCourt.some(p=>inPoly(x,z,p)))return true
  return westLabs.some(b=>dist(b.visit,{x,z})<4.38||inPoly(x,z,b.p))
}
export function westSteps(x:number,z:number){
  if(x> -123||x< -201||z> -435||z< -695)return 0
  for(const b of westLabs){
    const {u,d}=b.local(x,z)
    if(d<-.07||d>b.depth||Math.abs(u)>b.span*.5)continue
    const i=clamp(Math.floor((b.depth-d)/.351),0,b.steps-1)
    return Math.max(0,b.datum+b.top-(b.steps-1-i)*b.rise-padY(x,z))
  }
  if(x< -145&&x> -157&&z> -483&&z< -465){
    const {u,v}=works.local({x,z})
    if(u>16.06&&u<21.98&&v>=33.08&&v<=47.13){
      const i=clamp(Math.floor((34.16-v)/.351),-1,2)
      return Math.max(0,flow.datum+flow.top-(i+1)*flow.rise-padY(x,z))
    }
  }
  return 0
}
export function instituteSolids(w:Campus){
  for(const b of westLabs){
    if(b===flow){
      for(const [i,[,,,,h,y]] of wings.entries())w.solid(wingPolys[i],h,b.name,y,0,b.datum)
      for(const sign of [-1,1]){
        const inner=sign<0?16.06:21.98,width=sign<0?.525:.472
        w.solid(works.box(inner-width,inner+width,37.791,42.421),3.266,'液压展板',1.245,0,b.datum)
        const u=sign*2.51
        w.solid([b.pt(u-.44,-.055),b.pt(u+.44,-.055),b.pt(u+.44,.153),b.pt(u-.44,.153)],3.4,'液压楼侧窗',-1,0,b.datum)
      }
    }else if(b===hydride){
      for(const [i,[,,,,h,y]] of hydrideWings.entries())w.solid(hydridePolys[i],h,b.name,y,0,b.datum)
    }else w.solid(b.p,b.h,b.name,-1,0,b.datum)
    if(b===foundry){
      w.solid([b.pt(-2.3,-.119),b.pt(2.3,-.119),b.pt(2.3,1.348),b.pt(-2.3,1.348)],3.26,b.name+'雨棚',3.044,0,b.datum)
    }else{
      const width=b.span/2+.23,depth=b.depth-.25,y=b===flow?4.22:b===polymer?4.412:3.11
      w.solid([b.pt(-width,-.08),b.pt(width,-.08),b.pt(width,depth),b.pt(-width,depth)],y+.265,b.name+'雨棚',y,0,b.datum)
    }
    w.solid([b.pt(-b.span*.5,-.194),b.pt(b.span*.5,-.194),b.pt(b.span*.5,.218),b.pt(-b.span*.5,.218)],
      b===flow?4.24:3.224,b.name+'门槛',-1,.701,b.datum)
  }
  w.solid(link,4.678,'铸工连廊',4.247)
  w.solid(chargerRail,1.818,'车棚充电架')
  w.solid(foundryFrame.box(15.84,20.68,27.204,27.344),4.124,'车棚标牌',3.406)
  for(const u of supports){
    const x=13.081+u
    w.solid(foundryFrame.box(x-.056,x+.056,chargerY-.061,chargerY+.061),4.344,'车棚立柱')
  }
}
