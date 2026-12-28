import * as T from 'three'
import {backdropY,drape} from '../../world/relief'
import {Geo,type P3,canvasMap,flatMat,tint} from '../core/mesh'
import {PI,TAU,clamp,cos,sin,min,max,lerp,rng,smooth,sample} from '../../math'

function hazeForest(){
  const rand=rng(772),map=canvasMap(512,512,c=>{
    c.fillStyle='#808080';c.fillRect(0,0,512,512)
    const stamp=(x:number,y:number,r:number,k:number)=>{
      for(let u=-512;u<=512;u+=512)for(let v=-512;v<=512;v+=512){
        if(x+u< -r||x+u>512+r||y+v< -r||y+v>512+r)continue
        c.fillStyle=`rgb(${k*.64},${k*.64},${k*.64})`
        c.beginPath();c.ellipse(x+u,y+v,r,r*1.13,0,0,TAU);c.fill()
        c.fillStyle=`rgb(${k},${k},${k})`
        c.beginPath();c.ellipse(x+u-r*.12,y+v-r*.32,r*.87,r*.78,0,0,TAU);c.fill()
      }
    }
    for(let i=0;i<3600;i++)stamp(rand()*512,rand()*512,3+rand()*7.9,116+rand()*124)
    for(let i=0;i<36000;i++){
      c.fillStyle=rand()<.5?'#0003':'#fff3'
      c.fillRect(512*rand(),512*rand(),1+rand()*2,1+rand()*3)
    }
  },false)
  map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}
function slopes(){
  const g=new Geo(),rand=rng(7500)
  const w=24,edges:number[][]=[]
  const under=(x:number,z:number)=>x>-552&&x<960&&z>-1152&&z<216
  // The outer ring shares its border with the draped playable mesh.
  const height=(x:number,z:number)=>{
    const rim=max(-552-x,x-960,-1152-z,z-216)
    return lerp(drape(clamp(x,-552,960),clamp(z,-1152,216)),backdropY(x,z),smooth(rim/76))
  }
  const cols=209
  for(let z=-2496;z<=2040;z+=w)for(let k=0;k<cols;k++){
    const x=-2280+k*w
    const y=height(x,z)
    const high=smooth((y-2)/41)
    const toward=clamp(.53+(height(x-w,z)-height(x+w,z))*.014+(height(x,z-w)-height(x,z+w))*.011)
    const variant=.62+toward*.55+rand()*.15
    const color=tint(high>.23?'#477855':'#637f62',variant)
    const i=g.vert([x,y-.35+high*rand()*1.55,z],[0,1,0],color,0,high)
    if(k&&z> -2496&&!under(x-w/2,z-w/2))g.idx.push(i-cols-1,i-1,i,i-cols-1,i,i-cols)
    if(k&&z> -2496&&y>2){
      // Skirts hide differences in sampling interval at the far mesh edge.
      if((x===-552||x===960)&&z> -1152&&z<=216)seam(x,z-w,0,w)
      if((z===-1152||z===216)&&x>-552&&x<=960)seam(x-w,z,w,0)
    }
  }
  // Borders are appended after the regular grid so that row indexing is stable.
  function seam(x:number,z:number,dx:number,dz:number){
    edges.push([x,z,dx,dz])
  }
  for(const [x,z,dx,dz] of edges){
    for(let j=0;j<4;j++){
      const p=(t:number,low:boolean):P3=>{
        const u=x+t*dx,v=z+t*dz
        return [u,low?min(lerp(height(x,z),height(x+dx,z+dz),t),drape(u,v))-8:
          max(lerp(height(x,z),height(x+dx,z+dz),t),drape(u,v))+.36,v]
      }
      g.quad(p(j/4,true),p((j+1)/4,true),p((j+1)/4,false),p(j/4,false),'#335534')
    }
  }
  // Irregular crowns placed on the sampled hills, never on the central lawn.
  for(let i=0;i<13930;i++){
    const x=-1780+rand()*3220,z=-1826+rand()*2201
    if(under(x,z))continue
    const h=height(x,z)
    if(h<25)continue
    const a=rand()*PI,u=cos(a),v=sin(a),r=3.3+rand()*4.4
    const y=h+4.5+rand()*7.6
    const b=g.pos.length/3
    for(const [s,t] of [[-1,-13],[-.83,-2.12],[0,0],[.88,-1.88],[1,-13]]){
      g.vert([x+u*r*s,y+t,z+v*r*s],[0,1,0],tint('#42683e',.71+rand()*.51),0,1)
    }
    g.idx.push(b,b+1,b+2,b,b+2,b+3,b,b+3,b+4)
  }
  return g
}
function skyline(){
  const g=new Geo(),rand=rng(1929)
  const make=(lights:boolean)=>{
    const random=rng(1188)
    const map=canvasMap(256,256,c=>{
      c.fillStyle=lights?'#000':'#c4c5be';c.fillRect(0,0,256,256)
      for(let y=0;y<12;y++)for(let x=0;x<9;x++){
        const v=random()
        c.fillStyle=lights?(v>.7?'#ffcd87':v<.14?'#bdbdb8':'#050608'):v>.5?'#678699':v<.3?'#486977':'#92a2a3'
        c.fillRect(x*28.44+3,y*21.33+2,22,15)
      }
    })
    map.wrapS=map.wrapT=T.RepeatWrapping
    return map
  }
  const skin=flatMat({map:make(false),emissiveMap:make(true),emissive:0xffdeb3,emissiveIntensity:0})
  const repeats=['#acbec7','#c3ccd3','#c9ced1','#bead98','#ceccc8']
  for(let i=0;i<133;i++){
    const a=rand()*PI*.83-.47,ux=cos(a),uz=sin(a)
    const r=min(ux>0?755/ux:Infinity,uz>0?513/uz:Infinity)+rand()*386
    const x=190+ux*r,z=-308+uz*r,h=12+rand()**1.69*81*(uz>.96?.62:1),w=15+rand()*24,d=18+rand()*17
    const color=sample(rand,repeats)
    g.box(x,h*.5-3,z,w,h+6,d,color,0,31)
    if(rand()>.5)g.box(x,h+2.1,z,w*.62,4.2,d*.68,color,0,35)
    if(h>69&&rand()>.52)g.pole(x,h+3,z,.42,.31,11,'#4d5e63',4)
  }
  const mesh=g.mesh(skin,false,false)
  return {mesh,skin}
}
export function horizon(scene:T.Scene,fog:T.FogExp2){
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,
    uniforms:{overcast:{value:0},horizon:{value:fog.color},leaves:{value:hazeForest()},dusk:{value:0},night:{value:0}},
    vertexShader:`
      varying vec3 p;varying vec3 tint;varying vec2 level;
      void main(){
        p=position;tint=color;level=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D leaves;
      uniform vec3 horizon;uniform float night;uniform float dusk;uniform float overcast;
      varying vec3 p;varying vec3 tint;varying vec2 level;
      void main(){
        float d=length(cameraPosition-p);
        vec2 uv=vec2((p.x-p.z)*.0106+.0019*p.y,p.y*.0115+(p.x+p.z)*.0024);
        float clump=texture2D(leaves,uv*.39).r;
        float foliage=texture2D(leaves,uv*.76).g;
        vec3 c=tint*(.31+.63*clump+.69*foliage);
        float haze=clamp(.085+.102*level.x+(.15-.115*level.y)+.000401*d,0.,.978);
        c=mix(c,c*vec3(1.15,.66,.48),dusk);
        c=mix(c,vec3(.005,.016,.033)*(.52+foliage),night);
        gl_FragColor=vec4(mix(c,horizon,mix(haze*haze,.985,overcast)),1.);
        #include <colorspace_fragment>
      }`
  })
  const m=slopes().sectors(mat,11,false,false,true)
  m.name='老和山与西湖群山'
  const city=skyline();scene.add(m,city.mesh)
  return (night:number,dusk:number,overcast:number)=>{
    mat.uniforms.overcast.value=overcast
    mat.uniforms.dusk.value=dusk;mat.uniforms.night.value=night
    city.skin.emissiveIntensity=night*.85
  }
}
