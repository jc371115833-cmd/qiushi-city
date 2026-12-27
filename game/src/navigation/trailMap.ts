import data from '../data/yuquan.json'
import {LIMIT} from '../world/places'
import {type Point,type V2,dist,vec,nearestAlong,line,eachEdge,point} from '../math'

// The 2.5 m driving grid is coarser than the stairs. Keep the actual turns for
// directions, including the junction where the campus trail meets the ridge.
const ways=new Set([340274466,138576175,587423837,587415790,603888830,1024575721,1024575722,1125229043,1125854257])
const nodes:V2[]=[],edges:[number,number][][]=[]
const segments:[number,number][]=[]
function vertex(p:Point){
  const i=nodes.findIndex(q=>q.x===p[0]&&q.z===p[1])
  if(i>=0)return i
  edges.push([])
  return nodes.push(vec(p))-1
}
for(const way of data.roads)if(ways.has(way.id)){
  eachEdge(way.p as Point[],(a,b)=>{
    if(a[1]<LIMIT.back||b[1]<LIMIT.back||a[0]>LIMIT.right||b[0]>LIMIT.right)return
    const i=vertex(a),j=vertex(b),d=dist(nodes[i],nodes[j])
    if(i===j)return
    segments.push([i,j])
    edges[i].push([j,d]);edges[j].push([i,d])
  })
}
type Snap={q:V2,i:number,j:number,d:number}
function snap(p:V2):Snap|null{
  if(p.z>-714||p.x<20)return null
  let best:Snap|null=null
  for(const [i,j] of segments){
    const a=point(nodes[i]),b=point(nodes[j])
    const q=vec(line(a,b,nearestAlong(p.x,p.z,a,b))),d=dist(q,p)
    if(d<(best?.d??11.5))best={q,i,j,d}
  }
  return best
}
export const trailEntry=vec(data.roads.find(r=>r.id===340274466)!.p.at(-1)! as Point)
const foot=snap(trailEntry)!
// The public street ends at the approach. Riders keep their final pin
// while changing to the mapped pedestrian trail through the mountain gate.
export const walkGate={...trailEntry,label:'求是小路入口'}
export const onTrailNetwork=(at:V2)=>at.z< -723.3&&!!snap(at)
export const transferToTrail=(from:V2,to:V2)=>onTrailNetwork(to)&&!onTrailNetwork(from)
function traverse(a:Snap,b:Snap){
  if(a.i===b.i&&a.j===b.j)return [a.q,b.q]
  const n=nodes.length
  const cost=new Float64Array(n).fill(Infinity),via=new Int16Array(n).fill(-1)
  const done=new Uint8Array(n)
  for(const i of [a.i,a.j])cost[i]=dist(nodes[i],a.q)
  for(;;){
    let u=-1,low=Infinity
    for(let i=0;i<n;i++)if(!done[i]&&cost[i]<low){u=i;low=cost[i]}
    if(u<0)break
    done[u]=1
    if(done[b.i]&&done[b.j])break
    for(const [v,d] of edges[u]){
      if(cost[v]>low+d){cost[v]=low+d;via[v]=u}
    }
  }
  const x=cost[b.i]+dist(nodes[b.i],b.q)<cost[b.j]+dist(nodes[b.j],b.q)?b.i:b.j
  if(!Number.isFinite(cost[x]))return null
  const out=[b.q]
  for(let i=x;i>=0;i=via[i])out.push(nodes[i])
  out.push(a.q)
  return out.reverse()
}
export function trailRoute(a:V2,b:V2,street:(p:V2,q:V2)=>V2[]){
  const u=snap(a),v=snap(b)
  if(!u&&!v)return null
  // Let a player just off the path rejoin directly rather than backtracking.
  if((!u||!v)&&((!u?a:b).z < -736||dist(a,b)<18))return null
  const mid=traverse(u||foot,v||foot)
  if(!mid)return null
  const start=u?[a]:street(a,trailEntry),end=v?[b]:street(trailEntry,b)
  const path=[...start,...mid,...end]
  const out=[{x:a.x,z:a.z}]
  for(const p of path.slice(1,-1)){
    if(dist(out[out.length-1],p)>.19&&dist(b,p)>.14)out.push(p)
  }
  out.push({x:b.x,z:b.z})
  return out
}
