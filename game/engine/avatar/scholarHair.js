import * as T from 'three'
import { styleLocks } from './scholarLocks.js'

// All guides are in millimetres relative to the eye line. Sweep closed,
// slightly asymmetric blades: the underside is thinner than the exposed
// ridge, so the pieces can be layered closely at the parting.
const {sin, cos, PI} = Math
const v = (x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const smooth=T.MathUtils.smoothstep
const layers = new Map()
const palettes = [
  ['#201921','#30292c','#514449','#a18d84'],
  ['#271b22','#483638','#654c47','#ab8063'],
  ['#321920','#61332f','#874938','#d89966'],
  ['#382931','#705347','#986e5b','#e2ba92'],
  ['#1e1d30','#3b3748','#57516b','#9b91a8'],
]

function shade(id, dye){
  const colors=palettes[dye]??palettes[0]
  const palette=colors.map(c=>new T.Color(c))
  if(id && !dye){
    palette[1].set('#34292a')
    palette[2].set('#544443')
    palette[3].set('#b48970')
  }
  const mat=new T.MeshToonMaterial({name:'Brushwork',toneMapped:false})
  mat.onBeforeCompile=s=>{
    s.uniforms.uHair={value:palette}
    s.vertexShader=`attribute vec4 flow;
      varying vec4 vFlow;
      varying vec3 vLocal;
      `+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vFlow=flow;
      vLocal=position;`)
    s.fragmentShader=`uniform vec3 uHair[4];
      varying vec4 vFlow;
      varying vec3 vLocal;
      `+s.fragmentShader.replace(/#include <lights_toon_fragment>[\s\S]+?vec3 outgoingLight = [^;]+;/,`
      float u=vFlow.x;
      float t=vFlow.y;
      float seed=vFlow.z;
      float layer=vFlow.w;
      float crest=max(0.,1.-u*u);
      vec3 lit=normalize(vec3(.44,.78,.65));
      vec3 tint=vec3(1.);
      #if NUM_DIR_LIGHTS > 0
        lit=directionalLights[0].direction;
        vec3 key=directionalLights[0].color;
        float peak=max(key.r,max(key.g,key.b));
        tint=mix(vec3(1.),key/max(peak,.001),.43)*mix(.65,1.,smoothstep(.02,2.65,peak));
      #endif
      float light=dot(normal,lit);
      float flow=u+.055*sin(t*7.+seed*2.)+.11*t;
      float freq=flow*19.+seed*11.;
      float fine=sin(freq)+.56*sin(freq*2.3+2.);
      float trace=1.-smoothstep(.09,1.,fwidth(u)*5.);
      float fiber=mix(.91,1.,.5+.5*sin(freq*.55+.4*fine));
      float broad=smoothstep(-.55,.85,light);
      float stepLit=smoothstep(.06,.15,light);
      vec3 c=mix(uHair[1],uHair[2],.42*broad+.58*stepLit);
      float depth=.045+.90*smoothstep(.0,.69,crest);
      c=mix(uHair[0],c,depth*layer);
      c*=fiber*(1.+.087*fine*trace);
      // Broken, tapered catches along the curved crown. The lower waves
      // get a second muted reflection, separated at their change of bend.
      float h=(vLocal.y-1.469)*1000.;
      float band=h-102.+.25*abs(1000.*vLocal.x)+12.*sin(seed*13.)+u*7.;
      float wedge=1.-smoothstep(0.,1.,abs(.85*u+.17*sin(seed*3.)+.22));
      float gloss=1.-smoothstep(1.,19.,abs(band)/(wedge+.15));
      float scatter=.19+.64*smoothstep(.48,1.3,fine)+.29*smoothstep(.0,.7,sin(freq*.42));
      float ripple=(1.-smoothstep(0.,43.,abs(h+158.+u*23.+sin(seed*6.)*20.)))*.54;
      float rim=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
      float tip=1.-smoothstep(1.,29.,abs(band+29.+u*8.)/(wedge+.22));
      float shine=(gloss+ripple+.28*tip)*scatter+.011+.044*rim;
      shine*=.72+.28*trace;
      c=mix(c,uHair[3],shine*layer*depth*(.46+.54*broad));
      c=mix(c,uHair[0],.72*trace*(1.-smoothstep(.02,.068,abs(flow+.4+.28*sin(seed*29.))))*smoothstep(0.,.28,t)*smoothstep(0.,.18,1.-t));
      float edge=smoothstep(.0,.45,t)*smoothstep(.0,.26,1.-t);
      float curl=flow-.56+.13*sin(6.*t+seed);
      float detail=1.-smoothstep(.015,.077,abs(curl));
      float thin=1.-smoothstep(.0,.047,abs(curl+.15));
      float accent=detail+.8*thin;
      c=mix(c,uHair[0],min(1.,accent*trace*edge*.93));
      vec3 outgoingLight=c*tint;
      `)
  }
  const ink=new T.MeshBasicMaterial({color:'#211721',side:T.BackSide,toneMapped:false})
  ink.onBeforeCompile=s=>{
    s.vertexShader='attribute vec4 flow;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      float ink=flow.w==.53 ? .26 : smoothstep(.0,.06,1.-flow.y);
      mvPosition.xyz += normalize(normalMatrix * normal)*min(.0017,-mvPosition.z*.00106)*ink;
      mvPosition.xyz *= 1.+.0011/max(-mvPosition.z,.001);
      gl_Position=projectionMatrix*mvPosition;`)
  }
  return {mat,ink}
}

function shape(id){
  const pos=[],flow=[],idx=[]
  const put=(p,u,t,s,m)=>{
    pos.push(p.x*.001,1.469+p.y*.001,p.z*.001)
    flow.push(u,t,s,m)
  }
  function join(a,n){
    for(let i=0;i<n;i++){
      const j=a+i,k=a+(i+1)%n
      idx.push(j,j+n,k,k,j+n,k+n)
    }
  }
  // A small scalp cap prevents gaps where the overlaid locks meet.
  function skull(){
    const a=pos.length/3,n=96
    for(let i=0;i<=32;i++)for(let j=0;j<n;j++){
      const phi=2*PI*j/n
      const k=cos(phi),t=i/32
      const front=smooth(k,.18,1)
      const low=1.54-.55*front+.54*smooth(-k,.03,.95)
        +.028*cos(phi*5.)*front
      const angle=.001+low*t
      const inset=1-.32*smooth(t,.87,1)
      const r=sin(angle)*inset
      put(v(92*r*sin(phi),21+124*cos(angle),-2+108*r*k),0,t,0,.44)
    }
    for(let i=0;i<32;i++)join(a+i*n,n)
  }
  skull()
  let nLock=0
  function draw(path,orientation='auto',level=1,twist=0){
    const n=path.length
    const sign=path[Math.floor(n/2)][0]>0?1:-1
    const seed=++nLock*.618
    const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>v(x,y,z)))
    const size=new T.CatmullRomCurve3(path.map(([x,y,z,w,d],i)=>v(w,d,i*18)),false,'catmullrom',.4)
    const fine=path.every(p=>p[3]<3.8)
    const samples=Math.max(fine?16:24,Math.min(76,Math.ceil(curve.getLength()/(fine?9:6.5))))
    const resolution=fine?6:path.some(p=>p[3]>15)?16:12
    const start=pos.length/3
    let axis
    for(let j=0;j<=samples;j++){
      const t=j/samples
      const f=curve.getUtoTmapping(t)*.7+t*.3
      const p=curve.getPoint(f)
      const tangent=curve.getTangent(f)
      const thick=size.getPoint(f)
      let ref=v(p.x,(p.y-30)*.9,p.z)
      if(orientation==='front')ref.set(.11*p.x,0,100)
      if(orientation==='temple')ref.set(sign*100,.32*Math.max(0,p.y-40),.3*p.z)
      if(orientation==='auto')ref.y=Math.max(-12,ref.y)
      if(orientation==='wave')ref.set(p.x*.35,Math.max(0,p.y-88),104)
      const median=tangent.clone().cross(ref.normalize())
      if(median.lengthSq()<.05 && axis)median.copy(axis).addScaledVector(tangent,-axis.dot(tangent))
      median.normalize()
      if(axis&&axis.dot(median)<0)median.negate()
      if(axis){
        axis.addScaledVector(tangent,-axis.dot(tangent)).normalize()
        median.lerp(axis,.55).normalize()
      }
      axis=median.clone()
      median.applyAxisAngle(tangent,twist*sin(PI*t))
      const normal=median.clone().cross(tangent)
      const tip=fine?smooth(1-t,0,.56):1
      const w=Math.max(.025,thick.x*tip),h=Math.max(.018,thick.y*tip)
      for(let i=0;i<resolution;i++){
        const angle=2*PI*i/resolution,u=cos(angle),b=sin(angle)
        const relief=b<=0 ? .56 : 1+u*.27-.055*cos(u*11+seed+sin(t*3))
        const point=p.clone().addScaledVector(median,w*u).addScaledVector(normal,h*b*relief)
        put(point,u,t,seed,fine ? .53 : b<0 ? .52 : level)
      }
      if(j)join(start+(j-1)*resolution,resolution)
    }
    for(const [a,dir] of [[start,1],[start+samples*resolution,-1]]){
      for(let i=1;i<resolution-1;i++){
        if(dir===1)idx.push(a,a+i,a+i+1)
        else idx.push(a,a+i+1,a+i)
      }
    }
  }
  styleLocks(id,draw)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('flow',new T.Float32BufferAttribute(flow,4))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

export function makeScholarHair(id,dye=0){
  const data=layers.get(id)??{geometry:shape(id),swatches:new Map()}
  layers.set(id,data)
  if(!data.swatches.has(dye))data.swatches.set(dye,shade(id,dye))
  const {mat,ink}=data.swatches.get(dye)
  const hair=new T.Group()
  hair.name=id?'书宁 · 茶色长卷发':'明远 · 斜分短发'
  const volume=new T.Mesh(data.geometry,mat)
  volume.name='Scholar locks'
  volume.castShadow=true
  const line=new T.Mesh(data.geometry,ink)
  line.name='Scholar line'
  hair.add(volume,line)
  return hair
}
