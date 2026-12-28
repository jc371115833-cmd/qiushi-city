import {works,flow,wings,wingPolys} from '../../world/buildings/westLabs'
import {Front,fronts} from '../core/front'
import {labGlass,labRibbon,framedGlass} from './labGlass'
import {entryFront,labPortal} from './instituteFront'
import {contact,ledStrip,type Zone} from '../retail/shopfront'

const plaster='#bcbcb6',silver='#c2c2b9',iron='#505757'
const wall=(x:number,z:number,u:number,v:number)=>new Front(works.point(x,z),works.point(u,v))
function band(k:Zone,f:Front,a:number,b:number,y:number,h=1.78){
  const l=b-a,m=(a+b)*.5
  if(l<1.37)return
  const n=Math.max(2,Math.round(l/1.961))
  labRibbon(f,k,a,b,y,.016,h,n,'#cbd3cf','#e3e1d9')
  f.box(k.g,m,y+h*.5+.086,.158,l+.22,.179,.407,'#dadbd3')
  f.box(k.finish,m,y+h*.5-.032,.14,l+.114,.042,.284,'#7c8284')
  f.box(k.g,m,y-h*.5-.096,.112,l+.137,.139,.272,silver)
  f.box(k.finish,m,y+h*.245,.109,l,.058,.096,'#ecece7')
  for(let i=0;i<n;i++){
    const x=a+(i+.5)*l/n
    f.box(k.finish,x,y,.077,.047,h,.064,'#e3e1d9')
    if(i%4===2)f.box(k.metal,x,y+.146,.139,.151,.031,.054,'#839090')
  }
}
function mainBlock(k:Zone){
  const front=wall(12.96,47.13,25.08,47.13),n=front.len/2
  labPortal(k,flow)
  for(const j of [0,1]){
    const y=6.74+j*4.027
    band(k,front,.611,front.len-.659,y,1.681)
    for(let i=0;i<7;i++)front.box(k.finish,.764+i*1.763,y-2.03,.014,.016,1.837,.037,'#989d9a')
  }
  for(const sign of [-1,1]){
    front.box(k.wall,n+sign*5.921,6.175,.079,.417,12.583,.315,'#a9a9a0',3.232)
    front.box(k.stucco,n+sign*3.194,2.103,.11,.496,4.184,.432,'#b9b8ae',2.3)
    framedGlass(front,k,n+sign*4.451,2.364,.036,1.853,2.776)
    for(let j=0;j<6;j++)front.box(k.metal,n+sign*(3.635+.323*j),2.223,.145,.038,2.413,.046,'#8a908e')
  }
  const led=entryFront(flow),mid=led.len*.5
  led.box(k.steel,mid,3.633,.062,6.18,.834,.142,'#313738')
  led.face(k.g,mid,3.624,.142,6.06,.661,'#220f0d')
  led.panel(k.signs,mid,3.623,.155,5.74,.42,'流 体 传 动 和 控 制 工 程 中 心',{color:'#ff5038',bg:'#300d08',width:896})
  for(const side of [-1,1]){
    const x=mid+side*2.51
    led.box(k.steel,x,1.92,.019,.871,2.946,.116,iron)
    labGlass(led,k,x,1.91,.096,.773,2.718,true)
    led.face(k.clear,x,1.908,.121,.739,2.688,'#8ea7a8')
    led.box(k.g,x,1.731,.123,.772,.087,.054,'#cfdbd9')
  }
  // The red reader board crowns the portal, with an unobstructed
  // central aisle. The specimen gallery beyond opens into a light well.
  const h=flow.top
  led.box(k.tile,mid,h-.526,-6.584,5.92,1.052,12.954,'#c5bdb5',2.219)
  led.box(k.g,mid,h-.041,-.041,5.936,.082,.223,'#a7a099')
  for(let i=0;i<3;i++){
    const d=-13.146-.351*i,y=h-(i+1)*flow.rise
    led.box(k.g,mid,y-.24,d,5.92,.48,.359,'#b6b6ae')
    led.box(k.finish,mid,y-.033,d-.156,5.91,.058,.048,'#cecec9')
  }
  for(const d of [-1.33,-6.644,-11.619]){
    led.box(k.g,mid,4.22,d,6.041,.368,.369,plaster)
    ledStrip(led,k,mid,4.002,d,2.483,.196)
  }
  for(const side of [-1,1]){
    const f=side<0?wall(16.06,47.13,16.06,33.08):wall(21.98,33.08,21.98,47.13)
    f.box(k.g,7.01,1.06,.069,14,.984,.128,'#778883')
    f.box(k.finish,7.01,1.504,.106,14,.053,.147,'#c8d4c9')
    for(const x of [2.56,11.47]){
      f.box(k.g,x,1.888,.145,2.08,2.866,.147,iron)
      for(const sign of [-1,1])labGlass(f,k,x+sign*.494,1.918,.231,.959,2.623,true,'#819491')
      f.box(k.metal,x,1.919,.268,.051,2.767,.082,'#b6b6b2')
      for(const sign of [-1,1])f.box(k.metal,x+sign*.139,1.717,.31,.03,.465,.101,silver)
    }
    const x=7.025
    f.box(k.steel,x,2.264,.171,4.618,1.968,.143,iron)
    f.face(k.finish,x,2.264,.255,4.493,1.857,'#e7e6da')
  }
  const back=wall(25.08,33.08,12.96,33.08)
  for(let i=0;i<2;i++)band(k,back,.519,11.63,6.672+i*4.085)
  for(const [a,b] of [[0,2.9],[9.215,12.074]])framedGlass(back,k,(a+b)/2,2.489,.014,1.617,1.91)
}
function stairTower(k:Zone){
  const f=wall(4.23,46.49,12.96,46.49)
  f.box(k.stucco,4.326,8.611,.118,8.764,17.244,.244,plaster,3.372)
  for(let i=0;i<9;i++)f.face(k.finish,4.326,.773+1.956*i,.255,8.69,.028,'#96998e')
  for(const d of [.862,5.88,8.456])f.face(k.finish,d,8.461,.258,.021,17.015,'#9b9a90')
  const slit=wall(4.23,46.764,12.96,46.764)
  for(const y of [13.863,14.892,15.921])band(k,slit,4.241,5.738,y,.397)
  const s=wall(4.23,17.08,4.23,40.88)
  for(let i=0;i<4;i++){
    const y=1.966+4.084*i
    if(i)band(k,s,.63,23.263,y,1.95)
    else{band(k,s,.63,4.451,y);band(k,s,10.42,23.092,y)}
  }
  for(const x of [.13,4.84,9.998,15.52,19.623,23.44]){
    s.box(k.stucco,x,8.197,.162,.309,16.417,.376,'#b8b7b0',2.61)
  }
  for(const f of [wall(0,0,0,17.08),wall(24.52,0,0,0)]){
    for(let j=0;j<4;j++)for(let i=0;i<3;i++){
      const u=f.len*(i+.5)/3
      band(k,f,u-1.64,u+1.64,2.421+j*3.963,1.012)
    }
  }
  const side=wall(12.96,33.08,12.96,17.08)
  for(let i=0;i<4;i++)for(const u of [2.1,5.108,8.704,12.32,14.9]){
    if(!i&&u>5&&u<11.6)continue
    framedGlass(side,k,u,2.031+4.031*i,.034,1.48,1.902)
  }
  const far=wall(12.96,17.08,24.52,17.08)
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)framedGlass(far,k,1.941+j*3.839,2.184+4.015*i,.036,1.852,1.704)
  for(const d of [2.318,6.634]){
    const exit=wall(4.23,22.19,4.23,26.76)
    ledStrip(exit,k,exit.len/2,3.47,-d,1.647,.169)
  }
}
function workshops(k:Zone){
  const lower=wall(25.08,59.77,43.58,59.77)
  const m=lower.len/2
  for(const [x,w] of [[2.377,3.42],[15.873,4.198]]){
    framedGlass(lower,k,x,2.247,.013,w,2.194)
    for(let i=0;i<11;i++)lower.box(k.metal,x+(i-5)*w*.092,2.17,.136,.03,2.076,.038,'#8a8e88')
  }
  lower.box(k.steel,m,1.97,.079,7.781,3.97,.167,'#505859')
  for(let i=0;i<36;i++)lower.box(k.finish,m,.097+i*.104,.189,7.538,.076,.09,'#889291')
  lower.box(k.g,m,3.967,.359,8.116,.278,.887,plaster)
  lower.panel(k.signs,m,4.173,.198,1.872,.29,'设备通道',{width:342,color:'#f5eee1',bg:'#325769'})
  for(const u of [4.96,13.48]){
    lower.box(k.g,u,.618,.298,.218,1.196,.282,iron)
    for(let i=0;i<3;i++)lower.box(k.finish,u,.292+i*.369,.299,.236,.193,.294,'#dfaf4d')
  }
  const inner=wall(25.08,46.73,25.08,59.77)
  band(k,inner,.42,12.61,2.146,2.277)
  for(let i=0;i<6;i++)inner.box(k.stucco,.431+i*2.424,2.246,.207,.271,4.49,.458,silver,3.1)
  const high=wall(25.08,46.73,43.58,46.73)
  band(k,high,.613,17.87,6.472,1.748)
  const out=wall(43.58,59.77,43.58,36.38)
  for(const j of [0,1])band(k,out,j?13.46:.639,22.814,j?6.367:2.301)
  for(const f of [wall(40.81,36.38,40.81,1.31),wall(40.81,1.31,24.52,1.31),wall(24.52,17.08,24.52,33.08)]){
    const n=Math.max(2,Math.round(f.len/4))
    for(let j=0;j<n;j++){
      const u=f.len*(j+.5)/n
      framedGlass(f,k,u,4.813,.019,f.len/n-.926,6.831)
      for(let i=-2;i<=2;i++)f.box(k.metal,u,4.813+i*1.112,.071,f.len/n-.921,.063,.058,iron)
      f.box(k.steel,u,4.824,.101,.074,6.872,.097,iron)
    }
  }
  for(const f of [out,lower]){
    for(const u of [.642,f.len-.673])f.line(k.metal,[u,.22,.224],[u,4.461,.224],.074,'#9d9f9d',8)
  }
}
export function fluidHall(k:Zone){
  for(const [i,[,,,,h,base]] of wings.entries()){
    const p=wingPolys[i]
    k.stucco.floor(p,h,'#a6a59c',3.093)
    if(base>0)k.g.quad([p[0][0],base,p[0][1]],[p[3][0],base,p[3][1]],
      [p[2][0],base,p[2][1]],[p[1][0],base,p[1][1]],'#9d9d94')
    for(const [j,f] of fronts(p).entries()){
      const m=f.len/2
      f.face(k.stucco,m,(base+h)/2,0,f.len,h-base,i>8?'#cacbc1':plaster,2.43)
      const full=i===1||i===2||i===3||i===6||i===7||i===8
      if(!full||j%2!==+(i<4)){
        f.box(k.g,m,h-.141,-.062,f.len,.263,.274,'#e0dfd6')
        f.box(k.g,m,h+.035,-.039,f.len+.038,.078,.326,'#898b87')
      }
      if(base<0)f.face(k.g,m,.25,.006,f.len,.633,'#95958d')
    }
  }
  mainBlock(k);stairTower(k);workshops(k)
  const a=wall(12.96,17.08,24.52,17.08)
  contact(a,k,5.813,.073,2.24,16,5.34)
  const b=wall(25.08,33.08,12.96,33.08)
  contact(b,k,6.03,.073,2.136,14.46,5.592)
  b.panel(k.signs,5.89,3.894,.125,3.516,.389,'↑　东 侧 出 口',{color:'#daeae6',bg:'#245754',width:440})
}
