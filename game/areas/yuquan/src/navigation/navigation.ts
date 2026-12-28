import {outwardGuide} from './driving'
import {poolGates,poolFence} from '../world/sports/swimming'
import {xiaoqiao} from '../world/streets/bridges'
import {westGate} from '../world/streets/west'
import {blocksLine} from '../world/streets/perimeter'
import {trailEntry,trailRoute,onTrailNetwork,transferToTrail} from './trailMap'
import {type Campus} from '../world/campus'
import {type V2,type Point,Grid,clamp,dist,lerp,xy,min,max,hypot,abs,vec,point,move,segmentDistance} from '../math'
import {type Ride} from '../state'
import {vehicleSpecs} from '../simulation/vehicleSpecs'
import {LIMIT} from '../world/places'
// The straight chord across a corner can be unobstructed yet miss the
// entire junction. Stay near the corridor selected by the weighted search.
function follows(tail:V2,points:V2[],i:number,j:number,limit:number){
  const end=points[j],dx=end.x-tail.x,dz=end.z-tail.z,threshold=hypot(dx,dz)*limit
  for(let k=i;k<j;k++)
    if(abs(dx*(points[k].z-tail.z)-dz*(points[k].x-tail.x))>threshold)return false
  return true
}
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
  private autoCost=new Uint8Array(n)
  private visit=new Int32Array(n)
  private closed=new Int32Array(n)
  private length=new Float32Array(n)
  private previous=new Int32Array(n)
  private seq=0
  private heapId:number[]=[]
  private heapScore:number[]=[]
  // A 2.5 m cell can be clear while its outgoing diagonal intersects
  // a lamp or thin fence. Reject only an obstructed edge that a chosen
  // route actually needs. Pedestrians retain narrow gaps usable on foot.
  private blockedWalk=new Map<number,number>()
  private blockedCar=new Map<number,number>()
  private parked=new Grid<{a:Point,b:Point,r:number}>(12)
  private bayCost=new Uint8Array(n)
  // Parking changes when a player borrows, moves or returns a vehicle.
  // Keep it separate from permanent blocked edges: a marked entrance
  // and a player standing beside a parked bike must remain reachable.
  setParking(rides:Ride[],current:Ride|null=null){
    this.parked=new Grid(12)
    this.bayCost.fill(0)
    for(const v of rides){
      if(v===current||v.deck!==undefined)continue
      const {width,length}=vehicleSpecs[v.kind]
      const l=(length-width)*.48,r=width*.47
      const a=point(move(v,v.yaw,l)),b=point(move(v,v.yaw,-l))
      const extent=l+r+1.52
      this.parked.put(v.x-extent,v.z-extent,v.x+extent,v.z+extent,{a,b,r})
      const center=grid(v.x,v.z)
      for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
        const id=center+i+j*w
        if(id<0||id>=n)continue
        const p=from(id),gap=segmentDistance(p.x,p.z,a,b)-r
        if(gap<1.76)this.bayCost[id]=max(this.bayCost[id],gap<1.21?56:7)
      }
    }
  }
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
      this.passage(f,g,bends)
    }
    // Both corners of the pool have staggered obstacles. Connect clear
    // pedestrian cells through the actual gap, never through the net.
    const [left,right]=poolGates[1],aisle=(left+right)/2
    this.passage(grid(247,-30.5),grid(249.5,-23),[xy(aisle,poolFence(aisle)),xy(aisle,-24.4)])
    this.passage(grid(187,-23),grid(192,-23),[xy(188.484,-21.826),xy(190.21,-21.836)])
    // The 2.5 m raster cannot follow the 7° skew between the booths and the
    // Xixi pavement. Connect the two clear grid cells on the centre lane.
    // Inside West Gate the yard fence shifts by a cell at the corner of
    // the foundry. Check that diagonal at full width in both directions.
    for(const [u,v] of [
      [grid(802,-405.5),grid(827,-403)],[grid(807,-405.5),grid(834.5,-400.5)],
      [grid(-193,-573),grid(-190.5,-565.5)]
    ]){
      if(this.clear(from(u),from(v),1.19)&&this.weight(u)<255&&this.weight(v)<255){
        this.through.set(u,v);this.through.set(v,u)
      }
    }
  }
  private passage(a:number,b:number,turns:V2[]){
    const chain=[from(a),...turns,from(b)]
    if(this.weight(a)===255||this.weight(b)===255||turns.some(p=>this.world.hit(p.x,p.z,.622)))return
    if(!chain.every((p,i)=>!i||this.clear(chain[i-1],p,.622)))return
    this.narrow.set(a,b);this.narrow.set(b,a)
    this.turns.set(a,turns);this.turns.set(b,turns.slice().reverse())
  }
  private weight(id:number){
    if(this.cost[id])return this.cost[id]
    const {x,z}=from(id)
    if(id<w||id>=n-w||id%w===0||id%w===w-1||this.world.hit(x,z,1.23))return this.cost[id]=255
    const route=this.world.nearRoad(x,z,-.58)
    return this.cost[id]=route?(route.road.w>=5?10:14):this.world.surface(x,z,.55)?16:23
  }
  private vehicleWeight(id:number){
    if(this.autoCost[id])return this.autoCost[id]
    const cost=this.weight(id)
    if(cost===255)return this.autoCost[id]=cost
    const {x,z}=from(id)
    const wide=this.world.nearRoad(x,z,-.74,true)
    // Sidewalks and lawns remain reachable for a last few metres.
    // Discourage taking a van down a footpath to save a city block.
    return this.autoCost[id]=wide?10:cost===14?41:cost===16?27:cost===10?14:39
  }
  private node(p:V2,compact:boolean){
    const id=grid(p.x,p.z),r=compact?.375:.952
    const open=(i:number)=>this.clear(p,from(i),r)
    if(this.weight(id)!==255&&open(id))return id
    for(let d=1;d<=17;d++){
      let best=-1,low=Infinity
      for(let j=-d;j<=d;j++)for(let i=-d;i<=d;i++){
        if(max(abs(j),abs(i))!==d)continue
        const k=id+j*w+i
        if(k<0||k>=n||this.weight(k)===255)continue
        const distance=dist(from(k),p)
        if(distance<low&&open(k)){best=k;low=distance}
      }
      if(best!==-1)return best
    }
    return id
  }
  clear(a:V2,b:V2,r=.96,parking=false){
    if(blocksLine(a,b))return false
    const count=Math.ceil(dist(a,b)/(r<.7?.446:.74))
    for(let i=1;i<count;i++){
      const t=i/count,x=lerp(a.x,b.x,t),z=lerp(a.z,b.z,t)
      if(this.world.hit(x,z,r))return false
      if(parking)for(const car of this.parked.at(x,z))
        if(segmentDistance(x,z,car.a,car.b)<car.r+r+.16)return false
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
  // A driving route ends before the stairs. Show both legs without
  // giving vehicles directions through the pedestrian gate.
  itinerary(a:V2,b:V2,compact:boolean,riding:boolean){
    const transfer=riding&&transferToTrail(a,b)
    const ride=this.path(a,transfer?trailEntry:b,compact)
    const walk=transfer&&dist(ride[ride.length-1],trailEntry)<1?this.path(trailEntry,b,true):[]
    const path=walk.length?[...ride,...walk.slice(1)]:ride
    return {ride,walk,path,complete:!!path.length&&dist(path[path.length-1],b)<4}
  }
  path(a:V2,b:V2,compact=true):V2[]{
    if(!compact&&transferToTrail(a,b))return this.street(a,trailEntry,false)
    if(!compact&&onTrailNetwork(a))return this.path(a,b,true)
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
  private raster(a:V2,b:V2,compact:boolean,retries=6):V2[]{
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
        const cost=compact?this.weight(k):this.vehicleWeight(k)
        if(cost===255)continue
        if(d>=4&&d<8&&(this.weight(id+(d%2?-1:1))===255||this.weight(id+(d<6?w:-w))===255))continue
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
