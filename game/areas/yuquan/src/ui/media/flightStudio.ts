import {frames,flightCount} from '../../activities/flight/shots'
import type {Flight} from '../../activities/flight/flight'
import type {City} from '../../art/city'
import {Quadcopter} from '../../art/vehicles/quad'
import {flightCamera} from '../../client/flightCamera'
import type {Input} from '../../client/input'
import type {Game} from '../../game'
import {AirUI} from '../games/airUI'
import {btn,download,el,flash} from '../ui'
import {AirBook} from './airPrint'

export class FlightStudio{
  private craft=new Quadcopter()
  private hud=new AirUI()
  private print=el('air-album')
  private book=new AirBook()
  private captured=frames.map(()=>false)
  private snap=false
  private next=-1
  private shot?:ReturnType<AirBook['shoot']>
  get reviewing(){return !!this.shot}
  constructor(private city:City,private g:Game,private input:Input){
    city.scene.add(this.craft.root)
  }
  show(){
    this.closePrint()
    this.hud.show(!!this.g.aerial)
  }
  reset(){
    this.book.reset()
    this.captured.fill(false)
  }
  private closePrint(){
    this.shot=undefined
    this.snap=false
    this.print.hidden=true
    this.print.replaceChildren()
    this.input.clear()
  }
  command(key:string){
    const f=this.g.aerial
    if(!f)return
    if(key==='airSheet'){
      const poster=this.book.poster()
      if(poster)download(poster,'求是之城-云上玉泉-六格纪念照.jpg')
      return
    }
    if(this.shot){
      const {raw,card,time,place}=this.shot
      if(key==='airDownload'||key==='airClean'){
        const photo=key==='airClean'
        download(photo?raw:card,'云上玉泉-'+place+'-'+time.replace(':','')+(photo?'-原图':'-明信片')+'.jpg')
      }else if(['airContinue','escape','airNext','enter','mount'].includes(key)){
        const travel=key!=='airContinue'&&key!=='escape'&&this.next>=0
        this.closePrint()
        this.hud.show(true)
        if(travel)f.guide(this.next)
      }
      return
    }
    if(key==='airExit'||key==='escape'){this.g.leaveFlight();return}
    if(f.rising||f.landing)return
    if(['airShot','photo','snap','enter'].includes(key)){
      this.input.clear()
      this.snap=true
    }else if(key==='airView'||key==='perspective')f.chase=!f.chase
    else if(key==='airLight'||key==='weather')f.relight()
    else if(key==='photoPlus'||key==='photoMinus')f.zoom(key==='photoPlus'?-6:6)
    else if(key==='airHome'||key==='reset'){
      this.input.clear();f.home()
    }else if(key==='mount'||key==='airGuide'){
      if(f.guided)f.interrupt()
      else if(f.framed()===f.selected)this.snap=true
      else{this.input.clear();f.guide()}
    }else if(key.startsWith('airGo.')){
      this.input.clear();f.guide(Number(key.slice(6)))
    }
  }
  before(dt:number){
    const f=this.g.aerial!
    if(!this.shot&&!this.snap){
      this.input.look(dt)
      f.step(dt,this.input.pilot())
      if(f.landed){this.g.leaveFlight();return}
      this.hud.view(f,this.captured,this.g.journal.aerial)
    }
    flightCamera(this.city.camera,f)
  }
  sync(dt:number){
    this.craft.sync(this.g.aerial,this.city.camera.position,dt)
  }
  after(canvas:HTMLCanvasElement){
    const f=this.g.aerial
    if(!f||!this.snap)return
    this.snap=false
    this.capture(canvas,f)
  }
  private capture(canvas:HTMLCanvasElement,f:Flight){
    const ref=f.framed()
    const first=this.g.shootAerial()
    this.shot=this.book.shoot(canvas,f,ref)
    if(ref>=0)this.captured[ref]=true
    this.next=ref<0?-1:this.book.next(ref)
    if(this.next>=0)f.selected=this.next
    flash()
    this.input.clear()
    this.hud.show(false)
    const title=ref<0?'自由航拍 · '+this.shot.place:frames[ref].subject+(first?'　+60 灵感':'')
    const more=this.next>=0?'下一站 · '+frames[this.next].label:''
    const complete=this.book.count===flightCount
    this.print.innerHTML=`<div class="air-result">
      <img alt="本次航拍明信片">
      <div><strong>${title}</strong><span>${complete?'六格集齐 · 可合印':'本次取景　'+this.book.count+' / '+flightCount}</span></div>
      <div class="button-row">
        ${complete?btn('airSheet','保存六格','download','primary'):''}
        ${btn('airDownload','明信片','download')}${btn('airClean','原图','download')}
        ${btn('airContinue','继续飞行','plane')}
        ${more?btn('airNext',more,'navigation','primary'):''}
      </div></div>`
    this.print.querySelector('img')!.src=this.shot.card
    this.print.hidden=false
  }
}
