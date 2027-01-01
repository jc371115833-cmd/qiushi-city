// The build, ZIP and container all verify the same ordered list of public files.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {lstat,readdir,readFile} from 'node:fs/promises'
import {join,posix} from 'node:path'
import {existsSync,readFileSync} from 'node:fs'
import {gameDir,linksFor,localPath,notices} from './areas.mjs'
import {verifyWorkshop} from './workshop.mjs'

export const sums='SITE-SHA256.txt'
const hashed=/^assets\/[\w.-]+-[\w-]{8}\.(?:js|css|woff2|ttf|jpg|png|glb|webp|mp3|svg)$/
const generated=/^(?:workshop-sw\.js|\.vite\/manifest\.json|(?:[a-z][a-z0-9-]*\/)?index\.html|[a-z][a-z0-9-]*-osm-odbl\.json|YUQUAN\.txt)$/
const digest=data=>createHash('sha256').update(data).digest('hex')
const text=data=>Buffer.from(data).toString('utf8')

// The public and personal variants have the same logical IDs. A matching
// filename, or recalculating SITE-SHA256.txt, cannot authorize a replacement.
export function verifyPublicCast(files){
  const approved=JSON.parse(readFileSync(new URL('./campus-cast/public.json',import.meta.url),'utf8'))
  const portraits=Object.keys(approved).filter(name=>/^\d+\.webp$/.test(name))
  assert.ok(portraits.length>=6&&portraits.length*2===Object.keys(approved).length,'公开造型清单不完整')
  // Pin contributed rigs and older portraits separately. Rebuilding the six
  // illustrated pairs must not implicitly approve a different imported GLB.
  const imported=JSON.parse(readFileSync(new URL('./campus-cast/imported.json',import.meta.url),'utf8'))
  const stock=new Map(Object.entries(imported).map(([path,sha])=>[posix.basename(path),{path,sha}]))
  assert.equal(stock.size,Object.keys(imported).length,'公开模型清单存在同名文件')
  const entries=new Map()
  for(const name of Object.keys(files)){
    const match=/^assets\/(.+)-[\w-]{8}\.(glb|webp)$/.exec(name)
    if(!match)continue
    const key=match[1]+'.'+match[2]
    if(!Object.hasOwn(approved,key)){
      const item=stock.get(key)
      if(!item){
        assert.ok(match[2]!=='glb'&&!/^\d+\.webp$/.test(key),'未经审核的模型或角色头像 '+key)
        continue
      }
      assert.ok(digest(files[name])===item.sha&&digest(readFileSync(localPath(gameDir,item.path)))===item.sha,
        '模型或头像与来源清单不符 '+item.path)
    }
    assert.ok(!entries.has(key),'重复的公开造型资源 '+key)
    entries.set(key,name)
  }
  for(const [file,sha] of Object.entries(approved)){
    const path=file.endsWith('.glb')?'expansions/'+file.slice(0,-4)+'/'+file:'assets/character/guests/'+file
    const item=entries.get(file)
    assert.ok(item&&digest(files[item])===sha&&digest(readFileSync(localPath(gameDir,path)))===sha,
      '公开模型或头像与审核清单不符 '+file+'，请核对公开素材及生成脚本')
  }
}

export function verifyPublicText(content,name){
  assert.ok(!/(?:__local_cast\/|QiushiCity[\\/]private-cast|1\.0\.0-local)/.test(content),
    '发行文件含本机角色引用 '+name)
}

export function checksums(files){
  return Object.keys(files).filter(n=>n!==sums).sort().map(n=>digest(files[n])+'  '+n+'\n').join('')
}

export async function readSite(dir){
  assert.ok((await lstat(dir)).isDirectory(),'站点目录不可指向符号链接')
  const files=Object.create(null)
  async function walk(base){
    for(const item of await readdir(join(dir,base),{withFileTypes:true})){
      const name=base+item.name
      if(item.isDirectory()){
        assert.ok(!base&&/^(?:\.vite|[a-z][a-z0-9-]*)$/.test(name),'非构建目录 '+name)
        await walk(name+'/')
      }else{
        assert.ok(item.isFile()&&(name===sums||hashed.test(name)||generated.test(name)),'不应分发文件或符号链接 '+name)
        files[name]=await readFile(join(dir,name))
      }
    }
  }
  await walk('')
  return files
}

export function verifySite(files,catalog,root=gameDir){
  assert.ok(files[sums]&&text(files[sums])===checksums(files),'站点文件缺失、被修改或多出文件')
  const required=new Set(['YUQUAN.txt','workshop-sw.js',sums])
  for(const area of catalog.areas){
    required.add(area.entry)
    if(existsSync(join(root,area.dir,'tools/database.ts')))required.add(area.id+'-osm-odbl.json')
  }
  for(const name of required)assert.ok(files[name]?.length,'缺少文件 '+name)
  const folded=new Set()
  for(const [name,bytes] of Object.entries(files)){
    assert.ok(required.has(name)||hashed.test(name),'意外的站点文件 '+name)
    assert.ok(!folded.has(name.toLowerCase()),'文件名大小写冲突 '+name)
    folded.add(name.toLowerCase())
    if(/\.(?:html|js|css|txt)$/.test(name))verifyPublicText(text(bytes),name)
    if(/\.(?:js|css)$/.test(name)){
      const refs=text(bytes).match(/[\w.-]+-[\w-]{8}\.(?:js|css|woff2|ttf|jpg|png|glb|webp|mp3|svg)\b/g)??[]
      for(const file of refs)assert.ok(files['assets/'+file],name+' 缺少资源 '+file)
    }
  }
  for(const area of catalog.areas){
    const html=text(files[area.entry])
    assert.ok(html.includes('data-area="'+area.id+'"'),area.entry+' 区域标记错误')
    for(const {id,href} of linksFor(area,catalog)){
      assert.ok(html.includes('data-destination="'+id+'" href="'+href+'"'),area.entry+' 缺少入口 '+id)
    }
    for(const [,ref] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)){
      if(/^(?:https?:|data:|#|mailto:)/.test(ref))continue
      const target=posix.join(posix.dirname(area.entry),ref.split(/[?#]/)[0])
      assert.ok(files[target],area.entry+' 缺少链接文件 '+target)
    }
  }
  assert.equal(text(files['YUQUAN.txt']),notices(catalog,root),'构建署名与区域名单不一致')
  verifyWorkshop(files,catalog.areas)
}

// Walk the entire dependency tree per entry, including async imports. A valid
// hash alone is not sufficient if the wrong campus was pulled into a chunk.
export function collectOutput(output,catalog){
  const files=Object.create(null)
  const owners=new Map()
  let manifest
  for(const item of output){
    const name=item.fileName
    if(name==='.vite/manifest.json'){
      manifest=JSON.parse(text(item.source))
      continue
    }
    assert.ok(!files[name]&&(hashed.test(name)||catalog.areas.some(a=>a.entry===name)),'意外构建文件 '+name)
    files[name]=Buffer.from(item.type==='chunk'?item.code:item.source)
    const modules=item.type==='chunk'?Object.keys(item.modules):item.originalFileNames??[]
    const ids=new Set()
    for(const mod of modules){
      const owner=/(?:^|\/)areas\/([^/]+)\//.exec(mod.replaceAll('\\','/'))?.[1]
      if(owner){
        assert.ok(catalog.areas.some(a=>a.id===owner),'未登记区域进入产物 '+mod)
        ids.add(owner)
      }
    }
    owners.set(name,ids)
  }
  assert.ok(manifest,'缺少 Vite 构建清单')
  // Static chunk cycles can read an uninitialised binding before the first
  // campus frame. A dynamic import is a separate load, so ignore those edges.
  const checked=new Set(),stack=new Set()
  function checkOrder(key){
    if(checked.has(key))return
    assert.ok(!stack.has(key),'构建分块循环 '+[...stack,key].join(' → '))
    stack.add(key)
    for(const dep of manifest[key]?.imports??[])checkOrder(dep)
    stack.delete(key)
    checked.add(key)
  }
  for(const key of Object.keys(manifest))checkOrder(key)
  const reachable=new Set()
  for(const area of catalog.areas){
    const seen=new Set()
    function include(file){
      assert.ok(files[file],area.id+' 引用缺失 '+file)
      const regions=owners.get(file)
      assert.ok(!regions.size||regions.has(area.id),'跨区域打包 '+area.id+' → '+file)
      if(file.endsWith('.js'))assert.ok(regions.size<=1,'脚本包含多个区域 '+file)
      reachable.add(file)
    }
    function visit(key){
      if(seen.has(key))return
      seen.add(key)
      const chunk=manifest[key]
      assert.ok(chunk,'未找到依赖 '+key)
      for(const file of [chunk.file,...chunk.assets??[],...chunk.css??[]])include(file)
      for(const dep of [...chunk.imports??[],...chunk.dynamicImports??[]])visit(dep)
    }
    include(area.entry)
    const entry=manifest[area.entry]
    assert.ok(entry?.isEntry&&text(files[area.entry]).includes(entry.file),area.entry+' 不是有效入口')
    visit(area.entry)
  }
  assert.deepEqual(Object.keys(files).filter(f=>!reachable.has(f)),[],'存在未从入口引用的产物')
  return files
}
