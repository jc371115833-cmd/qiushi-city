import * as T from 'three'
import type {Falcon} from './falcon'
import type {FlightPlayer} from './flightSuit'
import {StormView} from './stormView'

// Forward is +Z. Twin swept nacelles frame the hot, exposed central lens.
export class FalconView{
  readonly root=new T.Group()
  private body=new T.Group()
  private trial?:StormView
  private rotors:T.Group[]=[]
  private hot=new T.MeshBasicMaterial({color:0xff422e,toneMapped:false})
  private white=new T.MeshBasicMaterial({color:0xfff9d9,toneMapped:false})
  private shell=new T.MeshStandardMaterial({color:0x354156,metalness:.43,roughness:.35,flatShading:true})
  private glow=new T.Mesh(new T.SphereGeometry(1,20,12),
    new T.MeshBasicMaterial({transparent:true,opacity:.34,depthWrite:false,blending:T.AdditiveBlending}))
  private beam=new T.Mesh(new T.CylinderGeometry(1,1,1,12),
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false}))
  private fringe=new T.Mesh(this.beam.geometry,
    new T.MeshBasicMaterial({color:0xff3924,transparent:true,opacity:.4,depthWrite:false,blending:T.AdditiveBlending}))
  private axis=new T.Vector3()
  private up=new T.Vector3(0,1,0)
  private shock=new T.Mesh(new T.RingGeometry(.9,1,56),
    new T.MeshBasicMaterial({side:T.DoubleSide,color:0xffcb65,toneMapped:false,transparent:true}))
  constructor(){
    const steel=new T.MeshStandardMaterial({color:0x98acbc,metalness:.52,roughness:.32,flatShading:true})
    const carbon=new T.MeshStandardMaterial({color:0x101826,roughness:.49})
    const hull=new T.IcosahedronGeometry(1,0)
    const part=(geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,sx=1,sy=1,sz=1,parent=this.body)=>{
      const m=new T.Mesh(geo,mat)
      m.scale.set(sx,sy,sz)
      m.position.set(x,y,z)
      parent.add(m)
      return m
    }
    const block=new T.BoxGeometry()
    const rim=new T.TorusGeometry(1,.11,8,32)
    part(hull,carbon,0,0,0,4.6,2.5,3.5)
    part(hull,this.shell,0,1,0,3.54,2.1,3.22)
    part(hull,steel,0,-1.62,0,2.64,1.12,2.74)
    part(new T.CylinderGeometry(1.55,1.8,1.1,12),carbon,0,0,2.7).rotation.x=Math.PI/2
    part(rim,steel,0,0,3.22,1.42,1.42,1)
    part(rim,this.hot,0,0,3.36,1.17,1.17,1)
    part(hull,this.white,0,0,3.37,.89,.89,.4)
    this.glow.position.z=3.4
    this.body.add(this.glow)
    for(const s of [-1,1]){
      const wing=new T.Shape()
      wing.moveTo(1.1,1.1)
      wing.lineTo(3,2.3)
      wing.lineTo(7.9,3.1)
      wing.lineTo(9.5,4.7)
      wing.lineTo(7.4,-.48)
      wing.lineTo(3.1,-1.4)
      wing.closePath()
      const plating=new T.ExtrudeGeometry(wing,{depth:1,bevelSegments:1,bevelThickness:.26,bevelSize:.2})
      part(plating,this.shell,0,0,-1.27,s,1,1).rotation.y=s*.27
      part(hull,steel,s*3.35,.29,1.04,1.8,1.27,2.5).rotation.z=s*.45
      part(block,this.hot,s*2.96,.61,2.9,2.08,.16,.24).rotation.z=s*.39
      part(hull,carbon,s*2.3,2.24,-1.5,.6,2.55,1.14).rotation.z=-s*.4
      part(block,this.hot,s*8.46,2.4,-1.4,.2,3.9,.23).rotation.z=-s*.39
      const fan=new T.Group()
      this.rotors.push(fan)
      fan.position.set(s*6.03,1.22,.24)
      this.body.add(fan)
      part(new T.CylinderGeometry(2.1,1.86,.9,12),carbon,0,0,-.6,1,1,1,fan).rotation.x=Math.PI/2
      part(rim,steel,0,0,-.13,1.94,1.94,1.2,fan)
      part(rim,this.hot,0,0,.06,1.56,1.56,1,fan)
      part(hull,this.hot,0,0,.12,.65,.65,.45,fan)
      for(let i=0;i<8;i++){
        const a=Math.PI*i/4
        part(block,steel,Math.cos(a),Math.sin(a),.07,.82,.28,.2,fan).rotation.z=a+.38
      }
    }
    this.beam.add(this.fringe)
    this.shock.rotation.x=Math.PI/2
    this.root.add(this.body,this.beam,this.shock)
  }
  update(b:Falcon,p:FlightPlayer,t:number,settled:number){
    if(b.storm){
      if(!this.trial){
        this.trial=new StormView()
        this.body.add(this.trial.armor)
        this.root.add(this.trial.root)
      }
      this.trial.update(b,t)
    }else if(this.trial)this.trial.root.visible=this.trial.armor.visible=false
    this.body.position.set(b.x,b.y,b.z)
    this.body.visible=!!b.hp
    this.shock.visible=!b.hp&&settled<.86
    if(this.shock.visible){
      this.shock.position.copy(this.body.position)
      this.shock.scale.setScalar(4+settled*39)
      this.shock.material.opacity=1-settled/.86
    }
    this.body.lookAt(p.x,p.y+1,p.z)
    this.body.rotateZ(b.dodging?.43:Math.sin(t*2)*.065)
    this.rotors.forEach((r,i)=>r.rotation.z=t*(i?1:-1)*(b.charging?11:3))
    this.shell.emissive.setHex(0xff5c30).multiplyScalar(Math.max(0,b.flash-.25)*2.4)
    this.hot.color.setHex(b.vulnerable?0x45faff:b.storm?[0xba85ff,0xff4097,0xff341d][b.storm.form]:b.fierce?0xff185a:0xff6831)
    this.glow.material.color.copy(this.hot.color)
    this.glow.scale.setScalar(b.charging?2.45-b.warning*.58:1.36+.13*Math.sin(6*t))
    const firing=b.stage==='beam'
    this.beam.visible=!!b.hp&&(b.charging||firing)&&(!b.storm||b.storm.attack==='lance')
    if(!this.beam.visible)return
    const v=this.axis.set(b.aim.x,b.aim.y,b.aim.z).sub(this.body.position)
    const d=v.length()
    this.beam.position.copy(this.body.position).addScaledVector(v,.5)
    this.beam.quaternion.setFromUnitVectors(this.up,v.normalize())
    const r=firing?.55:b.stage==='fixed'?.115:.048
    this.fringe.scale.set(firing?3.6:2,1,firing?3.6:2)
    this.beam.scale.set(r,d,r)
    this.beam.material.opacity=firing?1:.7+.25*Math.sin(12*t)
    this.beam.material.color.setHex(firing?0xfff9cf:0xff4026)
  }
}
