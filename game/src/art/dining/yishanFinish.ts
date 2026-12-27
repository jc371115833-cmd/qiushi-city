import * as T from 'three'
import {basicMat,canvasMap,tileTexture,Geo,type P3} from '../core/mesh'
import {rng} from '../../math'

// Local-space lighting for the two distinct dining rooms. A warm line
// runs under every truss, while the lower hall has a row of luminous
// portals and cooler light from three banks of windows.
const fragment=`
  vec3 n=normalize(mealN)*(gl_FrontFacing?1.:-1.);
  vec3 eye=normalize(mealEye);
  float x=mealP.x,u=abs(x),h=mealP.y,d=-mealP.z;
  bool high=h>4.84;
  float contact=abs(h-(high?4.937:.076));
  float end=min(min(27.85-u,abs(d-.132)),abs(24.34-d));
  float occ=.656+.344*smoothstep(0.,.705,max(end,.0)+.75*contact);
  float bay=abs(fract(.25*x+.5)-.5)*4.;
  float rib=exp(-.975*bay*bay);
  float row=abs(fract((d-11.434)*.139+.5)-.5)*7.19;
  float food=exp(-.377*abs(d-23.));
  float edge=exp(-.23*max(.0,min(27.8-u,min(d,42.28-d))));
  if(d>28.)occ*=.73+.27*smoothstep(0.,.77,min(min(42.31-d,27.81-u),abs(x-(high?16.18:-19.92)))+.67*contact);
  float ceiling=.5+.5*max(0.,-n.y);
  float shade=1.-.378*exp(-6.*contact)*(1.-abs(n.y));
  vec3 warm=high?vec3(1.,.888,.754):vec3(.89,.909,1.);
  float face=.894+.271*n.y+.053*n.x+.101*n.z;
  vec3 sky=vec3(.72,.853,.981)*(.328+.145*n.y+.143*abs(n.x)+.134*max(.0,n.z));
  float lamps=high?.221+.379*rib:.136+.30*rib*exp(-.229*row);
  if(!high&&abs(d-12.)<4.81)lamps+=.25;
  vec3 energy=vec3(.518,.497,.475)+lamps*warm*.748+.21*food*vec3(1.,.854,.645);
  energy+=sky*edge*(1.-.91*mealNight)*(high?1.68:1.27);
  if(high&&h>9.86)energy+=warm*(.36+.74*exp(-4.91*bay))*ceiling;
  if(high&&abs(x-6.)<1.99&&d>24.072&&d<26.23&&h<7.24){
    float band=mod(x-5.594,.812)-.406;
    float steel=step(5.823,h)*smoothstep(.3,.86,n.y);
    float heat=exp(-11.*(band*band+(d-24.397)*(d-24.397)));
    energy*=.47+.58*exp(-.55*(d-24.42)*(d-24.42));
    energy+=vec3(.99,.661,.285)*heat*steel*1.18;
    energy+=vec3(.682,.825,1.)*steel*pow(.5+.5*cos(19.*x+eye.z),9.)*.33;
    energy+=vec3(1.,.61,.19)*smoothstep(6.42,6.65,h)*heat;
  }
  outgoingLight*=energy*max(face,.469)*occ*shade;
  outgoingLight/=1.+.264*outgoingLight;
  if(contact<.014&&n.y>.85){
    float gleam=exp(-.045*(u-22.)*(u-22.))*.38+edge;
    float shine=pow(max(0.,1.-abs(dot(eye,normalize(mealWorldN)))),3.);
    float fine=sin(x*1.5+7.*sin(d))*sin(d*13.+sin(x*26.));
    outgoingLight+=shine*(vec3(.717,.739,.79)*gleam*(1.-mealNight)*.417
       +warm*(.057+.092*rib+.026*fine))*(.71+.29*occ);
  }
  #include <opaque_fragment>
`

export function yFinish(lighting=fragment,key='yishan'){
  const night={value:0}
  function indirect(map?:T.Texture){
    const mat=basicMat({side:T.DoubleSide,fog:false,map:map??null})
    mat.onBeforeCompile=s=>{
      const vars='varying vec3 mealP,mealN,mealEye,mealWorldN;\n'
      s.uniforms.mealNight=night
      s.vertexShader=vars+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        mealP=position;mealN=normal;
        #ifdef USE_INSTANCING
          mealP=(instanceMatrix*vec4(position,1.)).xyz;
          mealN=normalize(mat3(instanceMatrix)*normal);
        #endif
        mealWorldN=mat3(modelMatrix)*mealN;
        mealEye=cameraPosition-(modelMatrix*vec4(mealP,1.)).xyz;
      `)
      s.fragmentShader=vars+'uniform float mealNight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',lighting)
    }
    mat.customProgramCacheKey=()=>key
    return mat
  }
  const random=rng(12219)
  const chips=tileTexture(canvasMap(512,512,c=>{
    c.fillStyle='#f5f3ef';c.fillRect(0,0,512,512)
    for(let i=0;i<24443;i++){
      const x=random()*512,y=random()*512,v=random()**3
      c.fillStyle=i%3?'rgba(97,93,89,.16)':'rgba(255,255,250,.61)'
      c.fillRect(x,y,.38+v*3,.46+random()*1.761)
    }
    c.fillStyle='rgba(92,95,98,.31)'
    for(const a of [0,256]){c.fillRect(a,0,.61,512);c.fillRect(0,a,512,.61)}
  }))
  const oak=tileTexture(canvasMap(512,256,c=>{
    c.fillStyle='#efe3c9';c.fillRect(0,0,512,256)
    for(let j=0;j<406;j++){
      c.strokeStyle=j%2?'rgba(255,255,245,.19)':'rgba(91,46,10,.093)'
      c.lineWidth=.145+random()*1.29
      const y=random()*256
      c.beginPath();c.moveTo(0,y);c.bezierCurveTo(164,y+random()*13-6,356,y+random()*11-5,512,y);c.stroke()
    }
  }))
  return {night,mat:indirect(),floor:indirect(chips),oak:indirect(oak),grain:chips,
    glass:basicMat({transparent:true,side:T.DoubleSide,depthWrite:false,opacity:.217}),
    lamp:basicMat({fog:false,side:T.DoubleSide})}
}
export type Finish=ReturnType<typeof yFinish>
export function truss(g:Geo,a:P3,b:P3,w:number,h:number,color:string){
  const start=new T.Vector3(...a),dir=new T.Vector3(...b).sub(start)
  const across=(Math.abs(dir.x)<.0001?new T.Vector3(1,0,0):new T.Vector3(0,0,1)).multiplyScalar(w*.5)
  const up=new T.Vector3().crossVectors(dir,across).normalize().multiplyScalar(h*.5)
  const pts:P3[]=[]
  for(const k of [0,1])for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const v=start.clone().addScaledVector(dir,k).addScaledVector(across,i).addScaledVector(up,j)
    pts.push([v.x,v.y,v.z])
  }
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    g.quad(pts[i],pts[j],pts[j+4],pts[i+4],color)
  }
  g.quad(pts[3],pts[2],pts[1],pts[0],color);g.quad(pts[4],pts[5],pts[6],pts[7],color)
}
