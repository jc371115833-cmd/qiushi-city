import * as T from 'three'
import {canvasMap,flatMat,tileTexture} from '../core/mesh'
import {rng} from '../../math'

// Fake the wide pools of light from recessed ceiling lamps without issuing
// one shadow pass per fixture. Coordinates are local to the science hall.
const indirect=`
  float x=roomP.x,d=-roomP.z,h=roomP.y;
  vec3 N=roomN;
  bool foyer=d<8.64;
  float r=length(vec2(x,43.-d));
  float altitude=foyer?2.31:clamp(.852+.0979*(r-17.24),.852,2.31);
  float wall=foyer ? min(10.33-abs(x),min(d-2.19,8.64-d)) : min(10.77-abs(x),min(d-8.64,35.29-d));
  float ao=.66+.34*smoothstep(.0,.42,min(abs(wall),abs(h-altitude)+abs(N.y)));
  vec2 grid=foyer ? vec2(x*.327,d*.487-.15) : vec2(atan(x,43.-d)*9.5493,(r-16.)*.389);
  vec2 off=fract(grid+.5)-.5;
  float lamp=exp(-dot(off,off)*6.);
  float rim=foyer?6.1:8.6;
  float trim=exp(-1.33*abs(h-rim)-.554*abs(wall));
  float spot=trim*(.68+.32*cos(foyer?x*2.053:(x+d)*2.718));
  float floorLight=.86+N.y*.124+N.z*.078+N.x*.042;
  vec3 light=vec3(.941,.901,.856)*floorLight*(.69+.198*lamp);
  light+=vec3(1.64,1.041,.466)*spot;
  light+=vec3(.818,.902,1.)*max(.0,-N.z)*smoothstep(20.,33.,d)*.284;
  if(foyer)light+=vec3(.742,.748,.738)*(1.-smoothstep(2.,7.,d))*(.43+.57*max(0.,N.z));
  outgoingLight=ao*(outgoingLight*.163+diffuseColor.rgb*light);
  #include <opaque_fragment>
`
function finish(map?:T.Texture){
  const m=flatMat({map:map||null})
  m.onBeforeCompile=shader=>{
    const header='varying vec3 roomP;varying vec3 roomN;\n'
    shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroomP=position;roomN=normal;\n#ifdef USE_INSTANCING\nroomP=(instanceMatrix*vec4(position,1.)).xyz;roomN=mat3(instanceMatrix)*normal;\n#endif')
    shader.fragmentShader=header+shader.fragmentShader.replace('#include <opaque_fragment>',indirect)
  }
  return m
}
function make(){
  const r=rng(1671)
  const pattern=(carpet:boolean)=>tileTexture(canvasMap(512,512,c=>{
    c.fillStyle=carpet?'#eee8e6':'#faf6ef';c.fillRect(0,0,512,512)
    for(let i=0;i<22300;i++){
      c.fillStyle=r()>.5?'#ffffff5e':carpet?'#32254145':'#8672531d'
      c.fillRect(r()*512,r()*512,1+r()*2,1+r()*3)
    }
    if(!carpet)for(let i=0;i<512;i+=128){
      c.fillStyle='#aa98868f';c.fillRect(i,0,1.2,512);c.fillRect(0,i,512,1.2)
    }
  }))
  return {plain:finish(),stone:finish(pattern(false)),carpet:finish(pattern(true))}
}
let settings:ReturnType<typeof make>
export const lectureFinish=()=>settings??=make()
export const wood='#653534',wine='#9f2430',brass='#c39c63',linen='#f3e6d1',mahogany='#512726'
