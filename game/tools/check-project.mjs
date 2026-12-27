// Catch path errors that tsc misses, including Linux casing and imports made
// inside Playwright page.evaluate(). Runs equally in a checkout or a source ZIP.
import assert from 'node:assert/strict'
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {posix as path} from 'node:path'
import {fileURLToPath} from 'node:url'
import ts from 'typescript'
import {views} from './views/index.mjs'

process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
const read=file=>readFileSync(file,'utf8')
const json=file=>JSON.parse(read(file))
const files=dir=>readdirSync(dir,{recursive:true}).map(f=>dir+'/'+f.replaceAll('\\','/'))
const directories=new Map()
function checkPath(file,ref){
  const target=path.normalize(ref.startsWith('/')?'game'+ref:path.join(path.dirname(file),ref)).replace(/\/$/,'')
  assert.ok(target!=='..'&&!target.startsWith('../')&&existsSync(target),file+' → '+target)
  for(let p=target;p!=='.';p=path.dirname(p)){
    const parent=path.dirname(p)
    if(!directories.has(parent))directories.set(parent,new Set(readdirSync(parent)))
    assert.ok(directories.get(parent).has(path.basename(p)),file+' 路径大小写不匹配 '+p)
  }
}

const pkg=json('game/package.json'),lock=json('game/package-lock.json')
assert.equal(pkg.version,lock.version)
assert.equal(pkg.version,lock.packages[''].version)
const readme=read('README.md')
assert.equal(readme.split(/\r?\n/)[0],'# GTA：求是之城')
assert.ok(readme.includes('v'+pkg.version)&&read('docs/images/version.svg').includes('>v'+pkg.version+'<'),'同步更新 README 和版本徽章')
assert.ok(read('game/index.html').includes('<title>GTA：求是之城</title>'))

const docs=[...readdirSync('.'),...files('docs'),...files('.github'),'game/地图校核.md'].filter(f=>f.endsWith('.md'))
let links=0
for(const file of docs){
  const content=read(file).replace(/```[\s\S]*?```/g,'')
  for(const [,url] of content.matchAll(/(?:\]\(|<img\s+src=")([^)"\s]+)/g)){
    if(/^(?:<?https?:|mailto:|#)/.test(url))continue
    checkPath(file,decodeURIComponent(url.split('#')[0]))
    links++
  }
}

let imports=0
for(const file of [...files('game/tools'),...files('game/tests')].filter(f=>/\.(?:html|mjs)$/.test(f))){
  for(const [,ref] of read(file).matchAll(/\b(?:from\s+|import\s*\(?\s*)['"]([./][^'"]+)['"]/g)){
    checkPath(file,path.extname(ref)?ref:ref+'.ts')
    imports++
  }
}

// The runtime graph starts at the same entry for both distributable editions.
// Exclude type edges so a simulation can refer to its host without a JS cycle.
const graph=new Map()
for(const file of files('game/src').filter(f=>f.endsWith('.ts'))){
  const source=ts.createSourceFile(file,read(file),ts.ScriptTarget.Latest)
  const edges=[]
  for(const node of source.statements){
    if(!ts.isImportDeclaration(node)&&!ts.isExportDeclaration(node))continue
    const ref=node.moduleSpecifier?.text
    if(!ref?.startsWith('.'))continue
    if(path.extname(ref)||ref.includes('?')){
      checkPath(file,ref.split('?')[0])
      continue
    }
    const clause=node.importClause,named=clause?.namedBindings?.elements
    if(node.isTypeOnly||clause?.isTypeOnly||(!clause?.name&&named?.length&&named.every(e=>e.isTypeOnly)))continue
    edges.push(path.join(path.dirname(file),ref+'.ts'))
  }
  graph.set(file,edges)
}
const seen=new Set(),stack=[]
function visit(file){
  if(stack.includes(file))throw new Error('运行时循环依赖 '+[...stack.slice(stack.indexOf(file)),file].join(' → '))
  if(seen.has(file))return
  assert.ok(graph.has(file),'找不到源码 '+file)
  stack.push(file)
  for(const child of graph.get(file))visit(child)
  stack.pop()
  seen.add(file)
}
visit('game/src/main.ts')
assert.deepEqual([...graph.keys()].filter(file=>!seen.has(file)),[],'未从入口引用的模块')
console.log(pkg.version,docs.length+' documents,',links+' links,',imports+' tool imports,',seen.size+' source modules,',views.size+' camera presets')
