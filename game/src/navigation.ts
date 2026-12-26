import {outwardGuide} from './driving'
import {xiaoqiao} from './bridges'
import {westGate} from './west'
import {blocksLine} from './perimeter'
import {trailRoute} from './trailMap'
import {type Campus} from './campus'
import {type V2,clamp,dist,lerp,xy,min,max,hypot,abs,vec} from './math'
import {LIMIT} from './places'
// Centre one row of the vehicle grid in the narrow south entrance.
const step=2.5
const originZ=(x:number)=>LIMIT.back+clamp((-x-355)/26)
const w=1+Math.floor((LIMIT.right-LIMIT.left)/step),h=1+Math.floor((LIMIT.front-LIMIT.back)/step)
const n=w*h
const neighbors=[1,-1,w,-w,w+1,w-1,-w+1,-w-1]
const from=(i:number)=>{
  const x=LIMIT.left+i%w*step
  return xy(x,originZ(x)+Math.floor(i/w)*step)
}
const grid=(x:number,z:number)=>clamp(Math.round((x-LIMIT.left)/step),1,w-2)+w*clamp(Math.round((z-originZ(x))/step),1,h-2)
// Shared lazy raster and generation stamps avoid rebuilding the graph for each patrol car.
export class Navigator {
  private cost=new Uint8Array(n)
  private visit=new Int32Array(n)
  private closed=new Int32Array(n)
  private length=new Float32Array(n)
  private previous=new Int32Array(n)
  private seq=0
  private heapId:number[]=[]
  private heapScore:number[]=[]
  private through=new Map<number,number>()
  private narrow=new Map<number,number>()
  private turns=new Map<number,V2[]>()
  constructor(readonly world:Campus){
    // A separate graph edge follows the narrow pedestrian aisle at the
    // southern gate. Cars cannot use this shortcut through the bollards.
    for(const [u,v] of [[grid(-413,-384.5),grid(-400.5,-384.5)]]){
      if(this.clear(from(u),from(v),.555)&&this.weight(u)<255&&this.weight(v)<255){
        this.narrow.set(u,v);this.narrow.set(v,u)
      }
    }
    const v=grid(-198,-585.5),u=grid(-198,-570.5)
    const r=vec(westGate.pos(0,-3.281)),s=vec(westGate.pos(0,3.52))
    if(this.weight(u)<255&&this.weight(v)<255&&this.clear(r,s,.552)&&this.clear(from(u),r,.573)&&this.clear(s,from(v),.573)){
      this.narrow.set(u,v);this.narrow.set(v,u);this.turns.set(u,[r,s]);this.turns.set(v,[s,r])
    }
    // The footbridge is slightly oblique to the street. Lead walkers from
    // the campus paving through the centre lane, then between the kerb posts.
    // Keep an intermediate connection on the deck so a route ending
    // halfway across never sends the player to the opposite bank first.
    for(const [f,g,before,after] of [[grid(302,2),grid(302,14.5),-4.362,2.712],[grid(302,19.5),grid(299.5,32),14.184,21.598]]){
      const bends=[before,after].map(d=>vec(xiaoqiao.pos(0,d)))
      const chain=[from(f),...bends,from(g)]
      if(this.weight(f)<255&&this.weight(g)<255&&chain.every((q,i)=>!i||this.clear(chain[i-1],q,.622))){
        this.narrow.set(f,g);this.narrow.set(g,f);this.turns.set(f,bends);this.turns.set(g,bends.slice().reverse())
      }
    }
    // The 2.5 m raster cannot follow the 7° skew between the booths and the
    // Xixi pavement. Connect the two clear grid cells on the centre lane.
    for(const [u,v] of [[grid(802,-405.5),grid(827,-403)],[grid(807,-405.5),grid(834.5,-400.5)]]){
      if(this.clear(from(u),from(v),1.19)&&this.weight(u)<255&&this.weight(v)<255){
        this.through.set(u,v);this.through.set(v,u)
      }
    }
  }
  private weight(id:number){
    if(this.cost[id])return this.cost[id]
    const {x,z}=from(id)
    if(id<w||id>=n-w||id%w===0||id%w===w-1||this.world.hit(x,z,1.23))return this.cost[id]=255
    const route=this.world.nearRoad(x,z,-.58)
    return this.cost[id]=route?(route.road.w>=5?10:14):this.world.surface(x,z,.55)?16:23
  }
  private node(p:V2){
    const id=grid(p.x,p.z)
    if(this.weight(id)!==255&&!blocksLine(p,from(id)))return id
    for(let d=1;d<=17;d++){
      let best=-1,low=Infinity
      for(let j=-d;j<=d;j++)for(let i=-d;i<=d;i++){
        if(max(abs(j),abs(i))!==d)continue
        const k=id+j*w+i
        if(k<0||k>=n||this.weight(k)===255)continue
        const distance=dist(from(k),p)
        if(distance<low&&!blocksLine(p,from(k))){best=k;low=distance}
      }
      if(best!==-1)return best
    }
    return id
  }
  clear(a:V2,b:V2,r=.96){
    if(blocksLine(a,b))return false
    const count=Math.ceil(dist(a,b)/(r<.7?.492:1.32))
    for(let i=1;i<count;i++){
      const t=i/count
      if(this.world.hit(lerp(a.x,b.x,t),lerp(a.z,b.z,t),r))return false
    }
    return true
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
  path(a:V2,b:V2,compact=true){
    if(compact&&(a.z<-714||b.z<-714)){
      const path=trailRoute(a,b,(p,q)=>this.street(p,q,compact))
      if(path&&!path.some((p,i)=>i&&blocksLine(path[i-1],p)))return path
    }
    return this.street(a,b,compact)
  }
  street(a:V2,b:V2,compact=false){
    if(!compact){
      const guided=outwardGuide(a,b,(u,v)=>this.raster(u,v,false))
      if(guided)return guided
    }
    return this.raster(a,b,compact)
  }
  private raster(a:V2,b:V2,compact:boolean){
    if(dist(a,b)<(compact?54:34)&&this.clear(a,b,compact?.604:1.13))return [xy(a.x,a.z),xy(b.x,b.z)]
    const start=this.node(a),end=this.node(b),stamp=++this.seq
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
      for(let d=0;d<(link===undefined?8:9);d++){
        const k=d===8?link!:id+neighbors[d]
        if(this.closed[k]===stamp)continue
        const cost=this.weight(k)
        if(cost===255)continue
        if(d>=4&&d<8&&(this.weight(id+(d%2?-1:1))===255||this.weight(id+(d<6?w:-w))===255))continue
        const next=score+(d===8?10*dist(from(id),from(k))/step:cost*(d<4?1:1.41421))
        if(this.visit[k]===stamp&&this.length[k]<=next+.0001)continue
        this.length[k]=next;this.previous[k]=id;this.visit[k]=stamp
        const dx=abs(k%w-tx),dz=abs(Math.floor(k/w)-tz)
        const left=max(dx,dz)+.4142*min(dx,dz)
        if(left<low){low=left;finish=k}
        this.push(k,next+left*12)
      }
    }
    const points:V2[]=[]
    for(let i=finish;i!==start&&points.length<3000;i=this.previous[i]){
      points.push(from(i))
      if(this.narrow.get(i)===this.previous[i]&&this.turns.has(i))points.push(...this.turns.get(i)!)
    }
    points.push(from(start));points.reverse()
    const out:V2[]=[xy(a.x,a.z)]
    for(let i=0;i<points.length;){
      let j=min(points.length-1,i+12)
      while(j>i&&!this.clear(out[out.length-1],points[j],compact?.612:1.01))j--
      out.push(points[j]);i=j+1
    }
    if(finish===end&&!blocksLine(out[out.length-1],b))out.push(xy(b.x,b.z))
    return out
  }
}
