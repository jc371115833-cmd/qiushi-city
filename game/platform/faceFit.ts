import {Color,DynamicDrawUsage,Mesh,type BufferGeometry,type MeshStandardMaterial,type Object3D} from 'three'
import {sculptPoint,dyes,complexions,type Profile} from './identity'

// The four GLB heads use millimetres, with the eye plane at y=47.
const fits=new WeakMap<BufferGeometry,{key:string,geometry:BufferGeometry,material:MeshStandardMaterial}>()
const originals=new WeakMap<BufferGeometry,BufferGeometry>()
const uses=new WeakMap<BufferGeometry,number>()
type FacePart={name:string,geometry:BufferGeometry,material:MeshStandardMaterial}

// Preserve the artist's smoothing across UV seams. Only the normal change
// caused by moving the triangles is added to the imported normals.
const offsets=new WeakMap<BufferGeometry,Float32Array>()
function refitNormals(source:BufferGeometry,geometry:BufferGeometry){
  const original=source.getAttribute('normal')
  if(!original || !source.index)return
  let offset=offsets.get(source)
  if(!offset){
    const rest=source.clone()
    rest.computeVertexNormals()
    const n=rest.getAttribute('normal')
    offset=new Float32Array(n.count*3)
    for(let i=0;i<n.count;i++){
      offset[3*i]=original.getX(i)-n.getX(i)
      offset[3*i+1]=original.getY(i)-n.getY(i)
      offset[3*i+2]=original.getZ(i)-n.getZ(i)
    }
    offsets.set(source,offset)
    rest.dispose()
  }
  geometry.computeVertexNormals()
  const normal=geometry.getAttribute('normal')
  for(let i=0;i<normal.count;i++){
    normal.setXYZ(i,normal.getX(i)+offset[3*i],normal.getY(i)+offset[3*i+1],normal.getZ(i)+offset[3*i+2])
  }
  geometry.normalizeNormals()
}

function deform(source:BufferGeometry,geometry:BufferGeometry,profile:Profile){
  const rest=source.getAttribute('position')
  const p=geometry.getAttribute('position')
  const point:[number,number,number]=[0,0,0]
  for(let i=0;i<p.count;i++){
    const [x,y,z]=sculptPoint(rest.getX(i),rest.getY(i)-47,rest.getZ(i),profile,point)
    p.setXYZ(i,x,y+47,z)
  }
  p.needsUpdate=true
  // Fit both ends of each relative target so eyelids and lashes still meet
  // after changing the eye opening. Always start at rest, even during drags.
  if(source.morphTargetsRelative)source.morphAttributes.position?.forEach((delta,k)=>{
    const target=geometry.morphAttributes.position![k]
    for(let i=0;i<delta.count;i++){
      const dx=delta.getX(i),dy=delta.getY(i),dz=delta.getZ(i)
      if(!dx&&!dy&&!dz)continue
      const [x,y,z]=sculptPoint(rest.getX(i)+dx,rest.getY(i)+dy-47,rest.getZ(i)+dz,profile,point)
      target.setXYZ(i,x-p.getX(i),y+47-p.getY(i),z-p.getZ(i))
    }
    target.needsUpdate=true
  })
  refitNormals(source,geometry)
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
}

// A portrait editor owns exactly one private copy per part. Photo casts and
// other actors may continue rendering the same saved face while it is edited.
// Detailed layered heads already own their editable buffers. Keep callbacks
// off userData so a wardrobe or photo clone never edits the original actor.
type Sculpt={skin:Mesh,rest:ReturnType<BufferGeometry['getAttribute']>,update:(p:Profile)=>void,dispose:()=>void}
export const layeredFaces=new WeakMap<Mesh,Sculpt>()

export function editPortrait(root:Object3D){
  const skin=root.getObjectByName('Skin')
  if(!(skin instanceof Mesh)||!skin.parent)return
  const layered=layeredFaces.get(skin)
  if(layered)return layered
  const rest=(originals.get(skin.geometry)??skin.geometry).getAttribute('position')
  const parts=skin.parent.children
    .filter((mesh):mesh is Mesh=>mesh instanceof Mesh && ['Skin','Eyes','Brows','Lashes'].includes(mesh.name))
    .map(mesh=>{
      const saved=mesh.geometry
      const source=originals.get(saved)??saved
      const geometry=mesh.geometry=source.clone()
      const contour=mesh.children.find(o=>o.name==='Ink contour')
      if(contour instanceof Mesh)contour.geometry=geometry
      for(const attr of [geometry.attributes.position,geometry.attributes.normal]){
        if(attr && 'setUsage' in attr)attr.setUsage(DynamicDrawUsage)
      }
      return {mesh,saved,source,geometry,contour}
    })
  return {
    skin,
    rest,
    update(profile:Profile){
      // Preview is a fixed neutral pose. Three packs morphs on first draw,
      // so the animated player uses the final fit built at save time.
      for(const {source,geometry} of parts)deform(source,geometry,profile)
    },
    dispose(){
      for(const {mesh,saved,geometry,contour} of parts){
        if(contour instanceof Mesh&&contour.geometry===geometry)contour.geometry=saved
        if(mesh.geometry===geometry)mesh.geometry=saved
        geometry.dispose()
      }
      parts.length=0
    },
  }
}

// The renderer keeps GPU buffers until dispose(). Release only custom fits,
// and only after the player and any photos using this fit have let go.
export function retainFit(geometry:BufferGeometry){
  if(originals.has(geometry))uses.set(geometry,(uses.get(geometry)??0)+1)
}
export function releaseFit(geometry:BufferGeometry){
  const count=uses.get(geometry)
  if(!count)return
  if(count>1)uses.set(geometry,count-1)
  else {
    uses.delete(geometry)
    geometry.dispose()
  }
}

export function fitPart(part:FacePart,profile:Profile|null,originalTone:string){
  if(!profile)return part
  const key=JSON.stringify(profile)
  const prior=fits.get(part.geometry)
  if(prior?.key===key)return prior
  const geometry=part.geometry.clone()
  deform(part.geometry,geometry,profile)
  originals.set(geometry,part.geometry)
  const material=part.name==='Skin'?tint(part.material,originalTone,complexions[profile.skin]):part.material
  const result={key,geometry,material}
  fits.set(part.geometry,result)
  return result
}
const palettes=new WeakMap<MeshStandardMaterial,Map<string,MeshStandardMaterial>>()
function tint(source:MeshStandardMaterial,original:string,color:string){
  let colors=palettes.get(source)
  if(!colors)palettes.set(source,colors=new Map())
  const key=original+'-'+color
  const old=colors.get(key)
  if(old)return old
  const mat=source.clone(),base=new Color(original),tone=new Color(color)
  mat.onBeforeCompile=source.onBeforeCompile
  mat.color.multiply(new Color(tone.r/base.r,tone.g/base.g,tone.b/base.b))
  colors.set(key,mat)
  return mat
}
export function tintHair(source:MeshStandardMaterial,profile:Profile|null,original:string){
  return profile?tint(source,original,dyes[profile.dye]):source
}
