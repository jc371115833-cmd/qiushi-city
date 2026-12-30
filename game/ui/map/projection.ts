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
  private masks:Box[]=[]
  private pins:{x:number,y:number,r:number,value:T}[]=[]
  constructor(private width:number,private height:number){}
  avoid(x:number,y:number,w:number,h=8){this.blocked.push({x,y,w,h})}
  mask(x:number,y:number,w:number,h:number){
    this.masks.push({x,y,w,h})
    this.avoid(x,y,w,h)
  }
  visible(x:number,y:number){
    return x>=0&&y>=0&&x<this.width&&y<this.height&&
      !this.masks.some(b=>Math.abs(x-b.x)<b.w&&Math.abs(y-b.y)<b.h)
  }
  caption(x:number,y:number,width:number,r:number):[number,number]|undefined{
    if(x<0||x>=this.width||y<0||y>=this.height)return
    const w=Math.min(width,this.width*.5-3),u=Math.max(w+3,Math.min(x,this.width-w-3))
    for(const v of [y-r-15,y+r+15]){
      if(v<12||v>this.height-12)continue
      if(this.masks.some(b=>Math.abs(u-b.x)<w+b.w&&Math.abs(v-b.y)<10+b.h))continue
      this.avoid(u,v,w,10)
      return [u,v]
    }
    return undefined
  }
  // Register only symbols that were painted in the current view. Hidden
  // layers and off-screen points must never steal a tap on empty ground.
  pin(value:T,x:number,y:number,r=4){
    if(!this.visible(x,y))return false
    this.pins.push({value,x,y,r})
    this.avoid(x,y,r,r)
    return true
  }
  pick(x:number,y:number){
    if(!this.visible(x,y))return
    let nearest,dist=18
    for(const pin of this.pins){
      const d=Math.hypot(x-pin.x,y-pin.y)
      if(d<=dist){nearest=pin;dist=d}
    }
    if(nearest&&dist<=nearest.r+1)return nearest.value
    return this.hits.find(b=>Math.abs(x-b.x)<b.w&&Math.abs(y-b.y)<b.h+2)?.value??nearest?.value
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
