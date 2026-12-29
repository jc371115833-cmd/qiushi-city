import {designs,freeArt,LatteArt,latteBonus,lattePrize,passMark,type Drop} from '../../activities/dining/latte'
import {roasts} from '../../activities/delivery/errands'
import {resetDragOnTurn,viewport} from '../../../../../platform/viewport'
import type {Game} from '../../game'
import {coffeeBase,drawCup,saveLatte,center,radius,size} from '../media/latteCup'
import {icon} from '../../../../../ui/icons'

const labels=[...designs.map(d=>d.name),'自由画']
const moves:Record<string,Drop>={Up:{x:0,y:-1},Down:{x:0,y:1},Left:{x:-1,y:0},Right:{x:1,y:0}}

// On some mobile browsers a tap immediately following a long stroke
// loses the synthetic click. Claim only a stationary tap on a single
// button, and cancel its compatibility click before dispatching once.
function bindTicket(ticket:HTMLElement){
  let start:Touch|undefined
  ticket.addEventListener('touchstart',e=>{
    start=e.touches.length===1?e.touches[0]:undefined
  },{passive:true})
  ticket.addEventListener('touchcancel',()=>{start=undefined})
  ticket.addEventListener('touchend',e=>{
    const down=start,up=e.changedTouches[0]
    start=undefined
    if(!down||!up||down.identifier!==up.identifier||e.touches.length||!e.cancelable)return
    if(Math.hypot(up.clientX-down.clientX,up.clientY-down.clientY)>13)return
    const button=(e.target as Element).closest('button')
    if(!button||button.disabled||!button.contains(document.elementFromPoint(up.clientX,up.clientY)))return
    e.preventDefault()
    button.click()
  },{passive:false})
}

export class LattePanel{
  private drafts=labels.map((_,i)=>new LatteArt(i))
  private chosen:number
  private pointer:number|null=null
  private cursor?:Drop
  private sheet:HTMLCanvasElement
  private refresh=()=>{}
  private get art(){return this.drafts[this.chosen]}
  constructor(private g:Game,private roast:number){
    this.chosen=Math.max(0,g.journal.latte.findIndex(mark=>mark<passMark))
    this.sheet=coffeeBase(roast)
  }
  take(){return this.g.shopAction(8,this.roast,this.art)}
  action(op:string,param?:string){
    const a=this.art
    if(op==='cupSave'){
      if(a.strokes.length)saveLatte(this.sheet,a,this.roast)
      return false
    }
    if(op==='cupPick'){
      const i=Number(param)
      if(!Number.isInteger(i)||i<0||i>freeArt||i===this.chosen)return false
      this.lift()
      this.cursor=undefined
      this.chosen=i
      return true
    }
    if(op==='cupUndo'||op==='cupReset'){
      this.lift()
      if(op==='cupUndo')a.undo()
      else this.drafts[this.chosen]=new LatteArt(this.chosen)
      this.refresh()
    }
    if(this.pointer!==null)return false
    if(op==='cupArrow'&&param&&Object.hasOwn(moves,param)){
      const v=moves[param],prev=this.cursor||{x:0,y:0}
      const x=prev.x+v.x*.039,y=prev.y+v.y*.039,m=Math.max(1,Math.hypot(x,y)/.977)
      this.cursor={x:x/m,y:y/m}
      a.move(this.cursor)
      this.refresh()
    }
    if(op==='cupPen'){
      this.cursor??={x:0,y:0}
      if(a.drawing)a.lift()
      else a.begin(this.cursor)
      this.refresh()
    }
    return false
  }
  private lift(){this.art.lift();this.pointer=null}
  html(touch:boolean){
    const art=this.art,best=this.g.journal.latte[this.chosen]
    const tip=art.free?'随手画，保存一杯自己的玉泉。':`描线达 ${passMark} 分加 ${latteBonus} 秒，${best>=passMark?'已过关。':'首次 +'+lattePrize+' 灵感。'}`
    return `<div class="cup-stage">
      <canvas width="${size}" height="${size}" aria-label="在咖啡上拉花，可拖动绘制或用方向键和空格"></canvas>
    </div><section class="cup-ticket">
      <header><div><small>二食堂   /   生活空间</small><h2>杯中玉泉</h2></div>
        <button aria-label="返回点单" data-act="back">${icon('close',21)}</button></header>
      <div class="cup-recipe"><strong>${roasts[this.roast].name}</strong><span>${art.free?'随心创作':'最佳 '+best+' 分'}</span></div>
      <div class="cup-options">${labels.map((label,i)=>`<button data-act="cupPick.${i}" aria-pressed="${i===this.chosen}">${label}${this.g.journal.latte[i]>=passMark?icon('check',15):''}</button>`).join('')}</div>
      <p class="cup-instructions">${tip}</p>
      <div class="cup-state"><b data-score aria-live="polite"></b><span>奶泡</span><meter min="0" max="1" value="1" aria-label="剩余奶泡"></meter></div>
      <div class="cup-tools"><button data-act="cupUndo">撤一笔</button><button data-act="cupReset">${icon('retry',16)}重画</button>
        <button data-act="cupSave">${icon('download',16)}保存图片</button></div>
      <footer><button data-act="back">返回点单</button><button data-act="cupTake">端走咖啡 ${icon('check',18)}</button></footer>
      <p class="cup-help">${touch?'手指按住画，抬起收笔。切换图案会保留草稿。':'拖动绘制，或用方向键移动，空格落笔和收笔。'}</p>
    </section>`
  }
  paint(root:HTMLElement){
    bindTicket(root.querySelector<HTMLElement>('.cup-ticket')!)
    const canvas=root.querySelector('canvas')!,ctx=canvas.getContext('2d')!
    const meter=root.querySelector('meter')!,score=root.querySelector<HTMLElement>('[data-score]')!
    const controls=root.querySelectorAll<HTMLButtonElement>('[data-act="cupUndo"],[data-act="cupReset"],[data-act="cupSave"],[data-act="cupTake"]')
    this.lift()
    this.refresh=()=>{
      const a=this.art,s=a.score()
      drawCup(ctx,this.sheet,a,true,this.cursor)
      meter.value=a.remaining
      score.textContent=a.free?'自由画':s+' 分'+(s>=passMark?' · 过关':'')
      score.classList.toggle('passed',s>=passMark)
      for(const button of controls)button.disabled=!a.strokes.length
    }
    const drop=(e:PointerEvent)=>{
      const box=viewport.box(canvas),pt=viewport.point(e)
      return {x:((pt.x-box.left)*size/box.width-center)/radius,y:((pt.y-box.top)*size/box.height-center)/radius}
    }
    // An old release would otherwise draw one last line in the new frame.
    resetDragOnTurn(canvas,()=>{if(this.pointer!==null)this.lift()})
    canvas.onpointerdown=e=>{
      if(e.button!==0||this.pointer!==null)return
      if(e.pointerType==='mouse')e.preventDefault()
      this.cursor=undefined
      if(this.art.begin(drop(e))){
        this.pointer=e.pointerId
        canvas.setPointerCapture(e.pointerId)
      }
      this.refresh()
    }
    canvas.onpointermove=e=>{
      if(e.pointerId===this.pointer&&this.art.move(drop(e)))this.refresh()
    }
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
      if(e.pointerId!==this.pointer)return
      if(e.type==='pointerup')this.art.move(drop(e))
      this.lift();this.refresh()
    }
    this.refresh()
  }
}
