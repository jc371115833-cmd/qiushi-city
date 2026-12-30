import * as T from 'three'
import {guestRigOf} from '../avatar/guests'
import type {PoseControls} from '../avatar/pose'
import {armorReveal,pilotHiddenAt} from './armorReveal'
import {ChestTap} from './chestTap'
import {DropPose} from './dropPose'
import {seatCore,seatedAt,armorSize} from './nanoFit'
import {FlightView} from './flightView'
import type {FlightOptions,FlightPlayer,FlightSuit} from './flightSuit'

type Hero={root:T.Group,controls:PoseControls,rightHand:T.Object3D,syncModel?:()=>void}

/** Decorate an existing on-foot pose without retaining its rig after a swap. */
export class FlightPilot{
  private view?:FlightView
  private tap=new ChestTap()
  private drop=new DropPose()
  private armorSize?:T.Vector3
  private reveal?:ReturnType<typeof armorReveal>
  constructor(private parent:T.Object3D,private settings:FlightOptions,private suit:FlightSuit){}
  restore(){
    this.drop.restore()
    this.tap.restore()
  }
  invalidate(){
    this.reveal?.dispose()
    this.reveal=undefined
    this.armorSize=undefined
  }
  prepare(h:T.Group,menu:boolean){
    const fit=menu?0:this.suit.fit
    if(fit>0&&fit<1&&!this.reveal)this.reveal=armorReveal(h)
    if(this.suit.active&&!menu){
      if(!this.view){
        this.view=new FlightView(this.settings)
        this.parent.add(this.view.root)
      }
      this.view.root.visible=true
    }else if(this.view)this.view.root.visible=false
    return fit>=pilotHiddenAt
  }
  update(hero:Hero,time:number,p:FlightPlayer,clock:number,camera:T.Camera,hideAvatar:boolean){
    const h=hero.root,suit=this.suit,fit=this.view?.root.visible?suit.fit:0
    const guest=suit.active&&h.userData.appearance?.natural?guestRigOf(h):undefined
    let core:T.Vector3|undefined
    if(suit.active&&this.view?.root.visible)this.armorSize??=armorSize(h,p.y+.04,hero.controls)
    if(suit.falling||suit.recovering){
      this.drop.update(h,time,1-T.MathUtils.smoothstep(fit,.01,.28),hero.controls)
      hero.syncModel?.()
    }
    if(fit>0&&fit<seatedAt&&h.visible){
      const point=this.tap.update(h,suit.phase==='equip'?fit:0,hero.controls)
      hero.syncModel?.()
      core=seatCore(point,h,p.y+.04,fit,this.armorSize)
    }
    this.reveal?.update(fit,p.y+.04,this.armorSize,core?.y)
    if(this.view?.root.visible)this.view.update({p,suit,clock},camera,hideAvatar,guest?.right.hand??hero.rightHand,core,this.armorSize)
  }
  dispose(){
    this.restore()
    this.invalidate()
    this.view?.dispose()
  }
}
