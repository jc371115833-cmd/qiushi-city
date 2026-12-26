import * as T from 'three'
import {Batch,Geo,textPlate,type P3} from './mesh'
import {distance,eachEdge,polygonArea,lerp,type Point} from '../math'

// Local +x follows the façade, +z points out into the street. Keeping all points in
// world space allows the mesh builder to batch every façade using the same finish.
export class Front {
  len:number
  yaw:number
  bx:number;bz:number
  nx:number;nz:number
  constructor(public start:Point,public end:Point){
    this.len=distance(start,end)
    this.bx=(end[0]-start[0])/this.len;this.bz=(end[1]-start[1])/this.len
    this.yaw=Math.atan2(-this.bz,this.bx)
    this.nx=-this.bz;this.nz=this.bx
  }
  at(x:number,y:number,z=0):P3{
    return [this.start[0]+x*this.bx+z*this.nx,y,this.start[1]+x*this.bz+z*this.nz]
  }
  box(g:Geo,x:number,y:number,z:number,w:number,h:number,d:number,color:string,tile=0){
    const p=this.at(x,y,z)
    g.box(p[0],p[1],p[2],w,h,d,color,this.yaw,tile)
  }
  face(g:Geo,x:number,y:number,z:number,w:number,h:number,color:string,tile=0){
    g.quad(this.at(x-w*.5,y-h*.5,z),this.at(x+w*.5,y-h*.5,z),
      this.at(x+w*.5,y+h*.5,z),this.at(x-w*.5,y+h*.5,z),color,tile?[0,0,w/tile,h/tile]:[0,0,1,1])
  }
  line(g:Geo,a:P3,b:P3,r:number,color:string,n=6){
    g.rod(this.at(...a),this.at(...b),r,r,color,n,false)
  }
  panel(root:T.Object3D,x:number,y:number,z:number,w:number,h:number,label:string,opts?:Parameters<typeof textPlate>[3]){
    const txt=textPlate(label,w,h,opts)
    txt.position.set(...this.at(x,y,z));txt.rotation.y=this.yaw
    root.add(txt)
    return txt
  }
  wire(g:Geo,x0:number,x1:number,y:number,d:number,sag:number,r:number,color:string){
    for(let i=0;i<8;i++){
      const p=(t:number):P3=>[lerp(x0,x1,t),y-4*t*(1-t)*sag,d]
      this.line(g,p(i/8),p((i+1)/8),r,color,4)
    }
  }
}
export function fronts(footprint:Point[]){
  const poly=polygonArea(footprint)>0?[...footprint].reverse():footprint
  const out:Front[]=[]
  eachEdge(poly,(a,b)=>{if(distance(a,b)>.1)out.push(new Front(a,b))},true)
  return out
}
