type Point={x:number,y:number}
const travel=(a:Point,b:Point)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)

// A second finger turns the entire interaction into a pinch, even when the
// browser sends both releases without an intervening pointermove.
export class MapGesture{
  private points=new Map<number,Point>()
  private drag=0
  private canPick=false
  // For each individual pointer event the other finger should stay over the same place.
  anchor:Point|undefined
  start(id:number,point:Point){
    this.points.set(id,point)
    this.anchor=undefined
    this.drag=0
    this.canPick=this.points.size===1
  }
  move(id:number,point:Point){
    const previous=this.points.get(id)
    if(!previous)return
    this.points.set(id,point)
    if(this.points.size===1){
      this.drag+=travel(previous,point)
      return {dx:point.x-previous.x,dy:point.y-previous.y}
    }
    if(this.points.size===2){
      const [[first,a],[,b]]=this.points,other=first===id?b:a
      this.anchor=other
      const before=Math.hypot(previous.x-other.x,previous.y-other.y)
      const after=Math.hypot(point.x-other.x,point.y-other.y)
      if(before>0&&after>0)return {zoom:after/before}
    }
    return undefined
  }
  end(id:number,point:Point){
    const previous=this.points.get(id)
    this.points.delete(id)
    return !!previous&&this.canPick&&this.drag+travel(previous,point)<8
  }
  cancel(id:number){this.points.delete(id)}
  clear(){this.points.clear();this.anchor=undefined}
}
