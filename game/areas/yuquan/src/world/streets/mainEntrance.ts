import {sites} from '../survey'
import {clamp,rect,type Point} from '../../math'
import type {Campus} from '../campus'

// Long side of the plaza faces Yugu Road. The planters on the curb
// terminate before the paired car lanes. The entry path passes the cedar.
export const curbFlowerBoxes=Array.from({length:17},(_,i)=>{
  const tall=i%4===0
  return {x:(i-8)*1.286-.243,z:28.917+.014*i,w:tall?1.05:1.302,h:tall?.881:.621,tall}
})
export const gatePlanter={x:14.369,z:15.887,w:4.658,d:12.21}
export const eastPiers={middle:3.12,thickness:.58,z:-3.927,width:.753}
export const sideTurnstiles=[9.455,10.503,11.554]
export const gateTrafficPosts:Point[]=[[-11.645,28.203],[13.852,27.621]]
// The real tree stays at its survey point. The chase camera needs space
// for low boughs and the near plane, while walkers only hit the trunk.
export const cedarBase=1.02,cedarRise=6.22
export const branchReach=(t:number,variation:number)=>(1.7+.34*variation)*(1-t)**.74+.067
export function cedarInView(x:number,z:number,height:number){
  const dx=x-sites.cedar.x,dz=z-sites.cedar.z
  const d2=dx*dx+dz*dz
  if(d2>6.25||height<.57||height>cedarBase+cedarRise+.43)return false
  const radius=branchReach(clamp((height-cedarBase-.53)/cedarRise),1)+.36
  return d2<radius*radius
}
export const gateBedTrees:Point[]=[[-14.408,12.705],[14.255,13.297]]
export const apron:Point[]=[
  [-19.331,27.573],[-12.496,28.596],[7.223,29.551],[15.416,28.589],[20.949,21.436],
  [26.274,25.365],[31.411,30.528],[42.748,30.86],[42.811,49.102],[24.51,49.712],
  [15.997,51.466],[11.37,55.014],[8.647,64.865],[8.614,77.757],[-10.555,77.677],
  [-10.899,65.342],[-13.35,60.07],[-19.132,58.024],[-28.221,56.88],
  [-28.375,40.486],[-21.541,36.593]
]
// Sight line from mid-plaza between the two turnstile passages.
export const eastGatePath:Point[]=[
  [13.554,38.142],[12.643,31.332],[11.677,29.297],[10.74,26.348],
  [5.248,25.431],[4.739,18.351],[.1,13.118],[0,0],[0,-18]
]
export const gateSolids:[number,number,number,number,number][]=([-1,1]).flatMap((s):[number,number,number,number,number][]=>[
  [s*7.67,3.661,3.04,2.294,9.412],[s*7.67,-.844,3.04,6.813,3.236],
  [s*6.515,eastPiers.z,.754,eastPiers.width,6.312],[s*eastPiers.middle,eastPiers.z,eastPiers.thickness,eastPiers.width,6.754],
  [s*15.405,-.231,7.18,5.136,3.715],[s*29.4,4.7,9.26,.76,3]
])
export function squareWalls(w:Campus){
  w.solid(rect(0,0,14.551,9.682),8.997,'门楣',6.04)
  w.solid(rect(-.243,29.028,21.742,.818),.62,'花箱')
  for(const [x,z,width,d,h] of gateSolids)w.solid(rect(x,z,width,d),h,'校门')
  const p=gatePlanter
  for(const s of [-1,1]){
    const wall=(x:number,z:number,u:number,v:number,h:number,name='校门',bottom=-1)=>
      w.solid(rect(s*x,z,u,v),h,name,bottom)
    wall(13.393,.32,12.533,7.272,5.876,'门廊',4.711)
    wall(19.05,.12,1.297,7.872,6.453,'侧门立柱')
    wall(15.31,3.371,6.149,1.433,1.238,'门旁绿篱')
    wall(15.304,2.523,5.877,.571,4.218,'浮雕')
    wall(p.x,p.z,p.w,p.d,.468,'校门花坛')
    w.post(7.94*s,5.5,.409,1.597,'盆栽')
    for(const u of sideTurnstiles)wall(u,-1.179,.188,1.38,1.21,'闸机')
    w.solid(rect(10.47*s,-1.179,2.832,1.35),3.237,'人行通道',-1,.45)
  }
  for(const v of gateTrafficPosts)w.post(...v,.105,4.1,'路口灯杆')
}
