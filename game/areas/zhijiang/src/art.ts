import * as T from 'three'
import {drawingContext} from '../../../platform/drawing'
import {asset} from '../../../assets/catalog.js'
import stone from '../../../assets/textures/granite.webp'
import bark from '../../../assets/textures/bark.webp'
import grass from '../../../assets/textures/grass.webp'
import paving from '../../../assets/textures/paving.webp'
import {random} from './campus'
import {courses} from './roof'

const brick=asset('textures/red_brick.jpg'),sky=asset('textures/sky.jpg'),dusk=asset('textures/dusk.jpg')
export const pi=Math.PI
export function painted(w:number,h:number,paint:(ctx:CanvasRenderingContext2D)=>void){
  const ctx=drawingContext(w,h)
  paint(ctx)
  const map=new T.CanvasTexture(ctx.canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

export async function loadMaps(){
  const loader=new T.TextureLoader()
  const load=async(url:string)=>{
    let t:T.Texture
    try{t=await loader.loadAsync(url)}
    catch{
      try{t=await loader.loadAsync(url)}
      catch{t=painted(16,16,c=>{
        c.fillStyle=url===brick?'#b45c45':url===grass?'#789355':url===bark?'#73503d':url===sky?'#99d8fa':url===dusk?'#f4aa78':'#c6c2ae'
        c.fillRect(0,0,16,16)
      })}
    }
    t.colorSpace=T.SRGBColorSpace
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.anisotropy=4
    return t
  }
  const maps=await Promise.all([brick,stone,bark,grass,paving,sky,dusk].map(load))
  const night=painted(2048,1024,c=>{
    const rand=random(73)
    const g=c.createLinearGradient(0,0,0,590)
    g.addColorStop(0,'#09152d');g.addColorStop(.6,'#203963')
    g.addColorStop(.85,'#6989a0');g.addColorStop(1,'#334658')
    c.fillStyle=g;c.fillRect(0,0,2048,1024)
    for(let i=0;i<1400;i++){
      c.globalAlpha=rand();c.fillStyle='#fff'
      c.fillRect(rand()*2048,rand()*470,1+rand(),1+rand())
    }
    c.globalAlpha=1
    const halo=c.createRadialGradient(405,347,9,405,347,82)
    halo.addColorStop(0,'#e6eeff');halo.addColorStop(.22,'#afdbff55');halo.addColorStop(1,'#97cfff00')
    c.fillStyle=halo;c.fillRect(323,265,164,164)
    c.fillStyle='#fffbe8';c.beginPath();c.arc(405,347,12,0,2*pi);c.fill()
  })
  const tiles=painted(480,400,c=>courses(c,random(1432)))
  tiles.wrapS=tiles.wrapT=T.RepeatWrapping
  return {tiles,brick:maps[0],stone:maps[1],bark:maps[2],grass:maps[3],paving:maps[4],skies:[maps[5],maps[6],night]}
}
export type Maps=Awaited<ReturnType<typeof loadMaps>>

function tiled(map:T.Texture,metres:number,grey=false){
  const m=new T.MeshLambertMaterial({map})
  m.onBeforeCompile=shader=>{
    if(grey)shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #ifdef USE_MAP
        vec3 clay=texture2D(map,vMapUv).rgb;
        diffuseColor.rgb*=vec3(dot(clay,vec3(.299,.587,.114))*1.95);
      #endif`)
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
      #ifdef USE_INSTANCING
        vec3 sizes=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vec2 meters=abs(normal.y)>.7?sizes.xz:(abs(normal.x)>.7?sizes.zy:sizes.xy);
        vMapUv = (uv-.5)*meters/${metres.toFixed(2)}+.5;
      #endif`)
  }
  m.customProgramCacheKey=()=>String(metres)+grey
  if(metres===3.2)m.color.setScalar(2.05)
  return m
}

export const geometry={
  box:new T.BoxGeometry(),post:new T.CylinderGeometry(.5,.5,1,12),
  stem:new T.CylinderGeometry(.3,.52,1,7),orb:new T.IcosahedronGeometry(.5,1),
  octagon:new T.CylinderGeometry(.5,.5,1,8),eaves:new T.CylinderGeometry(.329,.5,1,8),
  rock:new T.DodecahedronGeometry(.5),leaf:new T.PlaneGeometry()
}

type Batch={mesh:T.BufferGeometry,material:T.Material,transforms:T.Matrix4[],colors:T.Color[]}
const axis=new T.Vector3(0,1,0)
const flat=()=>new T.MeshLambertMaterial()

// Thin panes pick up a cool sky and a broken line of trees. Work in the
// reflected ray's world space so the sheen follows the camera and stays
// continuous across mullions. No environment pass or additional mesh.
function glazing(){
  const m=flat()
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 paneUv;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n paneUv=uv;')
    shader.fragmentShader='varying vec2 paneUv;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        vec3 eye=normalize(vViewPosition);
        vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        float edge=min(min(paneUv.x,1.-paneUv.x),min(paneUv.y,1.-paneUv.y));
        float forest=.115+.055*sin(31.*ray.x+27.*ray.z)+.024*sin(87.*ray.x-72.*ray.z)+.014*sin(223.*ray.z);
        float sky=smoothstep(forest-.018,forest+.038,ray.y);
        float fresnel=pow(1.-abs(dot(eye,normal)),3.);
        vec3 sheen=mix(vec3(.046,.122,.084),vec3(.395,.615,.746),sky);
        float sunlit=smoothstep(.007,.015,totalEmissiveRadiance.g);
        float lamp=smoothstep(.026,.15,totalEmissiveRadiance.r);
        outgoingLight=mix(outgoingLight,sheen,(.23+fresnel*.52)*sunlit*(1.-lamp));
        outgoingLight*=mix(.67,1.,smoothstep(.0,.073,edge))*(.84+paneUv.y*.23);
        #include <opaque_fragment>`)
  }
  m.customProgramCacheKey=()=>'pane'
  return m
}

export class Art{
  private batches=new Map<string,Batch>()
  private rig=new T.Object3D()
  solid=flat()
  glass=glazing()
  lit=glazing()
  lantern=flat()
  brick:T.MeshLambertMaterial
  greyBrick:T.MeshLambertMaterial
  stone:T.MeshLambertMaterial
  bark:T.MeshLambertMaterial
  constructor(readonly scene:T.Scene|T.Group,readonly maps:Maps){
    this.brick=tiled(maps.brick,3.7)
    this.greyBrick=tiled(maps.brick,3.7,true)
    this.stone=tiled(maps.stone,3.2)
    this.bark=tiled(maps.bark,2)
  }
  // Large groups of static objects share a draw. Bucket by neighbourhood so
  // the camera and shadow pass can still cull the far side of the campus.
  part(shape:keyof typeof geometry,x:number,y:number,z:number,w:number,h:number,d:number,
    color:string,material:T.Material=this.solid,rotation:number|T.Quaternion=0){
    const mesh=geometry[shape]
    const key=[mesh.id,material.uuid,Math.floor((x-12)/150),Math.floor((z+12)/150)].join(':')
    if(!this.batches.has(key))this.batches.set(key,{mesh,material,transforms:[],colors:[]})
    const b=this.batches.get(key)!
    this.rig.position.set(x,y,z);this.rig.scale.set(w,h,d)
    if(typeof rotation==='number')this.rig.rotation.set(0,rotation,0)
    else this.rig.quaternion.copy(rotation)
    this.rig.updateMatrix()
    b.transforms.push(this.rig.matrix.clone())
    b.colors.push(new T.Color(color))
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,color:string,mat?:T.Material,angle?:number|T.Quaternion){
    this.part('box',x,y,z,w,h,d,color,mat,angle)
  }
  rod(a:number[],b:number[],diameter:number,color:string,mat?:T.Material,taper=false){
    const v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const length=v.length()
    this.part(taper?'stem':'post',(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,
      diameter,length,diameter,color,mat,new T.Quaternion().setFromUnitVectors(axis,v.normalize()))
  }
  panel(x:number,y:number,z:number,w:number,h:number,map:T.Texture,yaw=0){
    const m=new T.MeshLambertMaterial({map,transparent:true,alphaTest:.1})
    const face=new T.Mesh(geometry.leaf,m)
    face.scale.set(w,h,1);face.position.set(x,y,z);face.rotation.y=yaw
    face.receiveShadow=true
    this.scene.add(face)
    return m
  }
  label(x:number,y:number,z:number,w:number,h:number,text:string,yaw=0,dark=false){
    const vertical=h>w
    const a=vertical?128:Math.round(Math.min(1536,128*w/h)),b=vertical?512:128
    this.panel(x,y,z,w,h,painted(a,b,c=>{
      c.fillStyle=dark?'#20423c':'#e5d7ba';c.fillRect(0,0,a,b)
      c.strokeStyle=c.fillStyle=dark?'#ffedc3':'#49392c'
      c.lineWidth=3;c.strokeRect(6,6,a-12,b-12)
      c.font='bold '+(vertical?Math.min(85,405/text.length):83)+'px STKaiti, KaiTi, serif'
      c.textAlign='center';c.textBaseline='middle'
      if(vertical)Array.from(text).forEach((s,i)=>c.fillText(s,a/2,32+(i+.5)*(b-64)/text.length))
      else c.fillText(text,a/2,b/2,a*.89)
    }),yaw)
  }
  flush(){
    for(const {mesh,material,transforms,colors} of this.batches.values()){
      const m=new T.InstancedMesh(mesh,material,transforms.length)
      transforms.forEach((t,i)=>{m.setMatrixAt(i,t);m.setColorAt(i,colors[i])})
      m.castShadow=material!==this.glass&&material!==this.lit
      m.receiveShadow=true
      this.scene.add(m)
    }
    this.batches.clear()
  }
}
