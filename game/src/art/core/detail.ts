import * as T from 'three'
import type {Quality} from '../../environment'

// Reuse the original vertex buffers. Opaque architecture and street meshes
// are in world coordinates. Sort their triangle indices once into nested
// area bands, so a distance change only changes the draw count. No canvas
// textures or intermediate copies have to survive after the initial sort.
type Layer={geo:T.BufferGeometry,box:T.Box3,counts:number[]}
function partition(geo:T.BufferGeometry){
  const idx=geo.index!,pos=geo.getAttribute('position').array
  const original=idx.array.slice(),n=original.length,steps=new Uint8Array(n/3)
  const counts=[0,0,0,0]
  for(let j=0;j<n;j+=3){
    const a=original[j]*3,b=original[j+1]*3,c=original[j+2]*3
    const x=pos[b]-pos[a],y=pos[b+1]-pos[a+1],z=pos[b+2]-pos[a+2]
    const u=pos[c]-pos[a],v=pos[c+1]-pos[a+1],w=pos[c+2]-pos[a+2]
    const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u
    const area4=nx*nx+ny*ny+nz*nz
    const level=area4>1.21?0:area4>.063?1:area4>.00215?2:3
    steps[j/3]=level
    counts[level]+=3
  }
  if(counts[0]>n*.89)return
  for(let i=1;i<4;i++)counts[i]+=counts[i-1]
  const offsets=[0,counts[0],counts[1],counts[2]]
  for(let j=0;j<n;j+=3){
    const level=steps[j/3],i=offsets[level]
    idx.array[i]=original[j];idx.array[i+1]=original[j+1];idx.array[i+2]=original[j+2]
    offsets[level]=i+3
  }
  idx.needsUpdate=true
  if(!geo.boundingBox)geo.computeBoundingBox()
  return {geo,box:geo.boundingBox!,counts}
}
export function staticDetail(...roots:T.Object3D[]){
  const layers:Layer[]=[],seen=new WeakSet<T.BufferGeometry>(),unit=new T.Matrix4()
  for(const root of roots){
    root.updateMatrixWorld(true)
    root.traverse(o=>{
      if(o.userData.pavement||!(o instanceof T.Mesh)||o instanceof T.InstancedMesh||!o.matrixWorld.equals(unit))return
      const geo:T.BufferGeometry=o.geometry
      if(Array.isArray(o.material)||o.material.transparent||geo.groups.length||!geo.index||geo.index.count<360||
        !geo.attributes.position||geo.drawRange.count!==Infinity||seen.has(geo))return
      seen.add(geo)
      const layer=partition(geo)
      if(layer)layers.push(layer)
    })
  }
  const last=new T.Vector3(1e8,0,1e8)
  let previous=''
  return (p:T.Vector3,q:Quality,fov:number)=>{
    const level=Math.max(.9,Math.min(2.6,58/fov))
    const key=q+Math.round(level*12)
    if(previous===key&&last.distanceToSquared(p)<4)return
    previous=key;last.copy(p)
    const scale=level*(q==='high'?1.56:q==='light'?.7:q==='balanced'?.88:1)
    for(const layer of layers){
      const d=layer.box.distanceToPoint(p)/scale
      const count=layer.counts[d<105?3:d<191?2:d<339?1:0]
      layer.geo.setDrawRange(0,count)
    }
  }
}
