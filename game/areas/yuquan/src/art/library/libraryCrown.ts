import type * as T from 'three'
import {eachEdge,lerp,rng} from '../../math'
import {crown,copperEdge,roofTiers,endWalls} from '../../world/buildings/libraryCrown'
import {padY} from '../../world/grades'
import {type Geo,type P3,tint} from '../core/mesh'

// Apply a soft wall wash only to the front of this building. Reuse its
// existing ceramic material and the same day/night transition as the windows.
export function facadeLighting(ceramic:T.MeshLambertMaterial,windows:T.MeshLambertMaterial,sky:T.Texture){
  const light={value:0}
  ceramic.onBeforeCompile=shader=>{
    shader.uniforms.crownDusk=light
    shader.vertexShader='varying vec3 vCrown;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vCrown=position-vec3(${crown.x.toFixed(3)},${padY(crown.x,crown.front).toFixed(4)},-515.);
    `)
    shader.fragmentShader='uniform float crownDusk;varying vec3 vCrown;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec3 f=vCrown;
      if(f.z>-.55&&f.y>23.12){
        float u=abs(f.x);
        float source=mod(u+1.916,3.832)-1.916;
        float v=abs(f.y-25.21);
        float warm=(.378+.21*exp(-.49*source*source))*exp(-v*.191);
        warm*=smoothstep(23.17,24.92,f.y)*(1.-smoothstep(36.75,41.07,u));
        totalEmissiveRadiance+=vec3(1.,.673,.35)*warm*crownDusk;
        // Rain streaks beneath the bottom row of windows.
        float drips=fract(sin(floor(f.x*32.)*5.418)*246.4);
        float stain=smoothstep(23.33,25.58,f.y)*(1.-step(25.46,f.y));
        diffuseColor.rgb*=1.-stain*drips*.127;
      }else if(f.z>9.8&&f.y>8.82&&f.y<10.16){
        float center=exp(-.0154*f.x*f.x);
        totalEmissiveRadiance+=vec3(.225,.154,.081)*center*crownDusk;
      }
      `)
  }
  // Let the shaded window heads stay dark. Lower panes reflect the
  // courtyard sky at a grazing angle and reveal more curtains at night.
  windows.onBeforeCompile=shader=>{
    shader.uniforms.crownDusk=light
    shader.uniforms.uLibrarySky={value:sky}
    shader.fragmentShader='uniform float crownDusk;uniform sampler2D uLibrarySky;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      vec3 ray=normalize(vViewPosition);
      vec3 dir=inverseTransformDirection(reflect(-ray,normal),viewMatrix);
      float paneY=fract(1.-vMapUv.y*2.);
      float head=smoothstep(.06,.38,paneY);
      float edge=1.-max(0.,dot(normal,ray));
      float frame=smoothstep(.112,.152,paneY)*(1.-smoothstep(.94,.973,paneY));
      vec3 cloud=texture2D(uLibrarySky,equirectUv(dir)).rgb;
      vec3 sky=mix(vec3(.052,.073,.063),cloud,smoothstep(.015,.24,dir.y));
      float shine=(.105+.25*edge*edge)*frame*(1.-crownDusk);
      outgoingLight=mix(outgoingLight*(.61+.59*head),sky,shine);
      #include <opaque_fragment>`)
  }
  return light
}

export function libraryCrown(g:Geo,tile:Geo,glass:Geo,steel:Geo){
  const c=crown,white='#fffefb',r=rng(778934)
  for(const {front,rear,top,w,base} of roofTiers)
    tile.box(c.x,(base+top)/2,(front+rear)/2,w,top-base,front-rear,white,0,3.78)

  // End walls rise slightly above both side wings. Their creases mark
  // the panel breaks and the cap returns over the side of the block.
  for(const {x,z,w,d,h} of endWalls){
    const edge=z+d/2
    tile.box(x,h*.5,z,w,h,d,white,0,4.241)
    tile.box(x,.428,edge+.064,w+.014,.9,.164,'#c2bbb1',0,2.541)
    for(let i=1;i<=5;i++){
      const y=1.861+i*4.347
      g.box(x,y,edge+.004,w,.029,.016,'#a6a6a0')
    }
    g.box(x,h-.047,z,w+.144,.102,d+.168,'#e6e6e0')
    g.box(x,h-.177,edge+.022,w+.041,.043,.083,'#b1ada6')
    g.box(x+Math.sign(c.x-x)*(w*.5-.043),15.456,edge+.018,.091,25.113,.091,'#dfdeda')
  }
  g.box(c.x,23.159,-514.089,75.04,.304,2.427,'#b5b2a8')
  g.box(c.x,23.114,-512.866,74.93,.087,.029,'#888b8c')
  g.box(c.x,23.264,-512.891,74.93,.071,.029,'#d2d1ce')
  g.box(c.x,23.485,-514.891,73.431,.346,.783,'#999997')
  g.box(c.x,23.237,-515.004,73.34,.261,1.135,'#565e64')

  // The mirrored strips step in by four lights on each side. One
  // central mullion-width strip reaches up to the top floor.
  function band(center:number,y:number,z:number,count:number,width:number,h:number){
    const start=center-width*.5,step=width/count
    g.box(center,y,z-.059,width+.047,h+.04,.048,'#485862')
    for(let j=0;j<count;j++){
      const x=start+step*(j+.5)
      const c=tint('#9dbfd9',1.261+r()*.181)
      glass.quad([x-step*.493,y-h*.482,z],[x+step*.493,y-h*.482,z],
        [x+step*.493,y+h*.482,z],[x-step*.493,y+h*.482,z],c)
      g.box(x+step*.494,y,z+.031,.025,h,.025,'#8f9ea4')
    }
    g.box(center,y-h*.508,z+.019,width+.079,.035,.103,'#717d81')
    g.box(center,y+h*.506,z+.007,width+.058,.041,.078,'#b2b9ba')
  }
  for(const s of [-1,1]){
    band(c.x+s*25.566,25.754,-514.921,28,22.439,.833)
    g.box(c.x+s*10.188,28.25,-514.799,.057,5.904,.116,'#bebeb8')
  }
  band(c.x,25.664,-514.793,24,20.373,.567)
  for(let j=0;j<3;j++)band(c.x,26.442+j*.984,-514.788,[24,16,8][j],[20.373,13.517,6.444][j],.973)
  for(let j=0;j<2;j++)band(c.x,29.486+j*1.141,-514.793,1,.649,1.126)
  band(c.x,31.801,-515.057,26,22.277,1.387)

  // A shaded cornice with a slim projecting edge and standing seams.
  g.box(c.x,32.48,-525.836,23.327,.159,22.819,'#504f4c')
  g.box(c.x,32.631,-525.793,23.466,.176,22.955,'#a89486')
  g.box(c.x,32.696,c.front+.004,23.471,.055,.051,'#d1c6b9')
  const peak:P3=[c.x,c.peak,c.peakZ]
  eachEdge(copperEdge,(a,b)=>{
    g.tri([a[0],c.eave,a[1]],[b[0],c.eave,b[1]],peak,'#b56747')
    for(let i=0;i<72;i++){
      const t=i/72
      g.rod([lerp(a[0],b[0],t),c.eave+.022,lerp(a[1],b[1],t)],peak,
        i?.023:.064,.006,i?'#d88763':'#885243',4,false)
    }
  },true)
  steel.pole(c.x,c.peak-.017,c.peakZ,.035,.009,.933,'#797c82',6)
}
