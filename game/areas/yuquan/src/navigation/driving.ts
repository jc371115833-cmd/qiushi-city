import data from '../data/yuquan.json'
import {type Point,type V2,vec,dist,nearestAlong,line,inPoly} from '../math'
import {enclosure,blocksLine} from '../world/streets/perimeter'
import {axis,yugu} from '../world/streets/yugu'
import {xixi,xixiWay} from '../world/streets/xixi'
import {northEntry} from '../world/streets/north'

// Ordered centreline of the public roads from Shihushan to Xixi Road.
// Station distances let the router compare car entrances without expanding
// a large grid or directing long vehicles over the mountain stairs.
const way=(id:number)=>data.roads.find(q=>q.id===id)!.p as Point[]
export const outside:Point[]=[
  ...way(340656385).slice(-18).map(([x,z]):Point=>z===-530.8?[-410.661,z]:[x,z]),...way(529027095).slice(1),[-406.1,-16.3],[-405.1,-9.2],[-398.6,40.9],
  ...axis.filter(([x])=>x>=-396.81&&x<813.1),...xixiWay.slice().reverse()
]
const breaks=[0]
for(let i=1;i<outside.length;i++)breaks.push(breaks[i-1]+dist(vec(outside[i-1]),vec(outside[i])))
function snap(p:V2){
  let station=0,q=vec(outside[0]),gap=Infinity
  for(let i=1;i<outside.length;i++){
    const a=outside[i-1],b=outside[i]
    const t=nearestAlong(p.x,p.z,a,b),v=vec(line(a,b,t)),d=dist(p,v)
    if(d<gap){station=breaks[i-1]+t*(breaks[i]-breaks[i-1]);q=v;gap=d}
  }
  return {station,q,gap}
}
function connection(name:string,inside:Point[],junction:Point){
  return {name,lane:inside.map(vec),end:snap(vec(junction))}
}
export const vehiclePassages=[
  connection('正大门南侧',[[-21.41,-12.64],[-21.29,6.75],[-20.661,23.53],[-18.239,33.317]],[-18.5,yugu(-18.5)]),
  connection('正大门北侧',[[21.352,-12.97],[21.3,5.11],[21.289,21.44],[18.412,30.273]],[18.41,yugu(18.41)]),
  connection('新桥门',[[467.518,-8.496],[467.513,4.683],[467.493,23.19]],[467.56,yugu(467.56)]),
  connection('北门',[northEntry.pos(0,-12.633),northEntry.pos(0,-6.092),northEntry.pos(0,8.796),northEntry.pos(0,14.258)],[xixi(-401.612),-401.612])
]
const inside=(p:V2)=>inPoly(p.x,p.z,enclosure)
export function outwardGuide(a:V2,b:V2,connect:(a:V2,b:V2)=>V2[]){
  const start=inside(a),finish=inside(b)
  if(start===finish)return
  const out=start?b:a,inn=start?a:b
  const stop=snap(out)
  if(stop.gap>91||out.z< -690)return
  const score=(g:typeof vehiclePassages[number])=>Math.abs(g.end.station-stop.station)+dist(g.lane[0],inn)+dist(g.end.q,g.lane[0])
  const gate=vehiclePassages.reduce((v,g)=>score(g)<score(v)?g:v)
  const first=gate.end.station,last=stop.station
  const middle=outside.filter((_,i)=>breaks[i]>Math.min(first,last)+.5&&breaks[i]<Math.max(first,last)-.5).map(vec)
  if(first>last)middle.reverse()
  const road=[gate.end.q,...middle,stop.q]
  const route=[...connect(inn,gate.lane[0]),...gate.lane.slice(1),...road,...connect(stop.q,out).slice(1)]
  if(route.some((v,i)=>i&&blocksLine(route[i-1],v)))return
  if(!start)route.reverse()
  return route.filter((v,i)=>!i||i===route.length-1||dist(v,route[i-1])>.17)
}
