import * as T from 'three'
import type {FlightCall} from './flightCall'
import type {FlightPlayer} from './flightSuit'
import {FalconView} from './falconView'

const blue=0x53edff,gold=0xffac37,green=0x69ffae,dark=0x152737,steel=0x617687
type Block=[number,number,number,number,number,number,number,number?]
function blocks(parent:T.Group,parts:Block[]){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.48,metalness:.32}),parts.length)
  const transform=new T.Object3D()
  parts.forEach(([x,y,z,w,h,d,color,angle=0],i)=>{
    transform.position.set(x,y,z)
    transform.rotation.y=angle
    transform.scale.set(w,h,d)
    transform.updateMatrix()
    mesh.setMatrixAt(i,transform.matrix)
    mesh.setColorAt(i,new T.Color(color))
  })
  parent.add(mesh)
}
function halo(parent:T.Group,r:number,y:number,color:number,width=.085){
  const m=new T.Mesh(new T.RingGeometry(r-width,r,56),new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide}))
  m.rotation.x=-Math.PI/2
  m.position.y=y
  parent.add(m)
  return m
}
function crate(index:number){
  const group=new T.Group(),color=[0xef831f,0x1c9fd2,0x38b99a][index]
  const parts:Block[]=[[0,.12,0,2.1,.24,1.44,dark],[0,.71,0,1.94,1.04,1.27,color],[0,1.27,0,2.03,.09,1.39,steel]]
  for(const s of [-1,1]){
    parts.push([s*.79,.79,0,.13,1.17,1.43,dark],[0,.73,s*.651,1.18,.59,.055,dark])
    for(let i=0;i<5;i++)parts.push([0,.52+i*.104,s*.69,1.05,.028,.06,steel])
    for(const t of [-1,1])parts.push([s*.79,1.41,t*.53,.23,.14,.18,gold])
  }
  blocks(group,parts)
  return group
}
function drone(){
  const group=new T.Group()
  const parts:Block[]=[[0,0,0,1.8,.58,.95,dark],[0,.3,0,1.14,.2,.76,steel],[0,-.22,.48,.85,.22,.18,gold]]
  for(const s of [-1,1]){
    parts.push([0,0,0,3.56,.15,.2,steel,s*.52])
    for(const t of [-1,1]){
      const rotor=halo(group,.62,.12,0xff6740,.105)
      rotor.position.set(s*1.5,.12,t*.86)
      parts.push([s*1.5,.04,t*.86,.38,.44,.38,dark])
    }
  }
  blocks(group,parts)
  return group
}
function relay(){
  const group=new T.Group()
  blocks(group,[[0,-2.2,0,1.6,1,1.6,dark],[0,-2,0,1.76,.14,1.76,steel],
    [0,-.9,0,.18,2.86,.18,steel],[0,.49,0,.43,.43,.43,gold]])
  const rim=halo(group,2.5,-2.75,gold,.14)
  const antenna=halo(group,1.16,-1.32,blue)
  return {group,rim,antenna}
}

// The flight view owns disposal of these meshes along with the armor.
// Only the current call type allocates geometry, reused on a replay.
export class CallView{
  readonly root=new T.Group()
  private loads?:T.Group[]
  private pads?:ReturnType<typeof halo>[]
  private gates?:T.Group[]
  private towers?:ReturnType<typeof relay>[]
  private drones?:T.Group[]
  private falcon?:FalconView
  private lines?:T.LineSegments
  private active?:FlightCall
  private focus=halo(this.root,2.18,.12,blue)
  private guide=halo(this.root,1.87,.19,blue,.05)
  private destination=new T.Vector3()
  private column=new T.Mesh(new T.CylinderGeometry(.68,1.44,1,18,1,true),
    new T.MeshBasicMaterial({transparent:true,opacity:.26,toneMapped:false,depthWrite:false,side:T.DoubleSide}))
  private pulse=halo(this.root,2.6,0,gold,.22)
  constructor(){this.root.add(this.column)}
  private build(kind:FlightCall['kind']){
    if(kind==='cargo'&&!this.loads){
      this.loads=[crate(0),crate(1),crate(2)]
      this.pads=[0,1,2].map(()=>halo(this.root,1.98,0,blue,.15))
      this.gates=[0,1,2].map(()=>{
        const g=new T.Group()
        blocks(g,[[0,.09,0,1.6,.18,.47,dark],[-.65,.55,0,.08,1,.08,steel],[.65,.55,0,.08,1,.08,steel],
          [0,.85,0,1.7,.35,.1,0xff702d],...[-.6,0,.6].map(x=>[x,.85,0,.25,.35,.115,0xfff5ce] as Block)])
        return g
      })
      const geometry=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(24),3))
      this.lines=new T.LineSegments(geometry,new T.LineBasicMaterial({color:blue,toneMapped:false}))
      this.lines.frustumCulled=false
      this.root.add(...this.loads,...this.gates,this.lines)
    }
    if(kind==='relay'&&!this.towers){
      this.towers=Array.from({length:5},relay)
      this.root.add(...this.towers.map(t=>t.group))
    }
    if(kind==='intercept'&&!this.drones){
      this.drones=Array.from({length:5},drone)
      this.root.add(...this.drones)
    }
  }
  private hoist(call:FlightCall,p:FlightPlayer,time:number){
    const lines=this.lines!
    lines.visible=false
    for(let i=0;i<call.total;i++){
      const source=call.sites[2*i],dest=call.sites[2*i+1]
      const pad=this.pads![i],gate=this.gates![i],load=this.loads![i]
      pad.position.set(dest.x,dest.y+.075,dest.z)
      pad.material.color.set(i<call.done?green:blue)
      gate.visible=i>=call.done
      gate.position.set(source.x,source.y,source.z+1.15)
      const hooked=call.done===i&&call.carrying
      const coupling=call.done===i&&call.hold>0
      const at=i<call.done||hooked?dest:source
      this.destination.set(at.x,at.y+.08,at.z)
      if(hooked||coupling){
        lines.visible=true
        const lift=hooked?1-call.hold:call.hold
        const t=T.MathUtils.smoothstep(lift,0,1)
        this.destination.lerp(new T.Vector3(p.x-p.vx*.036,p.y-3.4,p.z-p.vz*.036),t)
        const pos=lines.geometry.getAttribute('position')
        for(let j=0;j<4;j++){
          const dx=j%2?1:-1,dz=j<2?1:-1
          pos.setXYZ(j*2,p.x+dx*.15,p.y+.69,p.z+dz*.11)
          pos.setXYZ(j*2+1,this.destination.x+dx*.79,this.destination.y+1.41,this.destination.z+dz*.53)
        }
        pos.needsUpdate=true
      }
      load.position.copy(this.destination)
      load.rotation.y=hooked?Math.sin(time*2.2)*.025:0
    }
  }
  update(call:FlightCall|undefined,p:FlightPlayer,time:number){
    this.root.visible=!!call&&!call.failed
    if(!call||call.failed)return
    if(this.active!==call){
      this.build(call.kind)
      for(const obj of this.root.children)obj.visible=false
      this.active=call
    }
    if(call.kind==='cargo'){
      for(const obj of [...this.loads!,...this.pads!])obj.visible=true
      this.hoist(call,p,time)
    }
    if(call.kind==='relay')this.towers!.forEach(({group,rim,antenna},i)=>{
      const at=call.sites[i]
      group.visible=true
      group.position.set(at.x,at.y,at.z)
      rim.material.color.set(i<call.done?green:i===call.done?gold:steel)
      antenna.rotation.x=-Math.PI/2+.43*Math.cos(time*2+i)
      antenna.rotation.y=time
      antenna.material.color.set(i<call.done?green:blue)
    })
    if(call.boss){
      if(!this.falcon){
        this.falcon=new FalconView()
        this.root.add(this.falcon.root)
      }
      this.falcon.root.visible=!call.failed
      this.falcon.update(call.boss,p,time,call.settled)
    }
    if(call.kind==='intercept')this.drones!.forEach((obj,i)=>{
      const target=call.targets[i]
      obj.visible=!call.boss&&!!target&&!target.cool
      if(obj.visible){
        obj.position.set(target.x,target.y,target.z)
        const base=call.station!
        obj.rotation.y=Math.atan2(target.z-base.z,base.x-target.x)+(call.wave===2?0:Math.PI)
        obj.rotation.z=(call.wave===2?1:-1)*.18+Math.sin(2.3*time+i)*.08
      }
    })
    const site=call.goal
    this.focus.visible=this.guide.visible=this.column.visible=this.pulse.visible=!!site&&call.kind!=='intercept'
    if(!site||call.kind==='intercept')return
    const dist=Math.hypot(site.x-p.x,site.z-p.z)
    const color=call.hold?green:call.carrying?blue:gold
    const h=call.kind==='cargo'?32:17
    this.column.position.set(site.x,site.y+h*.5,site.z)
    this.column.scale.y=h
    this.column.material.color.set(color)
    this.column.material.opacity=.32*T.MathUtils.smoothstep(dist,4,60)
    this.pulse.position.set(site.x,site.y+.3+h*(.5+.47*Math.sin(time*1.75)),site.z)
    this.pulse.scale.setScalar(1+Math.min(dist/90,1.2))
    this.pulse.material.color.set(color)
    this.focus.position.set(site.x,site.y+.14,site.z)
    this.guide.position.copy(this.focus.position)
    this.guide.position.y+=.34+.28*Math.sin(3*time)
    this.focus.material.color.set(color)
    this.guide.scale.setScalar(1+.14*Math.sin(3*time))
  }
}
