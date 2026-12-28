import {clamp,lerp} from '../../math'
import type {Journal} from '../../save'

export type Drop={x:number,y:number}
type Point=readonly [number,number]
type Line=readonly Point[]
type Sketch={name:string,lines:readonly Line[],note:string}
const catFace:Point[]=[]
for(let i=0;i<=24;i++){
  const a=Math.PI*i/24
  catFace.push([.564*Math.cos(a),.012+.518*Math.sin(a)])
}
catFace.push([-.522,-.566],[-.232,-.364],[0,-.398],[.244,-.364],[.519,-.566],[.564,.012])
export const designs:readonly Sketch[]=[
  {name:'纸飞机',note:'给赶早八的你，留一条起飞跑道。',lines:[
    [[-.722,-.156],[.59,-.523],[.221,.609],[-.114,.233],[-.414,.482],[-.37,.055],[-.722,-.156]],
    [[-.37,.055],[.59,-.523],[-.114,.233]]
  ]},
  {name:'玉泉门',note:'从浙大路出发，穿过这扇熟悉的门。',lines:[
    [[-.68,.434],[-.68,-.341],[-.47,-.341],[-.47,-.257],[.47,-.257],[.47,-.341],[.68,-.341],[.68,.434]],
    [[-.68,.434],[-.47,.434],[-.47,.014],[.47,.014],[.47,.434],[.68,.434]],
    [[-.255,.014],[-.255,.426]],[[.255,.014],[.255,.426]]
  ]},
  {name:'校园猫',note:'这位同学只来蹭课，偶尔也蹭你的椅子。',lines:[
    catFace,[[-.34,.016],[-.259,-.062],[-.176,.016]],[[.176,.016],[.259,-.062],[.34,.016]],
    [[-.166,.183],[-.094,.241],[0,.164],[.094,.241],[.166,.183]],
    [[-.739,.094],[-.454,.141]],[[.454,.141],[.739,.094]]
  ]}
]
export const passMark=70
export const latteBonus=30
export const lattePrize=35
export const freeArt=designs.length
export const passed=(marks:number[])=>marks.filter(n=>n>=passMark).length
function distance(a:Drop,b:Drop){return Math.hypot(a.x-b.x,a.y-b.y)}
function sample(points:Drop[]){
  const out:Drop[]=[points[0]]
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],steps=Math.ceil(distance(a,b)/.034)
    for(let j=1;j<=steps;j++)out.push({x:lerp(a.x,b.x,j/steps),y:lerp(a.y,b.y,j/steps)})
  }
  return out
}
const guides=designs.map(sketch=>sketch.lines.flatMap(line=>sample(line.map(([x,y])=>({x,y})))))
// Symmetric coverage rewards tracing in either direction. A dot in the
// middle or an entire cup scribbled over cannot stand in for the outline.
function coverage(from:Drop[],to:Drop[]){
  let total=0
  for(const p of from){
    let sq=.034
    for(const q of to){
      sq=Math.min(sq,(q.x-p.x)**2+(q.y-p.y)**2)
      if(sq<.0016)break
    }
    total+=clamp((.159-Math.sqrt(sq))/.115)
  }
  return total/from.length
}

const startCost=.062
export class LatteArt{
  strokes:Drop[][]=[]
  private pouring=false
  private used=0
  private readonly capacity:number
  constructor(readonly design:number){
    if(!Number.isInteger(design)||design<0||design>freeArt)throw new RangeError('图案不存在')
    const lines=designs[design]?.lines
    this.capacity=lines?lines.reduce((sum,line)=>{
      for(let k=1;k<line.length;k++)sum+=Math.hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1])
      return sum+startCost
    },0)*1.53:23
  }
  get free(){return this.design===freeArt}
  get remaining(){return Math.max(0,1-this.used/this.capacity)}
  get drawing(){return this.pouring}
  begin(p:Drop){
    this.lift()
    if(!(Math.hypot(p.x,p.y)<=.978)||this.used+startCost>this.capacity)return false
    this.strokes.push([{...p}])
    this.used+=startCost
    this.pouring=true
    return true
  }
  move(p:Drop){
    if(!this.pouring)return false
    const r=Math.hypot(p.x,p.y)
    if(!Number.isFinite(r)){this.lift();return false}
    const line=this.strokes[this.strokes.length-1],a=line[line.length-1]
    const b=r>.978?{x:p.x*.978/r,y:p.y*.978/r}:p
    const length=distance(a,b)
    if(r>.978)this.lift()
    if(length<.009)return false
    const amount=Math.min(this.capacity-this.used,length)
    const t=amount/length
    line.push({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t)})
    this.used+=amount
    if(t<1||this.remaining<.0001)this.lift()
    return true
  }
  lift(){this.pouring=false}
  undo(){
    this.lift()
    const line=this.strokes.pop()
    if(!line)return
    this.used-=startCost
    for(let i=1;i<line.length;i++)this.used-=distance(line[i-1],line[i])
    if(!this.strokes.length)this.used=0
  }
  score(){
    if(this.free||!this.strokes.length)return 0
    const ink=this.strokes.flatMap(sample),guide=guides[this.design]
    const shape=coverage(guide,ink),clean=coverage(ink,guide)
    return Math.round(100*Math.sqrt(shape*clean)*Math.min(1,shape*1.64))
  }
  record(j:Journal){
    this.lift()
    const score=this.score()
    if(this.free)return {score,bonus:0,prize:0,improved:false}
    const best=j.latte[this.design],improved=score>best
    if(improved)j.latte[this.design]=score
    const bonus=score>=passMark?latteBonus:0
    const prize=bonus&&best<passMark?lattePrize:0
    j.score+=prize
    return {score,bonus,prize,improved}
  }
}
