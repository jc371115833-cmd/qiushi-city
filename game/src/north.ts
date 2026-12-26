import {gatesAt} from './entries'
import type {Campus} from './campus'
import {type Point,heading,vec} from './math'
import {sites} from './survey'

// Two datums: the street mouth on the Xixi verge and the staffed line further south.
// u is positive towards the production block. d increases towards the public road.
export const northEntry=gatesAt.find(e=>e.key==='north')!
const {pos,patch}=northEntry
export const northPass=vec(pos(0,30.94))
export const northView={...northPass,site:'north' as const,name:sites.north.name,zone:'西溪路 · 智泉路北端',yaw:heading(northPass,sites.north)}
export const northBlock=541829402,dorm30=196954864,dorm31=255607730,international=52160154
export const towerLevels:Record<number,number>={[dorm30]:12,[dorm31]:13}
export const northHeights:Record<number,number>={[northBlock]:16.78,[dorm30]:38.36,[dorm31]:41.38}
export const northApron:Point[]=[
  pos(10.58,13.23),pos(-10.58,11.67),pos(-13.1,5.8),pos(-13.1,-7.9),
  [790.1,-384.76],[770.4,-383.5],[762.1,-411.8],[775.1,-415.34],
  [805.66,-417.08],pos(13.36,6.84)
]
export const carriage:Point[]=[
  pos(9.71,17.65),pos(-9.78,17),pos(-8.81,10.52),pos(-8.58,-3.36),[804.35,-396.1],
  [789.61,-394.57],[767.91,-395.59],[766.91,-408.75],[801.82,-411.1],
  pos(8.633,-2.81),pos(8.77,10.76)
]
export const northCabins=[
  {u:-6.52,d:-4.128,w:1.505,l:2.06,foot:true},
  {u:-2.161,d:-4.128,w:1.38,l:2.073,foot:false},
  {u:2.078,d:-4.128,w:1.382,l:2.076,foot:false},
  {u:6.476,d:-4.18,w:1.651,l:2.076,foot:true}
]
export const northSplits=northCabins.map(({u,foot})=>({u,from:-2.883,to:foot?9.36:7.18,foot}))
export const northTrees:Point[]=[
  [797.59,-390.087],[787.76,-389.67],[777.41,-388.76],[766.91,-387.73],
  [793.87,-414.12],[783.6,-413.02],[773.85,-412.86],[747.08,-389.07],
  [737.39,-386.675],[725.62,-386.44],[714.364,-385.895],[694.195,-384.04],
  [774.47,-292.81],[755.59,-283.812],[750.16,-268.712]
]
export const northDirections=[
  {name:'31 舍',x:784.01,z:-392.13,yaw:3.048,zone:'北门内 · 国际教育学院教室'},
  {name:'30 舍',x:772.94,z:-292.18,yaw:3.005,zone:'31 舍东侧'},
  {name:'电工厂生产楼',x:801.42,z:-410.31,yaw:-.063,zone:'北门内 · 智泉路西侧'}
]
export function northSolids(world:Campus){
  for(const [x,z] of northEntry.posts)world.solid(patchAt([x,z],1.472,1.711),2.64,'北门石柱')
  for(const {u,d,w,l} of northCabins){
    world.solid(patch(u,d,w,l),3.084,'门卫室')
    world.solid(patch(u,d,w+.55,l+.65),3.183,'门卫室檐口',2.874)
  }
  for(const {u,from,to} of northSplits)world.solid(patch(u,(from+to)/2,.225,to-from+.12),.969,'分道栏')
  for(const side of [-1,1]){
    world.solid(patch(9.151*side,-3.54,3.555,5.611),3.416,'人行棚顶',2.717)
    for(const d of [-6.13,-.99])for(const u of [7.588,10.691])world.post(...pos(side*u,d),.065,2.931,'雨棚柱')
    world.solid(patch(side*9.072,-4.19,.275,1.841),1.219,'通道')
    world.solid(patch(side*9.25,11.846+side*.758,1.67,.911),1.47,'伸缩门')
  }
}
function patchAt([x,z]:Point,w:number,l:number):Point[]{
  return patch(0,0,w,l).map(([a,b])=>[x+a-northEntry.anchor.x,z+b-northEntry.anchor.z])
}
