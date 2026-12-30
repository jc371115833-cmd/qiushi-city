import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {gameDir,localPath} from './areas.mjs'

const bytes=path=>readFileSync(localPath(gameDir,path))
const hash=data=>createHash('sha256').update(data).digest('hex')
const modules=JSON.parse(bytes('gameplay/workshop/catalog.json'))
const spec=(url,data)=>({url,size:data.length,sha256:hash(data)})
export function resources(){
  return modules.flatMap(m=>[m.resource,'NOTICE.txt'].map(f=>'expansions/'+m.id+'/'+f))
}
function embed(html,entry,bundles){
  const prefix=entry.includes('/')?'../':'./'
  const json=JSON.stringify(bundles).replaceAll('<','\\u003c')
  return html.replace('</head>','<script type="application/json" id="qiushi-modules" data-root="'+prefix+'">'+json+'</script></head>')
}
// Vite dev uses source modules. Only the shipped build installs immutable JS.
const dev=new Map()
export function devWorkshop(html,entry){
  const catalog={}
  for(const m of modules){
    const url='expansions/'+m.id+'/'+m.resource
    if(!dev.has(url))dev.set(url,{...spec(url,bytes(url)),asset:m.resource})
    catalog[m.id]={entry:'expansions/'+m.source+'/index.ts',files:[dev.get(url)]}
  }
  return embed(html,entry,catalog)
}

export function attachWorkshop(files,output,areas){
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
    const data=bytes('expansions/'+m.id+'/'+m.resource)
    const file='assets/'+m.resource.replace(/\.(glb|mp3)$/,'-'+hash(data).slice(0,8)+'.$1')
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
  files['workshop-sw.js']=readFileSync(join(gameDir,'platform/workshop/worker.js'))
}
