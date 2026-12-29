import {atlasView} from '../../../ui/map/atlas'
import {MapDirectory,type MapRow,type Section} from '../../../ui/map/directory'
import {keyAction,skipShortcut} from '../../../engine/controls'
import {byId,collection,dist,entrance,places,rooms,serviceFloors,type Place,type Destination,type Point} from './campus'
import {reliefProfile} from './navigation'
import type {Game} from './game'
import type {campusMap} from './map'
import {get} from './hud'
import {findPlaces,themes} from './directory'
import {covered} from './voyage'
import {spanOptions} from './river-chart'
import {crossing} from './river-route'
import './atlas.css'

interface AtlasActions{
  pause:()=>void
  travel:(place:Place,toDoor?:boolean)=>void
  notify:(s:string)=>void
  bookmark:(key:'k'|'r')=>void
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
const openBuildings=rooms.map(b=>byId(b.room!))
const number=(p:Place)=>String(places.indexOf(p)+1).padStart(2,'0')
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
  atlas.id='atlas'
  atlas.setAttribute('aria-label','之江校园地图')
  atlas.innerHTML=atlasView('之江导览',{preview:true,extraMarks:[['存点','#fa9554']]})
  document.body.append(atlas)
  const title=get('landmarkList').querySelector<HTMLElement>('.find-caption')!
  title.innerHTML=`<select id="mapTheme" aria-label="导览主题">
    <option value="">全部主题</option>${themes.map(theme=>'<option>'+theme.title+'</option>').join('')}
  </select><span id="mapPick">点选预览</span>
  <select id="mapSpan" hidden aria-label="下次试航的桥孔"></select>`
  get('entryPanel').querySelector<HTMLElement>('.find-caption')!.textContent='预览入口 · 可导航、进楼或到门口'
  get('fleetPanel').querySelector<HTMLElement>('.find-caption')!.textContent='点选预览 · 观光车从正门发车'
  get<HTMLInputElement>('find-query').placeholder='站号、旧称、地点或活动'
  get('find-open').setAttribute('aria-label','查找站号、旧称、地点或活动')
  const selectTheme=get<HTMLSelectElement>('mapTheme')
  const box=get('map-box')
  const board=get<HTMLCanvasElement>('big-map')
  const paper=board.parentElement!
  paper.insertAdjacentHTML('beforeend',`<div class="trail-actions">
    <button id="mark">存点</button><button id="recall">回存点</button>
    <button id="clear">取消导航</button><button id="waters">巡桥水域</button>
  </div>`)
  let requested:Place|undefined,visible:Place[]=[],selected:MapRow|undefined
  const sheet=map.attach(board,p=>{
    const row=rows.find(r=>r.index===places.indexOf(p)&&r.section!=='fleet')
    if(row)choose(row)
  })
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
  function stop(p:Place,building=false,objective=false):MapRow{
    return {name:number(p)+'　'+p.name,section:building?'building':'landmark',index:places.indexOf(p),
      hint:building?buildingHint(p):objective?'下一站':p.note.split(/[，。]/)[0],
      symbol:building?'door':'pin',at:building?entrance(p.id):p,seen:book.visited.includes(p.id),objective}
  }
  function list(section:Section):MapRow[]{
    if(section==='fleet'){
      const bikes=game.bikes.map<MapRow>((bike,index)=>({
        name:'单车 '+String(index+1).padStart(2,'0'),section,index,at:bike,symbol:'bike',
        hint:game.riding===index?'骑行中':[...places].sort((a,b)=>dist(a,bike)-dist(b,bike))[0].name+'附近',
      })).sort((a,b)=>dist(game,a.at)-dist(game,b.at))
      return [{name:'山路观光车',section,index:-1,at:byId('gate'),symbol:'car',hint:'正门 → 情人桥 · 可接管'},...bikes]
    }
    if(section==='building')return openBuildings.map(p=>stop(p,true))
    const t=theme(),suggested=t?.title==='钱塘巡桥'&&game.plannedSpan?'river':t?.suggest(book)
    return findPlaces('',places,t).map(p=>stop(p,!!t?.doors,p.id===suggested))
  }
  function close(){
    sheet.full=false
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
  function choose(row:MapRow,focus=false){
    selected=row
    const building=row.section==='building',fleet=row.section==='fleet'
    const p=fleet?undefined:places[row.index]
    const dest:Destination=row.at,goal=game.onBike&&dest.cycleEnd||dest
    const path=sheet.highlight(goal,p,visible,focus)
    const note=p?(building?directions(p):p.note):row.hint
    const direct=fleet?row.index<0?'乘车':'骑上单车':building?'到门口':'直达'
    const canGuide=game.checkpoint<0&&(!fleet||!game.onBike||row.index<0)
    const tag=p&&building?dest.name:row.name
    box.innerHTML=`<div><strong>${row.objective?'下一站 · ':''}${tag}</strong>
      <small class="trail-note">${note}</small></div>
      ${gradient(path,goal,game)}
      ${game.checkpoint>=0?'<small>直达会中止当前骑行计时</small>':''}
      <div class="button-row">
        ${building?'<button id="enterRoom">进楼</button>':''}
        <button class="primary" id="travel" aria-label="${direct} · ${tag}">${direct}</button>
        <button id="pin" ${canGuide?'':'disabled'}>导航</button>
      </div>`
    get('travel').onclick=()=>{
      close()
      if(p)actions.travel(p,building)
      else if(row.index<0)actions.tour()
      else actions.ride(row.index)
    }
    if(building&&p)get('enterRoom').onclick=()=>{
      close();actions.travel(p,true)
      if(game.enter())actions.notify('已进入'+game.interior+' · 按 G 前往活动点')
    }
    get('pin').onclick=()=>guideTo(fleet?{x:dest.x,z:dest.z,name:row.index<0?'观光车 · 正门':row.name}:dest)
    focusRow(row)
  }
  const directory=new MapDirectory({
    position:()=>game,groups:['全部',...themes.map(t=>t.title)],list,
    search(query,group){
      const topic=themes.find(t=>t.title===group),suggested=topic?.suggest(book)
      return findPlaces(query,places,topic).map(p=>stop(p,!!topic?.doors,p.id===suggested))
    },
    matchesEntry:(row,query)=>findPlaces(query,[places[row.index]]).length>0,
    choose(row){
      // A list selection stays inside its chosen tour and current scale.
      // A global search may point outside the current topic, so reset only then.
      if(rows.includes(row)){choose(row);return}
      requested=places[row.index]
      selectTheme.value=''
      directory.reset(row.section)
      choose(row,true)
    },
    changed(section,next){
      const planning=section==='landmark'&&selectTheme.value==='钱塘巡桥'
      log.hidden=plan.hidden=!planning
      get('mapPick').hidden=planning
      sheet.plan=planning?setSpan:undefined
      if(planning)showSpans()
      rows=next
      visible=section==='fleet'?[]:rows.map(row=>places[row.index])
      const match=requested??(selected?.section===section?places[selected.index]:undefined)
      const item=rows.find(r=>!!match&&r.index===places.indexOf(match))??rows.find(r=>r.objective)??rows[0]
      requested=undefined
      for(const b of atlas.querySelectorAll<HTMLButtonElement>('.atlas-list:not([hidden]) button[data-row]')){
        const row=rows[Number(b.dataset.row)]
        if(section==='fleet'){
          if(row.index<0)b.id='shuttle'
          else b.dataset.bike=String(row.index)
        }else{
          b.dataset.id=places[row.index].id
          if(row.objective)b.setAttribute('aria-current','step')
        }
      }
      if(item)choose(item)
      else{
        selected=undefined
        sheet.highlight(undefined,undefined,[])
        box.innerHTML='<strong>没有匹配的开放楼宇</strong><small>可在「查找地点」里搜索室外站点和别名。</small>'
      }
    },
  })
  selectTheme.onchange=()=>{
    selected=undefined
    directory.reset()
    if(selectTheme.value==='钱塘巡桥')sheet.river()
    else sheet.home()
  }
  function show(initial?:Place,buildings=false,topic='',fleet=false){
    actions.pause()
    get('hud').inert=true
    get('mark').hidden=!!game.room||game.inVehicle
    get('recall').hidden=!book.bookmark||game.checkpoint>=0
    get('clear').hidden=!game.goal
    selectTheme.value=topic
    selected=undefined
    requested=initial??(topic?undefined:places.find(p=>p===game.goal)??game.station??game.near)
    if(!atlas.open)atlas.showModal()
    sheet.full=true
    sheet.home()
    directory.reset(fleet?'fleet':buildings?'building':'landmark')
    if(topic==='钱塘巡桥')sheet.river()
    get('find-open').focus({preventScroll:true})
  }
  get('mark').onclick=()=>{close();actions.bookmark('k')}
  get('recall').onclick=()=>{close();actions.bookmark('r')}
  get('clear').onclick=()=>{game.goal=undefined;close()}
  get('waters').onclick=()=>{selectTheme.value='钱塘巡桥';selected=undefined;directory.reset();sheet.river()}
  atlas.addEventListener('click',e=>{
    if(e.target===atlas)return close()
    const id=(e.target as Element).closest<HTMLButtonElement>('[data-act]')?.dataset.act
    switch(id){
      case 'back':close();break
      case 'zoomIn':sheet.changeZoom(1.65);break
      case 'zoomOut':sheet.changeZoom(1/1.65);break
      case 'locate':sheet.focus(game,Math.max(sheet.zoom,2.3));break
      case 'mapHome':sheet.home();break
      case 'fitTrip':sheet.fitTrip();break
      case 'world.travel':close();actions.openTravel();break
      case 'missions':close();actions.missions();break
      case 'progress':close();actions.openJournal();break
    }
  })
  atlas.addEventListener('cancel',e=>{e.preventDefault();close()})
  atlas.addEventListener('keydown',e=>{
    e.stopPropagation()
    if(e.defaultPrevented||e.repeat||skipShortcut(e))return
    const key=keyAction(e.code)
    if(key==='map'||key==='escape'){e.preventDefault();close()}
    if(key==='buildings'||key==='garage')directory.reset(key==='garage'?'fleet':'building')
  })
  return {show,close,get active(){return atlas.open}}
}
