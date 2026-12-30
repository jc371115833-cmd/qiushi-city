// Records and files are scoped to the site directory, not the whole origin.
export type FileSpec={url:string,sha256:string,size:number,asset?:string}
export type Bundle={files:FileSpec[],entry:string}
type Progress=(bytes:number)=>void
const here=typeof location==='undefined'?'http://localhost/':location.href
const base=typeof document==='undefined'?'.':document.querySelector('#qiushi-modules')?.getAttribute('data-root')||'./'
export const scope=new URL(base,here).href
const bucket='qiushi.workshop.1:'+scope
const absolute=(file:FileSpec)=>new URL(file.url,scope).href
let database:Promise<IDBDatabase>|undefined
function db(){
  return database??=new Promise<IDBDatabase>((resolve,reject)=>{
    const open=indexedDB.open(bucket,1)
    open.onupgradeneeded=()=>open.result.createObjectStore('records')
    open.onerror=()=>reject(open.error)
    open.onblocked=()=>reject(Error('blocked'))
    open.onsuccess=()=>resolve(open.result)
  })
}
async function record<T>(key:string,mode:'get'|'put'|'delete',value?:T){
  const store=await db()
  return new Promise<T|undefined>((resolve,reject)=>{
    const tx=store.transaction('records',mode==='get'?'readonly':'readwrite')
    const objects=tx.objectStore('records')
    const op=mode==='put'?objects.put(value,key):mode==='get'?objects.get(key):objects.delete(key)
    tx.oncomplete=()=>resolve(mode==='get'?op.result:undefined)
    tx.onabort=()=>reject(tx.error)
  })
}
const memory=new Map<string,unknown>()
export async function readRecord<T>(id:string):Promise<T|undefined>{
  try{return await record<T>(id,'get')}catch{
    try{return JSON.parse(localStorage.getItem(bucket+id)??'null')??memory.get(id)}
    catch{return memory.get(id) as T|undefined}
  }
}
export async function writeRecord<T>(id:string,data:T){
  try{await record(id,'put',data)}catch(e){
    if(e instanceof DOMException&&e.name==='QuotaExceededError')throw e
    try{localStorage.setItem(bucket+id,JSON.stringify(data))}catch{memory.set(id,data)}
  }
}

let opened:Promise<Cache|null>|undefined
function cache(){
  return opened??=Promise.resolve().then(()=>caches.open(bucket)).catch(()=>null)
}
const volatile=new Map<string,Blob>()
async function storeFile(key:string,blob?:Blob){
  const files=await cache()
  if(files){
    if(blob)await files.put(key,new Response(blob,{headers:{'Content-Type':blob.type,'Content-Length':String(blob.size)}}))
    else await files.delete(key)
  }else if(typeof indexedDB!=='undefined'){
    if(blob)await record(key,'put',blob)
    else await record(key,'delete')
  }else if(blob)volatile.set(key,blob)
  else volatile.delete(key)
}
async function readFile(key:string){
  const files=await cache()
  if(files)return (await files.match(key))?.blob()
  return typeof indexedDB!=='undefined'?record<Blob>(key,'get'):volatile.get(key)
}
export async function validBytes(file:FileSpec,blob:Blob){
  if(blob.size!==file.size)return false
  if(!globalThis.crypto?.subtle)throw Error('integrity')
  const hash=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')===file.sha256
}
export async function verified(file:FileSpec){
  const blob=await readFile(absolute(file))
  return blob&&await validBytes(file,blob)?blob:undefined
}
export function discard(file:FileSpec){return storeFile(absolute(file))}

// Never use an arbitrary remote URL from a save. A CDN can mirror hashed data
// files; code always comes from the build's own static import graph.
export async function download(file:FileSpec,signal:AbortSignal,progress:Progress){
  const local=absolute(file)
  const cdn=import.meta.env?.VITE_WORKSHOP_CDN
  const url=cdn&&file.asset?new URL(file.url,cdn).href:local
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
  return worker??=navigator.serviceWorker.register(new URL('workshop-sw.js',scope),{scope})
    .then(()=>Promise.race([navigator.serviceWorker.ready,new Promise(done=>setTimeout(done,1800))]))
    .then(()=>{},()=>{})
}
export async function fileURL(file:FileSpec){
  if(await cache()&&navigator.serviceWorker?.controller?.scriptURL===scope+'workshop-sw.js')return absolute(file)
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
