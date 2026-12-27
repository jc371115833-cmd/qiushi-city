import {abs,clamp,heading,type V3} from '../../math'
import type {Campus} from '../campus'
import {shopFrame} from '../shopFrame'
import {padY} from '../grades'
import {type MealSet,mealSize} from './yishan'

// u follows the long windows from the hospital end towards the tennis
// courts. d is the inward distance from the south wall. Local z = -d.
export const FOURTH=196956259
export const frame=shopFrame(FOURTH,0,1)
export const length=frame.w,mainDepth=29.72,deck=4.671,eave=9.486,ridge=11.713
export const base=padY(...frame.a),angle=Math.atan2(51.2,.8)
export const point=(u:number,d:number)=>frame.pt(u,-d)
export const at=(u:number,d:number)=>frame.spot(u,-d)
export function local(p:{x:number,z:number}){
  const q=frame.toLocal(p.x,p.z)
  return {u:q.u,d:-q.d}
}
export const westGate={d:17.045,width:3.78},eastGate={d:11.54,width:3.41}
const roadside=at(-14.742,11.824)
export const fourthVisit={name:'四食堂',...roadside,yaw:heading(roadside,at(0,westGate.d)),zone:'一楼大众餐 · 二楼食天一隅',plot:at(25.75,10.12)}
export const westWalk=[point(-14.742,11.824),point(-11.919,12.773),point(-6.686,14.67),point(-.343,westGate.d)]
export const eastWalk=[point(length+.353,eastGate.d),point(56.23,eastGate.d),point(60.756,11.702)]
export const forecourts=[frame.box(-7.288,.314,-25.722,-10.702),frame.box(length-.273,56.678,-18.402,-6.982)]
// Two roadside crowns bracket the entrance. Keep the bike row out of
// the line between the west steps and the crossing by the clinic.
export const fourthTrees:[number,number,number,number][]=[
  [-3.745,11.384,.821,2],[-4.407,24.796,.894,2],[55.386,4.827,.948,3],[54.969,21.126,.824,2],
  [10.78,-3.81,.766,0],[19.212,-3.711,.716,3]
].map(([u,d,s,k])=>[...point(u,d),s,k])
export const cycleBay={u:-6.896,d:23.635,count:8}
export const fourthCycles:[number,number,number,number]=[...point(cycleBay.u,cycleBay.d),angle,cycleBay.count]
export const stairs={u:1.726,mid:3.997,end:6.268,d:19.314,run:5.294,landing:2.214,count:15}
export const turn=stairs.d+stairs.run,limit=turn+stairs.landing
export const lowerLane=(stairs.u+stairs.mid)/2,upperLane=(stairs.mid+stairs.end)/2
export const court={west:15.694,east:35.437,south:mainDepth,north:47.863}
export const fourthCourt=frame.box(court.west,court.east,-court.north,-court.south).reverse()
export const sideWings=[
  {west:-.159,east:court.west,south:mainDepth,north:52.117,h:7.465},
  {west:court.east,east:50.332,south:mainDepth,north:49.4,h:7.883},
  {west:-.715,east:5.596,south:52.117,north:61.906,h:5.073},
  {west:5.596,east:court.west,south:52.117,north:61.906,h:7.729},
  {west:court.west,east:court.east,south:court.north,north:61.906,h:8.229},
  {west:court.east,east:49.893,south:49.4,north:62.37,h:7.434}
]
export const bay=6.032,columns=Array.from({length:7},(_,i)=>7.49+i*bay)
export const lines=[4.664,15.722]
export const pass=19.51
export const diningRooms=[30.754,36.612,42.47,48.328]
export const sideTables=[{u:4.015,d:2.933},{u:46.918,d:3.262}]
export const sets:MealSet[]=[]
for(const upper of [false,true]){
  for(const [i,u] of columns.slice(0,-1).entries()){
    for(const offset of [1.394,4.592]){
      const x=u+offset
      for(const d of [2.105,6.513,8.054,9.595,13.479,15.02]){
        if((upper&&i<=3&&d>13.4)||(i===0&&d>13.4))continue
        sets.push({u:x,d,upper,across:true,style:'oak'})
      }
    }
  }
  for(const u of [4.203,46.974])for(const d of [6.813,8.357,9.901])
    sets.push({u,d,upper,across:true,style:'oak'})
}
export const counterStart=8.311,counterEnd=42.958,hotEnd=29.816
export const stationStep=(counterEnd-counterStart)/10
export const weigh={l:12.226,r:23.462,front:16.392,rear:17.581}
export const portions=[
  {ref:-3,label:'四食堂 · 大众餐',note:'取一份热菜和米饭，窗边刚好还有空位。'},
  {ref:-4,label:'食天一隅 · 点餐',note:'把刚出锅的菜端到窗边，能望见树梢。'},
  {ref:-5,label:'食天一隅 · 自助称重',note:'按需夹菜，今天的餐盘也光盘了。'}
]
export function inFourth(p:V3,pad=0){
  if(p.x<577-pad||p.x>610+pad||p.z< -279-pad||p.z> -225+pad||p.y>=base+eave+pad)return false
  const q=local(p)
  return q.u>=-pad&&q.u<=length+pad&&q.d>=-pad&&q.d<=mainDepth+pad
}
export function fourthOrder(p:V3){
  if(!inFourth(p))return
  const {u,d}=local(p)
  if(abs(p.y-base-deck)<.294){
    if(u>weigh.l-.24&&u<weigh.r+.24&&d>weigh.front-1.894&&d<weigh.rear+.65)return portions[2]
    if(d>pass-1.732&&d<pass&&u>counterStart&&u<hotEnd)return portions[1]
  }
  if(abs(p.y-base)<.297&&d>pass-2.317&&d<pass&&u>counterStart&&u<counterEnd)return portions[0]
  return undefined
}
export function fourthSteps(x:number,z:number){
  if(x<596||x>607||z< -278||z> -270)return 0
  const {u,d}=local({x,z}),a=stairs
  if(u<a.u||u>a.end||d<a.d||d>limit)return 0
  const t=(d-a.d)/a.run
  // The top lip supports the player when their toes pass its last riser.
  const step=u<a.mid?clamp(t):2-clamp((t*a.count-.663)/(a.count-.663))
  return base+deck*.5*step-padY(x,z)
}

export function fourthSolids(w:Campus){
  const wall=(l:number,r:number,a:number,b:number,h:number,tag:string,low=-1,minR=0)=>
    w.solid(frame.box(l,r,-b,-a),h,tag,low,minR,base)
  for(const q of sideWings)wall(q.west,q.east,q.south,q.north,q.h,'四食堂配楼')
  const a=stairs
  const slab=(l:number,r:number,b:number,e:number)=>wall(l,r,b,e,deck,'四食堂楼板',deck-.305)
  slab(0,length,0,a.d)
  slab(0,a.u,a.d,limit)
  slab(a.end,length,a.d,limit)
  slab(0,length,limit,mainDepth)
  wall(a.u-.182,a.u,a.d-.116,limit,eave,'梯间边墙')
  wall(a.end,a.end+.182,a.d-.116,limit,eave,'梯间边墙')
  wall(a.u-.142,a.end+.123,limit,limit+.211,eave,'楼梯平台')
  wall(a.mid-.057,a.mid+.057,a.d,turn,deck+1.062,'楼梯中央扶手')
  wall(a.mid,a.end,a.d-.106,a.d,deck,'楼梯下挡板')
  wall(a.u,a.mid,a.d-.117,a.d,deck+1.061,'上层护栏',deck-.241)
  wall(0,length,0,.304,eave,'四食堂南窗')
  wall(0,length,mainDepth-.233,mainDepth,eave,'天井墙')
  wall(0,length,0,mainDepth,eave,'四食堂屋檐',eave-.315)
  // Stepped supports approximate the hipped roof, including both end slopes.
  for(let i=0;i<7;i++){
    const inset=.434+i*2.003
    wall(inset,length-inset,inset,mainDepth-inset,eave+(ridge-eave)*(i+1)/7,'四食堂斜屋面',eave-.285)
  }
  for(const [u,gate] of [[0,westGate],[length-.278,eastGate]] as const){
    const l=gate.d-gate.width*.5,r=gate.d+gate.width*.5
    wall(u,u+.278,0,l,eave,'四食堂立面')
    wall(u,u+.278,r,mainDepth,eave,'四食堂立面')
    wall(u,u+.278,l,r,eave,'门楣',3.214)
    wall(u,u+.278,l,r,3.215,'餐厅步行入口',-1,.366)
  }
  wall(-2.268,.061,9.73,24.361,8.425,'迎宾廊',3.757)
  for(const d of [10.023,14.394,19.645,24.022])wall(-2.19,-1.788,d-.19,d+.19,4.011,'西廊柱')
  wall(length-.025,length+1.57,eastGate.d-3.616,eastGate.d+3.616,4.115,'东门雨棚',3.754)
  wall(.201,a.u,a.d,mainDepth,eave,'西门设备间')
  wall(a.u,a.end,limit,mainDepth,eave,'楼梯后墙')
  wall(a.end,7.194,18.928,mainDepth,eave,'备餐间')
  wall(7.194,length,pass,mainDepth,deck,'四食堂取餐台')
  wall(7.194,diningRooms[0],pass,mainDepth,eave,'点餐台',deck)
  wall(diningRooms.at(-1)!,length,pass,mainDepth,eave,'餐具回收区',deck)
  wall(weigh.l,weigh.r,weigh.front,weigh.rear,deck+1.749,'称重餐台',deck)
  const mid=(weigh.l+weigh.r)/2,d=(weigh.front+weigh.rear)/2
  wall(mid-2.086,mid+2.086,d-.073,d+.073,deck+2.717,'称重吊牌',deck+2.132)
  for(const u of columns)for(const d of lines)wall(u-.306,u+.306,d-.301,d+.301,eave,'餐厅立柱')
  for(let j=0;j<diningRooms.length-1;j++){
    const l=diningRooms[j],r=diningRooms[j+1],u=(l+r)*.5
    wall(l-.079,l+.079,pass,mainDepth,eave,'包厢隔墙',deck)
    wall(l,u-.771,pass,pass+.161,eave,'包厢门墙',deck)
    wall(u+.771,r,pass,pass+.161,eave,'包厢门墙',deck)
    wall(u-.771,u+.771,pass,pass+.161,eave,'包厢上槛',deck+2.55)
    wall(u-1.766,u+1.766,22.671,26.203,deck+1.009,'包厢圆桌',deck)
  }
  for(const {u,d} of sideTables)for(const y of [0,deck])
    wall(u-1.443,u+1.443,d-1.443,d+1.443,y+.948,'临窗圆桌',y-.041)
  for(const q of sets){
    const [r,t]=mealSize(q),y=q.upper?deck:0
    wall(q.u-r,q.u+r,q.d-t,q.d+t,y+.959,'餐桌',y-.032)
  }
}
