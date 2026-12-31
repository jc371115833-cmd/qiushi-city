import * as T from 'three'
import {levelFraction,shedSeconds,type FlightOptions,type FlightPlayer,type FlightSuit} from './flightSuit'
import {AirRecall} from './airRecall'
import {SkyArmor} from './skyArmor'
import {AssemblyCamera} from './assemblyCamera'
import {JetEffects} from './jetEffects'
import {CannonEffects} from './cannonEffects'
import {ImpactEffects} from './impactEffects'
import {MissileEffects} from './missileEffects'
import {CallView} from './callView'

export type FlightFrame={p:FlightPlayer,clock:number,suit:FlightSuit}
const {clamp,damp}=T.MathUtils
const cyan=0x26eaff,white=0xeeffff,amber=0xffc140
const flat=(color:number,opacity=1)=>new T.MeshBasicMaterial({
  color,transparent:opacity<1,opacity,depthWrite:false,side:T.DoubleSide,toneMapped:false
})
function ring(parent:T.Group,r:number,width:number,mat:T.MeshBasicMaterial,arc=Math.PI*2){
  const m=new T.Mesh(new T.RingGeometry(r-width,r,64,1,0,arc),mat)
  parent.add(m)
  return m
}
function beacon(){
  const root=new T.Group(),dial=new T.Group()
  const gold=flat(amber),rim=flat(0x0a3148,.83)
  root.add(dial)
  ring(root,.992,.143,rim)
  ring(root,.934,.023,flat(white))
  ring(root,.772,.014,flat(cyan))
  ring(root,.27,.042,gold)
  ring(root,.24,.24,flat(amber,.26))
  for(let i=0;i<4;i++)ring(dial,1.035,.085,gold,Math.PI*.32).rotation.z=i*Math.PI/2
  const diamond=ring(root,.143,.143,flat(white))
  diamond.scale.set(.73,.73,1)
  return {root,dial}
}

export class FlightView{
  readonly root=new T.Group()
  readonly armor=new SkyArmor()
  private assemblyCamera=new AssemblyCamera(this.armor.core)
  private recall=new AirRecall()
  private jets=new JetEffects()
  private marks=Array.from({length:5},beacon)
  private cannon=new CannonEffects()
  private impacts=new ImpactEffects()
  private missiles=[new MissileEffects(),new MissileEffects()]
  private dispatch=new CallView()
  private shotId=0
  private last=0
  private forward=0
  private shedding=false
  private levelStart=0
  private flightPose?:(remaining:number)=>void
  private muzzle=new T.Vector3()
  private end=new T.Vector3()
  private gun=new T.Vector3()
  private shotAxis=new T.Vector3()
  constructor(private settings?:FlightOptions){
    this.armor.root.add(this.recall.root)
    this.root.add(this.armor.root,this.jets.root,this.cannon.root,this.impacts.root,this.dispatch.root)
    for(const mark of this.marks)this.root.add(mark.root)
    for(const missile of this.missiles)this.root.add(missile.root)
  }
  dispose(){
    this.root.removeFromParent()
    this.jets.dispose()
    this.root.add(this.recall.root)
    this.armor.dispose()
    const materials=new Set<T.Material>()
    const geometries=new Set<T.BufferGeometry>()
    this.root.traverse(node=>{
      if(node instanceof T.InstancedMesh)node.dispose()
      if(node instanceof T.Mesh||node instanceof T.Points||node instanceof T.Line){
        geometries.add(node.geometry)
        for(const m of Array.isArray(node.material)?node.material:[node.material])materials.add(m)
      }
    })
    for(const m of materials)m.dispose()
    for(const geometry of geometries)geometry.dispose()
    this.root.clear()
  }
  private discharge(game:FlightFrame,camera:T.Camera){
    const {suit}=game
    this.shotId=suit.shotId
    const impact=suit.resolveShot(this.muzzle,camera.position,this.gun)
    this.end.set(impact.x,impact.y,impact.z)
    this.shotAxis.subVectors(this.end,this.muzzle).normalize()
    if(this.settings?.effects!==false&&impact.kind!=='miss')this.impacts.strike(game.clock,this.end,this.muzzle,camera,
      impact.kind==='ground',suit.shotWeapon==='chest',suit.power)
  }
  private firstPerson(camera:T.Camera,chest:boolean){
    this.muzzle.set(chest?0:.25,chest?-.36:-.235,-.64).applyQuaternion(camera.quaternion).add(camera.position)
  }
  update(game:FlightFrame,camera:T.Camera,hide:boolean,pilotWrist?:T.Object3D,core?:T.Vector3,size?:T.Vector3){
    const {p,suit:s,clock:time}=game
    const dt=clamp(time-this.last,0,.12)
    this.last=time
    const forward=p.vx*Math.sin(p.yaw)-p.vz*Math.cos(p.yaw)
    const changing=s.falling||s.recovering
    this.forward=changing?0:damp(this.forward,s.airborne?clamp((forward-2)/12,0,1):0,7,dt)
    const a=this.armor
    if(s.phase==='shed'&&!this.shedding){
      this.levelStart=time-s.progress*shedSeconds
      this.flightPose=a.captureFlightPose()
    }
    this.shedding=s.phase==='shed'
    if(size)a.root.scale.copy(size)
    a.setFinish(s.white)
    a.root.position.set(p.x,p.y+.04,p.z)
    a.root.rotation.set(0,Math.PI-p.yaw,-p.lean*.53,'YXZ')
    camera.getWorldDirection(this.gun)
    const chest=s.shotWeapon==='chest'
    const charging=s.weapon==='chest'
    const chestAim=s.shot>0&&!s.charge?chest:charging
    const aim=Math.max(s.aim,clamp(s.shot*3,0,1))
    const pitch=-p.tilt*(1-aim)-Math.asin(clamp(this.gun.y,-1,1))*aim
    const recoil=chest?Math.sin(Math.PI*clamp((1-s.shot)*2.65,0,1)):0
    a.update(time,s.fit,this.forward,s.boost,aim,pitch,s.landing,p.grounded?p.speed:0,chestAim,recoil,pilotWrist,core)
    // A quick G can reverse the coverage immediately. Finish turning the
    // shell upright even then, without snapping the legs or back jets.
    if(this.flightPose){
      const t=T.MathUtils.smoothstep(time-this.levelStart,0,shedSeconds*levelFraction)
      if(t<1&&s.fit===1)this.flightPose(1-t)
      else this.flightPose=undefined
    }
    const effects=this.settings?.effects!==false
    if(effects)this.recall.update(s,dt)
    else this.recall.root.visible=false
    a.deployPods(s.canShoot?s.missiles.open:0,s.missiles.loaded)
    a.root.visible=!hide&&s.fit>0
    a.root.updateMatrixWorld(true)
    if(s.cinematic)this.assemblyCamera.update(camera,p,s,hide,a.root.scale.y)
    const thrust=s.falling?0:s.recovering?T.MathUtils.smoothstep(s.fit,.77,.97)
      :s.airborne?s.phase==='takeoff'?1:clamp(.56+s.boost*.44+Math.abs(p.vy)*.026,0,1):0
    if(effects)this.jets.update(time,dt,a.jets,thrust,s.boost,s.fit,s.landing,p.y-s.height)
    if(hide||!effects)this.jets.root.visible=false
    if(s.charge>0){
      if(hide)this.firstPerson(camera,charging)
      else (charging?a.crystal:a.right).getWorldPosition(this.muzzle)
    }
    if(effects)this.cannon.windup(time,camera,this.muzzle,charging,s.charge,hide)
    // Always resolve the ray from the actual hardpoint, even if the
    // first-person projection needs an emitter in front of the camera.
    let shot=s.shot
    if(shot>0){
      const port=chest?a.crystal:a.right
      port.getWorldPosition(this.muzzle)
      if(this.shotId!==s.shotId)this.discharge(game,camera)
      if(hide)this.firstPerson(camera,chest)
      // Never bend the beam back through a fast-moving suit after passing
      // its target. The explosion stays at the original point of contact.
      if(this.end.dot(this.shotAxis)<=this.muzzle.dot(this.shotAxis))shot=0
    }
    if(effects)this.cannon.fire(time,camera,this.muzzle,this.end,chest,s.power,shot,hide)
    else this.cannon.root.visible=false
    s.missiles.update(s,camera,this.gun,a.tubes,dt,(end,from,kind)=>{
      if(effects)this.impacts.strike(time,end,from,camera,kind==='ground',false,.96)
    })
    this.missiles.forEach((m,i)=>m.update(s.missiles.rounds[i],camera))
    this.dispatch.update(s.call,p,time)
    this.impacts.update(time,!effects||s.phase==='equip')
    for(let i=0;i<this.marks.length;i++){
      const m=this.marks[i],b=s.targets[i]
      m.root.visible=!changing&&!s.call?.boss&&!!b&&b.cool<=0&&s.phase!=='release'&&s.phase!=='land'
      if(!m.root.visible)continue
      m.root.position.set(b.x,b.y,b.z)
      m.root.quaternion.copy(camera.quaternion)
      m.root.scale.setScalar(b.radius)
      m.dial.rotation.z=time*.78+i
    }
  }
}
