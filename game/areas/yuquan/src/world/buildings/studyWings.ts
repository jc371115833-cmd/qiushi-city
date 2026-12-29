import {studyDesks,type HallNumber} from './studyDesks'

type Use='lab'|'seminar'|'study'
export type WingRoom={u:number,w:number,code:string,title:string,kind:Use}
type Entry=[string,string,Use]
// Historical room references and new game rooms. The public map shows
// building outlines only. Door spacing and the order here are designed for play.
const first:Entry[][]=[
  [['','学术报告厅','seminar'],['','学生自习室','study'],['','信息电子研讨','seminar'],['','开放自习','study']],
  [['','数字通信','seminar'],['','微电子实验','lab'],['','电路基础','seminar'],['','静音自习','study']],
  [['','电磁场研讨','seminar'],['','射频电路','lab'],['','信号处理','seminar'],['','学生自习室','study']],
  [['','微波技术','seminar'],['','开放自习','study'],['','集成电路设计','seminar'],['','学术交流','seminar']]
]
const second:Entry[][]=[
  [['104','嵌入式人工智能','lab'],['115','机电运动控制','lab'],['116','电机实验室','lab'],['121','机电综合创新','lab']],
  [['213','控制理论实验室','lab'],['','自动化研讨室','seminar'],['','信号实验','lab'],['','开放自习','study']],
  [['313','应用电子研讨','seminar'],['','数字电路实验','lab'],['','嵌入式设计','lab'],['','开放自习','study']],
  [['405','联合研究交流','seminar'],['410','学术研讨','seminar'],['','电力电子实验','lab'],['','开放自习','study']]
]
const third:Entry[][]=[
  [['','光学史研讨','seminar'],['105','微纳光子学','lab'],['','开放自习','study'],['','应用光学','seminar'],['135','光学传递函数','lab'],['','阅览室','study']],
  [['','光学系统','seminar'],['','开放自习','study'],['','光谱学','seminar'],['211','光电工程实验','lab'],['','小组研讨','seminar'],['','静音自习','study']],
  [['','光电成像','seminar'],['','物理光学','seminar'],['','开放自习','study'],['','光学工程','seminar'],['','小组研讨','seminar'],['338','悦空间','study']],
  [['','光学设计研讨','seminar'],['','光通信','seminar'],['','开放自习','study'],['','精密仪器','seminar'],['440','会议室','seminar'],['','静音自习','study']]
]
const fourth:Entry[][]=[
  [['112','研讨教室','seminar'],['','材料导论','seminar'],['','开放自习','study'],['','晶体结构','seminar'],['','小组讨论','seminar'],['','静音自习','study']],
  [['','材料物理','seminar'],['','开放自习','study'],['','近代物理','seminar'],['','工程训练','seminar'],['','小组讨论','seminar'],['','静音自习','study']],
  [['307','研讨教室','seminar'],['','复合材料','seminar'],['','开放自习','study'],['','热力学','seminar'],['','小组讨论','seminar'],['','静音自习','study']],
  [['404','研讨教室','seminar'],['','金属材料','seminar'],['','开放自习','study'],['','材料设计','seminar'],['','小组讨论','seminar'],['','静音自习','study']]
]
function rooms(no:HallNumber,data:Entry[][]){
  const w=no===1?7.5:no===2?8:9
  return data.map((entries,f)=>entries.map(([number,title,kind],i):WingRoom=>{
    const index=no<=2?i%2:i
    const u=(7.45+(index+.5)*w)*(no===3||index!==i?1:-1)
    const code=number||String(f+1)+String.fromCharCode(65+i)
    return {u,w,code,title,kind}
  }))
}
const wings={1:rooms(1,first),2:rooms(2,second),3:rooms(3,third),4:rooms(4,fourth)}
export const studyWings=(no:HallNumber,level:number)=>wings[no][level-1]

export const loungeDesks=[18.5,21.02,23.54,26.06,28.58].flatMap(d=>
  [-5.64,-4.43,-2.85,-1.64,1.64,2.85,4.43,5.64].map(u=>({u,d,study:true})))
export const labBenches=(room:WingRoom)=>[6.27,8.94,11.61].flatMap(d=>
  [-1,1].map(s=>({u:room.u+s*1.98,d,w:2.15,l:.94,h:1.48})))
export const wingDesks=(room:WingRoom)=>room.kind==='lab'?[]:[6.1,8.3,10.5].flatMap(d=>
  [-2.53,-1.315,1.315,2.53].map(x=>({u:room.u+x,d,study:room.kind==='study'})))
function seating(no:HallNumber){
  return wings[no].map(rooms=>[...studyDesks,...rooms.flatMap(wingDesks),...(no>=3?loungeDesks:[])])
}
const seats={1:seating(1),2:seating(2),3:seating(3),4:seating(4)}
export const roomSeats=(no:HallNumber,level:number)=>seats[no][level-1]
export function wingFurniture(no:HallNumber,level:number){
  const benches=studyWings(no,level).filter(r=>r.kind==='lab').flatMap(labBenches)
  const desks=roomSeats(no,level).slice(studyDesks.length).map(({u,d})=>({u,d:d-.216,w:1.19,l:1.033,h:.932}))
  if(no>=3)desks.push({u:-4.3,d:30.7,w:1.49,l:.659,h:1.067})
  return [...benches,...desks]
}
export function wingAt(no:HallNumber,level:number,u:number){
  return studyWings(no,level).find(r=>Math.abs(u-r.u)<r.w/2)
}
