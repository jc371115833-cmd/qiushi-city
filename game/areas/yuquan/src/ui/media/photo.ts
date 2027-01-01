import type {Game} from '../../game'
import type {CameraRig} from '../../client/camera'
import {el,flash,hint,update} from '../ui'
import {timeOfDay} from '../../format'
import {PhotoView} from '../../../../../ui/photo/view'
import '../styles/photo.css'
import {PHOTOS,PLACES} from '../../world/places'
import {dist} from '../../math'

export class PhotoStudio{
  private finder=new PhotoView(hint)
  get album(){return this.finder.album}
  constructor(public g:Game,public rig:CameraRig){}
  show(blossom=false){
    this.rig.openPhoto(blossom)
    el('spring-tools').hidden=!blossom
    if(blossom){
      this.springLabels()
      this.rig.city.petals.gust(this.g.p)
    }
    this.finder.show()
    this.finder.avatar(this.rig.hidden)
    el('hud').hidden=true
  }
  close(){
    this.rig.closePhoto()
    this.finder.close()
    el('hud').hidden=false
  }
  private springLabels(){
    const session=this.rig.portrait!
    update(el('photo-pose'),session.pose.label)
    update(el('photo-light'),session.light.label)
  }
  control(key:string){
    const session=this.rig.portrait
    if(!session)return
    if(key==='springPose'||key==='interact'){
      if(this.rig.hidden){this.rig.hidden=false;this.finder.avatar(this.rig.hidden)}
      else session.turn()
    }else if(key==='springLight'||key==='weather')session.relight()
    else if(key==='springWind'||key==='reset')this.rig.city.petals.gust(this.g.p)
    else return
    this.springLabels()
  }
  view(){
    const frame=this.rig.framed(),g=this.g,goal=g.goal,mission=goal?.kind==='photo'
    const matched=frame>=0&&(!mission||frame===goal.ref)
    const visible=frame>=0?PHOTOS[frame].name:''
    const message=matched?visible:mission?
      `寻找${goal.label} · ${Math.round(dist(g.p,goal))} 米`:(this.rig.selfie?'人像 · ':'')+PLACES[g.place].name
    this.finder.frame(message,matched,this.rig.photoFov,this.rig.city.camera.aspect)
  }
  toggle(){
    this.rig.hidden=!this.rig.hidden
    this.finder.avatar(this.rig.hidden)
    hint(this.rig.hidden?'人物已隐藏':'人物已显示')
  }
  zoom(dir:number){
    const previous=this.rig.photoFov
    this.rig.scroll(dir)
    if(dir<0&&!this.g.longLens&&previous===20)hint('在校医院完成求是鹰眼，解锁 200 mm 长焦')
  }
  retake(){this.finder.show()}
  shutter(source:HTMLCanvasElement){
    const ref=this.rig.framed(),g=this.g,goal=g.goal
    const name=ref>=0?PHOTOS[ref].name:PLACES[g.place].name
    const session=this.rig.portrait
    const time=timeOfDay(session?.light.hour??g.overrideHour??g.hour)
    const matched=goal?.kind==='photo'&&ref===goal.ref
    const caption=matched?'取景成功 · '+goal.label:goal?.kind==='photo'?'目标未入镜 · '+goal.label:
      session?'春樱纪念 · '+name:this.rig.selfie?'人像 · '+name:ref>=0?'地标摄影 · '+name:name
    this.finder.shutter(source,{campus:'玉泉',area:'yuquan',name,time,blossom:!!session},caption,()=>{
      flash()
      g.photograph(ref)
      return !!g.active||!matched
    })
  }
  save(card:boolean){this.finder.save(card)}
}
