import {viewport} from '../../../platform/viewport'
import {resetDragOnTurn} from './gestures'
import {byId,type Place} from './campus'
import type {Game} from './game'
import {designs,grid,initialOffset,matchPair,sheet,shift,spines,stamp,type Design} from './plates'
import {makePrint} from './bookplate'
import './printing.css'

type Host={
  show:(title:string,html:string,kind?:string)=>void,close:()=>void,journal:()=>void,
  go:(id:string)=>void,map:(p:Place,buildings:boolean)=>void,save:()=>void
}
export function printStudio(panel:HTMLElement,game:Game,host:Host){
  const book=game.journal
  const find=(id:string)=>panel.querySelector<HTMLElement>('#'+id)!
  const on=(id:string,f:()=>void)=>{find(id).onclick=f}
  function takeTo(id:string){
    host.go(id)
    if(game.atCounter?.id===id)return
    host.map(byId(id),true)
  }
  function index(){
    const loan=sheet(book.loan)
    host.show('月轮藏书票',`
      <div class="summary">已印 ${book.prints?.length??0} / 3　·　${loan?'手上有《'+loan.title+'》印版':'先去四号楼借一对图版'}</div>
      <div class="prints">${designs.map((d,i)=>`
        <button data-print="${d.id}"><span>0${i+1}</span><b>${d.title}</b>
        <small>${book.prints?.includes(d.id)?'查看成品':loan?.id===d.id?'去套印':'去借版'}</small></button>`).join('')}</div>
      <p>光华法学院图书馆的中文馆在主馆，外文馆在四号楼，学术共享空间在五号楼。这次我们用后两处办一场版画工坊。</p>
      <div class="work-stops">
        <button id="borrow">四号楼　·　按书脊借版　›</button><button id="foreignDoor">地图</button>
        <button id="press">五号楼　·　对准两色套印　›</button><button id="studyDoor">地图</button>
      </div>
      <p class="fine">直达后按 E 或点互动键开始。工坊、书目和印版均为游戏创作。</p>
      <button id="printBack">返回手记</button>
    `,'prints-index')
    for(const el of panel.querySelectorAll<HTMLButtonElement>('[data-print]')){
      const d=sheet(el.dataset.print)!
      const got=book.prints?.includes(d.id)
      el.prepend(makePrint(d,1)())
      if(got)el.classList.add('printed')
      el.onclick=()=>got?finished(d):takeTo(d.id===book.loan?'seminar':'science')
    }
    on('foreignDoor',()=>host.map(byId('science'),true))
    on('studyDoor',()=>host.map(byId('seminar'),true))
    on('borrow',()=>takeTo('science'));on('press',()=>takeTo('seminar'))
    on('printBack',host.journal)
  }
  function borrow(){
    const help='先选一册线版，再找英文同名的色版。'
    host.show('四号楼 · 外文馆',`
      <div class="summary">月轮图版室　/　${book.loan?'带走新图版会归还旧的一对':'借一对图版去五号楼套印'}</div>
      <div class="spines">${spines.map(({design:d,key},i)=>`
        <button data-spine="${i}" aria-pressed="false" style="--cloth:${key?'#21544f':d.ink}">
          <b>${key?'线版':'色版'}</b>
          <span lang="en">${d.en}</span><small>${key?d.title:d.call}</small>
        </button>`).join('')}</div>
      <p id="pairGuide" role="status">${help}</p>
      <button id="listAgain">查看藏书票</button>
      ${book.loan?'<button id="takePress" class="gold">带现有图版去五号楼</button>':''}
    `,'bookshelf')
    let first=-1
    const guides=find('pairGuide')
    const buttons=Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-spine]'))
    buttons.forEach((button,i)=>button.onclick=()=>{
      const {design:d,key}=spines[i]
      if(key){
        first=first===i?-1:i
        buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===first)))
        guides.textContent=first===-1?help:'《'+d.title+'》 · '+d.clue+'。找找 '+d.en+' 的色版。'
        return
      }
      if(first<0){guides.textContent='从绿色的线版里挑一册，看看想印哪栋楼。';return}
      const pair=matchPair(first,i)
      if(!pair){guides.textContent='这是《'+d.title+'》。再找找 '+spines[first].design.en+'。';return}
      book.loan=pair.id
      host.save()
      host.show('已借到《'+pair.title+'》',`
        <p>线版和色版已放进图夹。到五号楼的学术共享空间，试着把两道颜色套在一起。</p>
        <button id="toPress" class="gold">直达五号楼印刷台</button>
        <button id="showPath">看地图</button><button id="later">稍后再印</button>`)
      on('toPress',()=>takeTo('seminar'));on('later',host.close)
      on('showPath',()=>host.map(byId('seminar'),true))
    })
    on('listAgain',index)
    if(book.loan)on('takePress',()=>takeTo('seminar'))
  }
  function finished(d:Design){
    if(!book.prints?.includes(d.id))return
    host.show('月轮藏书票 · '+d.title,`
      <div class="press-layout">
        <div id="platen"></div>
        <div><strong>${d.en}</strong><p>${d.clue}。这张藏书票已收入手记，随时可以再印。</p>
          <button id="keepPrint" class="gold">保存图片</button>
          <button id="oneMore">去四号楼再借一对</button>
          <button id="viewAll">查看藏书票</button>
        </div>
      </div>`,'press-panel')
    const canvas=makePrint(d)()
    canvas.setAttribute('aria-label',d.title+'的双色藏书票')
    find('platen').append(canvas)
    on('keepPrint',()=>{
      const a=document.createElement('a')
      a.download='之江校区-月轮藏书票-'+d.title+'.png';a.href=canvas.toDataURL();a.click()
    })
    on('viewAll',index);on('oneMore',()=>takeTo('science'))
  }
  function print(){
    const d=sheet(book.loan)
    if(!d){
      host.show('五号楼 · 学术共享空间',`
        <p>印刷台旁还缺一对图版。到四号楼外文馆，取一册线版和同名色版再来。</p>
        <button class="gold" id="fetchPair">前往四号楼</button><button id="workIndex">查看藏书票</button>`)
      on('fetchPair',()=>takeTo('science'));on('workIndex',index)
      return
    }
    host.show('套印 · '+d.title,`
      <div class="press-layout">
        <div id="platen"></div>
        <div>
          <strong>五号楼　/　学术共享空间</strong>
          <p>拖动色版或按方向键，让四角的小圆圈套住十字。</p>
          <div class="nudge">
            ${['左','上','下','右'].map((s,i)=>'<button aria-label="向'+s+'移一格" data-step="'+i+'">'+['←','↑','↓','→'][i]+'</button>').join('')}
          </div>
          <p id="register" role="status"></p>
          <button class="gold" id="impression" disabled>压印</button><button id="realign">重置</button>
        </div>
      </div>`,'press-panel')
    const render=makePrint(d,1.5)
    let p=initialOffset
    const canvas=render(p)
    canvas.tabIndex=0;canvas.setAttribute('aria-label','图版，可拖动或用方向键平移')
    find('platen').append(canvas)
    const press=find('impression') as HTMLButtonElement
    function move(x:number,y:number){
      p=shift(x,y);render(p)
      press.disabled=!!(p.x||p.y)
      const u=p.x?(p.x>0?'向左':'向右')+Math.abs(p.x)+' 格':''
      const v=p.y?(p.y>0?'向上':'向下')+Math.abs(p.y)+' 格':''
      find('register').textContent=press.disabled?[u,v].filter(Boolean).join('　'):'✓ 四角已对齐，可以压印'
    }
    function step(i:number){move(p.x+[-1,0,0,1][i],p.y+[0,-1,1,0][i])}
    for(const button of panel.querySelectorAll<HTMLButtonElement>('[data-step]'))
      button.onclick=()=>step(Number(button.dataset.step))
    // Scope shortcuts to this panel, including when one of the arrow
    // buttons has focus. Replacing the panel content removes the handler.
    const layout=panel.querySelector<HTMLElement>('.press-layout')!
    layout.tabIndex=-1;layout.focus({preventScroll:true})
    layout.onkeydown=e=>{
      const key=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].indexOf(e.key)
      if(key<0||e.altKey||e.metaKey||e.ctrlKey)return
      e.preventDefault();step(key)
    }
    let drag:{id:number,x:number,y:number,u:number,v:number}|undefined
    resetDragOnTurn(canvas,()=>{drag=undefined})
    canvas.onpointerdown=e=>{
      if(e.button!==0||drag)return
      const {x,y}=viewport.point(e)
      drag={id:e.pointerId,x,y,u:p.x,v:p.y}
      canvas.setPointerCapture(e.pointerId)
    }
    canvas.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return
      const {x,y}=viewport.point(e),unit=Math.max(8,viewport.box(canvas).width*grid/360)
      move(drag.u+(x-drag.x)/unit,drag.v+(y-drag.y)/unit)
    }
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
      if(drag?.id===e.pointerId)drag=undefined
    }
    const imprint=()=>{
      if(!press.isConnected||press.disabled||!stamp(book,p))return
      host.save();finished(d)
    }
    press.onclick=imprint
    // A rotation right after dragging can deliver both touch pointer
    // events without a compatibility click. Only accept a tap that starts
    // and ends on this button. Leave clicks intact for keyboard and mouse.
    let finger=-1
    press.onpointerdown=e=>{if(e.pointerType==='touch'&&e.isPrimary&&!press.disabled)finger=e.pointerId}
    press.onpointercancel=()=>{finger=-1}
    press.onpointerup=e=>{
      if(e.pointerId!==finger)return
      finger=-1
      if(document.elementFromPoint(e.clientX,e.clientY)===press)requestAnimationFrame(imprint)
    }
    on('realign',()=>move(initialOffset.x,initialOffset.y))
    move(p.x,p.y)
  }
  return {index,borrow,print}
}
