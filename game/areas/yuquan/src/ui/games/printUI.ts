import {CampusPrint,fewestMoves,printPieces,printColumns,printRows} from '../../activities/study/campusPrint'
import {campusPortrait} from '../../art/teaching/yuquanPrint'
import type {Game} from '../../game'
import {saveCampusCard} from '../media/printCard'
import {icon} from '../../../../../ui/icons'

export class PrintPanel{
  private round?:CampusPrint
  private preview=false
  private result=''
  private moved?:readonly [number,number]
  private images=new Map<number,HTMLCanvasElement>()
  constructor(private g:Game){}
  primary(){
    if(!this.round)return 'shuffle'
    if(this.preview)return 'peek'
    return this.round.finished?'back':'peek'
  }
  action(op:string,key?:string){
    if(op==='shuffle'){
      this.preview=false;this.result=''
      this.round=new CampusPrint(Math.floor(Math.random()*0x7fffffff))
      return true
    }
    const r=this.round
    if(op==='printSave'&&this.g.journal.printBest){
      saveCampusCard(r?.finished?r.moves:this.g.journal.printBest)
      return false
    }
    if(!r||r.finished)return false
    if(op==='peek'){this.preview=!this.preview;return true}
    if(this.preview||op!=='swap'||!key)return false
    const prev=r.selected
    this.moved=r.pick(Number(key))
    if(!this.moved)return r.selected!==prev
    const score=r.record(this.g.journal)
    if(score){
      this.result=score.prize?'首次复原  +'+score.prize+' 灵感':score.improved?'刷新个人纪录':'拼图完成'
      this.g.sfx('success');this.g.save()
    }
    return true
  }
  html(touch:boolean){
    const r=this.round,done=r?.finished,playing=r&&!done,tiles=playing&&!this.preview
    const best=this.g.journal.printBest
    const badge=best?'个人最佳 '+best+' 步':'首通 +120 灵感'
    const stats=playing?`已归位 ${r.correct} / ${printPieces}　·　${r.moves} 步`:done?`${r.moves} 步复原　·　${this.result}`:badge
    const title=playing?this.preview?'对照原图':'拼回玉泉':done?(r.moves===fewestMoves?'七步到位！':'记忆归位！'):'校门里的两座楼'
    const body=tiles?r.pieces.map((id,i)=>{
      const selected=r.selected===i,fixed=i===id
      return `<button class="print-piece" data-act="swap.${i}" aria-pressed="${selected}" aria-label="拼片 ${i+1}${fixed?' 已归位':''}" ${fixed?'disabled':''}>
        <canvas data-piece="${id}"></canvas><span>${fixed?icon('check',15):i+1}</span></button>`
    }).join(''):'<canvas class="print-sheet" aria-label="从正门望向两座教学楼。左侧教十二，右侧教十一。"></canvas>'
    const explanation=tiles?(touch?'依次点两块互换，归位后锁定。':'点两块互换，或按数字 1 至 8。')+'最少 7 步。':
      this.preview?'看纸飞机的航迹、窗台和树冠，试着把相邻的线条连起来。':
      done?'两栋楼相差 16 岁。把这张纪念卡送给和你一起赶过早八的人吧。':
      '从正门朝图书馆走，右边是 1962 年建成的教十一，也叫老行政楼。左边的教十二建成于 1978 年。'
    const action=(cmd:string,sym:string,label:string,primary=false)=>
      `<button data-act="${cmd}" class="${primary?'ink':''}">${icon(sym,18)}${label}</button>`
    const controls=playing?action('peek',this.preview?'gamepad':'eye',this.preview?'继续拼图':'看原图',true):
      (best?action('printSave','download','保存纪念卡',!!done):'')+action('shuffle',done?'retry':'gamepad',done?'再拼一次':'拼一拼',!done)
    return `<header class="print-heading">
      <div><span>教十一　/　玉泉记忆</span><h2>${title}</h2></div>
      <strong aria-live="polite">${stats}</strong>
      <button data-act="back" aria-label="离开展板">${icon('close',22)}</button>
    </header>
    <section class="print-frame ${tiles?'in-play':''}">${body}</section>
    <footer class="print-notes"><p>${explanation}</p><div>${controls}</div></footer>`
  }
  paint(root:HTMLElement){
    const original=campusPortrait(),w=original.width/printColumns,h=original.height/printRows
    for(const canvas of root.querySelectorAll('canvas')){
      const key=canvas.dataset.piece
      const i=key===undefined?-1:Number(key)
      // A selection changes the buttons, not the paint. Reuse eight crops
      // instead of re-uploading the entire illustration on every tap.
      const cached=this.images.get(i)
      if(cached){canvas.replaceWith(cached);continue}
      this.images.set(i,canvas)
      canvas.width=key===undefined?original.width:w;canvas.height=key===undefined?original.height:h
      const ctx=canvas.getContext('2d')!
      if(key===undefined)ctx.drawImage(original,0,0)
      else ctx.drawImage(original,(i%printColumns)*w,Math.floor(i/printColumns)*h,w,h,0,0,w,h)
    }
    if(!this.moved)return
    const [a,b]=this.moved
    this.moved=undefined
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
    // Use local offsets so the transition also follows a CSS-rotated phone.
    const pieces=root.querySelectorAll<HTMLElement>('.print-piece')
    for(const [i,j] of [[a,b],[b,a]]){
      const p=pieces[i],q=pieces[j]
      if(!p||!q)continue
      const dx=q.offsetLeft-p.offsetLeft,dy=q.offsetTop-p.offsetTop
      p.animate([{transform:`translate(${dx}px,${dy}px)`,zIndex:2},{transform:'none',zIndex:2}],{duration:172,easing:'ease-out'})
    }
  }
}
