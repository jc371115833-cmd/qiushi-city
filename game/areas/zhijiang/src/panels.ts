import {keyLabel} from '../../../engine/controls'
import type {Game} from './game'
import {byId,collection,dist,entrance,places,rooms,serviceFloors,type Place,type Destination} from './campus'
import {pathLength} from './navigation'
import {calibrate,goalIds,stations} from './journal'
import {subjects,type Subject} from './photography'
import {folio,vignette} from './folio'
import {houses} from './sketches'
import {sketchbook} from './sketchbook'
import {screeningClub} from './club'
import {tasks} from './screening'
import type {campusMap} from './map'
import database from './zhijiang.json'

export function get<E extends HTMLElement=HTMLElement>(id:string){return document.getElementById(id) as E}
const num=(n:number)=>String(n).padStart(2,'0')
const timeText=(hour:number,min:number)=>num(hour)+':'+num(min)
const label=(p:Place)=>num(places.indexOf(p)+1)+'　'+p.name
type Events={
  openTravel:()=>void,observe:()=>void,pause:()=>void,travel:(place:Place,toDoor?:boolean)=>void,save:()=>void,notify:(s:string)=>void,
  start:()=>void,abandon:()=>void,startRace:()=>void,stopRace:()=>void,
  card:()=>void,ring:()=>void,shot:(hit:boolean)=>void,quality:()=>boolean,
  photograph:(s:Subject)=>void,tour:()=>void,bookmark:(key:'k'|'r')=>void,
  muted:()=>boolean,toggleSound:()=>void,watch:()=>void
}

export function panels(game:Game,map:ReturnType<typeof campusMap>,events:Events){
  const shade=get('shade'),panel=get('panel'),book=game.journal
  let previous:HTMLElement|null=null
  let timing:{position:HTMLElement,age:number}|undefined
  let low=false
  function close(){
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
  function guide(){
    show('操作与来源',`
      <dl>
        <dt>步行</dt><dd>WASD 移动，Shift 跑，空格跳。拖动画面或用方向键看四周，${keyLabel('perspective')} 循环切换视角，1 跟随，2 第一人称，3 俯瞰。</dd>
        <dt>互动</dt><dd>靠近后按 E。${keyLabel('mount')} 上下车，${keyLabel('buildings')} 进出开放建筑或查看入口。骑行用 W/S 加减速或倒车，A/D 转向。遇到台阶请绕路或下车。</dd>
        <dt>印书票</dt><dd>按 ${keyLabel('missions')} 选月轮藏书票，去四号楼借一对印版，再到五号楼对准两道颜色。可保存图片。</dd>
        <dt>换层</dt><dd>在学生活动中心或访客中心，按 L 或点楼层提示前往负一层。按 ${keyLabel('buildings')} 可直接出楼。</dd>
        <dt>放映</dt><dd>${keyLabel('missions')} 查看月轮放映会。进楼后沿中间过道前行或按 G 到活动点，按 E 互动。放映时空格暂停，方向键切镜头，P 保存剧照，Esc 退出。</dd>
        <dt>探索</dt><dd>M 查地图与找车，${keyLabel('missions')} 接手记，T 设置时段和天气，P 保存照片，${keyLabel('character')} 选角色与起点。</dd>
        <dt>旅行</dt><dd>按 Y 选校区和落点，或在地图中点「旅行」。Esc 暂停或关闭面板，在暂停页看旅行履历。${keyLabel('garage')} 看车库，${keyLabel('hideHud')} 显示或隐藏界面。</dd>
        <dt>存点</dt><dd>室外步行按 ${keyLabel('pin')} 记下当前位置和视角，R 返回。地图里也可以操作。不会改变选角页上的出发地点。</dd>
        <dt>触屏</dt><dd>左手摇杆，右手拖动画面。点下方提示互动，长按「跑」加速。</dd>
        <dt>观光车</dt><dd>M 选「山路观光车」，从正门自动行至桥头。空格停车或继续，按住加速缩短车程。WASD 或摇杆接管驾驶，${keyLabel('mount')} 下车。重新上车可从正门再出发。</dd>
      </dl>
      <button id="quality">${low?'恢复标准画质':'切换轻量画质'}</button>
      <button id="sound">${events.muted()?'打开钟声':'关闭钟声'}</button>
      <p class="fine">地理数据 © OpenStreetMap contributors，改编数据遵循 ODbL 1.0。楼体、坡度与开放范围经过游戏调整。参考资料仅供比对，请勿用于现实导航。</p>
      <button id="data">下载之江地图数据</button><button id="notice">制作与许可</button>
    `)
    get('quality').onclick=()=>{low=events.quality();guide()}
    get('sound').onclick=()=>{events.toggleSound();guide()}
    get('notice').onclick=()=>{
      show('制作与许可','<pre></pre><button id="back">返回指南</button>')
      panel.querySelector('pre')!.textContent=import.meta.env.QIUSHI_NOTICE
      get('back').onclick=guide
    }
    get('data').onclick=()=>{
      const a=document.createElement('a')
      a.download='zhijiang-osm-odbl.json'
      a.href=URL.createObjectURL(new Blob([JSON.stringify(database)],{type:'application/json'}))
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
    }
  }
  function locationMenu(initial?:Place,buildings=false){
    let active=initial??game.station??game.near??places[0]
    const source=buildings?rooms.map(b=>byId(b.room!)):places
    if(!source.includes(active))active=source[0]
    show(buildings?'楼宇入口':'之江导览',`
      <div class="guideGrid">
        <section>
          <div class="map-frame">
            <canvas id="atlas" aria-label="点选地图上的编号，可拖动和缩放"></canvas>
            <div class="zoom">
              <button data-zoom="in" aria-label="放大地图">+</button>
              <button data-zoom="out" aria-label="缩小地图">−</button>
              <button data-zoom="reset" aria-label="显示全图">全</button>
            </div>
          </div>
          <div class="map-key">白箭头 · 你　青点 · 单车　金线 · 路线${book.bookmark?'　橙菱 · 存点':''}</div>
          <div id="detail"></div>
        </section>
        <section id="places">${source.map(p=>'<button data-id="'+p.id+'">'+
          (book.visited.includes(p.id)?'✓ ':'')+label(p)+'</button>').join('')}</section>
      </div>
      <div class="map-actions">
        <button id="travel" class="gold">直达</button>
        <button id="pin">导航</button>
        <button id="worldTravel">旅行</button>
        <button id="bike">找车</button>
        <button id="shuttle">${game.tour?'重坐观光车':'山路观光车'}</button>
        <button id="buildings">${buildings?'全部地点':'楼宇入口'}</button>
        ${game.goal?'<button id="clear">取消导航</button>':''}
        ${!game.room&&!game.inVehicle?'<button id="mark">存点</button>':''}
        ${book.bookmark&&game.checkpoint<0?'<button id="recall">回存点</button>':''}
      </div>
      ${game.checkpoint>=0?'<small>本次骑行尚未结束。直达会中止计时。</small>':''}
    `,'map-panel')
    const atlas=get<HTMLCanvasElement>('atlas')
    const choices=Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-id]'))
    const destination=()=>buildings?entrance(active.id):active
    const draw=map.attach(atlas,p=>{
      if(!source.includes(p))locationMenu(p)
      else select(p)
    })
    function select(p:Place){
      active=p
      const target=destination()
      const path=draw(game.onBike&&'cycleEnd' in target&&target.cycleEnd||target)
      choices.forEach(b=>{
        b.setAttribute('aria-pressed',String(b.dataset.id===p.id))
        if(b.dataset.id===p.id){
          const list=get('places')
          if(b.offsetTop<list.scrollTop||b.offsetTop+b.offsetHeight>list.scrollTop+list.clientHeight)
            list.scrollTop=b.offsetTop
        }
      })
      get('detail').innerHTML='<strong>'+label(p)+'　·　'+(path.length?'沿路 '+Math.round(pathLength(path)):'直线 '+Math.round(dist(game,destination())))+' 米</strong><p>'+
        (buildings?'直达后按互动键进入'+(collection[p.id]??'一层')+'。'+(active.id==='library'?'骑行导航会先带你去台阶下车。':
          p.id==='science'?'入口在四号楼侧面。进门后沿过道到图版架借版。':
          p.id==='seminar'?'带着四号楼的图版到印刷台套印藏书票。':
          serviceFloors[p.id]?'按 L 或点楼层提示到负一层的'+serviceFloors[p.id][1]+'。':''):p.note)+'</p>'
      get('travel').textContent='直达'+destination().name
    }
    choices.forEach(b=>b.onclick=()=>select(byId(b.dataset.id!)))
    get('travel').onclick=()=>{close();events.travel(active,buildings)}
    get('worldTravel').onclick=()=>{close();events.openTravel()}
    get('shuttle').onclick=()=>{close();events.tour()}
    if(get('mark'))get('mark').onclick=()=>{close();events.bookmark('k')}
    if(get('recall'))get('recall').onclick=()=>{close();events.bookmark('r')}
    function guideTo(p:Destination){
      if(game.checkpoint>=0){events.notify('请先结束骑行计时');return}
      if(game.room)game.enter()
      if(game.tour)game.ride()
      game.goal=p;close()
    }
    get('pin').onclick=()=>guideTo(destination())
    get('buildings').onclick=()=>locationMenu(active,!buildings)
    get('bike').onclick=()=>{
      if(game.onBike){events.notify('你已在单车上');return}
      guideTo([...game.bikes].sort((a,b)=>dist(a,game)-dist(b,game))[0])
    }
    if(game.goal)get('clear').onclick=()=>{game.goal=undefined;close()}
    select(active)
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
    get('album').onclick=album
    get('sketchbook').onclick=studies.index
    get('prints').onclick=club.prints
    get('program').onclick=club.program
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
  function download(image:HTMLCanvasElement,name:string){
    const a=document.createElement('a')
    a.href=image.toDataURL();a.download='之江复拍-'+name+'.png';a.click()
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
    if(timing){
      timing.age+=dt
      timing.position.style.left=(50+49*Math.sin(timing.age*2.7))+'%'
    }
  }
  return {journal,album,review,locationMenu,clock,guide,basketball,interact:club.interact,drawHouse:studies.start,close,update,get open(){return !shade.hidden}}
}
