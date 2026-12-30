import * as T from 'three'
import { heads } from '../../platform/identity.ts'

// Contours measured on the four neutral heads. X is the centre of the iris,
// Y and Z are the edges of the exposed sclera, in mm from the eye line.
const lids = [[31.3,2.85,-4.9,12.2],[32.8,2.55,-5.2,12.1],[28.9,3.9,-4.8,11.9],[29.6,3.65,-4.36,12.1]]

// Only the far wall of the sculpt is visible around the silhouette. Taper
// the nib near the eyes, mouth cavity and neck. Work in model millimetres,
// so the contour naturally recedes to subpixel width at gameplay distances.
const contour = new T.MeshBasicMaterial({color:'#653f34',side:T.BackSide})
contour.onBeforeCompile = shader => {
  shader.vertexShader='varying float vLine;\n'+shader.vertexShader.replace('#include <morphtarget_vertex>',`
    #include <morphtarget_vertex>
    float cheek=smoothstep(31.,63.,abs(position.x));
    float jaw=1.-smoothstep(-37.,-18.,position.y);
    float neck=smoothstep(0.,35.,position.z);
    float edge=max(cheek,jaw) * mix(.53,1.,neck);
    vLine=edge;
    transformed+=normalize(normal)*edge*1.04;
  `)
  shader.fragmentShader='varying float vLine;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
    '#include <clipping_planes_fragment>\nif(vLine<.16)discard;')
}
export function traceFace(skin,enabled) {
  let line=skin.children.find(o=>o.name==='Ink contour')
  if(!enabled){
    line?.removeFromParent()
    return
  }
  if(!line){
    line=new T.Mesh(skin.geometry,contour)
    line.name='Ink contour'
    skin.add(line)
  }
  line.geometry=skin.geometry
  line.morphTargetInfluences=skin.morphTargetInfluences
}

// Work on rest coordinates so that the painted crease, blush and lip edges
// move with the actual skin through a blink, smile or sculpt. Keep real
// lighting and cast shadows, but simplify the half-tones like the drawing.
function brush(mat, source, index, attributes, shade, mouth) {
  const base = source.geometry.attributes.position
  const rest = base.clone()
  for(let i=0;i<rest.count;i++)rest.setY(i,rest.getY(i)-47)
  source.geometry.setAttribute('drawing',rest)
  const {tip,seam}=heads[index]
  mat.onBeforeCompile = shader => {
    if(mouth)shader.uniforms.mouth={value:new T.Vector4(...mouth)}
    shader.uniforms.lids={value:new T.Vector4(...lids[index])}
    shader.uniforms.features={value:new T.Vector4(tip,seam,index>=2?1:0,index)}
    shader.vertexShader='attribute vec3 drawing; varying vec3 vInk; varying vec2 vSight;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nvInk=drawing; vSight=vec2(modelViewMatrix[0].z,modelViewMatrix[1].z)/length(modelViewMatrix[2].xyz);')
    shader.fragmentShader=`
      varying vec3 vInk;
      varying vec2 vSight;
      uniform vec4 lids;
      uniform vec4 features;
      float band(float d,float outer){
        return 1.-smoothstep(0.,outer,abs(d));
      }
      float oval(vec2 xy,vec2 radii){
        vec2 t=xy/radii;
        return 1.-smoothstep(0.,1.,dot(t,t));
      }
      ${attributes}
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=vec2(abs(vInk.x),vInk.y);
      vec2 q=p-vec2(lids.x,0.);
      float female=features.z;
      ${shade}
      #include <opaque_fragment>
    `)
  }
  // Skin colours are cloned when tinted; keep distinct shader cache entries.
  mat.customProgramCacheKey=()=> 'ink-'+source.name
  return mat
}

// Mouth width, lip line in the resting pose, corner rise and pigment.
// Two students share an eye mesh but have different smiles and proportions.
const mouths = [
  [24.5,-64.6,1.53,.34], [22.3,-56.1,2.20,.88], [23.7,-64.6,.74,.55],
  [23.8,-54.9,2.65,.93], [26.9,-65.3,1.57,.54], [21.4,-56.7,1.87,.95],
]

function portraitSkin(part, index, tone, id) {
  const mat=new T.MeshStandardMaterial({color:tone,roughness:.97})
  return brush(mat,part,index,'uniform vec4 mouth;',`
    float face=smoothstep(42.,76.,vInk.z);
    float cheek=face*oval(p-vec2(40.,-15.),vec2(31.,21.));
    float temple=smoothstep(43.,72.,p.x);
    float ear=smoothstep(60.,76.,p.x)*oval(p-vec2(76.,-9.),vec2(29.,46.));
    float inset=dot(normal,geometryViewDir);
    vec3 light=outgoingLight/max(diffuseColor.rgb,vec3(.01));
    float brightness=dot(light,vec3(.31,.56,.13));
    // Preserve the time of day, bounce colour, the fringe's cast shadow and
    // three planes of the head. Let the paper colour carry the mid-tones.
    float level=smoothstep(.12,.8,brightness);
    float shade=1.-smoothstep(.14,.46,brightness);
    float angle=dot(normal,normalize(vec3(.52,.54,.7)));
    float plane=(1.-smoothstep(-.24,.07,angle))*(1.-.91*face);
    float chin=(1.-smoothstep(-.76,-.43,normal.y))*(1.-smoothstep(-91.,-54.,p.y));
    vec3 base=pow(diffuseColor.rgb,vec3(.82,.77,.77))*vec3(1.30,1.012,.924);
    vec3 colour=base*(vec3(1.,.968,.949)-vec3(.09,.16,.19)*temple);
    colour*=1.-vec3(.155,.221,.25)*max(plane,chin);
    colour*=1.-vec3(.165,.26,.285)*shade*(1.-face*.79);
    colour*=1.-vec3(.039,.074,.103)*(1.-smoothstep(-.18,.22,angle))*face;
    colour*=1.-vec3(.187,.29,.35)*ear*(1.-smoothstep(.21,.67,angle));
    colour*=1.-vec3(.13,.21,.29)*face*smoothstep(18.,58.,p.y);
    colour*=1.+vec3(.064,-.275,-.225)*(cheek*(.71+.32*female)+ear);
    colour+=vec3(.049,.029,.02)*face*oval(p-vec2(0.,-16.),vec2(33.,30.));
    colour+=vec3(.07,.038,.026)*face*oval(p-vec2(38.,-11.),vec2(18.,6.));
    float silhouette=(1.-smoothstep(.035,.225,inset))*(1.-smoothstep(38.,78.,vInk.z));
    colour=mix(colour,vec3(.133,.047,.033),.9*silhouette);
    // Upper lid in two strokes: a tapered dark wedge over the lash roots,
    // then a finer folded line. The outer corner follows the lifted canthus.
    float u=q.x/lids.w;
    float outer=smoothstep(-.85,.91,u);
    float arc=lids.y-(3.64+.29*female)*u*u+.52*u;
    float lower=lids.z+.47*u+2.55*pow(abs(u),2.7);
    float taper=smoothstep(-1.15,-.76,u)*(1.-smoothstep(.86,1.18,u))*face;
    float wide=(1.19+.92*outer+.74*female)*taper;
    float lash=1.-smoothstep(wide*.5,wide+.49,abs(q.y-arc-.66));
    float crease=band(q.y-arc-3.52,.98)*taper;
    float lowerRim=band(q.y-lower+.21,.89)*taper;
    float socket=face*oval(q-vec2(1.,3.72),vec2(21.,11.));
    colour*=1.-vec3(.13,.294,.31)*socket;
    colour*=1.-vec3(.089,.206,.185)*face*oval(q+vec2(0.,4.),vec2(20.,6.3));
    colour*=1.-vec3(.46,.61,.59)*(crease*.86+lowerRim*(.32+.6*outer));
    colour=mix(colour,vec3(.037,.016,.013),lash*min(1.,taper*2.));
    colour+=vec3(.133,.082,.061)*taper*band(q.y-lower+1.46,1.43);
    colour*=1.-vec3(.118,.198,.193)*band(q.y-lower+3.04,.92)*taper;
    float flick=smoothstep(.56,.89,u)*(1.-smoothstep(.97,1.34,u));
    float flickLine=q.y-.22-3.94*(u-1.);
    colour=mix(colour,vec3(.024,.012,.012),face*flick*band(flickLine,2.35-.87*u));
    // Nose bridge and two small nostril accents; most of the wing is lit.
    float tip=features.x;
    vec2 n=p-vec2(0.,tip);
    float nose=face*oval(n,vec2(16.,13.));
    float side=smoothstep(-3.,4.,vInk.x);
    float bridge=face*oval(n-vec2(4.4,10.),vec2(6.,21.));
    float under=face*oval(n-vec2(0.,-4.),vec2(11.,5.));
    float nostril=face*oval(n-vec2(mix(8.25,7.,female),-5.45+.12*p.x),vec2(3.46,1.37));
    float ridge=face*oval(n-vec2(1.,8.),vec2(2.24,16.));
    colour*=1.+vec3(.017,-.145,-.153)*(nose+.82*under);
    colour*=1.-vec3(.162,.315,.321)*bridge*mix(1.-side,side,smoothstep(-.11,.11,vSight.x));
    float bridgeSide=smoothstep(.08,.45,abs(vSight.x));
    float ridgeLine=band(n.x+.084*n.y-5.,1.32)*band(n.y-8.,16.);
    float bridgeEdge=smoothstep(-.03,.16,sign(vInk.x)*vSight.x);
    colour*=1.-vec3(.46,.54,.6)*ridgeLine*face*bridgeSide*bridgeEdge;
    colour=mix(colour,vec3(.106,.033,.025),nostril*.82);
    colour+=vec3(.11,.083,.075)*(ridge+face*oval(n-vec2(1.,1.),vec2(3.7,2.4)));
    // The crease is a single continuous curve over the folded neutral lip.
    // Pigment fades at the edges. Preserve a small catchlight, even in shade.
    float a=p.x/mouth.x;
    float arch=mouth.z*a*a+.18*band(p.x-5.8,6.8)+.44*band(p.x,5.4);
    float d=p.y-mouth.y-arch;
    float span=1.-smoothstep(.81,1.065,a);
    float border=(1.-smoothstep(.38,1.1,a*a))*face;
    float cupid=.61*band(p.x-5.,6.4);
    float red=mouth.w;
    float h=d>0.?3.08+1.05*red+cupid:5.31+1.31*red;
    float lip=face*(1.-smoothstep(.49,1.18,a*a+d*d/(h*h)));
    vec3 rouge=base*mix(vec3(.75,.40,.359),vec3(.97,.255,.207),red);
    colour=mix(colour,rouge*(.87+.32*smoothstep(.22,2.4,-d)),lip);
    colour+=vec3(.232,.153,.126)*lip*band(p.x-4.,6.)*band(d+3.64,1.04);
    colour*=1.-vec3(.046,.104,.096)*face*oval(p-vec2(0.,mouth.y-10.5),vec2(11.,3.1));
    float pen=band(d,1.21+.36*a)*span;
    vec3 ink=vec3(.099,.025,.018);
    if(features.w==3.){
      float apex=1.-min(1.,a*a);
      float top=2.08*apex+.24*band(p.x,7.6);
      float bottom=-3.56*apex;
      float grin=smoothstep(bottom-.6,bottom+.35,d)*(1.-smoothstep(top-.53,top+.51,d));
      colour=mix(colour,base*vec3(.89,.239,.201),border*(1.-smoothstep(1.44,4.12,abs(d-bottom+1.1))));
      colour=mix(colour,vec3(.98,.886,.738)*(.68+.32*smoothstep(.25,2.6,top-d)),face*grin*span);
      pen=span*max(band(d-top,1.51),.37*band(d-bottom,1.19));
    }
    float corner=oval(vec2(p.x-mouth.x*.953,d-.14),vec2(2.04,1.58));
    colour=mix(colour,ink,face*min(1.,pen*1.20+corner));
    float grain=fract(52.982*fract(dot(vInk.xy,vec2(.06711056,.00583715))));
    colour*=.988+.024*grain;
    vec3 tint=clamp(light/max(.23,brightness),vec3(.37),vec3(1.7));
    colour*=mix(vec3(1.),tint,.26);
    colour*=.25+.62*smoothstep(.02,.50,brightness)+.16*level;
    outgoingLight=mix(colour,min(outgoingLight,base*1.17),.055+.12*(1.-face));
    if (vInk.z>39. && vInk.z<85. && abs(p.y-features.y)<7. && p.x<20.) {
      vec3 lining=features.w==3.?vec3(.84,.715,.61):vec3(.113,.036,.029);
      outgoingLight=lining*(.34+.58*level);
    }
  `,mouths[id])
}

function iris(part,index) {
  return brush(new T.MeshStandardMaterial({roughness:.89}),part,index,'',`
    float x = vInk.x < 0. ? -q.x : q.x;
    vec2 eye=vec2(x+sign(vInk.x)*.59,q.y-mix(-.03,.26,female));
    eye-=vec2(8.4,6.)*vSight*(1.-smoothstep(.36,.73,length(vSight)));
    vec2 local=eye/vec2(5.23+.54*female,5.43+.54*female);
    float r=length(local);
    float height=clamp(.43-.65*local.y,0.,1.);
    vec3 sclera=vec3(.745,.606,.543)*(.86+.14*height);
    sclera*=.7+.3*(1.-smoothstep(5.,12.5,abs(eye.x)));
    vec3 amber=mix(vec3(.027,.012,.008),vec3(.181,.084,.048),height);
    vec3 brown=mix(amber,vec3(.024,.01,.011),smoothstep(.75,.97,r));
    brown=mix(vec3(.008,.003,.002),brown,smoothstep(.42,.53,r));
    brown+=vec3(.13,.073,.025)*band(r-.66,.17)*height*height;
    vec3 eyeColour=mix(brown,sclera,smoothstep(.96,1.035,r));
    eyeColour*=.31+.69*(1.-smoothstep(.11,.68,local.y));
    float edge=lids.y-3.93*(q.x/lids.w)*(q.x/lids.w)+.045*q.x;
    eyeColour=mix(eyeColour,vec3(.026,.012,.008),smoothstep(edge-1.48,edge+.26,q.y));
    float glint=oval(local-vec2(-.36,.084),vec2(.17,.175));
    glint+=.38*oval(local-vec2(.45,-.35),vec2(.134));
    float roomLight=clamp(dot(outgoingLight,vec3(.28,.54,.18))*1.4,.34,1.);
    outgoingLight=eyeColour*roomLight+vec3(1.32,1.25,1.19)*glint;
  `)
}

export function illustratedPart(part, index, tone, id) {
  if (part.name==='Skin') return {...part,material:portraitSkin(part,index,tone,id)}
  const copy={...part,geometry:part.geometry.clone()}
  if(part.name==='Eyes') copy.material=iris(copy,index)
  else {
    const brows=part.name==='Brows'
    copy.material=part.material.clone()
    copy.material.color.set(brows?'#3b2c2b':'#271d1d')
    copy.material.alphaTest=.05
    const pos=copy.geometry.attributes.position
    if (brows) for (let i=0;i<pos.count;i++) {
      const x=Math.abs(pos.getX(i)), y=pos.getY(i)
      const arch=1-T.MathUtils.smoothstep(Math.abs(x-33),3,23)
      const centre=47+[10,10.2,12.5,10][index]+2.1*arch
      pos.setY(i, centre + (y-centre)*(index<2?.94:.97))
    }
    copy.material.onBeforeCompile = shader => {
      shader.vertexShader='varying vec2 vStroke;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nvStroke=vec2(abs(position.x),position.y);')
      shader.fragmentShader='varying vec2 vStroke;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',
        (brows ? 'diffuseColor.a = smoothstep(.053,.57,diffuseColor.a)*(.08+.92*smoothstep(8.,17.,vStroke.x));'
               : 'diffuseColor.a *= (.092+.83*smoothstep(45.8,50.,vStroke.y));')+
        '\n#include <alphatest_fragment>').replace('#include <opaque_fragment>',
          'outgoingLight=outgoingLight*.23+vec3(.046,.025,.021);\n#include <opaque_fragment>')
    }
    copy.material.customProgramCacheKey=()=>brows?'ink-brow':'ink-lash'
  }
  return copy
}
