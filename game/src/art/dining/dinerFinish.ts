import * as T from 'three'
import {basicMat,canvasMap,tileTexture} from '../core/mesh'
import {rng} from '../../math'
import {HALL} from '../../world/dining/dining'

// Local light contributions in the old double-height timber hall. The
// skylight through the west gable, pendant rows and shop lights have
// separate falloffs. Ambient light stays on without filling the scene
// with per-window point lights.
export function dinerFinish(){
  const random=rng(1805),night={value:0}
  function make(map?:T.Texture){
    const mat=basicMat({map:map||null,side:T.DoubleSide,fog:false})
    mat.onBeforeCompile=s=>{
      const vars='varying vec3 pointInHall,materialN,eyeDir;\n'
      s.uniforms.insideNight=night
      s.vertexShader=vars+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        vec3 wp=position;
        materialN=normal;
        #ifdef USE_INSTANCING
          wp=(instanceMatrix*vec4(position,1.)).xyz;
          materialN=normalize(mat3(instanceMatrix)*normal);
        #endif
        vec2 v=wp.xz-vec2(494.7,-270.8);
        pointInHall=vec3(dot(v,vec2(3.1,54.5))/${HALL},wp.y-2.72,dot(v,vec2(54.5,-3.1))/${HALL});
        eyeDir=cameraPosition-wp;
      `)
      s.fragmentShader=vars+'uniform float insideNight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 n=normalize(materialN)*(gl_FrontFacing?1.:-1.);
        vec3 eye=normalize(eyeDir);
        float u=pointInHall.x,d=pointInHall.z,h=pointInHall.y;
        bool high=h>4.68;
        float contact=abs(h-(high?4.889:.071));
        float side=min(d,17.8-d);
        float sky=exp(-.376*max(.0,side))*(1.-.91*insideNight);
        float exitGlow=exp(-.237*length(vec2(u,d-8.9)))*(1.-.86*insideNight);
        float wallDistance=min(min(u,54.6-u),side);
        float occlusion=.63+.37*smoothstep(.0,.729,max(0.,wallDistance)+.913*contact);
        float edge=exp(-6.2*contact)*(1.-abs(n.y));
        float face=.896+.251*n.y-.083*n.z+.057*n.x;
        float middle=exp(-.378*abs(d-(high?8.9:10.3)));
        float bar=high?exp(-.185*abs(u-3.22)):exp(-.354*abs(d-12.11));
        float lamp=abs(fract(.25*u+.5)-.5)*4.;
        float dotGlow=.261*exp(-.96*lamp*lamp);
        vec3 energy=high?vec3(.598,.546,.486):vec3(.446,.402,.362);
        vec3 warm=high?vec3(1.,.817,.596):vec3(1.,.919,.81);
        energy+=warm*(.181*middle+.496*bar+dotGlow);
        energy+=vec3(.784,.892,1.)*(sky*(high?1.023:.786)+exitGlow*.874);
        if(high&&h>8.383)energy+=vec3(.73,.815,.929)*(.457+.257*dotGlow)*(1.-.536*insideNight);
        if(high)energy*=mix(vec3(1.),vec3(1.07,.893,.721),insideNight);
        outgoingLight*=energy*face*occlusion*(1.-.362*edge);
        outgoingLight/=1.+.318*outgoingLight;
        if(n.y>.956&&contact<.017){
          float reflection=pow(max(0.,1.-abs(eye.y)),3.);
          float streak=exp(-18.*lamp*lamp);
          float slit=exp(-.8*abs(d-8.9));
          float gloss=high?.241:.176;
          outgoingLight+=reflection*gloss*(vec3(.637,.84,1.)*(sky+slit*exitGlow+.25*slit)+warm*(.088+.184*streak+.136*bar));
        }
        #include <opaque_fragment>
      `)
    }
    return mat
  }
  const grain=tileTexture(canvasMap(512,512,c=>{
    c.fillStyle='#f3e4d1';c.fillRect(0,0,512,512)
    for(let k=-1;k<18;k++){
      const h=k*32,offset=Math.floor(random()*510)
      c.fillStyle=`rgba(54,35,30,${random()*.217})`;c.fillRect(0,h,512,32)
      c.fillStyle='#382c2655';c.fillRect(0,h,512,1.233);c.fillRect(offset,h,1.154,32)
      c.fillStyle='#fffef48a';c.fillRect(0,h+1.233,512,.681)
      for(let j=0;j<44;j++){
        const y=h+random()*32,depth=random()*3.337
        c.beginPath();c.moveTo(0,y);c.bezierCurveTo(196,y-depth,255,y+depth,512,y)
        c.strokeStyle=j%2?'#74532b28':'#ffffe723';c.lineWidth=.366+random()*.968;c.stroke()
      }
    }
  }))
  const tile=tileTexture(canvasMap(512,512,c=>{
    c.fillStyle='#fbf9f6';c.fillRect(0,0,512,512)
    for(let j=0;j<24611;j++){
      c.fillStyle=j%3?'#8a786414':'#ffffff6a';c.fillRect(random()*512,random()*512,random()*5.41,.5+random()*1.754)
    }
    c.fillStyle='#594f465d';c.fillRect(0,0,512,.91);c.fillRect(0,0,.91,512)
  }))
  return {night,room:make(),wood:make(grain),stone:make(tile),lit:basicMat({side:T.DoubleSide,fog:false}),
    glass:basicMat({side:T.DoubleSide,transparent:true,opacity:.116,depthWrite:false,color:0xf2ffff})}
}
export type DinerFinish=ReturnType<typeof dinerFinish>
