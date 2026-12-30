import * as T from 'three'

// Registration points in the 1774 x 887 painting. The line of each lid
// travels from the inner corner towards the temple, not along a flat UV row.
const guides = [
  {
    centre:452, iris:155, radius:77, eye:31.1, span:10.96,
    top:[354,333,320,313,311,311,313,315,316],
    bottom:[355,350,350,351,351,349,342,332,316],
    tip:-38.5, wing:555, lips:656, width:121, seam:-65, rise:2.9, reach:22.4,
  },
  {
    centre:1335, iris:157, radius:78, eye:28.3, span:10.95,
    top:[395,373,355,345,341,342,347,356,369],
    bottom:[395,392,392,393,394,394,389,383,369],
    tip:-33, wing:574, lips:668, width:104, seam:-56.9, rise:2.6, reach:20.5,
  },
]
const { smoothstep, lerp, clamp }=T.MathUtils
const band=(d,a,b)=>1-smoothstep(Math.abs(d),a,b)
function curve(row,u){
  const x=clamp(4*u+4,0,8)
  const i=Math.min(Math.floor(x),7)
  return lerp(row[i],row[i+1],x-i)
}

// Work on the original coordinates, before the sculpt, facial expressions
// and individual slider offsets. Only pigment is taken from the painting.
// Eyes, ears, mouth cavity, lashes and contour are separate 3D surfaces.
function paint(geometry,id){
  const p=geometry.attributes.skinRest
  const uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
  const g=guides[id]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),a=Math.abs(x),y=p.getY(i)
    const u=(a-g.eye)/g.span, t=a/g.reach
    const eyeZone=band(u,1.18,2.15)*band(y,5,17)
    const nose=band(y-g.tip,6,20)*band(a,13,25)
    const lip=band(y-g.seam,8,18)*band(t,1.16,1.87)
    const zero=id?367:329
    let dx=a*(id?5.52:5.02)
    let dy=y>0?zero-y*(id?6.4:5.24):y>=g.tip?lerp(zero,g.wing,y/g.tip):
      y>g.seam?lerp(g.wing,g.lips,(y-g.tip)/(g.seam-g.tip)):g.lips-(y-g.seam)*5.5
    if(eyeZone>0){
      const q=clamp(u,-1,1)
      const upper=(id?3.6:2.53)-(id?4.23:3.91)*q*q+1.36*q
      const lower=(id?-4.46:-4.76)+.76*q+2.44*q*q+1.51*q*q*q
      const top=curve(g.top,u), bottom=curve(g.bottom,u)
      const row=y>upper?top-(y-upper)*(id?7.25:5.2):
        y<lower?bottom+(lower-y)*5.45:lerp(bottom,top,(y-lower)/Math.max(.3,upper-lower))
      dy=lerp(dy,row,eyeZone)
      dx=lerp(dx,g.iris+g.radius*u,eyeZone)
    }
    dx=lerp(dx,a*(id?5.55:5.2),nose)
    // The lip corners lift with the actual mesh as the student smiles.
    const v=y-g.seam-g.rise*t*t
    dy=lerp(dy,g.lips-15*t*t-1.8*Math.sin(5*t)-v*(v>0?5.98:5.8),lip)
    dx=lerp(dx,t*g.width,lip)
    const centre=lerp(g.centre,id?1340:458,Math.max(nose,lip))
    uv.setXY(i,(centre+Math.sign(x)*Math.min(dx,322))/1774,1-clamp(dy,40,817)/887)
  }
  geometry.setAttribute('pigmentUv',uv)
}

export function dawnSkin(part,id,tone,map){
  paint(part.geometry,id)
  const material=new T.MeshStandardMaterial({color:tone,roughness:.94,toneMapped:false})
  material.onBeforeCompile=shader=>{
    shader.uniforms.painting={value:map}
    shader.uniforms.features={value:new T.Vector3(id,guides[id].seam,guides[id].tip)}
    shader.vertexShader=`
      attribute vec3 color;
      attribute vec3 skinRest;
      attribute vec2 pigmentUv;
      varying vec4 vRest;
      varying vec2 vPigment;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vRest=vec4(skinRest,color.x);
      vPigment=pigmentUv;
    `)
    shader.fragmentShader=`
      varying vec2 vPigment;
      varying vec4 vRest;
      uniform sampler2D painting;
      uniform vec3 features;
      float inkBell(vec2 t) {return exp(-dot(t,t));}
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float a=abs(vRest.x),y=vRest.y,z=vRest.z;
      vec3 light=outgoingLight/max(diffuseColor.rgb,vec3(.012));
      float energy=dot(light,vec3(.25,.63,.12));
      vec3 tint=clamp(light/max(.15,energy),vec3(.51),vec3(1.54));
      // Restrict projection to the face. No duplicate eyes on the back of
      // the head and no hairline, painted neck or jaw on the side planes.
      float face=smoothstep(34.,69.,z)*(1.-smoothstep(48.,58.,a))*
        (1.-smoothstep(29.,42.,y))*smoothstep(features.y-24.,features.y-13.,y);
      float jaw=smoothstep(13.,54.,-y);
      face*=1.-smoothstep(44.-24.*jaw,56.-23.*jaw,a)*smoothstep(7.,33.,-y);
      face*=1.-smoothstep(45.,54.,a)*smoothstep(0.,9.,-y);
      float ear=smoothstep(64.,74.,a);
      float temple=smoothstep(37.,69.,a);
      vec3 base=mix(vec3(.949,.658,.518),vec3(.981,.707,.61),features.x);
      vec3 detail=texture2D(painting,vPigment).rgb;
      float underEye=inkBell(vec2((a-32.)/25.,(y+12.)/9.))*smoothstep(4.,7.,-y);
      float bridge=inkBell(vec2(a/19.,(y-features.z)/17.));
      float brow=inkBell(vec2((a-32.)/29.,(y-15.)/7.));
      detail*=1.-smoothstep(.0,.71,.64-detail.g)*brow*.42*features.x;
      // Preserve fine lash strokes but soften the deep shadow directly
      // below the lower lid on a brightly illuminated face.
      float eyeShade=inkBell(vec2((a-31.)/19.,(y+5.)/3.));
      float noseShade=inkBell(vec2(a/11.,(y-features.z-3.)/7.));
      vec3 paint=mix(base,detail,face*(1.-.54*underEye-.26*bridge-.14*eyeShade));
      paint*=1.+vec3(.111,.03,.008)*face*noseShade;
      vec3 skin=diffuseColor.rgb/vec3(.913,.624,.468);
      float nearEdge=1.-smoothstep(.025,.51,dot(geometryViewDir,normal));
      // Soften shading on the central planes. Keep the bridge and shadow
      // below the jaw legible while turning through grazing angles.
      float slope=dot(normal,normalize(vec3(.47,.64,.60)));
      float plane=1.-smoothstep(-.25,.27,slope);
      float cheek=inkBell(vec2((a-39.)/25.,(y+14.)/13.))*smoothstep(49.,78.,z);
      float chin=(1.-smoothstep(-.76,-.22,normal.y))*(1.-smoothstep(-86.,-53.,y));
      float occlusion=max(chin,plane*(1.-.81*face));
      float fringe=smoothstep(20.,56.,y)*smoothstep(26.,69.,z);
      paint*=1.-vec3(.12,.213,.25)*(.6*temple+.9*fringe+ear);
      paint*=1.-vec3(.181,.271,.30)*occlusion;
      paint*=1.+vec3(.036,-.107,-.072)*cheek;
      paint+=vec3(.043,.023,.016)*nearEdge*smoothstep(.2,.63,slope);
      float level=.24+.62*smoothstep(.026,.45,energy)+.158*smoothstep(.16,.86,energy);
      float shading=1.-smoothstep(.16,.50,energy);
      paint*=1.-vec3(.113,.21,.23)*shading*(1.-.69*face);
      outgoingLight=paint*skin*level*mix(vec3(1.),tint,.38);
      if(vRest.w<.1)outgoingLight=vec3(.088,.012,.017)*level;
      #include <opaque_fragment>
    `)
  }
  return {...part,material}
}

// The painted eyelids frame two real eyeballs. A narrow dark limbus, fine
// radial fibres, a lower amber crescent and two moving corneal reflections
// stay sharp when the turntable camera moves in for a detail shot.
export function dawnEyes(part,id){
  const geometry=part.geometry.clone()
  const material=new T.MeshStandardMaterial({roughness:.71,toneMapped:false})
  const g=guides[id]
  geometry.setAttribute('cornea',geometry.attributes.position.clone())
  material.onBeforeCompile=shader=>{
    shader.uniforms.iris={value:new T.Vector3(g.eye,g.span,id)}
    shader.vertexShader=`
      attribute vec3 cornea;
      varying vec2 vEye;
      varying vec2 vLook;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vEye=cornea.xy-vec2(0.,47.);
      vLook=vec2(modelViewMatrix[0].z,modelViewMatrix[1].z)/length(modelViewMatrix[2].xyz);
    `)
    shader.fragmentShader=`
      varying vec2 vEye;
      varying vec2 vLook;
      uniform vec3 iris;
      float gleam(vec2 p,float r){return 1.-smoothstep(.53*r,r,length(p));}
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float side=sign(vEye.x);
      float u=(abs(vEye.x)-iris.x)/iris.y;
      float f=iris.z;
      vec2 gaze=vLook*(1.-smoothstep(.32,.87,length(vLook)));
      vec2 q=vec2((u*iris.y+.88)*side,vEye.y+.42);
      vec2 p=(q-gaze*vec2(7.,5.))/mix(vec2(5.74,5.98),vec2(6.55,6.03),f);
      float r=length(p);
      float a=atan(p.y,p.x);
      float h=clamp(.52-.68*p.y,0.,1.);
      float fibre=.07*sin(39.*a+.6*sin(r*6.))+.11*sin(89.*a+2.*r)+.046*cos(126.*a);
      vec3 gold=mix(vec3(.381,.149,.047),vec3(.426,.193,.104),f);
      vec3 body=mix(vec3(.029,.01,.011),gold,h*h*(.77+fibre));
      float ring=smoothstep(.39,.53,r)*(1.-smoothstep(.55,.89,r));
      body+=gold*ring*h*(.47+.21*sin(a*17.));
      body=mix(body,vec3(.058,.018,.014),smoothstep(.71,1.,r));
      body=mix(vec3(.016,.005,.007),body,smoothstep(.42,.53,r));
      vec3 white=vec3(.95,.839,.785)*(1.-.41*smoothstep(.36,1.,abs(u)));
      vec3 colour=mix(body,white,smoothstep(.96,1.035,r));
      float lid=mix(2.6,3.68,f)-4.*u*u+1.24*u;
      colour*=.35+.65*smoothstep(.05,3.43,lid-vEye.y);
      colour=mix(colour,vec3(.035,.01,.009),smoothstep(lid-.62,lid+.28,vEye.y));
      vec2 st=p+gaze*.55;
      float shine=gleam(st-vec2(-.255,.192),.181)+.56*gleam(st-vec2(-.464,.11),.061)
        +.74*gleam(st-vec2(.237,.303),.068)+.71*gleam(st-vec2(.278,-.679),.083);
      float light=smoothstep(.04,.72,dot(outgoingLight,vec3(.26,.6,.14)));
      outgoingLight=(colour+vec3(1.58,1.43,1.33)*shine)*(.37+.63*light);
      #include <opaque_fragment>
    `)
  }
  return {...part,geometry,material}
}
