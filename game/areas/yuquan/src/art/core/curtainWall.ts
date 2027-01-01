import * as T from 'three'
import {Geo,flatMat} from './mesh'
import {Front} from './front'
import type {Quality} from '../../environment'
import type {Sky} from './sky'
import {SX,SZ} from '../../world/buildings/scienceHall'
import {padY} from '../../world/grades'

export const nearCurtainWall=(p:T.Vector3)=>Math.abs(p.x-SX)<=141&&Math.abs(p.z-SZ)<=150

// A vertical plane acts as the near plane of an off-axis frustum. Its
// corners fill the target at every angle, so distant sky and passing
// vehicles stay aligned between panes with a single draw per façade.
class Mirror{
  material=flatMat()
  private target?:T.WebGLRenderTarget
  private image={value:null as T.Texture|null}
  private live={value:0}
  private day={value:1}
  private eye=new T.Vector3()
  private normal:T.Vector3
  private center:T.Vector3
  private sphere:T.Sphere
  private camera=new T.PerspectiveCamera()
  private mesh:T.Mesh
  private h:number
  private distance=0
  private last=-100
  private lastDay=-2
  constructor(private f:Front,y0:number,y1:number,skyMap:T.Texture,root:T.Object3D){
    this.h=y1-y0
    const m=this.material,geo=new Geo(),w=f.len
    geo.quad(f.at(0,y0),f.at(w,y0),f.at(w,y1),f.at(0,y1),'#b7c9d2',[1,0,0,1])
    this.mesh=geo.mesh(m,false,false)
    root.add(this.mesh)
    this.center=new T.Vector3(...f.at(w*.5,(y0+y1)/2)).add(new T.Vector3(SX,padY(SX,SZ),SZ))
    this.normal=new T.Vector3(f.nx,0,f.nz)
    this.sphere=new T.Sphere(this.center,Math.hypot(w,this.h)/2)
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{wallSky:{value:skyMap},wallMap:this.image,wallLive:this.live,wallDay:this.day})
      shader.vertexShader='varying vec2 wallUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwallUV=uv;')
      shader.fragmentShader='varying vec2 wallUV; uniform sampler2D wallSky, wallMap; uniform float wallLive,wallDay;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 V=normalize(vViewPosition);
        vec3 dir=inverseTransformDirection(reflect(-V,normal),viewMatrix);
        vec3 sky=texture2D(wallSky,vec2(atan(dir.z,dir.x)*.159155+.5,asin(clamp(dir.y,-1.,1.))*.31831+.5)).rgb;
        vec3 refl=mix(vec3(.071,.099,.104),sky,smoothstep(-.16,.23,dir.y))*mix(.086,1.,wallDay);
        if(wallLive>.0)refl=mix(refl,texture2D(wallMap,wallUV).rgb,wallLive);
        vec2 cell=floor(wallUV*vec2(12.,10.));
        float light=fract(52.982*fract(dot(cell,vec2(.06711,.005837))));
        float fresnel=1.-max(0.,dot(V,normal));
        vec3 tint=vec3(.817,.899,.976)*(.512+.096*light+.217*fresnel);
        vec3 curtain=vec3(.046,.052,.061)*(.88+light*.219);
        vec3 room=vec3(.37,.224,.113)*(1.-wallDay)*step(.61,fract(cell.x*.171+floor(cell.y*.5)*.67));
        outgoingLight=curtain*(.53+wallDay*.32)+room*.61+refl*tint;
        #include <opaque_fragment>
      `)
    }
  }
  priority(p:T.Vector3,frustum:T.Frustum,q:Quality,t:number,day:number,fps:number){
    this.day.value=day
    const dist=p.distanceTo(this.center),eye=p.clone().sub(this.center).dot(this.normal)
    this.distance=eye
    if(q==='light'||eye<.32||dist>101||!frustum.intersectsSphere(this.sphere)){this.live.value=0;return 0}
    const change=Math.abs(day-this.lastDay)>.03||this.eye.distanceToSquared(p)>3
    const gap=(q==='high'?.066:.124)*(fps<36?2:1)
    const elapsed=t-this.last
    if(!change&&elapsed>=0&&elapsed<gap)return 0
    return (change?100:0)+Math.min(1,Math.abs(elapsed))*(.5+eye/dist)
  }
  draw(scene:T.Scene,renderer:T.WebGLRenderer,sky:Sky,p:T.Vector3,t:number,q:Quality){
    const size=q==='high'?512:288
    if(!this.target||this.target.width!==size){
      this.target?.dispose()
      this.target=new T.WebGLRenderTarget(size,Math.round(size*this.h/this.f.len),{depthBuffer:true,stencilBuffer:false})
      this.image.value=this.target.texture
    }
    const {camera:c,normal:n,center:m,f,h,distance:d}=this,near=d+.148,k=near/d
    const dx=(p.x-m.x)*f.bx+(p.z-m.z)*f.bz,dy=m.y-p.y
    c.position.copy(p).addScaledVector(n,-2*d)
    c.rotation.set(0,Math.atan2(-n.x,-n.z),0)
    c.near=near;c.far=d+146
    c.projectionMatrix.makePerspective((dx-f.len/2)*k,(dx+f.len/2)*k,(dy+h/2)*k,(dy-h/2)*k,c.near,c.far)
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
    const target=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate,orb=sky.orb,prev=orb.position.clone(),scale=orb.scale.x
    try{
      this.mesh.visible=false
      renderer.shadowMap.autoUpdate=false
      orb.position.copy(c.position)
      orb.scale.setScalar(.21)
      renderer.setRenderTarget(this.target)
      renderer.render(scene,c)
      this.live.value=1;this.last=t;this.lastDay=this.day.value
      this.eye.copy(p)
    }finally{
      renderer.setRenderTarget(target)
      orb.position.copy(prev);orb.scale.setScalar(scale)
      renderer.shadowMap.autoUpdate=auto
      this.mesh.visible=true
    }
  }
}

export function curtainWall(root:T.Object3D,g:Geo,sky:T.Texture,faces:Front[],lo:number,hi:number){
  const mirrors=faces.map(f=>{
    const n=12,rows=10
    f.box(g,f.len*.5,(hi+lo)/2,-.163,f.len,hi-lo,.279,'#344046')
    for(let i=0;i<=n;i++){
      f.box(g,f.len*i/n,(hi+lo)/2,.028,.076,hi-lo,.096,'#303338')
      f.box(g,f.len*i/n-.025,(hi+lo)/2,.078,.008,hi-lo,.006,'#939697')
    }
    for(let j=0;j<=rows;j++){
      const y=lo+(hi-lo)*j/rows
      f.box(g,f.len/2,y,.033,f.len,.077,.063,'#31343b')
      f.box(g,f.len/2,y+.032,.073,f.len,.01,.012,'#797d7e')
    }
    return new Mirror(f,lo,hi,sky,root)
  })
  const frustum=new T.Frustum(),proj=new T.Matrix4()
  return function reflectWall(scene:T.Scene,renderer:T.WebGLRenderer,sky:Sky,c:T.PerspectiveCamera,t:number,q:Quality,fps:number,busy:boolean){
    const p=c.position
    if(!nearCurtainWall(p))return false
    c.updateMatrixWorld()
    frustum.setFromProjectionMatrix(proj.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
    let best:Mirror|undefined,threshold=0
    for(const mirror of mirrors){
      const v=mirror.priority(p,frustum,q,t,1-sky.night,fps)
      if(v>threshold){best=mirror;threshold=v}
    }
    if(!best||busy&&threshold<100)return false
    best.draw(scene,renderer,sky,p,t,q)
    return true
  }
}
