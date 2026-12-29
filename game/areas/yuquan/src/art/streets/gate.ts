import * as T from 'three'
import {anniversary} from '../landscape/countdown'
import {eastSquare,ironLeaf} from './mainEntrance'
import {eastPiers} from '../../world/streets/mainEntrance'
import {gateGarden} from '../landscape/cedar'
import {SVGLoader} from 'three/examples/jsm/loaders/SVGLoader.js'
import letters from '../../data/inscription.json'
import {type Surfaces} from '../core/surfaces'
import {Batch,Geo,textPlate,type P3,tint} from '../core/mesh'
import {PI,cos,sin,rng,clamp,ease,hypot} from '../../math'

const cream='#e6d8ca',gap='#7d6b5d'
function makeLetters(root:T.Group){
  const material=new T.MeshStandardMaterial({color:0xfff7e9,roughness:.61})
  const stoneCut=new T.MeshLambertMaterial({color:0x716961})
  const loader=new SVGLoader()
  letters.forEach(({d,bounds:[x0,y0,x1,y1]},i)=>{
    const parsed=loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`)
    const shapes=parsed.paths.flatMap(path=>SVGLoader.createShapes(path))
    const geom=new T.ExtrudeGeometry(shapes,{depth:51,bevelEnabled:true,bevelSize:5,bevelThickness:5,bevelSegments:2,curveSegments:4})
    geom.translate(-(x0+x1)/2,-(y0+y1)/2,0)
    const factor=1.165/Math.max(x1-x0,y1-y0)
    geom.scale(factor,factor,factor)
    const mesh=new T.Mesh(geom,material)
    mesh.position.set((i-1.5)*2.44,7.59,4.795)
    mesh.castShadow=mesh.receiveShadow=true
    const recess=new T.Mesh(geom,stoneCut)
    recess.position.copy(mesh.position).add(new T.Vector3(-.033,-.041,-.026))
    root.add(recess,mesh)
  })
  return material
}
function pottedPlants(g:Geo,side:number){
  const rand=rng(824)
  const x=side*7.94,z=5.5
  g.pole(x,.09,z,.32,.46,.64,'#372e29',16)
  g.pole(x,.68,z,.48,.48,.085,'#51423c',16)
  g.pole(x,.73,z,.44,.44,.045,'#392f22',16)
  for(const h of [.19,.55,.63]){
    const radius=.32+(h-.09)*.219
    g.pole(x,h,z,radius+.012,radius+.015,.026,'#90694a',16)
  }
  g.pole(x,.74,z,.103,.115,.67,'#755032')
  for(let i=0;i<27;i++){
    const a=i*2.4,len=.65+.28*rand(),u=cos(a),v=sin(a),rise=.25+rand()*.77
    let p:P3=[x,1.38,z]
    for(let k=1;k<=4;k++){
      const t=k*.25,q:P3=[x+u*t*len,1.38+rise*t*(2-t*1.39),z+v*t*len]
      const width=.12*sin(PI*(t-.113)),c=i%2?'#377137':'#477e38'
      g.quad(p,[q[0]-v*width,q[1]-.03,q[2]+u*width],q,[p[0]+v*width,p[1]-.016,p[2]-u*width],c)
      p=q
    }
  }
  for(let i=0;i<13;i++){
    const a=i*.326,u=x+.8*cos(a),v=z+.6*sin(a)
    g.pole(u,.08,v,.094,.132,.235,i%3?'#a34d32':'#ae5639',8)
    for(let j=0;j<5;j++){
      const px=u+rand()*.226-.113,pz=v+rand()*.2-.1,h=.44+rand()*.22
      g.rod([u,.28,v],[px,h,pz],.034,.013,'#437037',5,false)
      const flower=['#f2c846','#e68132','#ff7391','#d53640'][i%4]
      for(let k=0;k<5;k++){
        const az=k*PI*2/5+j
        const a=cos(az),b=sin(az)
        g.quad([px,h,pz],[px+a*.048-b*.037,h+.021,pz+b*.048+a*.037],
          [px+a*.091,h+.034,pz+b*.091],[px+a*.048+b*.037,h+.023,pz+b*.048-a*.037],flower)
      }
      g.ellipsoid(px,h+.016,pz,.028,.026,.028,'#ffe9a1',5,3)
      const side=j%2?-1:1
      g.quad([px,h-.126,pz],[px+.076*side,h-.125,pz+.048],[px+.129*side,h-.054,pz+.027],
        [px+.071*side,h-.085,pz-.046],j%2?'#4e8543':'#366537')
    }
  }
}
export function gate(s:Surfaces){
  const root=new T.Group(),batch=new Batch()
  const facing=s.stone.clone()
  // The recessed ceiling lamps wash the opening with warm light at night.
  // Restrict the effect to the cut stone so the whole campus needn't sample lights.
  const evening={value:0}
  facing.onBeforeCompile=sh=>{
    sh.uniforms.evening=evening
    sh.vertexShader='varying vec3 archPt;\n'+sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n archPt=position;')
    sh.fragmentShader='varying vec3 archPt; uniform float evening;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`
      float x=abs(archPt.x), z=abs(archPt.z);
      float soffit=(1.-smoothstep(5.92,6.36,x))*(1.-smoothstep(4.,4.92,z));
      float light=exp(-.098*(archPt.y-6.)*(archPt.y-6.)-.116*z*z)*.824*step(x,6.7);
      float wash=(1.-smoothstep(4.6,9.8,x))*(.17+.41*exp(-.38*(archPt.y-7.12)*(archPt.y-7.12)));
      float ambient=mix(1.,.70,soffit);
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
    for(const shift of [-1,1]){
      const x=7.76*sign+1.19*shift
      plain.box(x,4.89,4.823,.026,8.796,.016,'#aa9d90')
      stone.box(x+.026,4.89,4.826,.029,8.796,.018,'#e6dacf',0,1.52)
    }
    // Rear columns and low return walls leave the sky visible below the lintel.
    ashlar(6.515*sign,eastPiers.z,.754,eastPiers.width,6.261,10,'#e3dace')
    ashlar(7.662*sign,-.48,2.938,6.118,3.187,5,'#e4d6c7')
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
  stone.box(0,6.34,0,12.55,.43,8.96,'#e5d8c8',0,1.75)
  plain.box(0,6.1,0,12.31,.075,8.41,'#faf7ed')
  for(const z of [-1.861,1.426])for(let i=-3;i<=3;i++){
    plain.pole(i*1.736,6.039,z,.423,.438,.066,'#676257',28)
    batch.get(s.metal).pole(i*1.736,6.016,z,.368,.409,.045,'#b2a189',28)
    batch.get(s.lit).pole(i*1.736,6.007,z,.347,.353,.035,'#fff4db',24)
  }
  const signal=eastSquare(root,batch,s)
  const blue=textPlate('38',.74,.48,{bg:'#00317c',border:'#fafefa',color:'white',sub:'浙  大  路'})
  blue.position.set(-7.72,3.38,4.854);root.add(blue)
  const brass=textPlate('玉泉校区',1.08,.72,{bg:'#be9948',border:'#806522',color:'#4b3328',font:'Brush'})
  brass.position.set(7.72,3.38,4.854);root.add(brass)
  const inscription=makeLetters(root)
  batch.finish(root)
  root.add(gateGarden(s))
  const clock=anniversary(root)
  root.name='浙大路 38 号'
  let open=0
  return {root,facing,update(x:number,z:number,dt:number,menu=false,trafficClock=0,night=0){
    evening.value=night
    clock(night,x,z)
    inscription.emissive.setRGB(.526*night,.423*night,.275*night)
    signal(trafficClock)
    const target=menu?.193:clamp((38-hypot(x,z))/18)
    open=ease(open,target,6.5,dt)
    for(const mesh of leafs)mesh.rotation.y=mesh.userData.direction*open*1.535
  }}
}
