import type {Game} from '../../game'
import type {City} from '../../art/city'
import {maths,foyer,mathDatum,waveBase} from '../../world/buildings/mathCentre'
import {patterns,WaveRun,passScore} from '../../activities/study/pendulum'
import {takePlate,trace,wavePoster} from './wavePrint'
import {icon} from '../../../../../ui/icons'
import {el,flash,update} from '../ui'
import {pad} from '../../format'

export class WaveStudio{
  private view=document.createElement('section')
  private chart=document.createElement('canvas')
  private plates:HTMLCanvasElement[]=[]
  private record=0
  private previous=''
  constructor(private city:City,private g:Game){
    this.view.id='wave-studio';this.view.hidden=true;this.view.className='layer'
    el('app').append(this.view)
    this.chart.width=1040;this.chart.height=172
  }
  show(){
    const r=this.g.wave
    this.plates.length=0;this.previous=''
    this.view.hidden=!r
    this.city.exposure.time=undefined
    if(!r){this.view.replaceChildren();return}
    this.record=this.g.journal.waveBest
    this.view.innerHTML=`<div class="wave-title"><span>${icon('camera',22)}</span><div><small>玉泉 · 永谦数学大楼</small><strong>摆波快照</strong></div></div>
      <button class="tool" data-act="waveLeave" title="退出 · Esc" aria-label="退出摆波快照">${icon('close',21)}</button>
      <div id="wave-strip"></div><div id="wave-bed"></div>`
    this.draw(r)
  }
  command(name:string){
    const g=this.g,r=g.wave
    if(!r)return
    if(name==='waveLeave'||name==='escape'){g.leaveWave();return}
    if(name==='waveSave'){wavePoster(r,this.plates);return}
    if(name==='wavePause'||name==='pause'){
      if(r.state==='playing')r.paused=!r.paused
      return
    }
    if(!['enter','snap','waveShoot','interact'].includes(name))return
    if(r.paused){r.paused=false;return}
    if(r.state==='finish'){
      if(name==='interact'){g.leaveWave();return}
      g.wave=new WaveRun();this.show()
      g.wave.press();return
    }
    const captured=r.press()
    if(!captured)return
    flash();g.sfx('shutter')
    if(captured.hits===15)g.sfx('ring',.53)
    if(r.frames.length===3)g.finishWave()
  }
  private draw(r:WaveRun){
    const key=r.state+r.stage+Number(r.paused)+Number(this.g.touch)
    if(this.previous===key)return
    this.previous=key
    const bed=el('wave-bed'),touch=this.g.touch
    this.view.dataset.state=r.state
    el('wave-strip').innerHTML=patterns.map((_,i)=>`<span class="${r.frames[i]?'shot':i===r.stage?'live':''}">${r.frames[i]?pad(r.frames[i].hits):'0'+(i+1)}</span>`).join('')
    if(r.state==='finish'){
      bed.innerHTML=`<div class="wave-score"><small>${r.score>this.record?'刷新纪录':'本机最佳 '+this.record+' 分'}　·　+${r.prize} 灵感</small>
        <h2>${r.result} <b>${r.score}<i> / 45</i></b></h2>
        <div class="wave-prints">${r.frames.map(o=>`<div><span>${patterns[o.stage].title}<b>${o.hits} / 15</b></span></div>`).join('')}</div>
        <p>${r.score>=passScore?'达成「神同步」':'三张合计 '+passScore+' 分可以达成「神同步」'}</p>
        <footer><button data-act="waveShoot">${icon('retry',18)}再拍一次</button><button class="main" data-act="waveSave">${icon('download',18)}保存三联照</button></footer>
      </div>`
      bed.querySelectorAll('.wave-prints div').forEach((b,i)=>b.prepend(this.plates[i]))
      return
    }
    const ready=r.state==='ready',holding=r.state==='hold'
    const label=ready?'开始取景':holding?r.stage===2?'冲洗中':'已拍下':r.paused?'继续':'快门'
    const cue=holding?(r.hits===15?'全员到齐！':r.hits>=10?'抓得不错':'等更多圆点变绿再拍'):ready?
      '金点碰到白圈会变绿，变绿越多分越高':r.paused?'已暂停 · 可以随时继续':r.target.description
    bed.innerHTML=`<div class="wave-meter">
      <div class="wave-text"><b>${ready?'拍三种队形':r.target.title}</b><span>${cue}</span></div>
      <div id="wave-chart"></div>
      <div class="wave-controls"><div id="wave-n"></div>
      <button data-act="waveShoot" class="main" ${holding?'disabled':''}>${icon('camera',21)}${label}${touch||holding?'':' <kbd>空格</kbd>'}</button></div>
      ${r.state==='playing'?`<button data-act="wavePause" aria-label="${r.paused?'继续':'暂停'}" class="wave-stop">${icon(r.paused?'play':'pause',18)}</button>`:''}
    </div>`
    el('wave-chart').append(this.chart)
  }
  before(dt:number){
    const r=this.g.wave!
    const {camera,exposure}=this.city
    const {u,d}=waveBase,level=mathDatum+foyer
    r.step(dt)
    exposure.time=r.time
    const i=r.stage,aspect=camera.aspect
    const [a,b,h]=[[4.882,-.564,2.931],[4.161,2.141,2.56],[4.357,-2.214,2.889]][i]
    const ratio=Math.max(1,.78/aspect)
    const pos=maths.spot(u-a*ratio,d+b*Math.min(ratio,1.636))
    camera.position.set(pos.x,level+h,pos.z)
    const target=maths.spot(u,d+b*.167)
    const range=Math.hypot(pos.x-target.x,pos.z-target.z,h-1.43)
    const height=Math.max(3.967,(i===0?6.486:6.952)/aspect)
    camera.fov=Math.atan2(height*.5,range)*360/Math.PI
    camera.lookAt(target.x,level+1.577-height*.082,target.z)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
    this.draw(r)
    if(r.state==='finish')return
    const {hits}=r
    const ctx=this.chart.getContext('2d')!
    ctx.clearRect(0,0,this.chart.width,this.chart.height)
    trace(ctx,this.chart.width,this.chart.height,{stage:r.stage,t:r.time,hits})
    update(el('wave-n'),`<b>${pad(hits)}</b> / 15`)
    this.view.classList.toggle('lined',hits>=11)
  }
  after(canvas:HTMLCanvasElement){
    const r=this.g.wave
    if(r&&r.state==='hold'&&this.plates.length<r.frames.length)this.plates.push(takePlate(canvas))
  }
}
