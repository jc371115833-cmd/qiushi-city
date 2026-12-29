import type {Game} from './game'
import {byId,type Place} from './campus'
import {printStudio} from './printing'
import {subjects} from './photography'
import {ticket,vignette} from './folio'
import {address,allActivities,archive,award,headings,questions,ready,tasks,type Task} from './screening'

type Host={
  show:(name:string,body:string,kind?:string)=>void,close:()=>void,journal:()=>void,
  map:(p:Place,buildings:boolean)=>void,watch:()=>void,save:()=>void,travel:(p:Place,door:boolean)=>void
}
const number=(i:number)=>String(i+1).padStart(2,'0')

export function screeningClub(panel:HTMLElement,game:Game,host:Host){
  const book=game.journal
  const find=(s:string)=>panel.querySelector<HTMLElement>(s)!
  const on=(s:string,action:()=>void)=>{find(s).onclick=action}
  function follow(id:string){
    const {room,lower}=address(id)
    host.close()
    if(game.room?.room!==room)host.travel(byId(room),true)
    if(!game.room&&!game.enter())return
    if(game.lower!==lower)game.changeFloor()
    game.approach()
    document.getElementById('toast')!.hidden=true
  }
  const printing=printStudio(panel,game,{...host,go:follow})
  function program(){
    const complete=ready(book)
    host.show('月轮放映会',`
      <div class="film-strip">之 江 一 日　 /　${book.clips.length} · ${tasks.length}</div>
      <p>${complete?'拷贝就在手上，去小礼堂放映吧。':'给小礼堂筹备一场校园短片放映。点选一站到达现场，按 E 或点互动键开始。'}</p>
      <div class="club-stops">${tasks.map((t,i)=>`
        <button data-room="${t.id}" class="${book.clips.includes(t.id)?'done':''}">
          <b>${book.clips.includes(t.id)?'✓':number(i)}</b>
          <span>${t.title}</span><small>${t.place}　›</small>
        </button>`).join('')}</div>
      <p class="fine">楼名与落成年份参考校史。放映、取件和餐点均为游戏设定。进度自动记录。</p>
      <button data-room="chapel" class="${complete?'gold':''}">前往小礼堂</button>
      <button data-room="shop">设计电影票</button>
      <button id="bookAgain">返回手记</button>
    `,'program')
    for(const el of panel.querySelectorAll<HTMLButtonElement>('[data-room]'))el.onclick=()=>follow(el.dataset.room!)
    on('#bookAgain',host.journal)
  }

  function design(){
    host.show('之江文创 · 印票台',`
      <div class="film-strip">月 轮 放 映 会　  /　纪 念 票</div>
      <p>选择一幅建筑插画作票面，小礼堂片头也会用这张画。</p>
      <div id="previewTicket"></div>
      <div class="motifs">${subjects.map(s=>'<button data-choice="'+s.id+'" aria-label="'+byId(s.id).name+'"></button>').join('')}</div>
      <div class="ticket-actions"><button id="saveTicket" class="gold">保存纪念票</button><button id="program">查看放映计划</button></div>
    `,'program ticket')
    let print:HTMLCanvasElement
    function select(id:string|undefined){
      print=ticket(id)
      print.setAttribute('aria-label','之江一日 · 游戏纪念票')
      find('#previewTicket').replaceChildren(print)
      for(const b of panel.querySelectorAll<HTMLButtonElement>('[data-choice]'))
        b.setAttribute('aria-pressed',String((id??'clock')===b.dataset.choice))
    }
    for(const subject of subjects){
      const b=find('[data-choice="'+subject.id+'"]')
      b.append(vignette(subject))
      b.onclick=()=>{book.cover=subject.id;select(subject.id);host.save()}
    }
    select(book.cover)
    on('#saveTicket',()=>{
      const link=document.createElement('a')
      link.href=print.toDataURL();link.download='之江一日-放映纪念票.png';link.click()
    })
    on('#program',program)
  }

  function puzzle(task:Task){
    if(task.id==='post'&&!book.clips.includes('market')){
      host.show('还没拿到取件条','<p>先到学生活动中心一楼备好用品。店员会把取件号写在便条上。</p>'+
        '<button class="gold" id="upstairs">去一楼收银台</button><button id="program">查看放映计划</button>')
      on('#upstairs',()=>follow('market'));on('#program',program)
      return
    }
    const selected:string[]=[]
    const {choices,prompt,answer,info,done}=questions[task.id]
    const hints=task.id==='library'?'馆藏索引':task.id==='main'?'翻开校史笔记':task.id==='post'?'取件提示':'同伴的留言'
    host.show(task.title,`
      <div class="film-strip">之 江 一 日　  /　${task.place}</div>
      <p>${prompt}</p>
      <details ${['main','post'].includes(task.id)?'':'open'}><summary>${hints}</summary>
        ${info.map(text=>'<div>'+text+'</div>').join('')}
      </details>
      <div class="slots">${answer.map((_,i)=>`<div>
        <small>${task.id==='main'?headings[i].name:task.id==='library'?archive[i].year+' 年':number(i)}</small>
        <b>待选</b></div>`).join('')}</div>
      <div class="pieces">${choices.map(c=>'<button data-piece="'+c.id+'"><small>'+c.type+'</small>'+c.name+'</button>').join('')}</div>
      <output id="clubFeedback" role="status"></output>
      <button id="deliver" class="gold">确认</button><button id="undo">退一格</button><button id="restart">清空</button>
    `,'program')
    const slots=panel.querySelectorAll('.slots b')
    const buttons=panel.querySelectorAll<HTMLButtonElement>('[data-piece]')
    const feedback=find('#clubFeedback')
    function render(){
      slots.forEach((s,i)=>{
        const card=choices.find(c=>c.id===selected[i])
        s.textContent=card?.name??'待选'
        s.classList.toggle('filled',!!card)
      })
      buttons.forEach(b=>{b.disabled=selected.includes(b.dataset.piece!)||selected.length===answer.length})
      for(const id of ['undo','restart'])panel.querySelector<HTMLButtonElement>('#'+id)!.disabled=!selected.length
      panel.querySelector<HTMLButtonElement>('#deliver')!.disabled=selected.length!==answer.length
      feedback.textContent=selected.length===answer.length?'可以确认了，或退一格重选。':'已选 '+selected.length+' / '+answer.length
    }
    buttons.forEach(b=>{b.onclick=()=>{selected.push(b.dataset.piece!);render()}})
    on('#undo',()=>{selected.pop();render()})
    on('#restart',()=>{selected.length=0;render()})
    on('#deliver',()=>{
      if(!award(book,task,selected)){
        const i=selected.findIndex((id,k)=>id!==answer[k])
        selected.length=i;render()
        feedback.textContent='再看看第 '+(i+1)+' 格。前面选对的都保留了。'
        panel.querySelector('details')!.open=true
        return
      }
      host.save()
      const next=tasks.find(t=>!book.clips.includes(t.id))
      const dest=task.id==='market'&&!book.clips.includes('post')?'post':next?.id??'chapel'
      const venue=allActivities.find(e=>e.id===dest)!
      host.show(task.title+'　✓',`
        <div class="film-strip">放 映 筹 备　  /　${book.clips.length} · ${tasks.length}</div>
        <p>${done}</p>
        <button id="continueClub" class="gold">去${venue.place}</button>
        <button id="program">查看放映计划</button>
        <button id="stay">留在这里</button>
      `,'program')
      on('#continueClub',()=>follow(venue.id));on('#program',program);on('#stay',host.close)
    })
    render()
  }

  function interact(){
    const event=game.atCounter
    if(!event)return
    if(event.id==='science')return printing.borrow()
    if(event.id==='seminar')return printing.print()
    if(event.id==='shop')return design()
    if(event.id==='visitor')return program()
    if(event.id==='chapel'){
      if(!ready(book))return program()
      host.show('之江一日',`
        <div class="film-strip">都 克 堂　/　全 片 已 就 绪</div>
        <div id="previewTicket"></div>
        <button id="project" class="gold">开始放映</button><button id="ticketDesk">去文创店换票面</button>
        <button id="stay">稍后再看</button>
      `,'program')
      find('#previewTicket').append(ticket(book.cover))
      on('#project',()=>{host.close();host.watch()})
      on('#ticketDesk',()=>follow('shop'));on('#stay',host.close)
      return
    }
    puzzle(event)
  }
  return {program,interact,prints:printing.index}
}
