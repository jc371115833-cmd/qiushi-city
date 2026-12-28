import * as T from 'three'
import {basicMat,canvasMap,tileTexture} from '../core/mesh'
import {rng} from '../../math'

// All positions are in auditorium metres, including the instanced audience
// chairs. Keep the seats matte and reserve LED spill for the varnished apron.
const fragment=`
  float x=tangP.x,d=-tangP.z,h=tangP.y;
  vec3 N=tangN;
  float show=tangTime.w;
  float beat=tangTime.y;
  float t=tangTime.x;
  float u=abs(x);
  bool lobby=d<31.;
  float podium=54.21+.01442*x*x;
  float bank=d<42.27&&h>5.69?6.549+max(0.,42.23-d)*.216:max(.42,min(2.54,.42+.116*(52.32-d)));
  float y=lobby?.923:d>podium?1.5:bank;
  float edge=lobby?min(15.98-u,min(length(vec2(x,d))-23.02,30.87-d)):
    min(14.73-clamp((d-31.2)/24.,0.,1.)*3.938-u,min(d-31.,66.-d));
  float nearWall=abs(edge);
  float occ=.64+.36*smoothstep(.0,.56,min(nearWall,abs(h-y)+abs(N.y)));
  vec2 grids=lobby?vec2(x*.333,d*.391):vec2(x*.286,(d-32.)*.286);
  vec2 k=fract(grids+.5)-.5;
  float pool=exp(-7.82*dot(k,k));
  float indirect=.72+.286*N.y-.08*N.x+.089*N.z;
  float rim=lobby?9.87:d<42.3&&h<6.?5.72:12.28;
  float sconce=exp(-1.014*abs(h-rim)-.535*nearWall)*(.64+.36*cos(lobby?x*2.1:(x+d)*1.83));
  vec3 warm=vec3(1.42,.822,.342);
  vec3 bounce=vec3(.987,.878,.769)*indirect*(.722+.25*pool);
  vec3 light=warm*sconce*1.46+bounce;
  if(lobby){
    light+=vec3(.74,.82,.97)*(.34+.54*max(0.,N.z))*(1.-smoothstep(21.,30.,d))*(1.-.858*tangTime.z);
    light+=vec3(.197,.141,.104);
  }else{
    float stage=smoothstep(47.,56.,d);
    float fade=1.-.76*show;
    float cove=exp(-pow(abs(h-14.22)*1.59,2.))*(.58+.37*cos(d*1.443))*(.91+.076*cos(x));
    light+=cove*warm;
    light*=fade*(.885+.115*stage);
    light+=tangTint*stage*(.578+beat*.49+show*.167)*(.55+.45*max(.0,-N.z));
    light+=tangTint*(.062+.103*show)*smoothstep(27.,52.,d);
    float grid=exp(-.74*abs(nearWall-.091))*smoothstep(5.,10.,h);
    light+=vec3(.226,.336,.589)*grid*(.64+.236*cos(2.48*d));
    if(d>podium-.1&&h<1.611&&N.y>.58){
      vec2 a=vec2(u-4.88-2.91*sin(t*1.54),d-58.-2.417*cos(t*1.607));
      float spot=exp(-dot(a,a)*.189);
      light+=vec3(1.174,1.105,1.2)*spot*(.51+show*(.5+beat));
      float sheen=(.46+.49*max(0.,cos(x*.93+.45*sin(69.*d))))*exp(-.118*abs(d-63.));
      outgoingLight+=tangTint*sheen*(.137+.16*beat);
    }
  }
  outgoingLight*=max(vec3(.034),light)*occ;
  if(d>podium-.2&&h<1.601&&N.y>.58){
    vec2 foot=vec2(x-.574,(d-56.893)*1.8);
    vec2 side=vec2(x+2.129,(d-57.91)*1.8);
    float bandOcclusion=.93*exp(-dot(foot,foot)*8.)+.93*exp(-dot(side,side)*8.);
    outgoingLight*=1.-tangTime.w*min(.94,bandOcclusion);
  }
  #include <opaque_fragment>
`
export function theatreFinish(){
  const clock={value:new T.Vector4()},tint={value:new T.Color('#5aa2ff')}
  function coat(map?:T.Texture){
    const m=basicMat({map:map||null,side:T.DoubleSide,fog:false})
    m.onBeforeCompile=shader=>{
      const head='varying vec3 tangP;varying vec3 tangN;\n'
      shader.uniforms.tangTime=clock;shader.uniforms.tangTint=tint
      shader.vertexShader=head+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        tangP=position;tangN=normal;
        #ifdef USE_INSTANCING
          tangP=(instanceMatrix*vec4(position,1.)).xyz;tangN=normalize(mat3(instanceMatrix)*normal);
        #endif
      `)
      shader.fragmentShader=head+'uniform vec4 tangTime;uniform vec3 tangTint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',fragment)
    }
    return m
  }
  const r=rng(9047)
  function texture(kind:'carpet'|'oak'|'stone'){
    return tileTexture(canvasMap(512,512,c=>{
      c.fillStyle='#f4f1ec';c.fillRect(0,0,512,512)
      for(let i=0;i<16900;i++){
        const bright=r()>.482
        c.fillStyle=bright?'#ffffff56':kind==='carpet'?'#27173449':'#8e5e301c'
        c.fillRect(r()*512,r()*512,1+r()*1.81,kind==='oak'?2+r()*32:1+r()*2.12)
      }
      if(kind!=='carpet')for(let i=0;i<512;i+=kind==='oak'?64:128){
        c.fillStyle='#8a685253';c.fillRect(i,0,1.7,512)
        if(kind==='stone')c.fillRect(0,i,512,1.7)
      }
    }))
  }
  return {plain:coat(),wood:coat(texture('oak')),tile:coat(texture('stone')),velvet:coat(texture('carpet')),
    glow:basicMat({side:T.DoubleSide,fog:false}),clock,tint}
}
export type TheatreFinish=ReturnType<typeof theatreFinish>
