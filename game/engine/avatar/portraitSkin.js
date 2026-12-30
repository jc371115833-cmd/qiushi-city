import * as T from 'three'
import { heads } from '../../platform/identity.ts'

// Landmarks in each 512 px tile of the six fictional skin studies. The
// cornea, lashes, inner mouth, ears and back of the skull use their own
// surfaces. Only the skin itself receives this second set of UVs.
const landmarks = [
  // midline, eye centre, outer radius, upper & lower lid, brow, nostril, lip, half smile, pigment
  [262,79,189,42,12,12,43,313,380,68,0xc99680],
  [263,79,201,40,16,14,48,326,388,69,0xddaa99],
  [263,78,191,42,12,12,45,313,377,70,0xd7a085],
  [262,80,221,42,16,14,51,340,397,74,0xe2aa95],
  [262,79,198,41,12,11,46,322,391,67,0xcc987f],
  [263,83,209,42,14,13,53,339,401,67,0xe0ac99],
]
// Aperture of the source neutral head before any slider displacements.
// The lip seam is measured through the gap in the neutral mesh.
const apertures = [
  [31.1, 11.9, 2.58, 4.7, -65, 22.4, 2.9],
  [32.5, 12.2, 2.48, 5.2, -66.5, 23.8, 1.8],
  [28.4, 11.6, 3.72, 4.5, -56.9, 20.5, 2.6],
  [29.2, 11.8, 3.73, 4.2, -54.8, 21.4, 3.75],
]
const { smoothstep, lerp, clamp } = T.MathUtils
const band = (x,a,b) => 1-smoothstep(Math.abs(x),a,b)

// Project in neutral head space once. Texture coordinates are attached to
// vertices, so editing either lip or blinking carries its pigment along.
function mapSkin(geometry, id, base) {
  const p = geometry.attributes.skinRest
  const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2)
  const [cx, ex, ey, radius, top, bottom, arch, nose, lips, width] = landmarks[id]
  const [eye, span, up, low, seam, reach, rise] = apertures[base]
  const nostril = heads[base].tip - 4.4
  for (let i=0;i<p.count;i++) {
    const x=p.getX(i), a=Math.abs(x), y=p.getY(i)
    const side=Math.sign(x), u=(a-eye)/span, t=a/reach
    const eyeZone=band(y,15,34)*band(u,1.32,2.15)
    const mouth=band(y-seam,6,19)*band(t,1.18,1.85)
    const wing=band(y-nostril,4,17)*band(a,13,26)
    let dx=lerp(a*2.63, ex+u*radius,eyeZone)
    dx=lerp(dx,a*(base<2?3.32:3.19),wing)
    dx=lerp(dx,t*width,mouth)
    let dy=y>0 ? ey-y*3.12 : y>=nostril ? lerp(ey,nose,y/nostril) :
      y>seam ? lerp(nose,lips,(y-nostril)/(seam-nostril)) : lips-(y-seam)*2.84
    if(eyeZone>0) {
      const q=clamp(u,-1,1)
      const arc=up-(up+3.65)*q*q*.57+.62*q
      const water=-low+.43*q+2.36*q*q
      const lidY=ey-top+(top+1.3)*q*q-2*q
      const lowerY=ey+bottom+1.8-(bottom-2)*q*q-2*q
      const v=y>arc?lidY-(y-arc)*((arch-top)/11.8):
        y<water?lowerY+(water-y)*2.84:lerp(lowerY,lidY,(y-water)/Math.max(.2,arc-water))
      dy=lerp(dy,v,eyeZone*band(u,1,1.54)*band(y,4.1,11.4))
    }
    // Keep the Cupid's bow centred even on a curved smile.
    const lipY=seam+rise*t*t
    const seamY=lips-7.8*t*t-.9*Math.sin(5*t)
    dy=lerp(dy,seamY-(y-lipY)*(y>=lipY?3.05:3.46),mouth)
    uv.setXY(i, ((id%3)*512+clamp(cx+side*dx,22,492))/1536,
      1-(Math.floor(id/3)*512+clamp(dy,8,501))/1024)
  }
  geometry.setAttribute('studyUv',uv)
}

export function portraitSkin(part, id, base, tone, atlas, natural=false) {
  const { geometry }=part
  mapSkin(geometry,id,base)
  const material=new T.MeshStandardMaterial({
    color:tone,map:part.material.map,roughness:.57,
    normalMap:part.material.normalMap,normalScale:new T.Vector2(.16,.16),
  })
  const neutral=new T.Color(landmarks[id][10])
  material.onBeforeCompile=shader=>{
    shader.uniforms.studies={value:atlas}
    shader.uniforms.softPortrait={value:natural?1:0}
    shader.uniforms.pigment={value:neutral}
    shader.uniforms.seam={value:apertures[base][4]}
    shader.vertexShader=`
      attribute vec3 color;
      attribute vec3 skinRest;
      attribute vec2 studyUv;
      varying vec2 vStudy;
      varying vec4 vHead;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vStudy=studyUv;
      vHead=vec4(skinRest, color.r);
    `)
    shader.fragmentShader=`
      #define CAMPUS_SKIN
      uniform sampler2D studies;
      uniform float softPortrait;
      uniform vec3 pigment;
      uniform float seam;
      varying vec2 vStudy;
      varying vec4 vHead;
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 detail=texture2D(studies,vStudy).rgb;
      vec3 original=texture2D(map,vMapUv).rgb;
      float a=abs(vHead.x), y=vHead.y, z=vHead.z;
      float neck=(1.-smoothstep(-65.,-21.,y))*(1.-smoothstep(17.,55.,z));
      float face=smoothstep(37.,73.,z)*(1.-smoothstep(50.,65.,a))
          *(1.-smoothstep(31.,53.,y)) * smoothstep(seam-39.,seam-18.,y);
      vec3 side=mix(vec3(.76,.735,.73),original*vec3(1.04,1.53,1.93),.53);
      float temple=smoothstep(36.,66.,a);
      float lip=(1.-smoothstep(6.,11.,abs(y-seam)))*(1.-smoothstep(18.,25.,a));
      float under=(1.-smoothstep(5.,14.,abs(y+6.)))*(1.-smoothstep(11.,23.,abs(a-32.)));
      float brow=(1.-smoothstep(7.,14.,abs(y-13.)))*(1.-smoothstep(18.,27.,abs(a-31.)));
      vec3 albedo=detail/pigment*vec3(.721,.568,.537);
      albedo=mix(albedo,vec3(.72,.602,.57),.34*under*(1.-smoothstep(-5.,-3.9,y)));
      albedo=mix(albedo,sqrt(albedo*vec3(.408,.39,.375)),.23*brow);
      albedo*=1.+vec3(.04,-.055,-.032)*lip;
      float ear=smoothstep(65.,76.,a);
      side*=mix(vec3(.96,.888,.86),vec3(.93,.71,.73),ear);
      float corner=(1.-smoothstep(1.,5.,abs(a-19.)))*(1.-smoothstep(1.,4.,abs(y+2.)));
      albedo=mix(albedo,vec3(.59,.369,.335),.5*corner);
      albedo*=1.-vec3(.092,.128,.125)*temple;
      if(softPortrait>.5){
        // Reduce baked-in contrast on cheeks. Preserve the lashes, brow arches
        // and lip border while tinting thin skin around the nose and eyes.
        float blush=exp(-pow(abs(a-40.)/19.,2.)-pow(abs(y+20.)/14.,2.));
        float aperture=exp(-pow(abs(a-30.)/18.,2.)-pow(abs(y)/6.,2.));
        vec3 skin=vec3(.75,.678,.692);
        float keep=clamp(.36+.31*brow+.49*lip+.27*aperture+.17*(1.-smoothstep(9.,17.,a)),0.,1.);
        albedo=mix(skin,albedo,keep);
        albedo*=1.+vec3(.04,-.081,-.038)*(blush+under*.66);
        albedo*=mix(vec3(1.025,1.05,1.16),vec3(.91,.93,.96),lip);
        albedo=mix(albedo,vec3(.594,.309,.292),lip*(seam < -60. ? .32 : .21));
        albedo*=mix(vec3(1.),vec3(.73,.61,.67),.21*lip);
        float waterline=exp(-pow(abs(y+4.)/2.3,2.)-pow(abs(a-32.)/14.,4.));
        albedo*=1.-vec3(.10,.16,.12)*waterline;
        side=mix(side,vec3(.675,.591,.609),.27+.36*smoothstep(42.,86.,-y));
        side*=vec3(1.02,1.04,1.14);
        side*=1.+ear*vec3(.12,-.08,-.03);
      }
      diffuseColor.rgb*=mix(mix(side,albedo,face),vec3(.56),neck);
      if(vHead.w<.1) diffuseColor.rgb=vec3(.027,.004,.003);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      float sheen=(1.-smoothstep(8.,19.,a))*(1.-smoothstep(29.,50.,abs(y+12.)));
      roughnessFactor=.58-.15*lip-.089*sheen+.09*neck;
    `).replace('#include <opaque_fragment>',`
      // The scan supplies the local occlusion. Give indirect light a warm
      // wrap on the cheek and nose and preserve the changing time of day.
      float rim=1.-saturate(dot(normal,geometryViewDir));
      vec3 light=outgoingLight/max(diffuseColor.rgb,vec3(.022));
      float value=dot(light,vec3(.25,.62,.13));
      vec3 soft=diffuseColor.rgb*(.25+.73*sqrt(max(.0,value)))*clamp(light/max(.06,value),vec3(.68),vec3(1.38));
      outgoingLight=mix(outgoingLight,soft,.66*face*smoothstep(.012,.3,value));
      outgoingLight+=reflectedLight.indirectDiffuse*rim*rim*vec3(.22,.084,.065);
      if(softPortrait>.5){
        // Keep the dappled light on the hair and temples out of the nose
        // and mouth. Soften the cool rim along the underside of the jaw.
        outgoingLight=mix(outgoingLight,soft,(.47-.25*face)*smoothstep(.015,.48,value));
        float occlusion=1.-smoothstep(1.,3.,abs(y-seam+.6-.004*a*a));
        outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(.4,.29,.28),.46*lip*occlusion);
        outgoingLight*=mix(vec3(1.),vec3(.78,.76,.76),smoothstep(50.,95.,-y)*(1.-smoothstep(18.,79.,z)));
        outgoingLight*=vec3(.912,.95,.96)*(1.-.031*lip);
        outgoingLight+=diffuseColor.rgb*rim*rim*vec3(.070,.046,.043)*smoothstep(.05,.42,value);
      }
      #include <opaque_fragment>
    `)
  }
  return {...part,material}
}

// Use the actual cornea and UVs of the two eyeballs. The gaze follows a
// nearby camera within a small cone, then returns to the neutral eye axis.
export function portraitEyes(part, base, natural=false) {
  const material=new T.MeshStandardMaterial({map:part.material.map,roughness:.36})
  const [eye,span,up]=apertures[base]
  material.onBeforeCompile=shader=>{
    shader.uniforms.luminous={value:natural?1:0}
    shader.uniforms.lids={value:new T.Vector3(eye,span,up)}
    shader.vertexShader=`
      varying vec2 vGaze;
      varying vec2 vRest;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vGaze=vec2(modelViewMatrix[0].z,modelViewMatrix[1].z)/length(modelViewMatrix[2].xyz);
      vRest=vec2(position.x,position.y-47.);
    `)
    shader.fragmentShader=`
      varying vec2 vGaze;
      varying vec2 vRest;
      uniform vec3 lids;
      uniform float luminous;
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 centre=vMapUv.x<.5?vec2(.291,.292):vec2(.705,.702);
      vec2 gaze=vGaze*(1.-smoothstep(.34,.69,length(vGaze)));
      vec2 st=(vMapUv-centre)*.972-gaze*vec2(.112,.098);
      st.y+=.007;
      st.x+=.002*sign(vRest.x);
      st*=mix(1.,.921,luminous);
      float r=length(st);
      vec3 textureIris=texture2D(map,centre+st).rgb;
      float v=clamp(.5-5.*st.y,0.,1.);
      float iris=1.-smoothstep(.096,.116,r);
      float ring=smoothstep(.044,.061,r)*(1.-smoothstep(.078,.103,r));
      vec3 tint=textureIris*vec3(.52,.68,.83);
      tint+=ring*vec3(.061,.036,.018)*v;
      tint+=luminous*ring*vec3(.134,.071,.061)*v;
      tint=mix(vec3(.006,.003,.004),tint,smoothstep(.043,.055,r));
      float u=(abs(vRest.x)-lids.x)/lids.y;
      float tear=1.-smoothstep(-1.24,-.59,u);
      float arch=lids.z-3.56*u*u+.66*u;
      float edge=1.-smoothstep(.0,3.,arch-vRest.y);
      vec3 white=mix(vec3(.584,.496,.468),vec3(.47,.185,.143),tear);
      white*=1.-.46*smoothstep(.38,1.,abs(u));
      diffuseColor.rgb=mix(white,tint,iris)*(.64+.36*v)*(1.-.61*edge);
    `).replace('#include <opaque_fragment>',`
      vec2 lightUV=(st-vec2(-.035,.023))/vec2(.018,.016);
      float light=1.-smoothstep(.22,1.17,length(lightUV));
      light+=.18*(1.-smoothstep(.002,.012,length(st-vec2(.049,-.034))));
      light+=luminous*(.47*(1.-smoothstep(.003,.013,length(st-vec2(-.008,.054))))+.16*ring*v*v);
      outgoingLight=outgoingLight*.83+vec3(1.28,1.29,1.37)*light*(1.-.75*edge);
      outgoingLight+=luminous*iris*vec3(.28,.205,.16)*(.34+.42*ring)*v*(1.-.7*edge);
      #include <opaque_fragment>
    `)
  }
  return {...part,material}
}
