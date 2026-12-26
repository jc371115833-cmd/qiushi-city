import * as T from 'three'
import {Geo,Batch,textPlate,canvasMap,flatMat,tint,type P3} from './mesh'
import {type Surfaces} from './surfaces'
import {PALMS} from '../places'
import {PI,TAU,cos,sin,dist,lerp,hypot,rng,eachEdge,max,min,type Point} from '../math'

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
  const wall=batch.get(white),windows=batch.get(glass),g=batch.get(s.plain),dark=batch.get(s.metal)
  const lens=batch.get(s.windowLight),rand=rng(712),w='#fffef9'
  const slab=(a:Point,b:Point,h:number,y:number,t:number,color=w)=>wall.wall(a,b,t,y,h,color,2.83)
  const straight=(a:Point,b:Point,floors:number,span:number,core=false)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],len=hypot(dx,dz)
    if(len<.1)return
    const n=max(1,Math.round(len/span)),pitch=len/n,h=4.23*floors
    const pt=(u:number,y:number,v:number):P3=>[a[0]+dx*u/len-dz*v/len,y,a[1]+dz*u/len+dx*v/len]
    const face=(geo:Geo,u:number,v:number,y:number,high:number,off:number,tone:string)=>{
      const uv:[number,number,number,number]=geo===windows?[0,0,1,1]:[0,0,(v-u)/2.83,high/2.83]
      geo.quad(pt(u,y,off),pt(v,y,off),pt(v,y+high,off),pt(u,y+high,off),tone,uv)
    }
    if(core){
      slab(a,b,h,h/2,.47)
      for(let j=1;j<floors;j++)face(g,0,len,j*4.23,.055,.25,'#9a9b91')
      face(wall,0,len,h-1,1.18,.24,'#d1d4d4')
      return
    }
    slab(a,b,.81,.405,.73)
    slab(a,b,.97,h-.14,.94)
    for(let j=0;j<floors;j++){
      const y=j*4.23
      face(wall,0,len,y+.12,.72,.26,'#f9f9f8')
      face(wall,0,len,y+3.69,.74,.26,w)
      for(let k=0;k<n;k++){
        const u=k*pitch
        face(windows,u,u+pitch,y+.83,2.88,.1,rand()>.32?'#ffffff':'#c0c6cb')
        face(wall,u-.26,u+.27,y+.71,3.14,.27,w)
        for(const t of [u-.26,u+.27])g.quad(pt(t,y+.69,.099),pt(t,y+.69,.272),pt(t,y+3.72,.272),pt(t,y+3.72,.099),'#c6cccb')
      }
      g.wall(a,b,.97,y+3.82,.18,'#d8dad7')
      g.wall(a,b,.73,y+3.68,.07,'#969c9e')
    }
  }
  // The arc facing the court is separate from the theatre. Its recessed glazing
  // sits behind continuous, walkable-looking balcony slabs and steel handrails.
  const ringX=355.9,ringZ=-285.46,arc=(theta:number,r:number):Point=>[ringX+sin(theta)*r,ringZ+cos(theta)*r]
  const h=4.23,n=48
  g.pole(ringX,.1,ringZ,16.61,16.61,h*4+.22,'#334450',n)
  for(let i=0;i<n;i++){
    const a=TAU*i/n,b=TAU*(i+1)/n
    const [x,z]=arc(a,18.29)
    for(let j=0;j<4;j++){
      const y=j*h
      const [x0,z0]=arc(a,16.73),[x1,z1]=arc(b,16.73)
      windows.quad([x0,y,z0],[x1,y,z1],[x1,y+h,z1],[x0,y+h,z0],rand()>.55?'#bac9cb':'#f7f7ee')
      const floor=arc(a,18.33),ends=arc(b,18.33)
      slab(floor,ends,.66,y+.33,1.24)
      g.wall(floor,ends,1.37,y+.68,.089,'#8a9ba2')
      g.wall(arc(a,18.92),arc(b,18.92),.057,y+1.12,.055,'#647477')
      if(j>0){
        const p=arc(a,18.83)
        dark.pole(p[0],y+.58,p[1],.03,.03,.57,'#495a61',6)
        g.wall(arc(a,18.89),arc(b,18.89),.036,y+.89,.05,'#a2a4a4')
      }
      if(i%2===0)lens.box(x,y+4.16,z,.81,.054,.215,'#fff5de',a)
    }
    if(i%2===0){
      wall.pole(x,0,z,.268,.268,17.71,w,12,2.8)
      g.pole(x,.04,z,.332,.33,.31,'#abaaa2',12)
    }
  }
  for(let j=1;j<=4;j++){
    g.pole(ringX,h*j-.14,ringZ,19.17,19.18,.26,'#d9dcd8',n)
    g.pole(ringX,h*j-.2,ringZ,18.43,18.55,.14,'#b1b5b1',n)
  }
  wall.pole(ringX,16.94,ringZ,19.19,19.14,1.27,w,n,2.9)
  g.pole(ringX,18.21,ringZ,19.32,19.32,.15,'#c1c7c6',n)
  g.pole(ringX,18.39,ringZ,18.66,17.7,.11,'#959996',n)
  wall.pole(ringX,18.49,ringZ,12.16,12.16,1.1,w,n,2.6)
  const theatre:Point[]=[[308.3,-321.8],[320.1,-320.9],[326.1,-319.8],[331.4,-314.6],[334.6,-309.6],[335.4,-302.2],[335.6,-299],[336.2,-289.7],[353,-284],[373.5,-285],[377.7,-295.4],[374.2,-334.5],[378.8,-337.6],[348.8,-366.6],[306.3,-361]]
  eachEdge(theatre,(a,b,i)=>straight(a,b,4,3.05,[2,3,4,7,11,12,14].includes(i)),true)
  g.floor(theatre,17.29,'#a0a7a8',2.64)
  wall.box(343,18.69,-339.6,43.8,3.1,27.4,'#edeede',.07,2.9)
  g.box(343,20.32,-339.6,44.42,.29,28.03,'#989e9e',.07)
  wall.box(333.7,11.52,-317.2,8.26,23.04,10.41,w,.13,2.6)
  g.box(333.7,23.29,-317.2,8.55,.55,10.73,'#c8c9c5',.13)
  for(let i=0;i<5;i++)g.box(329.3+i*.53,11.6,-311.26-i*.075,.14,22.7,.47,'#838d93',.13)
  // Deep linear theatre canopy and doors, on the side facing the gym.
  for(let i=0;i<11;i++){
    const x=306.65-i*.143,z=-325.21-i*2.86
    windows.box(x,3.6,z,.61,6.85,2.79,'#d1e4ee',.043)
    for(const sign of [-1,1])g.box(x-.382,2,z+sign*.12,.051,1.06,.042,'#c9b996')
    g.box(x-.35,3.9,z,.13,.13,2.87,'#b0b4b9',.043)
    if(i%2===0)wall.pole(x-3.6,.05,z,.28,.29,7.49,w,12,2.4)
  }
  wall.box(305.3,8.61,-339.4,6,2.24,35,w,.052,2.41)
  g.box(305.2,7.53,-339.4,6.5,.33,35.5,'#949fa2',.052)
  g.box(305.2,9.87,-339.4,6.5,.24,35.5,'#d2d6d9',.052)
  for(let j=0;j<4;j++)g.box(304.4,.12+.12*j,-339.4,6.81-j*1.33,.12,34-j*.54,'#c5bdb4',.052)
  const plate=textPlate('永谦学生活动中心',18,1.66,{font:'Brush',color:'#853425',width:1024})
  plate.rotation.y=-PI/2+.052;plate.position.set(302.17,8.7,-339.37);root.add(plate)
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
