// Keep one WebGL session at a time. Several tests use real-time steering
// and their results are sensitive to competition for the same GPU.
import {spawnSync} from 'node:child_process'
import {suites,selectSuites} from './browser-suites.mjs'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
const args=process.argv.slice(2)
if(args.length===1&&args[0]==='--list'){
  console.log([...suites.keys()].join(' '))
  process.exit(0)
}
const selected=selectSuites(args)
const failed=[]
for(const name of selected){
  const start=Date.now()
  console.log('▶',name)
  const result=spawnSync(process.execPath,[suites.get(name)],{cwd:root,stdio:'inherit'})
  if(result.error)throw result.error
  const ok=result.status===0
  if(!ok)failed.push(name)
  console.log(ok?'PASS':'FAIL',name,Math.round((Date.now()-start)/1000)+'s')
  if(result.signal)break
}
if(failed.length){
  console.error('失败的测试组',failed.join(' '))
  process.exitCode=1
}
