import type {Campus} from '../campus'
import data from '../../data/yuquan.json'
import {clockwise} from '../buildingEntry'
import {type Point,distance,line,heading,segmentDistance} from '../../math'
import {coordinateFrame} from '../shopFrame'
import {eastWalls,eastBlock} from './eastDorms'
import {strip} from '../survey'

// Building number, footprint, front edge, fraction along it, floor count,
// distance out to arrival, offset along the wall, surrounding street.
// One exterior visit serves both halves of the attached 14–15 block.
type Approach=[number,number,number,number,number,number,number,string]
const entries:Approach[]=[
  [7,28664322,3,.569,4,15.154,0,'游泳池与田径场之间'],
  [9,28664319,1,.39,6,7.017,-1.628,'七舍北侧'],
  [10,28664320,1,.435,6,9.484,-2.472,'十一舍南侧'],
  [11,28907112,1,.496,5,10.243,-.857,'树人路 · 靓园东侧'],
  [13,529015061,2,.5,5,10.939,-1.411,'六舍西侧'],
  [14,255607731,1,.452,5,10.631,-.632,'六舍与三十二舍之间'],
  [16,28907113,2,.478,5,10.739,-.842,'二食堂东侧'],
  [17,28907115,2,.489,5,10.068,-1.878,'二食堂东侧'],
  [18,28907116,2,.49,5,10.481,-1.3,'网球场东侧'],
  [19,28907117,2,.493,5,9.826,-2.063,'网球场东侧'],
  [20,529015063,2,.522,4,11.731,1.752,'老和山麓 · 二十一舍南侧'],
  [21,529015067,1,.487,4,10.103,1.778,'老和山麓 · 二十舍北侧'],
  [22,529015070,1,.51,4,11.157,2.013,'老和山麓 · 二十七舍南侧'],
  [23,529015076,1,.516,6,11.632,-.316,'国际学生宿舍 · 北门西侧'],
  [24,529015074,2,.495,6,11.382,-.387,'国际学生宿舍 · 北门西侧'],
  [25,526831019,0,.503,6,7.115,2.4,'体苑路 · 四食堂东侧'],
  [26,526831018,0,.5,6,7.404,1.719,'体苑路 · 三十舍西侧'],
  [27,255607734,2,.493,6,7.389,1.814,'老和山麓 · 八舍后排'],
  [28,255607733,2,.499,6,5.447,-1.103,'老和山麓 · 八舍后排'],
  [29,255607732,1,.492,6,7.946,1.863,'老和山麓 · 八舍后排']
]
const num=(n:number):string=>n<10?'零一二三四五六七八九'[n]:(n>=20?num(Math.floor(n/10)):'')+'十'+(n%10?num(n%10):'')
export const dorms=entries.map(([no,id,face,t,floors,depth,shift,zone],i)=>{
  const poly=clockwise(data.buildings.find(v=>v.id===id)!.p as Point[])
  const a=poly[face],b=poly[(face+1)%poly.length],len=distance(a,b),p=line(a,b,t)
  const u=(b[0]-a[0])/len,v=(b[1]-a[1])/len
  const point=(x:number,z:number):Point=>[p[0]+x*u-z*v,p[1]+x*v+z*u]
  const [x,z]=point(shift,depth),plot={x:point(0,-3.67)[0],z:point(0,-3.67)[1]}
  const name=no===14?'十四舍 · 十五舍':num(no)+'舍'
  const place={name,x,z,yaw:heading({x,z},{x:p[0],z:p[1]}),zone,plot}
  const pitched=no>=27||no===7
  const wall=(no===7?3.277:no>=16&&no<=22?3.046:3.127)*floors+.428
  const h=wall+(pitched?no===7?3.21:2.61:.474)
  const breadth=no===14?5.163:no===7?9.769:7.105
  return {no,id,face,shift,t,floors,poly,point,p,len,place,pitched,wall,h,breadth,index:i===0?66:115+i}
})
export type Dorm=typeof dorms[number]
// Parking faces the lane along the pool, between trees. Leave both the
// marked footpath and the driveway beside the dorm entrance clear.
export const sevenLane=coordinateFrame([[191,-37.63],[277,-36.168]])
const strips=[
  {x:195.313,colors:['#becad2','#343b40']},
  {x:229.084,colors:['#8e4d4a','']},
  {x:251.988,colors:['#374550','','#d6dbda']},
  {x:265.038,colors:['#96887b','#dde1e1']},
  {x:272.956,colors:['','#2e3941']}
]
const bay=3.093
export const sevenBays=strips.flatMap(({x,colors})=>colors.map((paint,i)=>{
  const u=x-sevenLane.a[0]+i*bay,pt=sevenLane.spot(u,0)
  const yaw=heading(pt,sevenLane.spot(u,i%2?1:-1))
  return {u,pt,paint,yaw,half:bay/2}
}))
export const sevenAprons=strips.map(({x,colors})=>{
  const start=x-sevenLane.a[0]-bay*.5
  return sevenLane.box(start-.206,start+bay*colors.length+.206,-3.059,3.234)
})
export const sevenTrees=[
  [188.721,-41.302,.91,5],[196.408,-44.802,.642,0],[202.155,-46.38,.571,5],
  [209.74,-46.32,.696,0],[216.78,-46.11,.661,5],[224.15,-44.637,.523,1],
  [251.961,-44.385,.629,5],[259.332,-45.022,.589,0],[270.33,-43.366,.898,5]
] as const
export const dormStops=dorms.slice(1).map(q=>q.place)
export const dormIds=Object.fromEntries(dorms.map(d=>[d.index,d.id]))
export const dormPitch=Object.fromEntries(dorms.slice(1).map(d=>[d.index,-.176]))
export const dormById=new Map(dorms.map(d=>[d.id,d]))

// Remaining access walks, inferred between mapped roads and entrances.
// Their widths never add a large vehicle shortcut across a residence court.
export const dormPaths:[number,Point[]][]=[
  [3.41,[[307,-520.5],[326,-522.2],[347,-524.5],[376,-527.2],[406,-526.6],[416,-519.4],[429,-517.23],[445,-515.89],[459.38,-514.19],[473.23,-513.64],[477.17,-513.1]]],
  [2.89,[[397.3,-493.4],[397,-509.1],[407.91,-516.8],[416,-519.4]]],
  [2.36,[[445.01,-515.89],[443.77,-544.45]]],
  [2.35,[[473.23,-513.64],[471.14,-542.21]]],
  [2.34,[[477.17,-513.1],[487,-512.86],[499.72,-514.77],[506.1,-509.1],[507.22,-474.9],[507.82,-451.04]]],
  [2.75,[[526.98,-449.886],[527.414,-459.762]]],
  [2.84,[[553.7,-449.8],[554.621,-459.93]]],
  [2.55,[[568.43,-426.825],[569.447,-417.8],[585.2,-417.8]]],
  [2.76,[[667.544,-445.09],[669.02,-464.1],[685.77,-466.53],[713.73,-466.39],[732.71,-467.34]]],
  [2.856,[[685.77,-466.53],[679.07,-441.68],[649.29,-444.537],[636.3,-448.4]]],
  [3.22,[[713.408,-466.766],[713.4,-439.02],[732.58,-441.92]]],
  [3.42,[[500.913,-143.9],[502,-131.79]]],
  [3.42,[[536.075,-144.44],[536.36,-132.96]]],
  [3.42,[[572.073,-145.24],[572.07,-134.75]]],
  [3.42,[[607.559,-146],[607.046,-136.43]]],
  [2.892,[[354.67,-32.47],[353.91,-83.73],[354,-133.58],[353.895,-138.99]]],
  [3.16,[[395.32,-83.63],[385.34,-84.21]]],
  [3.55,[[676.91,-284.03],[677.56,-277.09]]],
  [3.55,[[717.49,-285.79],[717.74,-278.45]]],
  [3.49,[[696.23,-285.16],[697.85,-219.55]]],
  [2.71,[[307.68,-80.613],[312.017,-80.492]]],
  [2.8,[[235.782,-31.544],[235.81,-51.697]]],
  [2.95,[[347.301,-524.443],[347.271,-534.319]]],
  [2.95,[[376.112,-527.267],[376.147,-536.471]]],
  [2.95,[[404.102,-526.711],[403.713,-538.112]]],
  [2.95,[[429.514,-517.33],[429.487,-523.862]]],
  [2.75,[[459.38,-514.19],[459.491,-519.19]]],
  [2.7,[[474.098,-528.84],[480.57,-529.17]]],
  [2.92,[[685.77,-466.53],[687.97,-474.129]]],
  [2.92,[[713.734,-466.399],[715.16,-474.78]]],
  [3.47,[[417.308,-85.52],[395.47,-85.19]]]
]
export function atDormPath(x:number,z:number,margin=.97){
  if(x<225||x>740||z< -556||z> -22)return false
  for(const [w,p] of dormPaths)for(let j=1;j<p.length;j++){
    if(segmentDistance(x,z,p[j-1],p[j])<w*.5+margin)return true
  }
  return false
}
export function dormCollision(world:Campus){
  for(const dorm of dorms){
    const {point,breadth,no}=dorm
    if(eastBlock(no))eastWalls(world,dorm)
    const d=no===7?3.893:2.653
    world.solid(strip(point(-breadth*.5,d*.5),point(breadth*.5,d*.5),d),3.993,'宿舍门檐',3.366)
    for(const s of [-1,1])world.solid(strip(point(s*(breadth/2-.383),.2),point(s*(breadth/2-.383),.911),.523),3.56,'宿舍门柱')
  }
}
