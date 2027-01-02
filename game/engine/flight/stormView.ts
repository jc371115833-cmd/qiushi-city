import * as T from 'three'
import type {Falcon} from './falcon'
import {boltRadius,pulseReach} from './storm'

const light=(color:number,opacity=1)=>new T.MeshBasicMaterial({
  color,toneMapped:false,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide
})
function ring(r:number,thickness:number,material:T.MeshBasicMaterial){
  const mesh=new T.Mesh(new T.RingGeometry(r-thickness,r,96),material)
  mesh.rotation.x=-Math.PI/2
  return mesh
}

// Blade arrays attach to the airframe. The warning volumes stay in world space.
export class StormView{
  readonly armor=new T.Group()
  readonly root=new T.Group()
  private arrays:T.Group[]=[]
  private neon=light(0xb898ff)
  private wave=ring(1,.048,light(0xff58cc,.75))
  private horizon=ring(1,.012,light(0xffadec,.74))
  private shock=new T.Mesh(new T.CylinderGeometry(1,1,5.6,80,1,true),light(0xdb4eff,.23))
  private pillars:T.Group[]=[]
  private danger=light(0xff651d,.25)
  private lightning=light(0xffefad,.95)
  constructor(){
    const edge=new T.ConeGeometry(.7,6,5)
    const black=new T.MeshStandardMaterial({color:0x252442,metalness:.57,roughness:.29})
    for(let layer=0;layer<3;layer++){
      const array=new T.Group()
      this.armor.add(array)
      this.arrays.push(array)
      for(const sign of [-1,1]){
        const pivot=new T.Group()
        pivot.position.set(sign*(layer===0?2.7:5),layer===0?1.4:.25,-2)
        pivot.rotation.z=sign*[-.54,-1.18,-2.18][layer]
        array.add(pivot)
        const blade=new T.Mesh(edge,black)
        blade.position.y=2.65
        blade.scale.set(1.7,1.18,1)
        const stripe=new T.Mesh(edge,this.neon)
        stripe.position.set(0,2.6,.42)
        stripe.scale.set(.42,1,.38)
        pivot.add(blade,stripe)
      }
    }
    const crown=new T.Mesh(new T.TorusGeometry(4.25,.11,6,64,Math.PI*1.68),this.neon)
    crown.rotation.z=-Math.PI*.34
    crown.position.z=-3
    this.armor.add(crown)
    this.root.add(this.wave,this.horizon,this.shock)
    const column=new T.CylinderGeometry(boltRadius,boltRadius,96,36,1,true)
    for(let i=0;i<3;i++){
      const g=new T.Group()
      const rod=new T.Mesh(new T.CylinderGeometry(.35,.7,96,8),this.lightning)
      g.add(new T.Mesh(column,this.danger),ring(boltRadius,.45,this.lightning),rod)
      this.pillars.push(g)
      this.root.add(g)
    }
  }
  update(b:Falcon,time:number){
    const w=b.storm!
    this.armor.visible=this.root.visible=b.hp>0
    this.neon.color.setHex(b.vulnerable?0x48ffde:[0xb193ff,0xff6ab8,0xff4b25][w.form])
    this.arrays.forEach((a,i)=>{
      a.visible=i<=w.form
      a.rotation.x=.08*Math.sin(5*time+i)+(b.dodging?.45:0)
    })
    const fire=b.stage==='beam',show=b.charging||fire
    const pulse=show&&w.attack==='pulse'
    this.wave.visible=this.horizon.visible=pulse
    this.shock.visible=pulse&&fire
    if(pulse){
      const radius=fire?Math.max(.01,w.radius):10+70*(time%1)
      for(const o of [this.wave,this.shock,this.horizon])o.position.set(b.x,b.aim.y,b.z)
      this.wave.scale.setScalar(radius)
      this.horizon.scale.setScalar(pulseReach)
      this.shock.scale.set(radius,1,radius)
    }
    this.danger.opacity=fire?.65:b.stage==='fixed'?.24:.11
    this.pillars.forEach((g,i)=>{
      g.visible=show&&w.attack==='bolt'
      if(!g.visible)return
      g.position.set(w.bolts[i].x,b.aim.y,w.bolts[i].z)
      g.children[2].visible=fire
    })
  }
}
