import {flatMat,type Batch,type Color,type Geo,type P3} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {rotation} from '../../world/sports/athletics'
import {standPoint} from '../../world/sports/stadium'

export const white='#e8e8e1',clad='#dadbd3',iron='#737c7b',rim='#aaafaa'
export const plaster='#ecece7',stone='#d4d3c9',charcoal='#45494a'
export class StandParts {
  wall:Geo
  flat:Geo
  iron:Geo
  shell:Geo
  glass:Geo
  lit:Geo
  constructor(b:Batch,s:Surfaces){
    const plaster=flatMat({map:s.maps.plaster})
    plaster.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        vec3 renderMix=texture2D(map,vMapUv).rgb*vec3(3.01,3.48,4.51);
        diffuseColor.rgb*=mix(vec3(1.066),renderMix,.106);
      `)
    }
    this.wall=b.get(plaster)
    this.flat=b.get(s.plain)
    this.iron=b.get(s.metal)
    this.shell=b.get(s.trim)
    this.glass=b.get(s.glass)
    this.lit=b.get(s.lit)
  }
  point(x:number,y:number,d:number):P3{
    const [a,b]=standPoint(x,d)
    return [a,y,b]
  }
  box(g:Geo,x:number,y:number,d:number,w:number,h:number,k:number,c:Color,tile=0){
    const [a,b]=standPoint(x,d)
    g.box(a,y,b,w,h,k,c,-rotation,tile)
  }
  slab(l:number,r:number,a:number,b:number,low:number,high:number,c:Color=plaster){
    this.box(this.wall,(l+r)/2,(low+high)/2,(a+b)/2,Math.abs(r-l),high-low,Math.abs(b-a),c,3.32)
  }
  tube(a:P3,b:P3,r:number,c:Color=iron,n=5){
    this.iron.rod(this.point(...a),this.point(...b),r,r,c,n,false)
  }
  rail(a:P3,b:P3,height=.853,pitch=1.361,c:Color=iron){
    const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z
    const point=(t:number,h:number):P3=>[x+t*dx,y+dy*t+h,z+dz*t]
    const n=Math.ceil(Math.hypot(dx,dz)/pitch)
    this.tube(point(0,height),point(1,height),.036,c,8)
    this.tube(point(0,height*.43),point(1,height*.43),.021,c)
    for(let i=0;i<=n;i++)this.tube(point(i/n,-.05),point(i/n,height),.025,c)
  }
  // The front edge of each shed has a slim folded cap. The panels
  // themselves are pitched, with a continuous bottom chord and diagonals.
  canopy(l:number,r:number,a:number,b:number,high:number,low:number,depth:number,nx:number,ny:number){
    const dx=(r-l)/nx,dz=(b-a)/ny
    const y=(t:number)=>high+(low-high)*t
    const node=(i:number,j:number,h=0):P3=>[l+dx*i,y(j/ny)+h,a+dz*j]
    const top=(i:number,j:number,h=0)=>this.point(...node(i,j,h))
    const beam=(i:number,j:number,u:number,v:number,t:number,h:number,r:number,c:string)=>
      this.tube(node(i,j,t),node(u,v,h),r,c,4)
    const paint=depth>.92?'#c4c5bc':'#d5c7a7',joint='#b8ae98'
    for(let j=0;j<ny;j++){
      const t=(j+.5)/ny
      this.shell.quad(top(0,j,.036),top(nx,j,.036),top(nx,j+1,.036),top(0,j+1,.036),j%2?'#d8d9d4':'#dedfda')
      this.box(this.iron,(l+r)/2,y(t)-.082,a+dz*(j+.5),r-l,.119,.094,clad)
      const lift=.068
      this.shell.quad(top(0,j,-lift),top(0,j+1,-lift),top(nx,j+1,-lift),top(nx,j,-lift),j%2?'#cdc9b9':'#d5d0c1')
    }
    for(let i=0;i<=nx;i++){
      beam(i,0,i,ny,0,0,.053,paint)
      beam(i,0,i,ny,-depth,-depth,.042,paint)
      for(let j=0;j<ny;j++){
        if(i<nx){
          beam(i,j+.5,i+.5,j,-depth,0,.027,joint)
          beam(i,j+.5,i+.5,j+1,-depth,0,.027,paint)
          beam(i+.5,j,i+1,j+.5,0,-depth,.027,joint)
          beam(i+.5,j+1,i+1,j+.5,0,-depth,.027,paint)
        }
        if(i===0||i===nx){
          beam(i,j,i,j+.5,0,-depth,.034,paint)
          beam(i,j+.5,i,j+1,-depth,0,.034,paint)
        }
      }
      if(i<nx)for(const j of [0,ny]){
        beam(i,j,i+.5,j,-depth,0,.029,paint)
        beam(i+.5,j,i+1,j,0,-depth,.029,paint)
      }
    }
    for(let j=0;j<=ny;j++){
      beam(0,j,nx,j,0,0,.049,clad)
      beam(0,j,nx,j,-depth,-depth,.039,paint)
    }
    for(const side of [l,r]){
      for(const h of [-.26,.056])this.tube([side,high+h,a],[side,low+h,b],.052,clad)
      const v=side===l?0:nx
      this.shell.quad(top(v,0,.127),top(v,ny,.127),top(v,ny,-.27),top(v,0,-.27),clad)
    }
    for(const [d,h] of [[a,high],[b,low]]){
      this.box(this.iron,(l+r)/2,h-.098,d,r-l+.115,.427,.162,clad)
      this.box(this.iron,(l+r)/2,h-.309,d,r-l+.147,.051,.188,rim)
      for(let j=0;j<nx*2;j++)this.box(this.flat,l+j*dx/2,h-.097,d,.013,.397,.174,rim)
    }
  }
}
