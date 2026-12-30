import * as T from 'three'
import {physique} from '../avatar/physique'

// Metres above the foot origin. The boots must be seated before the first
// piece of the costume is hidden. The helmet closes at the opposite end.
export function assemblyHeight(fit:number){
  return -.06+2.08*T.MathUtils.clamp((fit-.262)/.556,0,1)
}

// Clone only for the player. NPCs and photo doubles can share both the
// original materials and skin textures. Preserve their shader hooks, and
// restore the very same materials on the first ordinary frame.
export function armorReveal(actor:T.Object3D){
  const line={value:0}
  // Let the boot lifts bring the pilot up to the collar once the feet are
  // covered. Keep the rig proportions and ground contact outside the suit.
  const profile=actor.userData.appearance
  const frame=physique(profile)
  const lift=profile?.hazumi ? .202 : T.MathUtils.clamp(.022-(frame?.legs??0)-(frame?.trunk??0),0,.19)
  const copies=new Map<T.Material,T.Material>()
  function mask(source:T.Material){
    const prev=copies.get(source)
    if(prev)return prev
    const material=source.clone()
    const key=source.customProgramCacheKey()
    material.customProgramCacheKey=()=>key+'-suit-reveal'
    material.onBeforeCompile=(shader,renderer)=>{
      source.onBeforeCompile(shader,renderer)
      shader.uniforms.suitLine=line
      shader.vertexShader='uniform float suitLine; varying float suitEdge;\n'+shader.vertexShader.replace(
        '#include <project_vertex>',`
        #include <project_vertex>
        suitEdge=(modelMatrix*vec4(transformed,1.)).y-suitLine;`)
      shader.fragmentShader='varying float suitEdge;\n'+shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        if(suitEdge<0.) discard;`).replace('#include <opaque_fragment>',`
        #include <opaque_fragment>
        gl_FragColor.rgb+=vec3(1.,.41,.052)*(1.-smoothstep(.0,.047,suitEdge));`)
    }
    copies.set(source,material)
    return material
  }
  const slots:{node:T.Mesh,normal:T.Material|T.Material[],masked:T.Material|T.Material[]}[]=[]
  actor.traverse(node=>{
    if(!(node instanceof T.Mesh))return
    const normal=node.material as T.Material|T.Material[]
    slots.push({node,normal,masked:Array.isArray(normal)?normal.map(mask):mask(normal)})
  })
  let applied=false
  function update(fit:number,ground:number){
    line.value=ground+assemblyHeight(fit)
    const needed=fit>.24&&fit<.83
    if(needed===applied)return
    for(const slot of slots)slot.node.material=needed?slot.masked:slot.normal
    applied=needed
  }
  return {
    update,
    lift:(fit:number)=>lift*T.MathUtils.smoothstep(fit,.315,.49),
    dispose(){
      update(0,0)
      for(const material of copies.values())material.dispose()
    }
  }
}
