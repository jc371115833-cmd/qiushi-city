import {heading,type Point} from '../../math'
import {padY} from '../grades'
import {coordinateFrame} from '../shopFrame'
import type {Campus} from '../campus'

// The red three-storey building and a barrel-roofed hall are selected
// together on E-Campus. Local d points away from Chongde Road into the yard.
export const works=coordinateFrame([[-217.167,-89.543],[-195.087,-89.543]],0,1,-8301)
const f=works
export const gallery={rear:-16.377,edge:2.296,first:.093,rise:3.722,levels:3,bays:6}
const g=gallery
export const worksBase=padY(...f.a),worksTop=g.first+g.levels*g.rise+.581
export const galleryPosts=Array.from({length:g.bays+1},(_,i)=>.167+i*(f.w-.334)/g.bays)
export const worksEntrance:[number,number]=[0,2.5/g.bays]
export const worksDoor=f.spot(f.w*worksEntrance[1],0)
const arrive=f.spot(14.079,10.878)
export const worksVisit={name:'科工楼',zone:'崇德路 · 老光仪厂',...arrive,yaw:heading(arrive,worksDoor)}
export const barrel={w:18.443,front:18.532,eaves:6.316,rise:2.438,n:24}
const b=barrel
export const barrelBase=padY(...f.pt(f.w+b.w*.5,b.front*.43))
export const archHeight=(u:number)=>b.eaves+b.rise*(1-(2*u/b.w-1)**2)
export const charge={u:f.w+3.664,d:b.front+1.575,width:5.233,depth:2.849,height:2.581}
export const worksRides=[
  {kind:'scooter' as const,paint:'#c04936',yaw:3.135,...f.spot(charge.u-1.781,charge.d-.016)},
  {kind:'bike' as const,paint:'#76958a',yaw:2.939,...f.spot(charge.u-.592,charge.d+.08)},
  {kind:'scooter' as const,paint:'#5184a1',yaw:3.265,...f.spot(charge.u+1.786,charge.d+.048)}
]

// On sloping lots, use a single surveyed or estimated footing elevation.
// The bottom of the retaining wall must reach below grade at the low end.
function block(id:number,p:Point[],levels:number,h:number,datum:number,name=''){
  return {id,p,levels,h,name,datum,kind:'yes',campus:true}
}
const rect=(x:number,r:number,z:number,s:number):Point[]=>[[x,s],[r,s],[r,z],[x,z]]
export const worksBlocks=[
  block(f.id,[f.a,f.b,f.pt(f.w,g.rear),f.pt(0,g.rear)],3,worksTop,worksBase,'科工楼'),
  block(-8302,f.box(f.w,f.w+b.w,g.rear,b.front),1,b.eaves,barrelBase),
  // The narrow return and the clipped corner face one another across the drive.
  block(-8303,rect(-234.957,-227.816,-105.63,-65.31),4,14.487,padY(-230,-84)),
  block(-8304,[[-227.816,-65.31],[-205.274,-65.31],[-205.274,-72.343],[-212.313,-78.284],
    [-227.816,-78.284]],2,7.76,padY(-215,-71)),
  block(-8305,rect(-199.888,-194.182,-68.317,-62.766),1,3.717,padY(-196,-64)),
  // Low workshops on the other side of the through lane, towards Teaching 12.
  block(-8306,[[-169.28,-65.096],[-154.2,-65.096],[-154.2,-72.088],[-161.78,-72.088],
    [-161.78,-98.895],[-149.768,-98.895],[-149.768,-105.625],[-169.28,-105.625]],2,8.273,padY(-164,-86)),
  block(-8307,[[-149.768,-51.667],[-120.916,-51.667],[-120.916,-88.427],[-110.294,-88.427],
    [-110.294,-99.473],[-149.768,-99.473]],2,8.979,padY(-131,-78)),
  block(-8308,rect(-169.692,-155.043,-62.418,-49.613),2,6.928,padY(-162,-56)),
  block(-8309,rect(-118.2,-105.211,-66.784,-55.516),1,4.283,padY(-112,-61))
]
export const worksIds=new Set(worksBlocks.map(v=>v.id))
export const worksDrive:Point[]=[[-224.56,-118.08],[-224.56,-87.314],[-223.347,-84.711],
  [-220.039,-82.983],[-206.12,-82.983],[-202.81,-80.61],[-202.81,-70.077],
  [-202.68,-60.426],[-198.28,-58.797],[-173.667,-58.797]]
export const worksPaving:Point[][]=[
  rect(-227.81,-176.071,-108.439,-84.341),rect(-227.81,-195.019,-84.341,-78.284),
  [[-212.313,-78.284],[-195.019,-78.284],[-195.019,-71.011],[-205.274,-71.011],[-205.274,-72.343]],
  rect(-205.274,-174.671,-71.011,-56.781),rect(-235.119,-205.274,-65.31,-62.711),
  rect(-171.562,-104.917,-108.129,-98.784),rect(-161.773,-149.725,-98.814,-52.869),
  rect(-171.562,-153.595,-65.094,-62.4),rect(-120.914,-104.813,-88.425,-54.328)
]
export const worksTrees=[
  [-177.938,-65.934,.978,0],[-209.114,-62.041,.652,3],[-188.791,-55.342,.686,0],
  [-154.421,-83.926,.598,3],[-114.421,-74.859,.832,0],[-238.461,-86.392,.739,0]
]
export function worksYardSolids(w:Campus){
  const f0=f.w
  for(let i=0;i<b.n;i++){
    const a=i*b.w/b.n,c=(i+1)*b.w/b.n
    w.solid(f.box(f0+a,f0+c,g.rear,b.front),archHeight((a+c)/2),'光仪厂拱顶',b.eaves-.14,0,barrelBase)
  }
  const {u,d,width,depth,height}=charge
  const base=padY(...f.pt(u,d))
  w.solid(f.box(u-width/2,u+width/2,d-depth/2,d+depth/2),height,'充电车棚',height-.189,0,base)
  for(const a of [-1,1])w.post(...f.pt(u+a*(width/2-.149),d-.901),.107,height,'车棚柱')
  w.solid(f.box(u-width/2,u+width/2,d-1.274,d-1.058),1.443,'充电排插',-1,0,base)
}
