import {keyLabel} from '../../../engine/controls'
import type {Game} from './game'
import {byId,nearConsole,places,type Place} from './campus'
import {guideIntro,guideControls,guideTable} from '../../../ui/guide'
import {get} from './hud'
import {downloadMap} from './home'
import {hillsideAtlas} from './atlas'
import {calibrate,goalIds,stations} from './journal'
import {subjects,type Subject} from './photography'
import {folio,vignette} from './folio'
import {houses} from './sketches'
import {sketchbook} from './sketchbook'
import {leafBook} from './leaf-book'
import {screeningClub} from './club'
import {newsroom} from './newsroom'
import type {createView} from './view'
import {tasks} from './screening'
import {covered,type VoyageLog} from './voyage'
import {crossing} from './river-route'
import {spanOptions,voyageCard} from './river-chart'
import type {campusMap} from './map'

const num=(n:number)=>String(n).padStart(2,'0')
const timeText=(hour:number,min:number)=>num(hour)+':'+num(min)
type Events=Pick<Awaited<ReturnType<typeof createView>>,'speak'|'expose'>&{
  openTravel:()=>void,openJournal:()=>void,ride:(i:number)=>void,observe:()=>void,pause:()=>void,travel:(place:Place,toDoor?:boolean)=>void,save:()=>void,notify:(s:string)=>void,
  start:()=>void,abandon:()=>void,startRace:()=>void,stopRace:()=>void,
  card:()=>void,ring:()=>void,shot:(hit:boolean)=>void,quality:()=>boolean,
  photograph:(s:Subject)=>void,tour:()=>void,bookmark:(key:'k'|'r')=>void,
  muted:()=>boolean,toggleSound:()=>void,watch:()=>void,sail:(span:number)=>void
}

export function panels(game:Game,map:ReturnType<typeof campusMap>,events:Events){
  const shade=get('shade'),panel=get('panel'),book=game.journal
  let previous:HTMLElement|null=null
  let timing:{position:HTMLElement,age:number}|undefined
  let low=false
  function close(){
    if(atlas.active)atlas.close()
    shade.hidden=true
    get('title').inert=get('hud').inert=false
    timing=undefined
    previous?.focus({preventScroll:true})
    previous=null
    panel.replaceChildren()
  }
  function show(title:string,html:string,kind=''){
    events.pause()
    if(shade.hidden)previous=document.activeElement as HTMLElement
    get('title').inert=get('hud').inert=true
    shade.hidden=false
    timing=undefined
    panel.className=kind
    panel.innerHTML='<button class="close" aria-label="关闭">×</button><h2 id="heading">'+title+'</h2>'+html
    panel.querySelector<HTMLButtonElement>('.close')!.onclick=close
    panel.scrollTop=0;panel.focus()
  }
  const club=screeningClub(panel,game,{show,close,journal,map:locationMenu,watch:events.watch,save:events.save,travel:events.travel})
  const studies=sketchbook(panel,game,{show,close,journal,map:locationMenu,observe:events.observe,save:events.save,travel:events.travel})
  const leaves=leafBook(panel,game,{show,close,journal,map:locationMenu,save:events.save,travel:events.travel,download})
  const atlas=hillsideAtlas(game,map,{...events,missions:journal})
  const paper=newsroom(panel,game,{...events,show,close,journal,map:locationMenu,download})
  function locationMenu(initial?:Place,buildings=false,topic=''){
    if(!shade.hidden)close()
    atlas.show(initial,buildings,topic)
  }
  function guide(){
    show('之江操作指南',`
      ${guideIntro('漫游月轮山','沿红砖楼群走上中心草坪，或穿过月轮桥廊，到望江台试航。触屏用左手摇杆移动，右手拖动画面。')}
      <div class="guide key-list">${guideTable([
        ['山路漫游',['WASD','步行或驾驶，Shift 加速'],['鼠标 / 方向键','环顾。反引号锁定或释放鼠标'],['数字 0','上下车'],['空格','跳跃，或停车、继续观光'],
          [keyLabel('interact'),'与当前地点互动'],[keyLabel('mount'),'上下车，单车遇阶梯请绕行或下车'],
          [keyLabel('perspective'),'切换镜头，1 跟随、2 第一人称、3 俯瞰'],['P','保存照片'],[keyLabel('hideHud'),'收起或显示界面']],
        guideControls('找单车或乘坐正门至情人桥的观光车'),
        ['导览与存点',['M','按主题查看下一站，图中曲线为沿途地势'],
          ['G','走到室内活动点'],['L','在访客中心和学生活动中心换层'],
          [keyLabel('pin'),'室外步行时记下位置和视角'],[keyLabel('reset'),'返回个人存点，不改变本校起点']],
        ['钱塘巡桥',['E','在望江台开始，航行中暂停取景'],['W / S','前进或倒车，按住空格制动'],['A / D','转舵，G 切换航向辅助'],
          ['P','拍摄江景，Esc 结束试航']],
        ['旅行与履历',['Y','跨校旅行，选择校区与到达地点'],['Esc','暂停、查看履历或关闭面板'],[keyLabel('garage'),'打开车库']],
        ['之江手记',[keyLabel('missions'),'校时、速写、复拍、印书票、巡桥与放映'],
          ['山窗校刊','到 30 山窗报摊找乔禾，采访同学、选择实景照片并编排头版'],
          ['印书票','到四号楼借一对图版，去五号楼套印两道颜色'],
          ['放映会','收集素材后到小礼堂放映，空格暂停，方向键切镜，P 存剧照，Esc 退出']],
      ])}</div>
      <button id="quality">${low?'恢复标准画质':'切换轻量画质'}</button>
      <button id="sound">${events.muted()?'打开钟声':'关闭钟声'}</button>
      <p class="fine">地理数据 © OpenStreetMap contributors，改编数据遵循 ODbL 1.0。楼体、坡度与开放范围经过游戏调整，请勿用于现实导航。</p>
      <button id="data">下载之江地图数据</button><button id="notice">制作与许可</button>
    `,'field-guide')
    get('quality').onclick=()=>{low=events.quality();guide()}
    get('sound').onclick=()=>{events.toggleSound();guide()}
    get('notice').onclick=()=>{
      show('制作与许可','<pre></pre><button id="toGuide">返回指南</button>')
      panel.querySelector('pre')!.textContent=import.meta.env.QIUSHI_NOTICE
      get('toGuide').onclick=guide
    }
    get('data').onclick=downloadMap
  }
  function voyage(log?:VoyageLog){
    const atDesk=!game.inVehicle&&!game.room&&nearConsole(game)
    const route=log??book.voyage
    const best=book.voyage
    const spans=covered(best)
    show(log?'模型艇已靠泊':'钱塘巡桥',`
      <div id="riverCard"></div>
      ${route?`<p class="trip-data">${log?'本次航迹':'最佳航迹'} · 第 ${route.span} 孔 · ${route.metres} 米 · ${route.seconds.toFixed(1)} 秒</p>`:''}
      ${log?`<p>从水面仰看，桁梁托着两层交通。上层走汽车，下层通火车。图上朱红色的线是你刚才驶过的航迹。</p>
        <p>最快 ${best!.seconds.toFixed(1)} 秒 · 手记保留最快航迹和所有已巡桥孔。</p>`:
        `<p>月轮桥廊展示了钱塘江大桥的三角桁架。到望江台遥控模型艇，从江面看上层公路与下层铁路。</p>
        <p>先驶到红白标尺旁的金圈，按住制动抄表。穿过任一桥孔，再驶入南岸双栈桥，停稳系缆。</p>
        <p class="fine">W/S 进退，A/D 手动转舵，G 切换航向辅助。空格制动，E 暂停，P 拍照，Esc 返回。触屏可按住相应按钮。航线和操控桌是游戏设定。</p>`}
      <div class="bridge-record">
        <span id="coverage">已巡 ${spans.length} / ${crossing.spans} 孔</span>
        ${atDesk?`<label>下次航向 <select id="pilotTarget">${spanOptions(spans)}</select></label>`:
          '<span>到望江台可选桥孔</span>'}
      </div>
      ${atDesk?`<button class="gold" id="launchBoat">${log?'再航一次':'开始试航'}</button>`:
        '<button class="gold" id="goRiver">直达望江台</button><button id="showRiver">查看步道</button>'}
      ${route?'<button id="saveVoyage">保存航迹图</button>':''}
      <button id="returnBank">${atDesk?'返回望江台':'继续漫游'}</button>
    `,'voyage-panel')
    const card=voyageCard(route,spans)
    card.setAttribute('aria-label','从北埠经水尺和钱塘江大桥至南埠的模型艇航迹')
    get('riverCard').append(card)
    if(atDesk){
      const choice=get<HTMLSelectElement>('pilotTarget')
      function preview(){
        const target=Number(choice.value)
        const next=target?voyageCard(undefined,spans,target):card
        if(target)next.setAttribute('aria-label','第 '+target+' 孔试航路线示意图')
        get('riverCard').replaceChildren(next)
        if(route)get('saveVoyage').textContent=target?'保存原航迹图':'保存航迹图'
      }
      choice.onchange=()=>{
        game.plannedSpan=Number(choice.value)
        preview()
      }
      if(game.plannedSpan){
        choice.value=String(game.plannedSpan)
        preview()
      }
      get('launchBoat').onclick=()=>{close();events.sail(Number(choice.value))}
    }else{
      get('goRiver').onclick=()=>{close();events.travel(byId('river'))}
      get('showRiver').onclick=()=>locationMenu(undefined,false,'钱塘巡桥')
    }
    if(route)get('saveVoyage').onclick=()=>download(card,'钱塘巡桥','之江航迹')
    get('returnBank').onclick=close
  }
  function journal(){
    const target=game.station
    if(game.checkpoint>=0){
      show('骑上月轮山','<p>按顺序通过山路上的金色路标。下车、直达或回到选角页都会中止计时。</p>'+
        '<button class="gold" id="continue">继续骑行</button><button id="stop">结束计时</button>')
      get('continue').onclick=close
      get('stop').onclick=()=>{events.stopRace();close()}
      return
    }
    show('之江手记',`
      <div class="journal-links">
        <div class="summary">到访 ${book.visited.length} / ${places.length}　·　命中 ${book.baskets} 球</div>
        <button id="sketchbook">山居速写　${book.sketches.length} / ${houses.length}</button>
        <button id="prints">藏书票　${book.prints?.length??0} / 3</button>
        <button id="survey">钱塘巡桥　${book.voyage?book.voyage.seconds.toFixed(1)+' 秒':'试航'}</button>
        <button id="grove">古树寻访　${book.leaves?.length??0} / 2</button>
        <button id="paper">山窗校刊　${book.paper?.draft?'在编':(book.paper?.issues.length??0)+' / 2'}</button>
        <button id="album">古建复拍　${book.photos.length} / ${subjects.length}</button>
      </div>
      <button id="program" class="admit">月轮放映会　${book.clips.length} / ${tasks.length}<span>筹备短片　›</span></button>
      <h3>之江校时　${book.complete?'✓':''}</h3>
      <p>钟楼的指针停住了。按线索拨准三只旧表，回到草坪，唤醒同怀堂的钟声。</p>
      <ol class="tasks">${goalIds.map((id,i)=>'<li class="'+(id===target?.id?'current':'')+'">'+
        ((target?i<book.next:book.complete)?'✓ ':'')+byId(id).name+'</li>').join('')}</ol>
      ${target?`<button class="gold" id="jumpTo">直达${target.name}</button><button id="navigate">沿路前往</button><button id="giveUp">放弃校时</button>`:
        '<button class="gold" id="start">'+(book.complete?'再次校时':'开始校时')+'</button>'}
      ${book.complete?'<button id="card">保存明信片</button>':''}
      <h3>骑上月轮山</h3>
      <p>从正门骑至图书馆。依次穿过金色路标，争取更短的上山时间。计时赛期间暂停校时。</p>
      <button id="ascent">从正门起跑</button>　${book.best?'最佳 '+book.best.toFixed(2)+' 秒':''}
      <p class="fine">校时进度和最佳成绩自动保存在本机。刷新不会保留进行中的骑行计时。</p>
    `)
    if(target){
      get('jumpTo').onclick=()=>{close();events.travel(target)}
      get('navigate').onclick=()=>{if(game.room)game.enter();if(game.tour)game.ride();game.goal=undefined;close()}
      get('giveUp').onclick=()=>{events.abandon();journal()}
    }else get('start').onclick=()=>{events.start();journal()}
    if(book.complete)get('card').onclick=events.card
    get('paper').onclick=paper.index
    get('grove').onclick=leaves.index
    get('album').onclick=album
    get('sketchbook').onclick=studies.index
    get('prints').onclick=club.prints
    get('program').onclick=club.program
    get('survey').onclick=()=>voyage()
    get('ascent').onclick=()=>{close();events.startRace()}
  }
  function album(){
    const complete=book.photos.length===subjects.length
    show('古建复拍',`
      <div class="summary">${complete?'六处齐备 · 月轮拾景':'已拍 '+book.photos.length+' / '+subjects.length+'　·　集齐六处，解锁《月轮拾景》插画'}</div>
      <p>选一处机位，拖动镜头或用方向键对准细节。圆环变金色时，点快门或按 P。</p>
      <div class="exposures">${subjects.map(s=>'<button data-photo="'+s.id+'"><strong>'+
        (book.photos.includes(s.id)?'<b aria-label="已完成">✓</b>':'')+byId(s.id).name+'</strong><span>'+s.title+'</span></button>').join('')}</div>
      <p class="fine">手记只记录完成的机位，照片请在拍摄后保存。</p>
      ${complete?'<button id="showFolio" class="gold">查看月轮拾景</button>':''}
      <button id="returnJournal">返回手记</button>
    `,'album')
    if(complete)get('showFolio').onclick=showFolio
    get('returnJournal').onclick=journal
    for(const s of subjects){
      const button=panel.querySelector<HTMLButtonElement>('[data-photo="'+s.id+'"]')!
      button.prepend(vignette(s))
      button.onclick=()=>{close();events.photograph(s)}
    }
  }
  function download(image:HTMLCanvasElement,name:string,prefix='之江复拍'){
    const a=document.createElement('a')
    a.href=image.toDataURL();a.download=prefix+'-'+name+'.png';a.click()
  }
  function showFolio(){
    show('月轮拾景','<button id="saveFolio" class="gold">保存插画</button><button id="backToAlbum">返回相册</button>')
    const poster=folio()
    poster.id='folio'
    poster.setAttribute('aria-label','古建复拍六景插画')
    get('saveFolio').before(poster)
    get('saveFolio').onclick=()=>download(poster,'月轮拾景')
    get('backToAlbum').onclick=album
  }
  function review(s:Subject,print:HTMLCanvasElement){
    const next=subjects.find(item=>!book.photos.includes(item.id))
    show(s.title,`
      <div class="summary">${next?'古建复拍　'+book.photos.length+' / '+subjects.length:'月轮拾景　·　六处齐备'}</div>
      <p>${s.note}</p>
      <button id="savePrint" class="gold">保存照片</button>
      <button id="again">重拍</button>
      ${next?'<button id="nextPrint">下一处</button>':'<button id="showFolio">查看月轮拾景</button>'}
      <button id="album">相册</button>
    `)
    print.id='print';get('savePrint').before(print)
    get('savePrint').onclick=()=>download(print,s.title)
    get('again').onclick=()=>{close();events.photograph(s)}
    if(next)get('nextPrint').onclick=()=>{close();events.photograph(next)}
    else get('showFolio').onclick=showFolio
    get('album').onclick=album
  }
  function clock(){
    const p=game.station
    if(!p||!game.atStation)return
    if(p.id==='clock'){events.ring();return}
    const target=stations[book.next]
    let hour=12,minute=0
    show(p.name+' · 校时',`
      <p class="clue">${target.clue}</p>
      <div class="dial-row"><div class="dial">
        ${Array.from({length:12},(_,i)=>'<span style="--a:'+i*30+'deg">'+(i||12)+'</span>').join('')}
        <i id="hours"></i><i id="minutes"></i></div>
        <section class="wind">
          <div><button id="hourDown" aria-label="减一小时">−</button>时针<button id="hourUp" aria-label="加一小时">+</button></div>
          <div><button id="minDown" aria-label="减五分钟">−</button>分针<button id="minUp" aria-label="加五分钟">+</button></div>
          <output id="reading"></output>
          <button id="check" class="gold">校对时间</button>
        </section>
      </div>
      <p id="reply" role="status">时针每次走一小时，分针每次走五分钟。</p>
    `,'clock-panel')
    function move(h:number,m:number){
      hour=(hour+h+11)%12+1;minute=(minute+m+60)%60
      get('hours').style.transform='rotate('+(hour*30+minute*.5)+'deg)'
      get('minutes').style.transform='rotate('+minute*6+'deg)'
      get('reading').textContent=timeText(hour,minute)
    }
    move(0,0)
    get('hourDown').onclick=()=>move(-1,0)
    get('hourUp').onclick=()=>move(1,0)
    get('minDown').onclick=()=>move(0,-5)
    get('minUp').onclick=()=>move(0,5)
    get('check').onclick=()=>{
      if(!calibrate(book,p.id,hour,minute)){
        get('reply').textContent=hour===target.hour?'时针对了，再核对分针。':'再算一算小时，下午用十二小时制。'
        return
      }
      events.save();game.goal=undefined;close()
      events.notify('校时成功，下一站 · '+game.station!.name)
    }
  }
  function basketball(){
    show('风雨操场 · 定点投篮',`
      <p>光标进入金色区时出手。</p>
      <div id="gauge"><i></i></div><button id="shoot" class="gold">投篮</button>
    `)
    timing={position:panel.querySelector('#gauge i')!,age:0}
    get('shoot').onclick=()=>{
      const hit=!!timing&&Math.abs(Math.sin(timing.age*2.7))<.26
      close();events.shot(hit)
    }
  }
  function update(dt:number){
    if(!shade.hidden)paper.update(dt)
    if(timing){
      timing.age+=dt
      timing.position.style.left=(50+49*Math.sin(timing.age*2.7))+'%'
    }
  }
  return {journal,paper:paper.index,album,review,voyage,locationMenu,fleet:()=>atlas.show(undefined,false,'',true),clock,guide,basketball,interact:club.interact,drawHouse:studies.start,rubLeaf:leaves.study,close,update,get open(){return !shade.hidden||atlas.active}}
}
