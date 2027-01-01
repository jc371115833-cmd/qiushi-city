import catalog from './catalog.json'
import type {Options} from '../../platform/workshop/access'
import {localCast} from '../../platform/workshop/localCast'

export type Definition={
  id:string,name:string,en:string,description:string,descriptionEn:string,author:string,license:string,
  version:string,game:string,category:'suit'|'character'|'vehicle'|'graphics'|'map',
  capabilities:string[],dependencies:string[],conflicts:string[],source:string,resource:string,defaults?:Options
}
export const definitions=(catalog as Definition[]).map(m=>({...m,...localCast[m.id]?.details}))
export function accepts(game:string,range:string){
  const tuple=(v:string)=>v.split('.').map(Number)
  const cmp=(v:string)=>tuple(game).reduce((d,n,i)=>d||n-tuple(v)[i],0)
  const match=/^>=(\d+\.\d+\.\d+) <(\d+\.\d+\.\d+)$/.exec(range)
  return !!match&&cmp(match[1])>=0&&cmp(match[2])<0
}
export function validateCatalog(list:Definition[]){
  const ids=new Map(list.map(m=>[m.id,m]))
  if(ids.size!==list.length)throw Error('duplicate')
  const seen=new Set<string>()
  function visit(m:Definition,stack:string[]){
    if(stack.includes(m.id))throw Error('cycle')
    if(seen.has(m.id))return
    if(!/^[a-z][a-z0-9-]+$/.test(m.id)||!m.author||!m.license)throw Error('manifest')
    for(const dep of [...m.dependencies,...m.conflicts]){
      if(!ids.has(dep)||dep===m.id)throw Error('missing')
    }
    for(const dep of m.dependencies)visit(ids.get(dep)!,[...stack,m.id])
    seen.add(m.id)
  }
  for(const m of list)visit(m,[])
}
export function mayEnable(m:Definition,enabled:Set<string>,list=definitions){
  return m.dependencies.every(id=>enabled.has(id))&&!list.some(other=>enabled.has(other.id)&&
    (m.conflicts.includes(other.id)||other.conflicts.includes(m.id)))
}
export function options(m:Definition,values:Options={}):Options{
  const out={...m.defaults}
  for(const [id,value] of Object.entries(values)){
    if(typeof out[id]!==typeof value)continue
    if(id==='hotkey'&&!['8','F7','F9'].includes(String(value)))continue
    if(id==='volume'&&(typeof value!=='number'||!Number.isFinite(value)||value<0||value>100))continue
    out[id]=value
  }
  return out
}
