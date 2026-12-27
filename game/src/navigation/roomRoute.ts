import {flights,levels,furnishings,liftStop,localLibrary,slabs,treadHeight,libFloor,type Flight,type Floor} from '../world/buildings/library'
import {abs,hypot,max,min,type V3} from '../math'
import {abovePad} from '../world/grades'
import type {Stop} from '../activities/study/margins'

export type Local={u:number,d:number}
export const gap=(a:Local,b:Local)=>hypot(a.u-b.u,a.d-b.d)
const width=269,height=211,total=width*height,step=.25
const col=(u:number)=>Math.round((u+33)/step)
const row=(d:number)=>Math.round((d+.5)/step)
const id=(p:Local)=>col(p.u)+row(p.d)*width
const loc=(i:number)=>({u:(i%width)*step-33,d:Math.floor(i/width)*step-.5})
const neighbours=[-1,1,-width,width,-width-1,-width+1,width+1,width-1]
const grids=new Map<Floor,Uint8Array>()
// These grids are built once as needed, from the same slabs and fittings as
// contact tests. A little extra clearance avoids grazing a turnstile or rail.
function surface(f:Floor){
  if(grids.has(f))return grids.get(f)!
  const cells=new Uint8Array(total)
  function stamp(u:number,d:number,w:number,l:number,value:number,margin=0){
    const a=max(0,Math.ceil((u-w*.5-margin+33)/step)),b=min(width-1,Math.floor((u+w*.5+margin+33)/step))
    if(b<a)return
    const c=max(0,Math.ceil((d-l*.5-margin+.5)/step)),e=min(height-1,Math.floor((d+l*.5+margin+.5)/step))
    for(let n=c;n<=e;n++)cells.fill(value,n*width+a,n*width+b+1)
  }
  for(const v of slabs)if(v.level===f)stamp(v.u,v.d,v.w,v.l,1)
  if(f===1){
    stamp(0,4.55,33.48,2.77,1)
    stamp(0,-.025,44,.84,0)
    for(const side of [-1,1])stamp(side*20,6.6,7.21,14.4,0)
    stamp(0,13.13,51,2.731,0)
  }
  for(const v of furnishings){
    if(v.level!==f&&!(v.kind==='balcony'&&v.base===levels[f]))continue
    stamp(v.u,v.d,v.w,v.l,0,v.kind==='staff'?.36:.407)
  }
  for(const v of flights)if(v.bottom&&(v.bottom===f||v.top===f))
    stamp(v.u,(v.from+v.to)*.5,v.w,abs(v.from-v.to),0,.381)
  for(const side of [-1,1])stamp(side*32.61,27,2.03,54,0)
  stamp(0,13.379,68,.974,0)
  grids.set(f,cells)
  return cells
}
function near(cells:Uint8Array,v:Local,field?:Int32Array){
  const at=id(v)
  if(cells[at]&&(!field||field[at]))return at
  let nearest=-1,low=Infinity
  for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){
    const n=at+i+j*width
    if(!cells[n]||field&&!field[n])continue
    const d=gap(loc(n),v)
    if(d<low){nearest=n;low=d}
  }
  return nearest
}
function free(cells:Uint8Array,a:Local,b:Local){
  const len=Math.ceil(gap(a,b)*9)
  for(let j=1;j<=len;j++)if(!cells[col(a.u+(b.u-a.u)*j/len)+row(a.d+(b.d-a.d)*j/len)*width])return false
  return true
}
class Field{
  private cells:Uint8Array
  private next=new Int32Array(total)
  private end:number
  constructor(public level:Floor,public goal:Local){
    const cells=this.cells=surface(level),i=this.end=near(cells,goal)
    if(i<0)return
    // Breadth-first search runs on goal changes, never per animation frame.
    const q=new Int32Array(total),next=this.next
    let count=1
    q[0]=i;next[i]=-1
    for(let n=0;n<count;n++){
      const from=q[n]
      for(let k=0;k<8;k++){
        const j=from+neighbours[k]
        if(next[j]||!cells[j])continue
        if(k>=4){
          const sign=neighbours[k]>0?width:-width
          if(!cells[from+sign]||!cells[j-sign])continue
        }
        next[j]=from;q[count++]=j
      }
    }
  }
  line(pos:Local){
    const at=near(this.cells,pos,this.next),arr:Local[]=[]
    if(this.end<0||at<0)return arr
    let from=at
    while(from!==this.end&&arr.length<96){
      let n=this.next[from]
      while(n!==this.end&&free(this.cells,loc(from),loc(this.next[n])))n=this.next[n]
      arr.push(loc(n))
      from=n
    }
    if(!arr.length||gap(arr[arr.length-1],this.goal)>.16)arr.push(this.goal)
    return arr
  }
}
export const atLift=(floor:Floor):Local=>({u:liftStop.u,d:floor===1?10.56:16.816})
export const inLower=(p:Local,floor:Floor)=>floor===1&&p.d>26
export const upper=(p:Local,floor:Floor)=>floor===2&&p.d>27.53
export function zone(p:Local,floor:Floor){
  if(inLower(p,floor))return '下层书库'
  if(upper(p,floor))return '上层书库'
  if(floor===1)return '入馆大厅'
  if(floor===2)return p.u>26.68?'研讨区':'流通大厅'
  if(p.u< -12.62&&p.d<27.14)return ['','','','301 自修','401 参考','501 报刊'][floor]
  if(p.d>=27.14)return floor===3?'300 阅览':floor===4?'阅览阁楼':'期刊自修'
  return '玉泉分馆'
}
function here(at:Local,h:number,s:Flight){
  return !!s.bottom&&abs(s.u-at.u)<=s.w*.5+.016&&at.d>min(s.from,s.to)-.18&&at.d<max(s.from,s.to)+.18&&abs(h-treadHeight(s,at.d))<.446
}
function portal(f:Floor,at:Local,to:Stop){
  const lower=inLower(at,f),dest=inLower(to,to.level)
  if(lower===dest&&to.level===f)return
  if(lower||dest&&f===2)return flights[2]
  return f===1||f===2&&to.level===1?flights[1]:undefined
}
export type Leg={level:Floor,goal:Local,label:string,via:'lift'|'steps'|'end',path:Local[],length:number}
export class RoomRoute{
  private field?:Field
  private last?:{pos:Local,goal:Stop,f:Floor,leg:Leg}
  plan(p:V3,to:Stop):Leg{
    const at=localLibrary(p),h=abovePad(p),f=libFloor(h)
    if(this.last&&to===this.last.goal&&f===this.last.f&&gap(this.last.pos,at)<.156)return this.last.leg
    const current=flights.find(s=>here(at,h,s)),stair=current||portal(f,at,to)
    let goal:Local=to,label=to.name,via:Leg['via']='end'
    let crossing:Local|undefined
    if(stair){
      const s=stair,sign=Math.sign(s.to-s.from)
      const up=s===flights[2]?!inLower(to,to.level):s===flights[1]?(to.level!==1||inLower(to,to.level)):to.level>=s.top
      const low={u:s.u,d:s.from-sign*.944},high={u:s.u,d:s.to+sign*.944}
      goal=up?low:high;crossing=up?high:low
      label=s===flights[2]?up?'上层书库':'下层书库':(up?'上 ':'下 ')+(up?s.top:s.bottom)+'F'
      via='steps'
    }else if(f!==to.level){
      goal=atLift(f);label='乘电梯去 '+(inLower(to,to.level)?2:to.level)+'F';via='lift'
    }
    let path:Local[]=[]
    if(!current&&!(crossing&&gap(goal,at)<1.247)){
      if(!this.field||this.field.level!==f||gap(this.field.goal,goal)>.09)this.field=new Field(f,goal)
      path=this.field.line(at)
    }
    if(crossing)path.push(crossing)
    const length=path.reduce((sum,v,i)=>sum+gap(v,i?path[i-1]:at),0)
    const leg={level:f,goal:crossing||goal,label,via,path,length}
    this.last={pos:at,goal:to,f,leg}
    return leg
  }
}
