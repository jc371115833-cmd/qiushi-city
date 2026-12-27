import {type Point,type V2,sin,cos,PI,heading,dist,clamp,lerp,xy,turn} from '../../math'
import type {Campus} from '../campus'
import type {Player,Traffic} from '../../state'
import {xixi,roadway,xixiLights,xixiWay} from './xixi'
import {strip} from '../survey'
import geo from '../../data/yuquan.json'

// Follow the surveyed carriageway rather than assuming the river is parallel.
const line=(geo.roads.filter(way=>way.name==='玉古路').flatMap(w=>w.p) as Point[]).sort((a,b)=>a[0]-b[0])
export const axis=line.filter(([x],i)=>!i||x>line[i-1][0])
export function yugu(x:number,side=0){
  for(let i=1;i<axis.length;i++){
    const [a,b]=axis[i-1],[c,d]=axis[i]
    if(x<=c)return lerp(b,d,clamp((x-a)/(c-a)))+side
  }
  return axis.at(-1)![1]+side
}
export const avenuePoint=(x:number,side=0):Point=>[x,yugu(x,side)]
export const crossings=[
  {x:10.67,half:29.201,phase:0},{x:300.09,half:2.229,phase:6.73},{x:467.6,half:10.84,phase:2.05}
]
export const crossingBars=(q:typeof crossings[number])=>q.half<3?[q.x]:[q.x-q.half,q.x+q.half]
export const signals=crossings.flatMap((q,i)=>[-1,1].map(side=>{
  const x=q.x+side*(q.half+2.12)
  return {x,z:yugu(x,-side*8.03),side,angle:-side*PI/2,junction:i,phase:q.phase}
}))
export const lightState=(t:number,phase:number)=>{
  const s=(t+phase)%26
  return s<16?0:s<18?1:2
}
export const bridgeRails:[Point,Point][]=[]
for(const [x0,z0,x1,z1,w] of [[301.6,8.321,300.5,23.31,5.73],[467.5,9.748,467.61,24.83,10.2],[0,8.4,0,25.9,51.2],[-256,31,-256,46.01,11.2]]){
  for(const side of [-1,1])bridgeRails.push([[x0+side*w/2,z0],[x1+side*w/2,z1]])
}
export const footpathPoles=[[-1,1.77],[1,1.77]].map(([sign,d])=>[300.5+sign*d,27.9] as Point)
export const busBays=[{x:71.4,side:1,name:'浙大玉泉校区'},{x:-36.2,side:-1,name:'浙大玉泉'},{x:676.11,side:1,name:'玉古路求是路口'}]
export const yuguGardens=[[-374,-267],[-244,-86],[29,62],[78,293],[308,456],[480,593],[630,762]] as const
export const alleyTrees=[
  ...[31.8,40.21,48.37,55.16,84.71,94.44,107.15,122.25,134.6,153.4,166.12,179.11,199.5,
     213.19,225.67,238.57,256.32,268.71,283.69].map((x,i)=>[x,yugu(x,10.12),1.051+sin(x)*.143,i%5?0:3]),
  [289.5,23.73,1.04,0],[296.1,27.65,.952,0],[304.55,28.94,.897,0],
  [309.49,24.257,1.084,2],[316.99,26.01,.857,3],[326.71,27.77,.714,0],
  [306.37,4.58,.738,0],[295.51,4.12,.68,3],[475.9,24.58,.986,0],[483.6,29.11,1.109,0],
  [299.97,53.34,.956,0],[304.64,60.07,.895,2],[491.61,32.29,.722,0]
]
export function streetProps(world:Campus){
  for(const [a,b] of bridgeRails)world.solid(strip(a,b,.426),1.175,'桥栏')
  for(const p of footpathPoles)world.post(...p,.121,.806,'桥头石墩')
  for(const {x,z} of signals)world.post(x,z,.158,6.34,'信号灯杆')
  for(const {x,side} of busBays){
    const z=yugu(x,side*10.337)
    for(const end of [-1,1])world.post(x+end*4.029,z,.114,2.97,'站台')
    world.solid(strip([x-4.534,z],[x+4.534,z],2.17),3.075,'候车亭',2.847)
    world.solid(strip([x-3.74,z+side*.46],[x+3.74,z+side*.46],.134),2.79,'站牌')
  }
}
// Cars follow two continuous right-hand circuits. The turnarounds are on
// the outer approaches, away from the actual pedestrian crossings.
function circuit(lane:number){
  const radius=lane?5.087:1.81
  const path:V2[]=[]
  for(const sign of [1,-1]){
    const start=sign>0?-351:756,end=sign>0?756:-351
    const points=[start,...axis.map(([x])=>x).filter(x=>sign*(x-start)>4.4&&sign*(end-x)>4.4).sort((a,b)=>sign*(a-b))]
    for(const x of points)path.push(xy(x,yugu(x,sign*radius)))
    for(let i=0;i<13;i++)path.push(xy(end+sign*radius*sin(i*PI/12),yugu(end,sign*radius*cos(i*PI/12))))
  }
  return path
}
export function addAvenueTraffic(list:Traffic[]){
  const paint=['#24303b','#b3b9be','#faf5e5','#334d65','#e0e3d7','#882a29','#6e777c','#1f363c','#dbceb9']
  for(const lane of [0,1]){
    const route=circuit(lane)
    for(let i=0;i<9;i++){
      const sign=i%2?1:-1,x=-290+(i*239+lane*74)%1030
      const z=yugu(x,sign*(lane?5.087:1.81))
      const leg=route.findIndex(p=>sign*(p.x-x)>1&&sign*(p.z-yugu(p.x))>1.55)
      const kind=lane&&i%4===2?'van':lane&&i%3===1?'scooter':'coupe'
      list.push({x,z,yaw:heading({x,z},route[leg]),kind,paint:paint[(i+4*lane)%paint.length],
        route,leg,speed:5,pause:0,clock:0,urban:{lane,pace:(lane?8.8:11.61)+Math.cos(i*3.54)*1.105}})
    }
  }
}
export function addXixiTraffic(list:Traffic[]){
  const palette=['#d4d3c8','#adbac7','#236454','#644441','#e9e5d9','#354c5a']
  for(const lane of [0,1]){
    const route:V2[]=[],r=lane?4.962:1.718
    for(const dir of [1,-1]){
      const start=dir>0?-549:-57,end=dir>0?-57:-549
      const spans=xixiWay.map(([,z])=>z).filter(z=>dir*(z-start)>3&&dir*(end-z)>3).sort((a,b)=>dir*(a-b))
      for(const z of [start,...spans])route.push(xy(roadway(z,-dir*r),z))
      for(let i=0;i<13;i++){
        const a=PI*i/12
        route.push(xy(xixi(end,-dir*r*cos(a)),end+dir*sin(a)*r))
      }
    }
    for(let i=0;i<6;i++){
      const sign=i%2?1:-1,z=-527+((i*93+lane*52)%442),x=roadway(z,-sign*r)
      const leg=route.findIndex(v=>sign*(v.z-z)>1&&sign*(xixi(v.z)-v.x)>.8)
      const kind=lane&&i===5?'van':lane&&i%3===0?'scooter':'coupe'
      list.push({x,z,kind,paint:palette[(i+lane*2)%palette.length],speed:4.1,pause:0,clock:0,
        yaw:heading({x,z},route[leg]),route,leg,urban:{lane:2+lane,pace:11.64-lane*1.962+cos(i*.918),cross:true}})
    }
  }
}
import {padY} from '../grades'
export function driveAvenue(t:Traffic,player:Player,list:Traffic[],dt:number){
  const city=t.urban!
  const turnZone=city.cross?t.z<-545||t.z>-61:t.x<-347||t.x>752
  const dx=sin(t.yaw),dz=-cos(t.yaw),dir=(city.cross?dz:dx)>0?1:-1
  let target=turnZone?3.146:city.pace
  function brake(gap:number){
    target=Math.min(target,Math.sqrt(7.5*Math.max(0,gap)),Math.max(0,gap*1.61))
  }
  if(!turnZone)for(const light of city.cross?xixiLights:crossings){
    const gap=dir*(light.x-(city.cross?t.z:t.x))-light.half-5.24
    if(gap<-.16||gap>34)continue
    const signal=lightState(t.clock,light.phase)
    if(signal===2||signal===1&&gap>t.speed*.765)brake(gap)
  }
  const look=(v:V2,room:number,clear:number)=>{
    const a=v.x-t.x,b=v.z-t.z
    if(Math.abs(a*dz-b*dx)>room)return
    const ahead=a*dx+b*dz
    if(ahead>.04&&ahead<34)brake(ahead-clear)
  }
  if(player.y-padY(player.x,player.z)<2.35)look(player,player.ride?2.39:1.81,player.ride?6.53:4.17)
  for(const v of list)if(v!==t){
    if(v.urban&&city.lane!==v.urban.lane)continue
    look(v,2.182,5.912)
  }
  if(t.pause>0)target=0
  t.speed+=clamp(target-t.speed,-dt*7.441,dt*2.96)
  let step=dt*t.speed
  while(step>.000001){
    const q=t.route[t.leg],d=dist(t,q),portion=Math.min(d,step)
    if(d>1e-6){
      t.yaw=turn(t.yaw,heading(t,q),13.15,dt)
      t.x=lerp(t.x,q.x,portion/d);t.z=lerp(t.z,q.z,portion/d)
    }
    if(d<=step+.000001)t.leg=(t.leg+1)%t.route.length
    step-=portion
  }
}
