import {BufferGeometry,Color,DoubleSide,Float32BufferAttribute,InstancedMesh,MeshBasicMaterial,Object3D} from 'three'
import {clamp,dist,heading,lerp} from './geometry'
import type {Location} from './terrain'

// Original Yuquan two-sided chevrons. One draw call regardless of route
// length. Positive local Z is the nose of the arrow.
export function trail(){
  const shape=new BufferGeometry()
  const positions:number[]=[],colors:number[]=[],indices:number[]=[]
  for(const side of [-1,1]){
    function layer(y:number,w:number,a:number,b:number,c:number,d:number,color:string){
      const base=positions.length/3
      positions.push(w*side,y,a,0,y,b,0,y,c,w*side,y,d)
      const {r,g,b:blue}=new Color(color)
      for(let i=0;i<4;i++)colors.push(r,g,blue)
      indices.push(base,base+1,base+2,base,base+2,base+3)
    }
    layer(0,.439,-.089,.313,.008,-.394,'#654711')
    layer(.002,.399,-.101,.269,.054,-.31,'#ffda46')
    layer(.003,.399,-.101,.269,.225,-.145,'#fff7be')
  }
  shape.setAttribute('position',new Float32BufferAttribute(positions,3))
  shape.setAttribute('color',new Float32BufferAttribute(colors,3))
  shape.setIndex(indices)
  const material=new MeshBasicMaterial({vertexColors:true,side:DoubleSide,transparent:true,opacity:.92,depthWrite:false})
  const path=new InstancedMesh(shape,material,60)
  path.frustumCulled=false
  path.count=0
  return path
}

type Surface=(x:number,z:number,y?:number)=>number
export function roadArrows(height:Surface){
  const mesh=trail(),temp=new Object3D()
  function place(path:Location[],riding:boolean){
    let n=0,distance=0
    const spacing=riding?5.2:3.85
    // Anchor stations at the destination so the chevrons stay fixed to the
    // pavement as the player advances, even on the densely sampled ramp.
    let left=0
    for(let i=1;i<path.length;i++)left+=dist(path[i-1],path[i])
    let next=(left-1.47)%spacing
    while(next<3.16)next+=spacing
    for(let i=1;i<path.length&&next<68;i++){
      const a=path[i-1],b=path[i],d=dist(a,b)
      if(d<.001)continue
      const yaw=heading(a,b),dx=(b.x-a.x)/d,dz=(b.z-a.z)/d
      while(next<distance+d&&next<68){
        const t=(next-distance)/d
        const x=lerp(a.x,b.x,t),z=lerp(a.z,b.z,t)
        const y=height(x,z,lerp(a.y??0,b.y??0,t))
        const slope=height(x+.4*dx,z+.4*dz,y)-height(x-.4*dx,z-.4*dz,y)
        const bank=height(x-.4*dz,z+.4*dx,y)-height(x+.4*dz,z-.4*dx,y)
        if(Number.isFinite(y)&&Math.abs(slope)<.84&&Math.abs(bank)<.84){
          temp.position.set(x,y+.132,z)
          temp.rotation.set(-Math.atan2(slope,.8),Math.PI-yaw,-Math.atan2(bank,.8),'YXZ')
          const k=(riding?1.58:1.18)*clamp((68-next)/12)
          temp.scale.set(k,1,k*1.26)
          temp.updateMatrix()
          mesh.setMatrixAt(n++,temp.matrix)
        }
        next+=spacing
      }
      distance+=d
    }
    mesh.count=n
    if(n)mesh.instanceMatrix.needsUpdate=true
  }
  return {mesh,place}
}
