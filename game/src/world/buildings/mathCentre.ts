import {shopFrame} from '../shopFrame'
import {padY} from '../grades'
import {clamp,heading,type V2} from '../../math'
import type {Campus} from '../campus'

// Long side on Zhiquan Rd, metres north along the stone façade and east
// towards the street. No changes to the recorded outline in yuquan.json.
export const MATH_CENTRE=288874059
export const maths=shopFrame(MATH_CENTRE,2,1)
export const mathDatum=padY(...maths.pt(40.5,0))
export const foyer=.396,bay=3.54,soffit=3.787
export const decks=[foyer+2*bay,foyer+4*bay,foyer+5*bay,foyer+6*bay]
export const mathHeight=decks[3]+.619
export const gateAxis=40.5,doorPlane=-1.498
const at=maths.spot(35.83,20.63)
export const mathGate=maths.spot(gateAxis,doorPlane)
export const mathArrival={...at,name:'永谦数学大楼',zone:'数学中心 · 智泉路',yaw:heading(at,mathGate)}
export const mathCourt=[maths.box(31.13,49.94,-.17,14.084),maths.box(35.816,45.188,13.54,17.197),
  maths.box(2.86,65.017,.3,2.142),maths.box(47.534,68,5.67,8.067)]
export const mathGrove=[[-1.829,3.72,.649,3],[4.07,6.19,.611,3],[10.461,4.294,.52,0],[16.77,6.214,.724,3],
  [23.754,5.523,.661,0],[28.613,7.907,.538,0],[53.416,10.268,.881,0],[63.107,11.94,.811,0]]
  .map(([u,d,s,k])=>({...maths.spot(u,d),s,k}))
export const stoneSign={u:28.718,d:12.514}
export const porch={left:34.62,right:46.38,depth:5.681,n:5,tread:.407}
const first=padY(...maths.pt(gateAxis,porch.depth))+.029
export const stepRise=(mathDatum+foyer-first)/porch.n
export const terraceLift={u:29.08,ground:-16.861,top:-18.812}
export const liftStops=[maths.spot(terraceLift.u,terraceLift.ground+1.71),maths.spot(terraceLift.u-1.041,terraceLift.top+3.354)]
export const stacks=[18.04,20.262,22.484,24.706]
export const tubs=[[17.76,-16.04,.92],[27.517,-2.571,1.17],[45.984,-15.645,1.31],[46.577,-2.3,.94],[34.98,-15.983,1.26]]
export const tables=[[19.183,-4.27],[23.74,-4.27]]
export const waveBase={u:44.682,d:-9.428,w:2.537,l:5.604}
export const waveSpot=maths.spot(waveBase.u,waveBase.d)
export const alcoves=[[16.873,46.774,-17.169,-16.861],[16.418,16.873,-16.87,-1.194],
  [47.38,48.13,-17.43,-1.16],[16.721,36.648,-1.459,-1.202],[44.352,47.53,-1.459,-1.202],
  [26.784,26.961,-16.861,-9.636],[26.784,26.961,-5.479,-1.279]]
export const shade={left:4.959,right:30.637,front:-6.542,back:-22.518,top:21.94}
export const pergolaPiers=[5.653,17.798,29.938].flatMap((u,i)=>[-7.157,-14.516,-21.862]
  .filter((_,j)=>i!==2||j!==2).map(d=>({u,d,low:decks[i]})))
// u0,u1,d0,d1,sill,roof. Narrow rear strip, two OSM setbacks, four distinct
// roof levels. The centre is open below the second floor.
export const wings=[
  [0,4.51,-5.671,-1.247,-.72,decks[0]],[4.51,16.41,-25.032,-1.247,-.72,decks[0]],
  [16.41,24.61,-25.032,-16.88,-.72,decks[1]],[16.41,24.61,-16.88,-1.247,soffit,decks[1]],
  [24.61,32.49,-25.032,-16.88,-.72,decks[2]],[24.61,32.49,-16.88,-1.247,soffit,decks[2]],
  [32.49,41.41,-25.032,-16.88,-.72,decks[3]],[41.41,47.38,-17.514,-16.88,-.72,decks[3]],
  [32.49,47.38,-16.88,-1.247,soffit,decks[3]],[47.38,67.96,-17.514,-1.247,-.72,decks[3]],
  [26.872,31.366,-23.342,terraceLift.top,decks[2],21.715]
]
export const porticoPosts=[.44,8.407,16.367,24.549,32.533,48.454,55.009,61.43,67.562]
export const cornices=[[0,16.41,2],[16.41,24.61,4],[24.61,32.49,5],[32.49,67.96,6]]
export const roofRails=[
  [0,16.41,-.24,-.24,0],[.23,.23,-5.447,-.24,0],[.23,4.741,-5.447,-5.447,0],
  [4.741,4.741,-24.815,-5.447,0],[4.741,16.413,-24.815,-24.815,0],
  [16.505,24.61,-.24,-.24,1],[16.505,24.61,-24.815,-24.815,1],
  [16.505,16.505,-24.815,-19.19,1],[16.505,16.505,-17.081,-.24,1],
  [24.745,32.49,-.24,-.24,2],[24.745,32.49,-24.815,-24.815,2],
  [24.745,24.745,-24.815,-8.52,2],[24.745,24.745,-6.26,-.24,2]
]
// Unverified roof access, designed as a connected walking route. Model,
// ray queries and locomotion use the same individual treads and landings.
function stairs(index:number,u:number,d:number,sign:number,runs:number){
  const base=decks[index],top=decks[index+1],w=2.118
  const n=21*runs,rise=(top-base)/n,steps=[]
  let edge=d
  for(let i=1;i<=n;i++){
    const width=i===n?2.122:i%21===0?1.562:.312
    const end=edge+sign*width
    steps.push({a:Math.min(edge,end),b:Math.max(edge,end),y:base+i*rise})
    edge=end
  }
  return {u,w,base,top,steps,start:d,end:edge,sign}
}
export const mathStairs=[stairs(0,15.368,-3.05,-1,2),stairs(1,23.568,-14.705,1,1)]
export type Visitor=V2&{y:number}
export function inMathHall(p:Visitor,extra=0){
  if(p.x< -177-extra||p.x> -143+extra||p.z> -402+extra||p.z< -422-extra||p.y>=mathDatum+soffit)return false
  const {u,d}=maths.toLocal(p.x,p.z)
  return u>=16.41-extra&&u<=47.62+extra&&d>=-17.1-extra&&d<=-1.207+extra
}
export function onMathTerrace(p:Visitor){
  if(p.x< -193||p.x> -159||p.z> -403||p.z< -430||p.y<mathDatum+decks[0]-.31)return false
  const {u,d}=maths.toLocal(p.x,p.z)
  return u>0&&u<32.535&&d<=0&&d>=(u>4.5?-25.032:-5.671)
}
export function mathApproach(x:number,z:number){
  if(x< -202||x> -119||z< -432||z> -380)return false
  const {u,d}=maths.toLocal(x,z)
  return u>=-.42&&u<68.128&&d>=-25.24&&(d<2.75||u>29&&u<51.1||u<5.5&&d>9&&d<15)
}
export function mathSteps(x:number,z:number,rel:number){
  if(x< -180||x> -143||z< -426||z> -396)return 0
  const {u,d}=maths.toLocal(x,z)
  if(rel<decks[0]&&u>=16.41&&u<=47.5&&d>=-16.93&&d<=-1.247)return foyer
  if(rel<decks[0]&&u>=porch.left&&u<=porch.right&&d>=-1.253&&d<=porch.depth){
    const tread=clamp(Math.floor((porch.depth-d)/porch.tread),0,porch.n-1)
    return mathDatum-padY(x,z)+foyer-(porch.n-1-tread)*stepRise
  }
  if(rel>decks[0]-.32)for(const a of mathStairs){
    if(rel<a.base-.313||Math.abs(u-a.u)>a.w*.5)continue
    for(const t of a.steps)if(d>=t.a&&d<=t.b&&rel>t.y-.532)return t.y
  }
  return 0
}
export function mathSolids(w:Campus){
  const box=(a:number,b:number,c:number,d:number,y:number,h:number,tag='永谦数学大楼',min=0)=>
    w.solid(maths.box(a,b,c,d),h,tag,y,min,mathDatum)
  const marker=maths.spot(stoneSign.u,stoneSign.d)
  w.post(marker.x,marker.z,.456,2.38,'数学楼导视')
  for(const [a,b,c,d,y,h] of wings)box(a,b,c,d,y,h)
  for(const [a,b,c,d] of alcoves)box(a,b,c,d,-1,soffit,'阅览室')
  for(const [a,b,n] of cornices){
    const h=foyer+n*bay
    box(a,b,-1.247,-.02,soffit,h)
    if(n===6)box(a,b,-.47,-.013,h,mathHeight,'女儿墙')
  }
  for(const u of porticoPosts)box(u-.364,u+.364,-1.261,-.037,-1,soffit,'石柱')
  const {left:l,right:r,depth}=porch
  box(l,r,-1.23,depth,-1,foyer,'数学楼台阶',.366)
  box(34.168,46.832,-1.251,4.514,3.789,4.34,'数学楼雨篷')
  box(38.715,42.285,doorPlane-.08,doorPlane+.082,-1,2.872,'阅览室请步行',.366)
  for(const s of [-1,1]){
    const x=gateAxis+s*2.794
    box(x-1.017,x+1.017,doorPlane-.089,doorPlane+.082,-1,soffit,'门厅侧玻璃')
  }
  for(const [u,d,s] of tubs)box(u-.483*s,u+.483*s,d-.478*s,d+.478*s,foyer,foyer+.662*s,'花盆')
  for(const u of stacks)box(u-.364,u+.364,-15.58,-9.429,foyer,foyer+2.166,'期刊架')
  for(const [u,d] of tables)box(u-1.624,u+1.624,d-1.41,d+1.41,foyer,foyer+.974,'阅览桌')
  const {u,d,w:width,l:len}=waveBase
  box(u-width*.5,u+width*.5,d-len*.5,d+len*.5,foyer,foyer+2.741,'摆波展台')
  for(const {u,d,low} of pergolaPiers)box(u-.411,u+.411,d-.411,d+.411,low,shade.top,'格架柱')
  const {left,right,front,back,top}=shade
  for(const d of [front,back])box(left,right,d-.31,d+.31,top-.992,top,'白色格架')
  box(left,right,-14.774,-14.253,top-.923,top-.21,'格架横梁')
  for(let i=0;i<=14;i++){
    const u=left+(right-left)*i/14,v=i===0||i===14
    const w=v?.31:.097
    box(u-w,u+w,back-.06,front+.06,top-(v?.992:.31),top,'白色格架')
  }
  for(const [a,b,c,d,i] of roofRails)box(a-.088,b+.088,c-.092,d+.092,decks[i],decks[i]+1.075,'露台栏杆')
  for(const {u,w,base,steps} of mathStairs){
    for(const t of steps){
      // Riser entry is governed by mathSteps. Only wall off high tread
      // sections from below, so a walker can approach from either end.
      if(t.y-base>.563)box(u-w/2,u+w/2,t.a,t.b,base,t.y-.47,'露台阶梯')
      box(u-w/2-.049,u-w/2+.051,t.a,t.b,t.y-.18,t.y+.93,'楼梯扶手')
    }
  }
}
