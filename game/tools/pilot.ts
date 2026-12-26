import {Game} from '../src/game'
import {Campus} from '../src/campus'
import {Driver} from '../tests/driver'
import {JOBS,type JobId} from '../src/content'
const w=new Campus()
const ids=process.argv.slice(2)
for(const j of JOBS){
  if(ids.length&&!ids.includes(j.id))continue
  const g=new Game(w)
  if(j.id==='finale')for(const k of JOBS.slice(0,5))g.journal.jobs[k.id]={time:27,best:27,count:1,medal:3}
  const driver=new Driver(g,true)
  const r=driver.run(j.id)
  console.log(j.id,r?.win?'win':r?.reason||'incomplete',driver.elapsed.toFixed(2)+'s',driver.resets+' unsticks',g.active?.index)
  if(!r?.win||driver.resets||ids.length)console.log(driver.logs.slice(0,52).join('\n'))
}
