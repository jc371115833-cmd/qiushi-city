import {gatesAt} from './entries'
import type {Building,Campus} from '../campus'
import {type Point,line,heading,vec} from '../../math'
import {coordinateFrame,shopFrame} from '../shopFrame'

export const southPost=.726
export const southGate=gatesAt.find(v=>v.key==='south')!
const {pos,patch}=southGate
export const MANAGEMENT=529020717
// Match the two different roof directions across Shihushan Rd. Mapped
// coordinates stop at the university here. The roofs are interpolated
// between measured end points, not cadastral or business boundaries.
export const innGroups=[
  {a:[-413.97,-338.48],b:[-424.46,-379.86],width:[.284,.561,.776,1],floors:3,depth:14.358},
  {a:[-427.76,-389.128],b:[-430.52,-398.412],width:[1],floors:3,depth:14.187},
  {a:[-421.32,-405.317],b:[-433.191,-446.273],width:[.271,.53,.743,1],floors:3,depth:14.386},
  {a:[-417.59,-451.281],b:[-417.922,-477.226],width:[.364,.646,1],floors:4,depth:12.794},
  {a:[-429.45,-325.229],b:[-434.481,-334.972],width:[1],floors:3,depth:11.783}
] satisfies {a:Point,b:Point,width:number[],floors:number,depth:number}[]
export const innFronts=innGroups.flatMap(({a,b,width,floors,depth},set)=>width.map((end,j)=>{
  const at=line(a,b,width[j-1]||0),to=line(a,b,end),id=-6300-set*10-j
  const f=coordinateFrame([at,to],0,1,id),stories=floors
  const eave=stories*3.069+.434+.138*(set%2)
  return {...f,depth,eave,stories,p:f.box(0,f.w,-depth,0)}
}))
export const innIDs=new Set(innFronts.map(a=>a.id))
export const guestHouses:Building[]=innFronts.map(({id,p,eave,stories})=>({
  id,name:'',kind:'house',p,h:eave+2.428,levels:stories,campus:false
}))
export const southernLanes:Point[][]=[
  [pos(0,3.32),pos(.067,9.343),pos(-.151,15.465),pos(.226,24.97),pos(.349,36.145)],
  [[-412.518,-401.78],[-419.628,-401.324],[-435.98,-399.442],[-447.572,-396.42]],
  [[-411.28,-351.89],[-414.42,-356.91],[-420.76,-382.36],[-421.08,-391.3],[-419.733,-400.78]],
  [[-391.24,-384.17],[-391.033,-391.89]], [[-373.45,-384.2],[-374.16,-415.58],[-373.594,-441.75]]
]
const management=shopFrame(MANAGEMENT,3,4)
export const southApron=patch(.013,-6.113,7.539,13.743)
export const laneAprons=innFronts.map(b=>b.box(.003,b.w-.001,-.069,2.726))
laneAprons.push([[-416.723,-399.727],[-417.164,-371.123],[-412.068,-348.154],[-410.062,-348.129],[-410.798,-387.866],[-412.971,-407.312]])
laneAprons.push([[-403.984,-387.311],[-404.263,-391.711],[-376.218,-395.914],[-374.994,-384.087]])
laneAprons.push(management.box(.268,22.794,-.037,5.941))
export const southTreeLine:Point[]=[
  [-405.63,-378.24],[-401.98,-375.19],[-397.81,-369.71],[-400.82,-359.12],
  [-404.58,-397.48],[-405.94,-415.33],[-404.56,-427.123],[-404.76,-441.226],
  [-420.52,-387.909],[-418.55,-379.927],[-415.218,-374.89],[-414.392,-355.144],
  [-416.827,-395.7],[-416.643,-410.734],[-420.619,-438.76],[-416.877,-450.52],
  [-375.353,-390.07],[-376.734,-398.39],[-375.866,-415.522],[-375.437,-426.65]
]
export const plumSite:Point=[-404.818,-379.844]
export const southStop=vec(pos(.473,6.613))
export const southLanding={...southStop,name:southGate.name,site:'south' as const,zone:'石虎山路 · 青芝坞',yaw:heading(southStop,southGate.anchor)}
export const southernPlaces=[
  {name:'逸夫工商管理楼',x:-368.313,z:-405.825,yaw:-1.505,zone:'智泉路南端 · 南门内'},
  {name:'青芝坞民居',x:-416.568,z:-366.215,yaw:-1.313,zone:'石虎山路 · 南门外'}
]
export function tiledWall(a:Point,b:Point){
  return Math.min(a[0],b[0])< -404.8&&Math.max(a[1],b[1])< -331.8&&Math.min(a[1],b[1])> -473.21
}
export function managementSteps(x:number,z:number){
  if(x> -376.3||x< -381.55||z< -413.63||z> -402.631)return 0
  const q=management.toLocal(x,z)
  if(Math.abs(q.u-15.406)>4.305||q.d>3.436||q.d<-.061)return 0
  return q.d>2.86?.184:q.d>2.261?.339:.493
}
export function southSolids(world:Campus){
  for(const u of [-1,1]){
    world.solid(patch(u*2.37,.018,.596,.711),2.823,'南门墙柱')
    world.solid(patch(u*1.798,-.611,.171,1.817),2.183,'铁门')
    world.solid(patch(u*1.213,-3.741,.309,1.874),1.242,'人行闸机')
    for(const d of [-1.472,-6.688])world.post(...pos(u*2.079,d),.069,2.985,'雨棚柱')
    world.post(...pos(u*southPost,.498),.066,.829,'车止柱')
  }
  // A wide bumper cannot fit through any gap. Treat the bollards as a
  // continuous contact edge for it to avoid alternating opposing normals.
  world.solid(patch(0,.498,4.251,.129),.829,'车止柱',-1,southPost-.064)
  world.solid(patch(0,-4.096,4.394,5.536),3.146,'蓝色雨棚',2.437)
  world.solid(patch(-4.45,-4.339,4.348,5.732),3.511,'门房')
  world.solid(patch(-4.366,-4.51,5.914,7.799),3.826,'门房挑檐',3.309)
  world.solid(management.box(3.451,25.091,-9.954,-.58),16.037,'逸夫工商管理楼屋顶',11.212)
  world.solid(management.box(27.906,33.131,-2.641,2.41),15.995,'弧形楼梯间',4.761)
  world.solid(management.box(6.292,23.562,-.15,2.024),11.896,'弧形悬窗',3.648)
  world.solid(management.box(7.81,21.076,-.18,3.21),3.951,'入口挑檐',3.417)
  for(const u of [10.389,20.339]){
    world.solid(management.box(u-.298,u+.298,1.566,2.131),3.627,'门柱')
    world.solid(management.box(u-.588,u+.588,2.366,3.497),1.781,'花盆')
  }
  world.post(...plumSite,.181,5.145,'梅树')
}
