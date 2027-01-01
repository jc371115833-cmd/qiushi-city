// The public catalogue is explicit. Never discover releases by listing directories.
import assert from 'node:assert/strict'
import {lstatSync,readFileSync,readdirSync} from 'node:fs'
import {join,posix} from 'node:path'
import {fileURLToPath} from 'node:url'

export const gameDir=fileURLToPath(new URL('../',import.meta.url))
/** @typedef {{id:string,name:string,dir:string,source:string,entry:string,path:string,main:string,shortName?:string,preview?:boolean}} Area */
/** @typedef {{home:string,offline:string,areas:Area[]}} Catalog */
const reserved=/^(?:index|assets|areas|api|admin|healthz|campus|analytics|artifacts|tools|platform|engine|gameplay|ui|tests|dist|release|aux|nul|con|prn|com\d|lpt\d)$/
const kind=path=>lstatSync(path,{throwIfNoEntry:false})
const read=path=>readFileSync(path,'utf8')
function keys(obj,names){
  assert.ok(obj&&typeof obj==='object'&&!Array.isArray(obj),'区域登记应为对象')
  assert.deepEqual(Object.keys(obj).sort(),names,'区域登记字段不正确')
}
export function checkId(id){
  assert.ok(typeof id==='string'&&/^[a-z][a-z0-9-]{0,31}$/.test(id)&&!reserved.test(id),'无效或保留的区域 ID '+id)
}

// Check each path component. Windows also accepts the wrong letter case.
export function localPath(root,relative,folder=false){
  let path=root
  for(const part of relative.split('/')){
    assert.ok(part&&part!=='.'&&part!=='..'&&!part.includes('\\')&&readdirSync(path).includes(part),'路径不存在或大小写不匹配 '+relative)
    path=join(path,part)
    assert.ok(!lstatSync(path).isSymbolicLink(),'区域文件不能是符号链接 '+relative)
  }
  assert.ok(folder?kind(path)?.isDirectory():kind(path)?.isFile(),'路径类型不正确 '+relative)
  return path
}

const label=value=>typeof value==='string'&&value.trim()===value&&value.length>0&&value.length<=32&&!/[<>&%"'\x00-\x1f]/u.test(value)
const key=value=>typeof value==='string'&&/^[a-z][a-z0-9-]{0,31}$/.test(value)&&value!=='constructor'

function checkCampus(area){
  const hasUnlocks=area!=null&&Object.hasOwn(area,'unlocks')
  const hasShortName=area!=null&&Object.hasOwn(area,'shortName')
  keys(area,['anchors','city','dispatch','id','name',...(hasShortName?['shortName']:[]),...(hasUnlocks?['unlocks']:[]),'vehicles'])
  const {id,name,city,anchors,dispatch,vehicles,unlocks}=area
  checkId(id)
  if(hasShortName)assert.ok(label(area.shortName),'无效区域简称 '+id)
  assert.ok(label(name)&&label(city),'区域名或城市名无效 '+id)
  assert.ok(Array.isArray(anchors)&&anchors.length,'区域缺少校门站点 '+id)
  const stops=new Set(),indices=new Set(),labels=new Set()
  for(const point of anchors){
    keys(point,['id','index','name'])
    assert.ok(key(point.id)&&label(point.name)&&Number.isSafeInteger(point.index)&&point.index>=0,
      '无效旅行站点 '+id)
    assert.ok(!stops.has(point.id)&&!indices.has(point.index)&&!labels.has(point.name),'重复旅行站点 '+id)
    stops.add(point.id);indices.add(point.index);labels.add(point.name)
  }
  assert.ok(anchors[0].id==='gate','首站必须是校门 gate '+id)
  assert.ok(typeof dispatch==='boolean'&&Array.isArray(vehicles)&&vehicles.every(key),'无效车库 '+id)
  const fleet=new Set(vehicles)
  assert.equal(fleet.size,vehicles.length,'车型重复 '+id)
  if(!hasUnlocks)return
  assert.ok(Array.isArray(unlocks),'无效解锁表 '+id)
  for(const rule of unlocks){
    keys(rule,['id','job'])
    assert.ok(key(rule.id)&&key(rule.job)&&!fleet.has(rule.id),'无效或重复的解锁车型 '+id)
    fleet.add(rule.id)
  }
}

export function validateCatalog(data){
  keys(data,['default','offline','published'])
  assert.ok(Array.isArray(data.published)&&data.published.length,'公开区域不能为空')
  const ids=new Set(),names=new Set()
  for(const area of data.published){
    checkCampus(area)
    const {id,name}=area
    assert.ok(!ids.has(id)&&!names.has(name),'重复的区域 ID 或名称 '+id)
    ids.add(id);names.add(name)
  }
  for(const key of ['default','offline'])assert.ok(ids.has(data[key]),key+' 必须是已登记的区域')
}

/** @returns {Area} */
export function areaInfo(root,id,name,home){
  checkId(id)
  const dir='areas/'+id
  const source=dir+'/index.html'
  const path=id===home?'/':'/'+id+'/'
  const entry=path.slice(1)+'index.html'
  const html=read(localPath(root,source))
  for(const file of ['README.md','NOTICE.txt']){
    assert.ok(read(localPath(root,dir+'/'+file)).trim(),'请补全 '+dir+'/'+file)
  }
  assert.match(html,/<html [^>]*\blang=["'][^"']+["']/,source+' 缺少 html lang 属性')
  assert.match(html,/<meta\s+charset=[^>]+>/i,source+' 缺少字符集')
  for(const marker of ['data-boot','data-boot-status','data-boot-retry','<!-- area-links -->']){
    const count=marker.startsWith('<')?html.split(marker).length-1:
      (html.match(new RegExp('\\s'+marker+'(?=[\\s=>])','g'))?.length??0)
    assert.equal(count,1,source+' 需要唯一的 '+marker)
  }
  assert.ok(!/\sdata-(area|destination)=/.test(html),source+' 区域名和链接由构建工具写入')
  const scripts=[...html.matchAll(/<script\b[^>]*\bsrc=["']\.\/(src\/[\w/-]+\.[jt]s)["'][^>]*>/g)]
  assert.equal(scripts.length,1,source+' 应有一个 ./src/ 下的模块入口')
  assert.equal(html.match(/<script\b/gi)?.length,1,source+' 请只保留外部模块入口')
  assert.match(scripts[0][0],/\btype=["']module["']/)
  const main=dir+'/'+scripts[0][1]
  localPath(root,main)
  return {id,name,dir,source,entry,path,main}
}

/** @returns {Catalog} */
export function readAreas({root=gameDir,preview='',offline=false}={}){
  const data=JSON.parse(read(localPath(root,'areas.json')))
  validateCatalog(data)
  const home=offline?data.offline:data.default
  const entries=data.published.filter(a=>!offline||a.id===home)
  const areas=entries.map(a=>{
    const area=areaInfo(root,a.id,a.name,home)
    if(a.shortName)area.shortName=a.shortName
    return area
  })
  // A draft gets its own development URL, never a destination in another area.
  if(!offline&&preview&&!areas.some(a=>a.id===preview)){
    areas.push({...areaInfo(root,preview,preview+'（预览）',home),preview:true})
  }
  return {home,offline:data.offline,areas}
}

export function byId(catalog,id){
  const area=catalog.areas.find(a=>a.id===id)
  assert.ok(area,'找不到区域 '+id)
  return area
}

/** @param {Area} area @param {Catalog} catalog */
export function linksFor(area,catalog){
  return catalog.areas.filter(a=>!a.preview&&a.id!==area.id).map(a=>{
    const path=posix.relative(posix.dirname(area.entry),a.entry)
    return {id:a.id,name:a.name,href:path.startsWith('.')?path:'./'+path,home:a.id===catalog.home}
  })
}

// Included by the packer in both modes, outside the browser import graph.
export const sharedLicenses=['assets/fonts/brush-lic.txt','assets/fonts/race-lic.txt']

// Generate a single notice from the same ordered inputs for the site and download.
export function notices(catalog,root=gameDir){
  const {version}=JSON.parse(read(join(root,'package.json')))
  const parts=[read(join(root,'NOTICE.txt')),read(join(root,'../LICENSE')),read(new URL('../LICENSE',import.meta.resolve('three')))]
  // A single campus can also offer challenge cards. Keep the notice in
  // both distributions, independently of code splitting and tree shaking.
  parts.push('uqr (MIT)',read(new URL('../LICENSE',import.meta.resolve('uqr'))))
  for(const file of sharedLicenses)parts.push(read(localPath(root,file)))
  for(const {dir} of catalog.areas){
    parts.push(read(localPath(root,dir+'/NOTICE.txt')))
    const folder=dir+'/licenses'
    if(kind(join(root,folder))){
      for(const file of readdirSync(localPath(root,folder,true)).sort()){
        assert.match(file,/^[\w.-]+\.txt$/)
        parts.push(read(localPath(root,folder+'/'+file)))
      }
    }
  }
  return parts.join('\n\n').replace('{version}',version)
}
