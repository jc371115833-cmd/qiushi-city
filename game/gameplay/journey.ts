import {campusInfo} from './campuses'

// The passport holds permanent receipts, never an active race, a live anchor,
// a passenger, or the sum of unrelated local currencies.
export interface Journey {
  visited:string[]
  rides:string[]
  collections:string[]
  times:Record<string,number>
  scores:Record<string,number>
  stamps:string[]
}

export const vehicles:Readonly<Record<string,string>>={
  bike:'单车',scooter:'薄荷小电驴',board:'老和山长板',shuttle:'串门小白车',coupe:'落日 GT',
  van:'最后一公里',patrol:'巡游体验车',fork:'玉泉小铲',kayak:'皮划艇',bus:'接驳车',sedan:'轿车',
  suv:'越野车',m4:'郭少的 M4',veloce:'Veloce GT',fulmine:'Fulmine R',brezza:'Brezza S',ombra:'Ombra X',lunga:'Lunga LT',
}

export function availableVehicles(area:string,j:Journey){
  const {vehicles,unlocks}=campusInfo(area)
  const list=vehicles.slice()
  // Borrowing a vehicle during a job does not unlock free dispatch.
  for(const {job,id} of unlocks??[])if(Object.hasOwn(j.times,area+'.'+job))list.push(id)
  return list
}

export const yuquanJobs=['morning','race','soup','football','photo','cats','escape','flight','downhill','ascent','switchback','cargo','meetup','finale']
export const seaJobs=[
  {id:'survey',name:'东海观测',reward:60},
  {id:'courier',name:'骑行送件',reward:80},
  {id:'regatta',name:'六门挑战',reward:100},
  {id:'beacon',name:'点亮灯塔',reward:120},
]
export const notebooks={
  xixi:['light','academy','library'],
  huajiachi:['garden','wisteria','island'],
  yiwu:['hall','library','tower'],
  haining:['bridge','clock','college'],
}
// The local books keep the images, borrowed plates, practice runs and live
// state. Only recognised permanent receipts travel with a player.
const albums={
  photos:['gate','clock','main','chapel','library','villa'],
  sketches:['green','white','lower','villa','grey'],
  prints:['clock','main','library'],
  clips:['main','library','market','post','dining'],
  leaves:['sweetgum','camphor'],
}
const replies=['sw','uz','th']
const kitePiers=['bridge','shore','tower']
export const windStops={zhijiang:albums.leaves,yiwu:kitePiers} as const
const leafStamps=albums.leaves.map(id=>'zhijiang.leaves.'+id)
const kiteStamps=kitePiers.map(id=>'yiwu.kite.'+id)
const homeLimits={seals:30,photos:39,cats:8,aerial:6}
const badgePrefix='yuquan.badge.'
const souvenirs=new Set(['zhijiang.chime',
  ...Object.entries(homeLimits).flatMap(([tag,limit])=>Array.from({length:limit},(_,i)=>'yuquan.'+tag+'.'+i)),
  ...Object.entries(albums).flatMap(([book,ids])=>ids.map(id=>'zhijiang.'+book+'.'+id)),
  ...kiteStamps,...replies.map(id=>'yiwu.reply.'+id)])

export type Fields=Record<string,unknown>
export const fields=(value:unknown):Fields=>value&&typeof value==='object'&&!Array.isArray(value)?value as Fields:{}
export function decode(raw:string|null|undefined){
  try{return fields(JSON.parse(raw||'{}'))}catch{return {}}
}
const maxLabel=128
const strings=(v:unknown,max=maxLabel):string[]=>Array.isArray(v)?v.filter(s=>typeof s==='string'&&s.length>0&&s.length<=max):[]
const union=(a:string[],b:string[])=>Array.from(new Set([...a,...b]))
const validId=(id:string)=>/^[a-z][a-z0-9-]{0,48}$/.test(id)
const valid=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER
const points=(n:unknown):n is number=>valid(n)&&Number.isInteger(n)&&n>0&&n<=100
// Lantern puzzles award 100 points minus four per extra turn, down to 40.
const stationPoints=(id:string,n:unknown):n is number=>points(n)&&(!id.startsWith('haining.')||n>=40&&n%4===0)
const hillPages=(n:unknown):n is number=>points(n)&&n<=17
const timedJobs=new Set([...yuquanJobs.map(id=>'yuquan.'+id),...seaJobs.map(m=>'zhoushan.'+m.id),'zhoushan.paddle','zhijiang.ascent'])
const usesPractice=(area:string)=>area==='xixi'||area==='huajiachi'
const scoredStops=new Set(Object.entries(notebooks).flatMap(([area,ids])=>
  (usesPractice(area)?[...ids,'practice']:ids).map(id=>area+'.'+id)))

export function readJourney(value?:unknown):Journey{
  const data=fields(value)
  const times:Journey['times']={},scores:Journey['scores']={}
  for(const [id,v] of Object.entries(fields(data.times)))
    if(timedJobs.has(id)&&valid(v)&&(id.startsWith('yuquan.')||v>0))times[id]=v
  for(const [id,v] of Object.entries(fields(data.scores))){
    if((scoredStops.has(id)&&stationPoints(id,v))||(id==='yuquan.score'&&valid(v)&&Number.isInteger(v)))scores[id]=v
    if(id==='yuquan.hillPages'&&hillPages(v)&&Object.hasOwn(times,'yuquan.downhill'))scores[id]=v
  }
  const collections=new Set(strings(data.collections,maxLabel+badgePrefix.length).filter(id=>
    souvenirs.has(id)||(id.startsWith(badgePrefix)&&id.length>badgePrefix.length)))
  // Check prerequisites after reading all entries. Old saves may list them in any order.
  if(!collections.has('zhijiang.clips.market'))collections.delete('zhijiang.clips.post')
  const missing=notebooks.yiwu.findIndex(id=>!scores['yiwu.'+id])
  if(missing>=0)for(let i=missing;i<notebooks.yiwu.length;i++){
    delete scores['yiwu.'+notebooks.yiwu[i]]
    collections.delete('yiwu.reply.'+replies[i])
  }
  return {
    visited:union([],strings(data.visited).filter(validId)),
    rides:union([],strings(data.rides).filter(id=>Object.hasOwn(vehicles,id))),
    collections:[...collections],
    times,scores,stamps:union([],strings(data.stamps).filter(id=>relay.some(s=>s.id===id))),
  }
}

// Do not keep replays or large minigame payloads alive on a different map.
export function homeReceipts(home:Fields){
  const result=readJourney({rides:home.rides})
  if(valid(home.score)&&Number.isInteger(home.score))result.scores['yuquan.score']=home.score
  const jobs=fields(home.jobs)
  for(const id of yuquanJobs){
    const {time,best}=fields(jobs[id])
    if(valid(time)&&valid(best))result.times['yuquan.'+id]=best
  }
  if(Object.hasOwn(result.times,'yuquan.downhill')&&hillPages(home.hillPages))result.scores['yuquan.hillPages']=home.hillPages
  for(const [tag,limit] of Object.entries(homeLimits)){
    const ids=home[tag]
    if(Array.isArray(ids))for(const n of new Set(ids))
      if(Number.isInteger(n)&&n>=0&&n<limit)result.collections.push('yuquan.'+tag+'.'+n)
  }
  for(const label of new Set(strings(home.achievements)))result.collections.push(badgePrefix+label)
  return result
}

export function localReceipts(get:(key:string)=>string|null|undefined,home=homeReceipts(decode(get('yuquan.v1.journal')))){
  const scores:Fields={...home.scores}
  const result={...home,times:{...home.times},scores,collections:[...home.collections]}
  const missions=decode(get('zhoushan.missions.1'))
  for(const {id} of seaJobs){
    const time=missions[id]
    if(valid(time)&&time>0)result.times['zhoushan.'+id]=time
  }
  // v1.6 isolates the tower receipt to survive v1.5 rewriting the mission book.
  const tower=Number(get('zhoushan.tower.1')),paddle=Number(get('zhoushan.paddle.six.1'))
  if(valid(tower)&&tower>0)result.times['zhoushan.beacon']=Math.min(tower,result.times['zhoushan.beacon']??Infinity)
  if(valid(paddle)&&paddle>0)result.times['zhoushan.paddle']=paddle
  const mountain=decode(get('zhijiang.journal.1'))
  if(mountain.complete===true)result.collections.push('zhijiang.chime')
  if(valid(mountain.best)&&mountain.best>0)result.times['zhijiang.ascent']=mountain.best
  for(const [book,ids] of Object.entries(albums)){
    const entries=strings(mountain[book])
    for(const id of ids)if(entries.includes(id))result.collections.push('zhijiang.'+book+'.'+id)
  }
  // A lit pier means at least three hits out of five. Each hit earns
  // 16–20 points, so an apparent total such as 61 cannot be a real score.
  const flight=decode(get('yiwu.kites.1'))
  kitePiers.forEach((id,i)=>{
    const score=flight[id]
    if(points(score)&&score>=48&&score>=16*Math.ceil(score/20))result.collections.push(kiteStamps[i])
  })
  for(const [area,ids] of Object.entries(notebooks)){
    const {best,practice,replies:letters}=decode(get(area+'.adventure.1'))
    if(Array.isArray(best))for(const [index,id] of ids.entries())scores[area+'.'+id]=best[index]
    if(usesPractice(area))scores[area+'.practice']=practice
    if(area==='yiwu'){
      const received=strings(letters)
      for(const id of replies)if(received.includes(id))result.collections.push('yiwu.reply.'+id)
    }
  }
  // Local and shared records must earn the same stamps and postcard colours.
  return readJourney(result)
}

export function mergeJourney(a:Journey,b:Journey):Journey{
  const times={...a.times},scores={...a.scores}
  for(const [id,time] of Object.entries(b.times)){
    // Downhill ranks the number of pages first. Keep the time paired with
    // that run, only using the fastest time as the tie-breaker.
    if(id==='yuquan.downhill'){
      const before=a.scores['yuquan.hillPages']??0,after=b.scores['yuquan.hillPages']??0
      if(before!==after){
        if(after>before)times[id]=time
        continue
      }
    }
    times[id]=Math.min(time,times[id]??Infinity)
  }
  for(const [id,score] of Object.entries(b.scores))scores[id]=Math.max(score,scores[id]??0)
  return {
    times,scores,visited:union(a.visited,b.visited),rides:union(a.rides,b.rides),
    collections:union(a.collections,b.collections),stamps:union(a.stamps,b.stamps),
  }
}

export const yuquanCount=(j:Journey)=>yuquanJobs.filter(id=>Object.hasOwn(j.times,'yuquan.'+id)).length
export const seaScore=(j:Journey)=>seaJobs.reduce((n,m)=>n+(j.times['zhoushan.'+m.id]?m.reward:0),0)


// These are historical score formats. Keep the units and receipts local to
// each activity, even when an older campus is absent from a particular build.
export function journeySummary(area:string,j:Journey,tr:(text:string,en?:string)=>string=text=>text){
  const count=(id:string)=>j.collections.filter(label=>label.startsWith(area+'.'+id+'.')).length
  if(area==='yuquan'){
    return [
      yuquanCount(j)+tr(' 项委托',' missions'),(j.scores['yuquan.score']??0)+tr(' 灵感',' inspiration'),
      count('seals')+tr(' 枚纪念章',' stamps'),count('photos')+tr(' 张照片',' photos'),count('cats')+tr(' 只猫',' cats'),
    ].join(' · ')
  }
  if(area==='zhoushan'){
    const races=[...seaJobs,{id:'paddle',name:'自由计时'}].flatMap(({id,name})=>{
      const t=j.times['zhoushan.'+id]
      return t?[tr(name)+' '+t.toFixed(2)+tr(' 秒',' s')]:[]
    })
    return [seaScore(j)+tr(' 积分',' points'),...races].join(' · ')
  }
  if(area==='zhijiang'){
    const best=j.times['zhijiang.ascent']
    const labels:Record<keyof typeof albums,string>={
      photos:tr('复拍','Photos'),sketches:tr('速写','Sketches'),leaves:tr('叶拓','Leaf prints'),
      prints:tr('藏书票','Bookplates'),clips:tr('放映筹备','Film tasks'),
    }
    const mountain=[
      j.collections.includes('zhijiang.chime')?tr('已敲钟','Bell rung'):tr('待校时','Clocks to set'),
      ...(Object.keys(albums) as (keyof typeof albums)[]).map(key=>labels[key]+' '+count(key)+'/'+albums[key].length),
    ]
    if(best)mountain.push(tr('骑行 ','Ride ')+best.toFixed(2)+tr(' 秒',' s'))
    return mountain.join(' · ')
  }
  if(area==='xixi'||area==='huajiachi'||area==='yiwu'||area==='haining'){
    const results=notebooks[area].map(s=>j.scores[area+'.'+s]??0)
    const title={
      xixi:tr('拾遗','Poetry'),huajiachi:tr('寻荷','Lotus'),
      yiwu:tr('交流护照','Passport'),haining:tr('书院灯影','College Lights'),
    }[area]
    const letters=area==='yiwu'?' · '+tr('回信 ','Replies ')+count('reply')+'/'+replies.length+
      ' · '+tr('风筝 ','Kites ')+count('kite')+'/'+kitePiers.length:''
    return title+' '+results.filter(Boolean).length+' / '+results.length+tr(' 站 · 各站最高 ',' stops · Best ')+
      results.join(' / ')+tr(' 分','')+letters
  }
  return j.visited.includes(area)?tr('已到访','Visited'):tr('尚未到访','Not visited')
}

// A player must check in on the right campus. An existing local result counts,
// including a result earned before the passport existed. Practice never counts.
export const relay=[
  {id:'campus-letter',area:'yuquan',anchor:'gate',title:'从玉泉出发',goal:'完成任意一项玉泉委托',earned:(j:Journey)=>yuquanCount(j)>0},
  {id:'six-gates',area:'zhoushan',anchor:'dock',title:'过六道浮标',goal:'完成「六门挑战」委托',earned:(j:Journey)=>!!j.times['zhoushan.regatta']},
  {id:'first-poem',area:'xixi',anchor:'light',title:'拾起诗笺',goal:'在「拾遗」第一站找回晨光',earned:(j:Journey)=>!!j.scores['xixi.light']},
  {id:'first-lotus',area:'huajiachi',anchor:'garden',title:'寄出明信片',goal:'在「寻荷」第一站拍到蜻蜓',earned:(j:Journey)=>!!j.scores['huajiachi.garden']},
]

export function relayProgress(j:Journey){
  const next=relay.findIndex(s=>!s.earned(j)||!j.stamps.includes(s.id))
  return next===-1?relay.length:next
}

export function stamp(j:Journey,area:string){
  const stage=relay[relayProgress(j)]
  if(!stage||stage.area!==area||!stage.earned(j))return false
  j.stamps=union(j.stamps,[stage.id])
  return true
}

export function windAndLeaves(j:Journey){
  const earned=(stamp:string)=>j.collections.includes(stamp)
  const leaves=leafStamps.map(earned),kites=kiteStamps.map(earned)
  return {leaves,kites,complete:leaves.every(Boolean)&&kites.every(Boolean)}
}

export function honours(j:Journey){
  const names:string[]=[]
  if(relay.every(s=>j.visited.includes(s.area)))names.push('四校足迹')
  if(relayProgress(j)===relay.length)names.push('四校信使')
  if(seaScore(j)===360)names.push('海岛向导')
  if((['xixi','huajiachi'] as const).every(area=>notebooks[area].every(id=>j.scores[area+'.'+id])))names.push('诗与荷')
  if(Object.hasOwn(j.times,'yuquan.finale'))names.push('毕业快乐')
  const six=relay.every(s=>j.visited.includes(s.area))&&j.visited.includes('zhijiang')&&j.visited.includes('yiwu')
  if(six)names.push('六校足迹')
  if(six&&j.visited.includes('haining'))names.push('七校足迹')
  if(notebooks.haining.every(id=>j.scores['haining.'+id]))names.push('书院灯影')
  if(j.collections.includes('zhijiang.chime'))names.push('月轮钟声')
  if(notebooks.yiwu.every(id=>j.scores['yiwu.'+id])&&replies.every(id=>j.collections.includes('yiwu.reply.'+id)))names.push('四城笔友')
  if(windAndLeaves(j).complete)names.push('风与叶')
  return names
}
