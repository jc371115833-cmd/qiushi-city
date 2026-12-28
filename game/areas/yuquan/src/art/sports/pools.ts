import * as T from 'three'
import {jadeWater} from '../landscape/jadeWater'
import {jadeRipple,jadeUniforms} from '../landscape/jadeOptics'
import {jadeGarden} from '../landscape/jadeGarden'
import {waterLevel,bankEdge} from '../../world/scenery/hollow'
import {Geo,Batch,standardMat} from '../core/mesh'
import {outdoorPools} from './poolDeck'
import {poolRefraction} from './poolOptics'
import {libraryPools,poolLine} from '../../world/buildings/libraryPools'
import {doubleFountain} from '../library/doubleFountain'
import {libraryBanks} from '../library/libraryPools'
import {pavilionPool} from '../../world/survey'
import {eachEdge,type V3} from '../../math'
import type {Surfaces} from '../core/surfaces'

/** All basins follow one footprint for their water line, collision and map. */
export function pools(s:Surfaces){
  const root=new T.Group(),b=new Batch(),rim=b.get(s.plain),steel=b.get(s.metal)
  const time={value:0}
  const fountain=jadeWater(steel,time),duet=doubleFountain()
  const surf=standardMat({roughness:.23,metalness:.08})
  const mirror={level:{value:-200},matrix:{value:new T.Matrix4()},map:{value:null as T.Texture|null},mat:surf}
  const lake=new Geo()
  lake.floor(bankEdge,waterLevel,'#3c7364',2.61)
  const sheet=lake.mesh(surf,false,true)
  sheet.userData.surveyed=true
  root.add(sheet)
  surf.onBeforeCompile=shader=>{
    shader.uniforms.uFlow=time
    Object.assign(shader.uniforms,{jadeJets:fountain.wake.jets,footprints:fountain.wake.steps,jadeRain:fountain.wake.rain})
    Object.assign(shader.uniforms,{lakeLevel:mirror.level,lakeMatrix:mirror.matrix,lakeMap:mirror.map})
    shader.vertexShader='varying vec3 vSurface;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvSurface=position;')
    shader.fragmentShader=jadeUniforms+'uniform float uFlow;uniform float lakeLevel;uniform mat4 lakeMatrix;uniform sampler2D lakeMap;varying vec3 vSurface;\n'+shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',`#include <normal_fragment_begin>
      vec2 uvWater=vSurface.xz;
      float t=uFlow;
      float f=(uvWater.x*3.46+uvWater.y*4.47+t*1.51)+sin(uvWater.y*7.9+t*1.3);
      float g=(uvWater.y*9.5-uvWater.x*3.7-t*2.1)+sin(uvWater.x*6.6+t*.45);
      float sw=sin(f)*cos(g);
      vec2 wave=vec2(sin(f+cos(g))*.071+sw*.048,cos(g-.53*sin(f))*.076-sw*.035);
      bool swimming=vSurface.x>190.&&vSurface.x<281.&&vSurface.z> -33.&&vSurface.z<0.;
      if(swimming)wave*=.656;
      ${jadeRipple}
      normal=normalize(normal+mat3(viewMatrix)*vec3(wave.x,0.,wave.y));
      if(swimming){${poolRefraction}}
      diffuseColor.rgb+=vec3(.036,.091,.098)*pow(abs(sw),4.)*(inJade?.224:1.);
    `).replace('#include <opaque_fragment>',`
      vec3 refl=reflect(-normalize(vViewPosition),normal);
      float fres=pow(1.-clamp(dot(normalize(vViewPosition),normal),.0,1.),3.);
      vec3 hue=mix(vec3(.036,.082,.045),vec3(.24,.4,.56),smoothstep(-.39,.65,refl.y));
      outgoingLight=mix(outgoingLight,hue*(.26+outgoingLight.g),.03+fres*(swimming?.27:.57));
      if(abs(vSurface.y-lakeLevel)<.066){
        vec4 loc=lakeMatrix*vec4(vSurface,1.);
        if(loc.w>0.1){
          vec2 st=loc.xy/loc.w*.5+.5;
          vec2 scale=wave*vec2(.0065,.014);
          float fade=1.-smoothstep(.458,.503,max(abs(st.x-.5),abs(st.y-.5)));
          vec3 bounce=texture2D(lakeMap,clamp(st+scale,.002,.998)).rgb;
          if(swimming)outgoingLight=mix(outgoingLight,bounce*vec3(.766,.968,1.),fade*(.121+fres*.687));
          else if(inJade){
            vec3 green=outgoingLight*vec3(.387,.571,.351);
            vec3 imageColor=bounce*vec3(.74,.816,.713);
            float amount=fade*(.232+.548*fres);
            outgoingLight=mix(green,imageColor,amount);
          }
          else outgoingLight=mix(outgoingLight*vec3(.47,.68,.58),bounce*vec3(.78,.987,.891),fade*(.36+fres*.49));
        }
      }
      outgoingLight+=vec3(.538,.847,.784)*jadeFoam*(.071+outgoingLight.g);
      #include <opaque_fragment>`)
  }
  const water=b.get(surf)
  for(const p of libraryPools)water.floor(p,poolLine,'#426363',2.42)
  libraryBanks(b.get(s.masonry),rim)
  water.floor(pavilionPool,.165,'#477b7d',2.42)
  eachEdge(pavilionPool,(a,c)=>{
    rim.wall(a,c,.251,.123,.254,'#76776f')
    rim.wall(a,c,.331,.271,.069,'#b9b7ab')
  },true)
  jadeGarden(s,b,water)
  root.add(fountain.jets,duet.spray)
  outdoorPools(root,b,s,water)
  b.split(root,84)
  return {root,mirror,update(t:number,night:number,camera:T.Vector3,active:boolean,dt:number,rain:boolean,hour:number,visitor?:V3){
    duet.update(dt,night,hour,camera,visitor)
    time.value=t
    fountain.update(t,night,camera,active,dt,rain,visitor)
  }}
}
