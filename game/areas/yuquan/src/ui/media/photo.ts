import type {Game} from '../../game'
import type {CameraRig} from '../../client/camera'
import {btn,download,el,flash,hint,update} from '../ui'
import {timeOfDay} from '../../format'
import {icon} from '../../../../../ui/icons'
import {PHOTOS,PLACES} from '../../world/places'
import {lensMm,changeLens} from '../../activities/study/eagle'
import {dist} from '../../math'

export class PhotoStudio{
  album=false
  private raw=''
  private card=''
  private name=''
  constructor(public g:Game,public rig:CameraRig){}
  show(blossom=false){
    this.rig.openPhoto(blossom)
    el('spring-tools').hidden=!blossom
    if(blossom){
      this.springLabels()
      this.rig.city.petals.gust(this.g.p)
    }
    this.avatarIcon()
    this.album=false
    el('photo').hidden=false
    el('hud').hidden=true
    el('album').hidden=true
  }
  close(){
    this.album=false
    this.rig.closePhoto()
    el('photo').hidden=el('album').hidden=true
    el('hud').hidden=false
    el('album').replaceChildren()
    this.card=this.raw=''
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
      if(this.rig.hidden){this.rig.hidden=false;this.avatarIcon()}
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
    const message=matched?icon('check',18)+' '+visible:mission?
      `${icon('pin',17)} 寻找${goal.label} · ${Math.round(dist(g.p,goal))} 米`:icon('pin',16)+' '+PLACES[g.place].name
    update(el('photo-target'),`<span class="${matched?'framed':''}">${message}</span>`)
    el('photo').classList.toggle('recognized',matched)
    update(el('focal'),(this.rig.photoFov<19.999?'长焦  ':'')+Math.round(lensMm(this.rig.photoFov,this.rig.city.camera.aspect))+' mm')
  }
  toggle(){
    this.rig.hidden=!this.rig.hidden
    this.avatarIcon()
    hint(this.rig.hidden?'人物已隐藏':'人物已显示')
  }
  private avatarIcon(){
    const button=el('photo-tools').querySelector<HTMLElement>('[data-act=avatar]')!
    button.classList.toggle('enabled',this.rig.hidden)
    button.innerHTML=icon(this.rig.hidden?'eye':'person')
  }
  zoom(dir:number){
    const previous=this.rig.photoFov
    this.rig.photoFov=changeLens(previous,this.rig.city.camera.aspect,dir,this.g.longLens)
    if(dir<0&&!this.g.longLens&&previous===20)hint('在校医院完成求是鹰眼，解锁 200 mm 长焦')
  }
  retake(){
    this.album=false;this.card=this.raw=''
    el('album').hidden=true;el('album').replaceChildren()
    el('photo').hidden=false
  }
  shutter(source:HTMLCanvasElement){
    // Read in the render frame, before the browser discards the WebGL backbuffer.
    const ref=this.rig.framed(),g=this.g,goal=g.goal
    const name=ref>=0?PHOTOS[ref].name:PLACES[g.place].name
    const session=this.rig.portrait
    const time=timeOfDay(session?.light.hour??g.overrideHour??g.hour)
    this.name='求是之城-'+name+'-'+time.replace(':','')
    const paper=document.createElement('canvas'),c=paper.getContext('2d')!
    const w=source.width,h=source.height,s=Math.max(1,Math.min(w/920,h/518))
    const pad=Math.round(14*s),caption=Math.round(78*s)
    paper.width=w+2*pad;paper.height=h+pad+caption
    c.fillStyle=session?'#fff6f6':'#fffcf1';c.fillRect(0,0,paper.width,paper.height)
    c.drawImage(source,pad,pad)
    this.raw=source.toDataURL('image/jpeg',.965)
    c.translate(pad,pad+h+caption*.52)
    c.fillStyle='#193448'
    const seal=Math.min(27*s,w*.053),left=Math.min(228*s,w*.373)
    c.font=`${Math.min(34*s,w*.057)}px Race,Brush,"STKaiti",serif`
    c.textBaseline='middle';c.fillText('GTA：求是之城',s*5,s,left-s*12)
    c.fillStyle=session?'#bf4870':'#dc5234'
    c.fillRect(left,-seal*.54,seal*1.75,seal)
    c.textAlign='center';c.fillStyle='#fffae9';c.font=`${seal*.723}px Brush,serif`
    c.fillText('玉泉',left+seal*.875,0)
    c.textAlign='right';c.fillStyle='#1a3642'
    c.font=`800 ${Math.min(18*s,w*.035)}px "Microsoft YaHei",sans-serif`
    c.fillText(name+'   /   '+time,w-8*s,-10*s,w*.47)
    c.fillStyle='#426271'
    c.font=`800 ${Math.min(15*s,w*.029)}px Race,Arial`
    c.fillText(session?'YUQUAN   ·   CHERRY BLOSSOM':'HANGZHOU   ·   YUQUAN AFTER CLASS',w-s*8,13*s,w*.47)
    this.card=paper.toDataURL('image/jpeg',.954)
    flash()
    g.photograph(ref)
    const matched=goal?.kind==='photo'&&ref===goal.ref
    this.album=true
    el('photo').hidden=true
    const album=el('album')
    album.innerHTML=`<div><img alt="玉泉校园纪念照"><div class="shot-info">${matched?icon('check')+' 取景成功 · '+goal.label:goal?.kind==='photo'?'目标未入镜 · '+goal.label:ref>=0?icon('camera')+(session?' 春樱纪念 · ':' 地标摄影 · ')+name:name}</div>
    <div class="button-row">${btn('savePicture','保存明信片','download','primary')}${btn('saveClean','原图','download')}${g.active||!matched?btn('retake','重拍','retry'):''}${btn('photoBack','返回校园','check')}</div></div>`
    album.querySelector('img')!.src=this.card
    album.hidden=false
  }
  save(card:boolean){
    download(card?this.card:this.raw,this.name+(card?'-明信片':'')+'.jpg')
  }
}
