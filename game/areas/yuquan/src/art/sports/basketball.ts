import {placeOnGrades} from '../core/grading'
import {createBallGrip} from '../../../../../engine/avatar/ballGrip'
import {padY} from '../../world/grades'
import * as T from 'three'
import {HALF_COURTS,RIM,type Hoops} from '../../activities/sports/hoops'
import {PI,TAU,sin,cos,rng,clamp} from '../../math'
import {Geo,Batch,canvasMap,flatMat,shadow,type P3} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'

function net(){
  const mesh=new Geo()
  const cord='#f7f4ee'
  for(let i=0;i<12;i++)for(const sign of [-1,1]){
    const cordPoint=(layer:number):P3=>{
      const t=layer*.2,a=(i+.5*layer*sign)*TAU/12
      const r=.235-.128*t+.022*sin(t*6)
      return [r*cos(a),-.46*t-.006,r*sin(a)]
    }
    for(let j=0;j<5;j++)mesh.rod(cordPoint(j),cordPoint(j+1),.0046,.0041,j===0?'#f24a37':cord,3,false)
  }
  const g=mesh.geometry(),mat=flatMat({side:T.DoubleSide})
  const swing={value:new T.Vector4()}
  mat.onBeforeCompile=shader=>{
    shader.uniforms.swish=swing
    shader.vertexShader='uniform vec4 swish;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float openNet=clamp(-position.y*2.4,0.,1.);
      float factor=openNet*swish.w*(1.-step(1.,length(instanceMatrix[3].xz-swish.xy)));
      transformed.xz*=1.+factor*.39;
      transformed.y-=factor*.138;
      transformed.z+=factor*(.106+.128*sin(37.*swish.w))*swish.z;
    `)
  }
  const nets=new T.InstancedMesh(g,mat,HALF_COURTS.length)
  const origin=new T.Matrix4()
  for(const [i,h] of HALF_COURTS.entries())nets.setMatrixAt(i,origin.makeTranslation(h.x,padY(h.x,h.z)+RIM,h.z))
  nets.receiveShadow=true
  return {nets,swing}
}

export function courtEquipment(root:T.Object3D,s:Surfaces){
  const group=new T.Group(),batch=new Batch()
  const pad=batch.get(s.plain),metal=batch.get(s.metal)
  const acrylic=batch.get(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.34,roughness:.21,depthWrite:false}))
  for(const {x,z,side} of HALF_COURTS){
    const rear=z+1.27*side,b=z+.39*side
    pad.box(x,.26,rear,.878,.389,.94,'#285649')
    pad.box(x,.819,rear,.373,1.496,.435,'#167268')
    metal.box(x,2.27,rear,.181,1.759,.216,'#397366')
    for(const k of [-1,1]){
      metal.rod([x+.04*k,2.86,rear],[x+.62*k,3.27,b+.04*side],.037,.037,'#548579',6)
      metal.rod([x+.07*k,2.47,rear],[x+.54*k,3.83,b+.04*side],.046,.046,'#52857c',6)
      metal.box(x+.9*k,3.5,b,.063,1.101,.093,'#c8d6ce')
      metal.box(x,3.5+.523*k,b,1.83,.056,.092,'#e5ece9')
      metal.box(x+.296*k,3.285,b-side*.048,.042,.462,.027,'#fffef2')
      metal.box(x,3.285+.208*k,b-side*.048,.62,.044,.027,'#fffef2')
    }
    metal.box(x,3.04,b+side*.436,.162,.154,1.024,'#3d675e')
    pad.box(x,2.965,b,1.85,.109,.123,'#27736c')
    acrylic.quad([x-.91,2.96,b],[x+.91,2.96,b],[x+.91,4.04,b],[x-.91,4.04,b],'#d7e9eb')
    metal.box(x,3.047,z+side*.274,.147,.05,.174,'#dc4324')
    for(let j=0;j<28;j++){
      const p=(n:number):P3=>[x+.235*cos(TAU*n/28),RIM,z+.235*sin(TAU*n/28)]
      metal.rod(p(j),p(j+1),.014,.014,'#ff491e',5,false)
    }
  }
  const {nets,swing}=net()
  batch.finish(group)
  placeOnGrades(group)
  group.add(nets)
  root.add(group)
  return Object.assign((hoops:Hoops|null)=>{swing.value.set(hoops?.hoop.x||0,hoops?.hoop.z||0,hoops?.hoop.side||1,hoops?.swish||0)},{
    update(x:number,z:number){
      let d=Infinity
      for(const h of HALF_COURTS)d=Math.min(d,(x-h.x)**2+(z-h.z)**2)
      nets.visible=d<83**2
      group.visible=d<214**2
    }
  })
}

function texturedBall(){
  const map=canvasMap(512,256,c=>{
    const r=rng(732)
    c.fillStyle='#dc5826';c.fillRect(0,0,512,256)
    for(let j=0;j<15000;j++){
      c.fillStyle=j%2?'#832b1470':'#ffe6a836'
      c.beginPath();c.arc(r()*512,r()*256,.91,0,TAU);c.fill()
    }
    c.strokeStyle='#281e1d';c.lineWidth=4.55;c.beginPath()
    c.moveTo(0,128);c.lineTo(512,128)
    for(const x of [0,128,256,384,512]){c.moveTo(x,0);c.lineTo(x,256)}
    for(const v of [-1,1]){
      for(let x=0;x<=512;x++){
        const y=128+v*(57+32*cos(x*TAU/256))
        if(x)c.lineTo(x,y);else c.moveTo(x,y)
      }
    }
    c.stroke()
  })
  const m=new T.Mesh(new T.SphereGeometry(.121,30,20),new T.MeshStandardMaterial({map,roughness:.64}))
  m.castShadow=true
  return m
}
export function basketball(){
  const root=new T.Group(),ball=texturedBall(),shade=shadow(.52,.39)
  const grip=createBallGrip(ball.geometry.parameters.radius)
  const step=new T.Mesh(new T.RingGeometry(.585,.631,36).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xffdc53}))
  root.add(ball,shade,step)
  root.visible=false
  function update(round:Hoops|null,actor:T.Object3D){
    root.visible=!!round&&!round.end
    if(!round||!root.visible){grip.reset();return}
    const {x,y,z}=round.ball
    const lift=padY(round.hoop.x,round.hoop.z)
    step.position.set(round.player.x,lift+.088,round.player.z)
    ball.position.set(x,lift+y,z)
    if(round.waiting||round.phase==='launch')ball.position.add(grip.hold(actor,ball.position))
    else if(round.phase==='fly')ball.position.add(grip.release(round.time,actor))
    shade.position.set(ball.position.x,lift+.094,ball.position.z)
    shade.scale.setScalar(.61+clamp((ball.position.y-lift)/3.9)*.95)
    ball.rotation.set(round.spin,-round.player.yaw,.3,'YXZ')
  }
  return {root,update}
}
