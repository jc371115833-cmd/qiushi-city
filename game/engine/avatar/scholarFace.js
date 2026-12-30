import * as T from 'three'
import {animeTemplate,complexions,hazumiMorphs,measurements,sculptPoint} from '../../platform/identity.ts'
import {layeredFaces} from '../../platform/faceFit.ts'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {asset} from '../../assets/catalog.js'
import {paintHazumi} from './illustratedPaint.js'
import {makeScholarHair} from './scholarHair.js'

let source, preparing
export function prepareScholar(){
  if(import.meta.env?.MODE==='portable'||typeof self==='undefined')return
  return preparing??=new GLTFLoader(new T.LoadingManager()).loadAsync(asset('character/scholar-head.glb'))
    .then(({scene})=>{source=scene;return true})
    .catch(error=>{preparing=undefined;console.warn('面部素材加载失败，保留备用造型',error)})
}

const fields=Object.keys(measurements)
const smooth=T.MathUtils.smoothstep
const bell=(distance,width)=>Math.exp(-((distance/width)**2))

// Use one continuous deformation field for every layer, including the
// insides of the eye sockets, waterlines, mouth cavity and expression art.
// Millimetres, relative to the original eye line. No changes to the GLB.
function sculpt(id,profile){
  const male=id===0,base=animeTemplate(id),offset={base:base.base}
  let custom=false
  for(const key of fields){
    offset[key]=profile[key]-base[key]
    if(offset[key])custom=true
  }
  const out=[0,0,0]
  return (px,py,pz,target,i)=>{
    const x=px*1000,y=py*1000-1469,z=pz*1000,a=Math.abs(x),sign=Math.sign(x)
    const front=smooth(z,4,55),u=a-36
    const orbit=smooth(z,22,60)*smooth(a,3,19)*(1-smooth(a,53,76))
    const eye=orbit*(1-smooth(Math.abs(y),12,34))
    const corner=male?smooth(a,53,71)*smooth(z,30,54)*(1-smooth(Math.abs(y),9,23)):0
    const nose=front*bell(a,13)*bell(y+22,26)
    const lip=front*bell(a,28)*bell(y+52,15)
    const arch=orbit*bell(y-32,14)
    const jaw=bell(y+56,35)*smooth(a,10,45)
    const chin=bell(y+85,32)*front
    // A square mandibular angle, longer lower third and flatter upper
    // lids for Mingyuan. Narrower cheeks and lifted corners for Shuning.
    let dx=sign*((male?-.8:-2.2)*jaw+(male?.062:.065)*a*chin
      -(male?.24:.125)*u*eye-5.2*corner+(male?.42:.245)*a*lip)
    let dy=(male?-9.4:-3.0)*chin+(male?-1.2:-.7)*jaw
      -bell(y+79,16)*bell(a-14,11)*front*(male?2.8:1.2)
      +eye*((male?-.373:-.17)*y+(male?.024:.008)*u)
      +arch*((male?-11.1:-3)+(male?-.022:.04)*u)
      +lip*((male?-2.1:-.3)-(male?.209:.055)*a*smooth(a,0,17))
      -(male?4.5:1.6)*nose-1.2*corner
    let dz=(male?2.7:1.2)*nose+(male?1.0:.25)*chin
      +front*bell(a,18)*bell(y+3,17)*(male?2.8:.8)
      -(male?2:1.5)*eye
    if(custom){
      const X=x*(male?.84:.79),Y=y*(male?1.2:1.07),Z=z*.96
      sculptPoint(X,Y,Z,offset,out)
      dx+=out[0]-X
      dy+=out[1]-Y
      dz+=out[2]-Z
    }
    target.setXYZ(i,px+dx*.001,py+dy*.001,pz+dz*.001)
  }
}

// Convert the red/gold painted iris into sepia and honey. Keep luminous
// catchlights and the original radial brushstrokes at full resolution.
function palette(face,id,skin){
  const tone=new T.Color(complexions[skin])
  const normal=new T.Color(complexions[0])
  const tint=new T.Color(tone.r/normal.r,tone.g/normal.g,tone.b/normal.b)
    .multiply(new T.Color(id?'#fffdfa':'#fff3e8'))
  const materials=new Set()
  face.traverse(mesh=>{if(mesh.isMesh&&!mesh.userData.hazumiInk)materials.add(mesh.material)})
  for(const mat of materials){
    const name=mat.name
    if(/^(skin|ear_|face|cheek|nose_|Lip)/.test(name))mat.color.multiply(tint)
    if(name==='brow_glaze')mat.color.set(id?'#65453f':'#453035')
    if(name==='brow_ink')mat.color.set('#2a1a20')
    if(name==='lash_rim'&&!id)mat.color.set('#663c34')
    if(name==='lash_high')mat.color.set(id?'#734638':'#583937')
    if(name==='face'){
      const paint=mat.onBeforeCompile
      mat.customProgramCacheKey=()=> 'campus-skin-'+id
      mat.onBeforeCompile=shader=>{
        paint(shader)
        shader.uniforms.foundation={value:new T.Color(1,.791,.651).multiply(tint)}
        shader.uniforms.lift={value:id ? .23 : .85}
        shader.vertexShader='varying vec3 vCheek;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCheek=position;')
        shader.fragmentShader='uniform vec3 foundation;uniform float lift;varying vec3 vCheek;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          float flush = smoothstep(.02,.15,(foundation.g-diffuseColor.g)/foundation.g);
          diffuseColor.rgb = mix(diffuseColor.rgb,foundation,flush*lift);
          // Warm reflected light under the fringe and around the temples.
          float temple = smoothstep(.046,.096,abs(vCheek.x));
          float hairline = smoothstep(1.497,1.56,vCheek.y);
          float warmth = max(temple,hairline);
          diffuseColor.rgb *= mix(vec3(1.),vec3(.95,.79,.75),warmth);
        `)
      }
    }
    if(name==='iris'){
      const paint=mat.onBeforeCompile
      mat.customProgramCacheKey=()=> 'campus-iris-'+id
      mat.onBeforeCompile=shader=>{
        paint(shader)
        shader.uniforms.tea={value:new T.Color(id?'#b7743d':'#754429')}
        shader.fragmentShader='uniform vec3 tea;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          vec3 old = diffuseColor.rgb;
          float warm = clamp(.52*old.r+.68*old.g,0.,1.);
          vec3 brown = mix(vec3(.009,.004,.008),tea,pow(warm,1.14));
          diffuseColor.rgb = mix(brown, old, smoothstep(.04,.53,old.b));
        `)
      }
    }
  }
}

// Only two live targets are needed for gameplay. The selected expression
// is fitted into the resting pose, including any saved intensity. Keeping
// 27 extra GPU layers per material would be costly on mobile devices.
function editable(mesh,id){
  const brow=mesh.material.name.startsWith('brow_')
  if(!id&&['lash_tip','skin_high','cheek_glow'].includes(mesh.material.name))mesh.visible=false
  const original=mesh.geometry,rest=original.attributes.position
  const dict=mesh.morphTargetDictionary??{}
  const source=key=>original.morphAttributes.position?.[dict[key]]
  const geometry=mesh.geometry=new T.BufferGeometry()
  if(original.index)geometry.setIndex(original.index.clone())
  for(const attr of ['position','normal','uv']){
    if(original.attributes[attr])geometry.setAttribute(attr,original.attributes[attr].clone())
  }
  const pos=geometry.attributes.position
  const targets=[]
  for(const [name,key] of [['blink','閉眼'],['smile','微笑']]){
    const delta=source(key)
    if(!delta)continue
    const dst=new T.BufferAttribute(new Float32Array(pos.count*3),3)
    dst.name=name
    targets.push({delta,dst})
  }
  geometry.morphTargetsRelative=true
  if(targets.length)geometry.morphAttributes.position=targets.map(t=>t.dst)
  mesh.updateMorphTargets()
  function fit(shape,profile,live){
    const pose=source(hazumiMorphs[profile.expression])
    const k=(profile.intensity??100)*.01
    for(let j=0;j<rest.count;j++){
      const x=rest.getX(j),y=rest.getY(j),z=rest.getZ(j)
      const dx=pose?k*pose.getX(j):0,dy=pose?k*pose.getY(j):0,dz=pose?k*pose.getZ(j):0
      const lineY=brow&&!id?(y-1.500)*.54-.0037*bell(Math.abs(x)-.031,.018)+.001*bell(Math.abs(x)-.017,.009):0
      shape(x+dx,y+dy+lineY,z+dz,pos,j)
      if(live)for(const {delta,dst} of targets){
        const dx=delta.getX(j),dy=delta.getY(j),dz=delta.getZ(j)
        if(!dx&&!dy&&!dz&&!pose)continue
        shape(x+dx,y+dy+lineY,z+dz,dst,j)
        dst.setXYZ(j,dst.getX(j)-pos.getX(j),dst.getY(j)-pos.getY(j),dst.getZ(j)-pos.getZ(j))
      }
    }
    pos.needsUpdate=true
    geometry.computeBoundingSphere()
  }
  return {mesh,rest,fit,geometry}
}

export function makeScholarFace(head,profile){
  const face=source?.clone()
  if(!face)return
  const id=profile.template,mount=new T.Group()
  mount.name='Scholar'
  const scale=id ? .977 : 1.002
  mount.scale.setScalar(scale)
  mount.position.y=(id?-.003:.005)-1.469*scale
  const parts=[]
  face.traverse(mesh=>{if(mesh.isMesh)parts.push(editable(mesh,id))})
  const {mesh:skin,rest}=parts.find(p=>p.mesh.material.name==='face')
  const clear=paintHazumi(face,true,.003)
  palette(face,id,profile.skin)
  skin.name='Skin'
  skin.userData.scholar=true
  let last
  function update(p){
    const key=[p.expression,p.intensity,...fields.map(k=>p[k])].join('/')
    if(key===last)return
    const shape=sculpt(id,p)
    for(const part of parts)part.fit(shape,p,last===undefined)
    last=key
  }
  update(profile)
  mount.add(face)
  if(profile.hair===animeTemplate(id).hair)mount.add(makeScholarHair(id,profile.dye))
  head.add(mount)
  layeredFaces.set(skin,{skin,rest,update,dispose(){}})
  return {
    animate(blink,smile){
      // Crossfade between complete poses rather than adding full weights.
      for(const {mesh} of parts){
        const d=mesh.morphTargetDictionary,w=mesh.morphTargetInfluences
        if(d?.blink!=null)w[d.blink]=blink
        if(d?.smile!=null)w[d.smile]=smile*(1-blink)
      }
    },
    dispose(){
      mount.removeFromParent()
      layeredFaces.delete(skin)
      clear()
      for(const {geometry} of parts)geometry.dispose()
    }
  }
}
