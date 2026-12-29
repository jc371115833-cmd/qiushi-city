import {corridor,dist,passable,roads,walks,type Point} from './campus'

// The 2 m grid runs through the centre of the narrow bridge. Cache terrain
// and prefer the paved network while allowing short walks across the lawn.
const stride=1024
const cell=(x:number,z:number)=>Math.round(x/2)+320+stride*(Math.round((z-1)/2)+100)
const point=(id:number)=>({x:(id%stride-320)*2,z:(Math.floor(id/stride)-100)*2+1})
const pavement=new Set<number>()
for(const path of [...roads,...walks]){
  for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[c,d]=path[i],n=Math.ceil(Math.hypot(c-a,d-b))
    for(let j=0;j<=n;j++){
      const id=cell(a+(c-a)*j/n,b+(d-b)*j/n)
      for(const step of [0,1,-1,stride,-stride])pavement.add(id+step)
    }
  }
}

export function clear(a:Point,b:Point,bike=false){
  if(!corridor(a,b,bike))return false
  const n=Math.max(1,Math.ceil(dist(a,b)/.3))
  for(let i=1;i<=n;i++)if(!passable(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,bike?.57:.37,bike))return false
  return true
}

type Entry={id:number,cost:number,rank:number}
class Queue{
  list:Entry[]=[]
  push(e:Entry){
    let i=this.list.length
    while(i>0){
      const parent=(i-1)>>1
      if(this.list[parent].rank<=e.rank)break
      this.list[i]=this.list[parent]
      i=parent
    }
    this.list[i]=e
  }
  pop(){
    const first=this.list[0],last=this.list.pop()!
    if(this.list.length){
      let i=0
      while(i*2+1<this.list.length){
        let j=2*i+1
        if(this.list[j+1]?.rank<this.list[j].rank)j++
        if(this.list[j].rank>=last.rank)break
        this.list[i]=this.list[j]
        i=j
      }
      this.list[i]=last
    }
    return first
  }
}
const directions=[1,-1,stride,-stride,1+stride,1-stride,-1+stride,-1-stride]
const diagonal=Math.hypot(2,2)
// Grid obstacles are static. Keep one lazy row per mode, never caching a
// join from the player's actual position, a bicycle or a door. Each cell
// has eight "checked" bits and eight "clear" bits in direction order.
const walking:Uint16Array[]=[],cycling:Uint16Array[]=[]
function nearest(p:Point,bike:boolean){
  const middle=cell(p.x,p.z)
  const candidates=[middle,...directions.map(d=>d+middle)]
  return candidates.sort((a,b)=>dist(p,point(a))-dist(p,point(b))).find(id=>clear(p,point(id),bike))
}

export function route(start:Point,end:Point,bike=false):Point[]{
  if(dist(start,end)<24&&clear(start,end,bike))return [start,end]
  const source=nearest(start,bike),target=nearest(end,bike)
  if(source===undefined||target===undefined)return []
  const grid=bike?cycling:walking
  const queue=new Queue(),cost=new Map([[source,0]]),prev=new Map<number,number>()
  queue.push({id:source,cost:0,rank:0})
  while(queue.list.length){
    const entry=queue.pop()
    if(entry.cost!==cost.get(entry.id))continue
    if(entry.id===target){
      const path=[end]
      for(let i:number|undefined=target;i!==undefined;i=prev.get(i))path.push(point(i))
      path.push(start)
      return path.reverse()
    }
    const a=point(entry.id)
    const row=grid[Math.floor(entry.id/stride)]??=new Uint16Array(stride)
    const column=entry.id%stride
    let flags=row[column]
    for(let i=0;i<directions.length;i++){
      const id=entry.id+directions[i]
      const next=entry.cost+(i<4?2:diagonal)*(pavement.has(id)?1:1.65)
      if((cost.get(id)??Infinity)<=next)continue
      const checked=1<<i,open=checked<<8
      const b=point(id)
      if(!(flags&checked)){
        flags|=checked
        if(clear(a,b,bike))flags|=open
      }
      if(!(flags&open))continue
      cost.set(id,next)
      prev.set(id,entry.id)
      queue.push({id,cost:next,rank:next+dist(b,end)*1.12})
    }
    row[column]=flags
  }
  return []
}
