// Keep the canonical CLI name unambiguous. Legacy short names refer to the home area.
import {existsSync,readdirSync} from 'node:fs'
import {readAreas} from './areas.mjs'

const {areas,home}=readAreas()
export const suites=new Map()
for(const {id,dir} of areas){
  const folder=new URL('../'+dir+'/tools/qa/',import.meta.url)
  if(!existsSync(folder))continue
  for(const file of readdirSync(folder).sort()){
    if(!file.endsWith('-check.mjs'))continue
    const name=file.slice(0,-10)
    const key=id+':'+name
    if(!/^[a-z][a-z0-9-]*$/.test(name)||suites.has(key))throw Error('测试组名错误或重复 '+key)
    suites.set(key,dir+'/tools/qa/'+file)
  }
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
  const names=args.length?args:['smoke','touch','landscape','end',
    ...areas.filter(a=>a.id!==home&&suites.has(a.id+':smoke')).map(a=>a.id+':smoke')]
  const selected=new Set()
  for(const name of names){
    const key=name.includes(':')?name:home+':'+name
    if(!suites.has(key))throw new Error('没有这组测试 '+name+'，用 --list 查看名称')
    selected.add(key)
  }
  return [...selected]
}
