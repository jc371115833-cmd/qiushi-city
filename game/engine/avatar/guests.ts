import { SkinnedMesh, type Object3D } from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { guestFiles, guestIndex, type Profile } from '../../platform/identity'
import { characterAsset, characterTimeout } from './characterAsset'
import type { bindGuestRig } from '../../expansions/characters/index'
import type { CycleMount } from '../vehicles/cycleFit'

const modules=guestFiles.map(id=>characterAsset(id,async scene=>{
  if(import.meta.env?.MODE==='portable')throw Error('Requires the web edition')
  const {fitGuest}=await import('../../expansions/characters/index')
  return fitGuest(scene)
}))
type Binding = ReturnType<typeof bindGuestRig>
type Guest = {root?:Object3D,rig?:Binding,driver:Object3D,visible:boolean,release:()=>void}
const active = new WeakMap<Object3D,Guest>()
const rigs = new WeakMap<Object3D,Binding>()

export function prepareGuest(id:number,budget=characterTimeout): Promise<boolean> {
  return modules[id]?.prepare(budget) ?? Promise.resolve(false)
}

export function guestReady(id:number){
  return !!modules[id]?.get()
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
  try{
    guest.rig?.dispose()
    if(guest.root){
      rigs.delete(guest.root)
      guest.root.removeFromParent()
      guest.root.traverse(node=>{if(node instanceof SkinnedMesh)node.skeleton.dispose()})
    }
  }finally{guest.release()}
}

export function equipGuest(host:Object3D,driver:Object3D,portrait?:Profile|null){
  removeGuest(host)
  const id=guestIndex(portrait)
  if(id===undefined)return
  const lease=modules[id].acquire()
  if(!lease)return
  const guest:Guest={driver,visible:driver.visible,release:lease.release}
  active.set(host,guest)
  const attach=()=>{
    if(active.get(host)!==guest)return
    const asset=lease.get()
    if(!asset)return removeGuest(host)
    try{
      const root=guest.root=clone(asset.scene)
      root.name='CampusGuest'
      host.add(root)
      guest.rig=asset.bindGuestRig(root,driver)
      guest.rig.sync()
      rigs.set(root,guest.rig)
      driver.visible=false
    }catch(error){
      removeGuest(host)
      console.warn('模型绑定失败',guestFiles[id],error)
    }
  }
  if(lease.get())attach()
  else void lease.ready.then(attach)
}

export function syncGuest(host:Object3D,blink=0,mount?:CycleMount){
  active.get(host)?.rig?.sync(blink,mount)
}

export function animateGuest(host:Object3D,dt:number,mount?:CycleMount){
  active.get(host)?.rig?.animate(dt,mount)
}
