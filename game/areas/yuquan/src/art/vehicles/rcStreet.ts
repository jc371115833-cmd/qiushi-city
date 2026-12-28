import * as T from 'three'
import {Geo,type P3,canvasMap,flatMat,basicMat} from '../core/mesh'
import {PI,dist,move,sin} from '../../math'
import {groundY} from '../../world/relief'
import {island,garage,runup,lip,type RCCourse,type RCGate} from '../../activities/remote/rcCourse'
import {buggy} from './rover'
import type {Game} from '../../game'
import type {City} from '../city'

const gold='#ffad1c',mint='#2ffdd8',ivory='#fff9e5',black='#172531'
function trackMesh(track:RCCourse){
  const root=new T.Group(),ply=new Geo(),bounds=new Geo(),stripes=new Geo()
  const markers:{p:RCGate,mesh:T.Mesh,material:T.MeshBasicMaterial}[]=[]
  const nums=canvasMap(1024,256,c=>{
    c.fillStyle='#162c36';c.fillRect(0,0,1024,256)
    c.textAlign='center';c.textBaseline='middle';c.font='italic 900 82px Arial';c.fillStyle='#fff9dc'
    for(let i=0;i<16;i++)c.fillText(('0'+(i+1)).slice(-2),(i%8+.5)*128,(Math.floor(i/8)+.52)*128)
  })
  for(const [i,p] of track.gates.entries()){
    const {x,y,z,yaw,r}=p,last=i===track.gates.length-1
    const pos=(u:number,d:number,h:number):P3=>{
      const a=move(p,yaw,d,u)
      return [a.x,groundY(a.x,a.z)+h,a.z]
    }
    const stripe=(l:number,b:number,w:number,depth:number,color:string,h=.119)=>{
      stripes.quad(pos(l,b,h),pos(l+w,b,h),pos(l+w,b+depth,h),pos(l,b+depth,h),color)
    }
    const g=new Geo(),height=r<1.37?1.284:p.feature==='jump'?2.147:1.651
    const color=last?ivory:p.feature==='jump'?'#ff6732':p.feature==='power'?mint:gold
    for(const s of [-1,1]){
      const xr=r*s
      g.box(xr,.103,0,.209,.176,.343,'white')
      g.box(xr,height/2+.092,0,.067,height,.069,'white')
      for(let j=0;j<4;j++)g.box(xr,.267+j*.303,0,.076,.117,.074,'#233346')
      g.rod([xr,1.124,0],[xr,height,0],.068,.099,'white',6)
      g.rod([xr,height,0],[xr-s*.215,height+.178,0],.098,.072,'white',7)
      const u=xr-s*.533
      g.box(u,height+.169,0,.659,.133,.102,'white')
      for(let k=0;k<3;k++)g.box(xr-s*(.253+k*.131),height+.169,.057,.065,.137,.036,'#122a39')
      for(let j=0;j<6;j++){
        stripe(xr-s*.138-.066,-.868+j*.267,.132,.16,j%2?black:color)
      }
    }
    g.box(0,height+.168,0,r*2-1.397,.047,.072,'white')
    g.box(0,height+.168,0,.431,.289,.089,'white')
    const mat=basicMat({side:T.DoubleSide}),obj=g.mesh(mat,false,false)
    obj.position.set(x,y+.056,z);obj.rotation.y=-yaw
    const face=new Geo()
    const u=(i%8)*.125,v=1-(Math.floor(i/8)+1)*.5
    face.quad([-.174,height+.044,.074],[.174,height+.044,.074],[.174,height+.292,.074],[-.174,height+.292,.074],ivory,[u+.002,v+.002,u+.123,v+.498])
    obj.add(face.mesh(basicMat({map:nums,side:T.DoubleSide}),false,false))
    root.add(obj);markers.push({p,mesh:obj,material:mat})
    const dx=r*2/20
    for(let k=0;k<(last?3:1);k++)for(let j=0;j<20;j++){
      stripe(-r+j*dx,-.081+k*.134,dx,.134,(k+j)%2?black:color)
    }
    if(p.feature==='jump'){
      const w=r*.799
      const top=(a:number,b:number,d=.076)=>pos(a,-.284-runup+runup*b,d+lip*b)
      ply.quad(top(-w,0),top(w,0),top(w,1),top(-w,1),'#204354')
      ply.quad(top(-w,1),top(w,1),pos(w,-.284,.025),pos(-w,-.284,.025),'#193442')
      for(const s of [-1,1]){
        ply.tri(top(s*w,0),top(s*w,1),pos(s*w,-.284,.04),'#e48a21')
        for(let j=0;j<8;j++){
          const a=j/8,b=a+.122
          stripes.quad(top(s*w,a,.083),top(s*(w-.149),a,.083),top(s*(w-.149),b,.083),top(s*w,b,.083),j%2?black:gold)
        }
        for(const j of [.067,.363,.661])stripes.quad(top(0,j+.129,.099),top(s*w*.591,j,.099),
          top(s*w*.591,j+.081,.099),top(0,j+.212,.099),'#ffcc31')
      }
    }
    if(p.feature==='power')for(const s of [-1,1])for(let j=0;j<3;j++){
      const d=-2.467+j*.71
      stripes.quad(pos(0,d+.421,.119),pos(s*.906,d,.119),pos(s*.906,d+.229,.119),pos(0,d+.65,.119),mint)
    }
    const count=Math.max(1,Math.floor(p.segment/1.509))
    for(let j=1;j<count-1;j++){
      const d=-p.segment*j/count
      if(p.feature&&d>-2.961)continue
      bounds.tri(pos(-.117,d,.104),pos(.117,d,.104),pos(0,d+.247,.104),'#f5db8a')
    }
  }
  root.add(ply.mesh(flatMat({side:T.DoubleSide})),stripes.mesh(basicMat({side:T.DoubleSide}),false,false),
    bounds.mesh(basicMat({side:T.DoubleSide}),false,false))
  function update(index:number,time:number){
    for(const [i,m] of markers.entries()){
      const active=index===i
      m.mesh.visible=i>=index&&i<index+5
      if(!m.mesh.visible)continue
      m.material.color.set(!active?'#597c87':m.p.feature==='jump'?'#ff6732':m.p.feature==='power'?mint:gold)
      if(active)m.material.color.multiplyScalar(1.149+.247*sin(time*6))
      m.mesh.scale.y=active?1:.872
    }
  }
  return {root,update}
}

export class RCStreet{
  private root=new T.Group()
  private model=buggy()
  private copy=buggy(true)
  private lines={island:trackMesh(island),garage:trackMesh(garage)}
  private trails:[T.Mesh,T.Mesh]
  constructor(city:City){
    const {root,model,copy,lines}=this
    city.scene.add(root)
    root.add(model.root,model.shade,copy.root,lines.island.root,lines.garage.root)
    const geometry=new T.ConeGeometry(.024,.31,7)
    const glow=new T.MeshBasicMaterial({color:'#51eaff',transparent:true,opacity:.81,depthWrite:false})
    const jet=(x:number)=>{
      const obj=new T.Mesh(geometry,glow)
      obj.position.set(x,.102,-.451);obj.rotation.x=-PI/2;model.root.add(obj)
      return obj
    }
    this.trails=[jet(-.079),jet(.079)]
    city.lamps.attach(root)
  }
  update(g:Game,time:number){
    this.root.visible=g.rc.open
    if(!this.root.visible)return
    const r=g.rc.run,car=r?.car,{model,copy}=this
    const ground=car?groundY(car.x,car.z):groundY(island.start.x,island.start.z)
    if(car)model.update(car,time,ground)
    else{
      const {x,z}=island.start
      model.root.position.set(x,ground+.084,z);model.root.rotation.y=PI-island.yaw
      model.shade.position.set(x,ground+.106,z);model.shade.rotation.set(-PI/2,PI-island.yaw,0,'YZX')
      model.shade.visible=true
    }
    for(const jet of this.trails){
      jet.visible=!!car?.boosting&&!r?.end
      jet.scale.y=1.24+.276*sin(time*57)
    }
    const sample=r?.ghost
    copy.root.visible=!!sample&&!!car&&dist(sample,car)>.79&&!r?.end
    if(sample&&copy.root.visible){
      copy.root.position.set(sample.x,sample.y+.084,sample.z)
      copy.root.rotation.set(-sample.tilt,PI-sample.yaw,0,'YXZ')
    }
    for(const id of ['island','garage'] as const){
      const line=this.lines[id]
      line.root.visible=r?.mode===id&&!r.end
      if(line.root.visible)line.update(r!.index,time)
    }
  }
}
