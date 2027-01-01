import * as T from 'three'
import {drawingContext} from '../../../../../platform/drawing'
import {PI,TAU,cos,sin,max,min,hypot,type Point} from '../../math'

export type P3=[number,number,number]
export type Color=string|number|T.Color
export type Mat=T.Material
export const UP:P3=[0,1,0]
const cache=new Map<string|number,T.Color>()
export function rgb(c:Color){
  if(c instanceof T.Color)return c
  let value=cache.get(c)
  if(!value){value=new T.Color(c);cache.set(c,value)}
  return value
}
export function tint(c:Color,v:number){return rgb(c).clone().multiplyScalar(v)}
const originUV:[number,number,number,number]=[0,0,1,1]
function normal(a:P3,b:P3,c:P3):P3 {
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2]
  const i=y*w-z*v,j=z*u-x*w,k=x*v-y*u,d=1/(hypot(i,j,k)||1)
  return [i*d,j*d,k*d]
}
export class Geo {
  idx:number[]=[]
  private count=0
  private positions=new Float64Array(0)
  private normals=new Float32Array(0)
  private colors=new Float32Array(0)
  private coords=new Float64Array(0)
  // Geometry builders edit positions and UVs in world metres before the
  // final float32 upload. Only expose the filled part of each buffer.
  get pos(){return this.positions.subarray(0,this.count*3)}
  get norm(){return this.normals.subarray(0,this.count*3)}
  get col(){return this.colors.subarray(0,this.count*3)}
  get uv(){return this.coords.subarray(0,this.count*2)}
  private grow(){
    const capacity=Math.max(32,this.count*2)
    const pos=new Float64Array(capacity*3),uv=new Float64Array(capacity*2)
    const normals=new Float32Array(capacity*3),colors=new Float32Array(capacity*3)
    pos.set(this.positions);uv.set(this.coords)
    normals.set(this.normals);colors.set(this.colors)
    this.positions=pos;this.coords=uv
    this.normals=normals;this.colors=colors
  }
  vert(p:P3,n:P3,c:Color,u:number,v:number){
    const color=rgb(c),i=this.count*3,j=this.count*2
    if(i===this.positions.length)this.grow()
    this.positions[i]=p[0];this.positions[i+1]=p[1];this.positions[i+2]=p[2]
    this.normals[i]=n[0];this.normals[i+1]=n[1];this.normals[i+2]=n[2]
    this.colors[i]=color.r;this.colors[i+1]=color.g;this.colors[i+2]=color.b
    this.coords[j]=u;this.coords[j+1]=v
    return this.count++
  }
  quad(a:P3,b:P3,c:P3,d:P3,color:Color,uv=originUV,n?:P3){
    const [u0,v0,u1,v1]=uv
    n=n||normal(a,b,c)
    const i=this.vert(a,n,color,u0,v0)
    this.vert(b,n,color,u1,v0);this.vert(c,n,color,u1,v1);this.vert(d,n,color,u0,v1)
    this.idx.push(i,i+1,i+2,i,i+2,i+3)
  }
  tri(a:P3,b:P3,c:P3,color:Color){
    const n=normal(a,b,c),i=this.vert(a,n,color,0,0)
    this.vert(b,n,color,1,0);this.vert(c,n,color,.5,1)
    this.idx.push(i,i+1,i+2)
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,color:Color,rot=0,tile=0){
    const sn=sin(rot),cs=cos(rot),u=w/2,v=d/2
    const corners=[[-u,v],[u,v],[u,-v],[-u,-v]]
    const l:P3[]=[],t:P3[]=[]
    for(const [a,b] of corners){
      const px=x+a*cs+b*sn,pz=z-a*sn+b*cs
      l.push([px,y-h/2,pz]);t.push([px,y+h/2,pz])
    }
    for(let j=0;j<4;j++){
      const k=(j+1)%4
      this.quad(l[j],l[k],t[k],t[j],color,tile?[x/tile,y/tile,(x+(j%2?d:w))/tile,(y+h)/tile]:originUV)
    }
    const lid:typeof originUV=tile?[x/tile,z/tile,(x+w)/tile,(z+d)/tile]:originUV
    this.quad(t[0],t[1],t[2],t[3],color,lid,UP)
    this.quad(l[3],l[2],l[1],l[0],color,lid,[0,-1,0])
  }
  // A horizontal top with world-space UVs. Winding is independent of the OSM path direction.
  floor(p:Point[],y:number,c:Color,tile=1){
    const pts=p.map(([x,z])=>new T.Vector2(x,z))
    const faces=T.ShapeUtils.triangulateShape(pts,[])
    const base=this.count
    for(const {x,y:z} of pts)this.vert([x,y,z],UP,c,x/tile,-z/tile)
    for(const [i,j,k] of faces){
      const a=pts[i],b=pts[j],d=pts[k]
      const sign=(b.x-a.x)*(d.y-a.y)-(b.y-a.y)*(d.x-a.x)
      if(sign<0)this.idx.push(base+i,base+j,base+k)
      else this.idx.push(base+i,base+k,base+j)
    }
  }
  flat(x:number,y:number,z:number,w:number,d:number,c:Color,rot=0,tile=0){
    const u=w/2,v=d/2,cs=cos(rot),sn=sin(rot)
    const pt=(a:number,b:number):P3=>[x+a*cs+b*sn,y,z-a*sn+b*cs]
    this.quad(pt(-u,v),pt(u,v),pt(u,-v),pt(-u,-v),c,tile?[x/tile,z/tile,(x+w)/tile,(z+d)/tile]:originUV,UP)
  }
  disk(x:number,y:number,z:number,r:number,color:Color,segments=16,tile=1,r2=r){
    const i=this.vert([x,y,z],UP,color,x/tile,-z/tile)
    for(let j=0;j<segments;j++){
      const a=j*TAU/segments,px=x+r*cos(a),pz=z-r2*sin(a)
      this.vert([px,y,pz],UP,color,px/tile,-pz/tile)
      this.idx.push(i,i+1+j,i+1+(j+1)%segments)
    }
  }
  stripe(a:Point,b:Point,width:number,y:number,c:Color,tile=2,extend=0){
    const dx=b[0]-a[0],dz=b[1]-a[1],len=hypot(dx,dz)
    if(len<1e-4)return
    const nx=-dz*width/(len*2),nz=dx*width/(len*2),u=dx/len*extend,v=dz/len*extend
    const i=this.count
    for(const [x,z] of [[a[0]+nx-u,a[1]+nz-v],[b[0]+nx+u,b[1]+nz+v],[b[0]-nx+u,b[1]-nz+v],[a[0]-nx-u,a[1]-nz-v]]){
      this.vert([x,y,z],UP,c,x/tile,-z/tile)
    }
    this.idx.push(i,i+1,i+2,i,i+2,i+3)
  }
  wall(a:Point,b:Point,thickness:number,y:number,h:number,c:Color,tile=0){
    const dx=b[0]-a[0],dz=b[1]-a[1]
    this.box((a[0]+b[0])/2,y,(a[1]+b[1])/2,hypot(dx,dz),h,thickness,c,-Math.atan2(dz,dx),tile)
  }
  pole(x:number,y:number,z:number,r1:number,r2:number,h:number,c:Color,edges=10,tile=0){
    this.rod([x,y,z],[x,y+h,z],r1,r2,c,edges,true,tile)
  }
  rod(a:P3,b:P3,r1:number,r2:number,color:Color,n=8,cap=true,tile=0){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=hypot(dx,dy,dz)
    if(len<.0001)return
    const kx=dx/len,ky=dy/len,kz=dz/len,l=hypot(dx,dz)
    const ax=l?dz/l:1,az=l?-dx/l:0
    const bx=ky*az,by=kz*ax-kx*az,bz=-ky*ax
    const i=this.count
    for(let j=0;j<=n;j++){
      const th=j/n*TAU,s=sin(th),c=cos(th)
      const x=c*ax+s*bx,y=s*by,z=c*az+s*bz,nn:P3=[x,y,z]
      const u=tile?j/n*TAU*r1/tile:j/n
      this.vert([a[0]+r1*x,a[1]+r1*y,a[2]+r1*z],nn,color,u,0)
      this.vert([b[0]+r2*x,b[1]+r2*y,b[2]+r2*z],nn,color,u,tile?len/tile:1)
      if(j<n){
        const k=i+j*2
        this.idx.push(k,k+2,k+3,k,k+3,k+1)
        if(cap&&j>0&&j<n-1)this.idx.push(i,k+2,k,i+1,k+1,k+3)
      }
    }
  }
  ellipsoid(x:number,y:number,z:number,rx:number,ry:number,rz:number,color:Color,n=9,m=6){
    const i=this.count
    for(let j=0;j<=m;j++){
      const v=j/m*PI-PI/2,dy=sin(v),ring=j===0||j===m?0:cos(v)
      for(let l=0;l<=n;l++){
        const a=TAU*l/n,dx=sin(a)*ring,dz=cos(a)*ring
        this.vert([x+dx*rx,y+dy*ry,z+dz*rz],[dx,dy,dz],color,l/n,j/m)
        if(j<m&&l<n){
          const k=i+j*(n+1)+l
          // UVs split each pole into coincident vertices. Only one triangle
          // in the first and last rows has any area.
          if(j>0)this.idx.push(k,k+1,k+n+2)
          if(j<m-1)this.idx.push(k,k+n+2,k+n+1)
        }
      }
    }
  }
  private vertices(ao:boolean){
    const g=new T.BufferGeometry()
    const pos=this.pos
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.norm,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    if(ao){
      const uv=new Float32Array(this.count*2)
      for(let i=0,j=0;i<pos.length;i+=3){
        uv[j++]=(pos[i]+550)/1536
        uv[j++]=1-(pos[i+2]+1152)/1376
      }
      g.setAttribute('uv1',new T.BufferAttribute(uv,2))
    }
    return g
  }
  geometry(ao=false){
    const g=this.vertices(ao)
    g.setIndex(this.idx)
    g.computeBoundingSphere()
    return g
  }
  /** Partition index buffers in world space. Positions, UVs and normals stay shared. */
  sectors(mat:Mat,cell:number,cast=true,receive=true,radial=false){
    // Each sector builds its own index and bounds. Skip allocating and
    // scanning a second complete index for the shared attributes.
    const base=this.vertices(!!(mat as T.MeshStandardMaterial).aoMap)
    const chunks=new Map<number,{indices:number[],bounds:T.Box3}>()
    const pt=new T.Vector3(),pos=base.attributes.position
    const group=new T.Group()
    for(let j=0;j<this.idx.length;j+=3){
      const i=this.idx[j]*3,x=this.positions[i],z=this.positions[i+2]
      const key=radial?Math.floor((Math.atan2(z+308,x-190)/TAU+.5)*cell):
        Math.round(x/cell)*8192+Math.round(z/cell)
      let chunk=chunks.get(key)
      if(!chunk){chunk={indices:[],bounds:new T.Box3()};chunks.set(key,chunk)}
      for(let k=j;k<j+3;k++){
        const idx=this.idx[k]
        chunk.indices.push(idx)
        chunk.bounds.expandByPoint(pt.fromBufferAttribute(pos,idx))
      }
    }
    for(const {indices,bounds} of chunks.values()){
      const g=new T.BufferGeometry()
      for(const [key,attr] of Object.entries(base.attributes))g.setAttribute(key,attr)
      g.setIndex(indices)
      g.boundingBox=bounds;g.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
      const obj=new T.Mesh(g,mat);obj.castShadow=cast;obj.receiveShadow=receive
      group.add(obj)
    }
    return group
  }
  mesh(mat:Mat,cast=true,receive=true,ao=false){
    const mesh=new T.Mesh(this.geometry(ao),mat)
    mesh.castShadow=cast;mesh.receiveShadow=receive
    return mesh
  }
}
export class Batch {
  constructor(private build=()=>new Geo()){}
  private data=new Map<Mat,Geo>()
  get(m:Mat){let g=this.data.get(m);if(!g){g=this.build();this.data.set(m,g)}return g}
  split(root:T.Object3D,cell=82,cast=true,minTriangles=0){
    for(const [mat,geo] of this.data)if(geo.idx.length)root.add(geo.idx.length>=3*minTriangles?
      geo.sectors(mat,cell,cast):geo.mesh(mat,cast,true,!!(mat as T.MeshStandardMaterial).aoMap))
    this.data.clear()
  }
  finish(root:T.Object3D,cast=true,receive=true){
    for(const [mat,geo] of this.data)if(geo.idx.length)root.add(geo.mesh(mat,cast,receive,!!(mat as T.MeshStandardMaterial).aoMap))
    this.data.clear()
  }
}
export function canvasMap(w:number,h:number,paint:(ctx:CanvasRenderingContext2D)=>void,srgb=true){
  const ctx=drawingContext(w,h)
  paint(ctx)
  const map=new T.CanvasTexture(ctx.canvas)
  map.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace
  map.anisotropy=4
  return map
}
export function tileTexture(texture:T.Texture,anisotropy=4){
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.anisotropy=anisotropy;texture.colorSpace=T.SRGBColorSpace
  return texture
}
export const flatMat=(opts:T.MeshLambertMaterialParameters={})=>new T.MeshLambertMaterial({vertexColors:true,...opts})
export const basicMat=(opts:T.MeshBasicMaterialParameters={})=>new T.MeshBasicMaterial({vertexColors:true,...opts})
export const standardMat=(opts:T.MeshStandardMaterialParameters={})=>new T.MeshStandardMaterial({vertexColors:true,...opts})
export function textPlate(label:string,w:number,h:number,options:{color?:string,bg?:string,font?:string,border?:string,sub?:string,emissive?:number,width?:number,vertical?:boolean}={}){
  const width=options.width||512,height=max(48,Math.round(width*h/w))
  const map=canvasMap(width,height,c=>{
    if(options.bg){c.fillStyle=options.bg;c.fillRect(0,0,width,height)}
    if(options.border){c.strokeStyle=options.border;c.lineWidth=height*.032;c.strokeRect(5,5,width-10,height-10)}
    const size=options.vertical?min(width*.92,height*.88/label.length):min(height*(options.sub?.52:.73),width*.92/(label.length*.98))
    c.textBaseline='middle';c.textAlign='center';c.fillStyle=options.color||'white'
    c.font=options.font?`${size}px ${options.font}`:`bold ${size}px "Microsoft YaHei", sans-serif`
    if(options.vertical)Array.from(label).forEach((letter,i)=>c.fillText(letter,width/2,height*(i+.53)/label.length,width*.94))
    else c.fillText(label,width/2,height*(options.sub?.386:.525),width*.94)
    if(options.sub){
      c.font=`bold ${height*.18}px Arial,sans-serif`;c.fillText(options.sub,width/2,height*.79,width*.89)
    }
  })
  const mat=new T.MeshLambertMaterial({map,alphaTest:.28,emissiveMap:map,emissive:0xffffff,emissiveIntensity:options.emissive??.14})
  return new T.Mesh(new T.PlaneGeometry(w,h),mat)
}
export function contactMap(){
  return canvasMap(128,128,c=>{
    const grad=c.createRadialGradient(64,64,2,64,64,64)
    grad.addColorStop(0,'rgba(9,17,27,.75)');grad.addColorStop(.45,'rgba(10,16,22,.56)');grad.addColorStop(1,'rgba(10,19,32,0)')
    c.fillStyle=grad;c.fillRect(0,0,128,128)
  })
}
let shadowMat:T.MeshBasicMaterial
export function shadow(w:number,d:number){
  shadowMat??=new T.MeshBasicMaterial({map:contactMap(),transparent:true,opacity:.77,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
  const mesh=new T.Mesh(new T.PlaneGeometry(w,d),shadowMat)
  mesh.rotation.x=-Math.PI/2;mesh.position.y=.112;mesh.renderOrder=2
  return mesh
}
