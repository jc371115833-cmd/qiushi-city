import {type Point,cos,sin,PI,TAU,inPoly,lerp,smooth,segmentDistance,eachEdge,dist,vec,line,hypot,min,max} from '../../math'
import {padY} from '../grades'
import type {Campus} from '../campus'

// The library's west garden. The 2024 view north to the tower shows a
// shallow dogleg with low stone rails replacing the earlier timber bridge.
// Distances are estimated from paths, façades, aerial and ground views.
export const waterLevel=14.263
export const deckLevel=waterLevel+.487
export const zigzag:Point[]=[[-17.53,-590.03],[-11.238,-584.506],[-11.648,-582.372],[-8.26,-577.342]]
export const widths=[1.46,1.39,1.28,1.3]
export const rail=(side:number):Point[]=>zigzag.map(([x,z],i)=>[x+side*widths[i],z])
export const southBank:Point[]=[rail(-1)[0],[-20.227,-590.416],[-21.978,-591.344],[-23.621,-591.689],[-24.765,-591.304],
  [-25.381,-590.392],[-27.211,-590.572],[-28.142,-589.341],[-28.178,-587.494],[-28.691,-586.992],[-28.375,-585.367],
  [-27.717,-584.451],[-27.64,-582.476],[-26.554,-581.636],[-26.321,-580.172],[-24.567,-578.662],[-22.062,-578.473],
  [-19.3,-576.998],[-17.84,-576.96],[-16.207,-575.992],[-13.41,-575.763],[-11.256,-576.92],rail(-1)[3]]
export const northBank:Point[]=[rail(1)[3],[-5.378,-577.411],[-3.682,-576.2],[-2.683,-576.23],[.021,-574.867],
  [2.433,-574.568],[4.696,-575.496],[7.89,-575.582],[9.726,-576.378],[11.101,-578.213],[13.374,-580.431],
  [13.725,-583.569],[12.961,-586.37],[11.418,-587.445],[11.382,-589.91],[9.299,-591.751],[7.193,-592.57],
  [6.377,-593.9],[4.235,-594.596],[3.146,-595.764],[.536,-595.298],[-3.274,-596.967],[-4.953,-596.999],
  [-7.286,-597.612],[-9.835,-596.921],[-11.378,-595.517],[-13.546,-595.067],[-15.121,-593.402],rail(1)[0]]
export const bankEdge=[...northBank,...southBank]
export const channels=[southBank.concat(rail(-1).slice(1,3).reverse()),northBank.concat(rail(1).slice(1,3))]
export const pavilion={x:-51.34,z:-654.73,y:19.074}
export const gazeboAngle=PI*.136
export const gardenPost=(j:number,r=2.096):Point=>[pavilion.x+r*cos(gazeboAngle+TAU*j/6),pavilion.z+r*sin(gazeboAngle+TAU*j/6)]
export const crags:Point[]=[[-48.67,-652.67],[-45.424,-650.885],[-39.678,-645.601],[-37.63,-641.643],[-33.92,-639.549],[-27.4,-634.38],[-24.053,-629.437],
  [-20.908,-627.808],[-14.389,-619.12],[-13.408,-614.151],[-11.92,-611.37],[-12.834,-607.9],[-10.476,-605.2],[-9.018,-601.131],[-7.286,-597.612]]
export const landing=(side:number,t:number):Point=>side>0?
  line(zigzag[3],[-6.435,-573.142],t):line(zigzag[0],[-19.674,-594.23],t)
export const southApproach:Point[]=[[-77.942,-590.23],[-67.25,-591.403],[-58.5,-590.26],[-50.91,-587.914],[-40.662,-587.53],
  [-36.281,-586.372],[-30.142,-584.879],[-30.508,-588.483],[-29.012,-592.64],[-25.66,-594.321],[-21.781,-594.775],landing(-1,1),zigzag[0]]
export const eastApproach:Point[]=[zigzag[3],landing(1,1),[-5.982,-571.791],[-2.996,-566.091]]
export const rockWay:Point[]=[southApproach[11],[-22.172,-597.869],[-27.358,-602.852],[-28.491,-610.79],[-23.53,-615.682],
  [-16.922,-618.501],[-10.795,-618.814],[-3.243,-615.76],[4.733,-616.196],[7.7,-619.8]]
export const westLink:Point[]=[[-17.7,-639.1],[-23.149,-633.589],[-21.388,-627.361],rockWay[6]]
export const teaPath:Point[]=[[-45.8,-660.7],[-48.594,-659.39],[-49.942,-657.789],[-50.88,-655.74],[pavilion.x,pavilion.z]]
export const pondWalks=[southApproach,eastApproach,rockWay,westLink,teaPath]
export const rearSeats=[
  {x:-25.461,z:-596.587,yaw:PI*.87},{x:2.064,z:-597.331,yaw:-2.765},{x:-17.973,z:-572.423,yaw:.352},
  {x:31.25,z:-595.854,yaw:-.524}
]
export const pondLook={x:-36.24,z:-586.36},hillLook={x:-38.71,z:-629.74}
export const bridgeCentre=line(zigzag[1],zigzag[2],.5)
export const soakPlace={name:'情人坡小桥',zone:'图书馆背面 · 池边',...pondLook,yaw:1.689,plot:vec(bridgeCentre)}
export const leafyPlace={name:'坡上凉亭',zone:'情人坡 · 石沟上方',...hillLook,yaw:-.744,plot:{x:pavilion.x,z:pavilion.z}}
export function edgeDist(x:number,z:number,p:Point[],loop=false){
  let d=Infinity
  eachEdge(p,(a,b)=>{d=min(d,segmentDistance(x,z,a,b))},loop)
  return d
}
const bell=(x:number,z:number,a:number,b:number,w:number,l:number)=>Math.exp(-(((x-a)/w)**2+((z-b)/l)**2))
export const inGarden=(x:number,z:number)=>x> -77&&x<80&&z< -566&&z> -686
export function gardenContour(x:number,z:number,h:number){
  if(!inGarden(x,z))return h
  const edge=smooth(min((x+77)/17,(80-x)/17,(-z-566)/11,(z+686)/19))
  // The grass falls from either side into the dry rocky gully.
  const ravine=edgeDist(x,z,crags)
  let next=h+1.319*bell(x,z,-46,-614,18,14)+1.228*bell(x,z,39,-608,27,17)+.877*bell(x,z,-5,-633,23,20)
  next-=1.195*(1-smooth(ravine/11.24))
  next=lerp(pavilion.y,next,smooth((hypot(x-pavilion.x,z-pavilion.z)-5.9)/11.373))
  if(z>=-615&&x<30&&x> -48){
    const gap=edgeDist(x,z,bankEdge,true)
    // Keep the surface below the horizontal water plane. Planting and
    // boulders conceal the narrow gap at the edge of the triangulation.
    const inside=inPoly(x,z,bankEdge)
    const shore=inside?waterLevel-.192:lerp(waterLevel-.069,waterLevel+.363,smooth(gap/2.051))
    const q=inside?0:smooth((gap-2.21)/10.21)
    next=lerp(shore,next,q)
    if(gap<5.97||!q)next=lerp(next,h,smooth((z+571.5)/5.5))
  }
  next+=1.132*bell(x,z,-40.47,-585.61,8.129,10.044)*smooth((-x-28.7)/8.25)
  return lerp(h,next,edge)
}
export function parkDeck(x:number,z:number){
  if(x> -.4||x< -25.92||z< -594.23||z> -573.142)return -Infinity
  const side=z<zigzag[0][1]?-1:z>zigzag[3][1]?1:0
  if(side){
    const z0=side<0?zigzag[0][1]:zigzag[3][1]
    const t=(z-z0)/(landing(side,1)[1]-z0)
    return deckLevel-.76*t-.069*t*t-.368*max(0,Math.abs(x-landing(side,t)[0])-lerp(widths[side>0?3:0],.961,t))
  }
  let i=1
  while(i<3&&zigzag[i][1]<z)i++
  const a=zigzag[i-1],b=zigzag[i],f=(z-a[1])/(b[1]-a[1])
  const span=lerp(widths[i-1],widths[i],f)
  return deckLevel-.368*max(0,Math.abs(x-lerp(a[0],b[0],f))-span)
}
export const flowerLights:Point[]=[[-38.193,-588.143],[-21.4,-592.946],[-17.85,-620.15],[2.387,-614.417],[8.589,-604.63],
  [11.533,-597.408],[-8.219,-574.222],[-50.74,-589.54],[-51.842,-672.828],[-47.201,-657.528],[-3.82,-643.388],[25.613,-632.261]]
export const parkTrees:number[][]=[
  [-58.43,-576.324,.67,0],[-66.73,-579.961,.63,1],[-48.951,-596.806,.616,2],[-56.126,-623.616,.856,0],[-65,-600.89,.892,0],
  [-55.1,-668,.601,3],[-63.1,-655.1,.815,0],[-50.91,-678.058,.913,2],[-33.72,-670,.81,0],
  [-20.106,-652.17,.572,3],[-7.11,-649.648,.848,0],[-34.301,-637.29,.611,3],[-24.508,-620.354,.582,1],[-15.965,-606.54,.694,3],
  [-8.49,-603.118,.674,3],[3.665,-601.018,.738,0],[8.342,-597.244,.775,0],[21.151,-598.386,.836,0],
  [32.538,-622.738,.636,3],[67.348,-623.021,.98,0],[52.642,-606.87,.981,0],[30.35,-642.244,.891,2],
  [13.72,-610.94,.76,3],[44.13,-639.42,.671,1],[65.39,-631.32,1.06,2],[65.433,-573.567,.691,3],[69.18,-598.36,.902,0]
]
// Spacing is inferred from the winter photographs. Leave discontinuities
// at both paths and keep the roots off the edge of the service lane.
export const redwoodRow=[-46.8,-41.183,-35.84,-30.29,-24.72,-14.78,-9.38,-.87,4.83,10.993,16.378,21.44,29.662,37.048,42.731,48.811,54.776,63.026].map((x,i)=>({
  x,z:-571.051+sin(i*2.61)*.297,scale:.89+.131*cos(i*2.4)+.086*sin(i*1.78),rot:i*1.627
}))
export function gardenSolids(w:Campus){
  const corners=Array.from({length:6},(_,i)=>gardenPost(i))
  for(const [x,z] of corners)w.post(x,z,.146,3.61,'凉亭木柱')
  w.solid(Array.from({length:6},(_,i)=>gardenPost(i,3.011)),pavilion.y-padY(pavilion.x,pavilion.z)+5.4,'亭檐',pavilion.y-padY(pavilion.x,pavilion.z)+2.654)
  for(const [x,z] of flowerLights)w.post(x,z,.095,.834,'庭园灯')
  for(const side of [-1,1]){
    const r=rail(side)
    eachEdge(r,(a,b)=>{
      const span=dist(vec(a),vec(b)),n=Math.ceil(span/1.455)
      for(let j=0;j<n;j++){
        const p=line(a,b,j/n),q=line(a,b,(j+1)/n)
        const x=(p[0]+q[0])*.5,z=(p[1]+q[1])*.5
        const length=hypot(q[0]-p[0],q[1]-p[1])
        const u=(q[1]-p[1])*.083/length,v=(p[0]-q[0])*.083/length
        w.solid([[p[0]-u,p[1]+v],[q[0]-u,q[1]+v],[q[0]+u,q[1]-v],[p[0]+u,p[1]-v]],deckLevel+.368-padY(x,z),'桥栏',-2.71)
      }
    })
  }
}
