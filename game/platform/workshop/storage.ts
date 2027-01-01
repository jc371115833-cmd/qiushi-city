// Records and files are scoped to the site directory, not the whole origin.
export type FileSpec={url:string,sha256:string,size:number,asset?:string}
export type Bundle={files:FileSpec[],entry:string}
type Progress=(bytes:number)=>void
const here=typeof location==='undefined'?'http://localhost/':location.href
const base=typeof document==='undefined'?'.':document.querySelector('#qiushi-modules')?.getAttribute('data-root')||'./'
export const scope=new URL(base,here).href
const bucket='qiushi.workshop.1:'+scope
const absolute=(file:FileSpec)=>new URL(file.url,scope).href
// Switch backends only if the API is absent or explicitly denied. A busy
// store or an aborted write must never make an older snapshot authoritative.
function unavailable(error:unknown){
  return error instanceof DOMException&&['SecurityError','NotSupportedError'].includes(error.name)
}
const readLimit=4000
const timedOut=()=>new DOMException('Storage timed out','TimeoutError')
let database:Promise<IDBDatabase|null>|undefined
function db(){
  return database??=new Promise<IDBDatabase|null>((resolve,reject)=>{
    if(typeof indexedDB==='undefined')return resolve(null)
    const open=indexedDB.open(bucket,1)
    open.onupgradeneeded=()=>open.result.createObjectStore('records')
    const timer=setTimeout(()=>fail(timedOut()),readLimit)
    function fail(error:unknown){
      clearTimeout(timer)
      // An IDBOpenDBRequest cannot be cancelled. Close any late connection
      // without letting it replace the next attempt's handle.
      open.onsuccess=()=>open.result.close()
      reject(error)
    }
    open.onerror=()=>fail(open.error)
    open.onblocked=()=>fail(Error('blocked'))
    open.onsuccess=()=>{
      clearTimeout(timer)
      const store=open.result
      store.onclose=()=>{database=undefined}
      store.onversionchange=()=>{store.close();database=undefined}
      resolve(store)
    }
  }).catch(error=>{
    if(unavailable(error))return null
    database=undefined
    throw error
  })
}
function record<T>(store:IDBDatabase,key:string,mode:'get'|'put'|'delete',value?:T){
  return new Promise<T|undefined>((resolve,reject)=>{
    const tx=store.transaction('records',mode==='get'?'readonly':'readwrite')
    const objects=tx.objectStore('records')
    const op=mode==='put'?objects.put(value,key):mode==='get'?objects.get(key):objects.delete(key)
    const timer=mode==='get'?setTimeout(()=>{
      reject(timedOut())
      try{tx.abort()}catch{/* already finished */}
    },readLimit):undefined
    tx.oncomplete=()=>{clearTimeout(timer);resolve(mode==='get'?op.result:undefined)}
    tx.onabort=()=>{clearTimeout(timer);reject(tx.error??new DOMException('Transaction aborted','AbortError'))}
  })
}
const memory=new Map<string,unknown>()
export async function readRecord<T>(id:string):Promise<T|undefined>{
  // A failed inventory lookup isn't an empty inventory. Retry only transient
  // reads, once. Never repeat a write or fall back to an older record.
  const read=async()=>{
    const store=await db()
    return store?record<T>(store,id,'get'):readFallback<T>(id)
  }
  try{return await read()}catch(error){
    if(error instanceof DOMException&&['AbortError','InvalidStateError','UnknownError'].includes(error.name))return read()
    throw error
  }
}
function readFallback<T>(id:string):T|undefined{
  if(memory.has(id))return memory.get(id) as T
  try{return JSON.parse(localStorage.getItem(bucket+id)??'null')??undefined}
  catch{return undefined}
}
export async function writeRecord<T>(id:string,data:T){
  const store=await db()
  if(store){await record(store,id,'put',data);return}
  try{
    localStorage.setItem(bucket+id,JSON.stringify(data))
    memory.delete(id)
  }catch(error){
    if(error instanceof DOMException&&error.name==='QuotaExceededError')throw error
    memory.set(id,data)
  }
}

let opened:Promise<Cache|null>|undefined
let cacheDenied:unknown
function cacheRead<T>(pending:Promise<T>){
  return new Promise<T>((resolve,reject)=>{
    const timer=setTimeout(()=>reject(timedOut()),readLimit)
    pending.then(resolve,reject).finally(()=>clearTimeout(timer))
  })
}
function cache(){
  return opened??=Promise.resolve().then(()=>typeof caches==='undefined'?null:cacheRead(caches.open(bucket))).catch(error=>{
    if(unavailable(error)){cacheDenied=error;return null}
    opened=undefined
    throw error
  })
}
const volatile=new Map<string,Blob>()
async function storeFile(key:string,blob?:Blob){
  const files=await cache()
  if(files){
    if(blob)await files.put(key,new Response(blob,{headers:{'Content-Type':blob.type,'Content-Length':String(blob.size)}}))
    else await files.delete(key)
    return
  }
  const store=await db()
  if(store){
    if(blob)await record(store,key,'put',blob)
    else await record(store,key,'delete')
  }else if(blob)volatile.set(key,blob)
  else volatile.delete(key)
}
async function readFile(key:string){
  const files=await cache()
  if(files)return cacheRead(files.match(key).then(hit=>hit?.blob()))
  const store=await db()
  return store?record<Blob>(store,key,'get'):volatile.get(key)
}
export async function validBytes(file:FileSpec,blob:Blob){
  if(blob.size!==file.size)return false
  if(!globalThis.crypto?.subtle)throw Error('integrity')
  const hash=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')===file.sha256
}
export async function verified(file:FileSpec,installed=false){
  const blob=await readFile(absolute(file))
  // A missing fallback copy cannot prove eviction from a denied cache.
  // Explicit downloads can still use IndexedDB or session memory.
  if(installed&&!blob&&cacheDenied)throw cacheDenied
  return blob&&await validBytes(file,blob)?blob:undefined
}
export function discard(file:FileSpec){return storeFile(absolute(file))}

// Never use an arbitrary remote URL from a save. A CDN can mirror hashed data
// files; code always comes from the build's own static import graph.
export function downloadURL(file:FileSpec,cdn=import.meta.env?.VITE_WORKSHOP_CDN){
  // Development paths include local-only models. Keep their names and
  // fingerprints on the same origin even if a mirror was configured.
  return cdn&&file.asset&&file.url.startsWith('assets/')?new URL(file.url,cdn).href:absolute(file)
}
export async function download(file:FileSpec,signal:AbortSignal,progress:Progress){
  const local=absolute(file)
  const url=downloadURL(file)
  const res=await fetch(url,{signal,cache:'reload',credentials:'omit',referrerPolicy:'no-referrer'})
  if(!res.ok)throw Error('network')
  const reader=res.body?.getReader()
  const chunks:BlobPart[]=[]
  let size=0
  if(reader){
    for(;;){
      const {value,done}=await reader.read()
      if(done)break
      size+=value.byteLength
      if(size>file.size){await reader.cancel();throw Error('integrity')}
      chunks.push(value.slice().buffer)
      progress(size)
    }
  }else chunks.push(await res.arrayBuffer())
  const mime=file.url.endsWith('.js')?'text/javascript':file.url.endsWith('.css')?'text/css':
    file.url.endsWith('.mp3')?'audio/mpeg':'model/gltf-binary'
  const blob=new Blob(chunks,{type:mime})
  if(!await validBytes(file,blob))throw Error('integrity')
  signal.throwIfAborted?.()
  await storeFile(local,blob)
  return blob
}
let worker:Promise<void>|undefined
export function ensureWorker(){
  if(!import.meta.env?.PROD||!navigator.serviceWorker)return Promise.resolve()
  // Both registration and activation can stall. The verified blob is usable
  // even if the worker never takes control of the current tab.
  return worker??=Promise.race([
    Promise.resolve().then(()=>navigator.serviceWorker.register(new URL('workshop-sw.js',scope),{scope}))
      .then(()=>navigator.serviceWorker.ready),
    new Promise(done=>setTimeout(done,1800)),
  ]).then(()=>{},()=>{})
}
export async function fileURL(file:FileSpec){
  // A previous preview may still control this port. Its worker only serves
  // built assets, so a Vite session must use the exact verified blob.
  if(file.url.startsWith('assets/')&&await cache()&&navigator.serviceWorker?.controller?.scriptURL===scope+'workshop-sw.js')return absolute(file)
  const blob=await readFile(absolute(file))
  if(!blob)throw Error('missing')
  return URL.createObjectURL(blob)
}
export async function usage(){
  try{
    const {usage,quota}=await navigator.storage.estimate()
    return {used:usage??0,quota:quota??0}
  }catch{return {used:0,quota:0}}
}
