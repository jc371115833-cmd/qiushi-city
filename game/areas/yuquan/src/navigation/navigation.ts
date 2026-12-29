import {makeGrid,WeightedGrid} from '../../../../engine/navigation/grid'
import {outwardGuide} from './driving'
import {poolGates,poolFence} from '../world/sports/swimming'
import {xiaoqiao} from '../world/streets/bridges'
import {westGate} from '../world/streets/west'
import {blocksLine} from '../world/streets/perimeter'
import {trailEntry,trailRoute,onTrailNetwork,transferToTrail} from './trailMap'
import {type Campus} from '../world/campus'
import {type V2,type Point,Grid,clamp,dist,lerp,xy,max,vec,point,move,segmentDistance} from '../math'
import {type Ride} from '../state'
import {vehicleSpecs} from '../simulation/vehicleSpecs'
import {LIMIT} from '../world/places'
// Centre one row of the vehicle grid in the narrow south entrance.
const mesh=makeGrid(LIMIT,2.5,x=>LIMIT.back+clamp((-x-355)/26))
const {grid,w,n,from}=mesh
export class Navigator extends WeightedGrid {
  private parked=new Grid<{a:Point,b:Point,r:number}>(12)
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
  constructor(readonly world:Campus){
    super(mesh)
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
  protected cell(id:number,{x,z}:V2,compact:boolean){
    if(compact){
      if(this.world.hit(x,z,1.23))return 255
      const route=this.world.nearRoad(x,z,-.58)
      return route?(route.road.w>=5?10:14):this.world.surface(x,z,.55)?16:23
    }
    const cost=this.weight(id)
    if(cost===255)return cost
    const wide=this.world.nearRoad(x,z,-.74,true)
    // Sidewalks and lawns remain reachable for a last few metres.
    // Discourage taking a van down a footpath to save a city block.
    return wide?10:cost===14?41:cost===16?27:cost===10?14:39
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
}
