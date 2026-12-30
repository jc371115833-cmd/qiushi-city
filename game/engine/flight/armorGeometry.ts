import * as T from 'three'

export type P3=[number,number,number]
type Paint=number|T.Color

// A single indexed mesh per articulated piece. Plates have hard edges;
// pistons keep smooth radial normals, including the seam at the final spoke.
export class ArmorGeometry{
  private positions:number[]=[]
  private normals:number[]=[]
  private colors:number[]=[]
  private uvs:number[]=[]
  private indices:number[]=[]
  private color=new T.Color()
  private n=new T.Vector3()
  private edge=new T.Vector3()
  private vertex(p:P3,n:P3,c:Paint,u:number,v:number){
    const color=typeof c==='number'?this.color.setHex(c):c
    this.positions.push(...p)
    this.normals.push(...n)
    this.colors.push(color.r,color.g,color.b)
    this.uvs.push(u,v)
  }
  private face(a:P3,b:P3,c:P3):P3{
    const n=this.n.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    n.cross(this.edge.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]))
    return n.divideScalar(Math.hypot(n.x,n.y,n.z)||1).toArray()
  }
  tri(a:P3,b:P3,c:P3,paint:Paint){
    const i=this.positions.length/3,n=this.face(a,b,c)
    this.vertex(a,n,paint,0,0)
    this.vertex(b,n,paint,1,0)
    this.vertex(c,n,paint,.5,1)
    this.indices.push(i,i+1,i+2)
  }
  quad(a:P3,b:P3,c:P3,d:P3,paint:Paint,n=this.face(a,b,c)){
    const i=this.positions.length/3
    this.vertex(a,n,paint,0,0)
    this.vertex(b,n,paint,1,0)
    this.vertex(c,n,paint,1,1)
    this.vertex(d,n,paint,0,1)
    this.indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  // Loft two rims with a continuous reflection across their shared edges.
  loft(low:P3[],high:P3[],paint:Paint){
    const edge=(i:number)=>{
      const next=(i+1)%low.length
      return this.face(low[i],low[next],high[next])
    }
    const start=this.positions.length/3
    let n=edge(low.length-1)
    for(let i=0;i<=low.length;i++){
      const j=i%low.length,m=edge(j)
      const normal=this.n.set(n[0]+m[0],n[1]+m[1],n[2]+m[2]).normalize().toArray()
      this.vertex(low[j],normal,paint,i/low.length,0)
      this.vertex(high[j],normal,paint,i/low.length,1)
      n=m
      if(i<low.length){
        const k=start+i*2
        this.indices.push(k,k+2,k+3,k,k+3,k+1)
      }
    }
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,paint:Paint){
    const row=(v:number):P3[]=>[
      [x-w/2,v,z+d/2],[x+w/2,v,z+d/2],[x+w/2,v,z-d/2],[x-w/2,v,z-d/2]
    ]
    const low=row(y-h/2),high=row(y+h/2)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      this.quad(low[i],low[j],high[j],high[i],paint)
    }
    this.quad(high[0],high[1],high[2],high[3],paint,[0,1,0])
    this.quad(low[3],low[2],low[1],low[0],paint,[0,-1,0])
  }
  pole(x:number,y:number,z:number,base:number,tip:number,h:number,paint:Paint,sides:number){
    this.rod([x,y,z],[x,y+h,z],base,tip,paint,sides)
  }
  rod(a:P3,b:P3,base:number,tip:number,paint:Paint,sides:number,capped=true){
    const axis=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const len=Math.hypot(axis.x,axis.y,axis.z)
    if(len<.0001)return
    const across=Math.hypot(axis.x,axis.z)
    const tangent=across?new T.Vector3(axis.z/across,0,-axis.x/across):new T.Vector3(1,0,0)
    const bitangent=axis.divideScalar(len).cross(tangent)
    const first=this.positions.length/3
    for(let i=0;i<=sides;i++){
      const u=i/sides,angle=u*2*Math.PI,c=Math.cos(angle),s=Math.sin(angle)
      const x=c*tangent.x+s*bitangent.x,y=s*bitangent.y,z=c*tangent.z+s*bitangent.z
      const n:P3=[x,y,z]
      this.vertex([a[0]+base*x,a[1]+base*y,a[2]+base*z],n,paint,u,0)
      this.vertex([b[0]+tip*x,b[1]+tip*y,b[2]+tip*z],n,paint,u,1)
      if(i<sides){
        const j=first+i*2
        this.indices.push(j,j+2,j+3,j,j+3,j+1)
        if(capped&&i>0&&i<sides-1)this.indices.push(first,j+2,j,first+1,j+1,j+3)
      }
    }
  }
  mesh(material:T.Material){
    const geo=new T.BufferGeometry()
    geo.setIndex(this.indices)
    geo.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uvs,2))
    geo.computeBoundingSphere()
    const mesh=new T.Mesh(geo,material)
    mesh.castShadow=mesh.receiveShadow=true
    return mesh
  }
}
