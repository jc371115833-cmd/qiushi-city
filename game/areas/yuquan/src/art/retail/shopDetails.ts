import * as T from 'three'
import {canvasMap,rgb,type Geo} from '../core/mesh'
import {type Front} from '../core/front'
import {type Zone} from './shopfront'
import {clamp,cos} from '../../math'

// Much of the arcade is in open shade. Bake a soft falloff at the skirting,
// warm pools under each strip light and cool daylight at the doors. All
// floor vertices share the shop material, even with dynamic shadows off.
export function litFloor(f:Front,k:Zone,level:number,limits:number[],gx:number[],gz:number[],doors:number[],paint='#dfdfd7',scale=4.8){
  const [a,b,c,d]=limits,g=k.tile
  const nx=Math.ceil((b-a)/.44),nz=Math.ceil((d-c)/.48)
  const n=nx+1,base=g.pos.length/3
  const color=rgb(paint).clone()
  const weight=(v:number,list:number[],r:number)=>{
    let best=r
    for(const x of list)best=Math.min(best,Math.abs(v-x))
    return (1+cos(best*Math.PI/r))*.5
  }
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const x=a+(b-a)*i/nx,z=c+(d-c)*j/nz
    const light=weight(x,gx,2.34)*weight(z,gz,2.25)
    const sky=weight(x,doors,3.35)*clamp(1-(d-z)*.19)
    const edges=clamp(Math.min(x-a,b-x,z-c,d-z+sky*2)/1.3)
    const val=(.756+.62*light+.413*sky)*(.46+.54*Math.sqrt(edges))
    color.copy(rgb(paint)).multiplyScalar(val)
    color.b*=.97-.075*light+.166*sky
    color.r*=1+.026*light-.086*sky
    g.vert(f.at(x,level,z),[0,1,0],color,(x-a)/scale,(z-c)/scale)
    if(!i||!j)continue
    const top=base+j*n+i
    g.idx.push(top-n-1,top-1,top,top-n-1,top,top-n)
  }
}

// Rectangular paintwork with four independently toned corners.
export function fadePanel(f:Front,g:Geo,x:number,y:number,d:number,w:number,h:number,top:string,bottom:string){
  const j=g.pos.length/3
  for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]])
    g.vert(f.at(x+dx*w*.5,y+dy*h*.5,d),[f.nx,0,f.nz],dy>0?top:bottom,(1+dx)/2,(1+dy)/2)
  g.idx.push(j,j+1,j+2,j,j+2,j+3)
}

type Artwork=(c:CanvasRenderingContext2D)=>void
export function placard(f:Front,k:Zone,x:number,y:number,d:number,w:number,h:number,res:number[],paint:Artwork,light=.33){
  const map=canvasMap(res[0],res[1],paint)
  const mat=new T.MeshLambertMaterial({map,alphaTest:.35,emissiveMap:map,emissive:0xffffff,emissiveIntensity:light})
  const plate=new T.Mesh(new T.PlaneGeometry(w,h),mat)
  plate.position.set(...f.at(x,y,d));plate.rotation.y=f.yaw
  k.signs.add(plate)
  return plate
}

export function type(c:CanvasRenderingContext2D,label:string,x:number,y:number,font:number,color:string,max:number,bold=700){
  c.fillStyle=color;c.font=`${bold} ${font}px "Microsoft YaHei",sans-serif`
  c.textAlign='center';c.textBaseline='middle';c.fillText(label,x,y,max)
}

// Narrow horizontal bands, equipment marks and a tactile rim keep the
// small checkout displays legible even when viewed from above.
export function register(f:Front,k:Zone,x:number,d:number,y:number){
  const dark='#262e30'
  f.box(k.little,x,y+.018,d,.411,.036,.261,dark)
  f.box(k.little,x,y+.152,d-.082,.086,.287,.095,'#29383e')
  f.box(k.little,x,y+.313,d-.011,.472,.324,.072,dark)
  f.face(k.fixtures,x,y+.316,d+.027,.431,.281,'#bcd6de')
  f.face(k.fixtures,x,y+.393,d+.03,.426,.092,'#12636e')
  for(let i=0;i<4;i++)f.face(k.little,x-.058,y+.191+.039*i,d+.032,.234-.038*(i%2),.014,'#608387')
  f.face(k.fixtures,x+.143,y+.257,d+.034,.104,.114,'#3f5d68')
  f.box(k.little,x,y+.045,d+.147,.365,.051,.113,'#41494d')
  for(let i=0;i<6;i++)f.box(k.little,x-.152+.061*i,y+.074,d+.153,.044,.017,.078,'#202629')
}

export function edgeTrim(f:Front,k:Zone,x:number,y:number,d:number,w:number,paint='#6a6861'){
  f.box(k.finish,x,y,d,w,.097,.048,paint)
  f.box(k.metal,x,y+.054,d+.013,w,.012,.029,'#b4b6ac')
}

export function canopyShade(f:Front,k:Zone,x:number,bottom:number,top:number,d:number,w:number,strength=1){
  // The underside is open to both sides. A close contact strip darkens
  // the return under the cornice without concealing a walkthrough.
  const depth=(top-bottom)*.81
  for(let j=0;j<2;j++){
    const h=depth*(j?.666:1)
    const g=k.shadow,start=g.pos.length/3
    for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      g.vert(f.at(x+w*.5*dx,top-(dy<0?h:0),d+.002*j),[f.nx,0,f.nz],'#1d1615',.5+dx*.328,dy<0?0:.128*strength)
    }
    g.idx.push(start,start+1,start+2,start,start+2,start+3)
  }
}
