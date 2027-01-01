/**
 * Static XZ broad phase. The margin covers frequent small queries without
 * allocating a result. Larger probes (such as a rescue patrol) visit only
 * the extra cells and test each candidate once, even across a cell corner.
 * The caller still checks the actual footprint and elevation.
 */
export class SpatialGrid<T>{
  private readonly cells=new Map<number,T[]>()
  private readonly none:T[]=[]
  constructor(private readonly size=20,private readonly margin=0){}
  private cell(v:number){return Math.floor(v/this.size)}
  put(x1:number,z1:number,x2:number,z2:number,item:T){
    const right=this.cell(x2+this.margin),south=this.cell(z2+this.margin)
    for(let x=this.cell(x1-this.margin);x<=right;x++){
      for(let z=this.cell(z1-this.margin);z<=south;z++){
        const key=x*65536+z,list=this.cells.get(key)
        if(list)list.push(item)
        else this.cells.set(key,[item])
      }
    }
  }
  at(x:number,z:number,radius=0){
    const extra=radius-this.margin
    if(extra<=0)return this.cells.get(this.cell(x)*65536+this.cell(z))??this.none
    if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(extra))return this.none
    const left=this.cell(x-extra),right=this.cell(x+extra)
    const north=this.cell(z-extra),south=this.cell(z+extra)
    if(left===right&&north===south)return this.cells.get(left*65536+north)??this.none
    const hits=new Set<T>()
    for(let i=left;i<=right;i++)for(let j=north;j<=south;j++){
      for(const item of this.cells.get(i*65536+j)??this.none)hits.add(item)
    }
    return Array.from(hits)
  }
}
