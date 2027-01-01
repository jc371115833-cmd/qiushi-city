import {readLocal,writeLocal,type SaveStatus} from '../platform/storage'
import {animeTemplate,naturalTemplate,decodeProfile,readPortrait,preset as facePreset,profileKey as legacyPortraitKey,type Profile as Portrait} from '../platform/identity'
import {defaultFace,faces,looks} from '../engine/avatar/wardrobe.js'
import type {ControlScheme} from '../engine/controls'
import {decode,fields,homeReceipts,localReceipts,mergeJourney,readJourney,stamp,vehicles,type Journey,type Fields} from './journey'

export const PROFILE_KEY='qiushi.profile.2'
export const mountainLooks=['songfeng','maple-red','qiushi-blue'] as const

export interface Preferences {
  keys:ControlScheme
  clock:number
  autoTime:boolean
  weather:'sun'|'rain'|'mist'|'fall'|'spring'
  season:'summer'|'spring'|'fall'|'winter'
  camera:number
  sensitivity:number
  music:boolean
  volume:number
}

export interface Outfit {look:string;face:string}
export interface PlayerState extends Preferences,Outfit {
  version:2
  revision:number
  choice:'shared'|'pending'|'skipped'
  presets:Record<string,Outfit>
  portrait:Portrait|null
  journey:Journey
}

// Keep legacy faces selectable for players who still use an earlier sculpt
// or campus preset. The two newer students share the stable face IDs 0 and 2.
export function usesDuo(state:Readonly<PlayerState>){
  if(state.choice==='shared'&&state.face!==faces[0].id&&state.face!==faces[2].id)return false
  return state.portrait?.natural===true||state.portrait?.anime===true
}

export function portraitForFace(state:Readonly<PlayerState>,face:number):Portrait|null{
  if(state.portrait?.base===face)return state.portrait.original?null:state.portrait
  if(!usesDuo(state)||(face!==0&&face!==2))return null
  const other=(state.portrait?.natural?naturalTemplate:animeTemplate)(face===2?1:0)
  other.name=state.portrait?.name??''
  if(state.portrait?.uniform)other.uniform=true
  return other
}

export interface Profile {
  readonly look:number
  readonly face:number
  /** Only the customised base face wears the saved sculpt. Switching back restores it. */
  readonly portrait:Portrait|null
  readonly state:Readonly<PlayerState>
  readonly needsChoice:boolean
  unlocked(look:number):boolean
  choose(look:number,face:number,opened?:Readonly<PlayerState>):SaveStatus
  /** The lobby preserves pending legacy choices. The handbook explicitly
   * applies the selected outfit and portrait together in a single revision. */
  sculpt(portrait:Portrait,look?:number,opened?:Readonly<PlayerState>):SaveStatus
  skip():SaveStatus
  stage(patch:Partial<Preferences>):void
  onChange(listener:()=>void):()=>void
  update(patch:Partial<Preferences>,opened?:Readonly<Preferences>):SaveStatus
  save():SaveStatus
  retry():SaveStatus
  refresh():SaveStatus
  visit():SaveStatus
  ride(id:string):SaveStatus
  checkIn():SaveStatus
}

/** The only sculpt in the save may belong to an inactive face. Start both
 * editors with the face being worn, keeping the shared nickname. */
export function portraitDraft(opened:Readonly<PlayerState>,face:number):Portrait{
  const saved=opened.portrait
  if(saved?.base===face)return {...saved}
  const alternate=portraitForFace(opened,face)
  if(alternate)return alternate
  const draft=facePreset(face)
  draft.name=saved?.name??''
  // Returning students keep the original model until they edit its features.
  // New students still get the default editable starting preset.
  if(hasWardrobe(opened))draft.original=true
  return draft
}

export function hasWardrobe(state:Readonly<PlayerState>){
  return !!state.portrait||state.choice!=='shared'||state.journey.visited.length>0||
    Object.keys(state.presets).length>0||state.look!==looks[3].id||state.face!==faces[0].id
}

const standard:Preferences={
  keys:'unified',clock:9.3,autoTime:true,weather:'sun',season:'summer',
  camera:0,sensitivity:1,music:true,volume:.58,
}
const preferenceKeys=Object.keys(standard) as (keyof Preferences)[]
const bounded=(n:unknown,min:number,max:number):n is number=>typeof n==='number'&&n>=min&&n<=max
const index=(n:unknown,max:number):n is number=>bounded(n,0,max)&&Number.isInteger(n)

function preferences(data:Fields,current=standard):Preferences{
  const {keys,clock,autoTime,weather,season,camera,sensitivity,music,volume}=data
  return {
    keys:keys==='legacy'||keys==='unified'?keys:current.keys,
    clock:bounded(clock,0,24)&&clock<24?clock:current.clock,
    autoTime:typeof autoTime==='boolean'?autoTime:current.autoTime,
    weather:weather==='sun'||weather==='rain'||weather==='mist'||weather==='fall'||weather==='spring'?weather:current.weather,
    season:season==='summer'||season==='spring'||season==='fall'||season==='winter'?season:
      weather==='fall'||weather==='spring'?weather:current.season,
    camera:index(camera,2)?camera:current.camera,
    sensitivity:bounded(sensitivity,.35,2.1)?sensitivity:current.sensitivity,
    music:typeof music==='boolean'?music:current.music,
    volume:bounded(volume,0,1)?volume:current.volume,
  }
}

const outfit=(look=3,face=0):Outfit=>({look:looks[look].id,face:faces[face].id})
const wearable=(j:Journey,look:number)=>index(look,looks.length-1)&&
  (looks[look].id!=='graduation'||Object.hasOwn(j.times,'yuquan.finale'))
function readOutfit(raw:unknown,j:Journey):Outfit|undefined{
  const {look,face}=fields(raw)
  const a=looks.findIndex(l=>l.id===look),b=faces.findIndex(f=>f.id===face)
  if(wearable(j,a)&&b>=0)return outfit(a,b)
  return undefined
}

// Capture old combinations once. Saving a new local anchor later must not turn
// the resulting explorer record into a second first-run migration.
function migrate(get:typeof readLocal,home:Fields,journey:Journey,portrait:Portrait|null):PlayerState{
  const presets:PlayerState['presets']={}
  if(index(home.outfit,7)&&wearable(journey,home.outfit+3))presets.yuquan=outfit(home.outfit+3)
  for(const area of ['zhoushan','xixi','huajiachi','yiwu']){
    const {look,face}=decode(get(area+'.explorer.3'))
    if(index(look,2))presets[area]=outfit(look,index(face,3)?face:defaultFace(look))
  }
  // Three local colours in the Zhijiang preview, before the shared wardrobe.
  const {look}=decode(get('zhijiang.journal.1'))
  if(index(look,2)){
    const target=mountainLooks[look]
    presets.zhijiang=outfit(looks.findIndex(l=>l.id===target))
  }
  const choices=Object.values(presets)
  const distinct=new Set(choices.map(p=>p.look+'/'+p.face))
  const options=preferences(decode(get('yuquan.v1.options')))
  const sky=get('qiushi.sky.v1')
  if(sky==='sun'||sky==='rain'||sky==='mist')options.weather=sky
  return {
    version:2,revision:0,choice:distinct.size>1?'pending':'shared',presets,
    ...(choices[0]??outfit()),...(portrait?{face:faces[portrait.base].id}:{}),portrait,
    ...options,journey,
  }
}

function restore(raw:string|null|undefined,legacy:()=>Portrait|null):PlayerState|undefined{
  const data=decode(raw)
  if(data.version!==2||!index(data.revision,Number.MAX_SAFE_INTEGER))return
  const journey=readJourney(data.journey)
  const presets:PlayerState['presets']={}
  for(const [area,value] of Object.entries(fields(data.presets))){
    const preset=readOutfit(value,journey)
    if(preset&&/^[a-z][a-z0-9-]{0,48}$/.test(area))presets[area]=preset
  }
  return {
    version:2,revision:data.revision,choice:data.choice==='pending'||data.choice==='skipped'?data.choice:'shared',
    presets,...(readOutfit(data,journey)??outfit()),
    portrait:Object.hasOwn(data,'portrait')?readPortrait(data.portrait):legacy(),
    ...preferences(data),journey,
  }
}

type SettingsEdit={opened:Readonly<Preferences>;patch:Partial<Preferences>}
function settingsConflict({opened,patch}:SettingsEdit,current:Preferences,next:Preferences){
  // Time and its running mode form one choice. Automatic ticks are not edits.
  if(patch.clock!==undefined||patch.autoTime!==undefined){
    const matches=(p:Preferences)=>p.autoTime===current.autoTime&&(current.autoTime||p.clock===current.clock)
    if(!matches(opened)&&!matches(next))return true
  }
  return preferenceKeys.some(key=>{
    if(key==='clock'||key==='autoTime')return false
    const seasonal=key==='season'&&(patch.weather==='spring'||patch.weather==='fall')
    return (patch[key]!==undefined||seasonal)&&current[key]!==opened[key]&&current[key]!==next[key]
  })
}

const sameOutfit=(a:PlayerState,b:PlayerState)=>a.choice===b.choice&&a.look===b.look&&a.face===b.face&&
  (a.portrait===b.portrait||JSON.stringify(a.portrait)===JSON.stringify(b.portrait))
function reconcile(base:PlayerState,local:PlayerState,remote:PlayerState,drifting:boolean):PlayerState|undefined{
  const next={...remote,journey:mergeJourney(remote.journey,local.journey)}
  // Face and clothing form one user decision. Never splice together two
  // simultaneous edits. Unrelated settings and permanent receipts do merge.
  if(!sameOutfit(base,local)){
    if(!sameOutfit(remote,base)&&!sameOutfit(remote,local))return
    next.look=local.look
    next.face=local.face
    next.choice=local.choice
    next.portrait=local.portrait
  }
  for(const key of preferenceKeys){
    // Freezing the displayed hour is an edit even when that hour happens
    // to equal the last checkpoint. A newer automatic tick must not move it.
    const freezing=key==='clock'&&base.autoTime&&!local.autoTime
    if(local[key]===base[key]&&!freezing)continue
    // A ticking clock is a checkpoint, not a second explicit time change.
    // Prefer a newer checkpoint, especially if the other tab froze the clock.
    if(key==='clock'&&drifting&&local.autoTime&&(remote.clock!==base.clock||remote.autoTime!==base.autoTime))continue
    if(freezing&&remote.autoTime){
      next.clock=local.clock
      continue
    }
    if(remote[key]!==base[key]&&remote[key]!==local[key])return
    Object.assign(next,{[key]:local[key]})
  }
  return next
}

export function openProfile(area:string,get=readLocal,set=writeLocal):Profile{
  // Freeze successful first reads (including absent keys). Retrying a missed
  // import must not turn an anchor created during play into an old outfit.
  const sources=new Map<string,string|null>()
  let incomplete=false
  function first(key:string){
    const seen=sources.get(key)
    if(seen!==undefined)return seen
    const value=get(key)
    if(value===undefined)incomplete=true
    else sources.set(key,value)
    return value
  }
  let importedPortrait:Portrait|null|undefined
  function legacy(){
    if(importedPortrait!==undefined)return importedPortrait
    const value=first(legacyPortraitKey)
    if(value!==undefined)importedPortrait=decodeProfile(value)
    return importedPortrait??null
  }
  let homeRaw=first('yuquan.v1.journal')
  const initial=decode(homeRaw)
  let home=homeReceipts(initial)
  const receipts=localReceipts(get,home)
  let previous=get(PROFILE_KEY)
  let base=restore(previous,legacy)??migrate(first,initial,receipts,legacy())
  let pendingImport=incomplete
  if(!pendingImport)sources.clear()
  function snapshot(raw:string|null){
    incomplete=false
    if(raw!==null){
      const stored=restore(raw,legacy)
      if(stored&&pendingImport)stored.journey=mergeJourney(stored.journey,localReceipts(get))
      return stored
    }
    if(!pendingImport)return base
    const journal=decode(first('yuquan.v1.journal'))
    return migrate(first,journal,localReceipts(get,homeReceipts(journal)),legacy())
  }
  let state={...base,journey:mergeJourney(base.journey,receipts)}
  let drifting=false, pendingWrite=false
  const listeners=new Set<()=>void>()
  const current=()=>state.choice==='shared'?state:state.presets[area]??outfit()
  // An explicit sculpt can be used before the player decides whether to
  // share their old outfits. Keep the individual presets intact for that choice.
  const currentFace=()=>state.choice!=='shared'&&state.portrait&&!state.portrait.original?state.portrait.base:
    faces.findIndex(f=>f.id===current().face)

  function retain(candidate:PlayerState,write:boolean,status:SaveStatus='blocked'):SaveStatus{
    state=candidate
    if(write)pendingWrite=true
    return status
  }
  function commit(candidate:PlayerState,operation:'save'|'refresh'|'choose'|SettingsEdit='save'):SaveStatus{
    const write=operation!=='refresh'
    // The open controls may predate a background save, or a storage event
    // may still be pending. Check both the merged state and unseen revisions.
    const edit=typeof operation==='object'?operation:undefined
    if(edit&&settingsConflict(edit,state,candidate))return 'changed'
    const raw=get(PROFILE_KEY)
    const remote=raw===undefined?undefined:snapshot(raw)
    if(raw===undefined||incomplete)return retain(candidate,write)
    if(!remote||(previous!=null&&raw===null)||remote.revision<base.revision)return 'changed'
    if(edit&&raw!==previous&&settingsConflict(edit,remote,candidate))return 'changed'
    if(operation==='choose'&&!sameOutfit(remote,base)&&!sameOutfit(remote,candidate))return 'changed'
    const next=reconcile(base,candidate,remote,drifting)
    if(!next)return 'changed'
    const synced=!sameOutfit(candidate,next)||preferenceKeys.some(k=>candidate[k]!==next[k])
    if(write&&JSON.stringify(next)!==raw){
      // Older readers reject MAX_SAFE_INTEGER, although they could write it.
      // Keep either terminal snapshot readable without publishing a bad revision.
      if(next.revision>=Number.MAX_SAFE_INTEGER-1)return 'changed'
      next.revision++
      const encoded=JSON.stringify(next)
      // Another page may have published a revision while we merged. Do
      // not overwrite that newer payload with this now-obsolete snapshot.
      const latest=get(PROFILE_KEY)
      if(latest!==undefined&&latest!==raw)return 'changed'
      if(latest===undefined||!set(PROFILE_KEY,encoded))return retain(candidate,write)
      const checked=get(PROFILE_KEY)
      if(checked!==encoded){
        return retain(candidate,write,checked===undefined||checked===raw?'blocked':'changed')
      }
      previous=encoded
      base=next
    }else{
      previous=raw
      base=remote
    }
    // Until the import has been adopted, a rejected write must still
    // retry it even if all its sources were readable on that attempt.
    if(pendingImport){
      pendingImport=false
      sources.clear()
    }
    state=next
    if(write)pendingWrite=false
    if(write||state.clock===base.clock)drifting=false
    if(synced)for(const notify of listeners)notify()
    return 'ok'
  }

  function collect(){
    // Replays can make this the largest local key. Decode it only after a
    // change, and keep clock ticks entirely out of synchronous storage.
    const raw=get('yuquan.v1.journal')
    if(raw!==homeRaw){
      homeRaw=raw
      home=homeReceipts(decode(raw))
    }
    return {...state,journey:mergeJourney(state.journey,localReceipts(get,home))}
  }
  function add(field:'visited'|'rides',id:string){
    const list=state.journey[field]
    if(list.includes(id))return 'ok'
    return commit({...state,journey:{...state.journey,[field]:[...list,id]}})
  }
  return {
    get state(){return state},
    get look(){return looks.findIndex(l=>l.id===current().look)},
    get face(){return currentFace()},
    get portrait(){return portraitForFace(state,currentFace())},
    get needsChoice(){return state.choice==='pending'},
    unlocked:look=>wearable(state.journey,look),
    choose(look,face,opened){
      if(opened&&!sameOutfit(opened,state))return 'changed'
      const next=collect()
      if(!wearable(next.journey,look)||!index(face,faces.length-1))return 'blocked'
      return commit({...next,...outfit(look,face),choice:'shared'},'choose')
    },
    sculpt(draft,look,opened){
      // A background checkpoint may have refreshed this tab during editing.
      // Compare against the outfit the editor actually showed, not just base.
      if(opened&&!sameOutfit(opened,state))return 'changed'
      const portrait=readPortrait(draft)
      if(!portrait)return 'blocked'
      const next={...collect(),portrait,face:faces[portrait.base].id}
      if(look!==undefined){
        if(!wearable(next.journey,look))return 'blocked'
        next.look=looks[look].id
        next.choice='shared'
      }
      // A preset on another base is a wardrobe choice, not a deletion of
      // the inactive sculpt. Only restoring its own face clears that sculpt.
      const saved=state.portrait
      if(next.choice==='shared'&&saved&&!saved.original&&saved.base!==portrait.base){
        const paired=portraitForFace(state,portrait.base)
        const rename=paired&&JSON.stringify(readPortrait({...paired,name:portrait.name}))===JSON.stringify(portrait)
        if(portrait.original||rename)next.portrait={...saved,name:portrait.name}
      }
      return commit(next,'choose')
    },
    skip:()=>state.choice==='pending'?commit({...state,choice:'skipped'}):'ok',
    stage(patch){
      state={...state,...preferences(patch,state)}
      if(patch.clock!==undefined)drifting=state.autoTime
    },
    onChange(listener){
      listeners.add(listener)
      return ()=>{listeners.delete(listener)}
    },
    update(patch,opened){
      const candidate={...state,...preferences(patch,state)}
      if(opened&&patch.autoTime===false&&patch.clock===undefined)candidate.clock=opened.clock
      const ticking=drifting
      if(patch.clock!==undefined||patch.autoTime!==undefined)drifting=false
      const status=commit(candidate,opened?{opened,patch}:'save')
      if(status==='changed'&&state!==candidate)drifting=ticking
      return status
    },
    save:()=>commit(collect()),
    retry:()=>pendingWrite?commit(collect()):'ok',
    refresh:()=>commit(collect(),'refresh'),
    visit:()=>add('visited',area),
    ride:id=>Object.hasOwn(vehicles,id)?add('rides',id):'blocked',
    checkIn(){
      const next=collect()
      return stamp(next.journey,area)?commit(next):'blocked'
    },
  }
}
