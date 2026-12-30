import * as T from 'three'
import type {FlightPlayer,FlightSuit} from './flightSuit'

const up=new T.Vector3(0,1,0)
const {smoothstep,lerp}=T.MathUtils
const visorCut=.775,revealCut=.94

// The normal follow rig runs first, including collision and input updates.
// Cut back to its live pose on completion or interruption. A cross-fade of
// camera positions from the front to the back would go through the pilot.
export class AssemblyCamera {
  private readonly focus=new T.Vector3()
  private readonly offset=new T.Vector3()
  private readonly rotation=new T.Matrix4()
  constructor(private readonly core?:T.Object3D){}

  update(camera:T.Camera,p:Pick<FlightPlayer,'x'|'y'|'z'|'yaw'>,
    suit:Pick<FlightSuit,'phase'|'progress'>,hide:boolean,scale=1){
    const t=suit.progress
    if(hide||suit.phase!=='equip'||t>=1)return
    const {focus,offset}=this
    const yaw=Math.PI-p.yaw
    // Dimensions are in metres at the plane of focus. Frame the wider of
    // the two constraints on the actual lens, including portrait phones.
    let width:number,height:number,angle:number,pitch:number
    if(t<visorCut){
      // One arc around the tapping arm. Ease past the shoulder, then
      // follow the wave down the gauntlet and out to both boots.
      const tap=smoothstep(t,0,.2)
      const back=smoothstep(t,.26,.49)
      const arm=smoothstep(t,.44,.59)
      const legs=smoothstep(t,.5,.715)
      angle=-.22-.20*smoothstep(t,0,.29)-1.44*back+1.75*smoothstep(t,.49,visorCut)
      pitch=.055+.08*back-.19*legs
      focus.set(-.07*back*(1-legs),1.29+.065*tap-.20*arm-.32*legs,.115-.18*back+.065*arm)
      if(this.core&&back<1){
        // Track the actual contact point, retaining headroom for taller
        // pilots as well as shorter rigs with a lower chest socket.
        this.core.getWorldPosition(offset)
        offset.x-=p.x
        offset.y-=p.y+.04
        offset.z-=p.z
        offset.divideScalar(scale).applyAxisAngle(up,-yaw)
        offset.y-=1.35
        offset.z-=.18
        focus.addScaledVector(offset.clampLength(0,.085),.65*(1-back))
      }
      width=1.14-.14*tap+.22*arm+.56*legs
      height=1.74-.28*tap+.1*back+.39*arm+.69*legs
    }else if(t<revealCut){
      // Match the frontal angle on the cut to the closing helmet.
      const k=smoothstep(t,visorCut,revealCut)
      focus.set(0,1.64+.085*k,.065)
      angle=lerp(-.11,.13,k)
      pitch=lerp(-.08,.01,k)
      width=lerp(.76,.53,k)
      height=lerp(.98,.72,k)
    }else{
      // Low three-quarter full length reveal, leaving room for both boots.
      const k=smoothstep(t,revealCut,1)
      focus.set(0,.835,0)
      angle=lerp(.34,.39,k)
      pitch=-.08
      width=1.64
      height=2.58+.09*k
    }
    focus.multiplyScalar(scale).applyAxisAngle(up,yaw)
    focus.x+=p.x
    focus.y+=p.y+.04
    focus.z+=p.z
    const lens=camera.projectionMatrix.elements
    const distance=Math.max(.34,width*lens[0]/2,height*lens[5]/2)*Math.max(.9,scale)
    offset.set(Math.sin(yaw+angle),pitch,Math.cos(yaw+angle)).setLength(distance)
    camera.position.copy(focus).add(offset)
    this.rotation.lookAt(camera.position,focus,up)
    camera.quaternion.setFromRotationMatrix(this.rotation)
  }
}
