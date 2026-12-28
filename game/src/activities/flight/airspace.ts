import type {Campus} from '../../world/campus'
import {padY} from '../../world/grades'
import {groundY} from '../../world/relief'
import {LIMIT} from '../../world/places'
import {clamp,lerp,dist,type V2} from '../../math'

// World metres. Build one conservative height field the first time a player
// takes off. A sloping margin around each obstacle keeps the aircraft from
// teleporting upward at the edge of a taller roof.
const cell=3,margin=cell*2
const left=LIMIT.left-margin,back=LIMIT.back-margin
const cols=1+Math.ceil((LIMIT.right+margin-left)/cell)
const rows=1+Math.ceil((LIMIT.front+margin-back)/cell)
const col=(x:number)=>(x-left)/cell,row=(z:number)=>(z-back)/cell
const crown=[18.96,18.71,19.8,12.86,18.317,17.812,24.67,22.174]
const radius=[7.46,7.68,4.34,4.29,7.782,9.35,3.59,8.34]
const stored=new WeakMap<Campus,Airspace>()
export function airspace(world:Campus){
  let field=stored.get(world)
  if(!field){field=new Airspace(world);stored.set(world,field)}
  return field
}

class Airspace{
  private grid=new Float32Array(cols*rows)
  constructor(world:Campus){
    const h=this.grid
    const cover=(x1:number,x2:number,z1:number,z2:number,y:number)=>{
      const l=Math.max(0,Math.floor(col(x1))),r=Math.min(cols-1,Math.ceil(col(x2)))
      const b=Math.max(0,Math.floor(row(z1))),f=Math.min(rows-1,Math.ceil(row(z2)))
      for(let j=b;j<=f;j++)for(let i=l;i<=r;i++){
        const k=i+j*cols
        h[k]=Math.max(h[k],y)
      }
    }
    for(const b of world.blocks){
      if(b.h<8)continue
      const ground=b.datum??padY((b.x1+b.x2)*.5,(b.z1+b.z2)*.5)
      cover(b.x1-1.21,b.x2+1.21,b.z1-1.21,b.z2+1.21,ground+b.h+3.32)
    }
    for(const t of world.trees){
      const {x,z,kind,scale}=t
      const w=1.17+(radius[kind]??9.73)*scale
      const top=(t.height??(crown[kind]??22.9)*scale)+groundY(x,z)
      cover(x-w,x+w,z-w,z+w,top+1.32)
    }
    for(const {x,z,r,h} of world.cylinders){
      if(h-groundY(x,z)>9.6)cover(x-r-1,x+r+1,z-r-1,z+r+1,h+1.96)
    }
    // Cap the change in height over a cell on both axes, in both directions.
    const delta=cell*.79
    for(let i=0;i<h.length;i++){
      if(i%cols)h[i]=Math.max(h[i],h[i-1]-delta)
      if(i>=cols)h[i]=Math.max(h[i],h[i-cols]-delta)
    }
    for(let i=h.length-1;i>=0;i--){
      if(i%cols<cols-1)h[i]=Math.max(h[i],h[i+1]-delta)
      if(i+cols<h.length)h[i]=Math.max(h[i],h[i+cols]-delta)
    }
  }
  floor(x:number,z:number){
    const u=clamp(col(x),0,cols-1.001),v=clamp(row(z),0,rows-1.001)
    const i=u|0,j=v|0,k=i+cols*j,g=this.grid
    const clearance=lerp(lerp(g[k],g[k+1],u-i),lerp(g[k+cols],g[k+cols+1],u-i),v-j)
    return Math.max(groundY(x,z)+12.76,clearance)
  }
  cruise(a:V2,b:V2){
    const n=Math.ceil(dist(a,b)/cell)+1
    let height=0
    for(let i=0;i<=n;i++){
      height=Math.max(height,this.floor(lerp(a.x,b.x,i/n),lerp(a.z,b.z,i/n)))
    }
    return height+4.86
  }
}
