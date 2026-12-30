import {flightGuide} from '../../../ui/roaming/guide'
import {gameKey} from '../../../platform/gameKeys'
import {getControlScheme,keyAction,keyLabel,skipShortcut} from '../../../engine/controls'
import type {Game} from './game'
import {byId,nearConsole,places,type Place} from './campus'
import {guideIntro,guideControls,guideTable} from '../../../ui/guide'
import {get} from './hud'
import {downloadMap} from './home'
import {createTaskDialog} from '../../../ui/tasks/dialog'
import {activities} from './activities'
import {calibrate,stations} from './journal'
import {subjects,type Subject} from './photography'
import {folio,vignette} from './folio'
import {sketchbook} from './sketchbook'
import {leafBook} from './leaf-book'
import {screeningClub} from './club'
import {newsroom} from './newsroom'
import type {createView} from './view'
import {covered,type VoyageLog} from './voyage'
import {crossing} from './river-route'
import {spanOptions,voyageCard} from './river-chart'
import type {campusMap} from './map'
import {hillsideAtlas} from './atlas'

const num=(n:number)=>String(n).padStart(2,'0')
const timeText=(hour:number,min:number)=>num(hour)+':'+num(min)
type Events=Pick<Awaited<ReturnType<typeof createView>>,'speak'|'expose'>&{
  armored:()=>boolean,openTravel:()=>void,openJournal:()=>void,ride:(i:number)=>void,observe:()=>void,pause:()=>void,travel:(place:Place,toDoor?:boolean)=>void,save:()=>void,notify:(s:string)=>void,
  start:()=>void,abandon:()=>void,startRace:()=>void,stopRace:()=>void,
  card:()=>void,ring:()=>void,shot:(hit:boolean)=>void,quality:()=>boolean,
  photograph:(s:Subject)=>void,tour:()=>void,bookmark:(key:'k'|'recall')=>void,
  muted:()=>boolean,toggleSound:()=>void,watch:()=>void,sail:(span:number)=>void
}

export function panels(game:Game,map:ReturnType<typeof campusMap>,events:Events){
  const shade=get('shade'),panel=get('panel'),book=game.journal
  const dialog=createTaskDialog('adventureBoard','missionTitle')
  const {board,page}=dialog
  const atlas=hillsideAtlas(game,map,{...events,missions:journal})
  let previous:HTMLElement|null=null
  let timing:{position:HTMLElement,age:number}|undefined
  let low=false
  function close(){
    if(board.open)board.close()
    if(atlas.active)atlas.close()
    if(shade.hidden)return
    shade.hidden=true
    get('title').inert=get('hud').inert=false
    timing=undefined
    previous?.focus({preventScroll:true})
    previous=null
    panel.replaceChildren()
  }
  function show(title:string,html:string,kind=''){
    if(board.open)board.close()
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
  const paper=newsroom(panel,game,{...events,show,close,journal,map:locationMenu,download})
  function guide(){
    const legacy=getControlScheme()==='legacy'
    const qualityText=()=>low?'恢复标准画质':'切换轻量画质'
    const soundText=()=>events.muted()?'打开钟声':'关闭钟声'
    show('之江操作指南',`
      ${guideIntro('漫游月轮山','从慎思堂出发，为三只旧表校时，或穿过月轮桥廊，到望江台试航。触屏用左手摇杆移动，右手拖动画面。','h3')}
      <div class="guide key-list">${guideTable([
        ['山路漫游',['WASD / 方向键','步行或驾驶，Shift 加速'],['鼠标','移动环视，按住 Alt 点按钮，反引号切换锁定。解锁后拖动或单击恢复锁定'],['滚轮 / 双指','调整镜头距离'],['数字 0','上下车'],['空格','步行或长板起跳，骑车或驾驶时按住刹车，自动观光时停车或继续'],
          [keyLabel('interact'),'与当前地点互动'],[keyLabel('mount'),'上下车或长板，遇阶梯请绕行或下车'],
          [keyLabel('boost'),'步行冲刺 8 秒，停步暂停计时'],[keyLabel('item'),'步行投纸飞机'],
          [keyLabel('wave'),'室外步行时向行人和跑者打招呼'],[keyLabel('punch'),'挥拳'],[keyLabel('kick'),'飞踢'],
          ['巡逻','自由漫游时连续打中行人或高速撞车会引来巡逻员。拐弯避开视线，追逐结束后可快旅和接任务。'],
          [keyLabel('perspective'),'在跟随和第一人称间切换。1 跟随、2 第一人称，3 开关航拍。航拍时移动键只移动镜头'],['6','人像模式'],['P','打开相机，复拍时按快门'],[keyLabel('hideHud'),'收起或显示界面']],
        ['骑行与观光',['W / S','前进或倒车，下坡时松开按键仍会滑行'],['A / D','转向，骑行时避开台阶'],
          ['Shift','加速，触屏长按「加速」或「刹车」'],['观光车','自动从正门开往情人桥，用 WASD 或摇杆接管驾驶']],
        flightGuide(),
        guideControls('找单车、小电驴、长板或乘坐正门至情人桥的观光车'),
        ['导览与存点',['M','按主题查看下一站，图中曲线为沿途地势'],
          ['G','走到室内活动点'],['L','在访客中心和学生活动中心换层'],
          [keyLabel('pin'),'室外步行时记下位置和视角'],[legacy?'脱困':'R','就近复位，骑行计时继续'],
          ['回存点',legacy?'R 返回个人存点':'Shift+R 返回个人存点'],['本校起点','打开更多操作选择起点，取消后继续当前游戏']],
        ['钱塘巡桥',['E','在望江台开始，航行中暂停取景'],['W / S','前进或倒车，按住空格制动'],['A / D','转舵，G 切换航向辅助'],
          ['P','拍摄江景，Esc 结束试航']],
        ['旅行与履历',['Y','跨校旅行，选择校区与到达地点'],['Esc','暂停、查看履历或关闭面板'],[keyLabel('garage'),'打开车库']],
        ['之江手记',[keyLabel('missions'),'校时、骑行、速写、复拍、印书票、寻访古树、巡桥、校刊与放映'],
          ['山窗校刊','到 30 山窗报摊找乔禾，采访同学、选择实景照片并编排头版'],
          ['印书票','到四号楼借一对图版，去五号楼套印两道颜色'],
          ['放映会','收集素材后到小礼堂放映，空格暂停，方向键切镜，P 存剧照，Esc 退出']],
      ])}</div>
      <button id="quality">${qualityText()}</button>
      <button id="sound">${soundText()}</button>
      <p class="fine">地理数据 © OpenStreetMap contributors，改编数据遵循 ODbL 1.0。楼体、坡度与开放范围经过游戏调整，请勿用于现实导航。</p>
      <button id="data">下载之江地图数据</button><button id="notice">制作与许可</button>
    `,'campus-guide')
    const quality=get('quality'),sound=get('sound')
    quality.onclick=()=>{low=events.quality();quality.textContent=qualityText()}
    sound.onclick=()=>{events.toggleSound();sound.textContent=soundText()}
    get('notice').onclick=()=>{
      show('制作与许可','<pre></pre><button id="toGuide">返回指南</button>')
      panel.querySelector('pre')!.textContent=import.meta.env.QIUSHI_NOTICE
      get('toGuide').onclick=guide
    }
    get('data').onclick=downloadMap
  }
  function voyage(log?:VoyageLog){
    if(events.armored())return events.notify('请先降落或按 G 卸甲')
    if(game.patrol?.restrict())return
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
  function locationMenu(initial?:Place,buildings=false,topic=''){
    close()
    atlas.show(initial,buildings,topic)
  }
  function garage(){close();atlas.show(undefined,false,'',true)}
  function present(id:string,focus=true){
    dialog.render(activities(game,id),focus)
  }
  function journal(){
    if(events.armored())return events.notify('请先降落或按 G 卸甲')
    if(game.patrol?.restrict())return
    if(!shade.hidden||atlas.active)close()
    events.pause()
    dialog.show('之江手记','校园委托与活动',true,
      '到访 '+book.visited.length+' / '+places.length+' · 命中 '+book.baskets+' 球')
    present(game.checkpoint>=0?'ascent':'chime',false)
  }
  board.querySelector<HTMLButtonElement>('.close')!.onclick=close
  board.addEventListener('close',()=>{if(!board.open)page.replaceChildren()})
  board.addEventListener('keydown',e=>{
    if(skipShortcut(e)||e.repeat)return
    if(keyAction(gameKey(e))==='missions'){e.preventDefault();close()}
  })
  page.addEventListener('click',e=>{
    const button=(e.target as Element).closest('button')
    if(!button||button.disabled)return
    const {taskPick,act}=button.dataset
    if(taskPick){present(taskPick);return}
    const action=act??''
    if(action==='start'){events.start();present('chime');return}
    if(action==='giveUp'){events.abandon();present('chime');return}
    if(action==='card'){events.card();return}
    if(action==='returnRace'){present('ascent');return}
    close()
    // Some original activity panels use the same action IDs. Retire their
    // preview immediately rather than waiting for the native close event.
    page.replaceChildren()
    switch(action){
      case 'jumpTo':if(game.station)events.travel(game.station);break
      case 'navigate':
        if(game.room)game.enter()
        if(game.tour)game.ride()
        game.goal=undefined
        break
      case 'ascent':events.startRace();break
      case 'stop':events.stopRace();break
      case 'historicAlbum':album();break
      case 'sketchbook':studies.index();break
      case 'prints':club.prints();break
      case 'program':club.program();break
      case 'paper':paper.index();break
      case 'grove':leaves.index();break
      case 'survey':voyage();break
    }
  })
  function album(){
    if(events.armored())return events.notify('请先降落或按 G 卸甲')
    if(game.patrol?.restrict())return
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
      <button id="historicAlbum">相册</button>
    `)
    print.id='print';get('savePrint').before(print)
    get('savePrint').onclick=()=>download(print,s.title)
    get('again').onclick=()=>{close();events.photograph(s)}
    if(next)get('nextPrint').onclick=()=>{close();events.photograph(next)}
    else get('showFolio').onclick=showFolio
    get('historicAlbum').onclick=album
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
  return {journal,paper:paper.index,rubLeaf:leaves.study,voyage,album,review,locationMenu,garage,clock,guide,basketball,interact:club.interact,drawHouse:studies.start,close,update,get open(){return !shade.hidden||board.open||atlas.active}}
}
