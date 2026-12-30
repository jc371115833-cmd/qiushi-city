import {gameKey} from '../../../platform/gameKeys'
import {atlasView} from '../../../ui/map/atlas'
import {MapDirectory,type MapRow} from '../../../ui/map/directory'
import {keyAction,skipShortcut} from '../../../engine/controls'
import {byId,collection,dist,passable,places,serviceFloors,type Place,type Destination,type Point} from './campus'
import {reliefProfile} from './navigation'
import type {Game} from './game'
import type {campusMap} from './map'
import {get} from './hud'
import {mountainDirectory,plan as routePlan,themes,waypoint} from './directory'
import {covered} from './voyage'
import {spanOptions} from './river-chart'
import {crossing} from './river-route'
import './atlas.css'

interface AtlasActions{
  pause:()=>void
  travel:(place:Place,toDoor?:boolean)=>void
  notify:(s:string)=>void
  bookmark:(key:'k'|'recall')=>void
  openTravel:()=>void
  openJournal:()=>void
  missions:()=>void
  tour:()=>void
  ride:(i:number)=>void
}

function gradient(path:Point[],target:Point,game:Game){
  if(!path.length)return '<small>直线 '+Math.round(dist(game,target))+' 米</small>'
  const {samples,rise,fall,metres}=reliefProfile(path)
  if(metres<1)return '<small>已在目的地附近</small>'
  const min=Math.min(...samples.map(p=>p.height)),max=Math.max(min+5,...samples.map(p=>p.height))
  const plot=samples.map(p=>(p.metres/metres*240).toFixed(1)+','+(29-25*(p.height-min)/(max-min)).toFixed(1)).join(' ')
  const text='沿路 '+Math.round(metres)+' 米　↑ '+Math.round(rise)+' 米　↓ '+Math.round(fall)+' 米'
  return `<div class="trail-grade">
    <svg viewBox="0 0 240 32" role="img" aria-label="游戏地形，${text.replace('↑','累计上升').replace('↓','下降')}" preserveAspectRatio="none">
      <polygon points="0,32 ${plot} 240,32" fill="#70e1bf30"/>
      <polyline points="${plot}" stroke="#70e1bf" fill="none" stroke-width="2" vector-effect="non-scaling-stroke"/>
    </svg><small>${text}</small></div>`
}
function buildingHint(p:Place){
  return serviceFloors[p.id]?.join(' / ')??collection[p.id]??'一层'
}
function directions(p:Place){
  if(p.id==='library')return '骑车到台阶前下车，步行上楼。'
  if(p.id==='science')return '侧门进入，沿过道到图版架借版。'
  if(p.id==='seminar')return '带着四号楼的图版到印刷台套印藏书票。'
  if(serviceFloors[p.id])return '按 L 或点楼层提示到负一层的'+serviceFloors[p.id][1]+'。'
  return '由入口进入'+buildingHint(p)+'。'
}

export function hillsideAtlas(game:Game,map:ReturnType<typeof campusMap>,actions:AtlasActions){
  const atlas=document.createElement('dialog')
  const book=game.journal
  atlas.id='atlas';atlas.dataset.qsUi=''
  atlas.setAttribute('aria-label','之江校园地图')
  atlas.innerHTML=atlasView('之江导览',{extraMarks:[['存点','#fa9554']]})
  document.body.append(atlas)
  const title=get('landmarkList').querySelector<HTMLElement>('.find-caption')!
  title.innerHTML=`<select id="mapTheme" aria-label="导览主题">
    <option value="">全部主题</option>${themes.map(theme=>'<option>'+theme.title+'</option>').join('')}
  </select><span id="mapPick">点选预览</span>
  <select id="mapSpan" hidden aria-label="下次试航的桥孔"></select>`
  get('entryPanel').querySelector<HTMLElement>('.find-caption')!.textContent='预览入口 · 可导航、进楼或到门口'
  get('fleetPanel').querySelector<HTMLElement>('.find-caption')!.textContent='点名称预览 · 点「骑上」上车，观光车从正门发车'
  get<HTMLInputElement>('find-query').placeholder='站号、旧称、地点或活动'
  get('find-open').setAttribute('aria-label','查找站号、旧称、地点或活动')
  const selectTheme=get<HTMLSelectElement>('mapTheme')
  const box=get('map-box')
  const board=get<HTMLCanvasElement>('big-map')
  const paper=board.parentElement!
  paper.insertAdjacentHTML('beforeend',`<div class="trail-actions">
    <button id="mark">存点</button><button id="recall">回存点</button>
    <button id="waters">巡桥水域</button>
  </div>`)
  const sheet=map.attach(board)
  const source=mountainDirectory(game)
  let requested:Place|undefined
  let rows:MapRow[]=[]
  const theme=()=>themes.find(t=>t.title===selectTheme.value)
  const plan=get<HTMLSelectElement>('mapSpan')
  const log=document.createElement('div')
  log.id='spanLog';log.hidden=true
  log.innerHTML='<div><strong></strong><small>北岸 → 南岸</small></div>'
  const buttons=Array.from({length:crossing.spans},(_,i)=>{
    const b=document.createElement('button')
    b.textContent=String(i+1).padStart(2,'0')
    b.onclick=()=>{setSpan(i+1);sheet.river()}
    log.append(b)
    return b
  })
  get('landmarkList').append(log)
  function showSpans(){
    const seen=covered(book.voyage)
    plan.innerHTML=spanOptions(seen)
    plan.value=String(game.plannedSpan)
    log.querySelector('strong')!.textContent=`已巡 ${seen.length} / ${crossing.spans} 孔`
    buttons.forEach((button,i)=>{
      const done=seen.includes(i+1)
      button.classList.toggle('surveyed',done)
      button.setAttribute('aria-pressed',String(i+1===game.plannedSpan))
      button.setAttribute('aria-label',`第 ${i+1} 孔 · ${done?'已巡':'未巡'}`)
    })
  }
  function setSpan(n:number){
    game.plannedSpan=n
    // The gallery is an optional stop. A planned crossing always departs
    // from the terrace, even if the player hasn't visited the gallery yet.
    requested=byId('river')
    directory.reset()
  }
  plan.onchange=()=>{setSpan(Number(plan.value));sheet.river()}
  function close(){
    sheet.full=false
    directory.hide(true)
    if(atlas.open)atlas.close()
    get('hud').inert=false
    get('world').focus({preventScroll:true})
  }
  function guideTo(p:Destination){
    if(game.checkpoint>=0){actions.notify('请先结束骑行计时');return}
    if(game.room)game.enter()
    if(game.tour)game.ride()
    game.goal=p;close()
  }
  function focusRow(row:MapRow){
    const buttons=atlas.querySelectorAll<HTMLButtonElement>('.atlas-list:not([hidden]) [data-row]')
    for(const button of buttons){
      const item=rows[Number(button.dataset.row)]
      const active=item?.index===row.index&&item?.section===row.section
      button.setAttribute('aria-pressed',String(active))
      if(active)button.scrollIntoView({block:'nearest'})
    }
  }
  function fit(){
    const {selected,preview}=sheet
    const goal=selected?waypoint(selected):game.target??game.station
    if(!goal)return
    const path=preview?.ride??map.guide.line
    if(path.length<2||dist(game,goal)<14)sheet.focus(goal,2.65)
    else sheet.fitRoute([...path,...(preview?.walk??[])])
  }
  function clearSelection(){
    sheet.selected=sheet.preview=undefined
    const goal=game.target??game.station
    atlas.querySelector<HTMLButtonElement>('[data-act=fitTrip]')!.hidden=!goal
    box.innerHTML=`<div class="map-intro"><strong></strong><small>拖动浏览 · 缩放查看细节 · 点地图选目的地</small></div>
      ${game.goal?'<div class="button-row"><button data-act="unpin">取消导航</button></div>':''}`
    box.querySelector('strong')!.textContent=goal?'导航至 · '+(goal.name??'下一站'):'之江校区'
    for(const button of atlas.querySelectorAll('[data-row][aria-pressed=true]'))button.setAttribute('aria-pressed','false')
  }
  function transfer(row:MapRow,porch=false){
    if(row.reference||row.section!=='fleet'&&row.index<0)return
    close()
    if(game.patrol?.restrict())return
    if(row.section==='fleet'){
      if(row.model==='bus')actions.tour()
      else actions.ride(row.index)
      return
    }
    const building=row.section==='building'
    actions.travel(places[row.index],building)
    if(building&&!porch&&game.enter())actions.notify('已进入'+game.interior+' · 按 G 前往活动点')
  }
  function choose(row:MapRow,focus=true){
    const building=row.section==='building',fleet=row.section==='fleet'
    const p=fleet?undefined:places[row.index]
    const dest=waypoint(row),preview=routePlan(game,dest)
    sheet.selected=row;sheet.preview=preview
    atlas.querySelector<HTMLButtonElement>('[data-act=fitTrip]')!.hidden=false
    const note=p?(building?directions(p):p.note):row.hint
    const tag=(row.number?row.number+' · ':'')+row.name
    const bus=row.model==='bus'
    const direct=fleet?bus?'乘坐':row.model==='board'?'上长板':'骑上'+row.status:building?'到门口':'快旅'
    const canGuide=game.checkpoint<0&&(!fleet||!game.onBike||row.index<0)
    const quick=!row.reference&&(fleet||!!p)
    const trail=preview.walk.length?[...preview.ride,...preview.walk.slice(1)]:preview.ride
    box.innerHTML=`<div class="map-intro"><strong>${row.objective?'下一站 · ':''}${tag}</strong>
      <small class="trail-note">${note}</small></div>
      ${gradient(trail,dest,game)}
      ${preview.walk.length?'<small>骑行至台阶，换步行至楼门</small>':''}
      ${game.checkpoint>=0&&quick?'<small>快旅会中止当前骑行计时</small>':''}
      <div class="button-row">
        ${building&&quick?'<button id="enterRoom" data-map-transfer data-act="travel">进楼</button>':''}
        ${quick?`<button id="${bus?'shuttle':'travel'}" data-act="${building?'porch':'travel'}" data-map-transfer aria-label="${direct} · ${tag}">${direct}</button>`:''}
        <button class="primary" data-act="route" id="pin" ${canGuide?'':'disabled'}>导航</button>
      </div>`
    focusRow(row)
    if(focus)fit()
    else sheet.render()
  }
  const directory=new MapDirectory({
    ...source,position:()=>game,rooms:true,transfer,
    list:section=>source.list(section,section==='landmark'?theme():undefined),
    choose(row){
      if(!rows.includes(row)){
        selectTheme.value=''
        directory.reset(row.section)
      }
      choose(row)
    },
    changed(section,next){
      const topic=section==='landmark'?theme():undefined
      const planning=topic?.title==='钱塘巡桥'
      log.hidden=plan.hidden=!planning
      get('mapPick').hidden=planning
      sheet.plan=planning?setSpan:undefined
      if(planning)showSpans()
      rows=next
      sheet.visible=section==='fleet'?[]:rows.map(row=>places[row.index])
      const item=rows.find(r=>requested&&r.index===places.indexOf(requested))??
        (topic||section==='building'?rows.find(r=>r.objective)??rows[0]:undefined)
      requested=undefined
      for(const b of atlas.querySelectorAll<HTMLButtonElement>('.atlas-list:not([hidden]) button[data-row]')){
        const row=rows[Number(b.dataset.row)]
        if(section==='fleet'){
          if(row.index>=0)b.dataset.bike=String(row.index)
          const quick=b.parentElement?.querySelector<HTMLButtonElement>('[data-map-transfer]')
          if(quick){
            const verb=row.model==='bus'?'乘坐':row.model==='board'?'上板':'骑上'
            quick.textContent=verb
            quick.setAttribute('aria-label',verb+' · '+row.name)
          }
        }else{
          b.dataset.id=places[row.index].id
          if(row.objective)b.setAttribute('aria-current','step')
        }
      }
      if(item)choose(item,false)
      else{
        clearSelection()
        if(!rows.length)box.innerHTML='<strong>没有匹配的开放楼宇</strong><small>可在「查找地点」里搜索室外站点和别名。</small>'
        sheet.render()
      }
    },
  })
  sheet.onPick=(point,place)=>{
    if(place){
      const row=rows.find(r=>r.section!=='fleet'&&r.index===places.indexOf(place))
      if(row)choose(row)
      return
    }
    if(directory.section!=='landmark'||theme())return
    if(!passable(point.x,point.z)){
      box.querySelector('small')!.textContent='请在校园内可步行的地面标记'
      return
    }
    choose({section:'landmark',index:-1,name:'自定义标记',symbol:'pin',hint:'',at:point})
  }
  selectTheme.onchange=()=>{
    directory.reset()
    if(selectTheme.value==='钱塘巡桥')sheet.river()
    else sheet.home()
  }
  function show(initial?:Place,buildings=false,topic='',fleet=false){
    actions.pause()
    get('hud').inert=true
    get('mark').hidden=!!game.room||game.inVehicle||game.checkpoint>=0
    get('recall').hidden=!book.bookmark||game.checkpoint>=0
    selectTheme.value=topic
    requested=initial
    if(!atlas.open)atlas.showModal()
    sheet.full=true
    sheet.home()
    directory.reset(fleet?'fleet':buildings?'building':'landmark')
    if(topic==='钱塘巡桥')sheet.river()
    else if(initial||(!topic&&!buildings&&!fleet&&(game.goal||game.station)))fit()
    get('find-open').focus({preventScroll:true})
  }
  get('mark').onclick=()=>{close();actions.bookmark('k')}
  get('recall').onclick=()=>{close();actions.bookmark('recall')}
  get('waters').onclick=()=>{selectTheme.value='钱塘巡桥';directory.reset();sheet.river()}
  atlas.addEventListener('click',e=>{
    if(e.target===atlas)return close()
    const id=(e.target as Element).closest<HTMLButtonElement>('[data-act]')?.dataset.act
    switch(id){
      case 'back':close();break
      case 'zoomIn':sheet.changeZoom(1.65);break
      case 'zoomOut':sheet.changeZoom(1/1.65);break
      case 'locate':sheet.focus(game,Math.max(sheet.zoom,2.3));break
      case 'mapHome':clearSelection();sheet.home();break
      case 'fitTrip':fit();break
      case 'travel':case 'porch':if(sheet.selected)transfer(sheet.selected,id==='porch');break
      case 'route':if(sheet.selected)guideTo(waypoint(sheet.selected));break
      case 'unpin':game.goal=undefined;map.update();clearSelection();sheet.home();break
      case 'world.travel':close();actions.openTravel();break
      case 'missions':close();actions.missions();break
      case 'progress':close();actions.openJournal();break
    }
  })
  atlas.addEventListener('cancel',e=>{e.preventDefault();close()})
  atlas.addEventListener('keydown',e=>{
    e.stopPropagation()
    if(e.defaultPrevented||e.repeat||skipShortcut(e))return
    const key=keyAction(gameKey(e))
    if(key==='map'||key==='escape'){e.preventDefault();close()}
    if(key==='buildings'||key==='garage')directory.reset(key==='garage'?'fleet':'building')
  })
  return {show,close,get active(){return atlas.open}}
}
