import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {cherries} from '../../world/scenery/cherryBank'
import {groundY} from '../../world/relief'
import {padY} from '../../world/grades'
import {smooth,lerp,sin,cos} from '../../math'
import type {Weather,Quality} from '../../environment'
import type {Surfaces} from '../core/surfaces'
import {flatMat} from '../core/mesh'
import {cherryBoughs} from './cherryBoughs'
import {cherryAtlas} from './cherrySprays'

export type CherryTree=typeof cherries[number]
// The stepped south wall of the maths centre is only a few metres behind
// the large stems. Curve the limbs back from that face as on a pruned tree.
export function plantCherry(t:CherryTree,model:T.BufferGeometry){
  const shape=model.clone()
  shape.rotateY(t.rot)
  const p=shape.getAttribute('position'),color=shape.getAttribute('color'),root=groundY(t.x,t.z)
  const phase=t.x*2.453+t.z*.721
  const fork=.679*sin(phase+1.46),stretch=1+.096*cos(phase*1.349)
  for(let i=0;i<p.count;i++){
    const h=p.getY(i),sway=(.676*smooth(h/3.89)+.732*smooth(h/10))*sin(phase*3.549)
    let x=t.x+p.getX(i)*t.scale+sway*cos(phase)
    const z=t.z+p.getZ(i)*t.scale+sway*sin(phase)
    let y=root+t.scale*(h*stretch+fork*smooth(h/2.318))
    if(h<.644)y+=(groundY(x,z)-root)*(1-smooth(h/.644))
    if(h<1.07){
      const wash=.475+.217*sin(t.u*5.7)
      color.setXYZ(i,color.getX(i)*wash,color.getY(i)*wash,color.getZ(i)*wash)
    }
    if(x> -195){
      const limit=lerp(-192.88,-188.58,smooth((-410-z)/3.94))
      const start=lerp(t.x,limit,.43)
      if(x>start)x=start+(limit-start)*Math.tanh((x-start)/(limit-start))
    }
    // Lift tips over the road, retaining the lower blossoms over the lawn.
    const side=Math.abs(x+204.1)
    if(side<6.7){
      const lift=Math.max(0,padY(x,z)+4.674-y)
      y+=lift*smooth((6.7-side)/2.28)
    }
    p.setXYZ(i,x,y,z)
  }
  shape.computeBoundingSphere()
  return shape
}

export function cherryGrove(s:Surfaces){
  const root=new T.Group(),wind={value:0}
  const atlas=cherryAtlas()
  const flowers=flatMat({map:atlas,side:T.DoubleSide,alphaTest:.332})
  flowers.forceSinglePass=true
  flowers.onBeforeCompile=shader=>{
    shader.uniforms.springClock=wind
    shader.vertexShader='uniform float springClock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float wave=1.86*springClock+position.x*.953+position.z*.378;
      float tilt=sin(wave)*.037+sin(2.77*wave-position.y*1.75)*.016;
      transformed+=vec3(tilt,.46*tilt,.039*cos(.942*wave));`)
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal*=faceDirection;`).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance*=diffuseColor.rgb;`)
  }
  function stand(trees:CherryTree[],models:ReturnType<typeof cherryBoughs>[],close:boolean){
    const group=new T.Group()
    for(const k of ['wood','flowers'] as const){
      const shapes=trees.map(t=>plantCherry(t,models[t.variant][k]))
      const geometry=mergeGeometries(shapes,false)
      const mesh=new T.Mesh(geometry,k==='wood'?s.bark:flowers)
      mesh.castShadow=close;mesh.receiveShadow=true
      group.add(mesh)
    }
    root.add(group)
    return group
  }
  const build=(close:boolean)=>{
    const shapes=[0,1,2].map(v=>cherryBoughs(v,close))
    return Array.from({length:3},(_,i)=>stand(cherries.slice(i*5,i*5+5),shapes,close))
  }
  const near=build(true),mid=build(false)
  const centers=near.map(g=>new T.Box3().setFromObject(g).getCenter(new T.Vector3()))
  let old=''
  return {root,update(camera:T.Vector3,time:number,budget:Quality,mode:Weather){
    if(old!==mode){
      old=mode
      atlas.offset.y=mode==='spring'?0:.5
      flowers.emissive.set(mode==='spring'?'#674451':'#000000')
      flowers.color.set(mode==='spring'?'#fffbfb':mode==='fall'?'#f38637':'#7caa5a')
    }
    wind.value=time
    const detail=budget==='light'?22:budget==='balanced'?43:63
    for(let i=0;i<near.length;i++){
      const d=centers[i].distanceTo(camera)
      near[i].visible=d<detail
      mid[i].visible=d>=detail&&d<289
    }
  }}
}
