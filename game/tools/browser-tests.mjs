// Keep one WebGL session at a time. Several tests use real-time steering
// and their results are sensitive to competition for the same GPU.
import {spawnSync} from 'node:child_process'
import {readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
const suites=new Map([['smoke','tools/smoke.mjs'],['touch','tools/touch.mjs']])
for(const file of readdirSync(new URL('./qa/',import.meta.url)).sort()){
  if(file.endsWith('-check.mjs'))suites.set(file.slice(0,-10),'tools/qa/'+file)
}
const args=process.argv.slice(2)
if(args[0]==='--list'){
  console.log([...suites.keys()].join(' '))
  process.exit(0)
}
const selected=args.length===0?['smoke','touch','landscape','end']:args[0]==='--all'?[...suites.keys()]:args
for(const name of selected){
  if(!suites.has(name))throw new Error('没有这组测试 '+name+'，用 --list 查看名称')
}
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
