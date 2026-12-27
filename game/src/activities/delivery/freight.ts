import {flow,works} from '../../world/buildings/westLabs'

// All work positions live on the same paved forecourt. The first lift is
// straight ahead. Subsequent loads come from opposite sides of the yard.
export const bay=flow.pos(-5.127,5.72)
export const pickup=[
  {...flow.pos(-5.127,11.783),label:'齿轮泵',mark:'01',h:.741,color:'#2e7989'},
  {...flow.pos(2.318,15.693),label:'液压缸',mark:'02',h:.647,color:'#bc572c'},
  {...flow.pos(-9.148,21.819),label:'实验报告',mark:'03',h:.866,color:'#4464a0'}
]
export const freightGoals=pickup.flatMap((q,i)=>[
  {x:q.x,z:q.z,r:1.21,label:'叉起'+q.label},
  {...bay,r:1.21,label:'码放第 '+(i+1)+' 层'}
])
export const yardStart={...flow.pos(-5.127,17.646),yaw:works.angle}
// Free-play props sit clear of the exercise, near the equipment shutter.
export const yardProps=[
  {...flow.pos(13.18,14.914),kind:'box'},
  {...flow.pos(14.41,14.89),kind:'box'},
  {...flow.pos(11.998,14.141),kind:'cone'},
  {...flow.pos(18.22,14.192),kind:'bin'}
] as const
export const foreman=flow.pos(-1.274,20.564)
export const platform=.167,feet=1.192,topOfTine=.102
export function shelf(stage:number){
  let h=platform
  for(let i=0;i<stage;i++)h+=pickup[i].h
  return h
}
