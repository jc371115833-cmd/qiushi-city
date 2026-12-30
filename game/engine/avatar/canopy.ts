import {Mesh, MeshStandardMaterial, type Object3D} from 'three'

// Project the same sun pattern onto hair, skin and cloth after skinning.
// Keep shaders private to this rig. Photo poses and NPCs reuse base materials.
export function canopy(root:Object3D) {
  const density={value:0}
  const materials=new Map<MeshStandardMaterial,MeshStandardMaterial>()
  function lit(original:MeshStandardMaterial){
    if(!original.isMeshStandardMaterial)return original
    const prior=materials.get(original)
    if(prior)return prior
    const material=original.clone()
    materials.set(original,material)
    const key=original.customProgramCacheKey()
    material.customProgramCacheKey=()=>key+'-canopy'
    material.onBeforeCompile=(shader,renderer)=>{
      original.onBeforeCompile(shader,renderer)
      shader.uniforms.leafSun=density
      shader.vertexShader='varying vec3 leafPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        leafPoint=(modelMatrix*vec4(transformed,1.)).xyz;
      `)
      shader.fragmentShader=`
        uniform float leafSun;
        varying vec3 leafPoint;
        float branchSeed(vec2 v){
          vec3 p=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));
          p+=dot(p,p.yzx+33.33);
          return fract((p.x+p.y)*p.z);
        }
        float foliage(vec2 v){
          vec2 p=floor(v),f=fract(v);
          f=f*f*(3.-2.*f);
          return mix(mix(branchSeed(p),branchSeed(p+vec2(1.,0.)),f.x),
                     mix(branchSeed(p+vec2(0.,1.)),branchSeed(p+1.),f.x),f.y);
        }
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        if(leafSun>.001){
          vec2 coord=mat2(.86,.5,-.5,.86)*(leafPoint.xz-vec2(.61,-.56)*leafPoint.y);
          float leaves=foliage(coord*9.4+2.5)*.55+foliage(coord*20.)*.31+foliage(coord*47.)*.14;
          float gleam=smoothstep(.545,.695,leaves);
          float beam=saturate(dot(normal,normalize(vec3(.93,.62,-.17)))+.34);
          float halo=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.2);
          vec3 highlight=vec3(.87,.95,1.19)*(.025+gleam*1.68)*beam;
          #ifdef CAMPUS_HAIR
            float strand=pow(fibre.b,3.)*pow(beam,3.);
            highlight*=.10+.62*fibre.b*fibre.b;
            outgoingLight+=leafSun*strand*vec3(.53,.71,1.21)*(.21+2.39*gleam);
            halo*=.03+.22*fibre.b*fibre.b;
          #else
            outgoingLight*=mix(vec3(1.),vec3(.84,.86,.95),leafSun*(1.-gleam));
            #ifdef CAMPUS_SKIN
              halo*=.29*(1.-lip);
              highlight*=.53*(1.-lip);
            #endif
          #endif
          outgoingLight+=leafSun*((diffuseColor.rgb+.13)*highlight+halo*(.12+.59*gleam)*vec3(.77,.86,1.16));
        }
        #include <opaque_fragment>
      `)
    }
    return material
  }
  root.traverse(m=>{
    if(m instanceof Mesh)m.material=Array.isArray(m.material)?m.material.map(lit):lit(m.material)
  })
  return {density,dispose(){for(const m of materials.values())m.dispose()}}
}
