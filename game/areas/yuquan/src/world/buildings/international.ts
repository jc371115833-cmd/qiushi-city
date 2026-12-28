import {shopFrame} from '../shopFrame'
import {heading,type Point,rect,line} from '../../math'
import {strip} from '../survey'
import type {Campus} from '../campus'

export const INTERNATIONAL=52160154
export const intl=shopFrame(INTERNATIONAL,2,1)
const {p,box,pt,spot}=intl
export const collegeHeight=23.441
export const portal={left:2.78,right:17.416,sill:7.69,top:18.889}
const back=(u:number)=>{
  const a=intl.toLocal(...p[11]).u,b=intl.toLocal(...p[12]).u
  return line(p[11],p[12],(u-a)/(b-a))
}
const {left,right}=portal
export const courtWings=[
  [pt(left,0),...p.slice(2,12),back(left)],
  [p[0],p[1],pt(right,0),back(right),p[12],p[13]]
]
export const bridgeTop=[pt(left,0),pt(right,0),back(right),back(left)]
export const roofStanchions=[2.87,14.66,29.27,39.37]
export const lobbyAxis=9.183
export const collegeVisit={...spot(lobbyAxis,22.31),frontage:spot(lobbyAxis,-1.532),name:'竺可桢国际教育大楼',
  zone:'智泉路 · 校医院北侧',yaw:heading(spot(lobbyAxis,21.4),spot(lobbyAxis,0))}
export const northServiceRoad:Point[]=[
  [651.063,-400.123],[651.13,-392.98],[652.404,-384.012],[655.347,-375.417],
  [660.817,-367.98],[666.335,-365.028],[679.307,-364.329],[693.395,-365.197]
]
export const northCourt:Point[][]=[
  box(-.1,40.777,-.252,19.477),
  [[648.432,-386.898],[698.21,-388.645],[704.53,-374.631],[705.218,-364.874],[658.771,-356.34]],
  [[649.87,-370.771],[667.486,-364.487],[671.103,-330.335],[644.036,-333.552]],
  strip([581.277,-386.079],[642.856,-387.315],4.336),
  strip([656.283,-387.813],[742.856,-391.924],4.011),
  strip([631.493,-386.565],[648.457,-372.738],3.78),
  strip([575.583,-381.362],[580.732,-357.414],2.318)
]
export const clinicBeds:[Point,Point,number,number][]=[
  [[584.19,-383.172],[606.984,-383.613],2.458,.864],
  [[608.098,-383.635],[625.121,-383.96],2.458,.864],
  [[587.21,-379.396],[609.717,-379.827],2.514,1.126],
  [[611.411,-379.846],[626.683,-380.152],2.461,1.125],
  [[631.748,-383.884],[631.85,-368.451],1.971,.743],
  [[658.162,-384.158],[688.181,-385.157],2.17,.697]
]
// Back of the hospital, facing the crossing and the international college.
export const planeAvenue:Point[]=[
  [582.42,-386.262],[590.75,-386.328],[599.353,-386.517],[607.529,-386.641],[615.213,-386.768],
  [622.877,-386.885],[630.153,-386.992],[642.17,-387.588],[662.741,-387.987],
  [668.373,-388.064],[675.916,-388.528],[685.066,-388.997],[693.142,-389.514],
  [702.408,-390.063],[711.826,-390.463],[722.303,-391.032],[730.024,-391.416],
  [719.373,-405.826],[697.217,-405.211],[687.787,-404.847],[733.433,-406.33]
]
export const northMedian:[Point,Point][]=[
  [[585.033,-395.749],[630.774,-396.291]],[[661.496,-396.675],[697.444,-397.85]],
  [[711.516,-398.491],[739.331,-400.101]]
]
export const crossingPoles:Point[]=[[638.737,-387.353],[659.21,-386.31]]
export const clearInternational=(x:number,z:number)=>
  (x>579&&x<743&&z<-344&&z>-405)||(x>641&&x<673&&z>-345&&z< -323)
export function northCourtWalls(w:Campus){
  for(const poly of courtWings)w.solid(poly,collegeHeight,'楼宇')
  w.solid(bridgeTop,portal.sill,'门厅')
  w.solid(bridgeTop,collegeHeight,'过街楼',portal.top)
  for(const d of [0,-5.772,-11.419]){
    for(const u of [5.819,13.767])w.solid(box(u-.281,u+.281,d-.281,d+.281),18.889,'连廊立柱',7.69)
    w.solid(box(5.819,13.767,d-.222,d+.23),18.889,'白色拱肋',16.64)
  }
  w.solid(box(14.475,17.807,1.371,1.932),1.194,'楼名石')
  w.solid(box(-.04,1.24,5.04,8.771),1.198,'花箱')
  w.solid(box(2.61,17.613,-.074,.659),portal.sill,'国际教育大楼')
  w.solid(box(.16,40.711,.014,9.685),7.523,'门厅雨棚',6.327)
  w.solid(box(3.698,15.128,0,8.316),8.611,'玻璃顶',6.921)
  for(const u of roofStanchions)w.post(...pt(u,8.773),.34,6.673,'门廊立柱')
  for(const u of [4.351,13.951])w.post(...pt(u,1.345),.468,7.63,'门柱')
  for(const [a,b,wide,h] of clinicBeds)w.solid(strip(a,b,wide),h+.298,'石砌花坛')
  for(const [a,b] of northMedian)w.solid(strip(a,b,1.165),.769,'智泉路绿化带')
  for(const [x,z] of crossingPoles)w.post(x,z,.113,5.984,'灯柱')
  for(const x of [644.981,646.548,656.655,658.212])w.post(x,-385.37,.35,.791,'石球')
  w.solid(rect(658.101,-382.946,.594,.668),1.247,'停车道闸')
}
