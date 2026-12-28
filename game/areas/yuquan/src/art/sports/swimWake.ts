import * as T from 'three'
import {sin,cos,clamp,PI,TAU,rng} from '../../math'
import type {racePose} from './swimPose'
import type {Swimmer} from './swimmer'

const random=rng(43278)
const drops=Array.from({length:116},()=>({
  phase:random(),theta:TAU*random(),height:random(),size:.56+random()*.82
}))
const holder=new T.Object3D()
const spray=new T.IcosahedronGeometry(1,0)
const mist=new T.MeshBasicMaterial({color:'#e2fcff',transparent:true,opacity:.81,depthWrite:false})
const froth=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})
const segments=17,count=35
// Keep one reusable buffer of broken rings and one of ballistic droplets.
// Even a replay that jumps in time needs no simulation or particle history.
export class SwimWake {
  root=new T.Group()
  private plume=new T.InstancedMesh(spray,mist,drops.length)
  private geo=new T.BufferGeometry()
  private points=new T.BufferAttribute(new Float32Array(segments*count*6),3)
  private rgba=new T.BufferAttribute(new Float32Array(segments*count*8),4)
  constructor(){
    const idx=[]
    for(let i=0;i<count;i++)for(let j=1;j<segments;j++){
      const a=(i*segments+j-1)*2
      idx.push(a,a+1,a+2,a+1,a+2,a+3)
    }
    this.geo.setIndex(idx)
    this.geo.setAttribute('position',this.points.setUsage(T.DynamicDrawUsage))
    this.geo.setAttribute('color',this.rgba.setUsage(T.DynamicDrawUsage))
    const wake=new T.Mesh(this.geo,froth)
    wake.frustumCulled=this.plume.frustumCulled=false
    wake.renderOrder=2;this.plume.renderOrder=3
    this.plume.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.root.add(wake,this.plume)
  }
  update(a:Swimmer,p:ReturnType<typeof racePose>,length:number){
    const {hipZ,stroke,sprint,t,swim,lean,touch}=p
    const burst=p.free?0:sprint?clamp(1-Math.abs(t-.69)*2.87):.65*lean*clamp(1-t)
    this.root.visible=t>0||!sprint
    if(!this.root.visible)return
    let j=0
    for(let i=0;i<drops.length;i++){
      const {phase,theta,height,size}=drops[i],water=i<51,foot=i>=91
      const limb=a.limbs[i%2],end=foot?limb.foot.position:limb.hand.position
      const u=(phase+t*(water?1.375:foot?4.8:3.12))%1
      const v=4*u*(1-u)
      const strength=water?burst:swim*(foot?.66+.27*limb.s*sin(3*PI*stroke):
        clamp(1-Math.abs(end.y+.015)*6.81))
      if(strength<.036)continue
      const radius=(.076+u*(water?.977:.384))*(.463+height*.582)
      const x=(water?0:end.x)+radius*cos(theta)
      const z=water?(sprint?2.304:.426)+radius*sin(theta):hipZ+end.z+radius*sin(theta)-.306*u
      if(!p.free&&(z<.031||z>length-.04))continue
      const y=.017+strength*v*(.041+height*(water?.847:foot?.267:.39))
      if(y<p.dive)continue
      holder.position.set(x,y-p.dive,z)
      const r=(water?.033:.021)*size*(.51+v*.49)*strength
      holder.scale.set(r,r*(1+Math.abs(u-.5)*3),r)
      holder.rotation.z=(u-.5)*cos(theta)*2.375
      holder.updateMatrix()
      this.plume.setMatrixAt(j++,holder.matrix)
    }
    this.plume.count=j;this.plume.instanceMatrix.needsUpdate=true
    let offset=0
    const arc=(x:number,z:number,w:number,h:number,angle:number,span:number,width:number,opacity:number,dark=false)=>{
      for(let i=0;i<segments;i++){
        const v=i/(segments-1),q=angle+span*v,px=cos(q),pz=sin(q)
        const f=dark?1:.986+.048*sin(q*7+t*9.2)
        for(let side=0;side<2;side++){
          const k=f-width*side
          this.points.setXYZ(offset,x+px*w*k,dark?.003:.012,p.free?z+pz*h*k:clamp(z+pz*h*k,.02,length-.018))
          const alpha=opacity*(dark?side:sin(v*PI)*(.731+.263*sin(q*11-t*11.7)))
          if(dark)this.rgba.setXYZW(offset,.008,.133,.191,alpha)
          else this.rgba.setXYZW(offset,.83,.985,1,alpha)
          offset++
        }
      }
    }
    if(p.y<.267)arc(0,hipZ,.547,1.353,0,TAU,1,.65,true)
    if(burst>.008)for(let i=0;i<5;i++){
      const r=(t+(sprint?-.372:0))*(1+i*.262)+.092
      arc(0,sprint?2.396:.433,r,1.176*r,i*3.02,4.133,.133,burst*.95)
    }
    const action=Math.max(swim,.24*(1-touch))*(1-p.dive*1.5)
    if(p.y<.187)for(const arm of a.limbs){
      const {s,hand}=arm
      for(let i=0;i<10;i++){
        const v=(t*.579+i*.1)%1,dx=.235+.762*v
        const z=hipZ+.49-3.612*v
        arc(s*dx,z,.144+v*.204,.377+.319*v,s===1?-.916:PI-.916,2.863,
          .262-v*.17,action*(1-v)*.887)
      }
      for(let i=0;i<4;i++){
        const v=(i*.25+t*2.46)%1
        const r=.06+.22*v
        arc(hand.position.x,hipZ+hand.position.z-v*.27,r,r*1.367,i,4.913,.263,
          clamp(1-Math.abs(hand.position.y)*4.6)*(1-v)*.868)
      }
    }
    this.geo.setDrawRange(0,Math.floor(offset/(segments*2))*(segments-1)*6)
    this.points.needsUpdate=this.rgba.needsUpdate=true
  }
}
