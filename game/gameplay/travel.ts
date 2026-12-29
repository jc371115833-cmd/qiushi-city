import type {SaveStatus} from '../platform/storage'

export const lastArea='qiushi.last-area.1'

// These are public stop names, never world coordinates or deployment URLs.
// Each destination resolves the ID against its own checked walkable points.
export const stops:Readonly<Record<string,Readonly<Record<string,string>>>>={
  yuquan:{gate:'正大门',library:'图书馆',stadium:'田径场'},
  zhoushan:{gate:'南门广场',dock:'皮划艇码头',tower:'启真塔'},
  xixi:{gate:'天目山路南门',light:'世纪之光',library:'图书馆北楼'},
  huajiachi:{gate:'凯旋路西门',garden:'植物园',island:'和平岛'},
  zhijiang:{gate:'之江正门',clock:'钟楼',library:'之江图书馆',bridge:'情人桥'},
  haining:{gate:'南门',bridge:'启尔桥',clock:'钟楼',college:'惟学书院'},
  yiwu:{gate:'国际迎新广场',hall:'国际馆',library:'图书馆',tower:'科研楼 C'},
}

export const anchorNames=(area:string)=>Object.hasOwn(stops,area)?stops[area]:{gate:'校门'}
const landing=(area:string,id:string|null)=>id&&Object.hasOwn(anchorNames(area),id)?id:'gate'

export function arrival(area:string,search=location.search){
  const params=new URLSearchParams(search)
  return params.get('travel')===area?landing(area,params.get('anchor')):null
}

// Keep direct links, other query parameters, the hash and any browser
// navigation state intact. Some embedded browsers forbid replaceState.
export function consumeArrival(area:string,where:Pick<Location,'href'>=location,nav:Pick<History,'state'|'replaceState'>=history){
  const url=new URL(where.href)
  const target=arrival(area,url.search)
  if(!target)return null
  url.searchParams.delete('travel')
  url.searchParams.delete('anchor')
  try{nav.replaceState(nav.state,'',url.href)}catch{/* Arrival still succeeds. */}
  return target
}

export interface Destination {area:string;name:string;href:string}
export function travelURL(destination:Destination,anchor:string,base:string){
  const url=new URL(destination.href,base)
  if(!['http:','https:'].includes(url.protocol)||url.origin!==new URL(base).origin)
    throw new Error('无效的校区入口')
  url.searchParams.set('travel',destination.area)
  url.searchParams.set('anchor',landing(destination.area,anchor))
  return url.href
}

export interface TravelHooks {
  blocked?:()=>string|null|undefined
  abandon?:()=>string|null|undefined
  save?:()=>SaveStatus|boolean
  leave?:()=>void
}

export type Departure='ok'|'blocked'|'changed'|'cancelled'|'restricted'|'unavailable'

// Recheck the activity at confirmation time. Neither cancellation nor a failed
// checkpoint should release a mount or abandon a run. Verify both stores.
export function depart(hooks:TravelHooks,saveProfile:()=>SaveStatus,confirmed:string|undefined,navigate:()=>void):Departure{
  if(hooks.blocked?.())return 'restricted'
  const pending=hooks.abandon?.()
  if(pending&&pending!==confirmed)return 'cancelled'
  try{
    const local=hooks.save?hooks.save():true
    if(local!==true&&local!=='ok')return local==='changed'?'changed':'blocked'
    const shared=saveProfile()
    if(shared!=='ok')return shared
  }catch{return 'blocked'}
  try{
    // A webview can reject location.assign synchronously. Release the play
    // only once the request is accepted, before this task yields to pagehide.
    navigate()
    hooks.leave?.()
    return 'ok'
  }catch{return 'unavailable'}
}
