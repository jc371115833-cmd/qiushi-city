import features from '../../data/yuquan.json'
import {type Point,type V2,heading,clamp,lerp} from '../../math'
import {coordinateFrame,shopFrame} from '../shopFrame'
import type {Campus} from '../campus'

export const QF=633586843,EXIT_C=1010987046
export const qfTowers=[633586839,633586841]
export const qfHomes=[635231935,635231936,635231938]
export const streetHeights:Record<number,number>={
  [QF]:4.914,[EXIT_C]:3.899,[qfTowers[0]]:56.144,[qfTowers[1]]:56.144,
  [qfHomes[0]]:16.77,[qfHomes[1]]:16.77,[qfHomes[2]]:16.77
}
export const xixiWay=features.roads.find(r=>r.id===1372428459)!.p as Point[]
export function xixi(z:number,offset=0){
  for(let i=1;i<xixiWay.length;i++){
    const [x,a]=xixiWay[i-1],[v,b]=xixiWay[i]
    if(z<=b)return lerp(x,v,clamp((z-a)/(b-a)))+offset
  }
  return xixiWay.at(-1)![0]+offset
}
// The narrow corner by 635228135 leaves only 5.2 m east of the surveyed
// centreline. Shift the lane paint and vehicle paths together through that bend.
export function roadway(z:number,u=0){
  const squeeze=clamp(Math.min((z+159.5)/43.9,(-78.5-z)/22.1))
  return xixi(z,u-clamp((u+2)/7)*squeeze*1.532)
}
export const xixiPoint=(z:number,u=0):Point=>[xixi(z,u),z]
export const oldRow=coordinateFrame([[851.66,-399.68],[848.07,-380.178]])
export const cycles=coordinateFrame([[859.817,-441.62],[857.328,-428.74]])
export const qf=shopFrame(QF,3,12)
export const metro=shopFrame(EXIT_C,2,1)
export const qfSteps=[0,11.46,17.556,23.479,32.79,41.54,46.51,54.108,64.976,qf.w]
export const northTea=5.665
export const goodmePoint={...qf.spot(northTea,1.673),name:'古茗 · 玉泉北门店',yaw:heading(qf.spot(4,3),qf.spot(4,0))}
export const streetWalks=[
  qf.box(-8.55,qf.w+5.26,-.518,9.445),metro.box(-6.35,11.664,-18.55,8.996),
  oldRow.box(-10.43,23.183,-.25,5.305),cycles.box(-6.182,22.741,0,4.711),
  [[888.51,-539.31],[905.52,-533.78],[918.63,-533.74],[923.19,-548.82],[881.33,-557.53],[877.85,-539.69]] as Point[],
  [[886.44,-575.744],[936.05,-565.93],[936.04,-575.85],[884.86,-587.35]] as Point[]
]
export const streetRows=[oldRow.box(0,oldRow.w,-4.22,0),cycles.box(0,cycles.w,-3.78,0)]
export const northRoads:Point[][]=[
  [xixiPoint(-552.54),qf.pt(-6.874,4.586),qf.pt(11,4.958),qf.pt(35,4.699),qf.pt(qf.w+1,4.412),[863.44,-452.22]],
  [[883.87,-534.12],[913.98,-544.928],[922.981,-550.382],[927.51,-557.643],[931.412,-575.58],metro.pt(1.92,3.689)],
  [[833.311,-375.773],[844.582,-376.777],oldRow.pt(13.96,2.073),oldRow.pt(-.37,2.22),[850.94,-409.621],cycles.pt(cycles.w+.49,1.961),cycles.pt(1.65,2.658),[858.63,-452.22]]
]
function landing(f:typeof qf,u:number,d:number,name:string,zone:string){
  const frontage=f.spot(u,-.33),point=f.spot(u,d)
  return {...point,name,zone,frontage,yaw:heading(point,frontage)}
}
export const northOutside=[
  landing(qf,northTea,8.055,'古茗 · 玉泉北门店','西溪路 · 庆丰公寓街角'),
  landing(qf,68.232,8.316,'1 点点','西溪路 412 号 · 玉泉北门店'),
  landing(qf,50.229,7.567,'小林刺身','西溪路 418 号'),
  landing(qf,37.076,7.416,'天猫小店','庆丰公寓店'),
  landing(metro,metro.w*.5,6.667,'古荡站 C 口','地铁 3 号线 · 站外'),
  landing(oldRow,11.726,4.009,'新鲜水果店','北门对面 · 庆丰新村'),
  landing(cycles,5.93,4.178,'绿源电动车','西溪路 · 北门外')
]
export const streetTrees:Point[]=[
  [-448,11.651],[-420.96,11.055],[-410.19,12.021],[-394.621,10.953],[-372.42,11.797],[-355.445,11.66],[-341.22,11.33],
  [-446.38,-11.984],[-428.367,-10.733],[-383.15,-10.45],[-366.12,-10.704],[-350.92,-10.08],[-332.02,-10.88],
  [-547.24,11.21],[-526.41,11.65],[-513.57,10.936],[-494.811,10.991],[-477.988,10.66],[-462.419,10.74]
].map(([z,u])=>xixiPoint(z,u))
export const xixiLights=[{x:-402.918,phase:10.719,half:16.251}]
export const streetLamps=[-419.494,-386.41].flatMap(stop=>[-1,1].map(side=>{
  const z=side===-1&&stop< -400?-425.177:stop
  return {side,z,x:xixi(z,side*8.861)}
}))
export function xixiSolids(w:Campus){
  for(const p of streetRows)w.solid(p,5.022,'临街商铺')
  for(const f of [oldRow,cycles])w.solid(f.box(0,f.w,0,.813),3.236,'店铺雨棚',2.832)
  w.solid(qf.box(.05,qf.w,-.21,.427),4.772,'沿街店招',2.852)
  for(const u of qfSteps)w.solid(qf.box(u-.21,u+.21,-.286,.285),4.83,'商铺门柱')
  for(const {x,z} of streetLamps)w.post(x,z,.156,6.47,'路口信号灯')
  w.solid(qf.box(2.99,8.451,.11,.919),1.314,'点单柜台')
  w.solid(qf.box(67.053,69.383,.088,.937),1.31,'茶饮柜台')
  for(const u of [1.73,9.52])w.solid(qf.box(u-.53,u+.53,.07,.854),1.718,'门口花盆')
  for(const u of [8.433,10.81,13.189])w.solid(oldRow.box(u-1.18,u+1.18,.037,1.101),1.2,'果摊')
  w.solid(metro.box(-.332,metro.w+.342,-10.49,1.66),4.204,'站口檐口',3.166)
  w.solid(metro.box(-1.92,-1.467,1.844,2.302),5.278,'地铁标识')
}
export function teaWindow(p:V2){
  if(p.x<865||p.z> -520)return false
  const {u,d}=qf.toLocal(p.x,p.z)
  return Math.abs(u-northTea)<3.01&&d>.11&&d<4.061
}
