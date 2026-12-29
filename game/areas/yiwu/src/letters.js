import { connection, coordinates, destinations, eventClock, yiwu } from './cities.js'
import { coast } from './earth.js'
import './letters.css'

// Created for the game. These are recollections from fictional student
// volunteers, not quotes, patient records or real university partnerships.
const notes = [
  ['解剖课前，我用两种语言写了实验室的门牌。新同学又教我念了一遍她的名字，我把读音也记在名牌背面。',
    'Before anatomy class I wrote our lab sign in two languages. A new classmate taught me to say her name, so I wrote the sounds on the back of my badge.'],
  ['图书馆里，我们给医学图谱补了双语索引。今晚，我想和塔什干的同学一起查对第一张图的注释。',
    'At the library we made a bilingual index for our medical atlas. Tonight, friends in Tashkent are helping me check the first caption.'],
  ['交流展上，有同学说看不清彩灯的区别。我们给每盏灯都加了一个图形。你拼好的那颗星，我从曼谷也能认出。',
    'At the exhibition a visitor found the lights hard to tell apart, so we added shapes. I could pick out your star all the way from Bangkok.'],
]
const digits=n=>String(n).padStart(2,'0')
const inks=['#75e9ca','#ff9b78','#ffda68']
const font='system-ui, "Microsoft YaHei", sans-serif'

function skyMap(ctx,selected,best,text){
  const w=1200,h=480,dx=w/135,dy=h/70
  const xy=p=>[(p.lon-20)*dx,(56-p.lat)*dy]
  ctx.save()
  ctx.beginPath()
  ctx.rect(0,0,w,h)
  ctx.clip()
  ctx.fillStyle='#0c3349'
  ctx.fillRect(0,0,w,h)
  coast(ctx,-200*dx,-34*dy,360*dx,180*dy,'#215762','#8ac9bf30')
  ctx.lineCap='round'
  destinations.forEach((p,i)=>{
    ctx.beginPath()
    for(let n=0;n<=60;n++){
      const [x,y]=xy(coordinates(connection(p,n/60)))
      if(n)ctx.lineTo(x,y)
      else ctx.moveTo(x,y)
    }
    ctx.setLineDash(best[i]?[]:[10,11])
    ctx.strokeStyle=best[i]||i===selected?inks[i]:'#e0eae299'
    ctx.lineWidth=i===selected?8:4
    ctx.stroke()
  })
  ctx.setLineDash([])
  for(const [i,p] of [...destinations,yiwu].entries()){
    const [x,y]=xy(p)
    const active=selected===i
    ctx.fillStyle=inks[i]??'#fff8de'
    ctx.strokeStyle='#052033'
    ctx.lineWidth=5
    ctx.beginPath()
    ctx.arc(x,y,active?17:13,0,Math.PI*2)
    ctx.fill()
    ctx.stroke()
    if(active){
      ctx.strokeStyle=inks[i]
      ctx.beginPath()
      ctx.arc(x,y,26,0,Math.PI*2)
      ctx.stroke()
    }
    const label=text(p.city,p.cityEn)
    ctx.fillStyle='#fffce8'
    ctx.strokeStyle='#0f3545'
    ctx.font='bold 43px '+font
    ctx.lineWidth=8
    const top=y+(i===1?-14:12)
    ctx.strokeText(label,x+37,top)
    ctx.fillText(label,x+37,top)
  }
  ctx.restore()
}

function keepsake(route,state,hour,text){
  const canvas=document.createElement('canvas')
  canvas.width=1360
  canvas.height=1000
  const g=canvas.getContext('2d')
  g.fillStyle='#fbf4dc'
  g.fillRect(0,0,1360,1000)
  g.strokeStyle='#186257'
  g.lineWidth=4
  g.strokeRect(29,29,1302,942)
  g.fillStyle='#0d3b49'
  g.font='bold 54px '+font
  g.fillText(text('四城来信','City letters'),80,116)
  g.textAlign='right'
  g.font='bold 24px '+font
  g.fillText('YIWU    /    '+digits(hour)+':00    ·    UTC+8',1280,88)
  g.font='22px '+font
  g.fillText('INTERNATIONAL SCHOOL OF MEDICINE    ·    ZJU',1280,122)
  g.save()
  g.translate(80,158)
  g.textAlign='left'
  skyMap(g,-1,state.best,text)
  g.restore()
  g.textAlign='center'
  for(const [i,p] of route.entries()){
    const x=280+i*400,local=eventClock(p,hour)
    g.fillStyle=['#126d60','#a2472d','#295e8c'][i]
    g.font='bold 30px '+font
    g.fillText(p.name+'  ·  '+text(p.city,p.cityEn),x,713)
    g.font='bold 47px '+font
    g.fillText(p.thanks,x,793)
    g.fillStyle='#265361'
    g.font='27px '+font
    g.fillText((local.day<0?text('前一天 ','Prev. day '):'')+digits(local.hour)+':00   UTC+'+p.offset,x,853)
  }
  g.fillStyle='#516565'
  g.font='22px '+font
  g.fillText(text('求是之城 · 义乌国际迎新周　 /  游戏纪念卡','QIUSHI CITY    /    YIWU WELCOME WEEK    ·    GAME SOUVENIR'),680,925)
  const link=document.createElement('a')
  link.href=canvas.toDataURL()
  link.download=text('四城来信','City-letters')+'-Yiwu.png'
  link.click()
}

export function cityLetters({show,page,passport,text}){
  const {route,state}=passport
  let chosen=0,hour=17,temporary=false
  function open(){
    show(text('四城来信','City letters'),'YIWU   /   '+state.replies.length+' OF 3',open)
    page.innerHTML=`
      <div class="letterDesk">
        <div class="letterSky">
          <canvas width="1200" height="480" role="img"
            aria-label="${text('从义乌连向内罗毕、塔什干和曼谷的示意图','Links from Yiwu to Nairobi, Tashkent and Bangkok')}"></canvas>
          <label><span>${text('义乌','Yiwu')}</span><output></output>
            <input type="range" min="0" max="23" step="1" value="${hour}"
              aria-label="${text('模拟义乌时间','Yiwu event time')}">
          </label>
          <div class="letterTowns">
            ${route.map((p,i)=>`<button data-city="${i}">
              <b>${state.replies.includes(p.code)?'✓ ':''}${text(p.city,p.cityEn)}</b>
              <span></span><small>UTC+${p.offset}</small></button>`).join('')}
          </div>
        </div>
        <div class="cityNote"></div>
      </div>
      <div class="journalActions">
        <button data-act="journal">${text('回到护照','Back to passport')}</button>
        ${state.replies.length===route.length?'<button class="primary" id="letterPrint">'+text('保存四城纪念卡','Save city card')+'</button>':''}
      </div>
      <p class="simulated">${text('游戏内模拟通信，时间可调。虚线表示还没有集到的印章。','Fictional correspondence. Move the slider to change the time. Dotted lines need stamps.')}</p>`
    const cities=[...page.querySelectorAll('[data-city]')]
    const sky=page.querySelector('.letterSky canvas').getContext('2d')
    const slider=page.querySelector('input')
    const clocks=()=>{
      hour=+slider.value
      page.querySelector('output').textContent=digits(hour)+':00'
      slider.setAttribute('aria-valuetext',digits(hour)+':00 UTC+8')
      cities.forEach((button,i)=>{
        const t=eventClock(route[i],hour)
        button.querySelector('span').textContent=(t.day<0?text('昨日 ','Prev. '):'')+digits(t.hour)+':00'
      })
    }
    slider.oninput=clocks
    clocks()
    const note=page.querySelector('.cityNote')
    const draw=()=>{
      const p=route[chosen]
      skyMap(sky,chosen,state.best,text)
      cities.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===chosen)))
      const stamped=state.best[chosen]>0,answered=state.replies.includes(p.code)
      const question=text('给这封信盖上对应语言的「谢谢」。','Stamp this letter with "thank you" in the same language.')
      const waiting=text('到'+p.label+'完成「'+p.task+'」后，就能打开这封信。','Earn the '+p.en+' stamp at '+p.labelEn+' to open this letter.')
      note.innerHTML=`
        <div><b lang="${p.code}">${p.greeting}</b> <span>${p.name} · ${text(p.tongue,p.lang)}</span></div>
        <p>${stamped?text(...notes[chosen]):waiting}</p>
        ${!stamped?'':answered?`<strong class="replied" lang="${p.code}">✓　${p.thanks}</strong>
          <small>${temporary?text('回复仅在当前页有效','Reply kept in this tab only'):text('已在游戏中盖章','Reply stamped in game')}</small>`:`
          <p class="ask">${question}</p>
          <div class="replyStamps">${[1,2,0].map(i=>`<button lang="${route[i].code}" data-word="${i}">${route[i].thanks}</button>`).join('')}</div>
          <div role="status" class="replyHint"></div>
          <details><summary>${text('翻看问候词卡','Check phrase cards')}</summary>
          ${route.map(q=>`<div>${text(q.tongue,q.lang)}　<span lang="${q.code}">${q.greeting}　${q.thanks}</span></div>`).join('')}</details>`}`
      for(const word of note.querySelectorAll('[data-word]')){
        word.onclick=()=>{
          const donor=route[+word.dataset.word]
          const result=passport.reply(chosen,donor.thanks)
          if(result==='miss'){
            note.querySelector('.replyHint').textContent=text('这是'+donor.name+'教的词。再看看'+p.name+'的问候。',donor.name+' taught you this one. Check '+p.name+'’s greeting.')
            note.querySelector('details').open=true
            return
          }
          if(result==='temporary')temporary=true
          const at=chosen
          open()
          page.querySelector('[data-city="'+at+'"]').focus({preventScroll:true})
        }
      }
    }
    cities.forEach((button,i)=>{button.onclick=()=>{chosen=i;draw()}})
    draw()
    const print=page.querySelector('#letterPrint')
    if(print)print.onclick=()=>keepsake(route,state,hour,text)
  }
  return ()=>{
    const next=route.findIndex((p,i)=>state.best[i]&&!state.replies.includes(p.code))
    if(next>=0)chosen=next
    open()
  }
}
