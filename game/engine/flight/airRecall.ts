import * as T from 'three'
import type {FlightSuit} from './flightSuit'

const count=72, tau=2*Math.PI
const {smoothstep}=T.MathUtils

// A reversible spiral of free plates. Drive everything off the visible
// coverage, so reversing mid-shed retraces the same paths on the next frame.
export class AirRecall {
  readonly root=new T.Group()
  private readonly pieces=new T.InstancedMesh(
    new T.CylinderGeometry(1,1,.29,6),new T.MeshStandardMaterial({
      metalness:.54,roughness:.23,emissive:0x341708
    }),count)
  private readonly wakes=new T.InstancedMesh(
    new T.ConeGeometry(1,1,5),new T.MeshBasicMaterial({
      color:0x91ecff,blending:T.AdditiveBlending,transparent:true,
      depthWrite:false,toneMapped:false,opacity:.78
    }),count)
  private readonly shock=new T.Mesh(new T.RingGeometry(.979,1,80),new T.MeshBasicMaterial({
    color:0x81edff,blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    side:T.DoubleSide,toneMapped:false
  }))
  private readonly transform=new T.Object3D()
  private readonly color=new T.Color()
  private readonly direction=new T.Vector3()
  private readonly up=new T.Vector3(0,1,0)
  private pulse=1
  private igniting=false

  constructor(){
    this.shock.rotation.x=-Math.PI/2
    this.pieces.frustumCulled=this.wakes.frustumCulled=false
    this.pieces.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.wakes.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.root.add(this.pieces,this.wakes,this.shock)
  }

  update(suit:FlightSuit,dt:number){
    if(this.igniting&&suit.phase==='takeoff')this.pulse=0
    if(suit.phase!=='takeoff')this.pulse=1
    this.igniting=suit.recovering
    const active=suit.phase==='shed'||suit.recovering
    this.root.visible=active||this.pulse<1
    if(!this.root.visible)return

    this.shock.visible=this.pulse<1
    if(this.shock.visible){
      const k=this.pulse
      this.shock.position.y=.15-1.1*k
      this.shock.scale.setScalar(.29+1.28*(1-(1-k)**2))
      this.shock.material.opacity=(1-k)**2
      this.pulse=Math.min(1,k+dt/.33)
    }
    this.pieces.visible=this.wakes.visible=active
    if(!active)return

    const node=this.transform,fit=suit.fit
    let n=0
    for(let i=0;i<count;i++){
      // Eight winding streams, meeting at chest, arms, boots and visor.
      const lane=i%8,step=Math.floor(i/8)/8
      const hit=.23+.66*step+.04*Math.sin(i*23)
      const t=(fit-hit+.33)/.36
      if(t<=0||t>=1)continue
      const r=1-t,angle=lane*tau/8+step*2.4+2.1*r
      const y=step>.87?1.74:1.42-1.29*smoothstep(step,.08,.81)
      const radius=(step>.87?.19:y<.83?.24:.36)+(.77+.13*Math.cos(i*2))*r*r
      const u=Math.sin(angle),v=Math.cos(angle)
      const size=Math.sin(Math.PI*t)*(.03+.012*(i%3))
      node.position.set(u*radius,y+r*(i%2?.67:-.58),v*radius*.89)
      node.rotation.set(1.57+r*3,angle,i*3,'YXZ')
      node.scale.set(size,size,size*1.38)
      node.updateMatrix()
      this.pieces.setMatrixAt(n,node.matrix)
      this.pieces.setColorAt(n,this.color.setHex(suit.white?i%3?0xbad6f0:0xffffff:i%3?0xc42613:0xffbf45))
      const dir=this.direction.set(2.1*radius*v+1.54*r*u,i%2?.67:-.58,-2.1*radius*u+1.54*r*v).normalize()
      if(suit.falling)dir.negate()
      node.quaternion.setFromUnitVectors(this.up,dir)
      node.position.addScaledVector(dir,2*size)
      node.scale.set(size*.29,4.6*size,size*.29)
      node.updateMatrix()
      this.wakes.setMatrixAt(n++,node.matrix)
    }
    this.pieces.count=this.wakes.count=n
    this.pieces.instanceMatrix.needsUpdate=this.wakes.instanceMatrix.needsUpdate=true
    if(this.pieces.instanceColor)this.pieces.instanceColor.needsUpdate=true
  }
}
