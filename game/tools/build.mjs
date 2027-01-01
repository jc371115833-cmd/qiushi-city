import {attachWorkshop} from './workshop.mjs'
import {build} from 'vite'
import {lstatSync,existsSync} from 'node:fs'
import {mkdir,mkdtemp,rename,rm,writeFile} from 'node:fs/promises'
import {setTimeout as delay} from 'node:timers/promises'
import {dirname,join} from 'node:path'
import assert from 'node:assert/strict'
import {gameDir,notices,readAreas} from './areas.mjs'
import {checksums,collectOutput,readSite,sums,verifyPublicCast,verifySite} from './site.mjs'

process.chdir(gameDir)
const catalog=readAreas()
const {output}=await build({build:{write:false}})
const files=collectOutput(output,catalog)
attachWorkshop(files,output,catalog.areas)
verifyPublicCast(files)
files['YUQUAN.txt']=Buffer.from(notices(catalog))
for(const {id,dir} of catalog.areas){
  const url=new URL('../'+dir+'/tools/database.ts',import.meta.url)
  if(!existsSync(url))continue
  const {database}=await import(url.href)
  const json=database()
  assert.ok(JSON.parse(json),'地图数据为空 '+id)
  files[id+'-osm-odbl.json']=Buffer.from(json)
}
files[sums]=Buffer.from(checksums(files))
verifySite(files,catalog)

// Only replace a known generated directory. Refuse unknown files, junctions
// and symlinks. Keep the last working build on any failure before the swap.
const prior=lstatSync('dist',{throwIfNoEntry:false})
if(prior){
  const old=await readSite('dist')
  assert.ok(!Object.keys(old).length||old[sums]||old['.vite/manifest.json'],'dist 含有来源不明的文件')
  if(old[sums])assert.equal(old[sums].toString(),checksums(old),'dist 内有手工更改，请先备份')
}
// A Windows scanner can briefly retain a file handle after verification.
async function moveBuild(from,to){
  for(let attempt=0;;attempt++){
    try{return await rename(from,to)}
    catch(error){
      if(attempt===8||!['EPERM','EACCES','EBUSY'].includes(error.code))throw error
      await delay(50*(attempt+1))
    }
  }
}
const work=await mkdtemp(join(gameDir,'.build-'))
const next=join(work,'next'),backup=join(work,'previous')
let pending=false
try{
  for(const [name,bytes] of Object.entries(files)){
    const path=join(next,name)
    await mkdir(dirname(path),{recursive:true})
    await writeFile(path,bytes,{flag:'wx'})
  }
  verifySite(await readSite(next),catalog)
  if(prior){await moveBuild('dist',backup);pending=true}
  try{
    await moveBuild(next,'dist')
    pending=false
  }catch(error){
    if(pending){await moveBuild(backup,'dist');pending=false}
    throw error
  }
}finally{
  if(!pending)await rm(work,{recursive:true,force:true,maxRetries:4})
  else console.error('请保留上次的构建目录',backup)
}
console.log('网页入口',catalog.areas.map(a=>a.path).join(' '),Object.keys(files).length,'files')
