// A metrics image must describe the same job IDs and place indices as its web build.
import assert from 'node:assert/strict'
import {writeFile,rename,rm} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {stops} from '../zhoushan/src/locations.js'
import {missions} from '../zhoushan/src/missionJournal.js'
import {JOBS} from '../src/content'
import {PLACES} from '../src/world/places'

const jobs=Object.fromEntries(JOBS.map(job=>[job.id,job.title]))
const places=PLACES.map(place=>place.name)
assert.equal(Object.keys(jobs).length,JOBS.length,'委托编号不能重复')
assert.ok([...Object.values(jobs),...places].every(s=>s.trim().length),'委托或地标名称不能为空')
const seaJobs=Object.fromEntries(missions.map(j=>[j.id,j.title]))
assert.equal(Object.keys(seaJobs).length,missions.length)
assert.ok(!Object.hasOwn(seaJobs,'kayak'))
const areas={
  yuquan:{name:'玉泉',path:'/',jobs,places},
  zhoushan:{name:'舟山',path:'/zhoushan/',jobs:{...seaJobs,kayak:'自由划艇计时'},places:stops.map(point=>point[0])}
}
const dest=new URL('../../deploy/analytics/labels.json',import.meta.url)
const temp=new URL('.labels-'+randomUUID()+'.tmp',dest)
try{
  await writeFile(temp,JSON.stringify({areas})+'\n',{flag:'wx'})
  await rename(temp,dest)
}finally{
  await rm(temp,{force:true})
}
for(const [id,a] of Object.entries(areas))console.log(id,Object.keys(a.jobs).length,'项活动',a.places.length,'个地点')
