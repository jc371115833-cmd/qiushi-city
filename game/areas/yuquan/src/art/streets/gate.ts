import * as T from 'three'
import {anniversary} from '../landscape/countdown'
import {eastSquare,ironLeaf} from './mainEntrance'
import {eastPiers} from '../../world/streets/mainEntrance'
import {gateGarden} from '../landscape/cedar'
import {gateLights,gatePlates,gateStone} from './gateDetails'
import {SVGLoader} from 'three/examples/jsm/loaders/SVGLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {inscription as letters} from '../../../../../engine/scene/inscription'
import {type Surfaces} from '../core/surfaces'
import {Batch,Geo,type P3,tint} from '../core/mesh'
import {padY} from '../../world/grades'
import {PI,cos,sin,rng,clamp,ease,hypot} from '../../math'

const cream='#e8ddd8',gap='#817570'
function makeLetters(root:T.Group){
  const material=new T.MeshStandardMaterial({color:0xf7eee6,roughness:.71})
  const stoneCut=new T.MeshLambertMaterial({color:0x716961})
  const loader=new SVGLoader()
  const faces:T.BufferGeometry[]=[],shades:T.BufferGeometry[]=[]
  letters.forEach(({d,cx,cy,span},i)=>{
    const parsed=loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`)
    const shapes=parsed.paths.flatMap(path=>SVGLoader.createShapes(path))
    const factor=1.064/span
    const place=(g:T.BufferGeometry)=>g.translate(-cx,-cy,0).scale(factor,factor,factor).translate((i-1.5)*2.44,0,0)
    faces.push(place(new T.ExtrudeGeometry(shapes,{depth:51,bevelSize:5,bevelThickness:5,bevelSegments:1,curveSegments:4})))
    // A contact shadow stays on the inset panel, without a second solid inscription.
    shades.push(place(new T.ShapeGeometry(shapes,4)))
  })
  const mesh=new T.Mesh(mergeGeometries(faces),material)
  mesh.position.set(0,7.59,4.774)
  mesh.castShadow=mesh.receiveShadow=true
  const recess=new T.Mesh(mergeGeometries(shades),stoneCut)
  recess.position.set(-.031,7.553,4.771)
  root.add(recess,mesh)
  return material
}
function pottedPlants(g:Geo,side:number){
  const rand=rng(824+side)
  const x=side*7.94,z=5.5
  g.pole(x,.09,z,.32,.46,.64,'#372e29',16)
  g.pole(x,.68,z,.48,.48,.085,'#51423c',16)
  g.pole(x,.73,z,.44,.44,.045,'#392f22',16)
  for(const h of [.19,.55,.63]){
    const radius=.32+(h-.09)*.219
    g.pole(x,h,z,radius+.012,radius+.015,.026,'#90694a',16)
  }
  // The cycad keeps its old leaf bases. Its lower fronds sag over the pot,
  // the shorter new growth turns up in the middle of the crown.
  g.pole(x,.74,z,.135,.148,.68,'#493725')
  for(let j=0;j<9;j++){
    const h=.776+j*.069
    g.rod([x,h,z],[x,h+.061,z],.133,.154,j%2?'#6f5136':'#61432d',9,false)
  }
  for(let i=0;i<26;i++){
    const a=i*2.4,u=cos(a),v=sin(a),age=i/26
    const len=.435+.47*age+.13*rand(),rise=.68-.42*age+.12*rand(),drop=.415*age*age
    const leaf=(t:number,w=0):P3=>[x+u*len*t-v*w,1.393+rise*t*(2-t)-drop*t*t-Math.abs(w)*.26,z+v*len*t+u*w]
    const color=tint(i%2?'#386736':'#42733d',1.18-.38*age)
    for(let j=0;j<5;j++){
      const t=j/5
      g.quad(leaf(t,-.011),leaf(t+.2,-.011),leaf(t+.2,.011),leaf(t,.011),'#576c30')
    }
    for(let j=0;j<16;j++){
      const t=.11+j*.052,width=.117*sin(PI*(t+.015))**.59
      for(const d of [-1,1]){
        g.tri(leaf(t),leaf(t+.067),leaf(t+.126,d*width),j%3?color:'#3f733e')
      }
    }
  }
  for(let i=0;i<13;i++){
    const a=i*.326,u=x+.8*cos(a),v=z+.6*sin(a)
    g.pole(u,.08,v,.094,.132,.235,i%3?'#a34d32':'#ae5639',8)
    g.rod([u,.277,v],[u,.318,v],.138,.142,'#c66b47',8,false)
    g.disk(u,.32,v,.131,'#432e1c',8)
    for(let j=0;j<5;j++){
      const px=u+rand()*.226-.113,pz=v+rand()*.2-.1,h=.44+rand()*.22
      g.rod([u,.28,v],[px,h,pz],.018,.008,'#437037',4,false)
      const flower=['#f4c849','#eb8232','#ed6299','#c43166'][i%4]
      for(let k=0;k<5;k++){
        const az=k*PI*2/5+j
        const a=cos(az),b=sin(az)
        g.quad([px,h,pz],[px+a*.048-b*.037,h+.021,pz+b*.048+a*.037],
          [px+a*.091,h+.034,pz+b*.091],[px+a*.048+b*.037,h+.023,pz+b*.048-a*.037],flower)
      }
      g.ellipsoid(px,h+.016,pz,.024,.02,.024,'#ffd977',4,2)
      for(const d of [-1,1]){
        g.quad([px,h-.126,pz],[px+.076*d,h-.125,pz+.048],[px+.129*d,h-.054,pz+.027],
          [px+.071*d,h-.085,pz-.046],j%2?'#4e8543':'#366537')
      }
    }
  }
}
export function gate(s:Surfaces){
  const root=new T.Group(),batch=new Batch()
  const facing=gateStone()
  // The recessed ceiling lamps wash the opening with warm light at night.
  // Restrict the effect to the cut stone so the whole campus needn't sample lights.
  const evening={value:0}
  facing.onBeforeCompile=sh=>{
    sh.uniforms.evening=evening
    // placeOnGrades bakes the ground height into the batched vertices.
    sh.uniforms.gateGrade={value:padY(0,0)}
    sh.vertexShader='varying vec3 archPt;\n'+sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n archPt=position;')
    sh.fragmentShader='varying vec3 archPt; uniform float evening, gateGrade;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`
      float x=abs(archPt.x), z=abs(archPt.z), y=archPt.y-gateGrade;
      float soffit=(1.-smoothstep(5.92,6.36,x))*(1.-smoothstep(4.,4.92,z));
      float light=exp(-.098*(y-6.)*(y-6.)-.116*z*z)*.824*step(x,6.7);
      float wash=(1.-smoothstep(4.6,9.8,x))*(.17+.41*exp(-.38*(y-7.12)*(y-7.12)));
      float ambient=mix(1.,.70,soffit)*mix(.69,1.,smoothstep(0.,1.58,y));
      totalEmissiveRadiance+=evening*vec3(1.,.809,.642)*diffuseColor.rgb*(light+wash);
      diffuseColor.rgb*=ambient;
    `)
  }
  const stone=batch.get(facing),plain=batch.get(s.plain)
  const leafs:T.Mesh[]=[]
  const rand=rng(147)
  function ashlar(x:number,z:number,width:number,depth:number,height:number,n:number,color=cream){
    plain.box(x,height/2,z,width-.054,height-.025,depth-.054,gap)
    for(let row=0;row<n;row++){
      const y=height/n*(row+.5)
      stone.box(x,y,z,width,height/n-.016,depth,tint(color,.933+rand()*.092),0,1.62)
    }
  }
  for(const sign of [-1,1]){
    ashlar(7.76*sign,3.672,2.63,2.286,9.36,14)
    ashlar(6.38*sign,3.411,.44,1.952,8.84,13,'#d5c8bb')
    ashlar(9.085*sign,3.318,.32,1.957,8.84,13,'#e0d0bd')
    stone.box(7.76*sign,9.38,3.666,2.71,.08,2.34,cream,0,1)
    // Narrow cap, drip edge, and a weathered stone plinth. Stay within
    // the planted margin so the opening and its collision stay unchanged.
    stone.box(7.76*sign,9.324,3.666,2.74,.04,2.384,'#afa397',0,1.16)
    stone.box(7.76*sign,.205,3.672,2.676,.397,2.32,'#a2978e',0,1.31)
    stone.box(7.76*sign,.437,3.672,2.702,.067,2.355,'#cbc0af',0,1.31)
    // Rear columns and low return walls leave the sky visible below the lintel.
    ashlar(6.515*sign,eastPiers.z,.754,eastPiers.width,6.261,10,'#e3dace')
    ashlar(7.662*sign,-.48,2.938,6.118,3.187,5,'#e4d6c7')
    for(let i=1;i<9;i++)plain.box(6.193*sign,1.58,-3.539+i*.68,.011,3.16,.016,gap)
    stone.box(7.664*sign,3.172,-.49,3.024,.112,6.182,'#dbcdbf',0,1.716)
    stone.box(6.695*sign,7.421,-1.048,1.034,2.32,7.22,cream,0,1.724)
    stone.box(6.776*sign,6.276,-1.038,1.271,.367,7.145,'#c8bbae',0,1.579)
    for(let j=0;j<5;j++){
      const u=sign*(5.009+j*.606)
      stone.box(u,7.506,-4.639,.593,2.069,.202,'#e0d7cc',0,1.638)
    }
    for(let j=0;j<3;j++){
      const u=sign*(7.487+j*.679)
      stone.box(u,5.263,-.194,.68,1.122,5.915,'#d5c8bb',0,1.683)
    }
    for(let j=0;j<6;j++){
      const x=sign*(6.275+j*.536)
      plain.box(x,1.563,-3.555,.019,3.089,.02,'#a29484')
    }
    plain.box(7.78*sign,4.65,4.82,.016,9.31,.018,gap)
    stone.box(7.76*sign,7.38,5.02,.75,1.33,.53,cream,0,1.6)
    plain.box(7.76*sign,6.76,5.02,.56,.06,.41,'#6b7274')
    for(let i=0;i<5;i++)plain.ellipsoid(7.76*sign+(i-2)*.36,9.46,4.67,.054,.05,.05,['#df9e50','#356a9d','#be4f4e','#59895d'][i%4],7,4)
    ashlar(eastPiers.middle*sign,eastPiers.z,eastPiers.thickness,eastPiers.width,6.11,10,'#d6c9be')
    stone.box(sign*29.4,1.35,4.7,9.1,2.52,.46,'#c4beb8',0,2)
    stone.box(sign*29.4,2.64,4.7,9.26,.16,.7,cream)
    for(let i=0;i<4;i++){
      const x=sign*(24.97+i*2.91)
      stone.box(x,1.45,4.7,.7,2.9,.76,'#cfc7ba',0,2)
    }
    for(let i=0;i<2;i++){
      const leaf=ironLeaf(i===0?2.796:2.646,sign*(i?1:-1),s,i===0)
      leaf.position.set(sign*(i?3.461:2.791),.046,eastPiers.z-.076)
      leaf.userData.direction=sign*(i?1:-1)
      leafs.push(leaf);root.add(leaf)
    }
    pottedPlants(batch.get(s.trim),sign)
  }
  // Split facing stones leave narrow joints and recessed plaques behind the carved characters.
  plain.box(0,7.59,.11,12.46,2.02,9.11,gap)
  const segments=[.61,.64,.65,1.11,.65,.65,1.11,.65,.65,1.11,.65,.65,1.11,.65,.65,.61]
  const factor=12.34/segments.reduce((a,b)=>a+b,0)
  let left=-6.17
  for(let i=0;i<segments.length;i++){
    const w=segments[i]*factor,slot=[3,6,9,12].includes(i)
    const hh=slot?[.47,1.13,.47]:[1.035,1.035]
    let y=6.56
    for(const h of hh){
      const off=slot&&h>1.1?.062:0
      stone.box(left+w/2,y+h/2,.085-off,w-.012,h-.013,9.49,tint(cream,.97+rand()*.06),0,1.72)
      y+=h
    }
    left+=w
  }
  plain.box(0,6.34,0,12.55,.405,8.907,gap)
  for(let i=-9;i<=9;i++)stone.box(i*.66,6.34,0,.646,.43,8.96,'#e5d8cd',0,1.75)
  plain.box(0,6.1,0,12.31,.075,8.41,'#faf7ed')
  const lights=gateLights(batch,s)
  const signal=eastSquare(root,batch,s)
  gatePlates(batch,s)
  const inscription=makeLetters(root)
  batch.finish(root)
  root.add(gateGarden(s))
  const clock=anniversary(root)
  root.name='浙大路 38 号'
  let open=0
  return {root,facing,update(x:number,z:number,dt:number,menu=false,trafficClock=0,night=0){
    evening.value=night
    lights.emissive.setRGB(night,.838*night,.596*night)
    clock(night,x,z)
    inscription.emissive.setRGB(.526*night,.423*night,.275*night)
    signal(trafficClock)
    const target=menu?.193:clamp((38-hypot(x,z))/18)
    open=ease(open,target,6.5,dt)
    for(const mesh of leafs)mesh.rotation.y=mesh.userData.direction*open*1.535
  }}
}
