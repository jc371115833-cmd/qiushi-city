import type {Bundle,FileSpec} from '../../platform/workshop/storage'
import {definitions,validateCatalog,type Definition} from './rules'

// Both the HTML and IndexedDB are inputs. A bad entry in one saved module
// must not interrupt recovery of every other installed character.
function validFile(file:FileSpec){
  return typeof file?.url==='string'&&Number.isSafeInteger(file.size)&&file.size>0&&
    typeof file.sha256==='string'&&/^[a-f0-9]{64}$/.test(file.sha256)
}

export function validBundle(value:Bundle,m:Definition){
  if(typeof value?.entry!=='string'||!Array.isArray(value.files)||!value.files.every(validFile))return false
  const files=value.files
  if(new Set(files.map(f=>f.url)).size!==files.length)return false
  const assets=files.filter(f=>f.asset!==undefined)
  if(assets.length!==1||assets[0].asset!==m.resource)return false
  // Development serves the source entry via Vite. Only the data is stored.
  if(!import.meta.env?.PROD&&value.entry==='expansions/'+m.source+'/index.ts'){
    const {url,sha256}=assets[0]
    return files.length===1&&(url==='expansions/'+m.id+'/'+m.resource||
      m.source==='characters'&&url==='__local_cast/'+m.id+'-'+sha256+'.glb')
  }
  return value.entry.startsWith('assets/module-'+m.source+'-')&&value.entry.endsWith('.js')&&
    files[0].url===value.entry&&files.every(f=>f.asset?
      /^assets\/[\w.-]+-[\w-]{8}\.(glb|mp3)$/.test(f.url):
      /^assets\/[\w.-]+-[\w-]{8}\.(js|css)$/.test(f.url))
}

export function parseBundles(raw:string):Record<string,Bundle>{
  try{
    validateCatalog(definitions)
    const data=JSON.parse(raw)
    if(definitions.every(m=>validBundle(data?.[m.id],m)))return data
  }catch{/* A damaged or missing manifest leaves the base game playable. */}
  return {}
}

// Keep compatible artwork during a failed content update. A changed script
// or stylesheet needs an explicit update before the host can activate it.
export function usable(saved:Bundle,current:Bundle){
  const code=(b:Bundle)=>b.files.filter(f=>!f.asset)
  // Keep a private update playable on failure, but never activate a cached
  // private skin on a later public session at the same loopback address.
  const local=(b:Bundle)=>!import.meta.env?.PROD&&b.files.some(f=>f.url.startsWith('__local_cast/'))
  return !!current&&local(saved)===local(current)&&saved.entry===current.entry&&JSON.stringify(code(saved))===JSON.stringify(code(current))&&
    current.files.every(f=>!f.asset||saved.files.some(old=>old.asset===f.asset))
}
