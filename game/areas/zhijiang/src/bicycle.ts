import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const up=new T.Vector3(0,1,0),pi=Math.PI
const tire='#202932',mint='#139f8a',metal='#c1c9c7',gold='#c88431'
const radius=.347,wheelBase=1.1,front=wheelBase/2

// +Z is the rider's forward direction. The crank and handlebars use the
// same two pivots as the foot and wrist targets in cycling.js.
export function makeBicycle(){
  const parts:T.BufferGeometry[]=[]
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  function paint(geo:T.BufferGeometry,color:string){
    const colors=[],tone=new T.Color(color)
    for(let i=0;i<geo.attributes.position.count;i++)colors.push(tone.r,tone.g,tone.b)
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    parts.push(geo)
  }
  function tube(a:number[],b:number[],r:number,color:string){
    const v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const g=new T.CylinderGeometry(r,r,v.length(),8)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,v.normalize()))
    paint(g.translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),color)
  }
  function mesh(){
    const obj=new T.Mesh(mergeGeometries(parts.splice(0)),mat)
    obj.castShadow=true
    return obj
  }
  paint(new T.TorusGeometry(.318,.029,7,32).rotateY(pi/2),tire)
  paint(new T.TorusGeometry(.283,.013,5,32).rotateY(pi/2),metal)
  for(let i=0;i<16;i++)tube([i%2?.027:-.027,0,0],[0,.28*Math.cos(i*pi/8),.28*Math.sin(i*pi/8)],.0038,metal)
  tube([-.072,0,0],[.072,0,0],.025,tire)
  paint(new T.BoxGeometry(.017,.053,.091).translate(0,-.224,0),gold)
  const backWheel=mesh(),frontWheel=backWheel.clone()
  backWheel.position.set(0,radius,-front)
  frontWheel.position.set(0,radius,0)

  for(const s of [-1,1]){
    tube([s*.065,.347,-.55],[s*.065,.75,-.23],.017,mint)
    tube([s*.065,.347,-.55],[s*.065,.325,-.084],.018,mint)
    tube([-.082,.325+s*.09,-.084],[-.082,.347+s*.045,-.55],.008,tire)
    tube([s*.08,.35,-.55],[s*.08,.746,-.63],.009,metal)
    tube([s*.08,.746,-.48],[s*.05,.73,-.22],.009,metal)
  }
  tube([0,.325,-.084],[0,.88,-.252],.03,mint)
  tube([0,.325,-.084],[0,.72,.405],.046,mint)
  tube([0,.72,-.207],[0,.83,.37],.031,mint)
  tube([0,.655,.42],[0,.86,.36],.038,mint)
  paint(new T.BoxGeometry(.21,.065,.267).translate(0,.904,-.253),tire)
  paint(new T.BoxGeometry(.2,.031,.367).translate(0,.749,-.57),metal)
  paint(new T.BoxGeometry(.076,.047,.025).translate(0,.742,-.757),'#d23a24')
  const frame=mesh()

  // Steer the fork, lamp, basket and grips together about the contact point.
  for(const s of [-1,1]){
    tube([s*.06,radius,0],[s*.06,.87,-.197],.018,mint)
    tube([s*.14,1.115,-.19],[s*.35,1.115,-.212],.026,tire)
    tube([s*.16,1.09,-.185],[s*.31,1.09,-.14],.009,metal)
    tube([s*.17,1.09,-.185],[s*.18,.85,-.128],.005,tire)
    tube([s*.18,.85,-.128],[0,.704,-.117],.005,tire)
    for(const t of [-1,1])tube([s*.13,.793,t*.083],[s*.175,.973,t*.121],.009,gold)
    for(const y of [.864,.97]){
      const w=y>.9?.175:.15,d=y>.9?.121:.103
      tube([s*w,y,d],[s*w,y,-d],.009,gold)
      tube([-w,y,s*d],[w,y,s*d],.009,gold)
    }
  }
  tube([0,.755,-.162],[0,1.11,-.24],.026,metal)
  tube([-.28,1.115,-.19],[.28,1.115,-.19],.019,metal)
  paint(new T.BoxGeometry(.28,.023,.201).translate(0,.795,0),gold)
  tube([0,.73,-.052],[0,.73,.072],.056,tire)
  tube([0,.73,.072],[0,.73,.085],.049,'#fff4be')
  const fork=mesh();fork.position.z=front;fork.add(frontWheel)

  paint(new T.TorusGeometry(.09,.014,6,20).rotateY(pi/2).translate(-.082,0,0),metal)
  tube([-.119,0,0],[.119,0,0],.024,tire)
  for(const s of [-1,1]){
    tube([s*.11,0,0],[s*.11,-s*.172,0],.016,metal)
    tube([s*.11,-s*.172,0],[s*.168,-s*.172,0],.011,tire)
  }
  const crank=mesh();crank.position.set(0,.325,-.084)
  paint(new T.BoxGeometry(.125,.028,.101),tire)
  paint(new T.BoxGeometry(.092,.017,.105),gold)
  const pedal=mesh(),pedals=[pedal,pedal.clone()]
  pedals.forEach((p,i)=>p.position.set((i?1:-1)*.163,(i?-1:1)*.172,0))
  crank.add(...pedals)

  // The campus has many parked cycles. Bake the resting pose into one
  // shared mesh and reserve the articulated model for the current rider.
  const root=new T.Group()
  root.add(frame,fork,backWheel,crank)
  root.updateMatrixWorld(true)
  root.traverse(o=>{
    if(o instanceof T.Mesh)parts.push(o.geometry.clone().applyMatrix4(o.matrixWorld))
  })
  const parked=mesh()
  function pose(distance:number,steer:number){
    const phase=distance*1.83
    fork.rotation.y=steer
    frontWheel.rotation.x=backWheel.rotation.x=distance/radius
    crank.rotation.x=phase
    for(const p of pedals)p.rotation.x=-phase
    return phase
  }
  return {root,parked,pose}
}
