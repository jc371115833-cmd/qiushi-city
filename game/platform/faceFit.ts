import {Color,type BufferGeometry,type MeshStandardMaterial} from 'three'
import {sculptPoint,dyes,complexions,type Profile} from './identity'

// All three GLB portrait sets use millimetres with the local eye plane at
// y=47. Never edit the geometry in the shared atlas used by the NPC crowd.
const fits=new WeakMap<BufferGeometry,{key:string,geometry:BufferGeometry,material:MeshStandardMaterial}>()
type FacePart={name:string,geometry:BufferGeometry,material:MeshStandardMaterial}
export function fitPart(part:FacePart,profile:Profile|null,originalTone:string){
  if(!profile)return part
  const key=JSON.stringify(profile)
  const prior=fits.get(part.geometry)
  if(prior?.key===key)return prior
  const geometry=part.geometry.clone()
  const p=geometry.getAttribute('position')
  for(let i=0;i<p.count;i++){
    const [x,y,z]=sculptPoint(p.getX(i),p.getY(i)-47,p.getZ(i),profile)
    p.setXYZ(i,x,y+47,z)
  }
  // Rebuild the extents for the new shape. Relative blink/smile targets stay intact.
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  const material=part.name==='Skin'?part.material.clone():part.material
  if(part.name==='Skin'){
    const base=new Color(originalTone),tone=new Color(complexions[profile.skin])
    material.color.multiply(new Color(tone.r/base.r,tone.g/base.g,tone.b/base.b))
  }
  const result={key,geometry,material}
  fits.set(part.geometry,result)
  return result
}
const colors=new Map<string,MeshStandardMaterial>()
export function tintHair(source:MeshStandardMaterial,profile:Profile|null,original:string){
  if(!profile)return source
  const key=original+'-'+profile.dye
  const old=colors.get(key)
  if(old)return old
  const mat=source.clone(),base=new Color(original),tone=new Color(dyes[profile.dye])
  mat.color.multiply(new Color(tone.r/base.r,tone.g/base.g,tone.b/base.b))
  colors.set(key,mat)
  return mat
}
