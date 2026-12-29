import {theatrePlan,theatreMap} from './theatreMap'
import {maths,inMathHall,terraceLift,waveBase} from '../../world/buildings/mathCentre'
import {oldFoyer as hall} from '../../world/buildings/gateHalls'
import {bio,inAtrium,outerDoor,backDoor,crossing} from '../../world/buildings/bme'
import {libraryMap} from './libraryMap'
import {insideStudy,studyFloor,studyPoint,studyHalls} from '../../world/buildings/studyHalls'
import {studyWings} from '../../world/buildings/studyWings'
import {abovePad} from '../../world/grades'
import {type Campus,type Block} from '../../world/campus'
import type {Game} from '../../game'
import {entryU,eyeBoard,lobby,medical,inWard,inpatient,wardEntry,wardLobby} from '../../world/buildings/clinic'
import {cafes,type StreetFrame} from '../../world/streets/highStreet'
import {clamp,cos,PI,sin,TAU,point,type Point,type V2} from '../../math'
import {inShop,market,parcelShelves,post,qDoors,store} from '../../world/streets/service'
import {huang} from '../../world/streets/yuguShops'
import {coordinateFrame} from '../../world/shopFrame'
import {frame as fourth,deck as fDeck,length as fLength,base as fBase,mainDepth,
  inFourth,stairs as stairFour,limit,westGate,eastGate} from '../../world/dining/fourth'
import {ethnic,inEthnic,door as ethnicDoor,opening as ethnicWidth,startBay,back as ethnicBack} from '../../world/dining/ethnic'
import {insideYishan,yPoint,yBase,yDeck,doorHalf,front,inner,depth as yDepth} from '../../world/dining/yishan'
import {dinePoint,LEVEL,inDiner,HALL,DEPTH,southDoor,westDoor,stair} from '../../world/dining/dining'
import {insidePing,hallPoint,depth,half,entryWidth} from '../../world/sports/pingHall'

type Plan={f:StreetFrame,room:[number,number,number],outline?:Point[],doors:number[][],zoom:number,spots:[string,number,number][],height?:number,level?:number,steps?:[number,number,number,number][]}
// Teaching halls use positive depth inward. The map's frame faces the street.
const studyPlans=new Map(studyHalls.map(h=>{
  const f=coordinateFrame([point(studyPoint(h,0,0)),point(studyPoint(h,1,0))])
  const gate=h.walls.find(w=>w.level===1&&w.kind==='lintel'&&w.d<.2)!
  return [h,h.levels.map((height,i):Plan=>{
    const level=i+1,flights=h.flights.filter(s=>s.bottom===level||s.top===level)
    const spots:Plan['spots']=[['课',-5.4,-7.3],['习',5.4,-7.3]]
    const rooms=studyWings(h.no,level)
    for(const r of rooms)spots.push([r.kind==='lab'?'实':r.kind==='study'?'习':'课',r.u,-8.25])
    if(h.no>=3)spots.push(['习',0,-23])
    for(const s of flights){
      // Stagger the badges on floors with two neighbouring flights.
      const up=s.bottom===level,t=up?.27:.55
      spots.push([up?'上':'下',s.u,-(up?s.from:s.to)*(1-t)-(up?s.to:s.from)*t])
    }
    const outline:Point[]=[[h.left,-.5],[-7.45,-.5],[-7.45,0],[7.45,0]]
    if(h.right>7.45)outline.push([7.45,-.5],[h.right,-.5])
    outline.push([h.right,-14.55])
    if(h.no>=3)outline.push([7.45,-14.55],[7.45,-h.rear],[-7.45,-h.rear],[-7.45,-14.55])
    outline.push([h.left,-14.55])
    return {f,room:[h.left,h.right,-h.rear],outline,height,level,zoom:7.8,spots,
      doors:level===1?[[-gate.w/2,gate.w/2]]:[],
      steps:flights.map(s=>[s.u-s.w/2,-Math.max(s.from,s.to),s.w,Math.abs(s.to-s.from)])}
  })]
}))
const third=coordinateFrame([yPoint(0,0),yPoint(1,0)])
const second=coordinateFrame([dinePoint(0,0),dinePoint(1,0)])
const ping=coordinateFrame([hallPoint(0,0),hallPoint(1,0)])
const yFloors:Plan[]=[0,yDeck].map(height=>({
  f:third,room:[-28,28,-yDepth],doors:[[-doorHalf,doorHalf]],height,zoom:3.743,
  spots:[['梯',-25.83,-26.42],['梯',25.83,-26.42],['餐',0,-23.592],['座',height?22.724:-23.65,-36.427]],
  steps:[[-inner.back,-inner.outer,inner.back-inner.edge,inner.outer-inner.start],
         [inner.edge,-inner.outer,inner.back-inner.edge,inner.outer-inner.start]]
}))
const fourthPlans:Plan[]=[0,fDeck].map(height=>({
  f:fourth,room:[0,fLength,-mainDepth],zoom:4.21,doors:[],height,
  spots:height?[['梯',3.975,-21.778],['餐',14.552,-19.7],['称',19.361,-15.884],['席',39.47,-24.37]]:
    [['梯',3.975,-21.778],['餐',14.76,-19.7],['餐',29.03,-19.7],['餐',40.991,-19.7]],
  steps:[[stairFour.u,-limit,stairFour.end-stairFour.u,limit-stairFour.d]]
}))
const ethnicRoom:Plan={f:ethnic,room:[startBay,ethnic.w,-ethnicBack],zoom:8.53,
  doors:[[ethnicDoor-ethnicWidth,ethnicDoor+ethnicWidth]],spots:[['餐',ethnicDoor,-12.524]]}
const dinerFloors:Plan[]=[0,LEVEL].map(height=>({
  f:second,room:[0,HALL,-DEPTH],doors:height?[]:[[...southDoor]],height,zoom:4.439,
  spots:height?[['梯',39.62,-15.583],['餐',2.039,-4.139],['餐',2.039,-13.661]]:[['梯',34.491,-15.521],['餐',25.41,-12.373],['咖',10.152,-12.295]],
  steps:[[stair.start,-stair.wall,stair.lip-stair.start,stair.wall-stair.edge]]
}))
const ballRoom:Plan={f:ping,room:[-half,half,-depth],doors:[[-entryWidth,entryWidth]],zoom:5.017,spots:[['拍',-5.48,-4.953]]}
const station:Plan={f:post,room:[.3,40.04,-11.69],doors:[[18.66,21.83]],zoom:6.7,spots:[['收',16.117,-3.92]]}
const plans:Record<string,Plan>={
  maths:{f:maths,room:[16.41,47.61,-17.12],doors:[[38.71,42.29]],zoom:6.211,
    spots:[['书',21.461,-11.48],['梯',terraceLift.u,terraceLift.ground+1],['摆',waveBase.u,waveBase.d]]},
  eleven:{f:hall.f,room:[hall.l,hall.r,hall.back],doors:[[hall.m-hall.gap,hall.m+hall.gap]],zoom:12.48,
    spots:[['展',hall.exhibit.u,hall.exhibit.d+.68],['座',hall.bench.u,hall.bench.d]]},
  bio:{f:bio,room:[0,50.38,-45.64],doors:[[outerDoor.l,outerDoor.r]],zoom:4.106,spots:[['展',26,-24.81]]},
  post:station,
  store:{f:store,room:[-.92,11.07,-14.48],doors:qDoors,zoom:10.4,spots:[['茶',9.35,-3.02],['购',3.31,-3.29]]},
  ward:{f:inpatient,room:[wardLobby.left,wardLobby.right,wardLobby.back],doors:[[wardEntry-wardLobby.half,wardEntry+wardLobby.half]],zoom:13.92,
    spots:[['座',4.949,-4.447],['询',11.946,-6.214],['柜',13.728,-2.527]]},
  clinic:{f:medical,room:[lobby.left,lobby.right,lobby.back],doors:[[entryU-lobby.half,entryU+lobby.half]],zoom:9.02,
    spots:[['药',2.009,-12.362],['眼',5.38,-16.221],['挂',8.933,-12.362]]},
  market:{f:market,room:[14.08,38.269,-18.649],doors:[[24.831,27.683]],zoom:6.87,spots:[['购',26.273,-3.981]]},
  yugu:{f:huang,room:[70.401,87.362,-17.63],doors:[[77.09,79.9],[84.75,86.85]],zoom:7.41,spots:[['购',78.391,-4.06]]}
}
const coffee:Plan[]=cafes.map(({f,u,x0,x1})=>({f,room:[x0+.183,x1-.18,-5.59],doors:[[u-1.229,u+1.229]],zoom:13.2,spots:[['咖',u,-3.89]]}))
const mint='#65ebc6',gold='#ffdb59',base='#0f2733',wall='#aac4ca',paper='#f1fbf8'
const shape=(ctx:CanvasRenderingContext2D,points:Point[])=>{
  ctx.beginPath()
  for(const p of points)ctx.lineTo(...p)
  ctx.closePath()
}
type Item={p:Point[],tag:string}
const viewCache=new WeakMap<Campus,Map<Plan,Item[]>>()
// Derive visible furniture and aisles from the actual collision volumes.
// Clip long building outlines to the floor before drawing.
function layout(world:Campus,plan:Plan){
  let byPlan=viewCache.get(world)
  if(!byPlan){byPlan=new Map();viewCache.set(world,byPlan)}
  let items=byPlan.get(plan)
  if(items)return items
  const {f,room:[l,r,z]}=plan
  const {x,z:v}=f.spot((l+r)*.5,z*.5)
  const range=Math.hypot(r-l,z)*.5+1
  const height=plan.height||0
  const onFloor=(b:Block)=>b.h>height+.64&&b.bottom<height+1.4&&!b.minRadius&&b.x1<x+range&&b.x2>x-range&&b.z1<v+range&&b.z2>v-range
  items=world.blocks.filter(onFloor).map(b=>({
    tag:b.tag,p:b.p.map(([x,z])=>{const q=f.toLocal(x,z);return [q.u,q.d] as Point})
  }))
  byPlan.set(plan,items)
  return items
}

export function interiorPlan(p:V2&{y:number}){
  const study=insideStudy(p)
  if(study)return studyPlans.get(study)![studyFloor(study,p)-1]
  if(inFourth(p))return fourthPlans[Number(p.y-fBase>=fDeck*.5)]
  if(inEthnic(p))return ethnicRoom
  if(insideYishan(p))return yFloors[Number(p.y-yBase>=yDeck/2)]
  if(inDiner(p.x,p.z)&&abovePad(p)<9.04)return dinerFloors[Number(abovePad(p)>=LEVEL/2)]
  if(insidePing(p))return ballRoom
  if(abovePad(p)>3.58)return
  if(inWard(p.x,p.z))return plans.ward
  if(inMathHall(p))return plans.maths
  if(inAtrium(p))return plans.bio
  if(hall.inside(p))return plans.eleven
  const key=inShop(p.x,p.z)
  if(!key)return
  return key==='coffee'?coffee[p.x<550?0:1]:plans[key]
}
export function drawInterior(c:CanvasRenderingContext2D,g:Game,yaw:number,time:number){
  if(g.books.available){libraryMap(c,g,yaw,time);return true}
  const theatre=theatrePlan(g.p)
  if(theatre&&!g.p.ride&&!g.p.gliding){theatreMap(c,theatre,yaw);return true}
  const p=g.p,plan=interiorPlan(p)
  if(!plan||p.ride||p.gliding)return false
  const {f,room:[l,r,z],zoom:k}=plan,round=g.parcels
  const a=f.toLocal(p.x,p.z)
  // Bias the camera towards the middle of a room without losing the player.
  const u=a.u+clamp((l+r)/2-a.u,-19/k,19/k),d=a.d+clamp(z/2-a.d,-34/k,34/k)
  const phi=Math.atan2(f.b[1]-f.a[1],f.b[0]-f.a[0])-yaw
  const cs=cos(phi),sn=sin(phi)
  const screen=(x:number,y:number):Point=>[95+k*((x-u)*cs-(y-d)*sn),95+k*((x-u)*sn+(y-d)*cs)]
  const [px,py]=screen(a.u,a.d)
  c.fillStyle=base;c.fillRect(0,0,190,190)
  c.save();c.translate(95,95);c.rotate(phi);c.scale(k,k);c.translate(-u,-d)
  if(plan.outline)shape(c,plan.outline)
  else {c.beginPath();c.rect(l,z,r-l,-z)}
  c.fillStyle='#324d56';c.fill()
  c.strokeStyle=wall;c.lineWidth=3/k;c.stroke()
  c.save();c.clip()
  for(const b of layout(g.world,plan)){
    shape(c,b.p)
    c.fillStyle=/台|药房|收费|挑战/.test(b.tag)?'#2a8b82':'#7996a0'
    c.fill();c.lineWidth=1.2/k;c.strokeStyle='#bbd1d4';c.stroke()
  }
  if(plan===station&&round&&!round.returning){
    c.fillStyle=gold;c.fillRect(parcelShelves[round.wanted]-.71,-9.521,1.42,3.73)
  }
  c.restore()
  const steps=(x:number,y:number,w:number,h:number)=>{
    c.fillStyle='#386b75';c.fillRect(x,y,w,h)
    c.strokeStyle='#b3dbde';c.lineWidth=.92/k;c.beginPath()
    for(let j=0;j<8;j++){
      if(w>h){c.moveTo(x+j*w/8,y);c.lineTo(x+j*w/8,y+h)}
      else {c.moveTo(x,y+j*h/8);c.lineTo(x+w,y+j*h/8)}
    }
    c.stroke()
  }
  plan.steps?.forEach(item=>steps(...item))
  if(f===third){
    c.fillStyle='#314951';c.fillRect(-front.start,0,2*front.start,-front.edge)
    for(const x of [-front.outer,front.start])steps(x,-front.back,front.outer-front.start,front.back-front.edge)
  }
  if(plan===fourthPlans[0]){
    c.fillStyle=mint
    for(const [x,s,gate] of [[0,-1,westGate],[fLength,1,eastGate]] as const){
      c.fillRect(x-.387,-gate.d-gate.width/2,.774,gate.width)
      shape(c,[[x+.56*s,-gate.d-.811],[x+.56*s,-gate.d+.811],[x+1.919*s,-gate.d]]);c.fill()
    }
  }
  if(plan===dinerFloors[0]){
    c.fillStyle=mint;c.fillRect(-.43,-westDoor[1],.859,westDoor[1]-westDoor[0])
    const m=-(westDoor[1]+westDoor[0])/2
    shape(c,[[-.56,m-.716],[-.56,m+.716],[-1.694,m]]);c.fill()
  }
  if(plan===plans.bio){
    c.fillStyle=mint
    c.fillRect(backDoor.l,z-.35,backDoor.r-backDoor.l,.7)
    for(const edge of [l,r])c.fillRect(edge-.35,crossing.end,.7,crossing.start-crossing.end)
  }
  for(const [x,y] of plan.doors){
    c.fillStyle='#245956';c.fillRect(x,-.15,y-x,1.873)
    c.fillStyle=mint;c.fillRect(x,-.19,y-x,.418)
    const m=(x+y)/2
    shape(c,[[m-.63,.644],[m+.63,.644],[m,1.441]]);c.fill()
  }
  c.restore()
  // Upright labels stay readable as the floor rotates with the camera.
  function tag(s:string,x:number,y:number,hue:string,small=false){
    const [a,b]=screen(x,y)
    const dist=Math.hypot(a-95,b-95)
    if(dist>85||Math.hypot(a-px,b-py)<16)return
    c.save();c.translate(a,b)
    c.beginPath();c.arc(0,0,small?9.61:12.88,0,TAU)
    c.fillStyle=hue;c.strokeStyle=base;c.lineWidth=1.98;c.fill();c.stroke()
    c.fillStyle=base
    c.font=small?'bold 15px Arial':'bold 16px "Microsoft YaHei",sans-serif'
    c.textAlign='center';c.textBaseline='middle';c.fillText(s,0,.83);c.restore()
  }
  if(plan===station)for(const [i,x] of parcelShelves.entries()){
    const done=!!round?.sectors.slice(0,round.index).includes(i)
    tag(String.fromCharCode(65+i),x,-7.74,round?.wanted===i?gold:done?mint:'#d3e1dd',true)
  }
  for(const [s,x,y] of plan.spots)tag(s,x,y,s==='上'||s==='下'||s==='收'&&round?.returning?gold:mint)
  if(f===third)for(const u of [-12.11,12.11])tag('梯',u,2.868,mint)
  if(plan.height!==undefined){
    c.fillStyle=base;c.fillRect(38,150,30,20)
    c.fillStyle=gold;c.font='bold 14px Arial';c.textAlign='center';c.textBaseline='middle'
    c.fillText((plan.level??(plan.height?2:1))+'F',53,160)
  }
  const next=plan===station?round?.goal:plan===plans.clinic&&!g.longLens?eyeBoard:undefined
  if(next){
    const {u,d}=f.toLocal(next.x,next.z)
    const [x,y]=screen(u,d),len=Math.hypot(x-95,y-95)
    c.save();c.lineWidth=3;c.strokeStyle=gold
    if(len>82){
      c.translate(95,95);c.rotate(Math.atan2(y-95,x-95))
      c.fillStyle=gold;c.strokeStyle=base;c.lineWidth=2
      shape(c,[[91,0],[73,-11],[76,0],[73,11]]);c.fill();c.stroke()
    }else{
      c.beginPath();c.arc(x,y,11.36+2.14*sin(time*5.65),0,TAU);c.stroke()
    }
    c.restore()
  }
  c.save();c.translate(px,py)
  c.fillStyle='#83ffe425';c.beginPath();c.moveTo(0,0);c.arc(0,0,36,-PI*.7,-PI*.3);c.fill()
  shape(c,[[0,-12],[9.5,10.1],[0,6],[-9.5,10.1]])
  c.fillStyle=paper;c.strokeStyle=base;c.lineWidth=2.411;c.fill();c.stroke();c.restore()
  return true
}
