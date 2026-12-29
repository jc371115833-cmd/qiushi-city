import {drawingContext} from '../../../platform/drawing'
import {keyLabel} from '../../../engine/controls'
import {byId,type Place} from './campus'
import {assign,assignments,contact,interview,nextDesk,photograph,proof,publish,staff,stories,withdraw,
  type Choice,type Desk,type Topic,type Issue} from './gazette'
import type {Game} from './game'
import type {Framing} from './press-camera'
import {frontPage} from './press-art'

type Host={
  show:(title:string,html:string,kind:string)=>void,close:()=>void,
  travel:(place:Place)=>void,map:(place:Place,buildings:boolean,theme:string)=>void,
  save:()=>void,journal:()=>void,download:(canvas:HTMLCanvasElement,name:string,prefix:string)=>void,
  expose:(topic:Topic,frame:Choice)=>HTMLCanvasElement,
  speak:(frame:Framing,dt:number)=>void
}
const choices:Choice[]=[0,1]
const issueLabel=(topic:Topic)=>'第 '+stories[topic].issue+' 期　·　'+stories[topic].name

export function newsroom(panel:HTMLElement,g:Game,host:Host){
  const stage=document.getElementById('stage')!,book=g.journal
  const get=(id:string)=>panel.querySelector<HTMLButtonElement>('#'+id)!
  let speaker:Desk|undefined,age=0
  function update(dt:number){
    if(!speaker||!panel.classList.contains('press-talk'))return
    age+=dt
    if(age<.035)return
    const wide=stage.clientWidth>stage.clientHeight
    const spareWidth=stage.clientWidth-(wide?panel.offsetWidth+18:0)
    const spareHeight=stage.clientHeight-(wide?0:panel.offsetHeight+18)
    host.speak({desk:speaker,spareWidth:Math.max(125,spareWidth),spareHeight:Math.max(120,spareHeight)},Math.min(age,.08))
    age=0
  }
  function show(title:string,html:string,kind='',person?:Desk){
    speaker=person
    host.show(title,html,'press-ui '+kind+(person?' press-talk':''))
    if(person){age=.1;update(0)}
  }
  function line(desk:Desk,words:string){
    return `<div class="press-byline">${desk.role}　/　${desk.person}</div><p class="press-line">${words}</p>`
  }
  function note(msg:string){
    const el=panel.querySelector<HTMLElement>('[role="status"]')
    if(el)el.textContent=msg
  }
  function archive(){
    const issues=book.paper?.issues??[]
    return !issues.length?'':`<div class="press-archive">
      <strong>已上架　${issues.length} / 2</strong>
      ${issues.map(i=>`<button id="read-${i.topic}">${stories[i.topic].issue}　${stories[i.topic].answers[i.reply].headline[i.title]}　›</button>`).join('')}
    </div>`
  }
  function wireArchive(){
    for(const issue of book.paper?.issues??[])get('read-'+issue.topic).onclick=()=>edition(issue,false)
  }
  function cancelDraft(keep:()=>void=index){
    const draft=book.paper!.draft!
    show('撤下这篇草稿？',`<p>只撤下「${issueLabel(draft.topic)}」的采访进度。已上架的校刊会保留。</p>
      <div class="press-tools"><button id="keepDraft" class="gold">保留草稿</button><button id="withdraw">确认撤稿</button></div>`)
    get('keepDraft').onclick=keep
    get('withdraw').onclick=()=>{
      const last=nextDesk(book)
      if(g.goal===byId(last!))g.goal=undefined
      withdraw(book);host.save();index()
    }
  }
  function directions(s:Desk,from?:Desk){
    const where=byId(s.id),draft=book.paper?.draft,edit=draft?.frame!==undefined
    const text=s.id==='press'?edit?'回到绿篷下，把采访和照片编成头版。':'先去钟楼前的中心草坪，找绿篷下的乔禾选题。':
      '在'+stories[s.id].name+'外找到'+s.person+'，靠近后按 '+keyLabel('interact')+' 或点互动按钮。'
    const current=draft?issueLabel(draft.topic):'之江学生小报'
    show('山窗校刊',`<div class="press-byline">${current}　/　${edit?'待付印':draft?'采访中':'选题'}</div>
      <p class="press-line">${text}</p>
      <div class="press-waypoint"><span>下一站</span><b>${where.name}　·　${s.person}</b></div>
      <div class="press-tools"><button id="paperGuide" class="gold">沿路前往</button>
      <button id="paperMap">地图查看</button><button id="paperTravel">直达${where.name}</button></div>
      ${archive()}
      <div class="press-minor"><button id="paperJournal">之江手记</button>${draft?'<button id="cancelDraft">撤稿</button>':''}</div>`,'',from)
    get('paperJournal').onclick=host.journal
    get('paperGuide').onclick=()=>{
      if(g.room)g.enter()
      if(g.tour)g.ride()
      g.goal=where
      host.close()
    }
    get('paperMap').onclick=()=>host.map(where,false,'山窗校刊')
    get('paperTravel').onclick=()=>{host.close();host.travel(where)}
    if(draft)get('cancelDraft').onclick=()=>cancelDraft()
    wireArchive()
  }
  function pitch(){
    const desk=staff[0]
    show('山窗校刊',line(desk,book.paper?.issues.length?
      '新一期已经挂上去了。再换个角度采访，还是去找另一位同学？':
      '风把采访提纲吹乱了。小礼堂刚散场，图书馆的书车也要收摊，想先去听谁的故事？')+
      `<div class="press-select">
        ${assignments.map(({id})=>`<button id="pitch-${id}"><small>${issueLabel(id)}</small>
        <b>${stories[id].teaser}　${book.paper?.issues.some(i=>i.topic===id)?'重编':'›'}</b></button>`).join('')}
      </div>${archive()}<small class="press-credit">校园故事与人物为虚构，建筑史实另列。</small>`,'',desk)
    for(const {id} of assignments)get('pitch-'+id).onclick=()=>{
      if(g.pressDesk===desk&&assign(book,id)){host.save();directions(contact(id),desk)}
    }
    wireArchive()
  }
  function ask(topic:Topic){
    const s=contact(topic),story=stories[topic]
    show(story.section,line(s,story.intro)+
      `<div class="press-select">${choices.map(i=>`<button id="ask-${i}">${story.answers[i].ask}</button>`).join('')}</div>`,'',s)
    for(const i of choices)get('ask-'+i).onclick=()=>{
      if(g.pressDesk!==s||!interview(book,topic,i))return
      host.save();quote(topic,i)
    }
  }
  function quote(topic:Topic,i:Choice){
    const story=stories[topic],s=contact(topic)
    show(story.section,line(s,story.answers[i].quote)+
      `<div class="press-tools"><button class="gold" id="selectPhoto">选一张配图</button>
      <button id="changeQuestion">换个问题</button></div>`,'',s)
    get('changeQuestion').onclick=()=>ask(topic)
    get('selectPhoto').onclick=()=>pictures(topic)
  }
  function pictures(topic:Topic){
    const story=stories[topic]
    show('选一张配图',`<div class="press-byline">${issueLabel(topic)}　/　现场制版</div>
      <p>点选一幅实景画面，随采访一起送回报摊。</p>
      <div class="press-frames">${choices.map(i=>`<button id="frame-${i}"><span>${i?'局部':'全景'}　·　${story.caption[i]}</span></button>`).join('')}</div>
      <p class="press-fact">校史　/　${story.fact}</p>
      <div class="press-tools"><button id="backQuote">回到采访</button><span role="status"></span></div>`,'press-negative')
    get('backQuote').onclick=()=>quote(topic,book.paper!.draft!.reply!)
    for(const i of choices){
      const button=get('frame-'+i)
      try{button.prepend(host.expose(topic,i))}
      catch{button.disabled=true;note('制版失败，请关闭其他页面，再打开采访重试。');continue}
      button.onclick=()=>{
        if(g.pressDesk?.id!==topic||!photograph(book,topic,i))return
        host.save();directions(staff[0],contact(topic))
      }
    }
  }
  function edition(initial:Issue,editing:boolean,fresh=false){
    let current=initial
    const {topic,reply}=initial,story=stories[topic],storyLine=story.answers[reply]
    show(editing?'编辑头版':fresh?'新刊已上架':'山窗校刊',`
      <div class="press-proof">
        <div class="press-sheet"></div>
        <div class="press-copy">
          <div class="press-byline">${issueLabel(topic)}</div>
          ${editing?`
            <strong>挑选标题</strong>
            <div class="press-select">${choices.map(i=>`<button id="headline-${i}">${storyLine.headline[i]}</button>`).join('')}</div>
            <strong>编排头版</strong>
            <div class="press-tools"><button id="format-0">横题通栏</button><button id="format-1">竖题访谈</button></div>
            <div class="press-tools"><button class="gold" id="publish">付印上架</button><button id="cancelDraft">撤稿</button></div>`:
          `<p class="press-line">${storyLine.headline[initial.title]}</p>
            <p>${fresh?'新报纸已挂在报摊的木架上。':'翻到这一页，还记得那次采访吗？'}</p>
            <div class="press-tools"><button class="gold" id="saveIssue">保存本期</button>
            <button id="backPress">${fresh?'再选一题':'返回校刊'}</button></div>
            <details class="press-article">
              <summary>阅读正文</summary>
              <p>${storyLine.copy}</p>
              <strong>${storyLine.ask}</strong>
              <p>${contact(topic).person}　“${storyLine.quote}”</p>
              <small>校史　/　${story.fact}</small>
            </details>`}
          <p role="status"></p>
        </div>
      </div>`,'press-editor')
    const holder=panel.querySelector<HTMLElement>('.press-sheet')!
    const c=drawingContext(800,1040)
    holder.append(c.canvas)
    c.canvas.setAttribute('role','img')
    function paint(){
      const title=storyLine.headline[current.title]
      c.canvas.setAttribute('aria-label',[title,storyLine.copy,contact(topic).person,storyLine.quote,story.fact].join('。'))
      frontPage(c,current,host.expose(topic,current.frame))
      if(editing)for(const i of choices){
        get('headline-'+i).setAttribute('aria-pressed',String(i===current.title))
        get('format-'+i).setAttribute('aria-pressed',String(i===current.layout))
      }
    }
    try{paint()}
    catch{
      holder.textContent='图片暂时无法载入。'
      note('采访仍在手记中，关闭其他页面后再试。')
      for(const b of panel.querySelectorAll<HTMLButtonElement>('.press-copy button'))b.disabled=true
      return
    }
    if(editing){
      for(const i of choices){
        get('headline-'+i).onclick=()=>{current={...current,title:i};paint()}
        get('format-'+i).onclick=()=>{current={...current,layout:i};paint()}
      }
      get('cancelDraft').onclick=()=>cancelDraft(()=>edition(current,true))
      get('publish').onclick=()=>{
        if(g.pressDesk?.id!=='press'||!publish(book,current))return
        host.save();edition(current,false,true)
      }
    }else{
      const article=panel.querySelector<HTMLDetailsElement>('.press-article')!
      article.ontoggle=()=>{
        if(article.open)article.scrollIntoView({block:article.offsetHeight>panel.clientHeight?'start':'nearest'})
      }
      get('saveIssue').onclick=()=>{
        try{
          const full=document.createElement('canvas')
          full.width=1600;full.height=2080
          const print=full.getContext('2d')
          if(!print)throw Error('Canvas unavailable')
          frontPage(print,current,host.expose(topic,current.frame))
          host.download(full,story.issue+'-'+storyLine.headline[current.title],'山窗')
          full.width=full.height=0
        }catch{note('暂时无法保存图片。请关闭其他页面后重试。')}
      }
      get('backPress').onclick=index
    }
  }
  function index(){
    const desk=g.pressDesk,draft=book.paper?.draft
    if(desk?.id==='press'){
      if(!draft)return pitch()
      const issue=proof(book,0,0)
      if(issue)return edition(issue,true)
    }else if(draft&&desk?.id===draft.topic){
      if(draft.reply===undefined)return ask(draft.topic)
      if(draft.frame===undefined)return quote(draft.topic,draft.reply)
    }
    directions(staff.find(s=>s.id===nextDesk(book))??staff[0],desk)
  }
  return {index,update}
}
