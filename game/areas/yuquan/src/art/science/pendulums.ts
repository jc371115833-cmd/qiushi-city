import * as T from 'three'
import {foyer,maths,waveBase} from '../../world/buildings/mathCentre'
import {cos,sin} from '../../math'
import {bobLength,count,period,amplitude,displacement} from '../../activities/study/pendulum'
import {Front} from '../core/front'
import {Geo,standardMat} from '../core/mesh'
import type {ShopKit} from '../retail/shopfront'

const {u,d,w,l}=waveBase
// Fifteen bifilar pendulums. The lengths set 18 ... 32 complete
// oscillations in 48 s under the small-angle approximation at 1 g.
const interval=.326,top=2.55
export function pendulums(shops:ShopKit,f:Front){
  const root=new T.Group(),metal=new Geo(),wood=new Geo(),strip=new Geo()
  root.position.set(...f.at(u,foyer,d))
  root.rotation.y=f.yaw
  shops.root.add(root)
  metal.box(0,.111,0,w-.187,.215,l-.184,'#423626')
  wood.box(0,.214,0,w,.118,l,'#724b36')
  metal.box(0,.267,0,w-.042,.038,l-.072,'#b69a60')
  metal.box(0,.277,0,w-.122,.033,l-.164,'#294543')
  for(const s of [-1,1]){
    const z=s*(l/2-.264)
    metal.box(0,top+.101,z,.138,.177,.161,'#846333')
    for(const j of [-1,1]){
      metal.rod([j*.836,.275,z],[0,top+.077,z],.058,.047,'#ab8c57',8)
      metal.pole(j*.836,.292,z,.132,.113,.107,'#ccb381',12)
      strip.box(s*(w/2-.089),.294,0,.026,.017,l-.237,'#b6fff4')
    }
    metal.box(0,top+.063,s*.057,.124,.119,l-.431,'#8e7951')
  }
  const wire=new T.CylinderGeometry(.008,.008,1,5)
  const strings=new T.InstancedMesh(wire,new T.MeshLambertMaterial({color:0xcab990}),2*count)
  const bobs=new T.InstancedMesh(new T.SphereGeometry(.137,18,12),standardMat({vertexColors:false,
    metalness:.42,roughness:.215,emissive:0x130e05}),count)
  const rig=new T.Object3D(),axis=new T.Vector3(0,1,0)
  const points=Array.from({length:count},(_,i)=>{
    const len=bobLength(i),z=(i-7)*interval
    const color=i===7?'#3accb5':i%3?'#e6a34b':'#ffe297'
    bobs.setColorAt(i,new T.Color(color))
    metal.box(0,top+.009,z,.185,.113,.237,'#cec2a7')
    metal.box(0,.297,z,2.186,.01,.017,'#b59d70')
    for(const side of [-1,1])strip.box(side*1.116,.298,z,.108,.009,.074,color)
    return {z,len}
  })
  for(const m of [bobs,strings]){
    m.frustumCulled=false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  }
  root.add(bobs,strings,metal.mesh(shops.s.metal),wood.mesh(shops.inside),strip.mesh(shops.s.lit,false,false))
  const label=new Front(maths.pt(u-w*.5,d-2.416),maths.pt(u-w*.5,d+2.416))
  label.panel(shops.signRoot,2.416,foyer+.174,.029,3.087,.183,'摆 波    /    15 摆 · 48 秒重逢',{width:612,color:'#f3e7be',bg:'#294543'})
  let t=3.62
  return (x:number,z:number,dt:number,exposure?:number)=>{
    t=exposure??(t+dt)%period
    root.visible=(x-root.position.x)**2+(z-root.position.z)**2<39**2
    if(!root.visible)return
    for(let i=0;i<count;i++){
      const {z,len}=points[i],angle=amplitude*displacement(i,t)
      const a=len*sin(angle),b=len*cos(angle)
      rig.position.set(a,top-b,z);rig.scale.setScalar(1);rig.quaternion.identity()
      rig.updateMatrix();bobs.setMatrixAt(i,rig.matrix)
      for(let e=0;e<2;e++){
        const dz=e?.09:-.09
        rig.position.set(a*.5,top-b*.5,z+dz*.5)
        rig.scale.set(1,Math.hypot(len,dz),1)
        rig.quaternion.setFromUnitVectors(axis,rig.up.set(-a,b,dz).normalize())
        rig.updateMatrix();strings.setMatrixAt(i*2+e,rig.matrix)
      }
    }
    bobs.instanceMatrix.needsUpdate=strings.instanceMatrix.needsUpdate=true
  }
}
