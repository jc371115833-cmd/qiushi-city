// Catch path errors that tsc misses, including Linux casing and imports made
// inside Playwright page.evaluate(). Runs equally in a checkout or a source ZIP.
import assert from 'node:assert/strict'
import {existsSync,readFileSync,readdirSync,lstatSync} from 'node:fs'
import {posix as path} from 'node:path'
import {fileURLToPath} from 'node:url'
import {resources} from './workshop.mjs'
import {checkDocs} from './check-docs.mjs'
import {readAreas,sharedLicenses} from './areas.mjs'
import {checkGraph,references,layers} from './runtime-graph.mjs'
import {suites} from './browser-suites.mjs'

process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
const read=file=>readFileSync(file,'utf8')
const json=file=>JSON.parse(read(file))
function files(dir){
  const paths=[]
  for(const item of readdirSync(dir,{withFileTypes:true})){
    const path=dir+'/'+item.name
    assert.ok(!item.isSymbolicLink(),'禁止符号链接 '+path)
    if(item.isDirectory()){if(item.name!=='__pycache__')paths.push(...files(path))}
    else paths.push(path)
  }
  return paths
}
const directories=new Map()
function checkPath(file,ref,base=path.dirname(file)){
  const target=path.normalize(ref.startsWith('/')?'game'+ref:path.join(base,ref)).replace(/\/$/,'')
  assert.ok(target!=='..'&&!target.startsWith('../')&&existsSync(target),file+' → '+target)
  for(let p=target;p!=='.';p=path.dirname(p)){
    assert.ok(!lstatSync(p).isSymbolicLink(),'路径含符号链接 '+p)
    const parent=path.dirname(p)
    if(!directories.has(parent))directories.set(parent,new Set(readdirSync(parent)))
    assert.ok(directories.get(parent).has(path.basename(p)),file+' 路径大小写不匹配 '+p)
  }
  return target
}

const pkg=json('game/package.json'),lock=json('game/package-lock.json')
assert.equal(pkg.version,lock.version)
assert.equal(pkg.version,lock.packages[''].version)
assert.deepEqual(pkg.engines,lock.packages[''].engines,'同步 package.json 和锁文件中的 Node 版本')
assert.equal(pkg.license,'MIT')
assert.equal(pkg.license,lock.packages[''].license)
assert.match(read('LICENSE'),/^MIT License\r?\n/)
assert.ok(read('game/NOTICE.txt').includes('{version}'),'署名文件缺少版本占位符')
const current=read('CHANGELOG.md').match(/^## (\d+\.\d+\.\d+) /m)
assert.equal(current?.[1],pkg.version,'请在版本记录开头写本次更新')
const catalog=readAreas()
const docFiles=files('docs')
const modules=files('game/expansions')
const runtime=['game/areas.json',...layers.flatMap(dir=>files('game/'+dir)),...modules.filter(f=>!f.includes('/tests/'))]
const areaFiles=catalog.areas.flatMap(area=>files('game/'+area.dir))
const sources=areaFiles.filter(f=>/^game\/areas\/[^/]+\/(?:src\/|assets\/|index\.html$)/.test(f))
const entries=['game/platform/workshop/worker.js',...resources().map(f=>'game/'+f),'game/platform/boot.js','game/platform/boot.css',...sharedLicenses.map(file=>'game/'+file),...catalog.areas.map(a=>'game/'+a.source)]
const seen=checkGraph([...runtime,...sources],entries,Object.keys(pkg.dependencies),checkPath)
const docs=[...readdirSync('.'),...docFiles,...files('.github'),...files('.cursor/rules'),
  ...readdirSync('game').map(f=>'game/'+f),...runtime,...areaFiles].filter(f=>/\.mdc?$/i.test(f))
const assets=docFiles.filter(f=>f.startsWith('docs/images/'))
const links=checkDocs(docs,assets,pkg,checkPath,catalog)
for(const script of suites.values())checkPath('game/package.json',script)

let imports=0
const code=[...modules.filter(f=>f.includes('/tests/')),...files('game/tools'),...files('game/tests'),...areaFiles.filter(f=>/\/(?:tools|tests)\//.test(f))]
for(const file of code.filter(f=>/\.(?:html|[jt]s|mjs)$/.test(f))){
  for(const {ref} of references(file,read(file),{tool:true})){
    if(!ref.startsWith('.')&&!ref.startsWith('/'))continue
    // new URL(..., import.meta.url) is a local path. A public server path in
    // an import() inside page.evaluate() resolves relative to the game root.
    if(ref.endsWith('/')||!ref.includes('/'))continue
    checkPath(file,path.extname(ref)?ref:ref+'.ts')
    imports++
  }
}
for(const area of catalog.areas){
  const check='game/'+area.dir+'/tools/check-docs.mjs'
  if(existsSync(check)){
    const {checkAreaDocs}=await import('../'+area.dir+'/tools/check-docs.mjs')
    checkAreaDocs(new Map(docs.map(file=>[file,read(file)])))
  }
}
console.log(pkg.version,docs.length+' documents,',links+' links,',imports+' tool imports,',seen+' runtime files,',suites.size+' browser suites,',catalog.areas.length+' areas')
