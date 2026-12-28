import * as T from 'three'
import {Geo,flatMat,basicMat} from '../core/mesh'
import {cos,sin,TAU,max,rng} from '../../math'
import {seats} from '../../world/buildings/theatre'
import {marqueeHue} from './concertScreen'
import type {Encore} from '../../activities/concert/encore'

function haze(){
  const body=new T.CylinderGeometry(.074,1.049,1,22,1,true).translate(0,-.5,0)
  const mat=new T.ShaderMaterial({
    uniforms:{hue:{value:new T.Color()},power:{value:0}},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`varying vec2 uvRay;
    varying vec3 face;
    varying vec3 sight;
    void main(){
      vec4 point=modelViewMatrix*vec4(position,1.);
      uvRay=uv;face=normalMatrix*normal;sight=-point.xyz;
      gl_Position=projectionMatrix*point;
    }`,
    fragmentShader:`varying vec2 uvRay;varying vec3 face;varying vec3 sight;
    uniform vec3 hue;
    uniform float power;
    void main(){
      float y=clamp(uvRay.y,0.,1.);
      float depth=pow(max(.0,dot(normalize(face),normalize(sight))),1.35);
      gl_FragColor=vec4(hue,power*(.181+.819*y*y)*depth*smoothstep(.0,.3,y));
      #include <colorspace_fragment>
    }`
  })
  return new T.Mesh(body,mat)
}

export function lighting(){
  const root=new T.Group(),g=new Geo()
  const fixtures:ReturnType<typeof haze>[]=[]
  for(const d of [56.854,60.742]){
    for(const h of [9.756,10.081]){
      for(const k of [-1,1])g.rod([-8.89,h,-d+.148*k],[8.89,h,-d+.148*k],.041,.041,'#585967')
    }
    for(let i=0;i<66;i++){
      const a=-8.88+i*.269
      g.rod([a,9.756,-d+.148],[a+.133,10.081,-d+.148],.027,.027,'#464755',5)
    }
    for(const u of [-6.869,-4.181,-2.109,2.109,4.181,6.869]){
      const z=-d+.101
      g.box(u,9.492,z,.475,.392,.394,'#24212c')
      g.pole(u,9.194,z,.217,.24,.221,'#3c3744')
      const lamp=haze()
      lamp.position.set(u,9.181,z);fixtures.push(lamp);root.add(lamp)
    }
  }
  root.add(g.mesh(flatMat(),false,false))
  const source=new Geo()
  source.pole(0,-.031,0,.192,.192,.042,'#ffffff',16)
  const lenses=new T.InstancedMesh(source.geometry(),basicMat(),fixtures.length)
  root.add(lenses)
  const end=new T.Vector3(),down=new T.Vector3(0,-1,0)
  const shade=new T.Color(),accent=new T.Color()
  const run=(play?:Encore)=>{
    const t=play?.time||0,power=play?.intensity||0
    const hit=(k:number)=>play?Math.exp(-max(0,t-play.pulse[k])*4.543):0
    const index=!play?0:t<4?0:t<20?3:t<36?2:t<44?1:t<56?0:4
    const hue=marqueeHue[index],on=!!play&&play.state!=='ready'
    fixtures.forEach((spot,i)=>{
      const a=i%6,side=a<3?0:1,drive=hit(side)
      const spin=(t*(i<6?.79:1.32)+i*.521)
      const x=spot.position.x
      end.set(x*(i<6?.74:.42)+sin(spin)*2.01,.834,i<6?-54.791+cos(spin)*2.47:-57.161+1.671*sin(spin))
      end.sub(spot.position)
      const width=i%3===1?.744:1.114
      spot.scale.set(width,end.length(),width)
      spot.quaternion.setFromUnitVectors(down,end.normalize())
      const u=spot.material.uniforms
      shade.set(side===0?'#44e8ff':'#ffaf64')
      shade.lerp(accent.set(hue),.58-.45*drive)
      u.hue.value.copy(shade)
      u.power.value=on?.254+.119*drive+.143*power:play?.153:.057
      spot.visible=!!play||i<6
      spot.updateMatrix()
      lenses.setMatrixAt(i,spot.matrix)
      lenses.setColorAt(i,shade.multiplyScalar(2.417))
    })
    lenses.instanceMatrix.needsUpdate=true
    if(lenses.instanceColor)lenses.instanceColor.needsUpdate=true
    return hue
  }
  run()
  return {root,run}
}

// Two colour layers per spectator. The crowd appears only for the live
// set. The overhead lamps and light sticks share the performance clock.
export function audience(){
  const people=new Geo(),light=new Geo(),random=rng(8671)
  const row=seats.flatMap(r=>Array.from({length:r.n},(_,i)=>{
    const x=r.u+r.span*((i+.5)/r.n-.5)
    return {x,z:-r.d,y:r.y,shirt:random(),skin:random(),height:.784+.154*random(),face:random()}
  })).filter(()=>random()<.516)
  const hands=Math.floor(row.length*.41)
  people.pole(0,.449,0,.158,.219,.494,'#fcf5ee',6)
  people.ellipsoid(0,.941,0,.211,.134,.138,'#eae5e1',6,3)
  people.rod([0,.593,.035],[0,.511,-.309],.134,.143,'#383242',5)
  const head=new Geo()
  head.ellipsoid(0,1.164,-.035,.126,.179,.142,'#fff3eb',7,5)
  head.ellipsoid(0,1.254,.014,.139,.119,.133,'#2d2630',7,4)
  light.pole(0,0,0,.018,.018,.295,'#ffffff',5)
  const torso=new T.InstancedMesh(people.geometry(),flatMat(),row.length)
  const hair=new T.InstancedMesh(head.geometry(),flatMat(),row.length)
  const candles=new T.InstancedMesh(light.geometry(),basicMat(),hands)
  const m=new T.Object3D(),t=new T.Color()
  const root=new T.Group()
  root.add(torso,hair,candles)
  const jackets=['#f9e0d2','#77a6bd','#db9338','#22857d','#3654a4','#684f80','#f7f1df','#292638','#db725a']
  row.forEach((v,i)=>{
    m.position.set(v.x,v.y,v.z)
    m.scale.set(1,v.height,1);m.rotation.set(0,.061*v.face+v.x/61,0);m.updateMatrix()
    torso.setMatrixAt(i,m.matrix);hair.setMatrixAt(i,m.matrix)
    torso.setColorAt(i,t.set(jackets[Math.floor(v.shirt*jackets.length)]))
    hair.setColorAt(i,t.set('#e4b392').multiplyScalar(.671+.379*v.skin))
    if(i<candles.count)candles.setColorAt(i,t.set(marqueeHue[i%5]).multiplyScalar(1.47))
  })
  const update=(time:number)=>{
    m.scale.set(1,1,1)
    for(let i=0;i<candles.count;i++){
      const v=row[(i*97)%row.length]
      m.position.set(v.x-.211,v.y+1.079+.071*cos(time*TAU+i*.076),v.z-.086)
      m.rotation.set(.234,0,.56*sin(time*Math.PI+i*.092));m.updateMatrix()
      candles.setMatrixAt(i,m.matrix)
    }
    candles.instanceMatrix.needsUpdate=true
  }
  update(0)
  return {root,update}
}
