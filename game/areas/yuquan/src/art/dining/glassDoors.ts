import * as T from 'three'
import {abs,ease,PI,smooth} from '../../math'
import {doorHalf,yBase,yDeck,yLocal} from '../../world/dining/yishan'
import {DEPTH,interior,westDoor} from '../../world/dining/dining'
import {abovePad} from '../../world/grades'
import {Geo} from '../core/mesh'
import type {Visitor} from '../core/doorStrips'

type Entry=(p:Visitor)=>{u:number,d:number,height:number}
function hinge(entry:Entry,level:number,half:number){
  let side=1,angle=0
  return (dt:number,actor?:Visitor)=>{
    const {d,u,height}=actor?entry(actor):{d:10,u:0,height:0}
    const near=!!actor&&abs(height-level)<2.563
    const target=near?smooth((4.78-abs(d))*.529)*smooth(half+1.927-abs(u)):0
    // Remember which way the pair opened until both leaves have returned.
    // Walking through the threshold must not reverse a hinge mid-swing.
    if(target>0&&angle<.045)side=d<0?-1:1
    angle=ease(angle,target,target>angle?12.307:3.452,dt)
    if(near&&abs(d)<1.46&&abs(u)<half+.071)angle=1
    if(angle<.001)angle=0
    return side*angle*PI*.51
  }
}

const westHalf=(westDoor[1]-westDoor[0])/2
export const doorSwing=(level:number)=>hinge(p=>({...yLocal(p),height:p.y-yBase}),level,doorHalf)
export const westSwing=()=>hinge(p=>{
  const {u,d}=interior(p.x,p.z)
  return {u:DEPTH*.5-d,d:u,height:abovePad(p)}
},0,westHalf)

// One pair per storey. Each set hangs in its own façade coordinate system.
export function glassDoors(root:T.Group,metal:T.Material,glass:T.Material,west=false){
  const edge=new Geo(),pane=new Geo(),w=(west?westHalf:doorHalf)-.041,h=west?2.796:3.131
  const rim=west?'#33393c':'#b9c7c7',handle=west?'#b6ad96':'#b3925a'
  pane.box(w*.5,h*.5,0,w-.023,h-.052,.017,'#9caeaf')
  for(const x of [.022,w-.019])edge.box(x,h*.5,0,.044,h,.052,rim)
  for(const y of [.054,h-.052])edge.box(w*.5,y,0,w,.103,.079,west?rim:'#a9afab')
  edge.box(w*.5,.121,0,w,.19,.063,west?rim:'#8f9da3')
  edge.box(w*.5,1.112,0,w,west?.066:.094,.04,west?'#ae8950':'#c29944')
  for(const z of [-1,1]){
    edge.pole(w-.115,.904,z*.104,.018,.018,.686,handle,7)
    for(const y of [.927,1.565])edge.box(w-.115,y,z*.062,.032,.036,.098,'#ad9262')
  }
  for(const y of [.192,h-.332])edge.box(.033,y,0,.086,.212,.101,'#777f81')
  const closers=west?[westSwing()]:[doorSwing(0),doorSwing(yDeck)],prev=[NaN,NaN]
  const frame=new T.InstancedMesh(edge.geometry(),metal,closers.length*2)
  const windows=new T.InstancedMesh(pane.geometry(),glass,closers.length*2)
  frame.receiveShadow=true
  const meshes=[frame,windows],m=new T.Matrix4()
  for(const mesh of meshes){
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,4.12,0),5.34)
    root.add(mesh)
  }
  return (dt:number,visitor?:Visitor)=>{
    let changed=false
    for(let i=0;i<closers.length;i++){
      const swing=closers[i](dt,visitor)
      if(prev[i]===swing)continue
      prev[i]=swing;changed=true
      for(let j=0;j<2;j++){
        const side=j?1:-1
        m.makeRotationY((j?PI:0)+side*swing).setPosition(side*w,.108+i*yDeck,.015)
        for(const mesh of meshes)mesh.setMatrixAt(2*i+j,m)
      }
    }
    if(changed)for(const mesh of meshes)mesh.instanceMatrix.needsUpdate=true
  }
}
