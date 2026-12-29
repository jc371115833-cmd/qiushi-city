import {clamp,ground} from './campus'

type Vec=[number,number,number]
type Cut={title:string,subtitle:string,from:Vec,to:Vec,focus:Vec,hours:number,seconds:number,angle:number}
const hall=ground(125,-44),reading=ground(188,-20),villa=ground(-12,-101)
// Absolute camera paths in the game world. The film borrows the current
// renderer, keeping the player's room, time, controls and journal intact.
export const cuts:Cut[]=[
  {title:'之江一日',subtitle:'都克堂 · 月轮放映会',hours:0,seconds:4.6,angle:39,
    from:[125,hall+1.82,-43.2],to:[125,hall+2.71,-47.45],focus:[125,hall+3.54,-56.31]},
  {title:'月轮山下',subtitle:'山路向上，钱塘江在身后。',hours:0,seconds:5.4,angle:46,
    from:[58,93,206],to:[98,76,168],focus:[82,21,76]},
  {title:'早课',subtitle:'穿过钟楼，慎思堂的白柱就在草坪那头。',hours:0,seconds:5.2,angle:47,
    from:[75,18.4,78],to:[86,22,66],focus:[82,21.4,41]},
  {title:'午后',subtitle:'1932 年，校友募建的图书馆落成。',hours:0,seconds:5.3,angle:50,
    from:[182,reading+2.65,21],to:[191,reading+6.75,10],focus:[188,reading+6.2,-10]},
  {title:'过桥',subtitle:'走到桥中间，山谷里还藏着一片水光。',hours:0,seconds:5.3,angle:58,
    from:[309,21.52,36],to:[320,19.77,43],focus:[318,15.28,55]},
  {title:'斜阳',subtitle:'上红房的三道拱，接住一天最后的阳光。',hours:1,seconds:5.2,angle:50,
    from:[-15.2,villa+.68,-77.65],to:[-9.67,villa+3.35,-79.86],focus:[-12,villa+4.74,-92]},
  {title:'灯火',subtitle:'晚自习散了，回头再看一眼同怀堂。',hours:2,seconds:6.4,angle:49,
    from:[86,19,85],to:[79,27,99],focus:[82,29,126]}
]
export class Cinema{
  index=0
  time=0
  paused=false
  constructor(readonly still=false){}
  get cut(){return cuts[this.index]}
  get fraction(){return this.time/this.cut.seconds}
  // The same paused frame must be visible on screen and in a saved still.
  get sceneTime(){return this.index*10+(this.still?this.cut.seconds*.5:this.time)}
  get finished(){return this.index===cuts.length-1&&this.time>=this.cut.seconds}
  move(by:number){
    this.index=clamp(this.index+by,0,cuts.length-1)
    this.time=0
  }
  step(dt:number){
    if(this.paused||this.finished)return
    this.time+=dt
    while(this.time>=this.cut.seconds&&!this.finished){
      this.time-=this.cut.seconds
      this.index++
    }
    if(this.finished)this.time=this.cut.seconds
  }
  frame(){
    const {from,to,focus,hours,angle}=this.cut
    const u=this.still?.5:this.fraction
    const t=u*u*(3-2*u)
    const sample=(i:number)=>from[i]+(to[i]-from[i])*t
    const fade=this.still||this.paused?0:1-Math.min(1,this.time*2.9,(this.cut.seconds-this.time)*2.9)
    return {x:sample(0),y:sample(1),z:sample(2),focus,hours,angle,fade}
  }
}
