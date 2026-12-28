// One registry for the CLI and the test guide. QA diagnostics such as
// perf.mjs are opt-in and are never run by --all.
import {readdirSync} from 'node:fs'

export const suites=new Map()
for(const file of readdirSync(new URL('./qa/',import.meta.url)).sort()){
  if(file.endsWith('-check.mjs'))suites.set(file.slice(0,-10),'tools/qa/'+file)
}

// Reject typos before opening a browser. Previously a width filter could
// skip every iteration and still return exit code 0, including in CI.
export function selectCases(cases,args=process.argv.slice(2)){
  const key=item=>String(Array.isArray(item)?item[0]:item)
  if(!cases.length)throw new Error('缺少测试用例')
  const keys=cases.map(key)
  for(const arg of args){
    if(!keys.includes(arg))throw new Error('没有测试用例 '+arg+'，可选 '+keys.join(' '))
  }
  return args.length?cases.filter(item=>args.includes(key(item))):cases
}

export function selectSuites(args){
  if(args.length===1&&args[0]==='--all')return [...suites.keys()]
  const names=args.length?args:['smoke','touch','landscape','end']
  for(const name of names){
    if(!suites.has(name))throw new Error('没有这组测试 '+name+'，用 --list 查看名称')
  }
  return [...new Set(names)]
}
