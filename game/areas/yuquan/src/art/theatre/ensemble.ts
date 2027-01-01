import * as T from 'three'
import {PI,TAU,abs,clamp,max,min,sin,cos} from '../../math'
import {stageY} from '../../world/buildings/theatre'
import type {PlayerVisual} from '../people/playerVisual'
import {createPerson} from '../people/people'
import {Geo,flatMat,shadow} from '../core/mesh'
import {amps,drums,guitar} from './backline'
import type {TheatreFinish} from './theatreFinish'
import type {Encore} from '../../activities/concert/encore'

const vector=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
function hand(spine:T.Object3D,k:number){
  const id=k===-1?'.R':'.L'
  const arm=spine.getObjectByName('UpperArm'+id)!,elbow=arm.getObjectByName('Forearm'+id)!,wrist=elbow.getObjectByName('Hand'+id)!
  const a=elbow.position.length(),b=wrist.position.length()
  const first=elbow.position.clone().normalize(),second=wrist.position.clone().normalize()
  const reach=vector(),pole=vector(),joint=vector(),aim=vector(),unwind=new T.Quaternion()
  const fingers=wrist.getObjectByName('Fingers'+id)
  // Two-segment IK in the chest's coordinate system. The elbow pole sits
  // outside the ribs. Never stretch the skeleton to fake a longer reach.
  return (target:T.Vector3,grip:T.Vector3)=>{
    reach.copy(target).sub(arm.position)
    const d=clamp(reach.length(),abs(a-b)+.012,a+b-.004)
    reach.normalize()
    const along=(a*a-b*b+d*d)/(2*d)
    pole.set(.657*k,-.887,-.493)
    pole.addScaledVector(reach,-pole.dot(reach)).normalize()
    joint.copy(reach).multiplyScalar(along).addScaledVector(pole,Math.sqrt(max(0,a*a-along*along)))
    arm.quaternion.setFromUnitVectors(first,aim.copy(joint).normalize())
    unwind.copy(arm.quaternion).invert()
    aim.copy(reach).multiplyScalar(d).sub(joint).normalize().applyQuaternion(unwind)
    elbow.quaternion.setFromUnitVectors(second,aim)
    unwind.multiplyQuaternions(arm.quaternion,elbow.quaternion).invert()
    wrist.quaternion.setFromUnitVectors(aim.set(0,-1,0),grip.normalize().applyQuaternion(unwind))
    if(fingers)fingers.rotation.z=-k*.987
  }
}
function skin(f:TheatreFinish){
  const m=flatMat({fog:false})
  m.onBeforeCompile=s=>{
    s.uniforms.lightInk=f.tint;s.uniforms.lightCue=f.clock
    s.fragmentShader='uniform vec3 lightInk;uniform vec4 lightCue;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=pow(1.0-clamp(normal.z,.0,1.),2.);
      vec3 fill=vec3(.917,.81,.714)*(.81+.37*normal.y-.19*normal.x)+
        lightInk*(.2+rim*(1.59+lightCue.y*.79));
      outgoingLight=(outgoingLight*.14+diffuseColor.rgb*fill);
      #include <opaque_fragment>
    `)
  }
  return m
}
function musician(slot:'bass'|'lead'|'drums',cloth:T.Material,avatar:PlayerVisual){
  const percussion=slot==='drums',bass=slot==='bass',hero=slot==='lead'
  const person=hero?avatar.create():createPerson(bass?4:8)
  const root=person.root
  const {body}=person
  body.castShadow=false;body.receiveShadow=false;body.material=cloth
  const {spine:chest,head,straps:pack}=person.controls
  const right=hand(chest,-1),left=hand(chest,1)
  const target=vector(),grip=vector(),temp=vector(),tip=vector(),axis=vector(0,1,0)
  const instrument=percussion?null:guitar(bass)
  const sticks:T.Mesh[]=[]
  let strap:ReturnType<Geo['mesh']>|undefined
  if(instrument){
    chest.add(instrument)
    const band=new Geo()
    band.quad([-.295,-.059,.244],[-.237,-.064,.241],[.184,.523,.133],[.126,.523,.142],'#412535')
    band.quad([.126,.523,.142],[.184,.523,.133],[.177,.507,-.15],[.103,.507,-.156],'#412535')
    strap=band.mesh(flatMat({side:T.DoubleSide}),false,false)
    chest.add(strap)
  }else{
    for(let i=0;i<2;i++){
      const wood=new Geo()
      wood.pole(0,-.08,0,.009,.006,.414,'#efbd7f',7)
      wood.pole(0,.329,0,.009,.009,.019,'#ffe1ab',7)
      const stick=wood.mesh(flatMat(),false,false)
      chest.add(stick);sticks.push(stick)
    }
  }
  const pad=shadow(percussion?1.721:1.197,percussion?1.27:.832)
  pad.position.set(0,percussion?-.308:.017,0);root.add(pad)
  function pose(t:number,spark:number,trill:number){
    const beat=t*2,cycle=beat*TAU
    const lift=.5-.5*cos(cycle),energy=.47+.53*spark
    person.pose(percussion?'bench':'idle',t)
    pack.scale.setScalar(.001)
    chest.rotation.x+=.057+(.032+spark*.045)*cos(cycle)
    chest.rotation.z+=sin(t*PI)*(bass?-.092:.073)*energy
    head.rotation.x+=.067+.095*energy*cos(cycle-.502)
    head.rotation.y+=.137*sin(t*1.637)+(bass?-.236:.06)
    if(instrument){
      instrument.position.set(-.061,.024+.013*lift,.257)
      instrument.rotation.z=(bass?.381:.26)+.042*sin(t*PI)+.149*trill
      instrument.rotation.x=-.098
      instrument.updateMatrix()
      const reach=(bass?.582:.456)+.096*sin(Math.floor(beat)*1.473)+.013*cos(cycle)
      target.set(reach,-.033,.051).applyMatrix4(instrument.matrix)
      left(target,grip.set(-.152,.88,.423))
      const stroke=bass?.037:.121
      target.set(-.006,.064+stroke*cos(cycle*2)*energy,.115).applyMatrix4(instrument.matrix)
      right(target,grip.set(.087,-.637,-.726))
    }else{
      for(const [i,sign] of [-1,1].entries()){
        const a=cycle*(i?1:2)
        const raised=.5-.5*cos(a)
        const crash=i&&Math.round(beat)%8===0,hat=!i&&Math.round(beat*2)%4!==2
        // Express the actual contact point (on the kit, not the wrist)
        // in chest space before solving either arm.
        if(crash)tip.set(.521,1.481,.466)
        else if(hat)tip.set(-.479,1.271,.09)
        else tip.set(sign*.172,1.169,i?.499:.471)
        tip.y+=raised*(.334+.119*trill)
        chest.worldToLocal(root.localToWorld(tip))
        temp.set(crash?.693:hat?-.612:-sign*.569,-.32+.766*raised,hat?.237:.727).normalize()
        target.copy(tip).addScaledVector(temp,-.339)
        const stick=sticks[i]
        stick.position.copy(target)
        stick.quaternion.setFromUnitVectors(axis,temp)
        ;(i?left:right)(target,grip.set(-.42*sign,-.518,.311))
      }
    }
    person.syncModel?.()
  }
  return {root,body,pose,dispose(){
    person.dispose()
    // The shadow material and cloth belong to the stage. Only these props
    // and the contact plane are rebuilt when the lead returns.
    pad.geometry.dispose()
    for(const part of [instrument,strap,...sticks]){
      if(!part)continue
      part.geometry.dispose()
      for(const material of [part.material].flat())material.dispose()
    }
  }}
}

export function ensemble(f:TheatreFinish,avatar:PlayerVisual){
  const root=new T.Group(),rig=drums(),textile=skin(f)
  root.name='永谦 · 返场'
  root.position.y=stageY+.012
  root.add(amps(),rig.root)
  rig.root.position.set(.423,.318,-59.94)
  const riser=new Geo()
  riser.box(.423,.159,-59.63,2.577,.318,2.165,'#231f2b')
  riser.box(.423,.294,-59.63,2.608,.046,2.191,'#6d6b77')
  root.add(riser.mesh(textile,false,false))
  let star:ReturnType<typeof musician>|undefined,revision=-1
  const bass=musician('bass',textile,avatar),kit=musician('drums',textile,avatar)
  bass.root.position.set(-2.129,0,-57.91);bass.root.rotation.y=.302
  kit.root.position.set(.423,.318+.488-.78,-59.94)
  kit.body.scale.set(1,1,1)
  root.add(kit.root,bass.root)
  function finish(){
    if(!star)return
    star.root.removeFromParent()
    star.dispose()
    star=undefined
  }
  const tick=(run:Encore)=>{
    const t=run.time
    if(!star||revision!==avatar.revision){
      finish()
      star=musician('lead',textile,avatar)
      star.root.position.set(.574,0,-56.893)
      root.add(star.root)
      revision=avatar.revision
    }
    const cue=(k:number)=>Math.exp(-max(0,t-run.pulse[k])*5.66)
    const spice=min(1,cue(0)+cue(1))
    const forte=t>=20&&t<36||t>=44&&t<56
    star.root.rotation.y=-.226+.192*sin(t*.874)
    const drive=run.state==='ready'?.07:forte?.94:run.intensity*.69
    star.pose(t,drive,spice);bass.pose(t,drive,t>=36&&t<44?.991:cue(0));kit.pose(t,drive,spice)
    for(const [i,c] of rig.plates.entries())c.rotation.set(.127+sin(t*TAU*5+i)*(.026+spice*.117),0,(i===1?-.103:.166)+.036*cos(t*TAU*6))
  }
  return {root,tick,finish}
}
