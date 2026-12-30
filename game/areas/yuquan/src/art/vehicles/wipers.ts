import {type RideKind} from '../../simulation/vehicleSpecs'
import {type Rig,trim,black} from '../../../../../engine/vehicles/vehiclesGeometry'
import {cos,TAU} from '../../math'

export type Windshield='coupe'|'van'|'patrol'|'shuttle'
export function glassPosition(kind:Windshield){
  if(kind==='coupe')return {y:.837,z:.968,height:.898,slope:-.917,half:.701}
  if(kind==='van')return {y:1.088,z:1.568,height:.949,slope:-.696,half:.72}
  return {y:1.017,z:kind==='patrol'?1.421:2.381,height:kind==='patrol'?.911:.971,slope:-.259,half:.679}
}
export function hasGlass(k:RideKind):k is Windshield{
  return k==='coupe'||k==='van'||k==='patrol'||k==='shuttle'
}
export const mountLeft=.624,mountRight=-.026
export const rest=.094,sweep=1.417,tip=.634,heel=.083
export function phaseOf(time:number){return time*.69%1}
export function bladeAngle(time:number,raining=true){
  return rest+(raining?sweep*(.5-.5*cos(phaseOf(time)*TAU)):0)
}
export function wiperPair(rig:Rig,k:Windshield){
  const {y,z,slope}=glassPosition(k)
  // The pivots sit on a common glass plane. Rotate each linkage in this
  // frame, including in third person and when looking at moving traffic.
  const mount=rig.joint('windscreen',[0,y,z])
  mount.root.rotation.x=slope
  for(const x of [mountLeft,mountRight]){
    mount.body.rod([x,0,-.014],[x,0,.018],.022,trim,10)
    const arm=mount.joint('wiper',[x,0,.007])
    arm.root.rotation.z=-rest
    const b=arm.body
    b.path([[0,0,.022],[-.118,.018,.025],[-.33,.02,.021],[-.36,0,.012]],.008,black,6)
    b.rod([-heel,0,0],[-tip,0,0],.0104,black,7)
    b.box([-.357,0,0],[.051,.026,.031],trim,.006)
    b.path([[-.158,0,.004],[-.246,0,.013],[-.492,0,.013],[-.558,0,.004]],.004,trim)
  }
}
