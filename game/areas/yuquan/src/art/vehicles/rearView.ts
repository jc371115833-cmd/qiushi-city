import * as T from 'three'
import {type Game} from '../../game'
import {type City} from '../city'
import {type V} from '../../../../../engine/vehicles/vehiclesGeometry'
import {PI,TAU,move,cos,sin} from '../../math'

/** Both wing mirrors and the cabin mirror sample a single reversed rear
 * frustum. The rear pass has its own short draw distance and refresh rate. */
export class RearView{
  private lens=new T.PerspectiveCamera(44,2.6,.29,82)
  private image=new T.WebGLRenderTarget(390,150,{depthBuffer:true,stencilBuffer:false})
  private material=new T.MeshBasicMaterial({map:this.image.texture,fog:false,toneMapped:false,color:0xdfedff})
  private last=-Infinity
  frames=0
  private prev?:T.Object3D
  panel(parent:T.Group,position:V,w:number,h:number,side:number,tilt=0,round=.36){
    const pos:number[]=[0,0,0],uv=[.5+side*.23,.5],idx:number[]=[]
    const shape=(t:number)=>Math.sign(t)*Math.pow(Math.abs(t),round)
    const dx=side?Math.min(.259,.46*w/h/2.6):.405,dy=dx*2.6*h/w
    for(let i=0;i<52;i++){
      const a=TAU*i/52,x=shape(cos(a)),y=shape(sin(a))
      pos.push(w*.5*x,h*.5*y,0);uv.push(uv[0]-x*dx,.5+y*dy)
      idx.push(0,i+1,(i+1)%52+1)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx)
    const m=new T.Mesh(g,this.material)
    m.rotation.set(-tilt,PI+side*.24,0,'YXZ');m.position.set(...position)
    m.name='后视镜'
    parent.add(m)
  }
  draw(city:City,g:Game,vehicle:T.Object3D,time:number,fps:number,busy:boolean){
    const gap=g.options.quality==='light'||fps<31?.233:fps<48?.142:.083
    // A lake or a wet street may have used an extra view this frame.
    // Defer the rear pass briefly, but never starve it while moving fast.
    if(this.prev===vehicle&&time-this.last<gap+(busy?.067:0))return
    this.prev=vehicle;this.last=time
    const {renderer,scene,sky}=city,p=g.p,c=this.lens
    const prev=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate
    const q=move(p,p.yaw,-.29)
    c.position.set(q.x,city.camera.position.y-.024,q.z)
    c.rotation.set(-.084-p.tilt*.57,PI-p.yaw,0,'YXZ')
    const orb=sky.orb,scale=orb.scale.x
    const visible=vehicle.visible
    try{
      vehicle.visible=false
      orb.scale.setScalar(.077)
      renderer.shadowMap.autoUpdate=false
      renderer.setRenderTarget(this.image)
      renderer.render(scene,c)
      this.frames++
    }finally{
      renderer.setRenderTarget(prev)
      renderer.shadowMap.autoUpdate=auto
      orb.scale.setScalar(scale)
      vehicle.visible=visible
    }
  }
}
