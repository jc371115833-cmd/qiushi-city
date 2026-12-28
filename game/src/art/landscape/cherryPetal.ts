import * as T from 'three'
import {clamp,sin,TAU} from '../../math'

// A cupped, notched petal. X and Z span the petal, the keel lies below the rim.
function cutPetal(){
  const g=new T.BufferGeometry()
  const p=[0,0,0, 0,.063,-.55, -.273,.113,-.113, -.326,.157,.202, -.222,.165,.415,
    -.087,.143,.45, 0,.11,.342, .094,.134,.454, .243,.154,.371, .33,.14,.161, .252,.087,-.119]
  const indices:number[]=[]
  for(let i=1;i<=10;i++)indices.push(0,i,i%10+1)
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
export const petalGeometry=cutPetal()

// The right palm's inward normal (+X) faces upward in the catch pose.
// Let one intact flower flutter down to the hand, independent of the frame rate.
export function catchFlower(){
  const root=new T.Group()
  const petal=new T.MeshLambertMaterial({color:'#ffb1c8',emissive:'#6b2a38',side:T.DoubleSide})
  const pollen=new T.Mesh(new T.SphereGeometry(.0057,8,5),new T.MeshLambertMaterial({color:'#ffbd40',emissive:'#9f5204'}))
  root.add(pollen)
  for(let i=0;i<5;i++){
    const leaf=new T.Mesh(petalGeometry,petal)
    const angle=TAU*i/5
    leaf.rotation.y=angle
    leaf.position.set(Math.sin(angle)*.013,0,Math.cos(angle)*.013)
    leaf.scale.set(.031,.024,.024)
    root.add(leaf)
  }
  const drift=new T.Group()
  drift.add(root);drift.rotation.z=-Math.PI/2
  let start=0
  return (hand:T.Bone|null,time:number)=>{
    if(!hand){if(drift.parent)drift.removeFromParent();return}
    if(drift.parent!==hand){hand.add(drift);start=time}
    const t=clamp((time-start)/1.42),air=1-t
    drift.position.set(.029+air*(.719+.139*air),-.065+air*.107*sin(t*13),.006+air*.177*sin(t*8))
    root.rotation.set(air*sin(t*15)*.438,t*5.843,air*.514*sin(t*19))
  }
}
