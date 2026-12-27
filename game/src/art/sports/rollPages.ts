import * as T from 'three'
import {courseLength,coursePoint,pages,type Downhill} from '../../activities/sports/downhill'
import {grade} from '../../world/relief'
import {PI,clamp,sin,cos} from '../../math'
import {canvasMap} from '../core/mesh'

function printPage(jump:boolean){
  return canvasMap(256,352,c=>{
    c.fillStyle=jump?'#3fe9e0':'#ffc229'
    c.beginPath();c.moveTo(0,0);c.lineTo(197,0);c.lineTo(256,59);c.lineTo(256,352);c.lineTo(0,352);c.fill()
    c.fillStyle=jump?'#d2fffb':'#fff8df'
    c.beginPath();c.moveTo(10,10);c.lineTo(195,10);c.lineTo(246,61);c.lineTo(246,342);c.lineTo(10,342);c.fill()
    c.fillStyle='#31506b';c.font='900 35px "Microsoft YaHei", sans-serif'
    c.fillText('最后一页',26,62)
    c.fillRect(25,78,205,6)
    c.fillStyle=jump?'#116d91':'#af7331'
    for(let y=107;y<328;y+=33)c.fillRect(26,y,y===173?113:201,4)
    c.save();c.translate(151,221);c.rotate(-.23)
    c.fillStyle=jump?'#1474b8':'#de5031'
    c.beginPath();c.arc(0,0,73,0,2*PI);c.fill()
    c.lineWidth=5;c.strokeStyle='#fffcf2';c.beginPath();c.arc(0,0,66,0,2*PI);c.stroke()
    c.fillStyle=c.strokeStyle;c.font='bold 56px "Microsoft YaHei", sans-serif';c.textAlign='center'
    c.fillText(jump?'起跳':'重点',0,20);c.restore()
    c.fillStyle=jump?'#38bcc2':'#ffa329'
    c.beginPath();c.moveTo(194,0);c.lineTo(256,62);c.lineTo(194,62);c.fill()
  })
}
function halo(jump:boolean){
  return canvasMap(256,256,c=>{
    const color=jump?'#54fff6':'#ffcd35'
    const g=c.createRadialGradient(128,128,0,128,128,127)
    g.addColorStop(0,color+'79');g.addColorStop(.7,color+'6a');g.addColorStop(.81,color+'99');g.addColorStop(1,color+'00')
    c.fillStyle=g;c.fillRect(0,0,256,256)
    c.beginPath();c.arc(128,128,99,0,2*PI);c.lineWidth=9;c.strokeStyle=color;c.stroke()
    c.beginPath();c.arc(128,128,104,0,2*PI);c.lineWidth=3;c.strokeStyle='#fffdee';c.stroke()
    c.lineWidth=5;c.strokeStyle='#ffffff';c.lineCap='round'
    for(let i=0;i<4;i++){
      const a=i*PI*.5+.21
      c.beginPath();c.arc(128,128,93,a,a+.33);c.stroke()
    }
  })
}
function mat(map:T.Texture){
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false})
}
function page(jump:boolean){
  const paper=new T.MeshBasicMaterial({map:printPage(jump),alphaTest:.62,side:T.DoubleSide,toneMapped:false})
  const ring=mat(halo(jump))
  const floor=mat(canvasMap(256,512,c=>{
    c.fillStyle=jump?'#50ffed':'#ffd13e'
    c.beginPath();c.arc(128,121,105,0,2*PI);c.fill()
    c.beginPath();c.arc(128,121,80,0,2*PI);c.strokeStyle='#fffef8';c.lineWidth=10;c.stroke()
    c.fillStyle='#11374a';c.font='900 99px "Microsoft YaHei", sans-serif';c.textAlign='center';c.fillText(jump?'跳':'✓',128,156)
    c.fillStyle=jump?'#50ffed':'#ffcc38'
    for(let i=0;i<3;i++){
      const y=244+i*85
      c.globalAlpha=1-i*.2
      c.beginPath();c.moveTo(26,y+42);c.lineTo(128,y);c.lineTo(230,y+42);c.lineTo(230,y+77);c.lineTo(128,y+35);c.lineTo(26,y+77);c.fill()
    }
  }))
  const geometry=new T.PlaneGeometry(.937,1.288,5,10)
  // Crease the middle of the paper, leaving the upper lip fluttering in the wind.
  const coords=geometry.getAttribute('position')
  for(let i=0;i<coords.count;i++){
    const u=coords.getX(i),v=coords.getY(i)
    coords.setZ(i,.12*sin(v*5+.7)+.16*u*u-.047*sin(2*u))
  }
  return {paper,geometry,ring,floor}
}
function finishLine(){
  const finish=new T.Group(),q=coursePoint(courseLength)
  finish.position.set(q.x,q.y+.121,q.z)
  const checked=canvasMap(512,64,c=>{
    c.fillStyle='#fffde9';c.fillRect(0,0,512,64);c.fillStyle='#152c37'
    for(let x=0;x<16;x++)c.fillRect(32*x,x%2*32,32,32)
  })
  const ribbon=canvasMap(1024,170,c=>{
    c.fillStyle='#ffd44e';c.fillRect(0,0,1024,170)
    c.drawImage(checked.image,0,0,169,170);c.drawImage(checked.image,855,0,169,170)
    c.fillStyle='#101f2b';c.textAlign='center';c.font='900 100px "Microsoft YaHei",sans-serif'
    c.fillText('下 课 啦 ！',540,121)
  })
  const cloth=new T.Mesh(new T.PlaneGeometry(6.1,.99),mat(ribbon))
  cloth.position.y=4.03;cloth.rotation.y=PI
  const end=new T.Mesh(new T.PlaneGeometry(6,.75),mat(checked))
  end.rotation.x=-PI/2-grade(q.x,q.z,0)
  finish.add(cloth,end)
  const pole=new T.MeshBasicMaterial({color:0xffcc3b})
  for(const s of [-1,1]){
    const post=new T.Mesh(new T.CylinderGeometry(.046,.07,4.61,8),pole)
    post.position.set(s*3.065,2.25,0);finish.add(post)
  }
  return finish
}
export class RollPages{
  root=new T.Group()
  private end=finishLine()
  private leaves=(()=>{
    const normal=page(false),high=page(true)
    return pages.map((q,i)=>{
      const variant=q.jump?high:normal
      const leaf=new T.Mesh(variant.geometry,variant.paper)
      const glow=new T.Mesh(new T.PlaneGeometry(2.47,2.47),variant.ring)
      const pad=new T.Mesh(new T.PlaneGeometry(2.62,5.24).translate(0,-1.31,0),variant.floor)
      pad.position.set(q.x,q.y+.145,q.z)
      pad.rotation.set(-PI/2-grade(q.x,q.z,q.yaw),-q.yaw,0,'YXZ')
      glow.renderOrder=1;pad.renderOrder=-1;leaf.renderOrder=2
      const group=new T.Group()
      group.add(leaf,glow,pad);this.root.add(group)
      return {i,q,leaf,glow,pad,group}
    })
  })()
  constructor(){this.root.add(this.end)}
  update(b:Downhill,cam:T.Vector3,time:number){
    this.end.visible=courseLength-b.d<93
    for(const {i,q,leaf,glow,group} of this.leaves){
      const gap=q.d-b.d
      group.visible=gap>0&&gap<84
      if(!group.visible)continue
      const phase=time*3.18+i*1.61
      const s=(i===b.cursor?1:.87)*clamp(gap/.76,.54,1)
      const angle=Math.atan2(cam.x-q.x,cam.z-q.z)
      leaf.position.set(q.x+.079*cos(phase),q.y+(q.jump?2.81:1.27)+.14*sin(phase),q.z)
      leaf.rotation.set(.15+.133*cos(phase*.52),angle+.31*sin(phase*.61),.17*sin(phase)+.04,'YXZ')
      leaf.scale.setScalar(s)
      glow.position.copy(leaf.position)
      glow.position.x-=sin(angle)*.246;glow.position.z-=cos(angle)*.246
      glow.scale.setScalar(s*(1+.052*cos(phase)))
      glow.rotation.set(0,angle,-time*.67,'YXZ')
    }
  }
}
