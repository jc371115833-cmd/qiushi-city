import * as T from 'three'
import {ArmorGeometry} from './armorGeometry'
import type {MicroMissile} from './microMissiles'

const samples=20
const axis=new T.Vector3(0,0,1)

function dart(){
  const g=new ArmorGeometry()
  g.rod([0,0,-.14],[0,0,.071],.033,.033,0xc4d6e0,10)
  g.rod([0,0,.071],[0,0,.174],.034,.004,0xdc3036,10)
  g.rod([0,0,-.09],[0,0,-.058],.035,.035,0x343645,10)
  g.rod([0,0,-.142],[0,0,-.154],.031,.028,0xffcc54,10)
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2,c=Math.cos(a),s=Math.sin(a)
    g.quad([c*.026,s*.026,-.032],[c*.073,s*.073,-.121],
      [c*.073,s*.073,-.15],[c*.026,s*.026,-.133],0x455668)
  }
  const m=g.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  const flame=new T.Mesh(new T.ConeGeometry(.035,.29,9),new T.MeshBasicMaterial({color:0xfff9ca,toneMapped:false}))
  flame.rotation.x=-Math.PI/2
  flame.position.z=-.296
  m.add(flame)
  return m
}

// A camera-facing strip uses the trajectory itself, without a growing
// history of particles. The bright centre fades out to amber at the edges.
export class MissileEffects{
  readonly root=new T.Group()
  private model=dart()
  private strip=new T.BufferGeometry()
  private vertices=new T.BufferAttribute(new Float32Array(samples*3*3),3).setUsage(T.DynamicDrawUsage)
  private head=new T.Vector3()
  private tangent=new T.Vector3()
  private side=new T.Vector3()
  constructor(){
    const index:number[]=[],colors:number[]=[]
    for(let i=0;i<samples;i++){
      const a=1-i/(samples-1)
      colors.push(1,.31,.028,0, 1,.43+.52*a,.18+.52*a,.96*a, 1,.31,.028,0)
      if(!i)continue
      for(let k=0;k<2;k++){
        const j=i*3+k
        index.push(j-3,j-2,j,j-2,j+1,j)
      }
    }
    this.strip.setIndex(index)
    this.strip.setAttribute('position',this.vertices)
    this.strip.setAttribute('color',new T.Float32BufferAttribute(colors,4))
    const trail=new T.Mesh(this.strip,new T.MeshBasicMaterial({
      vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false
    }))
    trail.frustumCulled=false
    trail.renderOrder=5
    this.root.name='Shoulder micro missile'
    this.root.visible=false
    this.root.add(this.model,trail)
  }
  update(round:MicroMissile,camera:T.Camera){
    this.root.visible=round.active
    if(!round.active)return
    const {model,head,side,tangent,vertices}=this
    model.position.copy(round.point)
    const scale=T.MathUtils.clamp(camera.position.distanceTo(round.point)*.105,1,2.5)
    model.scale.setScalar(scale)
    for(let i=0;i<samples;i++){
      const u=i/(samples-1),t=Math.max(0,round.age-u*round.trail)
      round.sample(t,head)
      tangent.subVectors(round.end,round.start).addScaledVector(round.bow,4-8*t).normalize()
      if(!i)model.quaternion.setFromUnitVectors(axis,tangent)
      side.subVectors(camera.position,head).cross(tangent).normalize().multiplyScalar((.11+.065*u)*scale)
      head.addScaledVector(tangent,-.148*scale)
      const j=i*3
      vertices.setXYZ(j,head.x-side.x,head.y-side.y,head.z-side.z)
      vertices.setXYZ(j+1,head.x,head.y,head.z)
      vertices.setXYZ(j+2,head.x+side.x,head.y+side.y,head.z+side.z)
    }
    vertices.needsUpdate=true
  }
}
