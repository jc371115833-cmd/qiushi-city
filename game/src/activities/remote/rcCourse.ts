import {tenth} from '../../world/buildings/researchCourt'
import {dist,heading,move,vec,type V2,type Point} from '../../math'
import {groundY} from '../../world/relief'

export type Circuit='island'|'garage'
export type DriveMode=Circuit|'free'
type Mark=V2&{name:string,r:number,feature?:'jump'|'power'}
const gate=(at:Point,name:string,r=2.38,feature?:Mark['feature']):Mark=>({...vec(at),name,r,feature})
const {pt}=tenth.f
const launch=pt(10.842,10.839)
const first=gate(pt(18.744,10.817),'出发校准',1.804,'power')
const second=gate(pt(28.059,10.794),'雨棚直道',1.795)
const road=(x:number,z:number,name:string,feature?:Mark['feature'])=>gate([x,z],name,2.954,feature)
const bay=(x:number,z:number,name:string,r=1.205,feature?:Mark['feature'])=>gate(pt(x,z),name,r,feature)

function build(id:Circuit,title:string,subtitle:string,from:Point,gold:number,silver:number,marks:Mark[]){
  const start=vec(from)
  let length=0
  const gates=marks.map((v,i)=>{
    const prev=i===0?start:marks[i-1]
    const segment=dist(prev,v)
    length+=segment
    const yaw=heading(prev,v)
    return {...v,yaw,segment,distance:length,prev,y:groundY(v.x,v.z)}
  })
  return {id,title,subtitle,start,yaw:gates[0].yaw,gates,gold,silver,length}
}
// Arch centres are metres on the actual road. The narrow run goes between
// the second and fifth pairs of parking lines, never through parked bodies.
export const island=build('island','求是碑环岛','绕环岛一周，飞过两道跳板',launch,19.93,28,[
  first,second,bay(37.871,10.898,'树下弯',2.182),bay(42.654,16.227,'汇入环岛',2.192),
  road(-298.87,-253.86,'体苑路口'),road(-298.94,-242.714,'东弯','jump'),
  road(-302.916,-230.979,'教九楼前'),road(-316.242,-225.312,'树影直道','power'),
  road(-334.856,-224.754,'下课铃'),road(-349.377,-224.925,'曹楼东翼'),
  road(-362.721,-230.294,'南弯'),road(-368.93,-244.655,'曹光彪楼','jump'),
  road(-362.2,-258.389,'曹楼西翼'),road(-348.031,-262.797,'上坡','power'),
  road(-338.162,-262.701,'回到教十'),bay(9.723,16.874,'终点',2.579)
])
export const garage=build('garage','车缝穿梭','两次窄弯，钻进教十停车位',launch,14.97,20,[
  first,second,bay(33.341,9.962,'左转入库',1.448),
  bay(34.061,5.953,'第一道车缝'),bay(34.71,2.471,'贴墙右转',1.054),
  bay(39.015,1.852,'窗下直线',1.071),bay(42.571,2.494,'右转出库',1.029),
  bay(43.206,6.276,'第二道车缝'),bay(43.132,12.586,'下坡',1.629,'power'),
  bay(40.568,16.237,'右转回程',1.974),bay(32.282,16.934,'环岛外圈',2.031,'jump'),
  bay(19.393,16.911,'最后冲刺',2.266),bay(10.861,16.838,'终点',2.143)
])
export const courses={island,garage}
export type RCCourse=typeof island
export type RCGate=RCCourse['gates'][number]
export const medals=['完成','铜牌','银牌','金牌']
export const rcGrade=(course:RCCourse,time:number)=>time>0?time<=course.gold?3:time<=course.silver?2:1:0
export const lapTime=(time:number)=>time>0?Math.min(999.99,time).toFixed(2)+' s':'未计时'
export const START_T=1.91
export const stepTime=.1
export type RCRecord={time:number,trace:number[][],runs:number}
export type Notebook=Partial<Record<Circuit,RCRecord>>
export function validRC(input:unknown){
  const book:Notebook={}
  if(!input||typeof input!=='object')return book
  for(const id of ['island','garage'] as const){
    const result=(input as Notebook)[id]
    if(!result||!Number.isFinite(result.time)||result.time<courses[id].length/24||result.time>999.99)continue
    const {trace,runs,time}=result
    // Only finite, compact trajectories may reach the renderer from local storage.
    const valid=Array.isArray(trace)&&trace.length<=1201&&trace.every(v=>Array.isArray(v)&&v.length===5&&v.every(a=>typeof a==='number'&&Number.isFinite(a)&&Math.abs(a)<10000))
    book[id]={time,trace:valid?trace:[],runs:Number.isSafeInteger(runs)&&runs>0?runs:1}
  }
  return book
}
export const bestOf=(book:Notebook,id:Circuit)=>book[id]?.time??0
export function relativeGate(g:RCGate,p:V2){
  const dx=p.x-g.x,dz=p.z-g.z,s=Math.sin(g.yaw),c=Math.cos(g.yaw)
  return {lateral:c*dx+s*dz,along:s*dx-c*dz}
}
// The last few metres before a jump arch contain a fixed plywood kicker.
export const lip=.478,runup=2.123
export function rampY(course:RCCourse|null,p:V2){
  if(!course)return 0
  for(const g of course.gates)if(g.feature==='jump'){
    const {along,lateral}=relativeGate(g,p)
    if(along>-.284||along<-.284-runup||Math.abs(lateral)>g.r*.799)continue
    return lip*(1+(along+.284)/runup)
  }
  return 0
}
export function along(gate:RCGate,s:number){return move(gate,gate.yaw,s)}
