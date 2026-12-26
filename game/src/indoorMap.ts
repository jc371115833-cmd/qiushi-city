import {abovePad} from './grades'
import {type Campus,type Block} from './campus'
import type {Game} from './game'
import {entryU,eyeBoard,lobby,medical} from './clinic'
import {cafes,type StreetFrame} from './highStreet'
import {clamp,cos,PI,sin,TAU,type Point,type V2} from './math'
import {inShop,market,parcelShelves,post,qDoors,store} from './service'
import {huang} from './yuguShops'

type Plan={f:StreetFrame,room:[number,number,number],doors:number[][],zoom:number,spots:[string,number,number][]}
const station:Plan={f:post,room:[.3,40.04,-11.69],doors:[[18.66,21.83]],zoom:6.7,spots:[['收',16.117,-3.92]]}
const plans:Record<string,Plan>={
  post:station,
  store:{f:store,room:[-.92,11.07,-14.48],doors:qDoors,zoom:10.4,spots:[['茶',9.35,-3.02],['购',3.31,-3.29]]},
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
  const onFloor=(b:Block)=>b.h>.64&&b.bottom<1.4&&!b.minRadius&&b.x1<x+range&&b.x2>x-range&&b.z1<v+range&&b.z2>v-range
  items=world.blocks.filter(onFloor).map(b=>({
    tag:b.tag,p:b.p.map(([x,z])=>{const q=f.toLocal(x,z);return [q.u,q.d] as Point})
  }))
  byPlan.set(plan,items)
  return items
}

export function interiorPlan(p:V2&{y:number}){
  if(abovePad(p)>3.58)return
  const key=inShop(p.x,p.z)
  if(!key)return
  return key==='coffee'?coffee[p.x<550?0:1]:plans[key]
}
export function drawInterior(c:CanvasRenderingContext2D,g:Game,yaw:number,time:number){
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
  c.fillStyle='#324d56';c.fillRect(l,z,r-l,-z)
  c.strokeStyle=wall;c.lineWidth=3/k;c.strokeRect(l,z,r-l,-z)
  c.save();c.beginPath();c.rect(l,z,r-l,-z);c.clip()
  for(const b of layout(g.world,plan)){
    shape(c,b.p)
    c.fillStyle=/台|药房|收费|挑战/.test(b.tag)?'#2a8b82':'#7996a0'
    c.fill();c.lineWidth=1.2/k;c.strokeStyle='#bbd1d4';c.stroke()
  }
  if(plan===station&&round&&!round.returning){
    c.fillStyle=gold;c.fillRect(parcelShelves[round.wanted]-.71,-9.521,1.42,3.73)
  }
  c.restore()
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
  for(const [s,x,y] of plan.spots)tag(s,x,y,s==='收'&&round?.returning?gold:mint)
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
