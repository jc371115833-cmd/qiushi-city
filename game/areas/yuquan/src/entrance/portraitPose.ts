import * as T from 'three'
import type { LimbControls, PoseControls } from '../../../../engine/avatar/pose'

const v = (x:number, y:number, z:number) => new T.Vector3(x,y,z)
const down = v(0,-1,0)

// Both targets are relative to the limb root. Resolve the bend in the
// plane through the pole without stretching either bone.
function jointDirections(ray:T.Vector3,pole:T.Vector3,a:number,b:number,slack:number){
  const d=T.MathUtils.clamp(ray.length(),Math.abs(a-b)+slack,a+b-slack)
  ray.normalize()
  const along=(a*a-b*b+d*d)/(2*d)
  const offset=pole.addScaledVector(ray,-pole.dot(ray)).normalize()
  const joint=ray.clone().multiplyScalar(along).addScaledVector(offset,Math.sqrt(Math.max(0,a*a-along*along)))
  const bend=ray.multiplyScalar(d).sub(joint).normalize()
  return [joint.normalize(),bend]
}

// Studio only. In the campuses the gameplay clips own the hand sockets.
function reach(limb:LimbControls, at:T.Vector3, pole:T.Vector3, fingers:T.Vector3, twist:number, curl:number){
  const { arm, elbow, wrist }=limb
  const [upper,bend]=jointDirections(at.sub(arm.position),pole,elbow.position.length(),wrist.position.length(),.002)
  // Parallel transport the sleeve down the arm. Basing the shoulder on
  // the elbow plane flips the deltoid when reaching across the chest.
  arm.quaternion.setFromUnitVectors(down,upper)
  const lower=new T.Quaternion().setFromUnitVectors(down,bend)
  elbow.quaternion.copy(arm.quaternion).invert().multiply(lower)
  const palm=new T.Quaternion().setFromUnitVectors(down,fingers.normalize())
  wrist.quaternion.copy(lower).invert().multiply(palm)
  wrist.rotateY(twist)
  limb.fingers.rotation.z=curl
}

// Move weight toward the supporting foot and let the free knee turn
// outward. Solve in pelvis space, keeping the ankle height and sole flat
// even on the shorter builds with less reach.
function settle(rig:PoseControls,man:boolean){
  const {hips}=rig
  const support=man?1:-1
  const toPelvis=hips.quaternion.clone().invert()
  hips.position.x=support*(man ? .035 : .028)
  hips.position.z=.007
  for(const side of [-1,1]){
    const planted=side===support
    const {thigh,knee,ankle}=side<0?rig.right:rig.left
    const length=knee.position.length(),shin=ankle.position.length()
    const x=man ? (planted ? .127 : .138) : (planted ? .099 : .089)
    const z=planted ? .101 : -.048
    // Shoe heels include a small amount of shin weight on short builds.
    const sole=.085+Math.max(0,.427-shin)*(planted ? .063 : .034)
    const target=v(side*x,sole,z).sub(hips.position).applyQuaternion(toPelvis).sub(thigh.position)
    const pole=v(side*(planted ? .078 : man ? .29 : .119),0,1).applyQuaternion(toPelvis)
    const [upper,bend]=jointDirections(target,pole,length,shin,.0001)
    thigh.quaternion.setFromUnitVectors(knee.position.clone().normalize(),upper)
    const lower=new T.Quaternion().setFromUnitVectors(ankle.position.clone().normalize(),bend)
    knee.quaternion.copy(thigh.quaternion).invert().multiply(lower)
    ankle.quaternion.copy(lower).invert().multiply(toPelvis)
    ankle.rotateY(side*(planted ? .063 : man ? .25 : .156))
  }
}

function journal(parent:T.Bone,y:number){
  const book=new T.Group()
  book.name='青绿手记'
  parent.add(book)
  const block=(w:number,h:number,d:number,x:number,dy:number,z:number,color:number)=>{
    const part=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.85}))
    part.position.set(x,dy,z)
    part.castShadow=part.receiveShadow=true
    book.add(part)
  }
  block(.154,.22,.019,0,0,0,0xffefd3)
  for(const side of [-1,1])block(.16,.225,.003,0,0,side*.011,0x758976)
  block(.007,.225,.025,-.079,0,0,0x76846b)
  block(.0016,.224,.001,-.069,0,.0125,0xb6bda3)
  block(.006,.023,.001,.038,-.119,.002,0xba7542)
  for(const z of [-.0065,-.003,.0015,.005])block(.1547,.2207,.0005,0,0,z,0xe3cda8)
  // Two gold-stamped ginkgo leaves and a fine rule, modelled directly on
  // the book so the imprint sits on the cover during a full revolution.
  const gold=0xffdfa2
  for(const side of [-1,1]){
    block(.124,.0011,.0004,.005,side*.1,.0127,gold)
    block(.0011,.201,.0004,.005+side*.062,0,.0127,gold)
  }
  const leaf=new T.Shape()
  leaf.moveTo(0,0)
  leaf.bezierCurveTo(-.002,.009,-.013,.012,-.021,.014)
  leaf.quadraticCurveTo(-.014,.027,-.004,.026)
  leaf.lineTo(0,.018)
  leaf.lineTo(.002,.026)
  leaf.quadraticCurveTo(.015,.027,.022,.015)
  leaf.bezierCurveTo(.01,.01,.005,.01,0,0)
  for(const side of [-1,1]){
    const stamp=new T.Mesh(new T.ShapeGeometry(leaf),new T.MeshStandardMaterial({color:gold,roughness:.43,metalness:.2}))
    stamp.position.set(.005+side*.002,.043,.013)
    stamp.rotation.z=side*.81
    if(side===1)stamp.scale.setScalar(.77)
    book.add(stamp)
  }
  block(.0017,.017,.0004,.005,.035,.0128,gold)
  block(.036,.0012,.0004,.005,.018,.0128,gold)
  book.position.set(-.004,y,.123)
  book.rotation.set(-.016,.16,-.301)
  return ()=>{
    book.removeFromParent()
    book.children.forEach(o=>{
      if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}
    })
  }
}

export function portraitPose(rig:PoseControls,id:number,natural=false) {
  if(natural){
    settle(rig,id===0)
    const side=id===0?1:-1
    rig.spine.rotation.set(.007,side*.074-rig.hips.rotation.y,side*.008,'ZXY')
    for(const k of [-1,1]) {
      const {arm,elbow,wrist,fingers}=k<0?rig.right:rig.left
      arm.rotation.set(.081+k*side*.052,-.073*k,k*(id===0 ? .103 : .094),'ZXY')
      elbow.rotation.set(-.236-k*side*.046,0,-k*(id===0 ? .045 : .073),'ZXY')
      wrist.rotation.set(.041,.162*k,-k*(id===0 ? .027 : .063),'ZXY')
      fingers.rotation.z=-k*(id===0 ? .183 : .122)
    }
    return undefined
  }
  const offset=rig.left.arm.position.y-.405
  const w=rig.left.arm.position.x
  if(id===0||id===1){
    // Unwind the animated hip/shoulder counter-rotation for a still pose.
    const man=id===0
    const side=man?1:-1
    settle(rig,man)
    rig.spine.rotation.set(.016,side*(man ? .238 : .188)-rig.hips.rotation.y,side*.026,'ZXY')
    const relaxed=man?rig.left:rig.right
    relaxed.arm.rotation.set(.168,-side*.035,side*(man ? .063 : .041),'ZXY')
    relaxed.elbow.rotation.set(-.401,0,-side*(man ? .083 : .11),'ZXY')
    relaxed.wrist.rotation.set(.079,side*.068,-side*.029,'ZXY')
    relaxed.fingers.rotation.z=-side*.287
  }else rig.spine.rotateY([0,0,-.22,.19,.145,-.13][id])
  if(id===1){
    const y=.191+offset
    // The thumb rests on the front of the book. Curve the other fingers
    // around its bound edge rather than aiming them through the cover.
    reach(rig.left,v(-.027,y-.043,.182),v(.249,-1,.222),v(-.96,.16,-.072),-1.51,-.744)
    return journal(rig.spine,y)
  }
  if(id===3){
    reach(rig.right,v(-w-.008,.272+offset,.172),v(-.116,-1,.61),v(.69,.68,-.18),2.02,1.31)
    return undefined
  }
  const side=id===0||id===4?-1:1
  const arm=side>0?rig.left:rig.right
  const pocket=id===0
  if(pocket){
    reach(arm,v(-w+.078,.012,.01),v(-.37,0,-1),v(.58,-.83,-.493),.283,.194)
  }else{
    reach(arm,v(side*(w-.079),-.038+offset*.11,.004),v(side*.31,0,-1),v(-side*.42,-.86,-.67),-side*.38,-.18*side)
  }
  return undefined
}
