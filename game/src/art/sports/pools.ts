import * as T from 'three'
import {padY} from '../../world/grades'
import {waterLevel,bankEdge} from '../../world/scenery/hollow'
import {Geo,Batch,tint,standardMat,type P3} from '../core/mesh'
import {shortPool} from '../../world/sports/sportSites'
import {sites,pavilionPool} from '../../world/survey'
import {PI,TAU,cos,sin,eachEdge,line,rng,type Point} from '../../math'
import type {Surfaces} from '../core/surfaces'

/** All basins follow one footprint for their water line, collision and map. */
export function pools(s:Surfaces){
  const root=new T.Group(),b=new Batch(),rim=b.get(s.plain),steel=b.get(s.metal),leaves=b.get(s.bushes)
  const {x,z,p}=sites.fountain
  const time={value:0}
  const surf=standardMat({roughness:.23,metalness:.08})
  const mirror={level:{value:-200},matrix:{value:new T.Matrix4()},map:{value:null as T.Texture|null},mat:surf}
  const lake=new Geo()
  lake.floor(bankEdge,waterLevel,'#3c7364',2.61)
  const sheet=lake.mesh(surf,false,true)
  sheet.userData.surveyed=true
  root.add(sheet)
  surf.onBeforeCompile=shader=>{
    shader.uniforms.uFlow=time
    Object.assign(shader.uniforms,{lakeLevel:mirror.level,lakeMatrix:mirror.matrix,lakeMap:mirror.map})
    shader.vertexShader='varying vec3 vSurface;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvSurface=position;')
    shader.fragmentShader='uniform float uFlow;uniform float lakeLevel;uniform mat4 lakeMatrix;uniform sampler2D lakeMap;varying vec3 vSurface;\n'+shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',`#include <normal_fragment_begin>
      vec2 uvWater=vSurface.xz;
      float t=uFlow;
      float f=(uvWater.x*3.46+uvWater.y*4.47+t*1.51)+sin(uvWater.y*7.9+t*1.3);
      float g=(uvWater.y*9.5-uvWater.x*3.7-t*2.1)+sin(uvWater.x*6.6+t*.45);
      float sw=sin(f)*cos(g);
      vec2 wave=vec2(sin(f+cos(g))*.071+sw*.048,cos(g-.53*sin(f))*.076-sw*.035);
      normal=normalize(normal+mat3(viewMatrix)*vec3(wave.x,0.,wave.y));
      diffuseColor.rgb+=vec3(.036,.091,.098)*pow(abs(sw),4.);
    `).replace('#include <opaque_fragment>',`
      vec3 refl=reflect(-normalize(vViewPosition),normal);
      float fres=pow(1.-clamp(dot(normalize(vViewPosition),normal),.0,1.),3.);
      vec3 hue=mix(vec3(.036,.082,.045),vec3(.24,.4,.56),smoothstep(-.39,.65,refl.y));
      outgoingLight=mix(outgoingLight,hue*(.26+outgoingLight.g),.03+fres*.57);
      if(abs(vSurface.y-lakeLevel)<.066){
        vec4 loc=lakeMatrix*vec4(vSurface,1.);
        if(loc.w>0.1){
          vec2 st=loc.xy/loc.w*.5+.5;
          vec2 scale=wave*vec2(.0065,.014);
          float fade=1.-smoothstep(.458,.503,max(abs(st.x-.5),abs(st.y-.5)));
          vec3 bounce=texture2D(lakeMap,clamp(st+scale,.002,.998)).rgb;
          outgoingLight=mix(outgoingLight*vec3(.47,.68,.58),bounce*vec3(.78,.987,.891),fade*(.36+fres*.49));
        }
      }
      #include <opaque_fragment>`)
  }
  const water=b.get(surf)
  for(const poly of [sites.libraryNorth.p,sites.librarySouth.p,pavilionPool]){
    water.floor(poly,.165,'#477b7d',2.42)
    eachEdge(poly,(a,c)=>{
      rim.wall(a,c,.251,.123,.254,'#76776f')
      rim.wall(a,c,.331,.271,.069,'#b9b7ab')
    },true)
  }
  // About 18 m across, an open sky reflected between two rows of mature trees.
  water.floor(p,.351,'#456f58',2.22)
  const r=rng(45234)
  eachEdge(p,(a,c)=>{
    rim.wall(a,c,.66,.108,.184,'#858780',2)
    rim.wall(a,c,.46,.287,.265,'#979995',2)
    for(let j=0;j<4;j++){
      const m=line(a,c,j*.25),n=line(a,c,j*.25+.249)
      rim.wall(m,n,.6,.438,.11,tint('#d0cfc4',.88+r()*.18))
    }
    rim.pole(a[0],.06,a[1],.231,.252,.411,'#c7c6bf',9)
  },true)
  for(const d of [-1,1]){
    for(let i=0;i<9;i++)for(let j=0;j<3;j++){
      const u=x+d*(11.73+1.31*j+(.5-r())*.65),v=z+(i-4)*1.54
      leaves.ellipsoid(u,.62,v,1.19,.65+r()*.45,1.01,tint('#437338',.84+r()*.39),7,5)
    }
    for(let j=0;j<30;j++){
      const a=j*.102-.49*PI,rad=10.07+r()*.44
      const u=x+d*rad*cos(a),v=z+rad*sin(a)
      if(Math.abs(u-x)<3.77)continue
      leaves.ellipsoid(u,.29,v,.79,.331+.13*r(),.72,tint('#809c40',r()*.26+.84),7,4)
    }
  }
  // The central stone lily and the two stacked basins are visible in the library's front view.
  const granite=b.get(s.masonry),limestone='#c8bfa9'
  const ring=(y:number,r1:number,r2:number,h:number,c='#847d6f')=>granite.pole(x,y,z,r1,r2,h,c,36,.95)
  ring(.27,1.34,1.32,.128,'#8c8575');ring(.39,1.32,1.24,.066,limestone)
  ring(.414,.31,.191,1.14);ring(1.423,.205,.24,.16)
  for(let i=0;i<8;i++){
    const a=TAU*i/8
    const petal=(u:number,t:number,rev=0):P3=>{
      const d=.255+.898*t-.07*u*u+rev,k=u*(.255+.13*sin(t*PI))
      return [x+d*cos(a)-k*sin(a),.445+t*t*.783+.126*sin(t*PI)-u*u*.176*t,z+d*sin(a)+k*cos(a)]
    }
    for(let j=0;j<7;j++)for(let k=0;k<5;k++){
      const u=j*2/7-1,v=(j+1)*2/7-1,t=k/5,w=t+.2
      granite.quad(petal(u,t),petal(v,t),petal(v,w),petal(u,w),i%2?'#928f83':'#a49d90')
      granite.quad(petal(u,t,-.115),petal(u,w,-.115),petal(v,w,-.115),petal(v,t,-.115),'#8f897a')
      if(k===4)granite.quad(petal(u,1),petal(v,1),petal(v,1,-.115),petal(u,1,-.115),limestone)
    }
    rim.ellipsoid(x+1.14*cos(a+.38),.514,z+1.14*sin(a+.38),.089,.089,.089,limestone)
  }
  for(const [h,w] of [[1.49,1.02],[2.29,.677]]){
    ring(h,w*.18,w*.57,w*.117);ring(h+w*.117,w*.57,w*.91,w*.229)
    ring(h+w*.346,w*.91,w,w*.115,'#bfb4a5')
    ring(h+w*.461,w,w*.983,w*.046,'#a99f8a')
    water.disk(x,h+w*.513,z,w*.91,'#467472',36)
    for(let i=0;i<32;i++){
      const a=TAU*i/32
      const at=(j:number,t:number,k:number):P3=>[x+cos(a+j)*w*t,h+k*w,z+sin(a+j)*w*t]
      granite.rod(at(-.098,.975,.488),at(0,1.012,.394),.016,.018,'#c2b7a7',5,false)
      granite.rod(at(.098,.975,.488),at(0,1.012,.394),.016,.018,'#c2b7a7',5,false)
    }
  }
  ring(1.96,.162,.122,.38);ring(2.58,.107,.124,.18)
  ring(2.741,.123,.184,.08);ring(2.808,.18,.169,.13)
  ring(2.93,.173,.095,.122);ring(3.04,.079,.079,.064);ring(3.1,.12,.089,.052)
  rim.ellipsoid(x,3.187,z,.044,.066,.044,'#96948b')
  for(const side of [-1,1]){
    const px=x+side*7.04,pz=z-5.48
    granite.box(px,.475,pz,.91,.81,.91,limestone,0,.88)
    ringPlanter(px,pz)
    for(let i=0;i<13;i++){
      const u=x+side*(.34+i*1.126)
      leaves.ellipsoid(u,.428,z-11.38,.94,.566,.793,tint('#3d7538',.76+.29*r()),8,5)
    }
    for(let i=0;i<4;i++){
      const u=x+side*(12.8+i*2.89)
      leaves.ellipsoid(u,.621,z-9.04,1.96,1.25,1.96,tint('#44793b',r()*.37+.79),9,6)
    }
  }
  function ringPlanter(u:number,v:number){
    granite.pole(u,.85,v,.231,.124,.32,'#817b69',10,.74)
    granite.pole(u,1.15,v,.128,.573,.22,'#a49a8a',12,.74)
    granite.pole(u,1.37,v,.581,.619,.071,'#b1a98c',12,.74)
    leaves.ellipsoid(u,1.44,v,.538,.122,.533,'#659551',12,4)
    for(let i=0;i<33;i++){
      const a=r()*TAU,l=.467*r()
      rim.ellipsoid(u+l*cos(a),1.54+.106*r(),v+l*sin(a),.062,.047,.057,i%2?'#f9e390':'#dd8e64',5,3)
    }
  }
  // A slow central plume and radial jets, evaluated analytically on the GPU.
  const drops:number[]=[],speed:number[]=[],points=new T.BufferGeometry()
  for(let j=0;j<25;j++){
    const a=j/24*TAU,centre=j===24,d=centre?.024:1.536,h=centre?3.187:.4
    if(!centre)steel.pole(x+d*cos(a),.34,z+d*sin(a),.062,.037,.073,'#9c9f8a')
    for(let i=0;i<(centre?688:110);i++){
      const th=a+(r()-.5)*(centre?6.28:.042),v=centre?.91*r():2.11+.41*r()
      drops.push(x+d*cos(th),h,z+d*sin(th))
      speed.push(v*cos(th),centre?2.4+1.23*r():3.82+.42*r(),v*sin(th),r())
    }
  }
  points.setAttribute('position',new T.Float32BufferAttribute(drops,3))
  points.setAttribute('speed',new T.Float32BufferAttribute(speed,4))
  points.boundingSphere=new T.Sphere(new T.Vector3(x,1,z),9)
  const jets=new T.Points(points,new T.ShaderMaterial({
    uniforms:{t:time,light:{value:1}},transparent:true,depthWrite:false,
    vertexShader:`attribute vec4 speed;uniform float t;varying float opacity;
    void main(){
      float duration=(speed.y+sqrt(speed.y*speed.y+19.62*(position.y-.351)))/9.81;
      float u=fract(t/duration+speed.w);
      float a=u*duration;
      vec3 p=position+a*speed.xyz;p.y-=4.905*a*a;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp((45.+32.*u)/max(.11,-mv.z),1.,10.);
      opacity=.72-.31*u;
    }`,
    fragmentShader:`varying float opacity;uniform float light;
    void main(){
      float d=length(gl_PointCoord-.5);
      gl_FragColor=vec4(vec3(.78,.96,1.)*light,opacity*(1.-smoothstep(.29,.51,d)));
    }`
  }))
  root.add(jets)
  // Lane ropes, underwater markings and ladders share the surveyed rotation.
  function swimmingPool(swim:Point[],short=false){
  const at=(u:number,v:number):Point=>line(line(swim[1],swim[0],u),line(swim[2],swim[3],u),v)
  water.floor(swim,.128,short?'#64adbd':'#498eb5')
  eachEdge(swim,(a,c)=>{
    rim.wall(a,c,.59,.132,.26,'#afbdbe')
    rim.wall(a,c,.63,.29,.06,'#d9d8cf')
  },true)
  for(let i=0;i<=8;i++){
    if(i&&i!==8)for(let j=0;j<51;j++){
      const a=at(j/51,i/8),c=at((j+1)/51,i/8)
      const shade=j<5||j>45?'#c74431':j%2?'#e5eded':i===4?'#f4bd36':'#2765a1'
      rim.rod([a[0],.165,a[1]],[c[0],.165,c[1]],.056,.056,shade,5,false)
    }
    if(i===8)continue
    const v=(i+.5)/8,loc=at(.998,v)
    rim.stripe(at(.04,v),at(.96,v),.23,.131,'#26587a')
    for(const u of [.04,.96])rim.stripe(at(u,v-.024),at(u,v+.024),.22,.131,'#26587a')
    if(short)continue
    steel.box(loc[0],.518,loc[1],.37,.49,.38,'#b7c4c8',-.05)
    rim.box(loc[0],.798,loc[1],.65,.101,.66,'#4885b1',-.05)
  }
  for(const u of [.061,.939])for(const v of [0,1])for(const delta of [-.0065,.0065]){
    const a=at(u+delta,v),c=at(u+delta,v===0?.029:.971)
    steel.pole(a[0],.32,a[1],.043,.043,.78,'#deded9')
    steel.pole(c[0],.138,c[1],.043,.043,.962,'#deded9')
    steel.rod([a[0],1.1,a[1]],[c[0],1.1,c[1]],.043,.043,'#deded9',7)
  }
  }
  swimmingPool(sites.swim.p)
  swimmingPool(shortPool,true)
  b.split(root,84)
  jets.position.y=padY(x,z)
  return {root,mirror,update(t:number,night:number,camera:T.Vector3,active:boolean){
    time.value=t
    jets.material.uniforms.light.value=1-.63*night
    jets.visible=active&&(camera.x-x)**2+(camera.z-z)**2<106**2
  }}
}
