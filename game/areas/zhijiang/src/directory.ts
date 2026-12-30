import {matches,vehicleTerms,type MapRow,type Section} from '../../../ui/map/directory'
import {personalName} from '../../../engine/physics/wheels'
import {byId,collection,dist,entrance,places,rooms,serviceFloors,type Destination,type Place} from './campus'
import type {Game} from './game'
import {route} from './route'

import {address,allActivities,archive,bookDesks,extras,headings,tasks} from './screening'
import {houses,nextHouse} from './sketches'
import {goalIds,type Journal} from './journal'
import {subjects} from './photography'
import {designs} from './plates'
import {grove} from './grove'
import {nextDesk,staff} from './gazette'

// A suggestion is only a highlight. Opening the map cannot start an
// activity, visit a place or write to the journal.
type Theme={
  title:string,doors:boolean,stops:string[],suggest:(book:Journal)=>string|undefined
}
export const themes:Theme[]=[
  {title:'之江校时',doors:false,stops:goalIds,
    suggest:b=>b.next<0&&b.complete?undefined:goalIds[Math.max(b.next,0)]},
  {title:'古建复拍',doors:false,stops:subjects.map(s=>s.id),
    suggest:b=>subjects.find(s=>!b.photos.includes(s.id))?.id},
  {title:'山居速写',doors:false,stops:houses.map(h=>h.id),
    suggest:b=>nextHouse(b.sketches)?.id},
  {title:'钱塘巡桥',doors:false,stops:['gallery','river'],suggest:b=>b.voyage||b.visited.includes('gallery')||b.visited.includes('river')?'river':'gallery'},
  {title:'月轮藏书票',doors:true,stops:bookDesks.map(d=>d.id),
    suggest:b=>b.loan?'seminar':b.prints?.length===designs.length?undefined:'science'},
  {title:'月轮放映会',doors:true,stops:[...new Set([...tasks,...extras].map(t=>address(t.id).room))],
    suggest:b=>address(tasks.find(t=>!b.clips.includes(t.id))?.id??'chapel').room},
  {title:'古树寻访',doors:false,stops:grove.map(t=>t.id),
    suggest:b=>grove.find(t=>!b.leaves?.includes(t.id))?.id},
  {title:'山窗校刊',doors:false,stops:staff.map(s=>s.id),suggest:nextDesk},
]

// A map number identifies a viewpoint, not a building. In particular,
// station 05 is the East Dormitory, while Building 5 is station 26.
const aliases:Record<string,string[]>={
  gallery:['桥梁','钢桁架'],river:['模型艇','钱塘江大桥','观测台'],
  clock:['经济学馆','邓祖询纪念馆'],gate:['之江学院'],main:['总讲堂','主楼','Severance Hall'],
  science:['裘德生科学馆'],east:['一号楼'],west:['二号楼'],chapel:['都克堂','育英堂'],
  market:['李作权学生活动中心'],court:['篮球场','排球场','网球场'],track:['足球场'],
}
function words(s:string){
  return s.normalize('NFKC').toLowerCase().replace(/\s+/g,'')
    .replace(/[一二三四五六七八九](?=号)/g,c=>String('〇一二三四五六七八九'.indexOf(c)))
}
const names=new Map(places.map(p=>{
  const id=p.id
  const captions=[p.name,...(aliases[id]??[]),...(serviceFloors[id]??[])]
  if(collection[id])captions.push(collection[id])
  for(const s of staff)if(s.id===id)captions.push(s.person,s.role,'采访','报纸',s.id==='press'?'编辑部':'外采')
  for(const t of grove)if(t.id===id)captions.push(t.species,t.latin,t.site,'叶脉','叶拓')
  for(const h of headings)if(h.id===id)captions.push(h.before)
  for(const h of houses)if(h.id===id)captions.push(h.old,'山居写生')
  for(const s of subjects)if(s.id===id)captions.push(s.title)
  for(const theme of themes)if(theme.stops.includes(id))captions.push(theme.title)
  for(const a of archive)if(a.id===id)captions.push(a.name)
  for(const a of allActivities){
    if(address(a.id).room===id)captions.push(a.title,a.place,a.fixture,a.action)
  }
  return [id,captions.map(words)]
}))

export function findPlaces(query:string,source:Place[],theme?:Theme){
  if(theme)source=source.filter(p=>theme.stops.includes(p.id))
  const term=words(query)
  if(!term)return source
  const station=term.match(/^(?:#|第)?(\d+)站?$/)
  if(station)return source.filter(p=>places.indexOf(p)+1===Number(station[1]))
  return source.filter(p=>names.get(p.id)?.some(s=>s.includes(term)))
}

const groups=['全部','地点','楼宇','载具',...themes.map(t=>t.title)]
const label=(i:number)=>String(i+1).padStart(2,'0')
const entrances=rooms.map(b=>byId(b.room!))

export function mountainDirectory(game:Game){
  function list(section:Section,theme?:Theme):MapRow[]{
    if(section==='fleet'){
      const nearby:MapRow[]=game.bikes.map((at,index)=>({
        section,index,at,name:personalName(at.kind)+' '+label(index),symbol:at.kind==='board'?'board':'bike',
        model:at.kind,status:personalName(at.kind),terms:vehicleTerms(true,at.kind),
        hint:game.riding===index?'骑行中':at.kind==='board'?'可直接上板 · 空格起跳':'可导航到车旁或直接骑上',
      }))
      nearby.sort((a,b)=>dist(a.at,game)-dist(b.at,game))
      if(!game.onBike)nearby[0].hint=nearby[0].model==='board'?'距离最近 · 可直接上板':'距离最近 · 可直接骑上'
      const shuttle:MapRow={section,index:-1,at:byId('gate'),name:'山路观光车',symbol:'car',model:'bus',
        hint:game.tour?'从正门重新乘坐':'从正门出发 · 自动游览',terms:'巴士 校车 情人桥'}
      nearby.splice(1,0,shuttle)
      return nearby
    }
    const indoor=section==='building'||!!theme?.doors
    const suggested=theme?.title==='钱塘巡桥'&&game.plannedSpan?'river':theme?theme.suggest(game.journal):game.station?.id
    return findPlaces('',indoor?entrances:places,theme).map(p=>{
      const index=places.indexOf(p)
      const at=indoor?entrance(p.id):p
      const floors=serviceFloors[p.id]
      const name=indoor?at.name!:p.name
      const hint=indoor?(floors?floors.join(' · B1 '):collection[p.id]??'开放建筑 · 可进楼'):p.note
      return {section:indoor?'building':'landmark',index,at,name,number:label(index),symbol:indoor?'door':'pin',hint,
        terms:[p.id,p.note,floors?'负一层':'',p.id==='clock'?'同怀堂':''].join(' '),
        seen:game.journal.visited.includes(p.id),objective:suggested===p.id}
    })
  }
  function matchesEntry(row:MapRow,query:string){
    if(row.section==='fleet')return matches(row,query)
    if(findPlaces(query,[places[row.index]]).length)return true
    if(/^(?:#|第)?\d+站?$/.test(words(query)))return false
    return matches(row,query)
  }
  function search(query:string,group:string){
    const theme=themes.find(t=>t.title===group)
    const section=group==='楼宇'?'building':group==='载具'?'fleet':'landmark'
    const candidates=list(section,theme)
    // Exact station names have priority over mentions in another place's
    // description or the shuttle itinerary (e.g. 情人桥).
    const named=query.trim()&&section!=='fleet'?findPlaces(query,places,theme):[]
    const rows=candidates.filter(row=>named.length?named.includes(places[row.index]):matchesEntry(row,query))
    if(group==='全部'&&query.trim()&&!named.length&&!/^(?:#|第)?\d+站?$/.test(words(query))){
      // A station and its entrance share a number. Show each destination
      // once, keeping indoor-only matches such as B1 and fleet aliases.
      const found=new Set(rows.map(r=>r.index))
      rows.push(...list('building').filter(r=>!found.has(r.index)&&matchesEntry(r,query)),
        ...list('fleet').filter(r=>matchesEntry(r,query)))
    }
    return rows.sort((a,b)=>Number(!!b.objective)-Number(!!a.objective)||dist(a.at,game)-dist(b.at,game))
  }
  return {groups,list,search,matchesEntry}
}

export function waypoint(row:MapRow):Destination{
  if(row.section==='building')return entrance(places[row.index].id)
  if(row.section==='landmark'&&row.index>=0)return places[row.index]
  return {...row.at,name:row.name}
}

// Previewing never moves the player, starts a tour or interrupts a task.
export function plan(game:Game,target:Destination){
  const drop=game.onBike&&target.cycleEnd
  const ride=game.room||game.tour||game.checkpoint>=0?[]:
    route({x:game.x,z:game.z},drop||target,game.onBike)
  const walk=drop&&ride.length?route(drop,target,false):[]
  return {ride,walk}
}
