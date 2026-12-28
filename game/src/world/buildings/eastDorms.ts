import type {Campus} from '../campus'
import type {Dorm} from './dormRoutes'
import {coordinateFrame} from '../shopFrame'
import {type Point,PI,cos,sin,heading} from '../../math'
import data from '../../data/yuquan.json'

export const eastBlock=(no:number)=>no>=9&&no<=11

// Frontage of the south-facing suites. The rooms are recessed behind
// the rail. Only the small part in front of the footprint needs a solid.
export function suites(d:Dorm,side:number,len:number){
  const bank=(a:number,b:number,n:number,depth:number,first=0)=>({a,b,n,depth,first})
  if(d.no===9){
    if(side===5)return [bank(.17,len-.242,6,.337)]
    if(side===1){
      const left=len*d.t-d.breadth/2-.302,right=len*d.t+d.breadth/2+.302
      return [bank(.065,left,6,.483),bank(left,right,2,.483,1),bank(right,len-.104,10,.483)]
    }
  }
  if(d.no===10&&side===3){
    const pitch=(len-.532)/4
    return Array.from({length:4},(_,i)=>bank(.266+i*pitch,.266+(i+1)*pitch,5,i%2?.457:.938))
  }
  return []
}

export const roofFrames=(no:number,len:number)=>{
  // The long centre span on 9 follows the setback. The short east end
  // is left clear for the open slats, as on the smaller block opposite.
  if(no===9)return [
    {u:8.036,w:13.214,d:11.359},{u:31.835,w:28.46,d:11.359},{u:54.61,w:12.624,d:11.359}
  ]
  const pitch=(len-.532)/4
  return Array.from({length:4},(_,i)=>({u:.266+(i+.5)*pitch-1.311,w:14.192,d:12.854}))
}

export function eastWalls(w:Campus,d:Dorm){
  const {poly}=d
  for(let i=0;i<poly.length;i++){
    const f=coordinateFrame(poly,i,(i+1)%poly.length)
    for(const {a,b,depth,first} of suites(d,i,f.w)){
      w.solid(f.box(a,b,-.026,depth+.183),d.wall,'宿舍阳台',first?3.458:0)
    }
    if(d.no===9&&i===2)w.solid(f.box(2.129,f.w-3.591,-.018,1.189),d.wall,'九舍东端挑板',3.264)
  }
  if(d.no===9)for(const [a,b] of nineGreen){
    const f=coordinateFrame(poly,d.face,d.face+1)
    w.solid(f.box(a,b,.791,1.803),.801,'九舍窗下绿篱')
  }
}

export const nineGreen=[[1.393,19.565],[32.27,44.701],[47.511,62.977]] as const

// Mature redwoods in front of 10 and a shaded footpath between 9 and
// 10. Tree positions are estimates. Keep the three entrance paths open.
const grove:[number,number,number,number][]=[]
for(let i=0;i<10;i++){
  const z=-43.583-9.649*i
  grove.push([348.093+.609*cos(i*2.417),z,1.092+.139*sin(i*7.814),i%3===2?5:4])
  grove.push([360.166+.472*sin(i*4.373),z-2.725,.94+.158*cos(i*9.277),i%3===0?5:4])
}
for(let i=0;i<13;i++){
  const z=-49.512-6.827*i
  if(Math.abs(z+84.14)>5.33)grove.push([389.087+i*.124,z,.926+.133*sin(i*7.731),6])
  if(Math.abs(z+85.372)>6.27)grove.push([398.926+i*.128,z-1.014,.858+.135*cos(i*1.663),6])
}
export const eastTrees=[
  ...grove,[299.072,-43.627,.845,4],[299.439,-88.973,.913,4],[300.822,-99.547,.941,0],
  [308.048,-48.952,.801,0],[309.04,-59.123,.739,4],
  [311.626,-111.854,1.09,0],[313.802,-126.614,1.142,4],[334.941,-34.035,.947,0],
  [364.433,-50.095,.711,3],[364.862,-76.762,.817,0],[364.446,-123.578,.875,0],
  [406.073,-78.957,.853,0],[411.826,-94.602,.92,4],[410.68,-115.964,1.013,0],
  [425.007,-38.311,.961,0],[434.189,-31.735,1.011,0],[434.913,-21.483,1.025,4],
  [434.348,-13.116,.919,0],[434.914,-4.316,1.07,4],[429.753,3.827,.967,5],
  [421.673,3.688,1.068,0],[412.961,2.947,1.114,5],[404.337,3.476,1.137,0],
  [396.511,2.684,1.213,5],[396.738,-38.606,1.088,5],[386.52,-34.432,1.036,0],[384.067,-24.869,.926,4],
  [385.209,-15.15,1.08,5],[386.07,-4.721,1.057,0]
] as const

const lot=data.sites.dormPark.p as Point[] // OSM 529027108 along the canal
export const dormLot=coordinateFrame(lot,1,2)
const paint=['#e5e8e6','#2e3b48','#8997a6','#565655','#e8e3d3','#853f3b','#bfc0b3']
const occupied=['.2.1.4.2.','31.004.2.','.245.3.10','.10.6.0.2']
export const dormBays=occupied.flatMap((row,j)=>Array.from(row,(v,i)=>{
  const u=dormLot.w/2+(i-4)*2.918,d=-[4.378,16.872,22.433,34.926][j]
  const yaw=heading(dormLot.spot(u,d),dormLot.spot(u,d-1))+((i+j*3)%5>1?0:PI)
  return {u,d,pt:dormLot.spot(u,d),yaw,paint:paint[Number(v)]??''}
}))

// Connect the two driving aisles at the open canal end. The west
// entrance, the lanes and all markings are estimates within the lot.
export const lotDrive:Point[]=[[393.4,-43.9],[399.912,-40.647],[405.329,-36.003],
  [405.389,-6.108],[406.862,-2.731],[419.578,-2.785],[421.713,-5.788],
  [421.613,-36.417],[420.181,-38.145],[404.281,-38.103],[399.912,-40.647]]
export const bikeApron:Point[]=[[385.713,-73.684],[391.917,-73.684],[391.718,-65.456],[385.715,-65.479]]
export const eastBikes=[-72.66,-71.542,-70.494,-69.425,-68.309,-67.387,-66.365].map((z,i)=>({
  x:388.114+.144*sin(i*4.21),z,yaw:-1.559+.168*cos(i*4.382),
  kind:i%3?'bike' as const:'scooter' as const,paint:['#d39830','#32657d','#344056','#b6746b'][i%4]
}))
