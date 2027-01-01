import {makeGrid,WeightedGrid,type Bounds} from './grid'
import {dist,segmentDistance,type Pair,type Position} from './geometry'
import type {RoadSegment} from './directions'

export type Location=Position&{y?:number}
export type Wall=Location&{
  w:number,d:number,rot?:number,vehicle?:boolean,bike?:boolean,autonomous?:boolean,
  driven?:boolean,toppled?:boolean,fallen?:boolean
}
export type Road={points:Pair[],width:number,name?:string,role?:string}
export type Permit=(x:number,z:number)=>boolean
export type Terrain={
  bounds:Bounds
  step?:number
  permitted:Permit
  drivable:Permit
  height:(x:number,z:number)=>number
  roads:Road[]
  walls:Wall[]
  solid?:(wall:Wall)=>boolean
  underground?:boolean
}

class Buckets<T>{
  private cells=new Map<number,T[]>()
  private empty:T[]=[]
  private key(x:number,z:number){return Math.floor(x/14)+Math.floor(z/14)*65536}
  at(x:number,z:number){return this.cells.get(this.key(x,z))??this.empty}
  add(x1:number,z1:number,x2:number,z2:number,value:T){
    for(let x=Math.floor(x1/14);x<=Math.floor(x2/14);x++){
      for(let z=Math.floor(z1/14);z<=Math.floor(z2/14);z++){
        const key=x+z*65536,bin=this.cells.get(key)
        if(bin)bin.push(value)
        else this.cells.set(key,[value])
      }
    }
  }
}

type Box={wall:Wall,c:number,s:number}
function addBox(index:Buckets<Box>,wall:Wall){
  const angle=wall.rot??0,c=Math.cos(angle),s=Math.sin(angle)
  const rx=(Math.abs(c)*wall.w+Math.abs(s)*wall.d)/2+2
  const rz=(Math.abs(c)*wall.d+Math.abs(s)*wall.w)/2+2
  index.add(wall.x-rx,wall.z-rz,wall.x+rx,wall.z+rz,{wall,c,s})
}

// The walker's circular footprint against a rotated wall, without moving it.
// Position and rotation come from the live collision set, not building hulls.
function occupied(boxes:Box[],x:number,z:number,r:number){
  for(const {wall,c,s} of boxes){
    if(wall.toppled)continue
    const dx=x-wall.x,dz=z-wall.z
    const a=Math.max(0,Math.abs(dx*c-dz*s)-wall.w*.5)
    const b=Math.max(0,Math.abs(dx*s+dz*c)-wall.d*.5)
    // The walker stops exactly tangent. Transforming that point back to
    // wall coordinates can round its squared clearance down by a few ulps.
    if(a*a+b*b+1e-12<r*r)return true
  }
  return false
}

type Strip=RoadSegment&{path:boolean}
export class StreetGrid extends WeightedGrid{
  readonly strips=new Buckets<Strip>()
  private buildings=new Buckets<Box>()
  private parking=new Buckets<Box>()
  private parked:{wall:Wall,x:number,z:number,rot?:number}[]=[]
  private toppled=new Set<Wall>()
  private own?:Wall
  private revision=0
  get parkingVersion(){return this.revision}
  driveRadius=1.07
  constructor(readonly site:Terrain){
    super(makeGrid(site.bounds,site.step))
    for(const wall of site.walls){
      if(wall.vehicle||wall.bike)continue
      if(site.solid&&!site.solid(wall.toppled?{...wall,toppled:false}:wall))continue
      addBox(this.buildings,wall)
    }
    for(const {name,points,width,role} of site.roads){
      const road={name,w:width}
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],r=width*.5+4
        this.strips.add(Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,
          Math.max(a[0],b[0])+r,Math.max(a[1],b[1])+r,{a,b,road,path:role==='walk'})
      }
    }
  }
  private isParked(v:Wall){
    return (v.vehicle||v.bike)&&v!==this.own&&!v.autonomous&&!v.driven&&!v.toppled&&(!this.site.solid||this.site.solid(v))
  }
  // Autonomous traffic is transient. Replan only when a parked vehicle moves
  // or changes state, or a roadside obstacle has fallen or been reset.
  changed(){
    let index=0
    for(const v of this.site.walls){
      if(!!v.toppled!==this.toppled.has(v))return true
      if(!this.isParked(v))continue
      const old=this.parked[index++]
      if(old?.wall!==v||Math.abs(old.x-v.x)>.2||Math.abs(old.z-v.z)>.2||old.rot!==v.rot)return true
    }
    return index!==this.parked.length
  }
  refreshParking(own?:Wall){
    const radius=Math.max(.5,(own?.w??1.98)*.5+.08)
    if(this.own===own&&this.driveRadius===radius&&!this.changed())return
    this.revision++
    this.own=own
    this.driveRadius=radius
    this.parked.length=0
    this.parking=new Buckets<Box>()
    this.bayCost.fill(0)
    this.resetEdges()
    const {grid,from,w,n,step}=this.mesh
    for(const v of this.site.walls){
      if(!!v.toppled!==this.toppled.has(v)){
        if(v.toppled)this.toppled.add(v)
        else this.toppled.delete(v)
        this.resetCells()
      }
      if(!this.isParked(v))continue
      this.parked.push({wall:v,x:v.x,z:v.z,rot:v.rot})
      addBox(this.parking,v)
      const mid=grid(v.x,v.z),span=Math.ceil((Math.hypot(v.w,v.d)/2+2)/step)
      for(let j=-span;j<=span;j++)for(let i=-span;i<=span;i++){
        const id=mid+i+j*w
        if(id<0||id>=n)continue
        const {x,z}=from(id)
        if(occupied(this.parking.at(x,z),x,z,1.28))this.bayCost[id]=170
      }
    }
  }
  protected cell(_id:number,{x,z}:Position,compact:boolean){
    if(!this.open(x,z,compact?1.26:1.36,false,!compact))return 255
    let cost=compact?23:43
    for(const {a,b,road,path} of this.strips.at(x,z)){
      const gap=segmentDistance(x,z,a,b)
      if(gap>road.w/2+.28)continue
      const local=path||road.w<4.5
      const penalty=local&&!compact?23:local?2:0
      const edge=gap>road.w*.38?4:0
      cost=Math.min(cost,10+penalty+edge)
    }
    return cost
  }
  open(x:number,z:number,r:number,parking=true,motor=r>.8){
    const {site}=this
    if(!site.permitted(x,z))return false
    if(motor&&(!site.drivable(x,z)||(!site.underground&&Math.abs(site.height(x,z))>.35)))return false
    return this.clearance(x,z,r,parking)
  }
  clearance(x:number,z:number,r:number,parking=true){
    return !occupied(this.buildings.at(x,z),x,z,r)&&(!parking||!occupied(this.parking.at(x,z),x,z,r))
  }
  clear(a:Position,b:Position,r=.38){
    const motor=r>.8,radius=motor?this.driveRadius:Math.max(.38,r)
    const length=dist(a,b),count=Math.max(1,Math.ceil(length/.53))
    const dx=(b.z-a.z)/(length||1)*radius,dz=(a.x-b.x)/(length||1)*radius
    let previous=this.site.height(a.x,a.z)
    for(let i=0;i<=count;i++){
      const t=i/count,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t
      if(!this.open(x,z,radius,true,motor))return false
      // The centre can stay on dry land while the outside wheel crosses
      // the waterfront, a stadium boundary or the start of a staircase.
      if(motor&&length>.1&&(!(i%2)||i===count)){
        for(const side of [-1,1]){
          const u=x+side*dx,v=z+side*dz
          if(!this.site.drivable(u,v)||(!this.site.underground&&Math.abs(this.site.height(u,v))>.35))return false
        }
      }
      const h=this.site.height(x,z)
      if(Math.abs(h-previous)>.58||!Number.isFinite(h))return false
      previous=h
    }
    return true
  }
  // A diagonal footbridge can be narrower than a row of grid cells. Allow
  // a direct walk only while its entire length follows mapped pedestrian
  // paving. Retain the normal collision, parking, water and slope checks.
  private footway(a:Position,b:Position){
    const d=dist(a,b)
    if(d<54||d>250)return
    const points:Position[]=[]
    const steps=Math.ceil(d/2.5)*10
    for(let i=0;i<=steps;i++){
      const x=a.x+(b.x-a.x)*i/steps,z=a.z+(b.z-a.z)*i/steps
      // Between samples the centre moves at most .125 m from the nearer
      // test. Leave that margin in addition to the walker's .38 m radius.
      if(!this.strips.at(x,z).some(s=>s.path&&segmentDistance(x,z,s.a,s.b)<=s.road.w/2-.505)||
        !this.site.permitted(x,z))return
      if(i%10)continue
      const point={x,z}
      if(i&&!this.clear(points[points.length-1],point,.604))return
      points.push(point)
    }
    return points
  }
  // Never convert the closest partial A* result into a line through the
  // missing connector. A planner can instead offer a verified walking leg.
  path(a:Position,b:Position,compact=true):Location[]{
    const r=compact?.38:this.driveRadius
    if(!this.open(a.x,a.z,r,true,!compact)||!this.open(b.x,b.z,r,true,!compact))return []
    const points=(compact?this.footway(a,b):undefined)??this.raster(a,b,compact,9)
    if(!points.length||dist(points[points.length-1],b)>.05)return []
    for(let i=1;i<points.length;i++)if(!this.clear(points[i-1],points[i],compact?.38:1.07))return []
    return points.map(({x,z})=>({x,z,y:this.site.height(x,z)}))
  }
}
