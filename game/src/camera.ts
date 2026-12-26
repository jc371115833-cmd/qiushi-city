import {seventh,towerTop} from './hillHalls'
import {courseCamera} from './downhill'
import {padY,abovePad} from './grades'
import * as T from 'three'
import {lensMm,lensAngle} from './eagle'
import {grade,groundY} from './relief'
import {Game} from './game'
import {type City} from './art/city'
import {PI,TAU,cos,sin,clamp,heading,abs,hypot,min,max,turn,ease,wrap,move,dist,lerp} from './math'
import {vehicleSpecs} from './art/vehicles'
import {PHOTOS} from './places'
import {inShop} from './service'
import {inFirst} from './refectory'
import {inDiner} from './dining'
export class CameraRig{
  yaw=0
  pitch=.16
  zoom=1
  shake=0
  manual=0
  photo=false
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
  private arrivalTilt=false
  private focus=new T.Vector3()
  private smoothFollow=new T.Vector3()
  private distance=5
  private restore={yaw:0,pitch:.16}
  private pulse=0
  constructor(public city:City,public game:Game){}
  snap(yaw:number,pitch=.165){
    this.yaw=yaw;this.pitch=pitch;this.initial=true;this.manual=0
    this.arrivalTilt=pitch<0
  }
  rotate(dx:number,dy:number){
    const scale=.0043*this.game.options.sensitivity*(this.photo?.79*clamp(this.photoFov/54,.092,1):1)
    this.yaw=wrap(this.yaw+dx*scale)
    this.pitch=clamp(this.pitch+dy*scale,this.photo?-1.163:-.58,1.25)
    this.manual=2.02;this.arrivalTilt=false
  }
  scroll(delta:number){
    const f=delta>0?1:-1
    if(this.photo)this.photoZoom=clamp(this.photoZoom+f*.115,.21,2.95)
    else this.zoom=clamp(this.zoom+f*.109,.64,1.77)
  }
  openPhoto(){
    this.restore={yaw:this.yaw,pitch:this.pitch}
    this.photo=true;this.photoFov=54;this.photoZoom=1.24;this.hidden=false
    const g=this.game.goal,p=this.game.p
    const place=g?.kind==='photo'&&g.ref!==undefined?PHOTOS[g.ref]:
      PHOTOS.filter(v=>dist(p,v)<v.far-1&&dist(p,v)>v.near-6&&(!v.night||this.city.sky.night>=.41)&&abs(wrap(heading(p,v)-this.yaw))<.68)
        .sort((a,b)=>dist(p,a.from)-dist(p,b.from))[0]
    if(place){
      this.yaw=heading(p,place)
      if(place.lens&&dist(p,place.from)<4.5){
        this.photoZoom=.396;this.hidden=true
        this.photoFov=place.lens+(this.city.camera.aspect<.9?17:0)
      }
      this.pitch=clamp(-Math.atan2(place.y-p.y-1.47,dist(place,p)+5)*.8,-.32,.69)
    }else this.pitch=clamp(this.pitch,-.2,.12)
    this.initial=true
  }
  closePhoto(){
    this.photo=false;this.hidden=false
    this.snap(this.restore.yaw,this.restore.pitch)
  }
  framed(){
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
        if(hit&&hit.tag==='楼宇')return
      }
      const k=abs(pt.x)+abs(pt.y)-(goal?.kind==='photo'&&i===goal.ref?3:dist(this.game.p,v.from)<5?.63:0)
      if(k<err){err=k;best=i}
    })
    return best
  }
  title(time:number){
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
  update(dt:number,lookBack=false){
    const {camera,world}=this.city,p=this.game.p,photo=this.photo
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
    const flight=p.gliding,air=flight||!p.grounded
    const size=ride?vehicleSpecs[ride.kind].length:0
    const car=size>2.44
    this.manual=max(0,this.manual-dt)
    // A travel shot can look up at the eaves. Lower it gently at walking
    // speed, then leave pitch alone until the next arrival or manual turn.
    if(this.arrivalTilt&&!photo&&!ride&&!flight&&speed>.7&&!this.game.hike.guide){
      this.pitch=ease(this.pitch,first?.02:.138,2.18,dt)
      if(this.pitch>(first?.012:.129))this.arrivalTilt=false
    }
    if(!photo&&this.game.hike.guide&&this.manual<=0&&speed>.48){
      this.yaw=turn(this.yaw,this.game.hike.direction(p),8.18,dt)
      this.pitch=ease(this.pitch,first?-.296:-.15,3.05,dt)
    }
    const descent=!photo&&this.game.active?.descent
    if(descent){
      const ahead=courseCamera(descent.d)
      this.yaw=turn(this.yaw,ahead,15.4,dt)
      this.pitch=ease(this.pitch,(first?.028:.207)-grade(p.x,p.z,ahead,4.66)*.93,4.4,dt)
    }else if(!photo&&(ride||flight)&&this.manual<=0&&(speed>.7||flight)){
      const rate=this.game.options.assist?6.31:3.9
      this.yaw=turn(this.yaw,p.yaw+(ride?p.steer*.055:0),rate,dt)
      const aheadGrade=p.grounded?clamp(grade(p.x,p.z,p.yaw,4.56),-.15,.18):0
      this.pitch=ease(this.pitch,flight?.23:(first?.018:car?.252:.214)-aheadGrade*.91,2.6,dt)
    }
    if(this.game.tower.guiding&&!photo&&!first&&!lookBack&&this.manual<=0){
      this.watchSteps(dt,camera);return
    }
    const y=first?p.y+1.638:photo?p.y+1.47:flight?p.y+1.14:car?p.y+1.62:p.y+(p.action==='bench'?.91:descent?1.41-descent.rise*.63:1.28)
    const offset=first?.45:photo?0:ride&&!flight?.36+clamp(speed*.072,0,1.1):.055
    // Leave the centre clear for the subject. Keep this shift smaller on portrait screens.
    let shift=photo&&!this.hidden?-Math.min(2.32,camera.aspect*1.22)*Math.min(1,this.photoZoom)*Math.min(1,this.photoFov/52):0
    const angle=(ride||flight)&&!photo&&!descent?p.yaw:this.yaw
    let ahead=move(p,angle,offset,shift)
    while(shift<-.01&&world.hit(ahead.x,ahead.z,.24,y-.19,.39,true)){
      shift=shift<-.24?shift+.24:0
      ahead=move(p,angle,offset,shift)
    }
    this.focus.set(ahead.x,y,ahead.z)
    if(this.initial||photo||first||this.smoothFollow.distanceToSquared(this.focus)>169)this.smoothFollow.copy(this.focus)
    else this.smoothFollow.lerp(this.focus,1-Math.exp(-dt*(ride?16:21)))
    const yaw=lookBack?this.yaw+PI:this.yaw
    const pitch=this.pitch
    // While looking up, let the lens tilt before moving the boom below the ground.
    const armPitch=pitch<0&&!first&&!flight?pitch*.21:pitch
    const fx=sin(yaw)*cos(armPitch),fz=-cos(yaw)*cos(armPitch),fy=-sin(armPitch)
    const raw=(photo?5.61*this.photoZoom:flight?10.6:descent?6.03:car?size*1.31+3.1:ride?5.36:4.43)
    const indoor=(inShop(p.x,p.z,.5)&&abovePad(p)<3.86)||(inDiner(p.x,p.z,.3)&&abovePad(p)<8.6)||(inFirst(p.x,p.z,.4)&&abovePad(p)<4.2)
    const ideal=first?.08:raw*(indoor&&!photo?.697:1)*(photo?1:this.zoom*(mode===1?1.47:1))*(camera.aspect<.9?1.18:1)
    const origin=this.smoothFollow
    let safe=ideal
    if(!first){
      for(let d=.36;d<ideal+.29;d+=.29){
        const x=origin.x-fx*d,z=origin.z-fz*d,y=origin.y-fy*d
        if(y<groundY(x,z)+.34||world.hit(x,z,.176,y-.15,.3,true)){
          safe=max(.44,d-.32);break
        }
      }
    }
    if(this.initial||safe<this.distance||photo)this.distance=safe
    else this.distance=ease(this.distance,safe,8.6,dt)
    const d=this.distance
    const shake=!photo&&this.game.options.shake?this.shake:0
    const arm=first?(car?-1:0):d
    camera.position.set(origin.x-arm*fx+(Math.random()-.5)*shake, max(.33,origin.y-arm*fy+(Math.random()-.5)*shake),origin.z-arm*fz)
    const roll=photo?0:(p.gliding?p.lean*.17:ride?p.steer*.027*clamp(speed/16):0)
    camera.rotation.set(-pitch,-yaw,roll,'YXZ')
    this.shake=ease(this.shake,0,8,dt)
    const fov=photo?this.photoFov:first?78:(ride?65:61.5)+(p.boosting?descent?(descent.heat>.25?7:3):8:0)+clamp(speed/29)*6+(camera.aspect<.9?6:0)
    camera.fov=this.initial||photo?fov:ease(camera.fov,fov,6.1,dt)
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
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
  hideHero(){return this.game.hoops?false:this.photo?this.hidden:this.game.cameraMode===2||this.distance<1.45}
}
