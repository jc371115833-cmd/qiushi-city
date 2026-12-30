import {definitions,validateCatalog,accepts,mayEnable,options,type Definition} from './rules'
import {publishModules,type ActiveModule,type Options} from '../../platform/workshop/access'
import {readRecord,writeRecord,usage,scope,download,verified,discard,fileURL,ensureWorker,
  type FileSpec,type Bundle} from '../../platform/workshop/storage'

export type ModuleCard=Definition&{
  bytes:number,remaining:number,installed:boolean,enabled:boolean,active:boolean,update:boolean,
  status:'idle'|'queued'|'downloading'|'error'|'checking',progress:number,loaded:number,speed:number,
  error:string,errorEn:string,settings:Options
}
type Local={enabled:boolean,settings:Options,bundle?:Bundle,version?:string}
type State={master:boolean,items:Record<string,Local>,revision?:string}
const idle=()=>({status:'idle' as const,progress:0,speed:0,loaded:0,error:'',errorEn:''})
const sum=(files:FileSpec[])=>files.reduce((v,f)=>v+f.size,0)
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
// Keep verified artwork usable during a failed content update. Never execute
// an old chunk against the new base game, even if a save contains its URL.
function usable(saved:Bundle,current:Bundle){
  return !!current&&saved.entry===current.entry&&same(saved.files.filter(f=>!f.asset),current.files.filter(f=>!f.asset))&&
    current.files.every(f=>!f.asset||saved.files.some(old=>old.asset===f.asset))
}
const browser=typeof document!=='undefined'
const lock='qiushi-modules:'+scope
const version=import.meta.env?.QIUSHI_VERSION??'4.4.0'
function catalog():Record<string,Bundle>{
  try{
    validateCatalog(definitions)
    return JSON.parse(document.getElementById('qiushi-modules')?.textContent||'{}')
  }catch{return {}}
}
const bundles=catalog()
const available=browser&&location.protocol!=='file:'&&definitions.every(m=>bundles[m.id]?.files?.length)
const cards=new Map<string,ModuleCard>()
const ready=new Map<string,FileSpec>()
type Loaded=ActiveModule&{bundle:Bundle}
let active=new Map<string,Loaded>()
const observers=new Set<()=>void>()
const jobs=new Map<string,AbortController>()
const muted=new Set<string>(),failed=new Set<string>()
let state:State={master:true,items:{}},boot:Promise<void>|undefined
let chain=Promise.resolve()
function local(id:string):Local{return state.items[id]??{enabled:false,settings:{}}}
function track(action:string,id?:string){
  if(browser&&(!id||cards.has(id)))window.dispatchEvent(new CustomEvent('qiushi-workshop-stats',{detail:{action,id}}))
}
function notify(){for(const fn of observers)fn()}
function describe(id:string){
  const card=cards.get(id)!,bundle=bundles[id],stored=local(id)
  card.installed=!!stored.bundle
  card.enabled=card.installed&&stored.enabled
  card.active=active.has(id)
  card.settings=options(card,stored.settings)
  card.update=!!stored.bundle&&!!bundle&&(!same(stored.bundle,bundle)||stored.version!==card.version)
  card.remaining=sum((bundle?.files??[]).filter(f=>!ready.has(f.url)))
  return card
}
for(const m of definitions){
  cards.set(m.id,{...m,...idle(),bytes:sum(bundles[m.id]?.files??[]),remaining:0,
    enabled:false,installed:false,active:false,update:false,settings:options(m)})
  try{if(localStorage.getItem(lock+':mute:'+m.id)==='1')muted.add(m.id)}catch{/* local only */}
}
function problem(id:string,error:unknown){
  const card=cards.get(id)
  if(!card)return
  const code=error instanceof Error?error.message:''
  const [zh,en]=error instanceof DOMException&&error.name==='QuotaExceededError'?
    ['存储空间不足，请清理空间后重试','Not enough storage. Free up space and retry.']:
    code==='integrity'?['文件校验失败，请使用 HTTPS 并重试','Verification failed. Use HTTPS and retry.']:
    code==='compatibility'?['请先检查版本、依赖和冲突','Check the version, dependencies and conflicts.']:
    code==='missing'?['本机文件缺失或损坏，请重新下载','Local files missing or damaged. Download again.']:
    ['模块暂不可用，游戏可继续。请重试','Module unavailable. You can keep playing and retry later.']
  Object.assign(card,{status:'error',error:zh,errorEn:en,speed:0})
  track('error',id)
  notify()
}
function validBundle(value:Bundle){
  return Array.isArray(value?.files)&&value.files.length>0&&value.files.every(f=>
    /^(?:assets\/[\w.-]+-[\w-]{8}|expansions\/[\w-]+\/[\w.-]+)\.(?:js|css|glb|mp3)$/.test(f.url)
    &&Number.isSafeInteger(f.size)&&f.size>0&&/^[0-9a-f]{64}$/.test(f.sha256))
}
async function loadState(){
  const previous=await readRecord<State>('modules')
  const next:State={master:previous?.master!==false,items:{},revision:previous?.revision}
  for(const m of definitions){
    const item=previous?.items?.[m.id]
    if(!item)continue
    const bundle=item.bundle&&validBundle(item.bundle)?item.bundle:undefined
    next.items[m.id]={enabled:!!bundle&&item.enabled===true,bundle,version:item.version,settings:options(m,item.settings??{})}
  }
  return next
}
async function removeUnused(files:FileSpec[]){
  for(const f of files)if(!Object.values(state.items).some(i=>i.bundle?.files.some(v=>v.url===f.url))){
    ready.delete(f.url)
    await discard(f)
  }
}
async function refreshActive(){
  const next=new Map<string,Loaded>()
  const enabled=new Set(definitions.filter(m=>local(m.id).enabled).map(m=>m.id))
  for(const m of definitions){
    const {id}=m,item=local(id),bundle=item.bundle
    if(!state.master||!item.enabled||!bundle||failed.has(id)||!mayEnable(m,enabled)||
      !accepts(version,m.game)||!usable(bundle,bundles[id])||!bundle.files.every(f=>ready.has(f.url)))continue
    const settings=options(m,item.settings)
    const prev=active.get(id)
    if(prev&&same(prev.bundle,bundle)){
      next.set(id,same(prev.settings,settings)?prev:{...prev,settings})
      continue
    }
    const assets:Record<string,string>={}
    for(const f of bundle.files)if(f.asset)assets[f.asset]=await fileURL(f)
    next.set(id,{assets,settings,bundle})
  }
  const old=active
  // A data-only update must invalidate the decoded character or recording
  // before the host sees the replacement. Settings alone keep the live rig.
  const retained=new Map([...old].filter(([id,e])=>!next.has(id)||next.get(id)?.assets===e.assets))
  if(retained.size!==old.size)publishModules(retained)
  active=next
  if(old.size!==next.size||[...next].some(([id,e])=>old.get(id)!==e))publishModules(next)
  for(const [id,entry] of old)if(next.get(id)?.assets!==entry.assets){
    for(const url of Object.values(entry.assets))if(url.startsWith('blob:'))URL.revokeObjectURL(url)
  }
  notify()
}
async function restore(){
  if(!available)return
  state=await loadState()
  ready.clear()
  let changed=false
  for(const m of definitions){
    const item=local(m.id)
    if(!item.bundle)continue
    try{
      for(const f of item.bundle.files){
        const blob=await verified(f)
        if(!blob)throw Error('missing')
        ready.set(f.url,f)
      }
      if(!jobs.has(m.id)&&!failed.has(m.id))Object.assign(describe(m.id),idle())
    }catch(error){
      // An evicted install must never trigger a silent network download.
      item.enabled=false
      delete item.bundle
      changed=true
      problem(m.id,error)
    }
  }
  // Persist evictions under the same lock as installs. Otherwise the next
  // unrelated change merges the invalid record back from IndexedDB.
  if(changed)await persist(state)
  if(ready.size)await ensureWorker()
  await refreshActive()
}
async function locked(fn:()=>Promise<void>){
  if(typeof navigator!=='undefined'&&navigator.locks)await navigator.locks.request(lock,fn)
  else await fn()
}
function refresh(){return boot??=locked(restore).catch(()=>{notify()})}
function enqueue(id:string,fn:()=>Promise<void>){
  const task=async()=>{
    await refresh()
    if(!available)return
    await locked(async()=>{
      // A tab that waited for this lock may not have handled the other
      // tab's storage notification yet. Apply the action to the latest item.
      if(fn!==restore&&(await readRecord<State>('modules'))?.revision!==state.revision)await restore()
      await fn()
    })
  }
  chain=chain.then(task).catch(error=>problem(id,error))
  return chain
}
async function persist(next:State){
  next.revision=Date.now()+'-'+Math.random()
  await writeRecord('modules',next)
  try{localStorage.setItem(lock+':revision',next.revision)}catch{/* this tab */}
}
async function commit(next:State){
  // A different tab may have completed a queued download while we waited
  // for the site lock. Merge just this action's records into that snapshot.
  next.items={...next.items}
  const latest=await loadState()
  for(const id of Object.keys(latest.items)){
    if(next.items[id]===state.items[id])next.items[id]=latest.items[id]
  }
  if(next.master===state.master)next.master=latest.master
  await persist(next)
  state=next
  await refreshActive()
}
const setItem=(id:string,item:Local)=>commit({...state,items:{...state.items,[id]:item}})
function allowed(card:ModuleCard){
  const selected=new Set(definitions.filter(m=>local(m.id).enabled).map(m=>m.id))
  if(!accepts(version,card.game)||!mayEnable(card,selected))throw Error('compatibility')
}
function install(id:string,enable=true){
  const card=cards.get(id)
  if(!card||jobs.has(id)||!available)return Promise.resolve()
  const job=new AbortController()
  jobs.set(id,job)
  Object.assign(card,idle(),{status:'queued'})
  notify()
  return enqueue(id,async()=>{
    const bundle=bundles[id],prev=local(id),signal=job.signal
    try{
      if(signal.aborted)return
      if(enable)allowed(card)
      if(!validBundle(bundle)||!accepts(version,card.game))throw Error('compatibility')
      track('start',id)
      card.status='checking'
      notify()
      const free=await usage()
      if(free.quota&&free.quota-free.used<describe(id).remaining)throw new DOMException('quota','QuotaExceededError')
      const start=performance.now()
      let transferred=0,done=0
      for(const file of bundle.files){
        if(signal.aborted)return
        let blob=await verified(file)
        if(!blob){
          card.status='downloading'
          blob=await download(file,signal,n=>{
            card.loaded=done+n
            card.progress=card.loaded/card.bytes
            card.speed=(transferred+n)*1000/Math.max(50,performance.now()-start)
            notify()
          })
          transferred+=file.size
        }
        done+=file.size
        card.loaded=done
        card.progress=done/card.bytes
        ready.set(file.url,file)
        notify()
      }
      if(signal.aborted)return
      await ensureWorker()
      if(signal.aborted)return
      failed.delete(id)
      await setItem(id,{...prev,version:card.version,enabled:enable,bundle})
      await removeUnused(prev.bundle?.files??[])
      Object.assign(card,idle(),{progress:1,loaded:card.bytes})
      track('success',id)
    }catch(error){
      if(!signal.aborted)problem(id,error)
    }finally{
      if(signal.aborted)Object.assign(card,idle())
      jobs.delete(id)
      notify()
    }
  })
}

if(browser){
  window.addEventListener('storage',e=>{
    if(e.key===lock+':revision')void enqueue('',restore)
  })
  window.addEventListener('qiushi-module-error',e=>{
    const {id,error}=(e as CustomEvent).detail
    if(!cards.has(id))return
    failed.add(id)
    problem(id,error)
    void refreshActive()
  })
}
export const workshop={
  available,refresh,install,track,
  get master(){return state.master},
  remaining(ids:string[]){
    const distinct=new Map<string,FileSpec>()
    for(const id of ids)for(const f of bundles[id]?.files??[])if(!ready.has(f.url))distinct.set(f.url,f)
    return sum([...distinct.values()])
  },
  list:()=>definitions.map(m=>({...describe(m.id)})),
  subscribe(fn:()=>void){observers.add(fn);return ()=>{observers.delete(fn)}},
  cancel(id:string){jobs.get(id)?.abort()},
  suppressed:(id:string)=>muted.has(id),
  suppress(id:string,on:boolean){
    if(!cards.has(id))return
    if(on)muted.add(id);else muted.delete(id)
    try{localStorage.setItem(lock+':mute:'+id,on?'1':'0')}catch{/* private window */}
    notify()
  },
  setMaster(master:boolean){return enqueue('',()=>commit({...state,master}))},
  enable(id:string,enabled:boolean){return enqueue(id,async()=>{
    const item=local(id)
    if(!cards.has(id)||!item.bundle)return
    if(enabled){
      allowed(describe(id))
      if(!usable(item.bundle,bundles[id]))throw Error('compatibility')
      for(const f of item.bundle.files)if(!await verified(f))throw Error('missing')
      failed.delete(id)
    }else if(definitions.some(m=>m.dependencies.includes(id)&&local(m.id).enabled))throw Error('compatibility')
    Object.assign(describe(id),idle())
    await setItem(id,{...item,enabled})
    track(enabled?'enable':'disable',id)
  })},
  uninstall(id:string){
    jobs.get(id)?.abort()
    return enqueue(id,async()=>{
      if(!cards.has(id))return
      if(definitions.some(m=>m.dependencies.includes(id)&&local(m.id).enabled))throw Error('compatibility')
      const prev=local(id)
      await setItem(id,{settings:prev.settings,enabled:false})
      await removeUnused([...prev.bundle?.files??[],...bundles[id].files])
      Object.assign(describe(id),idle())
      track('uninstall',id)
      notify()
    })
  },
  configure(id:string,patch:Options){return enqueue(id,async()=>{
    const m=cards.get(id),prev=local(id)
    if(m)await setItem(id,{...prev,settings:options(m,{...prev.settings,...patch})})
  })},
  reset(id:string){return enqueue(id,async()=>{
    if(cards.has(id))await setItem(id,{...local(id),settings:{}})
  })},
  clearData(id:string){return enqueue(id,async()=>{
    if(!cards.has(id))return
    workshop.suppress(id,false)
    await setItem(id,{...local(id),settings:{}})
    if(!local(id).bundle)await removeUnused(bundles[id].files)
  })},
  async storage(){return {...await usage(),modules:[...ready.values()].reduce((n,b)=>n+b.size,0)}}
}
