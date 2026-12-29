import * as T from 'three'
import {Art,painted,pi} from './art'
import {floods,ground,hoops,lanes,nets,onField,pitch} from './campus'

function paintCourts(){
  const map=painted(2160,960,c=>{
    c.scale(24,24);c.translate(45,20)
    c.fillStyle='#487b69';c.fillRect(-45,-20,90,40)
    c.strokeStyle='#fff5db';c.lineWidth=.092
    const mark=(x:number,y:number,w:number,h:number,color:string)=>{
      c.fillStyle=color;c.fillRect(x,y,w,h);c.strokeRect(x,y,w,h)
    }
    for(const v of lanes){
      c.save()
      c.translate(-29,v)
      mark(-13,-6,26,12,'#b9563d')
      c.strokeRect(-13,-6,13,12)
      c.beginPath();c.arc(0,0,1.8,0,2*pi);c.stroke()
      for(let end=0;end<2;end++){
        mark(-13,-2.3,5.8,4.6,'#37706a')
        c.beginPath();c.arc(-7.2,0,1.8,0,2*pi);c.stroke()
        c.beginPath();c.moveTo(-13,-5.32);c.lineTo(-8.73,-5.32)
        c.arc(-11.2,0,5.87,-1.136,1.136);c.lineTo(-13,5.32);c.stroke()
        c.rotate(pi)
      }
      c.translate(29,0)
      mark(-9,-4.5,18,9,'#cb8664')
      c.strokeRect(-3,-4.5,6,9)
      c.strokeRect(-9,-4.5,9,9)
      c.translate(29,0)
      mark(-11.89,-5.49,23.78,10.98,'#4677a8')
      c.strokeRect(-11.89,-4.11,23.78,8.22)
      c.strokeRect(-6.4,-4.11,12.8,8.22)
      c.strokeRect(-6.4,-4.11,12.8,4.11)
      c.restore()
    }
  })
  map.anisotropy=4
  return map
}

export function courts(a:Art){
  const {x,z,w,d,yaw}=pitch,y=ground(x,z)
  const surface=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshLambertMaterial({map:paintCourts()}))
  surface.rotation.set(-pi/2,yaw,0,'YXZ')
  surface.position.set(x,y+.04,z)
  surface.receiveShadow=true
  a.scene.add(surface)
  const hoop=new T.TorusGeometry(.243,.023,6,32)
  const red=new T.MeshLambertMaterial({color:'#d83d17'})
  for(const {x,z,rim,side,v} of hoops){
    const pt=(u:number)=>onField(-29+side*(12.5-u),v)
    const arm=pt(.6),board=pt(1.0)
    a.box(x,y+1.66,z,.28,3.32,.28,'#235044',undefined,yaw)
    a.box(x,y+.47,z,.51,.92,.5,'#427d68',undefined,yaw)
    a.box(arm.x,y+3.31,arm.z,1.4,.2,.16,'#20473d',undefined,yaw)
    a.rod([x,y+2.36,z],[board.x,y+3.34,board.z],.107,'#2f6250')
    a.box(board.x,y+3.52,board.z,.083,1.09,1.82,'#f7efda',undefined,yaw)
    const outline=pt(1.05)
    for(const s of [-1,1]){
      a.box(outline.x,y+3.28+.209*s,outline.z,.015,.042,.62,'#a53b27',undefined,yaw)
      const q=onField(-29+side*11.45,v+.29*s)
      a.box(q.x,y+3.28,q.z,.016,.44,.04,'#a53b27',undefined,yaw)
    }
    const rimMesh=new T.Mesh(hoop,red)
    rimMesh.rotation.x=pi/2;rimMesh.position.set(rim.x,y+3.05,rim.z);a.scene.add(rimMesh)
    for(let j=0;j<12;j++){
      const net=(r:number,h:number,angle:number)=>[rim.x+Math.cos(angle)*r,y+h,rim.z+Math.sin(angle)*r]
      const t=j*pi/6
      for(const s of [-1,1])a.rod(net(.236,3.05,t),net(.15,2.68,t+s*pi/5),.012,'#eee5cc')
    }
  }
  const grid=painted(256,128,c=>{
    c.strokeStyle='#28382d';c.lineWidth=2
    for(let i=0;i<=256;i+=16){
      c.beginPath();c.moveTo(i,0);c.lineTo(i,128);c.stroke()
      c.beginPath();c.moveTo(0,i);c.lineTo(256,i);c.stroke()
    }
  })
  grid.wrapS=T.RepeatWrapping;grid.repeat.set(5,1)
  const web=new T.MeshLambertMaterial({map:grid,side:T.DoubleSide,transparent:true,depthWrite:false})
  for(const {u,v} of nets){
    const h=u===0?2.37:1.03
    const p=onField(u,v)
    const net=new T.Mesh(new T.PlaneGeometry(11,.94),web)
    net.position.set(p.x,y+h-.47,p.z);net.rotation.y=yaw+pi/2;a.scene.add(net)
    a.box(p.x,y+h,p.z,.043,.065,11.24,'#ffefd6',undefined,yaw)
    for(const end of [-1,1]){
      const post=onField(u,v+end*5.5)
      a.part('post',post.x,y+h/2,post.z,.13,h+.15,.13,'#1f5d55')
    }
  }
  for(const p of floods){
    const lift=ground(p.x,p.z)
    a.part('post',p.x,lift+4.8,p.z,.18,9.6,.18,'#526663')
    a.box(p.x,lift+9.4,p.z,1.93,.14,.24,'#28413f',undefined,yaw)
    for(const offset of [-.62,0,.62]){
      const u=p.x+offset*Math.cos(yaw),v=p.z-offset*Math.sin(yaw)
      a.box(u,lift+9.16,v,.56,.42,.31,'#45524c',undefined,yaw)
      a.box(u,lift+9.16,v,.5,.36,.323,'#fff7ce',a.lantern,yaw)
    }
  }
}
