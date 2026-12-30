// The base game reads this snapshot without importing the workshop or a renderer.
export type Options=Record<string,string|number|boolean>
export type ActiveModule={settings:Options,assets:Record<string,string>}
let active=new Map<string,ActiveModule>()
const listeners=new Set<()=>void>()
export function isModuleEnabled(id:string){
  return typeof window==='undefined'||active.has(id)
}
export function moduleSettings(id:string):Options{
  return active.get(id)?.settings??{}
}
export function moduleAsset(id:string,name:string):string{
  if(typeof window==='undefined')return 'expansions/'+id+'/'+name
  const url=active.get(id)?.assets[name]
  if(!url)throw Error('未启用扩展资源 '+id+'/'+name)
  return url
}
export type WorkshopRequest={id?:string,source?:'action'|'selection'}
export function requestModule(id?:string,source:WorkshopRequest['source']='action'){
  if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent<WorkshopRequest>('qiushi-workshop',{detail:{id,source}}))
}
export function reportModuleError(id:string,error:unknown){
  if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('qiushi-module-error',{detail:{id,error}}))
}
export function onModulesChanged(fn:()=>void){
  listeners.add(fn)
  return ()=>{listeners.delete(fn)}
}
export function publishModules(next:Map<string,ActiveModule>){
  active=next
  for(const update of [...listeners]){
    try{update()}catch(error){console.warn('扩展切换失败',error)}
  }
}
