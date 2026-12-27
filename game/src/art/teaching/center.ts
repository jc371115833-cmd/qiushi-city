import * as T from 'three'
import {Geo,Batch,textPlate,canvasMap,flatMat,tint,type P3} from '../core/mesh'
import {type Surfaces} from '../core/surfaces'
import {PALMS} from '../../world/places'
import {TX,TZ,baseY,axis} from '../../world/buildings/theatre'
import {shell,roundHall} from './tangShell'
import {pavingRose,colonnade} from './tangCourt'
import {PI,cos,sin,rng} from '../../math'

function panelMap(){
  const rand=rng(484)
  const texture=canvasMap(384,384,c=>{
    c.fillStyle='#f0f0ed';c.fillRect(0,0,384,384)
    for(let i=0;i<8;i++)for(let j=0;j<16;j++){
      const k=228+Math.floor(rand()*25)
      c.fillStyle=`rgb(${k},${k},${k-1})`;c.fillRect(i*48,j*24,48,24)
      c.fillStyle='#5f686a55';c.fillRect(i*48,j*24,48,1);c.fillRect(i*48,j*24,1,24)
    }
    for(let i=0;i<240;i++){
      c.fillStyle='#392b2108';c.fillRect(rand()*384,rand()*384,rand()*4,rand()*62)
    }
  })
  texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=4
  return flatMat({map:texture})
}
function paneMap(){
  const r=rng(428)
  const texture=canvasMap(512,512,c=>{
    const grad=c.createLinearGradient(0,0,0,512)
    ;['#264352','#507180','#748d93','#475c59','#34474b'].forEach((a,i)=>grad.addColorStop(i/4,a))
    c.fillStyle=grad;c.fillRect(0,0,512,512)
    for(let i=0;i<4;i++){
      const x=i*128
      c.fillStyle=i===2?'#25373fb3':i===0?'#cdedff22':'#050d1226'
      c.fillRect(x,0,128,512)
      for(let j=0;j<20;j++){
        c.fillStyle=r()>.6?'#a9e7f206':'#010f120b'
        c.fillRect(x+j*6.3,0,6,512)
      }
      c.fillStyle='#183241';c.fillRect(x,0,6,512)
      c.fillStyle='#91a3a4';c.fillRect(x+2,0,2,512)
    }
    for(const y of [2,118,377,507]){
      c.fillStyle='#283738';c.fillRect(0,y-3,512,6)
      c.fillStyle='#aebbbb';c.fillRect(0,y-2,512,2)
    }
  })
  return flatMat({map:texture,emissiveMap:texture,emissive:0xffd5a3,emissiveIntensity:0})
}
function palm(trunk:Geo,leaves:Geo,x:number,z:number,h:number,seed:number){
  const rand=rng(seed)
  const p=(s:number):P3=>[x+sin(s*1.1)*.28,h*s,z+.14*s*s]
  const n=Math.ceil(h*2.6)
  for(let i=0;i<n;i++){
    const t=i/n,r=.118+.082*(1-t)
    trunk.rod(p(t),p((i+1)/n),r,r*.95,i%2?'#746149':'#827058',9,false)
    trunk.rod(p(t),p(t+.012),r+.02,r+.006,'#816a51',8,false)
  }
  const [xx,yy,zz]=p(.96)
  trunk.ellipsoid(xx,yy,zz,.32,.51,.29,'#50482b')
  for(let i=0;i<22;i++){
    const a=i*2.3999,fx=cos(a),fz=sin(a),len=1.51+rand()*1.22
    const lift=.35+i*.074+rand()*.24,fall=.65+(23-i)*.076
    const b=(t:number,w=0,drop=0):P3=>[xx+fx*len*t+fz*w,yy+lift*t*(2-t)-fall*t*t-drop,zz+fz*len*t-fx*w]
    for(let j=0;j<6;j++)trunk.rod(b(j/6),b((j+1)/6),.039-j*.005,.032-j*.005,'#6b7a30',4,false)
    const hue=i>13?'#68923e':i<7?'#355a31':'#4a7835'
    for(let j=0;j<15;j++){
      const t=.07+j*.056,s=.21+.4*sin(t*3.14)
      for(const side of [-1,1]){
        const w=side*(s+.08*rand()),u=t+.19*rand(),shade=tint(hue,.72+.41*rand())
        const base=b(t),edge=b(t+.07),tip=b(u+.09,w,s*.65),wing=b(u,w*.77,s*.21)
        leaves.quad(base,edge,tip,wing,shade)
      }
    }
  }
}
function boulder(g:Geo,root:T.Group){
  const x=317.5,z=-278.2,a=-1.24,cs=cos(a),sn=sin(a)
  const rand=rng(7132)
  const p=(u:number,y:number,d:number):P3=>[x+u*cs+d*sn,y,z-u*sn+d*cs]
  const path=[[-3.13,.12],[-3.44,.55],[-3.26,1.25],[-2.86,1.84],[-1.63,2.17],[-.9,2.14],[.18,1.97],[1.76,1.82],[2.54,1.53],[3.13,1.19],[3.23,.8],[3.4,.12]]
  for(let j=0;j<path.length;j++){
    const [l,h]=path[j],[u,k]=path[(j+1)%path.length]
    const shade=tint('#b1a086',.76+rand()*.46)
    g.tri(p(0,1,.66),p(u,k,.63),p(l,h,.63),shade)
    g.tri(p(0,.9,-.91),p(l*.91,h*.91,-.71),p(u*.91,k*.91,-.71),shade)
    g.quad(p(l,h,.63),p(u,k,.63),p(u*1.03,k*1.05,.3),p(l*1.03,h*1.05,.3),shade)
    g.quad(p(l*1.03,h*1.05,.3),p(u*1.03,k*1.05,.3),p(u*.91,k*.91,-.71),p(l*.91,h*.91,-.71),tint('#978871',.83+rand()*.3))
  }
  const sign=textPlate('永谦学生活动中心',4.77,.89,{font:'Brush',color:'#aa2e25',sub:'Y. C. Tang’s Student Centre',width:768})
  sign.position.set(...p(-.21,1.04,.68));sign.rotation.y=a;root.add(sign)
}
export function campusCenter(s:Surfaces){
  const root=new T.Group(),batch=new Batch(),glass=paneMap(),white=panelMap()
  const g=batch.get(s.plain),rand=rng(712)
  const group=new T.Group()
  group.position.set(TX,baseY,TZ);group.rotation.y=-axis;group.userData.surveyed=true
  shell(group,s,white,glass)
  colonnade(group,s,white,glass)
  root.add(group,roundHall(s,white,glass))
  pavingRose(batch,s)
  const plants=batch.get(s.trim)
  boulder(plants,root)
  const grass=batch.get(s.lawn)
  grass.disk(320,.092,-278,9.72,'#d9efb3',36,3.5,7.61)
  for(const [i,[x,z,h]] of PALMS.entries()){
    palm(g,plants,x,z,h,291+i)
    g.pole(x,.11,z,.884,.883,.23,'#b3ad9e',14)
    g.pole(x,.31,z,.81,.81,.052,'#503c26',14)
  }
  for(let i=0;i<26;i++){
    const a=rand()*PI*2,r=rand()*3.2
    batch.get(s.bushes).ellipsoid(322+cos(a)*r,.68,-279+sin(a)*r,.71,.49+.37*rand(),.71,i%3?'#56795a':'#6f282b',10,7)
  }
  batch.finish(root);root.name='永谦学生活动中心'
  return {root,update(night:number){glass.emissiveIntensity=night*1.05}}
}
