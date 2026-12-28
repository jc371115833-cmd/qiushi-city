import * as T from 'three'
import {HiddenBuildings} from '../core/hiddenBuildings'
import {CanopyMask} from '../core/occlusion'
import type {Block} from '../../world/campus'

// A draped road has thousands of little cuts at slope changes. Coarse
// sectors are cheap to build but may submit half the campus for a single
// road corner. Keep every cut, reusing the existing vertex streams. Only
// the index buffer for the main view is compacted on a change of tiles.
const tile=18
type Patch={indices:Uint32Array,center:T.Vector3,r:number,span:number,top:number,shown:boolean}
type Bin={indices:number[],box:T.Box3}
function patches(meshes:T.Mesh[]){
  const groups=new Map<number,Bin>(),p=new T.Vector3()
  let size=0
  for(const mesh of meshes){
    const g=mesh.geometry as T.BufferGeometry
    const pos=g.getAttribute('position'),idx=g.index!.array
    size+=idx.length
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i],b=idx[i+1],c=idx[i+2]
      const u=Math.floor(pos.getX(a)/tile),v=Math.floor(pos.getZ(a)/tile)
      const key=u*4096+v
      let chunk=groups.get(key)
      if(!chunk){chunk={indices:[],box:new T.Box3()};groups.set(key,chunk)}
      chunk.indices.push(a,b,c)
      for(let k=i;k<i+3;k++)chunk.box.expandByPoint(p.fromBufferAttribute(pos,idx[k]))
    }
  }
  const cells:Patch[]=[]
  for(const {indices,box} of groups.values()){
    const center=box.getCenter(new T.Vector3())
    const span=Math.hypot(box.max.x-center.x,box.max.z-center.z)
    cells.push({center,span,top:box.max.y,r:box.max.distanceTo(center),shown:false,indices:new Uint32Array(indices)})
  }
  const sample=meshes[0]
  const geometry=new T.BufferGeometry()
  for(const [key,value] of Object.entries((sample.geometry as T.BufferGeometry).attributes))geometry.setAttribute(key,value)
  const index=new T.BufferAttribute(new Uint32Array(size),1).setUsage(T.DynamicDrawUsage)
  geometry.setIndex(index);geometry.setDrawRange(0,0)
  const display=new T.Mesh(geometry,sample.material)
  display.frustumCulled=false;display.visible=false
  display.receiveShadow=sample.receiveShadow
  display.renderOrder=sample.renderOrder
  display.userData.pavement=true
  display.name='地面 · '+size/3
  function update(camera:T.Vector3,frustum:T.Frustum,mask:CanopyMask){
    let changed=false
    for(const cell of cells){
      const dx=cell.center.x-camera.x,dz=cell.center.z-camera.z
      const range=Math.sqrt(dx*dx+dz*dz),far=cell.center.distanceTo(camera)
      // The enlarged frustum remains conservative until the next refresh.
      let shown=true
      const margin=cell.r+3.61+far*.079
      for(const plane of frustum.planes)if(plane.distanceToPoint(cell.center)<-margin){shown=false;break}
      if(shown&&range>76+cell.span&&mask.behind(dx,dz,range,cell.span,cell.top+.863))shown=false
      if(cell.shown!==shown){changed=true;cell.shown=shown}
    }
    if(!changed)return
    let head=0
    for(const cell of cells)if(cell.shown){
      index.array.set(cell.indices,head)
      head+=cell.indices.length
    }
    geometry.setDrawRange(0,head)
    if(head){
      index.clearUpdateRanges();index.addUpdateRange(0,head);index.needsUpdate=true
    }
  }
  return {meshes,display,update}
}
export class TerrainView{
  private groups:ReturnType<typeof patches>[]=[]
  private mask:CanopyMask
  private buildings:HiddenBuildings
  private frustum=new T.Frustum()
  private clip=new T.Matrix4()
  private last=new T.Vector3(1e8,0,0)
  private direction=new T.Quaternion()
  private projection=new T.Matrix4()
  private lensMoved(camera:T.PerspectiveCamera){
    const now=camera.projectionMatrix.elements,prev=this.projection.elements
    // Steering and speed continuously ease the field of view. Only the
    // aperture can drift between refreshes. Off-axis or depth changes
    // (including a camera swap) must still invalidate the frustum.
    for(const i of [8,9,10,14])if(now[i]!==prev[i])return true
    return Math.abs(Math.atan(now[0])-Math.atan(prev[0]))>.014||
      Math.abs(Math.atan(now[5])-Math.atan(prev[5]))>.014
  }
  private suppressed:T.Mesh[]=[]
  enabled=true
  constructor(root:T.Group,blocks:Block[],...districts:T.Group[]){
    this.mask=new CanopyMask(blocks)
    this.buildings=new HiddenBuildings([root,...districts])
    const sources=new Map<unknown,T.Mesh[]>()
    root.traverse(obj=>{
      if(!obj.userData.pavement||!(obj instanceof T.Mesh)||obj.castShadow||!obj.geometry.index||!obj.visible)return
      const key=obj.geometry.attributes.position
      let group=sources.get(key)
      if(!group){group=[];sources.set(key,group)}
      group.push(obj)
    })
    for(const group of sources.values()){
      if(group.reduce((s,o)=>s+o.geometry.index!.count,0)<7600)continue
      const page=patches(group)
      root.add(page.display)
      this.groups.push(page)
    }
  }
  begin(camera:T.PerspectiveCamera){
    if(!this.enabled)return
    const p=camera.position
    // At most 0.0594 rad of rotation plus 0.014 rad of lens change.
    // The far * .079 expansion in patches() covers both together.
    const refresh=this.last.distanceToSquared(p)>3.56||Math.abs(this.last.y-p.y)>.482||
      Math.abs(camera.quaternion.dot(this.direction))<.99956||this.lensMoved(camera)
    if(refresh){
      camera.updateMatrixWorld()
      this.last.copy(p);this.projection.copy(camera.projectionMatrix)
      this.direction.copy(camera.quaternion)
      this.frustum.setFromProjectionMatrix(this.clip.multiplyMatrices(this.projection,camera.matrixWorldInverse))
      this.mask.reset(p.x,p.y,p.z)
      this.buildings.refresh(p,this.mask)
    }
    this.buildings.hide(this.suppressed)
    for(const g of this.groups){
      if(refresh)g.update(p,this.frustum,this.mask)
      g.display.visible=g.display.geometry.drawRange.count>0
      for(const mesh of g.meshes)if(mesh.visible){
        this.suppressed.push(mesh);mesh.visible=false
      }
    }
  }
  // Mirrors, cameras inside glass façades, and rain all look in other
  // directions. Return their original unfiltered geometry on every exit.
  end(){
    for(const mesh of this.suppressed)mesh.visible=true
    this.suppressed.length=0
    for(const g of this.groups)g.display.visible=false
  }
}
