import {decode,fields,seaJobs,yuquanCount,type Journey} from './journey'
import {openSlot} from '../platform/storage'

// Haining is the centre. The other six tiles run clockwise from the top.
// This is a paper puzzle, not a map of the campuses' geographic positions.
export const campuses=['haining','yuquan','zhoushan','yiwu','zhijiang','huajiachi','xixi'] as const
export type Campus=typeof campuses[number]
export const times=['dawn','sunset','night'] as const
export type Edition=typeof times[number]
export const postKey='qiushi.postcards.1'
const wrap=(i:number)=>(i+6)%6

// Only meaningful local achievements colour a scene. Merely seeing the
// title screen, visiting or leaving an activity unfinished gives no colour.
export function colours(j:Journey):Record<Campus,boolean>{
  const entry=(prefix:string)=>j.collections.some(s=>s.startsWith(prefix))
  const scored=(area:string)=>Object.keys(j.scores).some(id=>id.startsWith(area+'.')&&!id.endsWith('.practice'))
  return {
    yuquan:yuquanCount(j)>0||entry('yuquan.seals.')||entry('yuquan.photos.'),
    zhoushan:seaJobs.some(m=>!!j.times['zhoushan.'+m.id])||!!j.times['zhoushan.paddle'],
    xixi:scored('xixi'),huajiachi:scored('huajiachi'),
    zhijiang:j.collections.includes('zhijiang.chime')||entry('zhijiang.photos.')||entry('zhijiang.leaves.'),
    yiwu:scored('yiwu')||entry('yiwu.kite.'),haining:scored('haining'),
  }
}

export const stops:Record<Campus,string>={
  yuquan:'gate',zhoushan:'dock',xixi:'light',huajiachi:'garden',
  zhijiang:'clock',yiwu:'hall',haining:'bridge',
}
export function available(area:string,links:readonly {area:string}[]){
  return campuses.every(id=>id===area||links.some(d=>d.area===id))
}

// Tile numbers 1–6 are on the rim. A port faces north (0), NE (1), etc.
// Each edition cuts a different edge of the outer ring to pass through
// the centre. The three narrow elbows uniquely determine the missing edge.
export function pattern(time:Edition){
  const start=2*times.indexOf(time)
  return campuses.map((id,i)=>{
    const d=i-1,first=d===start,last=d===wrap(start-1)
    const from=i===0?wrap(start-1):wrap(d+(last?3:2))
    const span=i===0||first||last?1:2
    return {id,from,span}
  })
}

function neighbour(i:number,side:number){
  if(i===0)return side+1
  const d=i-1
  if(side===wrap(d+3))return 0
  if(side===wrap(d+2))return wrap(d+1)+1
  if(side===wrap(d+4))return wrap(d-1)+1
  return -1
}

export function connections(time:Edition,turns:number[]){
  const ports=pattern(time).map(({span},i)=>[turns[i],wrap(turns[i]+span)])
  const links=ports.map((pair,i)=>pair.map(side=>{
    const other=neighbour(i,side)
    return ports[other]?.includes(wrap(side+3))?other:-1
  }))
  const count=links.flat().filter(i=>i>=0).length/2
  const visited=new Set<number>([0])
  for(const i of visited)for(const next of links[i])if(next>=0)visited.add(next)
  return {ports,links,count,loop:count===campuses.length&&visited.size===campuses.length}
}

function restore(raw:string|null|undefined){
  const data=decode(raw)
  const edition=times.find(t=>data.edition===t)??times[0]
  const read=(t:Edition)=>{
    const values=fields(data[t])
    return pattern(t).map(({id,from},i)=>{
      const n=values[id]
      return typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<6?n:wrap(from+1+((i*3+times.indexOf(t))%5))
    })
  }
  return {edition,dawn:read('dawn'),sunset:read('sunset'),night:read('night')}
}

// Keep only the seven orientations per edition. Finished routes and stamps
// are derived again when opening the book, including after an old-save import.
export function openPostcards(slot=openSlot(postKey)){
  const book=restore(slot.initial)
  function snapshot(){
    const entries=(t:Edition)=>Object.fromEntries(campuses.map((id,i)=>[id,book[t][i]]))
    return {edition:book.edition,dawn:entries('dawn'),sunset:entries('sunset'),night:entries('night')}
  }
  const save=()=>slot.save(snapshot())
  function view(t:Edition=book.edition){return connections(t,book[t])}
  return {
    checkpoint:()=>slot.retry(snapshot()),
    get edition(){return book.edition},
    view,
    turn(i:number){
      const turns=book[book.edition]
      if(!Object.hasOwn(campuses,i)||view().loop)return
      turns[i]=wrap(turns[i]+1)
      return save()
    },
    hint(i:number){
      const t=book.edition,tiles=pattern(t),wrong=(n:number)=>book[t][n]!==tiles[n].from
      const next=tiles[i]&&wrong(i)?i:tiles.findIndex((_,n)=>wrong(n))
      if(next<0)return
      book[t][next]=tiles[next].from
      return {index:next,status:save()}
    },
    choose(t:Edition){
      if(!times.includes(t)||t===book.edition)return
      book.edition=t
      return save()
    },
  }
}
export type Postcards=ReturnType<typeof openPostcards>
