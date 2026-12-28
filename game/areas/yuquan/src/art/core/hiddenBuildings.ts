import * as T from 'three'
import type {CanopyMask} from './occlusion'

const identity=new T.Matrix4()
type Batch={
  mesh:T.Mesh,position:T.BufferAttribute,version:number,
  x:number,z:number,span:number,top:number
}

// A campus mesh often shares attributes with the rest of its district.
// Cover the indexed sector's *whole* bounding box, not its origin or just
// the centre of the building. Local models, moving actors, signs, water and
// the ground tiles retain their own view and distance tests.
export class HiddenBuildings{
  private candidates:Batch[]=[]
  private hidden:Batch[]=[]
  constructor(roots:T.Group[]){
    for(const root of roots){
      root.updateMatrixWorld(true)
      root.traverse(o=>{
        if(!(o instanceof T.Mesh)||o.type!=='Mesh'||o instanceof T.InstancedMesh||
          !o.frustumCulled||!o.matrixWorld.equals(identity)||o.userData.pavement||o.morphTargetInfluences)return
        const material=o.material,geometry=o.geometry as T.BufferGeometry
        if(Array.isArray(material)||material.transparent||!material.depthTest||!geometry.index)return
        const position=geometry.attributes.position
        if(!(position instanceof T.BufferAttribute)||position.usage!==T.StaticDrawUsage)return
        if(!geometry.boundingBox)geometry.computeBoundingBox()
        const box=geometry.boundingBox!
        if(box.isEmpty())return
        const x=(box.max.x+box.min.x)/2,z=(box.max.z+box.min.z)/2
        const span=Math.hypot(box.max.x-x,box.max.z-z)
        this.candidates.push({mesh:o,x,z,span,top:box.max.y+1,position,version:position.version})
      })
    }
  }
  refresh(p:T.Vector3,mask:CanopyMask){
    this.hidden.length=0
    for(const b of this.candidates){
      const dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz)
      // The widest sun camera spans 53 m on either side with a maximum
      // axial extent of 115 m. All shadow casters in that volume survive.
      if(d-b.span<(b.mesh.castShadow?156:80))continue
      if(mask.behind(dx,dz,d,b.span,b.top))this.hidden.push(b)
    }
  }
  hide(suppressed:T.Mesh[]){
    for(const {mesh,position,version} of this.hidden){
      if(!mesh.visible||position.version!==version||!mesh.matrixWorld.equals(identity))continue
      suppressed.push(mesh);mesh.visible=false
    }
  }
}
