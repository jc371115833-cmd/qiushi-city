import { SkinnedMesh, type Object3D } from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { guestFiles, guestIndex, type Profile } from '../../platform/identity'
import { characterAsset } from './characterAsset'
import type { bindGuestRig } from '../../expansions/characters/index'

const modules=guestFiles.map(id=>characterAsset(id,async scene=>{
  if(import.meta.env?.MODE==='portable')throw Error('Requires the web edition')
  const {fitGuest}=await import('../../expansions/characters/index')
  return fitGuest(scene)
}))
type Binding = ReturnType<typeof bindGuestRig>
type Guest = {root?:Object3D,rig?:Binding,driver:Object3D,visible:boolean}
const active = new WeakMap<Object3D,Guest>()
const rigs = new WeakMap<Object3D,Binding>()

// Start while the campus is built, so the first playable frame uses the chosen skin.
export function prepareProfileGuest(profile?:Profile|null) {
  const id=guestIndex(profile)
  if(id===undefined || !modules[id].enabled()) return undefined
  return prepareGuest(id)
}

export function prepareGuest(id:number): Promise<boolean> {
  return modules[id]?.prepare() ?? Promise.resolve(false)
}

export function guestRigOf(parent:Object3D){
  const own = active.get(parent)
  if(own)return own.rig
  const mesh = parent.getObjectByName('CampusGuest')
  return mesh && rigs.get(mesh)
}

export function removeGuest(host:Object3D){
  const guest=active.get(host)
  if(!guest)return
  active.delete(host)
  guest.driver.visible=guest.visible
  guest.root?.removeFromParent()
  guest.root?.traverse(node=>{if(node instanceof SkinnedMesh)node.skeleton.dispose()})
}

export function equipGuest(host:Object3D,driver:Object3D,portrait?:Profile|null){
  removeGuest(host)
  const id=guestIndex(portrait)
  if(id===undefined||!modules[id].enabled())return
  const guest:Guest={driver,visible:driver.visible}
  active.set(host,guest)
  const attach=()=>{
    const asset=modules[id].get()
    if(!asset||active.get(host)!==guest)return
    const root=guest.root=clone(asset.scene)
    root.name='CampusGuest'
    host.add(root)
    try{
      guest.rig=asset.bindGuestRig(root,driver)
      guest.rig.sync()
      rigs.set(root,guest.rig)
      driver.visible=false
    }catch(error){
      removeGuest(host)
      console.warn('模型绑定失败',guestFiles[id],error)
    }
  }
  if(modules[id].get())attach()
  else void prepareGuest(id).then(attach)
}

export function syncGuest(host:Object3D,blink=0){
  active.get(host)?.rig?.sync(blink)
}

// Opening the wardrobe clones a walker with its driver. A guest has its own
// skeleton and must be fitted to the new driver independently.
export function cloneWithoutGuest<T>(host:Object3D,make:()=>T){
  const guest=active.get(host)
  if(!guest?.root)return make()
  guest.root.removeFromParent()
  guest.driver.visible=guest.visible
  try{return make()}finally{
    guest.driver.visible=false
    host.add(guest.root)
  }
}
