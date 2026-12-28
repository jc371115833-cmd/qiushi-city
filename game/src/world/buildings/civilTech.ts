import {clamp,heading,type Point} from '../../math'
import {padY} from '../grades'
import {shopFrame} from '../shopFrame'
import type {Campus} from '../campus'

// The university PDF labels this site 29. E-Campus identifies this as
// the seven-storey Civil Engineering building (YQ107), not the former
// instrument works on Chongde Road. Preserve the existing visit index.
export const civilTech=shopFrame(526831011,2,3)
const f=civilTech
export const recess={a:9.53,b:21.234,back:-26.01,end:-16.21}
const {a,b,back,end}=recess
export const civilTechOutline=[
  [f.w,back],[b,back],[b,end],[a,end],[a,back],[0,back],[0,0],[f.w,0]
].map(([u,d])=>f.pt(u,d))
export const civilBase=padY(...f.pt(13,0))
export const civilFloors=7,civilFirst=4.352,civilRise=3.482,civilRoof=civilFirst+civilRise*(civilFloors-1)+.611
export const penthouses:[number,number,number,number][]=[
  [1.359,7.464,-23.998,-18.303],[22.574,29.455,-10.254,-5.157]
]
export const plantHeight=2.815
export const drum={u:4.912,d:1.253,r:4.152,eave:4.232,cap:5.97,span:4.929,segments:32}
export const ring=(r:number,i:number):Point=>{
  const t=2*Math.PI*i/drum.segments
  return [drum.u+r*Math.sin(t),drum.d+r*Math.cos(t)]
}
export const drumRing=(r:number)=>Array.from({length:drum.segments},(_,i)=>f.pt(...ring(r,i)))
export const port={mid:15.43,left:11.632,right:19.228,depth:3.496,landing:.309,tread:.411,steps:3,rise:.163,
  soffit:3.824,canopy:4.136,reach:3.679,rampEnd:26.284,rampIn:.344}
const t=port
export const flatEdge=t.depth-t.steps*t.tread
export const porchLight:Point=[t.right+.887,2.643]
export const porchPiers=[t.left+.421,t.right-.421].map(u=>({u,d:1.877,w:.599}))
export const entranceRatio:[number,number]=[6,t.mid/f.w]
export const civilDoor=f.spot(t.mid,0)
const spawn=f.spot(t.mid,10.688)
export const civilVisit={name:'土木科技楼',...spawn,yaw:heading(spawn,civilDoor),zone:'智泉路 · 教五北侧'}
export const civilPaving=[
  f.box(-1.714,t.left,.003,4.877),f.box(t.left,27.261,.012,4.862),
  f.box(t.left+.973,t.right+.43,4.853,10.515),f.box(25.323,28.015,4.855,10.51),
  f.box(-3.722,-.231,-30.551,4.878),f.box(-.241,f.w+3.441,-31.212,back-.01),
  f.box(a,b,back-.021,end),f.box(f.w+.014,f.w+3.438,back,3.813),
  f.box(26.499,f.w+.048,.01,3.812)
]
export const rearDoor={u:(a+b)/2,depth:1.908,width:4.314,bottom:3.013,top:3.161}
const bikePositions:[number,number,number,string][]=[
  [11.276,-18.065,-.149,'#d19544'],[12.226,-18.146,.153,'#375458'],
  [18.714,-18.069,-.13,'#a84135'],[19.744,-18.132,-.082,'#82a1be']
]
export const civilRides=bikePositions.map(([u,d,yaw,paint],i)=>({...f.spot(u,d),yaw,paint,
  kind:i===0||i===3?'bike' as const:'scooter' as const}))
export const civilRail=[t.right+.017,t.rampEnd-.165] as const
export function rampLevel(u:number,d:number){
  const drop=padY(...f.pt(t.rampEnd,d))-civilBase+.028
  return t.landing+clamp((u-t.right)/(t.rampEnd-t.right))*(drop-t.landing)
}
export function civilSteps(x:number,z:number){
  const {u,d}=f.toLocal(x,z)
  if(u<t.left||u>t.rampEnd||d<0||d>t.depth)return 0
  const base=civilBase-padY(x,z)
  if(u>t.right){
    if(d<t.rampIn||d>flatEdge)return 0
    return Math.max(0,base+rampLevel(u,d))
  }
  const j=Math.max(0,t.steps-1-Math.floor((t.depth-d)/t.tread))
  return base+t.landing-j*t.rise
}

export function civilTechSolids(w:Campus){
  w.solid(drumRing(drum.r),drum.eave,'土木科技楼圆厅',-1,0,civilBase)
  const {eave,cap,span}=drum
  // The outside rim is higher than an upright rider. Concentric ledges
  // let a glider settle close to the curved surface from any direction.
  for(let i=0;i<9;i++){
    const r=span*(9-i)/9,h=eave+(cap-eave)*(1-(r/span-1/18)**2)
    w.solid(drumRing(r),h,'土木科技楼圆顶',eave-.182,0,civilBase)
  }
  w.solid(f.box(t.left-.448,t.right+.448,0,t.reach),t.canopy,'土木科技楼雨棚',t.soffit,0,civilBase)
  for(const {u,d,w:size} of porchPiers){
    const r=size*.5
    w.solid(f.box(u-r,u+r,d-r,d+r),t.soffit,'土木科技楼门柱',-1,0,civilBase)
  }
  w.post(...f.pt(...porchLight),.136,3.694,'土木科技楼灯柱')
  w.solid(f.box(t.left,t.right,0,.462),t.soffit,'楼宇',-1,0,civilBase)
  const r=rearDoor
  w.solid(f.box(r.u-r.width/2,r.u+r.width/2,end-r.depth,end),r.top,'土木科技楼后门雨棚',r.bottom,0,civilBase)
  for(const s of penthouses)w.solid(f.box(...s),civilRoof+plantHeight,'土木科技楼屋顶机房',civilRoof,0,civilBase)
  for(const d of [t.rampIn,flatEdge]){
    const [lo,hi]=civilRail
    for(let j=0;j<6;j++){
      const u=lo+(hi-lo)*j/6,v=lo+(hi-lo)*(j+1)/6
      w.solid(f.box(u,v,d-.046,d+.046),rampLevel((u+v)*.5,d)+.935,'缓坡扶手',-.644,0,civilBase)
    }
  }
}
