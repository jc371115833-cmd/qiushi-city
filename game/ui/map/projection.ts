export type Position={x:number,z:number}
export type Pixel={x:number,y:number}

export function localPoint(e:Pick<MouseEvent,'clientX'|'clientY'>,r:Pick<DOMRect,'top'|'left'|'right'>,rotated:boolean):Pixel{
  return rotated?{x:e.clientY-r.top,y:r.right-e.clientX}:{x:e.clientX-r.left,y:e.clientY-r.top}
}

// Camera scale is CSS pixels per metre. All dimensions stay independent of
// the backing store so a marker remains selectable at any device pixel ratio.
export class Projection{
  constructor(private center:Position,private scale:number,private ox:number,private oy:number){}
  project=(v:Position):[number,number]=>[
    (v.x-this.center.x)*this.scale+this.ox,
    (v.z-this.center.z)*this.scale+this.oy
  ]
  unproject(p:Pixel){
    return {x:(p.x-this.ox)/this.scale+this.center.x,z:(p.y-this.oy)/this.scale+this.center.z}
  }
  anchored(p:Pixel,ratio:number){
    const point=this.unproject(p)
    return {x:point.x-(point.x-this.center.x)/ratio,z:point.z-(point.z-this.center.z)/ratio}
  }
}

type Box={x:number,y:number,w:number,h:number}
export class LabelField<T>{
  private blocked:Box[]=[]
  private hits:(Box&{value:T})[]=[]
  constructor(private width:number,private height:number){}
  avoid(x:number,y:number,w:number,h=8){this.blocked.push({x,y,w,h})}
  pick(x:number,y:number){
    return this.hits.find(b=>Math.abs(x-b.x)<b.w&&Math.abs(y-b.y)<b.h+2)?.value
  }
  place(value:T,x:number,y:number,w:number,offset:[number,number]=[0,0]){
    const candidates=[[x+offset[0],y+offset[1]+14],[x,y-14],[x+w+6,y],[x-w-6,y]]
    for(const [u,v] of candidates){
      if(u-w<2||u+w>this.width-2||v<10||v>this.height-10)continue
      if(this.blocked.some(b=>Math.abs(u-b.x)<w+b.w&&Math.abs(v-b.y)<8+b.h))continue
      const spot={x:u,y:v,w,h:8,value}
      this.blocked.push(spot)
      this.hits.push(spot)
      return spot
    }
    return undefined
  }
}
