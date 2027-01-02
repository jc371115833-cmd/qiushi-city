import type {FlightHost} from './flightSuit'
import type {CallKind} from './flightCall'

type Horizontal={x:number,z:number}
export type Landmark=Horizontal&{name:string,en?:string}
export type Site=Horizontal&{y:number,name?:string,en?:string}
export const distance=(a:Horizontal,b:Horizontal)=>Math.hypot(a.x-b.x,a.z-b.z)
export const waves=[3,4,5] as const
export const droneCount=waves.reduce<number>((n,x)=>n+x,0)
export const patrolRadius=28
// Values are measured from the preceding stop, including empty return legs.
// Heading preferences separate the three calls even from the same start.
const plans:Record<CallKind,{bearing:number,legs:number[],heights:number[]}>={
  cargo:{bearing:1.1,legs:[370,430,520,410,480,440],heights:[0,0,0,0,0,0]},
  relay:{bearing:-.35,legs:[460,520,420,570,480],heights:[29,57,36,74,45]},
  intercept:{bearing:.45,legs:[405,610,540,510],heights:[38,52,65,70]},
  storm:{bearing:-1.32,legs:[430,530,580],heights:[45,59,68]},
}

function clear(host:FlightHost,x:number,z:number,alt:number,patrol:boolean){
  if(host.supportsSite&&!host.supportsSite(x,z))return
  const floor=host.groundY(x,z)
  if(!Number.isFinite(floor))return
  if(!alt){
    if(host.world.hit(x,z,2, floor+.06,23))return
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      if(Math.abs(host.groundY(x+dx,z+dz)-floor)>.25)return
    }
    return floor
  }
  for(let height=alt;height<=82;height+=8){
    const y=floor+height
    if(host.world.hit(x,z,4,y-4,10))continue
    if(!patrol)return y
    // Cover the entire patrol volume, including the vertical bob and turns.
    let clear=true
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,dx=x+Math.sin(a)*patrolRadius,dz=z+Math.cos(a)*patrolRadius
      if(host.groundY(dx,dz)>y-9||host.world.hit(dx,dz,9,y-9,18)){clear=false;break}
    }
    if(clear)return y
  }
  return
}

export function sitesFor(host:FlightHost,kind:CallKind,yaw:number){
  const combat=kind==='intercept'||kind==='storm'
  const {legs,heights,bearing}=plans[kind]
  const sites:Site[]=[]
  const stops=(host.landmarks??[]).filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.z))
  for(let i=0;i<legs.length;i++){
    const from=sites[i-1]??host.p
    const angle=yaw+bearing+i*2.4
    const preferred=legs[i]
    const score=(p:Landmark)=>Math.abs(distance(p,from)-preferred)+
      100*(1-Math.cos(Math.atan2(p.x-from.x,from.z-p.z)-angle))
    const choices=stops.filter(p=>!sites.some(s=>s.name===p.name)).sort((a,b)=>score(a)-score(b))
    const suitable=(p:Horizontal,min:number)=>distance(from,p)>=min&&distance(from,p)<=900&&
      distance(host.p,p)>=120&&sites.every(s=>distance(s,p)>=(combat?220:125))
    function seek(min:number):Site|undefined{
      for(const p of choices){
        if(!suitable(p,min))continue
        // A travel pin may be a doorway. Move the actual load onto open ground.
        for(const r of [0,9,20,34]){
          for(let j=0;j<(r?10:1);j++){
            const a=j*Math.PI/5
            const x=p.x+r*Math.cos(a),z=p.z+r*Math.sin(a)
            if(!suitable({x,z},min))continue
            const y=clear(host,x,z,heights[i],combat)
            if(y!==undefined)return {x,y,z,name:p.name,en:p.en}
          }
        }
      }
      // A sparse campus may have too few named stops. Keep the leg long,
      // then label its nearest real landmark if one is within a short walk.
      for(const d of [preferred,preferred*.85,preferred*1.22,min]){
        for(let k=0;k<40;k++){
          const a=angle+k*2.39996,x=from.x+d*Math.sin(a),z=from.z-d*Math.cos(a)
          const point={x,z}
          if(!suitable(point,min))continue
          const y=clear(host,x,z,heights[i],combat)
          if(y===undefined)continue
          // Measure from the pad independently of the previous leg's flight score.
          let near:Landmark|undefined,closest=65
          for(const p of choices){
            const walk=distance(point,p)
            if(walk<closest){near=p;closest=walk}
          }
          return {x,y,z,name:near?.name,en:near?.en}
        }
      }
      return
    }
    const next=seek(combat?350:300)??seek(225)
    if(!next)return
    sites.push(next)
  }
  return sites
}
