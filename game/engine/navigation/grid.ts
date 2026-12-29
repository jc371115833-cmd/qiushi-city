import {type Position as V2,clamp,dist,xy} from './geometry'
const {abs,min,max,hypot}=Math

// The straight chord across a corner can be unobstructed yet miss the
// entire junction. Stay near the corridor selected by the weighted search.
function follows(tail:V2,points:V2[],i:number,j:number,limit:number){
  const end=points[j],dx=end.x-tail.x,dz=end.z-tail.z,threshold=hypot(dx,dz)*limit
  for(let k=i;k<j;k++)
    if(abs(dx*(points[k].z-tail.z)-dz*(points[k].x-tail.x))>threshold)return false
  return true
}

export type Bounds={left:number,right:number,back:number,front:number}
export function makeGrid(bounds:Bounds,step=2.5,originZ=(_x:number)=>bounds.back){
  const w=1+Math.floor((bounds.right-bounds.left)/step),h=1+Math.floor((bounds.front-bounds.back)/step)
  const n=w*h
  const neighbors=[1,-1,w,-w,w+1,w-1,-w+1,-w-1]
  const from=(i:number)=>{
    const x=bounds.left+i%w*step
    return xy(x,originZ(x)+Math.floor(i/w)*step)
  }
  const grid=(x:number,z:number)=>clamp(Math.round((x-bounds.left)/step),1,w-2)+w*clamp(Math.round((z-originZ(x))/step),1,h-2)
  return {step,w,n,neighbors,from,grid}
}
type Mesh=ReturnType<typeof makeGrid>

// Shared lazy raster and generation stamps avoid rebuilding the graph for each patrol car.
export abstract class WeightedGrid {
  private cost:Uint8Array
  private autoCost:Uint8Array
  private visit:Int32Array
  private closed:Int32Array
  private length:Float32Array
  private previous:Int32Array
  private seq=0
  private heapId:number[]=[]
  private heapScore:number[]=[]
  // A 2.5 m cell can be clear while its outgoing diagonal intersects
  // a lamp or thin fence. Reject only an obstructed edge that a chosen
  // route actually needs. Pedestrians retain narrow gaps usable on foot.
  private blockedWalk=new Map<number,number>()
  private blockedCar=new Map<number,number>()
  protected through=new Map<number,number>()
  protected narrow=new Map<number,number>()
  protected turns=new Map<number,V2[]>()
  protected bayCost:Uint8Array
  protected constructor(protected mesh:Mesh){
    const {n}=mesh
    this.cost=new Uint8Array(n)
    this.autoCost=new Uint8Array(n)
    this.visit=new Int32Array(n)
    this.closed=new Int32Array(n)
    this.length=new Float32Array(n)
    this.previous=new Int32Array(n)
    this.bayCost=new Uint8Array(n)
  }
  // 255 is impassable. Smaller weights favour roads over cross-country
  // shortcuts. Dynamic parking is an independent, replaceable cost layer.
  protected abstract cell(id:number,point:V2,compact:boolean):number
  abstract clear(a:V2,b:V2,r?:number,parking?:boolean):boolean
  protected weight(id:number,compact=true){
    const cost=compact?this.cost:this.autoCost
    if(cost[id])return cost[id]
    const {n,w,from}=this.mesh
    if(id<w||id>=n-w||id%w===0||id%w===w-1)return cost[id]=255
    return cost[id]=this.cell(id,from(id),compact)
  }
  protected resetCells(){
    this.cost.fill(0)
    this.autoCost.fill(0)
  }
  protected resetEdges(){
    this.blockedWalk.clear()
    this.blockedCar.clear()
  }
  private node(p:V2,compact:boolean){
    const {from,grid,w,n}=this.mesh
    const id=grid(p.x,p.z),r=compact?.375:.952
    const open=(i:number)=>this.clear(p,from(i),r)
    if(this.weight(id,compact)!==255&&open(id))return id
    for(let d=1;d<=17;d++){
      let best=-1,low=Infinity
      for(let j=-d;j<=d;j++)for(let i=-d;i<=d;i++){
        if(max(abs(j),abs(i))!==d)continue
        const k=id+j*w+i
        if(k<0||k>=n||this.weight(k,compact)===255)continue
        const distance=dist(from(k),p)
        if(distance<low&&open(k)){best=k;low=distance}
      }
      if(best!==-1)return best
    }
    return id
  }
  private push(id:number,score:number){
    let k=this.heapId.length
    while(k>0){
      const p=(k-1)>>1
      if(this.heapScore[p]<=score)break
      this.heapId[k]=this.heapId[p];this.heapScore[k]=this.heapScore[p];k=p
    }
    this.heapId[k]=id;this.heapScore[k]=score
  }
  private take(){
    const id=this.heapId[0],tail=this.heapId.pop()!,score=this.heapScore.pop()!,count=this.heapId.length
    if(count){
      let p=0
      while(true){
        let child=p*2+1
        if(child>=count)break
        if(child+1<count&&this.heapScore[child+1]<this.heapScore[child])child++
        if(score<=this.heapScore[child])break
        this.heapId[p]=this.heapId[child];this.heapScore[p]=this.heapScore[child];p=child
      }
      this.heapId[p]=tail;this.heapScore[p]=score
    }
    return id
  }
  protected raster(a:V2,b:V2,compact:boolean,retries=6):V2[]{
    const {from,w,step,neighbors}=this.mesh
    if(dist(a,b)<(compact?54:34)&&this.clear(a,b,compact?.604:1.13,true))return [xy(a.x,a.z),xy(b.x,b.z)]
    const start=this.node(a,compact),end=this.node(b,compact),stamp=++this.seq
    const forbidden=compact?this.blockedWalk:this.blockedCar
    this.heapId.length=this.heapScore.length=0
    this.push(start,0);this.length[start]=0;this.visit[start]=stamp
    let finish=start,low=Infinity
    const tx=end%w,tz=Math.floor(end/w)
    while(this.heapId.length>0){
      const id=this.take()
      if(id===end){finish=end;break}
      if(this.closed[id]===stamp)continue
      this.closed[id]=stamp
      const score=this.length[id]
      const link=this.through.get(id)??(compact?this.narrow.get(id):undefined)
      const mask=forbidden.get(id)??0
      for(let d=0;d<(link===undefined?8:9);d++){
        const k=d===8?link!:id+neighbors[d]
        if(this.closed[k]===stamp||(mask&(1<<d)))continue
        const cost=this.weight(k,compact)
        if(cost===255)continue
        if(d>=4&&d<8&&(this.weight(id+(d%2?-1:1),compact)===255||this.weight(id+(d<6?w:-w),compact)===255))continue
        const next=score+(d===8?10*dist(from(id),from(k))/step:(cost+this.bayCost[k])*(d<4?1:1.41421))
        if(this.visit[k]===stamp&&this.length[k]<=next+.0001)continue
        this.length[k]=next;this.previous[k]=id;this.visit[k]=stamp
        const dx=abs(k%w-tx),dz=abs(Math.floor(k/w)-tz)
        const left=max(dx,dz)+.4142*min(dx,dz)
        if(left<low){low=left;finish=k}
        this.push(k,next+left*12)
      }
    }
    const points:V2[]=[],ids:number[]=[]
    for(let i=finish;i!==start&&points.length<3000;i=this.previous[i]){
      points.push(from(i));ids.push(i)
      if(this.narrow.get(i)===this.previous[i]&&this.turns.has(i)){
        for(const bend of this.turns.get(i)!){points.push(bend);ids.push(-1)}
      }
    }
    points.push(from(start));points.reverse();ids.push(start);ids.reverse()
    const out:V2[]=[xy(a.x,a.z)]
    for(let i=0;i<points.length;){
      let j=min(points.length-1,i+12)
      const tail=out[out.length-1]
      while(j>i&&(!follows(tail,points,i,j,compact?2.55:2.1)||!this.clear(tail,points[j],compact?.612:1.017,true)))j--
      if(j===i&&i>0&&ids[i]>=0&&ids[i-1]>=0&&!this.clear(tail,points[i],compact?.46:1.017)){
        const u=ids[i-1],v=ids[i]
        const d=neighbors.indexOf(v-u)
        if(d!==-1){
          if(!retries)return out
          forbidden.set(u,(forbidden.get(u)??0)|(1<<d))
          forbidden.set(v,(forbidden.get(v)??0)|(1<<neighbors.indexOf(u-v)))
          return this.raster(a,b,compact,retries-1)
        }
      }
      if(dist(tail,points[j])>.04)out.push(points[j])
      i=j+1
    }
    if(finish===end&&this.clear(out[out.length-1],b,compact?.375:.952)){
      // End at the requested entrance instead of doubling back from a
      // nearby grid vertex. Preserve the last bend when it clears a post.
      if(out.length>1&&dist(out[out.length-1],b)<2.4&&this.clear(out[out.length-2],b,compact?.54:1.017,true))out.pop()
      out.push(xy(b.x,b.z))
    }
    return out
  }
}
