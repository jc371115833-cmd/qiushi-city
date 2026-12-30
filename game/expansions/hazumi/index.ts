import {Mesh, type Object3D} from 'three'
import {hazumiMorphs,type Profile} from '../../platform/identity'
import {paintHazumi} from '../../engine/avatar/illustratedPaint.js'
import {bindHazumi} from './hazumiRig.js'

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

export function displayHazumi(original:Object3D,parent:Object3D,portrait:Profile,studio:boolean){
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
