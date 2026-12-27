import {abovePad} from '../../world/grades'
import * as T from 'three'
import {Front} from './front'
import {Geo} from './mesh'
import {clamp,cos,sin,smooth} from '../../math'

export interface Visitor{x:number;y:number;z:number}
// Separate damped pendulums. The upper segments swing only a fraction
// of the lower angle, keeping the attachment line fixed on the lintel.
export function doorStrips(f:Front,source:T.MeshPhongMaterial,a:number,b:number,
    bottom:number,top:number,d:number,opening:number,random:()=>number){
  const n=Math.max(4,Math.round((b-a)/.163)),w=(b-a)/n,m=(a+b)*.5
  const leaf=new Geo(),count=5,h=top-bottom
  const origin=f.at(m,top-h*.5,d)
  const parts=Array.from({length:n},(_,i)=>{
    const u=a+(i+.5)*w,side=u<m?-1:1
    const part=opening*clamp(1-Math.abs((i+.5)/n-.5)*2)
    const gap=.018+random()*.047+part*.254
    const splay=part*side*(b-a)*.342
    const rest=Math.asin(clamp(splay/(h-gap),-.65,.65))
    const v=.022*sin(i*3.71)
    const start=leaf.pos.length/3
    for(let j=0;j<=count;j++){
      const cut=j/count
      for(const edge of [-1,1]){
        const pos=f.at(u+edge*w*.536+splay*cut,top-(h-gap)*cut,d+v+.082*cut)
        leaf.vert([pos[0]-origin[0],pos[1]-origin[1],pos[2]-origin[2]],[f.nx,0,f.nz],
          i%2?'#e5eeee':'#aabbbd',edge===1?1:0,1-cut)
      }
      if(j){
        const k=start+j*2
        leaf.idx.push(k,k+1,k-1,k,k-1,k-2)
      }
    }
    return {u,side,v,gap,rest,start,length:(h-gap)/count,angle:rest,vel:0,tilt:0,speed:0}
  })
  const material=source.clone()
  material.onBeforeCompile=source.onBeforeCompile
  material.emissive=source.emissive
  const mesh=leaf.mesh(material,false,false)
  mesh.position.set(...origin)
  mesh.geometry.boundingSphere!.radius+=1.23
  const pos=mesh.geometry.getAttribute('position') as T.BufferAttribute
  pos.setUsage(T.DynamicDrawUsage)
  let previous=Infinity,wake=true,through=1
  function update(camX:number,camZ:number,dt:number,player?:Visitor){
    if(!player||dt<=0)return
    const x=player.x-origin[0],z=player.z-origin[2]
    const u=m+x*f.bx+z*f.bz,forward=x*f.nx+z*f.nz
    const side=(camX-origin[0])*f.nx+(camZ-origin[2])*f.nz
    const close=Math.abs(forward)<1.173&&u>a-.479&&u<b+.479&&abovePad(player)<top-.377
    const crosses=forward*side<=.036&&abovePad(player)<top+.04
    if(crosses&&Math.abs(forward-side)>.001){
      const t=clamp(forward/(forward-side))
      const at=u+t*((camX-player.x)*f.bx+(camZ-player.z)*f.bz)
      const edge=smooth(Math.min(at-a+.43,b-at+.43)*1.17)
      material.opacity=source.opacity*(1-.979*edge)
    }else material.opacity=source.opacity
    if(!close&&!wake){previous=forward;return}
    if(Math.abs(previous-forward)>.003&&Math.abs(previous-forward)<2)through=forward<previous?-1:1
    previous=forward
    const steps=Math.ceil(Math.min(dt,.1)*120),step=Math.min(dt,.1)/steps
    wake=false
    for(const q of parts){
      const dx=q.u+sin(q.rest)*.79-u,dist=Math.hypot(dx,forward*.732)
      const k=close?smooth((.786-dist)/.627):0
      const target=q.rest+(Math.abs(dx)<.04?q.side:Math.sign(dx))*.454*k
      const tilt=through*.364*k
      const tension=k>.04?284:49,damp=k>.04?17.3:5.51
      for(let i=0;i<steps;i++){
        q.vel+=((target-q.angle)*tension-q.vel*damp)*step
        q.speed+=((tilt-q.tilt)*tension-q.speed*damp)*step
        q.angle+=q.vel*step;q.tilt+=q.speed*step
      }
      if(Math.abs(q.angle-q.rest)+Math.abs(q.tilt)+Math.abs(q.speed)+Math.abs(q.vel)>.001)wake=true
      let px=q.u,t=top,v=d+q.v
      for(let j=1;j<=count;j++){
        const bend=.51+(j-1)*.245
        const lat=q.rest+(q.angle-q.rest)*bend,lon=q.tilt*bend+.023
        px+=q.length*sin(lat)
        t-=q.length*cos(lat)*cos(lon)
        v+=q.length*cos(lat)*sin(lon)
        for(let e=0;e<2;e++){
          const p=f.at(px+(e-.5)*w*1.072,t,v)
          pos.setXYZ(q.start+j*2+e,p[0]-origin[0],p[1]-origin[1],p[2]-origin[2])
        }
      }
    }
    pos.needsUpdate=true
    mesh.geometry.computeVertexNormals()
  }
  return {mesh,update}
}
