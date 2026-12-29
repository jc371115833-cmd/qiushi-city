import {viewport} from '../../../../../platform/viewport'
import type {Game} from '../../game'
import type {City} from '../../art/city'
import {icon} from '../../../../../ui/icons'
import {el,update} from '../ui'
import {pad} from '../../format'
import {beatLane,verdict} from '../games/beatLane'
import {cameraForGig} from './showCamera'
import {ConcertAudio} from '../../activities/concert/song'
import {concertName} from '../../art/theatre/concertScreen'
import {encoreLength,modeNames,type Encore,type Side} from '../../activities/concert/encore'
import {concertTicket,exposure} from './concertTicket'

export class ConcertStudio{
  private shell=document.createElement('section')
  private lane=document.createElement('canvas')
  private song=new ConcertAudio()
  private last=''
  private idle=0
  private frames:HTMLCanvasElement[]=[]
  private time=0
  private joining=false
  constructor(private city:City,private g:Game){
    this.shell.className='layer';this.shell.id='gig';this.shell.hidden=true
    el('app').append(this.shell)
    this.shell.addEventListener('pointerdown',e=>{
      if(e.button!==0||this.g.concert?.state!=='live'||(e.target as Element).closest('[data-act]'))return
      e.preventDefault()
      this.press(viewport.point(e).x<this.shell.clientWidth*.5?0:1)
    })
  }
  show(){
    const r=this.g.concert
    this.last='';this.time=0;this.idle=0;this.frames.length=0
    this.shell.hidden=!r
    if(!r){
      this.song.stop();this.shell.replaceChildren()
      return
    }
    this.song.prepare();this.song.muted=!this.g.options.music
    this.shell.innerHTML=`<header><div id="gig-logo">${icon('music',19)}<b>永谦剧场</b><span id="gig-section"></span></div><div id="gig-tally"></div>
      <div class="gig-tools"><button id="gig-sound" class="tool" data-act="concertAudio" aria-label="开关演出音乐"></button>
      <button id="gig-pause" class="tool" data-act="concertPause" aria-label="暂停演出">${icon('pause',17)}</button>
      <button id="gig-leave" class="tool" data-act="concertLeave" aria-label="离开演出">${icon('close',20)}</button></div></header>
      <div id="gig-rail"><div></div></div><div id="gig-bed"></div>`
    this.draw(r)
  }
  private press(side:Side){
    const r=this.g.concert
    if(!r||this.joining)return
    const hit=r.strike(side,this.song.time)
    if(hit){
      const key=el(side?'gig-right':'gig-left')
      key.animate([{opacity:.95},{opacity:0}],{duration:174,easing:'ease-out'})
    }
  }

  private begin(r:Encore){
    this.time=0;this.frames.length=0;this.joining=false
    r.start(r.mode,this.g.journal.gigs)
    this.song.play(0,this.g.options.volume)
  }
  pause(){
    const r=this.g.concert
    if(r?.state!=='live')return
    r.seek(this.song.time)
    this.song.stop()
    if(r.state==='live')r.pause()
    this.draw(r)
  }
  command(name:string){
    const r=this.g.concert
    if(!r)return
    const go=name==='enter'||name==='concertStart'
    if(name==='concertLeave'||name==='escape'&&r.state!=='live'){this.g.leaveConcert();return}
    if(name==='concertAudio'||name==='music'){
      this.song.muted=!this.song.muted
      this.song.mix(this.g.options.volume)
    }else if(name==='concertRetry')this.begin(r)
    else if(name==='concertSave'&&r.state==='result')concertTicket(r,this.frames)
    else if(r.state==='live'){
      if(name==='escape'||name==='concertPause'||name==='pause'){this.pause();return}
      if(name==='beat0'||name==='beat1')this.press(name==='beat0'?0:1)
    }else if(r.state==='pause'&&(go||name==='concertPause')){
      r.pause()
      this.joining=r.time>.21
      this.song.play(Math.max(0,r.time-1.5),this.g.options.volume)
    }else if(go)this.begin(r)
    else if(name==='concertLevel'&&r.state==='ready'||name==='concertSwitch'&&r.state==='result'){
      if(name==='concertSwitch'){r.state='ready';r.time=0;this.time=0}
      r.mode=r.mode==='groove'?'solo':'groove'
    }
    this.draw(r)
  }
  before(dt:number){
    const g=this.g,r=g.concert!
    this.idle+=dt
    if(r.state==='live'){
      this.time=this.song.time
      if(this.time>=r.time)this.joining=false
      if(!this.joining)r.seek(this.time)
    }
    if(r.state==='result'&&!r.credited){
      this.song.stop();g.finishConcert()
    }
    cameraForGig(this.city.camera,r,this.idle)
    this.draw(r)
    if(r.state==='live'){
      const time=this.time
      beatLane(this.lane,r,time,g.touch)
      el('gig-rail').firstElementChild!.setAttribute('style','transform:scaleX('+time/encoreLength+')')
      update(el('gig-section'),modeNames[r.mode]+' · '+r.phase)
      update(el('gig-tally'),`<b>${('00000'+r.score).slice(-6)}</b><small>${pad(Math.ceil(encoreLength-r.time))} s</small>`)
      const cue=el('gig-cue'),fb=r.feedback
      const intro=g.touch?'圆点进圈点左半屏，菱形入框点右半屏':'圆点进圈按 F，菱形入框按 J'
      const timing=this.joining?'准备接回　'+Math.ceil((r.time-time)*2):time<2.22?intro:time<3.8?'预备　'+Math.ceil((4-time)*2):
        fb&&time-fb.at<.523?verdict[fb.kind]:time>56.41?'谢幕':r.combo>1?'连击':''
      const tone=fb&&!this.joining&&time>3.77&&time-fb.at<.523?(fb.kind==='perfect'?'ace':fb.kind==='miss'||fb.kind==='wrong'?'drop':'hit'):''
      cue.className=tone
      update(cue,timing?`<strong>${timing}</strong>${r.combo>1&&!this.joining&&time<56.49?'<b>× '+r.combo+'</b>':''}`:'')
    }
  }
  after(canvas:HTMLCanvasElement){
    const r=this.g.concert
    if(!r||r.state!=='live'||this.frames.length===3)return
    if(r.time>=[5.4,11.46,48.53][this.frames.length])this.frames.push(exposure(canvas))
  }
  private draw(r:Encore){
    const touch=this.g.touch,mode=r.mode,level=modeNames[mode]
    const key=[r.state,mode,touch,this.song.muted,this.song.silent].join('-')
    if(this.last===key)return
    this.last=key
    const live=r.state==='live',playing=live||r.state==='pause'
    this.shell.dataset.state=r.state
    el('gig-leave').hidden=live;el('gig-pause').hidden=!live
    update(el('gig-tally'),'');update(el('gig-section'),live?r.phase:'玉泉 · 校园乐队')
    update(el('gig-sound'),icon(this.song.muted||!this.g.options.volume||this.song.silent?'mute':'speaker',20))
    el('gig-sound').toggleAttribute('disabled',this.song.silent||!this.g.options.volume)
    el('gig-rail').hidden=!playing
    const bed=el('gig-bed')
    const back=`<button class="gig-quiet" data-act="concertLeave">离场</button>`
    const start=(label:string)=>`<button class="gig-main" data-act="concertStart">${icon('play',17)}${label}${touch?'':' <kbd>Enter</kbd>'}</button>`
    if(r.state==='live'){
      bed.innerHTML=`<i id="gig-left"></i><i id="gig-right"></i><div id="gig-live">
        <div id="gig-cue"></div><div id="gig-strip"></div>
        <div class="gig-keys"><span>●　${touch?'点左半屏':'F　左手'}</span>
        <small>${this.song.silent?'音频不可用 · 看节奏条继续':this.song.muted||!this.g.options.volume?'静音演奏':mode==='solo'?'遇到双拍，同时按':'120 BPM'}</small>
        <span>${touch?'点右半屏':'右手　J'}　◆</span></div>
      </div>`
      el('gig-strip').append(this.lane)
      return
    }
    if(r.state==='pause'){
      bed.innerHTML=`<div class="gig-dialog"><small>${level}　 /　 已暂停</small><h2>休息一下</h2>
        <p>${r.hits} 拍命中　·　继续时从刚才的节拍接回</p>
        <footer>${back}<button data-act="concertRetry">${icon('retry',17)}重来</button>${start('继续')}</footer></div>`
      return
    }
    if(r.state==='result'){
      bed.innerHTML=`<div class="gig-dialog gig-result"><small>${level}　·　${r.full?'全连！':r.record?'刷新纪录':'演出结束'}　+${r.paid} 灵感</small>
        <h2><em>${r.rank}</em> ${r.score.toLocaleString('zh-CN')} <span>分</span></h2>
        <div id="gig-stills"></div>
        <div class="gig-report">${['精准','合拍','漏拍','最高连击'].map((n,i)=>'<div>'+n+'<b>'+[r.perfect,r.hits-r.perfect,r.missed,r.peak][i]+'</b></div>').join('')}</div>
        <footer><button data-act="concertSwitch">换到${mode==='groove'?'主奏':'合奏'}</button><button data-act="concertRetry">${icon('retry',17)}再来</button>
        <button class="gig-main" data-act="concertSave">${icon('download',17)}保存纪念票</button></footer></div>`
      for(const frame of this.frames)el('gig-stills').append(frame)
      return
    }
    bed.innerHTML=`<div class="gig-welcome"><div><small>毕业季专场　 /　 58 秒</small>
      <h1>${concertName}</h1>
      <p>${touch?'圆点进圈点左半屏，菱形入框点右半屏。':'圆点进圈按 F，菱形入框按 J，也可以用左右键。'}${mode==='solo'?'双拍一起按。':''}</p></div>
      <div class="gig-choices">
        <button data-act="concertLevel" aria-label="切换难度"><div><b>${level}　${mode==='groove'?'78':'125'} 拍</b>
        <span>${this.g.journal.gigs[mode]?'最佳 '+this.g.journal.gigs[mode].toLocaleString('zh-CN'):mode==='groove'?'适合初次演奏':'切分与双拍'}</span></div>⇄</button>
        ${start('开演')}
      </div></div>`
  }
}
