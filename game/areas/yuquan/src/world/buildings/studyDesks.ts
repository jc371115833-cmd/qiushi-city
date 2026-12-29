// One walkable aisle from each door to the rear landing. Local +d faces
// the board. Seats are part of the desk footprint until the player sits.
export type HallNumber=1|2|3|4
export const studyName=(no:HallNumber)=>'教'+'一二三四'[no-1]
export const studyPlace={1:2,2:3,3:5,4:6}
export const studyCourses={
  1:['数字电路','电子技术','通信原理','电磁场与波'],
  2:['高等数学','线性代数','概率统计','大学物理'],
  3:['光学','光电子学','激光原理','光学设计'],
  4:['工程制图','电路原理','信号与系统','自动控制原理']
}
export const studyDesks=[-1,1].flatMap(sign=>[5.51,7.34,9.17].flatMap(d=>
  [4.58,6.32].map(u=>({u:sign*u,d,study:sign>0}))))
export const studyFurniture=[
  ...studyDesks.map(({u,d})=>({u,d:d-.216,w:1.19,l:1.033,h:.932})),
  {u:-5.69,d:10.943,w:1.49,l:.659,h:1.067},
  {u:5.68,d:11.522,w:2.594,l:.494,h:2.076}
]
