import * as T from 'three'
import {Batch,sides,shade,black,trim} from '../../../../../engine/vehicles/vehiclesGeometry'
import type {Clothes} from '../../../../../engine/avatar/sculpt/peopleClothes'
import {clamp} from '../../math'
import {isCycle,isCart} from '../../client/driverView'
import {vehicleSpecs,type RideKind} from '../../simulation/vehicleSpecs'

const cloth=new T.MeshStandardMaterial({roughness:.79,metalness:.03,vertexColors:true})
const forward=new T.Vector3(0,0,1)
const elbow=new T.Vector3(),wrist=new T.Vector3()
const pivot=new T.Quaternion(),rotation=new T.Euler()
const knuckle=0x364353,webbing=0x1e2936

// The grip runs along X. Each finger folds over the front and underneath
// it. The same grasp can be rotated onto a tangent of the steering rim.
function glove(s:number,kit:Clothes){
  const b=new Batch(),skin=kit.skin
  const strap=shade(kit.outer,.53)
  b.loft([[-.098,.019,.037,.028,s*.012],[-.066,.023,.041,.031,s*.009],
    [-.021,.026,.053,.032],[-.002,.031,.052,.026],[.017,.033,.045,.018]],webbing,.74,20)
  for(let i=0;i<4;i++){
    const x=s*(i-1.5)*.022,size=i===3?.0095:.0114
    const d=i===3?.033:i===1?.041:.0385
    const k=i===3?.004:0
    b.oval([x,.044-k,-.001],[size,.013,.022],knuckle)
    b.path([[x,.035-k,-.004],[x,.036-k,.016],[x,.027-k,d-.006],[x,.013-k,d]],size,webbing,10)
    b.path([[x,.014-k,d],[x,-.005,d+.001],[x,-.021,d-.006],[x,-.031,.01]],size*.92,skin,10)
    b.oval([x,-.031,.01],[size*.87,.009,.011],shade(skin,.83))
    b.rod([x,.014-k,d+.001],[x,.019-k,d-.0005],size*1.07,trim,10)
  }
  b.path([[-s*.021,.018,-.039],[-s*.044,.004,-.032],[-s*.058,-.009,-.016]],.016,webbing,10)
  b.path([[-s*.058,-.009,-.016],[-s*.059,-.022,.002],[-s*.047,-.026,.021]],.0125,skin,10)
  b.oval([-s*.047,-.026,.021],[.013,.012,.012],skin)
  b.box([s*.006,.052,-.036],[.068,.014,.033],knuckle,.006,[.095,s*.05,0])
  for(let i=0;i<3;i++)b.box([s*(.017-i*.012),.0595,-.036],[.004,.002,.022],i===0?kit.accent:kit.panel,.001,[.06,-s*.46,0])
  b.loft([[-.088,.019,.041,.032,s*.012],[-.069,.024,.044,.033,s*.009]],strap,.82)
  b.box([s*.006,.055,-.079],[.05,.008,.015],black,.003)
  b.box([s*.012,.059,-.079],[.024,.003,.006],kit.accent,.001)
  return new T.Mesh(b.geometry(),cloth)
}
// Local forward is +Z. The cuff stays at the wrist, all length adjustment
// occurs toward the jacket elbow as the two hands move independently.
function sleeve(s:number,kit:Clothes){
  const b=new Batch(),c=kit.outer
  b.loft([[-.404,-.031,.068,.07,.015*s],[-.319,-.015,.072,.069,.01*s],
    [-.236,-.01,.067,.066],[-.192,-.003,.059,.059],[-.172,0,.065,.065],
    [-.132,.002,.058,.06],[-.081,.003,.056,.054],[-.058,0,.054,.05],
    [-.043,0,.058,.051],[-.031,0,.049,.044]],c,.9,20)
  b.loft([[-.055,0,.052,.049],[-.043,0,.055,.049],[-.027,0,.048,.044],
    [-.01,0,.043,.04],[.009,0,.039,.034]],shade(c,.54),.86)
  for(let n=0;n<4;n++)b.ring([0,0,-.03+n*.005],.043-n*.0008,.0013,shade(c,.39),'z',18)
  b.loft([[-.112,.003,.059,.059],[-.095,.003,.058,.057]],kit.panel,.91)
  b.loft([[-.091,.004,.058,.056],[-.086,.004,.057,.055]],kit.accent,.91)
  return new T.Mesh(b.geometry(),cloth)
}

export class DriverHands{
  readonly root=new T.Group()
  private outfit?:Clothes
  private arms:{side:number,hand:T.Mesh,jacket:T.Mesh}[]=[]
  update(kind:RideKind,joint:T.Object3D,person:Clothes){
    if(this.outfit!==person){
      for(const a of this.arms){a.hand.geometry.dispose();a.jacket.geometry.dispose()}
      this.arms=[];this.root.clear();this.outfit=person
      for(const s of sides){
        const hand=glove(s,person),jacket=sleeve(s,person)
        hand.name=s>0?'左手':'右手'
        this.root.add(hand,jacket)
        this.arms.push({side:s,hand,jacket})
      }
    }
    const [x,y,z]=vehicleSpecs[kind].seat,cycle=isCycle(kind)
    for(const {side:s,hand,jacket} of this.arms){
      if(cycle){
        const bike=kind==='bike'
        hand.position.set((bike?.251:.262)*s,bike?1.077:1.018,bike?-.147:-.117)
        hand.position.applyQuaternion(joint.quaternion).add(joint.position)
        hand.quaternion.setFromEuler(rotation.set(0,s*(bike?.342:.378),s*.031,'YXZ'))
        hand.quaternion.premultiply(joint.quaternion)
      }else{
        const column=joint.parent!,a=1.285
        // Feed the rim through the palms for tight turns. The hands never
        // cross even when the wheel turns by more than a quarter turn.
        const angle=-s*a+clamp(joint.rotation.z,-.69,.69)
        hand.position.set(0,isCart(kind)?.164:.166,0)
        pivot.setFromEuler(rotation.set(0,0,angle))
        hand.quaternion.copy(column.quaternion).multiply(pivot)
        hand.position.applyQuaternion(hand.quaternion).add(column.position)
      }
      wrist.set(s*.012,.019,-.092).applyQuaternion(hand.quaternion).add(hand.position)
      elbow.set(x+s*(cycle?.315:.276),y+(cycle?.101:.218),z+.062)
      jacket.position.copy(wrist)
      wrist.sub(elbow)
      jacket.scale.z=clamp((wrist.length()+.085)/.404,.64,1.62)
      jacket.quaternion.setFromUnitVectors(forward,wrist.normalize())
    }
  }
}
