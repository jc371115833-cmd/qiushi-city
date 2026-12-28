// A metrics image must describe the same job IDs and place indices as its web build.
import assert from 'node:assert/strict'
import {writeFile,rename,rm} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {JOBS} from '../src/content'
import {PLACES} from '../src/world/places'

const jobs=Object.fromEntries(JOBS.map(job=>[job.id,job.title]))
const places=PLACES.map(place=>place.name)
assert.equal(Object.keys(jobs).length,JOBS.length,'委托编号不能重复')
assert.ok([...Object.values(jobs),...places].every(s=>s.trim().length),'委托或地标名称不能为空')
const dest=new URL('../../deploy/analytics/labels.json',import.meta.url)
const temp=new URL('.labels-'+randomUUID()+'.tmp',dest)
try{
  await writeFile(temp,JSON.stringify({jobs,places})+'\n',{flag:'wx'})
  await rename(temp,dest)
}finally{
  await rm(temp,{force:true})
}
console.log('deploy/analytics/labels.json',JOBS.length,'项委托',places.length,'个地点')
