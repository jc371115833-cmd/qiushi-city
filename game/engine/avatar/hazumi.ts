import {Group, LoadingManager, Mesh, type Object3D} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {asset} from '../../assets/catalog.js'
import {hazumiMorphs,type Profile} from '../../platform/identity'
import {paintHazumi} from './hazumiPaint.js'
import {bindHazumi} from './hazumiRig.js'

// Keep one immutable source. Gameplay, character creation and the wardrobe
// need different poses and can all be visible during a scene transition.
let pending:Promise<boolean>|undefined
let original:Object3D|undefined
export function prepareHazumi(){
  if(import.meta.env?.MODE==='portable')return Promise.resolve(false)
  return pending??=new GLTFLoader(new LoadingManager()).loadAsync(asset('character/hazumi.glb')).then(({scene})=>{
    original=scene
    return true
  }).catch(error=>{
    pending=undefined
    console.warn('羽澄载入失败，使用书宁的备用造型',error)
    return false
  })
}

// Return the registered head layers without the costume, hair or rig.
// Geometry and texture data still belong to the immutable GLB here.
export function cloneFaceSource(){
  if(!original)return
  const face=new Group()
  for(const part of original.children){
    if(/^(Head|Eye|Lash|Brow|Iris|Ear|Art(Blush|Nose|Lips|Oral|Glow|Mouth|Ear))/.test(part.name)){
      face.add(part.clone())
    }
  }
  return face
}

function expressions(root:Object3D){
  const parts:Mesh[]=[]
  root.traverse(m=>{
    if(m instanceof Mesh&&!m.userData.hazumiInk&&m.morphTargetDictionary&&m.morphTargetInfluences)parts.push(m)
  })
  let previous='',weight=-1
  return (portrait:Profile)=>{
    const key=hazumiMorphs[portrait.expression??0]??''
    const value=(portrait.intensity??100)/100
    if(previous===key&&weight===value)return
    // Reset every part, including the separate eye highlights and line work.
    // Overlapping full-strength eye/mouth shapes can fold the face mesh.
    for(const mesh of parts){
      const values=mesh.morphTargetInfluences!
      values.fill(0)
      const index=mesh.morphTargetDictionary![key]
      if(index!=null)values[index]=value
    }
    previous=key
    weight=value
  }
}

export function displayHazumi(parent:Object3D,portrait:Profile,studio:boolean){
  if(!original)return
  const root=original.clone()
  root.name='Hazumi'
  parent.add(root)
  let sync:ReturnType<typeof bindHazumi>|undefined
  let clear:(()=>void)|undefined
  function dispose(){
    root.removeFromParent()
    clear?.()
    sync?.dispose()
  }
  try{
    if(!studio)sync=bindHazumi(root,parent)
    clear=paintHazumi(root,studio)
    const update=expressions(root)
    update(portrait)
    sync?.()
    return {root,update,sync,dispose}
  }catch(error){
    dispose()
    console.warn('羽澄显示失败，保留原角色',error)
    return
  }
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
  if(original)equip()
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
