import {Mesh, type Object3D} from 'three'
import type {Profile} from '../../platform/identity'
import {characterAsset} from './characterAsset'

const courier=characterAsset('hazumi',async scene=>{
  if(import.meta.env?.MODE==='portable')throw Error('Requires the web edition')
  const {displayHazumi}=await import('../../expansions/hazumi/index')
  return (parent:Object3D,portrait:Profile,studio:boolean)=>displayHazumi(scene,parent,portrait,studio)
})
export const prepareHazumi=courier.prepare
export function displayHazumi(parent:Object3D,portrait:Profile,studio:boolean){
  return courier.get()?.(parent,portrait,studio)
}

type Display=NonNullable<ReturnType<typeof displayHazumi>>
type Instance={model?:Display,hidden:Map<Mesh,number>}
const active=new WeakMap<Object3D,Instance>()

// The existing skeleton still drives cameras, props and movement. Hide only
// its rendered surfaces. It must keep updating for the secondary rig.
export function removeHazumi(source:Object3D){
  const actor=active.get(source)
  if(!actor)return
  active.delete(source)
  actor.model?.dispose()
  for(const [part,mask] of actor.hidden)part.layers.mask=mask
}
export function equipHazumi(source:Object3D,portrait:Profile){
  removeHazumi(source)
  const actor:Instance={hidden:new Map()}
  active.set(source,actor)
  function equip(){
    if(active.get(source)!==actor)return
    source.traverse(part=>{
      if(part instanceof Mesh)actor.hidden.set(part,part.layers.mask)
    })
    actor.model=displayHazumi(source,portrait,false)
    if(actor.model)for(const part of actor.hidden.keys())part.layers.disableAll()
  }
  if(courier.get())equip()
  else void prepareHazumi().then(ready=>{if(ready)equip()})
}

export function syncHazumi(source:Object3D){
  active.get(source)?.model?.sync?.()
}

// SkeletonUtils.clone would otherwise copy the second rig, its outlines and
// hidden draw layers when opening the wardrobe after entering a campus.
export function cloneDriver<T>(source:Object3D,make:()=>T){
  const actor=active.get(source)
  if(!actor?.model)return make()
  const {root}=actor.model
  root.removeFromParent()
  for(const [part,mask] of actor.hidden)part.layers.mask=mask
  try{return make()}finally{
    for(const part of actor.hidden.keys())part.layers.disableAll()
    source.add(root)
  }
}
