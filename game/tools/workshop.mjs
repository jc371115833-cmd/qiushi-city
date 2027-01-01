import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {lstatSync,readFileSync} from 'node:fs'
import {gameDir,localPath} from './areas.mjs'

const bytes=path=>readFileSync(localPath(gameDir,path))
const hash=data=>createHash('sha256').update(data).digest('hex')
const modules=JSON.parse(bytes('gameplay/workshop/catalog.json'))
const spec=(url,data)=>({url,size:data.length,sha256:hash(data)})
const assetPath=(resource,digest)=>'assets/'+resource.replace(/\.(glb|mp3)$/,'-'+digest.slice(0,8)+'.$1')
const prefix=entry=>entry.includes('/')?'../':'./'
export function resources(){
  return modules.flatMap(m=>[m.resource,'NOTICE.txt'].map(f=>'expansions/'+m.id+'/'+f))
}
function embed(html,entry,bundles){
  const json=JSON.stringify(bundles).replaceAll('<','\\u003c')
  return html.replace('</head>','<script type="application/json" id="qiushi-modules" data-root="'+prefix(entry)+'">'+json+'</script></head>')
}
// Vite dev uses source modules. Only the shipped build installs immutable JS.
// A local artist can regenerate a GLB while Vite keeps running. Avoid
// reading all the models on each campus change, but never pin a stale hash.
export function createDevWorkshop(root=gameDir,overrides=new Map()){
  const cache=new Map()
  return (html,entry)=>{
    const catalog={}
    for(const m of JSON.parse(readFileSync(localPath(root,'gameplay/workshop/catalog.json'),'utf8'))){
      const entry='expansions/'+m.source+'/index.ts'
      const local=overrides.get(m.id)
      if(local&&m.source==='characters'&&local.asset===m.resource){
        catalog[m.id]={entry,files:[local]}
        continue
      }
      const url='expansions/'+m.id+'/'+m.resource
      const path=localPath(root,url)
      const {mtimeNs,ctimeNs,size}=lstatSync(path,{bigint:true})
      const cached=cache.get(url)
      if(!cached||cached.mtimeNs!==mtimeNs||cached.ctimeNs!==ctimeNs||cached.size!==size){
        cache.set(url,{mtimeNs,ctimeNs,size,file:{...spec(url,readFileSync(path)),asset:m.resource}})
      }
      catalog[m.id]={entry,files:[cache.get(url).file]}
    }
    return embed(html,entry,catalog)
  }
}
export const devWorkshop=createDevWorkshop()

export function attachWorkshop(files,output,areas,read=bytes){
  const bundles={}
  const chunks=output.filter(x=>x.type==='chunk')
  const byName=new Map(chunks.map(c=>[c.fileName,c]))
  const dedicated=new Set()
  for(const m of modules){
    const key='/expansions/'+m.source+'/index.ts'
    const item=chunks.find(c=>Object.keys(c.modules).some(name=>name.replaceAll('\\','/').endsWith(key)))
    assert.ok(item,'缺少工坊入口 '+key)
    dedicated.add(item.fileName)
    const code=[item.fileName,...(item.viteMetadata?.importedCss??[])]
    const data=read('expansions/'+m.id+'/'+m.resource)
    const file=assetPath(m.resource,hash(data))
    files[file]=data
    bundles[m.id]={entry:item.fileName,files:[...code.map(k=>spec(k,files[k])),{...spec(file,data),asset:m.resource}]}
  }
  // A static dependency would preload a disabled module on a first visit.
  const visited=new Set()
  function walk(name){
    if(visited.has(name))return
    visited.add(name)
    assert.ok(!dedicated.has(name),'基础网页提前加载工坊模块 '+name)
    for(const child of byName.get(name)?.imports??[])walk(child)
  }
  for(const c of chunks)if(c.isEntry)walk(c.fileName)
  for(const area of areas)files[area.entry]=Buffer.from(embed(files[area.entry].toString(),area.entry,bundles))
  files['workshop-sw.js']=read('platform/workshop/worker.js')
}

// The ZIP inventory validates what was written. Also check the independent
// download manifest a browser actually reads, even on nested campus pages.
export function verifyWorkshop(files,areas){
  let catalog
  for(const {entry} of areas){
    const html=Buffer.from(files[entry]).toString()
    const matches=[...html.matchAll(/<script type="application\/json" id="qiushi-modules" data-root="([^"]*)">([^<]*)<\/script>/g)]
    assert.equal(matches.length,1,entry+' 工坊清单缺失或重复')
    const [,base,json]=matches[0]
    assert.equal(base,prefix(entry),entry+' 工坊根目录错误')
    catalog??=json
    assert.ok(json===catalog,entry+' 工坊清单与其他校区不一致')
  }
  const bundles=JSON.parse(catalog)
  assert.deepEqual(Object.keys(bundles).sort(),modules.map(m=>m.id).sort(),'工坊模块与登记不一致')
  const checked=new Map()
  for(const {id,source,resource} of modules){
    const {entry,files:items}=bundles[id]
    assert.ok(entry.startsWith('assets/module-'+source+'-')&&entry.endsWith('.js')&&items[0]?.url===entry,id+' 工坊入口错误')
    assert.equal(new Set(items.map(f=>f.url)).size,items.length,id+' 工坊文件重复')
    assert.deepEqual(items.filter(f=>f.asset).map(f=>f.asset),[resource],id+' 工坊资源与登记不一致')
    for(const {url,size,sha256,asset} of items){
      assert.ok(files[url]?.length,id+' 工坊文件缺失 '+url)
      if(!checked.has(url))checked.set(url,hash(files[url]))
      assert.ok(size===files[url].length&&sha256===checked.get(url),id+' 工坊文件大小或摘要错误 '+url)
      assert.ok(asset?url===assetPath(resource,sha256):/\.(js|css)$/.test(url),id+' 工坊文件路径错误 '+url)
    }
  }
}
