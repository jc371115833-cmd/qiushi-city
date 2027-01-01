import {driverEye,driverFov,driverPitch,bodyRoll,isCycle} from './driverView'
import type {Ride} from '../state'
import {seventh,towerTop} from '../world/buildings/hillHalls'
import {swimShot} from './swimCamera'
import {courseCamera} from '../activities/sports/downhill'
import {padY,abovePad} from '../world/grades'
import * as T from 'three'
import {lensMm,lensAngle,changeLens,photoTurnRate,portraitFov,type PortraitSubject} from '../../../../engine/camera/lens'
import {grade,groundY} from '../world/relief'
import {Game} from '../game'
import {type City} from '../art/city'
import {PI,cos,sin,clamp,heading,abs,min,max,turn,ease,wrap,move,dist,lerp,smooth} from '../math'
import {vehicleSpecs} from '../simulation/vehicleSpecs'
import {PHOTOS,blossomShot} from '../world/places'
import {SpringPortrait} from './springPortrait'
import {meetingFriend} from '../activities/study/meetup'
import {blocksWorksLens} from '../world/buildings/worksStair'
import {cedarInView} from '../world/streets/mainEntrance'
import {poolAudience} from '../world/buildings/libraryPools'
import {inWard} from '../world/buildings/clinic'
import {inShop} from '../world/streets/service'
import {inFirst} from '../world/dining/refectory'
import {RCLens} from '../art/vehicles/rcLens'
import {defenseShot} from '../art/science/paperLesson'
import {inMathHall} from '../world/buildings/mathCentre'
import {oldFoyer} from '../world/buildings/gateHalls'
import {inAtrium} from '../world/buildings/bme'
import {inFourth} from '../world/dining/fourth'
import {inEthnic} from '../world/dining/ethnic'
import {insideYishan} from '../world/dining/yishan'
import {insidePing} from '../world/sports/pingHall'
import {insideTheatre} from '../world/buildings/theatre'
import {insideScience} from '../world/buildings/scienceHall'
import {insideLibrary} from '../world/buildings/library'
import {insideStudy} from '../world/buildings/studyHalls'
import {inDiner} from '../world/dining/dining'
export class CameraRig{
  yaw=0
  pitch=.16
  zoom=1
  shake=0
  manual=0
  photo=false
  portrait:SpringPortrait|null=null
  hidden=false
  photoZoom=1
  private normalFov=54
  private teleMm=0
  get photoFov(){
    return this.teleMm?Math.min(20,lensAngle(this.teleMm,this.city.camera.aspect)):this.normalFov
  }
  set photoFov(fov:number){
    this.normalFov=fov
    this.teleMm=fov<19.999?lensMm(fov,this.city.camera.aspect):0
  }
  private initial=true
  private lastRide:Ride|null=null
  private lastHeading=0
  seated=false
  private arrivalTilt=false
  private focus=new T.Vector3()
  private smoothFollow=new T.Vector3()
  private distance=5
  private restore={yaw:0,pitch:.16}
  private beforeSelfie?:{yaw:number,pitch:number,zoomed:boolean}
  get selfie(){return !!this.beforeSelfie}
  private rcLens=new RCLens()
  constructor(public city:City,public game:Game){}
  startSelfie(){
    if(this.selfie||this.photo)return
    this.beforeSelfie={yaw:this.yaw,pitch:this.pitch,zoomed:false}
    this.yaw=wrap(this.game.p.yaw+PI+.14)
    this.pitch=.055
    this.photoFov=portraitFov(1.36,this.city.camera.aspect)
    this.photoZoom=1.36/5.61
    this.initial=true
  }
  endSelfie(){
    const before=this.beforeSelfie
    if(before&&this.game.interaction.action?.posing)this.game.interaction.cancel()
    if(before)this.snap(before.yaw,before.pitch)
  }
  snap(yaw:number,pitch=.165){
    this.beforeSelfie=undefined
    this.yaw=yaw;this.pitch=pitch;this.initial=true;this.manual=0
    this.arrivalTilt=pitch<0
  }
  rotate(dx:number,dy:number){
    const scale=this.photo||this.selfie?photoTurnRate(this.photoFov,this.game.options.sensitivity):.0043*this.game.options.sensitivity
    this.yaw=wrap(this.yaw+dx*scale)
    this.pitch=clamp(this.pitch+dy*scale,this.photo?-1.163:-.58,1.25)
    this.manual=2.02;this.arrivalTilt=false
  }
  scroll(delta:number){
    if(!delta)return
    const f=Math.sign(delta)
    if(this.beforeSelfie){
      this.beforeSelfie.zoomed=true
      this.photoFov=clamp(this.photoFov+f*4,18,90)
    }
    else if(this.photo)this.photoFov=changeLens(this.photoFov,this.city.camera.aspect,f,this.game.longLens)
    else this.zoom=clamp(this.zoom+f*.109,.64,1.77)
  }
  openPhoto(blossom=false){
    if(this.selfie&&!blossom){this.photo=true;return}
    this.endSelfie()
    this.restore={yaw:this.yaw,pitch:this.pitch}
    this.photo=true;this.photoFov=54;this.photoZoom=1.24;this.hidden=false
    const g=this.game.goal,p=this.game.p
    this.portrait=blossom?new SpringPortrait():null
    if(this.portrait){
      this.yaw=this.portrait.angle(p,this.city.camera.aspect)
      this.pitch=this.city.camera.aspect<.9?-.058:-.093
      this.photoFov=44
      this.photoZoom=.667
      this.initial=true
      return
    }
    const place=g?.kind==='photo'&&g.ref!==undefined?PHOTOS[g.ref]:
      PHOTOS.filter(v=>dist(p,v)<v.far-1&&dist(p,v)>v.near-6&&(!v.night||this.city.sky.night>=.41)&&abs(wrap(heading(p,v)-this.yaw))<.68)
        .sort((a,b)=>dist(p,a.from)-dist(p,b.from))[0]
    if(place){
      this.yaw=heading(p,place)
      if(place.lens&&dist(p,place.from)<4.5){
        this.photoZoom=.396;this.hidden=true
        this.photoFov=this.city.camera.aspect<.9?(place.portraitLens??place.lens+17):place.lens
      }
      this.pitch=clamp(-Math.atan2(place.y-p.y-1.47,dist(place,p)+5)*.8,-.32,.69)
    }else this.pitch=clamp(this.pitch,-.2,.12)
    this.initial=true
  }
  closePhoto(){
    this.photo=false;this.hidden=false;this.portrait=null
    if(!this.selfie)this.snap(this.restore.yaw,this.restore.pitch)
  }
  framed(){
    if(this.selfie)return -1
    if(this.portrait)return blossomShot
    const {camera,world}=this.city
    const goal=this.game.goal
    let best=-1,err=Infinity
    PHOTOS.forEach((v,i)=>{
      const d=dist(camera.position,v)
      if(d<v.near||d>v.far||v.night&&this.city.sky.night<.41)return
      const pt=new T.Vector3(v.x,v.y,v.z).project(camera)
      if(pt.z>1||pt.z<0||abs(pt.x)>.56||abs(pt.y)>.62)return
      const x=camera.position.x,y=camera.position.y,z=camera.position.z
      // Check foreground walls. The target's own façade may be a few metres before its centre.
      for(let u=2;u<d*.73;u+=2){
        const t=u/d
        const hit=world.hit(lerp(x,v.x,t),lerp(z,v.z,t),.12,lerp(y,v.y,t),.2,false)
        if(hit&&['楼宇','周亦卿楼','永谦数学大楼','清水砖墙','邵逸夫科学馆','玻璃幕墙','117 报告厅','银幕墙','智泉楼厅','智泉外廊'].includes(hit.tag))return
      }
      const k=abs(pt.x)+abs(pt.y)-(goal?.kind==='photo'&&i===goal.ref?3:dist(this.game.p,v.from)<5?.63:0)
      if(k<err){err=k;best=i}
    })
    return best
  }
  title(time:number){
    this.lastRide=null;this.seated=false
    const c=this.city.camera
    const phone=c.aspect<1,base=padY(0,15)
    if(phone){
      c.position.set(3.14+.26*sin(time*.2),base+1.45,25.92)
      c.lookAt(.7,base+3.3,4);c.fov=68
    }else{
      const wide=clamp((c.aspect-1.31)*.67,0,.8)
      c.position.set(3.27+wide*.62+.56*sin(time*.156),base+1.36+.047*cos(time*.21),23.44+.19*cos(time*.147))
      c.lookAt(-4.74-wide*2,base+3.23+.07*sin(time*.135),4.43)
      c.fov=53.5+max(0,1.46-c.aspect)*17
    }
    c.updateProjectionMatrix();c.updateMatrixWorld(true)
    this.initial=true
  }
  update(dt:number,lookBack=false,subject?:PortraitSubject&{height:number}){
    // Standard hairstyles reach about 1.8 m. Leave a little sky above the
    // hairline on landscape phones. Guests supply their own measured eyes.
    const selfieHeight=subject?.height??1.515
    const {camera,world}=this.city,p=this.game.p,photo=this.photo||this.selfie
    this.seated=false
    if(this.game.rc.open){
      this.rcLens.aim(camera,this.game,dt,lookBack)
      this.initial=true;return
    }
    this.rcLens.reset()
    if(this.game.seminar.round){defenseShot(camera,this.game.seminar.round);this.initial=true;return}
    if(this.game.swim){swimShot(camera,this.game.swim);this.initial=true;return}
    if(this.game.hoops){
      const r=this.game.hoops,target=r.hoop,phone=camera.aspect<.89
      this.yaw=r.player.yaw
      const d=phone?4.61:3.94,offset=phone?.678:1.071
      const v=move(r.player,this.yaw,-d,offset)
      const rise=clamp((r.ball.y-2.5)*.245,0,.69),floor=padY(target.x,target.z)
      camera.position.set(v.x,floor+2.22+rise*.34,v.z)
      camera.lookAt(lerp(r.player.x,target.x,.673),floor+2.134+rise,lerp(r.player.z,target.z,.673))
      camera.fov=phone?65:55
      camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
      this.initial=true
      return
    }
    const ride=p.ride,mode=this.game.cameraMode,first=mode===2&&!photo
    const speed=this.game.currentSpeed
    const flight=p.gliding,suit=this.game.suit
    // Start above the wake, but respect a manual look or an aimed shot.
    if(!photo&&!first&&suit?.airborne&&this.manual<=0&&suit.aim<.05){
      this.pitch=ease(this.pitch,.235+suit.boost*.106,2.25,dt)
    }
    const size=ride?vehicleSpecs[ride.kind].length:0
    const car=size>2.44
    this.manual=max(0,this.manual-dt)
    if(first&&ride){
      // Keep the driver's gaze relative to the moving vehicle. A fast turn
      // cannot put the wheel outside the view while the orbit catches up.
      const fresh=this.initial||this.lastRide!==ride
      const tilt=driverPitch(ride.kind,p.tilt)
      if(fresh){
        this.pitch=tilt;this.yaw=p.yaw
        this.manual=0
      }else{
        this.yaw=wrap(this.yaw+wrap(p.yaw-this.lastHeading))
        if(this.manual<=0){
          const peek=p.steer*clamp(speed/11)*.095
          this.yaw=turn(this.yaw,p.yaw+peek,9.3,dt)
          this.pitch=ease(this.pitch,tilt,6.6,dt)
        }
      }
      this.lastRide=ride;this.lastHeading=p.yaw
      const rear=lookBack||abs(wrap(this.yaw-p.yaw))>2.02
      this.seated=!rear
      driverEye(camera.position,p,ride.kind,lookBack)
      const shake=this.game.options.shake?min(.062,this.shake):0
      if(shake)camera.position.y+=shake*(Math.random()-.5)
      this.shake=ease(this.shake,0,9,dt)
      // The rider's eye follows the lean, but the horizon stays level.
      const roll=rear||isCycle(ride.kind)?0:-clamp(bodyRoll(p)*.343,-.127,.127)
      camera.rotation.set(lookBack?-.061:-this.pitch,lookBack?-p.yaw-PI:-this.yaw,roll,'YXZ')
      const lens=driverFov(ride.kind,camera.aspect,speed,p.boosting)
      camera.fov=fresh?lens:ease(camera.fov,lens,6.1,dt)
      camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
      this.initial=false
      return
    }
    if(this.lastRide&&!photo){
      if(first&&this.manual<=0)this.pitch=.035
      this.initial=true
    }
    this.lastRide=null
    // A travel shot can look up at the eaves. Lower it gently at walking
    // speed, then leave pitch alone until the next arrival or manual turn.
    if(this.arrivalTilt&&!photo&&!ride&&!flight&&!suit?.active&&speed>.7&&!this.game.hike.guide){
      this.pitch=ease(this.pitch,first?.02:.138,2.18,dt)
      if(this.pitch>(first?.012:.129))this.arrivalTilt=false
    }
    if(!photo&&this.game.hike.guide&&this.manual<=0&&speed>.48){
      this.yaw=turn(this.yaw,this.game.hike.direction(p),8.18,dt)
      this.pitch=ease(this.pitch,first?-.296:-.15,3.05,dt)
    }
    const meetup=this.game.active?.meetup
    if(!photo&&meetup?.greeting){this.greeting(camera);return}
    if(!photo&&meetup?.guiding&&this.manual<=0&&!lookBack){
      if(!first&&meetup.found(p)){this.greeting(camera);return}
      this.yaw=turn(this.yaw,heading(p,meetup.corner),8.613,dt)
      this.pitch=ease(this.pitch,meetup.corner.y-p.y>.52?first?-.262:-.096:.136,5.31,dt)
    }
    const descent=!photo&&this.game.active?.descent
    if(descent){
      const ahead=courseCamera(descent.d)
      this.yaw=turn(this.yaw,ahead,15.4,dt)
      this.pitch=ease(this.pitch,(first?.028:.207)-grade(p.x,p.z,ahead,4.66)*.39,4.4,dt)
    }else if(!photo&&ride?.kind==='fork'&&this.manual<=0){
      const working=this.game.active?.cargo
      // Look past the mast and the overhead guard. A centred chase
      // view hides both fork tips at the instant a pallet is acquired.
      const close=working?clamp((4.86-working.gap(p))/3.58):0
      const angle=mode===1?.533:working?lerp(camera.aspect<.91?.312:.537,.959,close):.557
      this.yaw=turn(this.yaw,p.yaw-angle+p.steer*.064,8.5,dt)
      this.pitch=ease(this.pitch,mode===1?1.204:working?.608:.437,5.78,dt)
    }else if(!photo&&!this.game.suit?.active&&(ride||flight)&&this.manual<=0&&(speed>.7||flight)){
      const rate=this.game.options.assist?6.31:3.9
      this.yaw=turn(this.yaw,p.yaw+(ride?p.steer*.055:0),rate,dt)
      const aheadGrade=p.grounded?clamp(grade(p.x,p.z,p.yaw,4.56),-.15,.18):0
      // Keep a stable horizon. Following the entire incline with the
      // boom hides the grade, especially on the long approach to the library.
      const follow=aheadGrade<0?.41:.29
      this.pitch=ease(this.pitch,flight?.23:(first?.018:car?.252:.214)-aheadGrade*follow,2.6,dt)
    }
    if(this.game.tower.guiding&&!photo&&!first&&!lookBack&&this.manual<=0){
      this.watchSteps(dt,camera);return
    }
    const inFoyer=oldFoyer.inside(p,.41)
    // Raise the walking boom as the print fills the frame so the avatar
    // doesn't cover its title. Never move a photographer's chosen viewpoint.
    const lift=inFoyer&&!photo&&!first&&!lookBack&&p.action!=='bench'?
      smooth((7.51-dist(p,oldFoyer.display))/3.12)*smooth((-cos(this.yaw-oldFoyer.exit.yaw)-.36)/.49)*
      smooth((.51-abs(this.pitch))/.26)*smooth((.44-abs(p.y-oldFoyer.datum-oldFoyer.top))/.39):0
    // Aim at the tray between the two diners. A bench-height chase ray
    // begins inside the dining collision box and collapses onto the chair.
    const dining=!photo&&!!this.game.canteen.place
    const basin=photo?-1:poolAudience(p)
    const y=basin>=0?p.y+(first?1.217:1.716):dining?p.y+(first?1.348:1.086):first?p.y+(this.game.seminar.seated?1.263:this.game.books.reading||this.game.studying?1.274:inFoyer&&p.action==='bench'?1.228:1.638):this.portrait?p.y+.982:photo?p.y+(this.selfie?selfieHeight:1.47):flight?p.y+1.14:car?p.y+1.62:p.y+(p.action==='bench'?.91:descent?1.41-descent.rise*.63:1.28)
    const offset=dining?(first?.043:this.game.canteen.focus):first?.45:photo?0:ride?.kind==='fork'?.456:ride&&!flight?.36+clamp(speed*.072,0,1.1):.055
    // Leave the centre clear for the subject. Keep this shift smaller on portrait screens.
    let shift=photo&&!this.hidden?-Math.min(2.32,camera.aspect*1.22)*Math.min(1,this.photoZoom)*Math.min(1,this.photoFov/52):0
    // Look over the seated player's shoulder without hitting the bench back.
    if(suit?.active&&!first&&!photo)shift=Math.min(.64+.62*suit.aim+.24*suit.boost,.34+camera.aspect*.54)*suit.fit
    if(basin>=0&&!first)shift=Math.min(.976,camera.aspect*.789)
    if(this.selfie)shift=0
    if(this.portrait)shift*=camera.aspect<.9?.19:.715
    const angle=dining||(ride||flight)&&!suit?.active&&!photo&&!descent?p.yaw:this.yaw
    let ahead=move(p,angle,offset,shift)
    if(suit?.active&&shift>0){
      while(shift>0&&world.hit(ahead.x,ahead.z,.24,y-.19,.39,true)){
        shift=Math.max(0,shift-.24)
        ahead=move(p,angle,offset,shift)
      }
    }
    while(shift<-.01&&world.hit(ahead.x,ahead.z,.24,y-.19,.39,true)){
      shift=shift<-.24?shift+.24:0
      ahead=move(p,angle,offset,shift)
    }
    this.focus.set(ahead.x,y+lift*.912,ahead.z)
    if(this.initial||photo||first||this.smoothFollow.distanceToSquared(this.focus)>169)this.smoothFollow.copy(this.focus)
    else this.smoothFollow.lerp(this.focus,1-Math.exp(-dt*(suit?.airborne?36:ride?16:21)))
    const yaw=lookBack?this.yaw+PI:this.yaw
    const pitch=this.pitch
    // While looking up, let the lens tilt before moving the boom below the ground.
    const reading=inFourth(p,.32)||inEthnic(p,.28)||insideYishan(p,.39)||insidePing(p,.52)||insideTheatre(p,.72)||insideLibrary(p,.42)||insideStudy(p)||insideScience(p,.55)||inAtrium(p,.45)||inMathHall(p,.45)||inFoyer
    const armPitch=pitch<0&&!first&&!flight?pitch*.21:
      reading&&!dining&&!photo&&!first&&pitch>0?pitch*(.279+.721*clamp((pitch-.187)/.338)):pitch
    const fx=sin(yaw)*cos(armPitch),fz=-cos(yaw)*cos(armPitch),fy=-sin(armPitch)
    const raw=(basin>=0?2.746:photo?5.61*this.photoZoom:suit?.active?(flight?3.84+.35*suit.boost:3.83)-.46*suit.aim:flight?10.6:descent?6.03:ride?.kind==='fork'?6.063:car?size*1.31+3.1:ride?5.36:dining?2.684:4.43)
    const indoor=reading||((inShop(p.x,p.z,.5)||inWard(p.x,p.z,.5))&&abovePad(p)<3.86)||(inDiner(p.x,p.z,.3)&&abovePad(p)<8.6)||(inFirst(p.x,p.z,.4)&&abovePad(p)<4.2)
    const ideal=first?.08:raw*(indoor&&!photo?.697:1)*(photo?1:this.zoom*(mode===1?1.47:1))*(camera.aspect<.9?suit?.active?1.47:1.18:1)
    const origin=this.smoothFollow
    let safe=ideal
    if(!first){
      for(let d=.36;d<ideal+.29;d+=.29){
        const x=origin.x-fx*d,z=origin.z-fz*d,y=origin.y-fy*d
        const height=y-groundY(x,z)
        if(height<.34||blocksWorksLens(x,z,y)||cedarInView(x,z,height)||world.hit(x,z,.176,y-.15,.3,true)){
          safe=max(.44,d-.32);break
        }
      }
    }
    if(this.initial||safe<this.distance||photo)this.distance=safe
    else this.distance=ease(this.distance,safe,8.6,dt)
    const d=this.distance
    // Direct travel can reveal a mini after the first selfie frame. Let the
    // subject and the safe camera arm settle until the player zooms manually.
    if(this.beforeSelfie&&!this.beforeSelfie.zoomed)
      this.photoFov=portraitFov(d,camera.aspect,subject)
    const shake=!photo&&this.game.options.shake?this.shake:0
    const arm=first?0:d
    camera.position.set(origin.x-arm*fx+(Math.random()-.5)*shake, max(.33,origin.y-arm*fy+(Math.random()-.5)*shake),origin.z-arm*fz)
    const roll=photo?0:(p.gliding?p.lean*.17:ride&&!isCycle(ride.kind)?p.steer*.027*clamp(speed/16):0)
    camera.rotation.set(-pitch,-yaw,roll,'YXZ')
    this.shake=ease(this.shake,0,8,dt)
    const fov=photo?this.photoFov:first?(dining?camera.aspect<.9?93:83:78):(ride?65:basin>=0?basin?52:39:dining?camera.aspect<.9?65:52:61.5)+(p.boosting?descent?(descent.heat>.25?7:3):8:0)+clamp(speed/29)*6+(camera.aspect<.9?6:0)
    camera.fov=this.initial||photo?fov:ease(camera.fov,fov,6.1,dt)
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
    this.initial=false
  }
  private greeting(c:T.PerspectiveCamera){
    // Cut to the courtyard side of the balcony. Keep both faces in
    // the opening between the two pillars, above the front rail.
    const p=this.game.p,b=meetingFriend
    this.smoothFollow.set((p.x+b.x)/2,b.y+1.336,(p.z+b.z)/2)
    c.position.copy(this.smoothFollow)
    c.position.x+=.376;c.position.y+=.784
    c.position.z+=3.291*Math.max(1,.984/c.aspect)
    c.lookAt(this.smoothFollow)
    this.yaw=heading(c.position,this.smoothFollow)
    this.pitch=.187;this.distance=c.position.distanceTo(this.smoothFollow)
    const push=smooth((this.game.active?.meetup?.greeting?.time??0)/1.23)
    c.fov=(c.aspect<.93?56.1:44.75)-push*4.2
    c.updateProjectionMatrix();c.updateMatrixWorld(true)
    this.initial=false
  }
  private watchSteps(dt:number,c:T.PerspectiveCamera){
    // The whole switchback fits within a single side view, so the camera
    // doesn't whip around by 180° every time the player turns the corner.
    const p=this.game.p,{u,d}=seventh.toLocal(p.x,p.z),portrait=c.aspect<.93
    const anchor=seventh.spot(35.847+(u-35.847)*.16,(portrait?15.28:10.34)+Math.max(0,d-4.08))
    const focus=seventh.spot(35.847+(u-35.847)*(portrait?.737:.486),d*.81)
    this.focus.set(focus.x,p.y+1.077,focus.z)
    if(this.initial||this.smoothFollow.distanceToSquared(this.focus)>121)this.smoothFollow.copy(this.focus)
    else this.smoothFollow.lerp(this.focus,1-Math.exp(-dt*12.7))
    const onLanding=clamp((abovePad(p)-towerTop+1.19)/1.19)
    c.position.set(anchor.x,this.smoothFollow.y+1.125+onLanding*2.446,anchor.z)
    c.lookAt(this.smoothFollow)
    this.yaw=heading(c.position,this.smoothFollow)
    this.pitch=.166
    this.distance=c.position.distanceTo(this.smoothFollow)
    c.fov=portrait?63.5:49.77
    c.updateProjectionMatrix();c.updateMatrixWorld(true)
    this.initial=false
  }
  hideHero(){
    if(this.selfie)return this.hidden
    if(!this.photo&&this.game.active?.meetup?.greeting)return false
    if(this.game.swim)return true
    return this.game.rc.open?dist(this.game.p,this.city.camera.position)<.82:this.game.seminar.round?this.game.seminar.round.flying||this.game.seminar.round.phase==='land':this.game.hoops?false:this.photo?this.hidden:this.game.cameraMode===2||this.distance<1.45
  }
}
