import {collection,places,serviceFloors,type Place} from './campus'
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
