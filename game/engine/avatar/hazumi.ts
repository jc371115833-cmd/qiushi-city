import {Mesh, type Object3D} from 'three'
import type {Profile} from '../../platform/identity'
import {characterAsset,characterTimeout} from './characterAsset'

const courier=characterAsset('hazumi',async scene=>{
  if(import.meta.env?.MODE==='portable')throw Error('Requires the web edition')
  const {displayHazumi}=await import('../../expansions/hazumi/index')
  return (parent:Object3D,portrait:Profile,studio:boolean)=>displayHazumi(scene,parent,portrait,studio)
})
export const prepareHazumi=(budget=characterTimeout)=>courier.prepare(budget)
export const hazumiReady=()=>!!courier.get()
type Lease=NonNullable<ReturnType<typeof courier.acquire>>
function display(lease:Lease,parent:Object3D,portrait:Profile,studio:boolean){
  try{
    const model=lease.get()?.(parent,portrait,studio)
    if(!model){lease.release();return}
    const dispose=model.dispose
    model.dispose=()=>{try{dispose()}finally{lease.release()}}
    return model
  }catch(error){
    lease.release()
    console.warn('羽澄显示失败，保留原角色',error)
    return
  }
}
export function displayHazumi(parent:Object3D,portrait:Profile,studio:boolean){
  if(!courier.get())return
  const lease=courier.acquire()
  return lease&&display(lease,parent,portrait,studio)
}

type Display=NonNullable<ReturnType<typeof displayHazumi>>
type Instance={model?:Display,hidden:Map<Mesh,number>,release:()=>void}
const active=new WeakMap<Object3D,Instance>()

// The existing skeleton still drives cameras, props and movement. Hide only
// its rendered surfaces. It must keep updating for the secondary rig.
export function removeHazumi(source:Object3D){
  const actor=active.get(source)
  if(!actor)return
  active.delete(source)
  if(actor.model)actor.model.dispose()
  else actor.release()
  for(const [part,mask] of actor.hidden)part.layers.mask=mask
}
export function equipHazumi(source:Object3D,portrait:Profile){
  removeHazumi(source)
  const lease=courier.acquire()
  if(!lease)return
  const actor:Instance={hidden:new Map(),release:lease.release}
  active.set(source,actor)
  const equip=()=>{
    if(active.get(source)!==actor)return
    source.traverse(part=>{
      if(part instanceof Mesh)actor.hidden.set(part,part.layers.mask)
    })
    actor.model=display(lease,source,portrait,false)
    if(actor.model)for(const part of actor.hidden.keys())part.layers.disableAll()
    else removeHazumi(source)
  }
  if(lease.get())equip()
  else void lease.ready.then(equip)
}

export function syncHazumi(source:Object3D){
  active.get(source)?.model?.sync?.()
}
