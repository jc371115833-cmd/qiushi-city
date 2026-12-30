import {keyCode} from '../../../../../engine/controls'
import {floors,roomLabels} from '../../world/buildings/library'
import {rooms,spines,stories,completed} from '../../activities/study/margins'
import type {Game} from '../../game'
import type {Page,Leaf} from '../../activities/study/reading'
import {icon} from '../../../../../ui/icons'
import {btn} from '../ui'
import {pad} from '../../format'
import {saveLibraryCard} from '../media/libraryCard'

// Elevators take precedence over the building shortcut only inside the library.
// Number keys belong to its sheet, never to the HUD or another activity.
export function libraryKey(k:string,mode:string,tab:string|undefined,g:Game){
  const panel=mode==='panel'&&tab==='library'
  // The card borrows L only where the library has already disabled gestures.
  if(k===keyCode('kick')&&mode==='game'&&g.books.available&&!g.lockedIn&&!g.suit?.active)return 'bookGuide'
  if(k===keyCode('buildings')&&(mode==='game'||panel)&&g.books.available)return 'bookFloors'
  if(panel&&/^(Digit|Numpad)[1-8]$/.test(k))return 'bookKey.'+k.slice(-1)
  return undefined
}

type View=Page|'leaf'|'finish'
const colors=['#35586a','#6e413e','#97814c','#285e55','#394c78','#b8543e','#496e5a','#9f5d38','#744357']
const labels:Record<View,string>={desk:'漂流借书卡',volume:'核对书脊',lift:'选择楼层',guide:'楼层索引',progress:'我的借书卡',leaf:'书里的夹页',finish:'借书卡已集齐'}
export class LibraryPanel{
  private leaf?:Leaf
  private wrong=new Set<number>()
  private view:View
  private pick=0
  constructor(private g:Game,page:Page){
    this.view=page
    if(page==='progress'&&!g.books.active)this.view='guide'
    if(page==='desk'&&g.books.active)this.view='progress'
    const {bookNotes,bookBest}=g.journal
    const pending=bookNotes.findIndex(v=>v[0]>0)
    this.pick=Math.max(0,pending>=0?pending:bookBest.findIndex(v=>!v))
  }
  action(op:string,arg:string):'draw'|'close'|'keep'{
    const g=this.g,b=g.books,v=this.view
    if(op==='back')return 'close'
    if(op==='bookFloors'){
      if(v==='lift')return 'close'
      if(v==='guide'&&b.express){this.view='lift';return 'draw'}
      return 'keep'
    }
    if(op==='bookKey'){
      const n=+arg
      if(v==='lift')return this.action('bookLift',arg)
      if(v==='volume')return this.action('bookTake',String(n-1))
      if(v==='guide')return this.action('bookGo',String(n-1))
      if(v==='desk')return this.action('bookPick',String(n-1))
    }
    if(op==='bookEnter'){
      if(v==='desk')return this.action('bookBegin','')
      if(v==='lift'&&b.request&&b.request!==b.level)return this.action('bookLift',String(b.request))
      if(v==='leaf'||v==='progress'||v==='finish')return 'close'
      return 'keep'
    }
    if(op==='bookPick'&&v==='desk'&&stories[+arg]){this.pick=+arg;g.sfx('tap');return 'draw'}
    if(op==='bookGuide'){this.view=b.active?'progress':'guide';return 'draw'}
    if(op==='bookClear'){b.pause();return 'close'}
    if(op==='bookGo'&&v==='guide'&&b.direct(+arg))return 'close'
    if(op==='bookLift'&&v==='lift'&&b.lift(+arg,true))return 'close'
    if(op==='bookBegin'&&v==='desk'&&b.begin(this.pick,arg==='restart'))return 'close'
    if(op==='bookTake'&&v==='volume'&&!this.wrong.has(+arg)){
      const action=b.take(+arg)
      if(action===undefined)return 'keep'
      if(!action)this.wrong.add(+arg)
      else {this.leaf=action;this.view=action.prize?'finish':'leaf'}
      return 'draw'
    }
    if(op==='bookPrint'&&(v==='finish'||v==='desk')){
      const chapter=this.leaf?.chapter??this.pick
      if(g.journal.bookBest[chapter]){
        saveLibraryCard(chapter,g.journal.bookBest[chapter])
        g.sfx('shutter')
      }
    }
    return 'keep'
  }
  private footer(text:string,actions=''){
    return `<footer><span>${text}</span>${actions}</footer>`
  }
  html(touch:boolean){
    const b=this.g.books,v=this.view,reading=v==='volume'||v==='progress',display=v==='leaf'||v==='finish'
    const story=stories[display?this.leaf!.chapter:reading?b.chapter:this.pick]
    const header=`<header>${icon(v==='lift'?'lift':'book',29)}
      <div><small>玉 泉 分 馆　 /　${v==='lift'?'电 梯':b.level+' F'}</small><h2 id="lib-title">${labels[v]}</h2></div>
      ${v==='lift'?`<span class="lib-display">当前 <b>${b.level}F</b></span>`:''}
      <button aria-label="合上" data-act="back">${icon('close',22)}</button></header>`
    let body=''
    const {bookBest,bookNotes}=this.g.journal
    if(v==='desk'){
      const current=bookNotes[this.pick][0],done=bookBest[this.pick]
      const rows=stories.map((s,i)=>`<button data-act="bookPick.${i}" style="--ink:${s.ink}" aria-pressed="${i===this.pick}">
        <i>${pad(i+1)}</i><div><b>${s.name}</b><small>${s.subtitle}</small></div>
        <strong>${bookNotes[i][0]?bookNotes[i][0]+' / 5':bookBest[i]?bookBest[i].toFixed(1)+' s':icon('book',21)}</strong>
      </button>`)
      body=`<div class="lib-cards"><p>按架号找书，核对索书号。计时寻书期间须走到电梯口乘梯。</p>
        ${rows.join('')}</div>`+this.footer(`已集齐 ${completed(bookBest)} / 3${touch?'':'　数字选卡，回车出发'}`,
        (done?btn('bookPrint','保存卡片'):'')+(current?btn('bookBegin.restart','重找'):'')+btn('bookBegin',current?'继续找书':done?'再找一次':'领取借书卡','book','primary'))
    }else if(v==='volume'){
      const books=spines(b.chapter,b.step),target=b.entry
      body=`<div class="lib-index">
        <div>${target.to.room}　/　${target.to.name}<strong>${target.code}</strong></div>
        <span>第 ${b.step+1} 张夹页　·　${this.wrong.size?'再对一下编号，已加 '+this.wrong.size*5+' 秒':'找出相同的索书号'}</span></div>
        <div class="lib-spines">${books.map((q,i)=>`<button data-act="bookTake.${i}" ${this.wrong.has(i)?'disabled':''}
          style="--tone:${colors[q.cover]};--drop:${(q.cover*17)%29}px"><i>${i+1}</i><b>${q.title}</b><span>${q.code.replace(' ','<br>')}</span></button>`).join('')}</div>`+
        this.footer(touch?'点对应的书脊，拿错加 5 秒':'按 1 至 7 或点书脊，拿错加 5 秒',btn('back','暂时合上'))
    }else if(v==='progress'||display){
      const leaf=this.leaf,index=leaf?.step??b.step,entry=story.entries[index]
      const stamp=`<em class="lib-stamp">${story.sticker}</em>`
      const note=display?entry.text:b.step?story.entries[b.step-1].text:story.subtitle
      const next=b.entry
      body=`<article class="lib-note"><span>${story.name}　 /　${pad(index+1)} — 05</span>
          <h3>${display?'《'+entry.title+'》':'找寻第 '+(index+1)+' 张夹页'}</h3>
          ${display?stamp:''}<p>${note}</p>
          <div>${v==='finish'?`<b>${leaf!.record?'个人最佳':'完成寻书'}　${leaf!.elapsed.toFixed(1)} 秒</b>　错取 ${leaf!.errors} 本　+${leaf!.prize} 灵感`:
            `<b>${next.to.level}F　${next.to.room}　${next.to.name}</b><strong>${next.code}</strong>`}
          </div></article>`
      if(v==='finish')body+=this.footer('已收入收藏',btn('bookPrint','保存借书卡','camera')+btn('back','合上','check','primary'))
      else if(v==='leaf')body+=this.footer('已自动夹好书签',btn('back','去下一站','navigation','primary'))
      else body+=this.footer('计时中需到电梯口乘梯，离馆保留书签',btn('bookClear','收起借书卡')+btn('back','继续','check','primary'))
    }else if(v==='lift'){
      const hint=b.request
      body=`<div class="lib-lift">${floors.slice().reverse().map(f=>{
        const here=f===b.level,next=f===hint&&!here
        const label=here?'本层':next?(b.active?'寻书':b.destination||this.g.waypoint?'导航':'借书'):''
        return `<button data-act="bookLift.${f}" aria-keyshortcuts="${f}" ${here?'disabled aria-current="true"':''} class="${next?'next':''}">
          <b>${f}F</b><span>${roomLabels[f]}</span><em>${label||icon('chevron',17)}</em></button>`
      }).join('')}</div>`+this.footer(touch?'点楼层直达':'按 1–5 直达 · ↑↓ 选择，回车确认','<span>去下层书库请走二楼后梯</span>')
    }else{
      body=`<div class="lib-directory">${rooms.map((v,i)=>`<button data-act="bookGo.${i}">
        <i>${v.level}F</i><div><b>${v.room}</b><small>${v.name}</small></div>${icon('navigation',17)}</button>`).join('')}</div>`+
        this.footer(touch?'点地点开启馆内导览':'按 1 至 8 开始导览',(b.express?btn('bookFloors','电梯选层','lift','primary'):'')+(b.destination?btn('bookClear','结束导览'):btn('back','收起')))
    }
    return `<div class="library-sheet v-${v}" role="dialog" aria-modal="true" aria-labelledby="lib-title" style="--ink:${reading||display?story.ink:'#174d50'}">${header}${body}</div>`
  }
}
