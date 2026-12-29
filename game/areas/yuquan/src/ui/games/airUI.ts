import {frames,exposures,flightCount} from '../../activities/flight/shots'
import type {Flight} from '../../activities/flight/flight'
import {PI,clamp} from '../../math'
import {icon} from '../../../../../ui/icons'
import {el,update} from '../ui'

const pick=(index:number,place:string)=>`<button data-act="airGo.${index}" aria-label="飞往${place}" title="${index+1} · ${place}">
  <b>${index+1}</b><span>${place}</span></button>`
const tool=(id:string,label:string,glyph:string,key:string)=>`<button data-act="${id}" title="${label}（${key}）" aria-label="${label}">
  ${icon(glyph,18)}<span>${label}</span><kbd>${key}</kbd></button>`
export const airMarkup=`<section id="air" class="layer" hidden>
  <div class="air-nav">
    <div class="air-name"><span>云上玉泉</span><b id="air-count"></b></div>
    <div id="air-stops">${frames.map((f,i)=>pick(i,f.label)).join('')}</div>
  </div>
  <div class="air-tools">
    ${tool('airLight','光线','sun','T')}${tool('airView','视角','eye','C')}${tool('airHome','返航','home','R')}
    <button data-act="airExit" title="结束航拍（Esc）" aria-label="结束航拍">${icon('close',21)}</button>
  </div>
  <div class="air-target">
    <div id="air-label"></div>
    <button id="air-guide" data-act="airGuide"></button>
    <i><em id="air-progress"></em></i>
  </div>
  <div class="air-cross"><i></i><b></b></div>
  <div id="air-read"><div id="air-bearing"></div><div id="air-height"></div><div id="air-speed"></div></div>
  <div class="air-keys"><span>WASD 移动　E 升高　Q 降低　Shift 加速</span><span>拖动转向　滚轮变焦　数字键选机位</span></div>
  <div id="air-shot"><button data-act="airShot" aria-label="拍摄航拍照">${icon('camera',28)}</button><span>空格拍照</span></div>
  <div id="air-hands">
    <button data-key="KeyE" aria-label="升高">${icon('plus',19)}升</button>
    <button data-key="KeyQ" aria-label="降低">${icon('minus',19)}降</button>
    <button data-key="ShiftLeft" aria-label="加速">${icon('bolt',18)}快</button>
  </div>
  <button id="air-sheet" data-act="airSheet" hidden>${icon('download',17)}保存六格</button>
</section>
<section class="layer" id="air-album" hidden></section>`

export class AirUI{
  private ui=el('air')
  private stops=Array.from(el('air-stops').querySelectorAll('button'))
  private buttons=this.ui.querySelectorAll<HTMLElement>('.air-tools span')
  private bar=el('air-progress')
  show(live:boolean){
    this.ui.hidden=!live
    const parent=live?this.ui:el('touch')
    if(el('stick').parentElement!==parent)parent.prepend(el('stick'))
  }
  view(f:Flight,captured:boolean[],saved:number[]){
    const ref=f.framed(),start=f.rising,end=f.landing
    const task=f.target
    const count=captured.filter(Boolean).length
    update(el('air-count'),count+' / '+flightCount)
    this.stops.forEach((node,i)=>{
      node.classList.toggle('chosen',f.selected===i)
      node.classList.toggle('done',captured[i])
      node.classList.toggle('saved',saved.includes(i))
    })
    const status=start?'从教十八起飞':end?'降落教十八':f.homebound?'正在返航':f.guided?'自动飞行':
      f.obstacle>0?'已自动避障':f.edge>0?'飞行边界':ref>=0?'已入镜':'自由航拍'
    const label=ref>=0?frames[ref]:task
    update(el('air-label'),`<b>${status}</b>　${label.label} · ${label.subject}`)
    const distance=Math.round(f.distance)
    const action=f.guided?'接管':distance<2&&!f.chase?'对准机位':ref>=0?'飞往'+task.label:'飞往机位'
    const guide=el<HTMLButtonElement>('air-guide')
    guide.hidden=start||end||ref===f.selected
    if(!guide.hidden)update(guide,`${icon(f.guided?'pause':'navigation',15)} ${action}${distance>2?' · '+distance+' m':''}<kbd>F</kbd>`)
    this.ui.classList.toggle('locked',ref>=0)
    this.ui.classList.toggle('taking',start||end)
    const bearing=(Math.round(f.yaw*180/PI-69.9)+720)%360
    update(el('air-bearing'),['北','东北','东','东南','南','西南','西','西北'][Math.round(bearing/45)%8]+' '+bearing+'°')
    update(el('air-height'),'离地 <b>'+Math.round(f.height)+'</b> m')
    update(el('air-speed'),'<b>'+f.speed.toFixed(1)+'</b> m/s')
    this.bar.style.transform='scaleX('+clamp(start||end?f.launchProgress:f.progress)+')'
    update(this.buttons[0],exposures[f.exposure].name)
    update(this.buttons[1],f.chase?'跟随':'机载')
    el('air-sheet').hidden=count<flightCount
    el('air-shot').hidden=start||end
  }
}
