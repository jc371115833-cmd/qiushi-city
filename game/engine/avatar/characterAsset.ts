import { LoadingManager, Mesh, SkinnedMesh, Texture, type Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { isModuleEnabled, moduleAsset, onModulesChanged, reportModuleError } from '../../platform/workshop/access'

// Both campus entry and the fitting room wait on the same cached model.
export const characterTimeout=15000

// SkeletonUtils clones share the source geometry, materials and textures. Only
// the last user of this particular GLB may close its decoded bitmaps.
function disposeScene(scene:Object3D){
  const owned=new Set<{dispose():void}>()
  const images=new Set<ImageBitmap>()
  scene.traverse(node=>{
    if(!(node instanceof Mesh))return
    if(node instanceof SkinnedMesh&&node.skeleton)owned.add(node.skeleton)
    owned.add(node.geometry)
    for(const material of [node.material].flat()){
      if(owned.has(material))continue
      owned.add(material)
      for(const map of Object.values(material)){
        if(!(map instanceof Texture))continue
        owned.add(map)
        // A map and its colour-space clone can share one ImageBitmap.
        if(typeof ImageBitmap!=='undefined'&&map.image instanceof ImageBitmap)images.add(map.image)
      }
    }
  })
  for(const resource of owned)resource.dispose()
  for(const image of images)image.close()
}

// Keep one unclaimed selection across the gap between loading and rendering.
// A temporary fitting must not leave every installed 4K skin in memory.
type Spare={evict:()=>void,prepared:boolean,scene?:Object3D}
let spare:Spare|undefined
let timeout:number|undefined
function forget(slot:Spare){
  if(spare!==slot)return
  spare=undefined
  clearTimeout(timeout)
  timeout=undefined
}
function remember(slot:Spare,prepared:boolean){
  if(spare&&spare!==slot){
    if(spare.prepared&&!prepared){slot.evict();return}
    spare.evict()
  }
  forget(slot)
  spare=slot
  slot.prepared=prepared
  // Yuquan may still need the city and two 22 s driver downloads after
  // preloading. Cover the 90 s boot watchdog for this one selection only.
  // A released actor just needs a short window for a synchronous redress.
  if(slot.scene&&typeof window!=='undefined'&&typeof window.setTimeout==='function'){
    timeout=window.setTimeout(slot.evict,prepared?90000:2500)
  }
}

type Source<T>=Spare&{
  ready:Promise<boolean>,url?:string,value?:T,users:number
}

// A lease is tied to one installation, even during a same-ID workshop update.
// Removing a module stops new attachments before existing actors are redressed.
export function characterAsset<T>(id:string, fit:(scene:Object3D)=>Promise<T>) {
  let current:Source<T>|undefined
  const enabled=()=>import.meta.env?.MODE!=='portable'&&isModuleEnabled(id)
  const url=()=>moduleAsset(id,id+'.glb')
  function retire(entry:Source<T>){
    if(current===entry)current=undefined
    forget(entry)
    if(entry.users||!entry.scene)return
    const {scene}=entry
    entry.scene=entry.value=undefined
    disposeScene(scene)
  }
  async function load(entry:Source<T>){
    let scene:Object3D|undefined
    try{
      if(current!==entry||!enabled())return false
      entry.url=url()
      scene=(await new GLTFLoader(new LoadingManager()).loadAsync(entry.url)).scene
      if(current!==entry||!enabled())return false
      const result=await fit(scene)
      if(current!==entry||!enabled())return false
      entry.scene=scene
      entry.value=result
      if(spare===entry)remember(entry,true)
      return true
    }catch(error){
      if(current===entry){
        retire(entry)
        reportModuleError(id,error)
        console.warn('可选角色载入失败，保留基础造型',id,error)
      }
      return false
    }finally{
      if(scene&&!entry.scene)disposeScene(scene)
    }
  }
  function start(){
    if(!enabled())return
    if(current)return current
    const entry:Source<T>={
      ready:Promise.resolve().then(()=>load(entry)),
      users:0,prepared:false,evict(){if(!entry.users)retire(entry)},
    }
    return current=entry
  }
  function prepare(budget=0):Promise<boolean>{
    const entry=start()
    if(!entry)return Promise.resolve(false)
    if(!entry.users)remember(entry,true)
    if(!budget||entry.value)return entry.ready
    // A stalled cached GLB must not hold the loading screen indefinitely.
    // Never let a timeout for an old installation disable its replacement.
    let timer:ReturnType<typeof setTimeout>
    const stalled=new Promise<boolean>(done=>{
      timer=setTimeout(()=>{
        if(current===entry){
          retire(entry)
          reportModuleError(id,Error('Character loading timed out'))
        }
        done(false)
      },budget)
    })
    return Promise.race([entry.ready,stalled]).finally(()=>clearTimeout(timer))
  }
  function acquire(){
    const entry=start()
    if(!entry)return
    forget(entry)
    entry.users++
    let released=false
    return {
      ready:entry.ready,
      get:()=>!released&&current===entry&&enabled()?entry.value:undefined,
      release(){
        if(released)return
        released=true
        if(--entry.users)return
        if(current!==entry)return retire(entry)
        // dress() removes the old instance immediately before fitting the
        // next one. Do not cancel its in-flight load during that hand-off.
        queueMicrotask(()=>{
          if(entry.users||current!==entry||spare===entry)return
          if(!entry.scene)retire(entry)
          else remember(entry,false)
        })
      },
    }
  }
  onModulesChanged(()=>{
    if(!current)return
    if(!enabled())return retire(current)
    if(!current.url)return
    // A broken replacement with no GLB must not fall back to the old pixels.
    try{if(current.url===url())return}catch{/* invalidated below */}
    retire(current)
  })
  function get(){
    if(!enabled()||!current)return
    // A ready check on campus entry skips prepare(). Promote a just-released
    // fitting to the selected slot once, without extending it on every read.
    if(current.scene&&!current.users&&(spare!==current||!current.prepared))remember(current,true)
    return current.value
  }
  return {enabled,prepare,acquire,get}
}
