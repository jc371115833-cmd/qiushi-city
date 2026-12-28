import * as T from 'three'
import {Geo,canvasMap,flatMat,shadow} from '../core/mesh'
import {bay,pickup,platform,shelf,yardStart,feet} from '../../activities/delivery/freight'
import {groundY} from '../../world/relief'
import {PI,cos,sin,move,dist,heading,clamp} from '../../math'
import type {StackRun} from '../../activities/delivery/loader'
import type {Player} from '../../state'

const wood='#c0925b',lightWood='#dbb686',darkWood='#a47c54',steel='#a9b2b0',coal='#26343c'
const painted=flatMat()
const liftBlue='#4cdcff',dropYellow='#ffc248',correct='#51ffc0'
function stencil(i:number){
  const {mark,label,color}=pickup[i]
  const map=canvasMap(576,240,c=>{
    c.fillStyle='#fff6dd';c.fillRect(0,0,576,240)
    c.fillStyle=color;c.fillRect(10,10,177,220)
    c.fillStyle='#fff9dd';c.font='900 128px Arial';c.fillText(mark,27,170)
    c.fillStyle='#20333e';c.font='bold 63px "Microsoft YaHei", sans-serif'
    c.fillText(label,208,130,346)
    c.font='900 31px sans-serif';c.fillText('YQ    /    170    LAB',208,50)
    c.font='bold 57px Arial';c.fillText('↑ ↑',475,56)
    for(let j=0;j<47;j++)c.fillRect(209+j*7.14,153,1+(j*j*17%5),61)
  })
  return new T.MeshLambertMaterial({map})
}
function cargo(i:number){
  const root=new T.Group(),g=new Geo(),{h,color}=pickup[i]
  // Timber pallet with through pockets and a slatted deck.
  for(const side of [-1,0,1]){
    const x=side*.487
    g.box(x,.016,0,.113,.032,1.048,darkWood)
    for(const z of [-.449,0,.449])g.box(x,.071,z,.113,.086,.133,wood)
  }
  for(let j=0;j<8;j++)g.box(0,.138,(j-3.5)*.133,1.123,.044,.124,j%3?lightWood:wood)
  const m=(h+.16)/2,height=h-.187
  // Third shipment is a very tall stack of bound paper. A loose sheet
  // on the lid is visible from the raised chase camera.
  if(i===2){
    for(let j=0;j<13;j++){
      const side=j%2?1:-1
      for(const a of [-1,1])g.box(a*.246,.187+j*.051,side*.018,.476,.049,.913,j%4?'#e5dbc7':'#f8e7b6',side*.017)
    }
    g.box(0,h-.024,0,.999,.043,.966,color)
    g.flat(.213,h+.001,-.052,.335,.439,'#f7f1da',.076)
    for(let j=0;j<8;j++)g.flat(.213-(j-4)*.002,h+.003,-.22+j*.037,.217,.007,j===1?'#af4334':'#657485',.076)
    g.flat(.326,h+.004,.091,.077,.051,'#c44936',.076)
  }else{
    g.box(0,m-.008,0,1.024,height,.921,color)
    g.box(0,h-.052,0,1.066,.089,.951,coal)
    g.box(0,h-.035,0,1.069,.049,.958,color)
    g.box(0,.192,0,1.069,.052,.962,coal)
    for(const side of [-1,1]){
      const x=side*.508
      g.box(x,m,0,.027,.127,.327,coal)
      g.box(x+side*.022,m,0,.038,.061,.226,steel)
      for(const dir of [-1,1]){
        g.box(x,m,dir*.441,.046,height,.051,steel)
        for(const y of [h-.064,.227])g.box(x,y,dir*.45,.068,.085,.081,steel)
      }
    }
    for(let j=-3;j<=3;j++)g.box(j*.09,h-.009,0,.038,.017,.77,coal)
  }
  for(const x of [-.393,.393]){
    g.box(x,h-.003,0,.054,.014,.983,'#d9a653')
    for(const s of [-1,1]){
      g.box(x,m,s*.489,.054,h-.127,.013,'#e4a543')
      g.box(x,h-.135,s*.505,.066,.064,.024,steel)
      g.box(x,h-.135,s*.521,.047,.037,.009,coal)
    }
  }
  root.add(g.mesh(painted))
  const label=stencil(i)
  for(let j=0;j<4;j++){
    const plate=new T.Mesh(new T.PlaneGeometry(j%2?.505:.677,j%2?.208:.282),label)
    plate.rotation.y=j*PI*.5
    const r=j%2?.564:.507
    plate.position.set(r*sin(plate.rotation.y),m,r*cos(plate.rotation.y))
    root.add(plate)
  }
  return root
}
function loadingBay(){
  const g=new Geo()
  g.box(0,platform*.4,0,1.856,.79*platform,1.856,coal)
  g.box(0,platform-.023,0,1.924,.046,1.924,'#687175')
  for(const s of [-1,1]){
    for(let i=-5;i<=5;i++){
      const tint=i%2?'#f6ac30':coal
      g.box(i*.17,.09,s*.934,.167,.126,.061,tint)
      g.box(s*.934,.09,i*.17,.061,.126,.167,tint)
    }
    g.flat(0,platform+.002,s*.876,1.896,.142,'#f4b53f')
    g.flat(s*.876,platform+.003,0,.142,1.896,'#f4b53f')
  }
  for(let i=-3;i<=3;i++)g.flat(i*.21,platform+.002,0,.015,1.519,'#515b62')
  const m=g.mesh(painted)
  m.position.set(bay.x,groundY(bay.x,bay.z)+.076,bay.z)
  m.rotation.y=PI-yardStart.yaw
  return m
}

function dockGuide(){
  const g=new Geo(),white='#ffffff'
  for(const sx of [-1,1])for(const sz of [-1,1]){
    g.box(sx*.861,.05,sz*.65,.071,.089,.52,white)
    g.box(sx*.649,.05,sz*.866,.497,.089,.071,white)
    g.box(sx*.865,.171,sz*.866,.064,.328,.075,white)
  }
  const m=new T.MeshBasicMaterial({color:liftBlue})
  const base=g.mesh(m,false,false)
  const ring=new T.Mesh(new T.RingGeometry(1.149,1.183,64),new T.MeshBasicMaterial({
    color:liftBlue,transparent:true,opacity:.71,depthWrite:false,side:T.DoubleSide}))
  ring.rotation.x=-PI*.5;ring.position.y=.014;base.add(ring)
  const arrow=new Geo()
  for(const s of [-1,1])arrow.rod([s*.383,.26,0],[0,0,0],.075,.075,white,6)
  const mark=arrow.mesh(m,false,false)
  const root=new T.Group()
  root.add(base,mark)
  const wedge=new Geo()
  for(const s of [-1,1])wedge.rod([s*.132,0,-.109],[0,0,.049],.034,.034,white,5)
  const path=new T.InstancedMesh(wedge.geometry(),m,23)
  path.frustumCulled=false
  root.add(path)
  const tmp=new T.Object3D()
  function update(p:Player,r:StackRun,t:number){
    const target=r.target,q=frontOf(p),active=r.ready(p),dir=heading(q,target)
    const bottom=groundY(target.x,target.z)+.112
    m.color.set(active?correct:r.carrying?dropYellow:liftBlue)
    ring.material.color.copy(m.color)
    base.position.set(target.x,bottom,target.z)
    base.rotation.y=-yardStart.yaw
    ring.scale.setScalar(1+.045*sin(5*t))
    const height=r.carrying?shelf(r.delivered):r.parcel.h
    mark.position.set(target.x,bottom+height+.52+.082*sin(t*4.28),target.z)
    mark.rotation.y=-p.yaw+.768*clamp((5.632-dist(target,p))/4.04)
    mark.visible=!r.moving&&!active
    mark.scale.setScalar(clamp(dist(p,target)/5,.452,1))
    const gap=dist(q,target)
    path.count=0
    for(let d=.721+(t*.81)%.696;d<gap-1.314&&path.count<23;d+=.696){
      const b=move(q,dir,d)
      tmp.position.set(b.x,groundY(b.x,b.z)+.143,b.z)
      tmp.rotation.y=PI-dir;tmp.updateMatrix()
      path.setMatrixAt(path.count++,tmp.matrix)
    }
    path.visible=!r.moving
    path.instanceMatrix.needsUpdate=true
  }
  return {root,update}
}
const frontOf=(p:Player)=>move(p,p.yaw,feet)

export function freightYard(){
  const root=new T.Group(),guide=dockGuide(),cases=pickup.map((_,i)=>{
    const box=cargo(i),shade=shadow(1.984,1.884)
    root.add(box,shade)
    return {box,shade}
  })
  const shade=shadow(3.49,3.49)
  shade.position.set(bay.x,groundY(bay.x,bay.z)+.105,bay.z)
  root.add(shade,loadingBay(),guide.root)
  function update(p:Player,r:StackRun|undefined,time:number){
    root.visible=!!r
    if(!r)return
    guide.update(p,r,time)
    for(const [i,{box,shade}] of cases.entries()){
      const q=r.position(p,i)
      box.position.set(q.x,q.y,q.z)
      box.rotation.set(0,PI-q.yaw,q.lean,'YXZ')
      shade.position.set(q.x,groundY(q.x,q.z)+.112,q.z)
      shade.visible=i>=r.delivered
    }
  }
  return {root,update}
}
