import * as T from 'three'
import {Geo,type P3,canvasMap,tileTexture,flatMat} from './mesh'
import {type Point,distance,rng} from '../../math'
import {type Front} from './front'
import {type Zone} from '../retail/shopfront'

// Clay tiles in staggered courses. Ridge and hip caps use separate geometry.
export function clayTiles(){
  const r=rng(26491)
  const map=tileTexture(canvasMap(512,512,c=>{
    c.fillStyle='#26262a';c.fillRect(0,0,512,512)
    for(let i=0;i<13;i++)for(let j=-1;j<20;j++){
      const x=j*25.6+(i%2)*12.8,y=i*512/13
      const n=108+Math.floor(r()*30),warm=r()>.52?4:8
      c.fillStyle=`rgb(${n+warm},${n},${n-3})`
      c.fillRect(x,y,25.35,37)
      c.fillStyle='#1616202c';c.fillRect(x,y+30,25.4,7)
      c.fillStyle='#f4efea39';c.fillRect(x+2,y+3,2,31)
      c.fillStyle='#33261859';c.fillRect(x+19,y+1,4,35)
      c.fillStyle='#e7e0ce36';c.fillRect(x,y+35,25.6,2)
      for(let p=0;p<22;p++){
        c.fillStyle=r()>.47?'#4336313c':'#f0d5bf41'
        c.fillRect(x+r()*23,y+r()*36,r()*3,r()*4)
      }
    }
  }),8)
  return flatMat({map,side:T.DoubleSide})
}
export function hipped(k:Zone,tiles:Geo,faces:Front[],ridge:Point[],base:number,high:number,overhang=.935,color='#b5aba3'){
  // The inward corners terminate at a shared valley, not a second roof
  // passing through the first. One ridge vertex per footprint vertex.
  const n=faces.length
  const corners=faces.map((f,j):Point=>{
    const a=faces[(j+n-1)%n]
    const m=overhang/(1+f.nx*a.nx+f.nz*a.nz)
    return [f.start[0]+m*(f.nx+a.nx),f.start[1]+m*(f.nz+a.nz)]
  })
  const pt=(p:Point,y:number):P3=>[p[0],y,p[1]]
  const seam=(a:Point,y:number,b:Point,h:number,r:number,c:string)=>k.g.rod(pt(a,y),pt(b,h),r,r,c,6,false)
  const lines=new Set<string>()
  for(let i=0;i<n;i++){
    const f=faces[i],j=(i+1)%n,a=corners[i],b=corners[j],c=ridge[j],d=ridge[i]
    const u=(p:Point)=>((p[0]-a[0])*f.bx+(p[1]-a[1])*f.bz)/4.021
    const incline=(a[0]-d[0])*f.nx+(a[1]-d[1])*f.nz
    const t=Math.atan2(high-base,Math.max(.25,incline)),v=Math.hypot(high-base,incline)/3.634
    const normal:P3=[Math.sin(t)*f.nx,Math.cos(t),Math.sin(t)*f.nz]
    const i0=tiles.pos.length/3
    for(const [p,h,uv] of [[a,base,0],[b,base,0],[c,high,v],[d,high,v]] as [Point,number,number][]){
      tiles.vert(pt(p,h),normal,color,u(p),uv)
    }
    tiles.idx.push(i0,i0+1,i0+2)
    if(distance(c,d)>.03){
      tiles.idx.push(i0,i0+2,i0+3)
      const key=[c.join(),d.join()].sort().join('|')
      if(!lines.has(key))seam(c,high+.063,d,high+.063,.123,'#716a60')
      lines.add(key)
    }
    k.g.quad(pt(a,base-.138),pt(b,base-.138),pt(b,base),pt(a,base),'#54473f')
    k.g.quad(pt(a,base-.14),pt(f.start,base-.14),pt(f.end,base-.14),pt(b,base-.14),'#e2d4b0')
    const prev=faces[(i+n-1)%n]
    if(prev.bx*f.bz-prev.bz*f.bx<-.1)seam(a,base,d,high,.092,'#776d67')
    else if(prev.bx*f.bz-prev.bz*f.bx>.19)seam(a,base,d,high,.036,'#444443')
    seam(a,base-.051,b,base-.051,.061,'#8b7b6f')
    if(distance(a,b)>8.9){
      f.box(k.finish,f.len*.5,base-.221,.156,f.len+.073,.085,.486,'#dcc7a9')
    }
  }
}
