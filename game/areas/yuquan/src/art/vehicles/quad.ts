import * as T from 'three'
import {Batch,Geo,basicMat,flatMat,canvasMap,contactMap} from '../core/mesh'
import {PI,TAU,sin,dist,clamp} from '../../math'
import {frames,launch} from '../../activities/flight/shots'
import type {Flight} from '../../activities/flight/flight'
import {padY} from '../../world/grades'

function foldingPad(){
  const size=512
  const mat=canvasMap(size,size,c=>{
    c.translate(size/2,size/2)
    c.fillStyle='#263442';c.fillRect(-256,-256,size,size)
    c.strokeStyle='#f8f4df'
    c.lineWidth=7
    c.beginPath();c.arc(0,0,249,0,TAU);c.stroke()
    c.lineWidth=12
    c.setLineDash([38,9])
    c.strokeStyle='#f0ac30'
    c.beginPath();c.arc(0,0,227,0,TAU);c.stroke()
    c.setLineDash([])
    c.fillStyle='#e88223'
    c.beginPath();c.arc(0,0,154,0,TAU);c.fill()
    c.lineWidth=4;c.strokeStyle='#ffeeb2';c.stroke()
    c.fillStyle='#fff4db';c.textAlign='center';c.textBaseline='middle'
    c.font='900 170px Arial';c.fillText('H',0,8)
    c.font='bold 29px Arial';c.fillText('YUQUAN',0,184)
    c.beginPath();c.moveTo(-31,-162);c.lineTo(0,-206);c.lineTo(31,-162);c.lineTo(0,-178);c.fill()
    for(let i=0;i<8;i++){
      c.rotate(TAU/8)
      c.fillStyle='#18191928';c.fillRect(-1,0,2,249)
    }
  })
  const disc=new T.CircleGeometry(.814,56)
  disc.rotateX(-PI/2)
  const p=disc.getAttribute('position')
  for(let i=0;i<p.count;i++){
    p.setY(i,padY(launch.x+p.getX(i),launch.z+p.getZ(i))+.057)
  }
  const pad=new T.Mesh(disc,new T.MeshLambertMaterial({map:mat}))
  pad.position.set(launch.x,0,launch.z)
  pad.receiveShadow=true
  return pad
}

function aircraft(){
  const root=new T.Group(),solid=new Batch(),shell=solid.get(flatMat()),lamp=solid.get(basicMat())
  const coal='#26333b',rubber='#171e24',white='#e6e9e4',orange='#f88c24'
  shell.box(0,.006,.011,.206,.113,.302,coal)
  shell.ellipsoid(0,.041,-.108,.122,.072,.113,white,12,6)
  shell.box(0,.058,-.005,.209,.076,.272,white)
  shell.box(0,.109,.029,.145,.03,.186,'#b7c5ce')
  shell.box(0,.126,.029,.118,.009,.15,white)
  shell.box(0,.04,.153,.182,.117,.059,rubber)
  for(let j=0;j<4;j++)lamp.box((j-1.5)*.019,.071,.184,.012,.007,.005,'#58ffc4')
  for(let j=0;j<6;j++)shell.box(0,j*.009-.017,.184,.084,.003,.006,'#475967')
  shell.box(0,.089,-.088,.273,.023,.044,orange)
  const arm=new Geo()
  for(const s of [-1,1]){
    arm.box(.092*s,0,0,.184,.003,.026,coal,.112)
    arm.box(.176*s,.001,-.019*s,.016,.005,.027,orange,.112)
  }
  arm.pole(0,-.005,0,.016,.009,.026,'#b2c1c5',10)
  const rotors=new T.InstancedMesh(arm.geometry(),flatMat({side:T.DoubleSide,transparent:true}),4)
  // A faint swept footprint keeps the blades readable when the render rate
  // approaches a multiple of the motor speed. Use one draw for all four.
  const disc=new T.RingGeometry(.034,.188,36)
  disc.rotateX(-PI/2)
  const trail=new T.InstancedMesh(disc,new T.MeshBasicMaterial({
    color:'#283646',side:T.DoubleSide,transparent:true,depthWrite:false,opacity:0
  }),4)
  trail.instanceMatrix=rotors.instanceMatrix
  const empty=new T.Object3D(),corners:number[][]=[]
  for(const side of [-1,1]){
    shell.box(.112*side,.017,.023,.022,.044,.14,orange)
    shell.rod([.082*side,-.034,-.081],[.123*side,-.139,-.117],.012,.009,coal)
    shell.rod([.087*side,-.031,.112],[.116*side,-.139,.137],.014,.009,coal)
    shell.rod([.121*side,-.139,-.159],[.12*side,-.139,.166],.012,.013,rubber)
    shell.rod([.112*side,.032,.137],[.141*side,.177,.148],.007,.006,coal)
    for(const fore of [-1,1]){
      const x=side*(fore<0?.308:.287),z=fore*.248
      shell.rod([.068*side,.006,.041*fore],[x,.032,z],.043,.022,coal,6)
      shell.rod([.159*side,.021,.116*fore],[x,.037,z],.029,.023,fore<0?orange:white,6)
      shell.pole(x,.003,z,.032,.043,.064,rubber,10)
      shell.pole(x,.067,z,.042,.031,.021,'#8a9699',10)
      lamp.pole(x,-.006,z,.02,.027,.012,fore<0?'#7dfff1':'#ff483f',10)
      corners.push([x,z,side*fore])
    }
  }
  solid.finish(root,true,true)
  root.add(rotors,trail)
  const nose=new Geo()
  nose.box(0,0,0,.089,.069,.065,'#444b4c')
  nose.rod([0,.002,-.031],[0,.002,-.061],.032,.031,'#242528',14)
  nose.rod([0,.002,-.062],[0,.002,-.066],.025,.025,'#367d9a',14)
  const lens=nose.mesh(flatMat(),true,true)
  lens.position.set(0,-.071,-.149);root.add(lens)
  function update(spin:number,tilt:number,power=0){
    rotors.material.opacity=1-.67*power
    trail.visible=power>.02
    trail.material.opacity=.25*power
    lens.rotation.x=-tilt
    for(const [i,[x,z,s]] of corners.entries()){
      empty.position.set(x,.095,z)
      empty.rotation.y=s*spin+i*2.24
      empty.updateMatrix()
      rotors.setMatrixAt(i,empty.matrix)
    }
    rotors.instanceMatrix.needsUpdate=true
  }
  update(0,0)
  return {root,update}
}

export class Quadcopter{
  readonly root=new T.Group()
  private drone=aircraft()
  private shade=new T.Mesh(new T.PlaneGeometry(1.24,1.019),
    new T.MeshBasicMaterial({map:contactMap(),depthWrite:false,transparent:true,color:'#24313a'}))
  private rotor=0
  constructor(){
    this.root.name='云上玉泉'
    this.shade.rotation.x=-PI/2
    this.root.add(foldingPad(),this.drone.root,this.shade)
  }
  sync(f:Flight|null,cam:T.Vector3,dt:number){
    this.root.visible=!!f||dist(cam,launch)<109
    if(!this.root.visible)return
    const body=this.drone.root
    body.visible=!f||f.rising||f.landing||f.chase
    const d=f?f.y-launch.y:.111
    this.shade.visible=d<3.2
    if(this.shade.visible){
      this.shade.position.set(launch.x,launch.y-.021,launch.z)
      this.shade.material.opacity=.72*clamp(1-d/3.2)
      this.shade.scale.setScalar(.713+d*.971)
    }
    if(!body.visible)return
    if(f){
      const strength=clamp(f.launchProgress*8)
      this.rotor=(this.rotor+dt*(138+Math.min(23,f.speed))*.67*strength)%TAU
      const shimmer=sin(this.rotor*.4)*.004
      body.position.set(f.x,f.y+shimmer,f.z)
      body.rotation.set(-f.lean,-f.yaw,-f.roll,'YXZ')
      this.drone.update(this.rotor,f.pitch-f.lean,strength)
    }else{
      body.position.set(launch.x,launch.y+.111,launch.z)
      body.rotation.set(0,-frames[0].yaw,0)
      if(this.rotor){this.rotor=0;this.drone.update(0,0)}
    }
  }
}
