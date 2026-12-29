import {abs,clamp,rect,type Point,type V2,type V3} from '../../math'
import type {Building,Campus} from '../campus'
import {HALLS,PORTALS} from '../places'
import {padY} from '../grades'
import {studyFurniture,type HallNumber} from './studyDesks'
import {studyWings,wingFurniture} from './studyWings'

export type StudyFloor=1|2|3|4
export type StudyBox={
  u:number,d:number,w:number,l:number,base:number,h:number,level:StudyFloor
  kind:'slab'|'ceiling'|'wall'|'lintel'|'guard'|'balcony'
}
export type StudyFlight={u:number,w:number,from:number,to:number,count:number,bottom:StudyFloor,top:StudyFloor}
export type StudyHall=V2&{
  no:HallNumber,id:number,datum:number,yaw:number,sin:number,cos:number,levels:number[],top:number
  left:number,right:number,rear:number
  walls:StudyBox[],slabs:StudyBox[],flights:StudyFlight[]
}
const half=7.45,depth=14.55,slab=.2
const wingStart=.5,corridor=3.8
const front=4.1,back=11.55,runWidth=1.94
const stories:StudyFloor[]=[1,2,3,4]

// Project the footpath onto the same facade as wing() in art/teaching/halls.
// The local mesh uses (u, y, -d) and rotation.y=yaw. Walking in faces -yaw.
function plan(no:StudyHall['no'],x:number,z:number,yaw:number,datum:number):StudyHall{
  const sin=Math.sin(yaw),cos=Math.cos(yaw),[ex,ez]=PORTALS[no-1]
  const along=(ex-x)*cos-(ez-z)*sin,offset=abs(along)>.25?along:0
  const levels=no<=2?[.48,4.28,8.34,12.4]:[.48,4.28,7.96,11.64]
  const top=levels[3]+levels[3]-levels[2]
  const walls:StudyBox[]=[],slabs:StudyBox[]=[],flights:StudyFlight[]=[]
  const rooms=studyWings(no,1)
  const left=Math.min(-half,...rooms.map(r=>r.u-r.w/2)),right=Math.max(half,...rooms.map(r=>r.u+r.w/2))
  const rear=no>=3?33:depth
  const hall={no,id:HALLS[no-1],x:x+offset*cos,z:z-offset*sin,yaw,sin,cos,levels,datum,top,walls,slabs,flights,left,right,rear}
  for(const level of stories){
    const base=levels[level-1],height=(levels[level]??top)-base-slab
    const wall=(u:number,d:number,w:number,l:number,kind:StudyBox['kind']='wall',rise=0,h=height-rise)=>
      walls.push({level,u,d,w,l,kind,base:base+rise,h})
    const floor=(a:number,b:number,c:number,d:number,ceiling=false)=>
      slabs.push({level,u:(a+b)/2,d:(c+d)/2,w:b-a,l:d-c,base:(ceiling?top:base)-slab,h:slab,kind:ceiling?'ceiling':'slab'})
    const below=flights.at(-1)
    if(!below)floor(-half,half,0,depth)
    else{
      // Only open the lane that arrives on this storey. The other lane
      // supports the foot of the return flight, including its first step.
      if(no===3&&level===2){
        // Double-height entrance. The left and right paths connect behind the railing.
        floor(-half,half,0,1.1)
        floor(-half,half,2.78,front)
        floor(-half,-1.49,1.1,2.78)
        floor(1.49,half,1.1,2.78)
        for(const s of [-1,1]){
          wall(0,1.94+s*.84,3.06,.08,'balcony',0,1.1)
          wall(s*1.49,1.94,.08,1.68,'balcony',0,1.1)
        }
      }else floor(-half,half,0,front)
      floor(-half,half,back,depth)
      floor(-half,below.u-below.w/2,front,back)
      floor(below.u+below.w/2,half,front,back)
      wall(below.u,below.from,below.w,.12,'guard',0,1.22)
    }
    if(level===4)floor(-half,half,0,depth,true)
    else{
      const reverse=level===2
      const flight:StudyFlight={u:reverse?1.06:-1.06,w:runWidth,from:reverse?back:front,
        to:reverse?front:back,count:22,bottom:level,top:level===1?2:level===2?3:4}
      flights.push(flight)
      // Close the underside at the high end, leaving the upper landing clear.
      wall(flight.u,flight.to+(reverse?-.075:.075),runWidth,.14)
    }
    wall(0,(front+back)/2,.18,back-front)
    if(level===1){
      for(const s of [-1,1])wall(s*(half+1.28)/2,.08,half-1.28,.16)
      wall(0,.08,2.56,.16,'lintel',3.344)
    }else wall(0,.08,half*2,.16)
    for(const s of [-1,1]){
      const end=s<0?left:right
      if(abs(end)>half){
        const a=Math.min(s*half,end),b=Math.max(s*half,end)
        floor(a,b,wingStart,depth)
        if(level===4)floor(a,b,wingStart,depth,true)
        wall((a+b)/2,wingStart,b-a,.16)
        wall((a+b)/2,depth,b-a,.16)
        wall(end,(wingStart+depth)/2,.16,depth-wingStart)
        // No partition across the front corridor where it meets the core.
        wall(s*half,wingStart/2,.16,wingStart)
        wall(s*half,(corridor+depth)/2,.16,depth-corridor)
      }else wall(s*half,depth/2,.16,depth)
      wall(s*2.13,7.85,.20,8.10)
      // Front and back doors share a clear aisle beside the desks.
      for(const d of [3.8,11.9]){
        wall(s*(2.13+2.755)/2,d,2.755-2.13,.16)
        wall(s*(4.305+half)/2,d,half-4.305,.16)
        wall(s*3.53,d,1.55,.16,'lintel',2.48)
      }
    }
    for(const {u,w} of studyWings(no,level)){
      const outer=u+Math.sign(u)*w/2
      if(outer>left+.01&&outer<right-.01)wall(outer,(corridor+depth)/2,.16,depth-corridor)
      const span=(w-1.8)/2
      for(const s of [-1,1])wall(u+s*(.9+span/2),corridor,span,.16)
      wall(u,corridor,1.8,.16,'lintel',2.48)
    }
    if(no>=3){
      floor(-half,half,depth,rear)
      if(level===4)floor(-half,half,depth,rear,true)
      for(const s of [-1,1]){
        wall(s*(half+1.55)/2,depth,half-1.55,.16)
        wall(s*half,(depth+rear)/2,.16,rear-depth)
      }
      wall(0,depth,3.1,.16,'lintel',2.48)
      wall(0,rear,half*2,.16)
    }else wall(0,depth,half*2,.16)
  }
  return hall
}
export const studyHalls=[
  plan(1,39,-181.4,Math.atan2(-47.4,-.1),padY(55,-181)),
  plan(2,-45.1,-182.2,Math.PI/2,padY(-58,-182)),
  plan(3,56.56,-338.6,Math.atan2(-19.2,-.28),padY(79,-301)),
  plan(4,-61.7,-337.8,Math.atan2(17.2,.4),padY(-75,-301))
]

// Mirror the roof planes in art/teaching/hallsRoofs. The four storeys end
// below the eaves. The taller towers do not extend over the wing terraces.
const roofs={
  1:{x:50.72,z:-181.4,width:47.4,edge:23.6/2+1.72},
  2:{x:-55.65,z:-182.2,width:50.8,edge:21.1/2+1.72},
  3:{x:66.98,z:-338.6},4:{x:-71.06,z:-337.88}
}
const gable=17.54,tower=23.15,eave=8.47
export function studyRoof(x:number,z:number){
  if(abs(x)<37||abs(x)>80||z< -348||z> -155)return -Infinity
  const no=z> -250?(x>0?1:2):(x>0?3:4)
  const r=roofs[no],datum=studyHalls[no-1].datum,u=abs(z-r.z),d=abs(x-r.x)
  if('width' in r){
    const end=r.width/2+1.76,ridge=r.width*.45
    if(u>end||d>r.edge)return -Infinity
    const t=Math.max(d/r.edge,u<=ridge?0:.64+.36*(u-ridge)/(end-ridge))
    const span=ridge+(end-ridge)*Math.max(0,(t-.64)/.36)
    const lift=.73*Math.pow(Math.max(0,(u/span-.7)/.3)*t,2.6)
    return datum+gable+6.7*Math.pow(1-t,1.56)+.095*Math.pow(t,10)+lift
  }
  const radius=Math.max(u,d)
  return radius<=eave?datum+tower+2.26*(1-radius/eave):-Infinity
}

export function studyPoint(h:StudyHall,u:number,d:number){
  return {x:h.x+h.cos*u-h.sin*d,z:h.z-h.sin*u-h.cos*d}
}
export function studyLocal(h:StudyHall,p:V2){
  const x=p.x-h.x,z=p.z-h.z
  return {u:x*h.cos-z*h.sin,d:-x*h.sin-z*h.cos}
}
export function studyFloor(h:StudyHall,p:V3):StudyFloor{
  const y=p.y-h.datum,l=h.levels
  return y<(l[0]+l[1])/2?1:y<(l[1]+l[2])/2?2:y<(l[2]+l[3])/2?3:4
}
export function insideStudy(p:V3,extra=0):StudyHall|undefined{
  const margin=extra+1e-8 // Round-tripping a rotated corner can add a few ulps.
  for(const h of studyHalls){
    if(abs(p.x-h.x)>h.rear+2+extra||abs(p.z-h.z)>Math.max(-h.left,h.right)+1+extra||p.y<h.datum-extra||p.y>=h.datum+h.top)continue
    const {u,d}=studyLocal(h,p)
    if(abs(u)<=half+margin&&d>=-margin&&d<=h.rear+margin)return h
    if(u>=h.left-margin&&u<=h.right+margin&&d>=wingStart-margin&&d<=depth+margin)return h
  }
  return undefined
}

// The first .12 m riser is below the normal elevated-surface test.
export function inStudyApproach(x:number,z:number){
  if(abs(x)<34||abs(x)>63)return false
  for(const h of studyHalls){
    if(abs(z-h.z)>6)continue
    const {u,d}=studyLocal(h,{x,z})
    if(d>=-4.48&&d<=.08&&abs(u)<=(h.no<=2?5.27:5.62))return true
  }
  return false
}
export function studyStep(x:number,z:number,fromY:number,ceiling=false){
  let result=ceiling?Infinity:-Infinity
  if(abs(x)<42||abs(x)>74)return result
  for(const h of studyHalls){
    if(abs(z-h.z)>6)continue
    const {u,d}=studyLocal(h,{x,z})
    if(d<front||d>back)continue
    for(const s of h.flights){
      if(abs(u-s.u)>s.w/2+.01)continue
      const t=Math.ceil(clamp((d-s.from)/(s.to-s.from))*s.count)
      const y=h.datum+h.levels[s.bottom-1]+t*(h.levels[s.top-1]-h.levels[s.bottom-1])/s.count
      if(ceiling){if(y-slab>=fromY-.004)result=Math.min(result,y-slab)}
      else if(y<=fromY+.23)result=Math.max(result,y)
    }
  }
  return result
}

export function studySolids(world:Campus,b:Building,hall:StudyHall){
  const {datum,no,top,levels,left,right,rear}=hall
  const pt=(u:number,d:number):Point=>{
    const {x,z}=studyPoint(hall,u,d)
    return [x,z]
  }
  // Carve only the connected interior from the original footprint. The
  // surveyed outer wall winds in opposite directions on the two facades.
  const p=b.p.slice()
  if(no===1||no===2){
    const notch=[pt(half,0),pt(half,wingStart),pt(right,wingStart),pt(right,depth),
      pt(left,depth),pt(left,wingStart),pt(-half,wingStart),pt(-half,0)]
    p.splice(no===1?8:4,1,...notch)
    const flat=13.87
    world.solid(p,flat,'楼宇',-1,0,datum)
    const core:Point[]=no===1?[[38.95,-157.7],[39.05,-205.1],[62.49,-205.1],[62.41,-157.7]]:
      [[-45.1,-207.6],[-45.1,-156.8],[-66.2,-156.8],...b.p.slice(11,16)]
    world.solid([core[0],...notch,...core.slice(1)],top,'楼宇',flat,0,datum)
    world.solid(core,top+.73,'教学楼屋顶',top,0,datum)
    const r=roofs[no]
    world.solid(rect(r.x,r.z,2*r.edge,r.width+3.52),gable,'教学楼屋檐',top+.61,0,datum)
    // Back the curved surface with two nested supports for lateral impacts
    // and the drone clearance grid, leaving the outer tiles walkable.
    world.solid(rect(r.x,r.z,6,r.width*.9),21.35,'教学楼坡顶',gable,0,datum)
    world.solid(rect(r.x,r.z,1,r.width*.9),23.42,'教学楼屋脊',21.35,0,datum)
  }else{
    const side=no===3?1:-1,end=side>0?right:left
    p.splice(no===3?5:3,1,pt(side*half,0),pt(side*half,wingStart),pt(end,wingStart),pt(end,depth),
      pt(side*half,depth),pt(side*half,rear),pt(-side*half,rear),pt(-side*half,0))
    const flat=top+.02,landing=flat+3.68,r=roofs[no]
    world.solid(p,flat,'楼宇',-1,0,datum)
    world.solid(b.p,flat,'教学楼屋顶',top,0,datum)
    const base:Point[]=no===3?[[56.7,-348.2],[77.4,-347.8],[77.4,-329],[56.42,-329]]:
      [[-61.9,-329.2],[-61.5,-346.4],[-76.7,-346.8],[-76.8,-348.9],[-80.83,-348.95],[-80.9,-328]]
    world.solid(base,landing,'教学楼门楼',flat,0,datum)
    world.solid(rect(r.x,r.z,14.3,14.3),tower,'教学楼塔楼',landing,0,datum)
    world.solid(rect(r.x,r.z,2*eave,2*eave),tower,'教学楼屋檐',tower-.11,0,datum)
    world.solid(rect(r.x,r.z,5,5),tower+1.42,'教学楼塔顶',tower,0,datum)
  }
  function box(u:number,d:number,w:number,l:number,base:number,h:number,tag:string,minRadius=0){
    const i=u-w/2,j=u+w/2,m=d-l/2,n=d+l/2
    world.solid([pt(i,m),pt(j,m),pt(j,n),pt(i,n)],base+h,tag,base,minRadius,datum)
  }
  for(const v of hall.walls)box(v.u,v.d,v.w,v.l,v.base,v.h,'教学楼 · '+v.kind)
  // Overlap adjoining collision polygons by 1 mm so rays on a rotated seam
  // always have support, even where a corridor meets a longer slab edge.
  for(const v of hall.slabs)box(v.u,v.d,v.w+.001,v.l+.001,v.base,v.h,'教学楼 · '+v.kind)
  for(const [i,base] of levels.entries()){
    for(const v of [...studyFurniture,...wingFurniture(no,i+1)])box(v.u,v.d,v.w,v.l,base,v.h,'教学楼桌椅')
  }
  // Portico dimensions follow hallsEntries.ts. Pedestrians are radius .32,
  // the narrowest vehicle .386. Camera and pedestrian rays cross this gate.
  const span=no<=2?9.4:10.1,height=no<=2?5.29:4.96
  box(0,-2.2,span+1.14,4.56,-.15,4.1,'步行入楼',.354)
  for(let i=0;i<4;i++){
    const run=2.96+(4-i)*.38
    // Overlap the threshold slightly so the two supporting polygons meet
    // even at a point exactly on the facade of the rotated fourth hall.
    box(0,(.08-run)/2,span+1.02+(3-i)*.04,run+.08,-.12,.12*(2+i),'教学楼台阶')
  }
  box(0,-1.345,span+.88,2.62,height-.355,.71,'教学楼雨篷')
  for(const s of [-1,1]){
    box(s*1.235,.817,.077,1.294,.48,3.316,'教学楼门扇')
    for(const k of [.5,1.5])box(s*k*span/3,-2.22,.72,.74,.48,height-.48,'教学楼门柱')
    if(no<=2){
      box(s*6.61,-1.22,3.88,2.53,-.2,8.32,'教学楼门廊')
      box(s*5.04,-1.77,.32,3.54,.31,1.22,'教学楼扶栏')
    }else if(no===3)box(s*5.67,-3.86,.8,.84,0,1.82,'教三石狮')
  }
}
