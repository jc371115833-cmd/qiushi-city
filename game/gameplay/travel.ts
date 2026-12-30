import type {SaveStatus} from '../platform/storage'
import { campuses } from './campuses'

export const lastArea='qiushi.last-area.1'

// Public labels have no coordinates or hostnames. Links still come from
// the current build, so an offline page cannot jump to another campus.
export const stops:Readonly<Record<string,Readonly<Record<string,string>>>>=Object.fromEntries(
  campuses.map(area=>[area.id,Object.fromEntries(area.anchors.map(point=>[point.id,point.name]))])
)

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

// An invitation names a public stop, never a profile, camera or arbitrary
// position. Only reuse an entry from this build. Strip development flags,
// referrers and fragments before composing the normal one-use arrival.
export function invitationURL(destination:Destination,anchor:string,base:string){
  const campus=campuses.find(c=>c.id===destination.area)
  if(!campus?.anchors.some(stop=>stop.id===anchor))return null
  try{
    const url=new URL(destination.href,base)
    const host=url.hostname.replace(/\.$/,'')
    // A loopback link on a classmate's device would open their own machine.
    // Keep a printable souvenir available on local and private hosts.
    if(!host.includes('.')||/(?:^|\.)(localhost|local|lan|internal|home\.arpa)$/.test(host))return null
    if(/^\d+(?:\.\d+){3}$/.test(host)){
      const [a,b]=host.split('.').map(Number)
      if(a===0||a===127||a===10||(a===169&&b===254)||(a===192&&b===168)||
         (a===172&&b>=16&&b<=31)||(a===100&&b>=64&&b<=127))return null
    }
    url.username=url.password=url.search=url.hash=''
    return travelURL({...destination,href:url.href},anchor,base)
  }catch{return null}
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
