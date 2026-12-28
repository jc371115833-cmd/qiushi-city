import * as T from 'three'
import {basicMat,canvasMap,tileTexture} from '../core/mesh'
import {rng} from '../../math'
import {firstD,pitch,half,hallEnd,depth,floorY,laneU} from '../../world/sports/pingHall'

// The long hall uses indirect light from a row of high windows and
// strip lamps. Render it in hall coordinates so shading stays fixed
// when seen through either set of doors.
export function pingFinish(){
  const night={value:0},random=rng(8918)
  function indirect(map?:T.Texture){
    const mat=basicMat({side:T.DoubleSide,map:map||null,fog:false})
    mat.onBeforeCompile=s=>{
      const vars='varying vec3 ppLocal,ppNormal,ppEye;\n'
      s.uniforms.ppNight=night
      s.vertexShader=vars+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        ppLocal=position; ppNormal=normal;
        #ifdef USE_INSTANCING
          ppLocal=(instanceMatrix*vec4(position,1.)).xyz;
          ppNormal=normalize(mat3(instanceMatrix)*normal);
        #endif
        ppEye=cameraPosition-(modelMatrix*vec4(ppLocal,1.)).xyz;
      `)
      s.fragmentShader=vars+'uniform float ppNight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        float u=abs(ppLocal.x),h=ppLocal.y,d=-ppLocal.z;
        vec3 n=normalize(ppNormal)*(gl_FrontFacing?1.:-1.);
        float floorH=abs(h-${floorY});
        float side=max(0.,${half}-u);
        bool playing=d>${hallEnd};
        float endDist=playing?min(${depth}-d,d-${hallEnd}):min(d,${hallEnd}-d);
        float nearWall=max(.0,min(endDist,side));
        float ao=.62+.38*smoothstep(0.,.776,nearWall+floorH*.773);
        float sky=exp(-.498*side)*(.98-.93*ppNight);
        float bay=(fract((d-${firstD})/${pitch}+.5)-.5)*${pitch};
        float strip=abs(fract((u+1.621)/3.242+.5)-.5)*3.242;
        float overhead=exp(-.69*strip*strip);
        float light=.665+.28*overhead+.123*exp(-.74*bay*bay);
        vec3 ambient=playing?vec3(.98,.996,1.051):vec3(1.162,1.13,1.095);
        vec3 total=light*ambient+vec3(.62,.783,.99)*sky*(.789+.433*abs(n.x));
        total+=vec3(.105,.039,.029)*max(0.,1.-floorH*.35);
        outgoingLight*=total*ao*(1.+.197*n.y+.09*n.x+.084*n.z);
        outgoingLight*=1.-.461*exp(-5.166*floorH)*(1.-abs(n.y));
        if(h<.101&&n.y>.97&&playing){
          float edge=u-${laneU};
          float under=exp(-.776*edge*edge-1.228*bay*bay);
          float guard=exp(-29.*(u-1.096)*(u-1.096))*(1.-smoothstep(1.385,1.927,abs(bay)));
          outgoingLight*=1.-.485*under-.368*guard;
          float view=pow(max(0.,1.-abs(normalize(ppEye).y)),3.);
          float sheen=exp(-4.329*strip*strip);
          outgoingLight+=vec3(.124,.121,.117)*view*(.29+.62*sheen+2.166*sky)*(1.-.681*under);
        }
        outgoingLight/=1.+.147*outgoingLight;
        #include <opaque_fragment>
      `)
    }
    return mat
  }
  const grain=tileTexture(canvasMap(512,512,c=>{
    c.fillStyle='#f6f2ef';c.fillRect(0,0,512,512)
    const p=c.getImageData(0,0,c.canvas.width,c.canvas.height)
    for(let i=0;i<p.data.length;i+=4){
      const n=26*random()-17
      for(let j=0;j<3;j++)p.data[i+j]+=n
    }
    c.putImageData(p,0,0)
    for(let k=0;k<142;k++){
      c.strokeStyle=k%3?'#65553b19':'#fffff087';c.lineWidth=.513+random()*1.43
      const x=random()*512,y=random()*512
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+17,y+7,x+15+random()*37,y-12*random());c.stroke()
    }
    c.fillStyle='#59443567';c.fillRect(0,0,.821,512)
  }))
  const net=canvasMap(512,96,c=>{
    c.lineWidth=1.21;c.strokeStyle='#a9bfce'
    for(let i=0;i<=90;i++){const x=i*512/90;c.beginPath();c.moveTo(x,0);c.lineTo(x,96);c.stroke()}
    for(let i=0;i<11;i++){const y=i*9.6;c.beginPath();c.moveTo(0,y);c.lineTo(512,y);c.stroke()}
  })
  return {night,room:indirect(),floor:indirect(grain),net:basicMat({map:net,side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.93,fog:false}),
    lit:basicMat({side:T.DoubleSide,fog:false}),pane:basicMat({side:T.DoubleSide,transparent:true,opacity:.222,depthWrite:false})}
}
export type PingFinish=ReturnType<typeof pingFinish>
