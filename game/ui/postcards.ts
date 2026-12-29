import {available,campuses,colours,openPostcards,postKey,stops,times,type Campus,type Edition} from '../gameplay/postcards'
import type {Journey} from '../gameplay/journey'
import type {Destination} from '../gameplay/travel'
import type {SaveStatus} from '../platform/storage'
import {drawBoard,positions,postcardPrint} from './postcardArt'
import {drawingContext} from '../platform/drawing'
import './postcards.css'

type Host={
  area:string
  links:Destination[]
  name:(id:string)=>string
  english:()=>boolean
  journey:()=>Journey
  play?:()=>void
  playing:()=>boolean
  open:()=>void
  back:()=>void
  go:(target:Destination,anchor:string)=>void
  notify:(message:string,error?:boolean)=>void
}

const goals:Record<Campus,[string,string]>={
  yuquan:['完成一项委托，或收一枚纪念章、拍一张地标照。','Finish a mission, collect a seal or take a landmark photo.'],
  zhoushan:['完成任一委托，或划艇完成自由计时。','Finish a mission or a timed kayak run.'],
  xixi:['在「拾遗」任一站找回诗笺。','Recover a poem at any Poetry stop.'],
  huajiachi:['在「寻荷」任一站完成取景。','Take a picture at any Lotus stop.'],
  zhijiang:['拓一片古树叶、复拍一座古建或完成校时敲钟。','Make a leaf print, retake a photo or ring the bell.'],
  yiwu:['在迎新护照盖章，或穿过三环点亮一处风筝台。','Get a passport stamp or fly through three rings at one kite pier.'],
  haining:['在「书院灯影」点亮一站。','Light up any stop in College Lights.'],
}
const captions:Record<Edition,[string,string]>={dawn:['晨光','Dawn'],sunset:['晚霞','Sunset'],night:['夜色','Night']}

function element<K extends keyof HTMLElementTagNameMap>(tag:K,style='',label=''){
  const el=document.createElement(tag)
  if(style)el.className=style
  if(label)el.textContent=label
  return el
}
function button(label:string,run:()=>void,style=''){
  const el=element('button',style,label)
  el.type='button'
  el.onclick=run
  return el
}

// One instance per handbook, including when persistent storage is blocked.
// The old four-campus relay and both local adventures keep their own rules.
export function postcards(host:Host){
  const {area,links,english}=host
  if(!available(area,links))return
  let book:ReturnType<typeof openPostcards>|undefined
  let selected=Math.max(0,campuses.findIndex(id=>id===area))
  const tr=(zh:string,en:string)=>english()?en:zh
  const title=()=>tr('七校拼景','Campus Circuit')
  function report(status?:SaveStatus){
    if(status==='changed'){
      book=undefined
      host.open()
      host.notify(tr('另一页更新了拼景，已读入最新进度。','Loaded the new puzzle from the other tab.'),true)
    }else if(status==='blocked'){
      host.notify(tr('当前浏览器不能保存，拼景仅保留在本页。','Saving unavailable. The puzzle will stay in this tab.'),true)
    }else host.notify('')
  }
  function card(){
    const section=element('section','qw-postcard')
    const text=element('div')
    const stamps=colours(host.journey())
    const total=campuses.filter(id=>stamps[id]).length
    const heading=element('h3','',title()+'　'+total+' / 7')
    const stages=element('div','qw-places')
    for(const id of campuses){
      const done=stamps[id],tag=element('span',done?'collected':'',(done?'✓ ':'')+host.name(id))
      stages.append(tag)
    }
    text.append(heading,stages)
    const start=button(tr('打开拼景','Play'),host.open,'qw-primary')
    start.dataset.postOpen=''
    section.append(text,start)
    return section
  }
  function show(body:HTMLElement){
    const current=book??=openPostcards()
    const stamps=colours(host.journey())
    const total=campuses.filter(id=>stamps[id]).length
    const names=Object.fromEntries(campuses.map(id=>[id,host.name(id)])) as Record<Campus,string>
    const snapshot={book:current,names,colours:stamps,english:english()}
    const page=element('section','qw-post')
    const board=element('div','qw-tiles')
    const c=drawingContext(1024,1064)
    board.append(c.canvas)
    const info=element('div','qw-post-copy')
    const heading=element('h2','',title())
    const editions=element('div','qw-editions')
    const status=element('div','qw-post-status'),guide=element('p')
    status.setAttribute('role','status')
    const scene=element('div','qw-post-goal')
    const place=element('strong'),goal=element('p')
    const visit=button('',()=>{
      const id=campuses[selected],target=links.find(d=>d.area===id)
      if(target)host.go(target,stops[id])
      else if(area===id&&host.play&&host.playing())host.play()
    },'qw-link')
    visit.dataset.postVisit=''
    scene.append(place,goal,visit)
    const actions=element('div','qw-post-actions')
    const back=button(tr('返回履历','Back to journal'),host.back)
    const hint=button(tr('对好一块','Fit a tile'),()=>{
      const result=current.hint(selected)
      if(result){
        selected=result.index
        refresh()
        report(result.status)
      }
    },'qw-link')
    hint.dataset.postHint=''
    const save=button(tr('保存纪念画','Save print'),()=>{
      if(total!==7||!current.view().loop)return
      try{
        const link=document.createElement('a')
        link.download=title()+' - '+tr(...captions[current.edition])+'.png'
        link.href=postcardPrint(snapshot).toDataURL('image/png')
        if(link.href==='data:,')throw Error('Canvas unavailable')
        link.click()
      }catch{host.notify(tr('没有生成图片，请关闭其他页面后重试。','Close other tabs and try again.'),true)}
    },'qw-primary')
    save.dataset.postSave=''
    actions.append(hint,save,back)
    const choices=times.map(t=>{
      const choose=button('',()=>{
        const status=current.choose(t)
        refresh()
        report(status)
      })
      choose.dataset.edition=t
      editions.append(choose)
      return choose
    })
    const pieces=campuses.map((id,i)=>{
      const tile=button('',()=>{
        selected=i
        const status=current.turn(i)
        refresh()
        report(status)
      })
      tile.dataset.scene=id
      tile.style.left=100*positions[i].x/512+'%'
      tile.style.top=100*positions[i].y/532+'%'
      tile.onfocus=tile.onblur=draw
      board.append(tile)
      return tile
    })
    function draw(){
      c.save()
      c.scale(2,2);c.clearRect(0,0,512,532)
      drawBoard(c,snapshot,selected,pieces.findIndex(b=>b.matches(':focus-visible')))
      c.restore()
    }
    function refresh(){
      const route=current.view()
      const done=route.loop&&total===7
      const id=campuses[selected]
      page.dataset.solved=String(route.loop)
      page.dataset.colours=String(total)
      const side=english()?['north','northeast','southeast','south','southwest','northwest']:['北','东北','东南','南','西南','西北']
      choices.forEach((b,i)=>{
        const t=times[i]
        b.textContent=(current.view(t).loop?'✓ ':'')+tr(...captions[t])
        b.setAttribute('aria-pressed',String(t===current.edition))
      })
      pieces.forEach((b,i)=>{
        const way=route.ports[i].map(d=>side[d]).join(' · ')
        b.setAttribute('aria-label',names[campuses[i]]+' · '+way+
          (route.loop?'':tr('，转动六十度',', turn sixty degrees')))
        b.setAttribute('aria-pressed',String(selected===i))
      })
      status.textContent=tr('连线 ','Links ')+route.count+'/7　'+tr('校景 ','Scenes ')+total+'/7'
      guide.textContent=done?tr('环线已接通，七校都已上色。保存这张纪念画吧。','One circuit, seven scenes. Your art print is ready.'):
        route.loop?tr('环线已接通。点选暗色校景，前往当地完成任务上色。','Route complete. Choose a dim scene and complete its local task to add colour.'):
        tr('点景片转动金线。接头变绿就接通了，把七块连成一圈。到各校完成任务，为校景上色。','Tap tiles to turn the gold lines. Match green ends in one loop. Complete a task at each campus to add colour.')
      place.textContent=names[id]+'　'+(stamps[id]?tr('✓ 已上色','✓ In colour'):tr('待上色','To collect'))
      goal.textContent=tr(...goals[id])
      visit.hidden=stamps[id]||area===id&&(!host.play||!host.playing())
      visit.textContent=area===id?tr('查看本校任务','Local tasks'):tr('前往','Go to ')+names[id]
      hint.hidden=route.loop;save.hidden=!done
      draw()
    }
    info.append(heading,editions,status,guide,scene,actions)
    page.append(board,info)
    body.append(page)
    refresh()
    pieces[selected].focus({preventScroll:true})
  }
  return {card,show,checkpoint:()=>book?.checkpoint()??'ok',changed(key:string|null){
    if(key!==null&&key!==postKey)return false
    book=undefined
    return true
  }}
}
