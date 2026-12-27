import data from '../../data/yuquan.json'
import {clockwise} from '../buildingEntry'
import {padY} from '../grades'
import type {Campus} from '../campus'
import {type Point,rect,distance,lerp} from '../../math'
import {strip} from '../survey'

export const D8=252087759,D32=252081317
export const westHeights:Record<number,number>={[D8]:23.52,[D32]:21.82}
// Low connecting ranges, then separate roof and cornice levels for the wings.
// The last two points on each long block are the two ends facing the hill.
export const bridges:Record<number,number>={[D8]:13.417,[D32]:10.328}
export const dormWings:Record<number,Point[][]>={
  [D8]:[
    [[402.826,-474.9],[425.91,-475.49],[425.1,-508.2],[401.9,-507.6]],
    [[441.747,-470.99],[461.432,-471.473],[460.4,-510],[440.7,-509.5]],
    [[478.337,-475.249],[497.674,-475.743],[496.7,-511.4],[477.4,-510.9]]
  ],
  [D32]:[
    [[587,-467.3],[609.903,-467.329],[607.7,-511.8],[586.2,-507.5]],
    [[628.831,-455.043],[650.3,-455.31],[649.6,-524.5],[628.6,-519.4]]
  ]
}
export const westDorms=[
  {name:'八舍',zone:'西区篮球场 · 长台阶',x:456.15,z:-441.91,yaw:-.029},
  {name:'三十二舍',zone:'西山 · 十四舍西北',x:619.42,z:-440.708,yaw:-.032}
]
export const westPaving=[
  rect(455.98,-462.89,17.76,7.45),
  strip([597.5,-451.82],[641.49,-453.68],6.48),rect(619.51,-450.688,11.512,9.09),
  strip([619.21,-446.25],[618.83,-440.06],3.84),
  strip([425.28,-444.22],[482.42,-446.16],2.37)
]
// Surveyed paths 340654447 and 340654448. Only the inclined stretches
// carry treads. The long central run is a level basketball court.
function flight(low:Point,high:Point,w:number,n:number,base:number,top:number,entry=0,exit=0){
  const len=distance(low,high),dx=(high[0]-low[0])/len,dz=(high[1]-low[1])/len
  const at=(u:number,t:number):Point=>[low[0]+dx*t-dz*u,low[1]+dz*t+dx*u]
  const span=len/n
  const steps=Array.from({length:n},(_,i)=>{
    let y=lerp(base,top,(i+1)/n)
    // Skew crossings have a small crossfall. Clear both edges of the pavement.
    for(const u of [-w/2,0,w/2])y=Math.max(y,padY(...at(u,span*(i+1)))+.054)
    return y
  })
  if(entry>0)base=steps[0]-.15
  return {low,high,w,n,len,span,steps,base,dx,dz,at,entry,exit,yaw:Math.atan2(-dx,-dz)}
}
export const flights=[
  flight([456.16,-447],[456.21,-458.4],3.16,27,padY(456,-447)+.042,padY(456,-459)+.047,0,.753),
  flight([500.4,-451.8],[491.03,-459.986],2.64,17,padY(500.4,-451.8)+.041,padY(491.03,-459.986)+.046,1.343),
  flight([456.12,-398.8],[456.04,-405.045],2.8,5,padY(456.12,-398.8)+.041,padY(456.04,-405.045)+.048)
]
export function courtStep(x:number,z:number){
  if(x<453.5||x>502||z> -397||z< -462)return 0
  for(const f of flights){
    const a=x-f.low[0],b=z-f.low[1],t=a*f.dx+b*f.dz
    if(t< -f.entry||t>f.len+f.exit||Math.abs(b*f.dx-a*f.dz)>f.w/2+.012)continue
    if(t<0)return lerp(padY(x,z)+.042,f.base,1+t/f.entry)
    return f.steps[Math.min(f.n-1,Math.floor(t/f.span))]
  }
  return 0
}
export const westClear=(x:number,z:number)=>
  (Math.abs(x-456.14)<10.13&&z< -445&&z> -468.38)||
  (x>486&&z< -448.78&&x<502.66&&z> -464.48)||
  (Math.abs(x-619)<8.69&&z< -440&&z> -457.296)
export const westDoors=[
  {x:455.726,z:-466.476,w:14.82,d:5.58,yaw:.02425,h:5.56},
  {x:619.308,z:-454.391,w:10.493,d:3.75,yaw:.05073,h:4.384}
]
export function westWalls(world:Campus){
  for(const id of [D8,D32])for(const p of dormWings[id])world.solid(p,westHeights[id],'宿舍楼顶',bridges[id]-.1)
  // The barred ground-floor galleries along the lanes have real depth.
  // Include the screen line in both shoulder-camera and rider sweeps.
  for(const [id,indices] of [[D8,[0,2,4,6,8,10]],[D32,[2,4]]] as const){
    const p=clockwise(data.buildings.find(b=>b.id===id)!.p as Point[])
    for(const i of indices){
      const a=p[i],b=p[(i+1)%p.length],r=.703/distance(a,b)
      const at=([x,z]:Point):Point=>[x-(b[1]-a[1])*r,z+(b[0]-a[0])*r]
      world.solid(strip(at(a),at(b),1.474),bridges[id],'宿舍外廊')
    }
  }
  for(const {x,z,w,d,yaw,h} of westDoors){
    const p=(u:number,v:number):Point=>[x+u*Math.cos(yaw)+v*Math.sin(yaw),z-u*Math.sin(yaw)+v*Math.cos(yaw)]
    world.solid(strip(p(-w*.5,d*.5),p(w*.5,d*.5),d),h,'宿舍雨棚',h-.72)
    for(const sign of [-1,1])for(const off of [.72,d-.802]){
      const [a,b]=p(sign*(w*.5-1.567),off)
      world.solid(rect(a,b,.484,.494),h-.41,'门廊立柱')
    }
  }
  for(const s of [-1,1]){
    const f=flights[0]
    for(const t of [.941,7.502])world.post(...f.at(s*2.612,t),.099,2.65,'台阶照明')
    world.solid(strip(f.at(s*2.115,.04),f.at(s*2.115,f.len-.19),.977),.598,'八舍石阶')
    const a=456.16+s*2.203,b=456.16+s*(s>0?26.632:33.714)
    world.solid(strip([a,-446.974],[b,-446.974],.315),.567,'挡土墙')
  }
}
