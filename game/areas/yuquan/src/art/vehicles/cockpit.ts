import * as T from 'three'
import {type Game} from '../../game'
import {type City} from '../city'
import type {RideKind} from '../../simulation/vehicleSpecs'
import type {Vehicle} from './vehicles'
import type {Person} from '../people/people'
import {isCycle} from '../../client/driverView'
import {makeTrim} from './driverTrim'
import {Dials} from './dials'
import {DriverHands} from './driverHands'
import {RearView} from './rearView'

// Reuse the posed skeleton, including pedal IK, foot placement and board
// tricks. Filter the index only. A first-person head would clip the lens.
const lower=new WeakMap<T.BufferGeometry,T.BufferGeometry>()
function legs(body:T.SkinnedMesh){
  const full=body.geometry
  let part=lower.get(full)
  if(!part){
    part=new T.BufferGeometry()
    for(const [key,attr] of Object.entries(full.attributes))part.setAttribute(key,attr)
    const ids=full.index!.array,keep:number[]=[]
    const {position,skinIndex}=full.attributes
    const leg=body.skeleton.bones.map(v=>/^(Thigh|Shin|Foot)/.test(v.name))
    for(let i=0;i<ids.length;i+=3){
      const k=ids[i]
      if(position.getY(k)<1.075&&leg[skinIndex.getX(k)])keep.push(k,ids[i+1],ids[i+2])
    }
    part.setIndex(keep)
    part.boundingSphere=full.boundingSphere
    lower.set(full,part)
  }
  return part
}

export class Cockpit{
  private trims=new Map<RideKind,ReturnType<typeof makeTrim>>()
  private active?:Vehicle
  private live?:ReturnType<typeof makeTrim>
  private joint?:T.Object3D
  private driver?:Person
  private whole?:T.BufferGeometry
  private glass:T.Object3D[]=[]
  private dials?:Dials
  private hands=new DriverHands()
  readonly rear=new RearView()
  leave(){
    if(!this.active)return
    if(this.driver&&this.whole){
      this.driver.body.geometry=this.whole
      this.driver.setCockpit?.(false)
    }
    for(const m of this.glass)m.visible=true
    this.glass=[]
    this.live?.fixed.removeFromParent()
    this.live?.moving.removeFromParent()
    this.hands.root.removeFromParent()
    this.driver=undefined;this.whole=undefined;this.active=undefined
    this.live=undefined;this.joint=undefined
  }
  update(v:Vehicle,hero:Person,g:Game,time:number){
    const kind=g.p.ride!.kind
    if(this.active!==v||this.driver!==hero){
      this.leave()
      this.active=v
      this.glass=v.root.getObjectsByProperty('name','glass')
      for(const m of this.glass)m.visible=false
      this.driver=hero
      this.whole=hero.body.geometry
      hero.body.geometry=legs(hero.body)
      hero.setCockpit?.(true)
      if(kind!=='board'){
        this.dials??=new Dials()
        this.joint=v.root.getObjectByName(isCycle(kind)?'steer':'wheel')!
        if(!this.trims.has(kind))this.trims.set(kind,makeTrim(kind,this.dials,this.rear))
        this.live=this.trims.get(kind)!
        v.root.add(this.live.fixed,this.hands.root)
        this.joint.add(this.live.moving)
      }
    }
    if(kind==='board')return
    const hour=g.overrideHour??g.hour
    this.live?.glass?.update(g.options.weather==='rain',time,hour<6||hour>=19)
    this.hands.update(kind,this.joint!,hero.clothing)
    this.dials!.update(g,time,!isCycle(kind))
  }
  reflect(city:City,g:Game,time:number,fps:number,busy:boolean){
    if(this.active&&g.p.ride&&g.p.ride.kind!=='board'&&g.p.ride.kind!=='bike')
      this.rear.draw(city,g,this.active.root,time,fps,busy)
  }
}
