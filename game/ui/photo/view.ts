import {lensMm} from '../../engine/camera/lens'
import {icon} from '../icons'
import {shareableCard,takePicture,type Exposure} from './card'
import './photo.css'

const tool=(action:string,label:string,symbol:string)=>
  `<button type="button" data-act="${action}" title="${label}" aria-label="${label}">${icon(symbol)}</button>`

export function photoMarkup(campus:string,extra=''){
  return `<section id="photo" data-qs-ui aria-label="${campus}相机" hidden>
    <div class="viewfinder" aria-hidden="true"><i></i><i></i><i></i><i></i><b></b></div>
    <div class="lens-info">${icon('camera')}<span>${campus}相机</span><small id="focal"></small></div>
    <div id="photo-target"><span></span></div>
    <div id="photo-help">拖动取景 · 滚轮或 ± 变焦 · 空格拍照</div>
    ${extra}
    <div id="photo-tools">
      ${tool('avatar','隐藏人物','person')}
      ${tool('photoMinus','广角','minus')}
      ${tool('photoPlus','长焦','plus')}
      <button type="button" class="shutter" data-act="snap" aria-label="拍照" title="拍照（空格）"></button>
    </div>
    <div class="photo-exit">${tool('photoBack','退出相机','close')}</div>
  </section>
  <section id="album" data-qs-ui aria-label="照片预览" hidden></section>`
}

const action=(id:string,label:string,symbol:string)=>
  `<button type="button" data-act="${id}">${icon(symbol,18)}${label}</button>`

export class PhotoView {
  readonly camera=document.getElementById('photo')!
  readonly review=document.getElementById('album')!
  private focal=this.camera.querySelector<HTMLElement>('#focal')!
  private target=this.camera.querySelector<HTMLElement>('#photo-target span')!
  private person=this.camera.querySelector<HTMLButtonElement>('[data-act=avatar]')!
  private picture?:ReturnType<typeof takePicture>
  constructor(private notify:(text:string)=>void,private english=()=>false){}
  private tr(zh:string,en:string){return this.english()?en:zh}
  get album(){return !!this.picture}
  show(campus?:string){
    this.close()
    if(campus){
      const heading=campus+this.tr('相机',' camera')
      this.camera.setAttribute('aria-label',heading)
      this.camera.querySelector('.lens-info span')!.textContent=heading
      this.camera.querySelector('#photo-help')!.textContent=this.tr(
        '拖动取景 · 滚轮或 ± 变焦 · 空格拍照','Drag to pan · Wheel or ± to zoom · Space to shoot')
      this.review.setAttribute('aria-label',this.tr('照片预览','Photo preview'))
      const caption=(act:string,label:string,title=label)=>{
        const button=this.camera.querySelector<HTMLButtonElement>('[data-act='+act+']')!
        button.title=title
        button.setAttribute('aria-label',label)
      }
      caption('photoMinus',this.tr('广角','Zoom out'))
      caption('photoPlus',this.tr('长焦','Zoom in'))
      caption('photoBack',this.tr('退出相机','Close camera'))
      caption('snap',this.tr('拍照','Take photo'),this.tr('拍照（空格）','Take photo (Space)'))
    }
    this.camera.hidden=false
  }
  close(){
    this.camera.hidden=this.review.hidden=true
    this.camera.classList.remove('recognized')
    this.focal.textContent=this.target.textContent=''
    this.review.replaceChildren()
    this.picture?.dispose()
    this.picture=undefined
  }
  avatar(hidden:boolean,available=true){
    this.person.hidden=!available
    this.person.dataset.act='avatar'
    this.person.setAttribute('aria-pressed',String(hidden))
    this.person.title=hidden?this.tr('显示人物','Show character'):this.tr('隐藏人物','Hide character')
    this.person.setAttribute('aria-label',this.person.title)
    this.person.innerHTML=icon(hidden?'eye':'person')
  }
  recenter(){
    this.person.hidden=false
    this.person.dataset.act='recenter'
    this.person.removeAttribute('aria-pressed')
    this.person.title=this.tr('重新对准主体','Recenter subject')
    this.person.setAttribute('aria-label',this.person.title)
    this.person.innerHTML=icon('target')
  }
  frame(label:string,recognized:boolean,fov:number,aspect:number){
    const lens=(fov<19.999?this.tr('长焦  ','Tele  '):'')+Math.round(lensMm(fov,aspect))+' mm'
    if(this.focal.textContent!==lens)this.focal.textContent=lens
    if(this.target.textContent!==label||this.camera.classList.contains('recognized')!==recognized){
      this.camera.classList.toggle('recognized',recognized)
      this.target.innerHTML=icon(recognized?'check':'pin',17)
      this.target.append(label)
    }
  }
  shutter(source:HTMLCanvasElement,shot:Exposure,caption:string,commit?:()=>boolean){
    if(this.camera.hidden||this.picture)return
    try{this.picture=takePicture(source,shot)}
    catch{
      this.notify(this.tr('照片生成失败，请降低画质后重试','Photo failed. Try a lower graphics setting.'))
      return
    }
    // Mission rewards are only committed once the pixels are safely copied.
    const retake=commit?.()??true
    this.camera.hidden=true
    const share=shareableCard(shot,this.picture.preview)
    this.review.innerHTML=`<div class="photo-print">
      <img><div class="shot-info">${icon('camera',18)}</div>
      <div class="photo-actions">
        ${action('savePicture',this.tr('保存明信片','Postcard'),'download')}
        ${share?`<button type="button" data-share-card>${icon('share',18)}${this.tr('分享','Share')}</button>`:''}
        ${action('saveClean',this.tr('原图','Original'),'download')}
        ${retake?action('retake',this.tr('重拍','Retake'),'retry'):''}
        ${action('photoBack',this.tr('返回校园','Back'),'check')}
      </div>
    </div>`
    const image=this.review.querySelector('img')!
    image.alt=shot.campus+this.tr('校园纪念照 · ',' postcard · ')+shot.name
    image.src=this.picture.preview
    this.review.querySelector('.shot-info')!.append(caption)
    const button=this.review.querySelector<HTMLButtonElement>('[data-share-card]')
    if(button&&share)button.onclick=async()=>{
      if(button.disabled||!button.isConnected)return
      button.disabled=true
      try{await share()}catch(error){
        if(button.isConnected&&!(error instanceof Error&&error.name==='AbortError')){
          this.notify(this.tr('无法分享，请先保存明信片','Sharing unavailable. Save the postcard instead.'))
        }
      }finally{button.disabled=false}
    }
    this.review.hidden=false
  }
  save(postcard:boolean){
    try{this.picture?.save(postcard)}
    catch{this.notify(this.tr('保存失败，可长按预览图片保存明信片','Press and hold the preview to save the postcard.'))}
  }
}
