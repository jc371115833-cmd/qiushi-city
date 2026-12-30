import * as T from 'three'

import {NanoFit,pilotHiddenAt} from './nanoFit'
export {pilotHiddenAt}

// The light and detailed student rigs each use one skin for the torso,
// hands and trousers. Read their existing weights without changing shared
// geometry. Hazumi has individually named pieces, including rigid cuffs.
function limbWeight(node:T.Mesh){
  for(let part:T.Object3D|null=node;part;part=part.parent){
    if(part.name==='Daypack')return '-1.'
    if(/Sleeve|Cuff|^Hand[_.]/i.test(part.name))return '1.'
  }
  if(!(node instanceof T.SkinnedMesh))return '0.'
  const joints=new Set<T.Object3D>()
  const bones=node.skeleton.bones
  for(const bone of bones){
    if(/^(upperarm[_.]|Bip01_[RL]_UpperArm$)/i.test(bone.name))bone.traverse(joint=>joints.add(joint))
  }
  // Each arm occupies one contiguous range in both current skeletons.
  const ranges:string[]=[]
  for(let i=0;i<bones.length;i++){
    if(!joints.has(bones[i]))continue
    const first=i
    while(joints.has(bones[i+1]))i++
    ranges.push(`(step(${first}.,skinIndex)-step(${i+1}.,skinIndex))`)
  }
  const arms=ranges.length?`dot(skinWeight,${ranges.join('+')})`:'0.'
  const pack=bones.findIndex(bone=>bone.name==='Backpack')
  return pack<0?arms:`${arms}-dot(skinWeight,step(${pack}.,skinIndex)-step(${pack+1}.,skinIndex))`
}

// Clone only for the player. NPCs and photo doubles can share both the
// original materials and skin textures. Preserve their shader hooks, and
// restore the very same materials on the first ordinary frame.
export function armorReveal(actor:T.Object3D){
  const wave=new NanoFit()
  const copies=new Map<string,T.Material>()
  function mask(source:T.Material,arm:string){
    const id=source.uuid+arm
    const prev=copies.get(id)
    if(prev)return prev
    const material=source.clone()
    const key=source.customProgramCacheKey()
    material.customProgramCacheKey=()=>key+'-suit-reveal-'+arm
    material.onBeforeCompile=(shader,renderer)=>{
      source.onBeforeCompile(shader,renderer)
      wave.bind(shader)
      shader.vertexShader=shader.vertexShader.replace(
        '#include <project_vertex>',`
        #include <project_vertex>
        nanoPoint=vec4(nanoLocal(transformed),${arm});
        vec3 adjust=vec3(0.);
        // A hanging pack would otherwise be sliced open by the waist wave.
        // Draw it into the backplate before the turbines unfold.
        if(nanoPoint.w<-.18){
          vec3 fold=(vec3(0.,1.35,-.087)-nanoPoint.xyz)*smoothstep(.218,.342,nanoFit);
          nanoPoint.xyz+=fold;
          fold*=nanoScale;
          adjust.y+=fold.y;
          adjust.xz+=fold.x*vec2(nanoFacing.y,-nanoFacing.x)+fold.z*nanoFacing;
        }
        // Draw long locks in under the temple plates before the visor descends.
        float closeSides=smoothstep(.774,.854,nanoFit)*smoothstep(1.58,1.67,nanoPoint.y);
        float tuck=closeSides*(clamp(nanoPoint.x,-.098,.098)-nanoPoint.x);
        nanoPoint.x+=tuck;
        adjust.xz+=tuck*nanoScale.x*vec2(nanoFacing.y,-nanoFacing.x);
        // Outline passes project mvPosition again after applying ink bias.
        mvPosition+=viewMatrix*vec4(adjust,0.);
        gl_Position=projectionMatrix*mvPosition;`)
      shader.fragmentShader=shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        float nanoWait;
        {
        vec3 pilot=nanoPoint.xyz;
        float region=pilot.y<1.02?4.:0.;
        // At the neck keep only what fits inside the gasket. Hoodies,
        // straps and hair outside it are collected by the shoulders.
        if(pilot.y>1.60 && (pilot.y>1.643 || length(pilot.xz)<.074
          || (abs(pilot.x)<.082 && pilot.z>.035)))region=2.;
        else if(nanoPoint.w>.18)region=1.;
        float seam;
        // The visor is in front of the face. Project facial features onto
        // its closing edge rather than erasing cheeks and eyes separately.
        if(region==2. && pilot.z>-.012 && abs(pilot.x)<.102)pilot.z=.12;
        float front=nanoArrival(pilot,region,seam);
        if(region==2.)front+=.002;
        if(region==0. && pilot.y>1.16)front=min(front,.412);
        nanoWait=front-nanoFit;
        if(nanoWait<.001)discard;
        }`).replace('#include <opaque_fragment>',`
        outgoingLight+=vec3(.095,.48,.74)*(1.-smoothstep(.0,.012,nanoWait));
        #include <opaque_fragment>`)
    }
    copies.set(id,material)
    return material
  }
  const slots:{node:T.Mesh,normal:T.Material|T.Material[],masked:T.Material|T.Material[]}[]=[]
  actor.traverse(node=>{
    if(!(node instanceof T.Mesh))return
    const normal=node.material as T.Material|T.Material[]
    const arm=limbWeight(node)
    slots.push({node,normal,masked:Array.isArray(normal)?normal.map(m=>mask(m,arm)):mask(normal,arm)})
  })
  let applied=false
  function update(fit:number,ground:number,size?:T.Vector3,coreY=1.36){
    const needed=fit>.13&&fit<pilotHiddenAt
    if(needed)wave.set(actor,ground,fit,coreY,size)
    if(needed===applied)return
    for(const slot of slots)slot.node.material=needed?slot.masked:slot.normal
    applied=needed
  }
  return {
    update,
    dispose(){
      update(0,0)
      for(const material of copies.values())material.dispose()
    }
  }
}
