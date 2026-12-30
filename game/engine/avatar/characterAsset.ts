import { LoadingManager, Mesh, Texture, type Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { isModuleEnabled, moduleAsset, onModulesChanged, reportModuleError } from '../../platform/workshop/access'

// The campus loader must never wait for, or fail with, an optional outfit.
// Each outfit owns its own downloads. Studio and gameplay clone the shared
// immutable source only while this exact installation is still active.
export function characterAsset<T>(id:string, fit:(scene:Object3D)=>Promise<T>) {
  let pending:Promise<boolean>|undefined, value:T|undefined, source:Object3D|undefined
  const enabled=()=>import.meta.env?.MODE!=='portable'&&isModuleEnabled(id)
  function prepare():Promise<boolean>{
    if(!enabled())return Promise.resolve(false)
    if(pending)return pending
    const ticket:Promise<boolean>=Promise.resolve().then(async()=>{
      if(pending!==ticket||!enabled())return false
      const url=moduleAsset(id,id+'.glb')
      const {scene}=await new GLTFLoader(new LoadingManager()).loadAsync(url)
      if(pending!==ticket||!enabled())return false
      const result=await fit(scene)
      if(pending!==ticket||!enabled())return false
      source=scene
      value=result
      return true
    }).catch(error=>{
      if(pending===ticket){
        pending=undefined
        reportModuleError(id,error)
        console.warn('可选角色载入失败，保留基础造型',id,error)
      }
      return false
    })
    pending=ticket
    return pending
  }
  onModulesChanged(()=>{
    if(enabled())return
    pending=undefined
    value=undefined
    const owned=new Set<{dispose():void}>()
    source?.traverse(node=>{
      if(!(node instanceof Mesh))return
      owned.add(node.geometry)
      for(const material of [node.material].flat()){
        owned.add(material)
        for(const map of Object.values(material))if(map instanceof Texture)owned.add(map)
      }
    })
    for(const resource of owned)resource.dispose()
    source=undefined
  })
  return {enabled,prepare,get:()=>enabled()?value:undefined}
}
