import * as T from 'three'
import {padY} from '../../world/grades'

// Campus façades are batched in map coordinates, while signs and LODs
// usually have local geometry and a world-space parent. Raise each local
// parent once. The terrain grid has a level pad for each footprint.
export function placeOnGrades(...roots:T.Object3D[]){
  const touched=new WeakSet<T.BufferAttribute>(),visited=new WeakSet<T.BufferGeometry>()
  const v=new T.Vector3()
  function visit(o:T.Object3D){
    if(o.userData.surveyed||o instanceof T.InstancedMesh)return
    if(o.position.x!==0||o.position.z!==0){
      o.position.y+=padY(o.position.x,o.position.z)
      return
    }
    if(o instanceof T.Mesh){
      const g:T.BufferGeometry=o.geometry,p=g.attributes.position as T.BufferAttribute
      if(!p||visited.has(g))return
      visited.add(g)
      if(!touched.has(p)){
        touched.add(p)
        const a=p.array
        for(let i=0;i<a.length;i+=3)a[i+1]+=padY(a[i],a[i+2])
        p.needsUpdate=true
      }
      const box=g.boundingBox
      if(box&&g.index){
        // Geo.sectors share attributes but have disjoint index buffers.
        // Keep each sector's bounds specific to its visible faces.
        box.makeEmpty()
        for(const i of g.index.array)box.expandByPoint(v.fromBufferAttribute(p,i))
        g.boundingSphere=box.getBoundingSphere(new T.Sphere())
      }else{
        if(box)g.computeBoundingBox()
        g.computeBoundingSphere()
      }
    }
    for(const c of o.children)visit(c)
  }
  for(const root of roots)visit(root)
}
