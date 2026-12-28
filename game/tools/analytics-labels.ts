// Keep public labels in sync with the game. The service needs only the result.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {writeFile,rename,rm} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {readAreas} from './areas.mjs'

type Labels={jobs:{id:string,title:string}[],places:string[]}
type Region={name:string,path:string,jobs:Record<string,string>,places:string[]}
const areas:Record<string,Region>={}
for(const {id,name,path,dir} of readAreas().areas){
  const url=new URL('../'+dir+'/tools/labels.ts',import.meta.url)
  const data:Labels=existsSync(url)?await import(url.href):{jobs:[],places:[]}
  assert.ok(Array.isArray(data.jobs)&&Array.isArray(data.places),id+' 词典格式错误')
  const jobs:Record<string,string>=Object.create(null)
  for(const job of data.jobs){
    assert.ok(typeof job.id==='string'&&/^[\w-]+$/.test(job.id)&&!Object.hasOwn(jobs,job.id),id+' 委托编号错误或重复')
    jobs[job.id]=job.title
  }
  const places=data.places
  assert.ok([...Object.values(jobs),...places].every(s=>typeof s==='string'&&s.trim()),id+' 委托或地标名称不能为空')
  areas[id]={name:name.replace(/校区$/,'')||name,path,jobs,places}
  console.log(id,data.jobs.length,'项活动',places.length,'个地点')
}
const directory=new URL('../../deploy/analytics/',import.meta.url)
const dest=new URL('labels.json',directory)
const temp=new URL('.labels-'+randomUUID()+'.tmp',directory)
try{
  await writeFile(temp,JSON.stringify({areas})+'\n',{flag:'wx'})
  await rename(temp,dest)
}finally{
  await rm(temp,{force:true})
}
