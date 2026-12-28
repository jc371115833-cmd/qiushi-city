import * as T from 'three'
import {type Surfaces} from '../core/surfaces'
import {type P3,Batch,canvasMap,tint,flatMat,tileTexture} from '../core/mesh'
import {PI,TAU,sin,cos,rng} from '../../math'
import type {Campus} from '../../world/campus'
import {Paving} from './slopes'
import {flagPaving,flagPost,lawnHedges,lawnBays} from '../../world/scenery/lawn'

const {x:X,z:Z,h:H}=flagPost
function ensign(){
  const map=canvasMap(768,512,c=>{
    c.fillStyle='#e62127';c.fillRect(0,0,768,512)
    c.scale(25.6,25.6)
    const star=(x:number,y:number,r:number,a:number)=>{
      c.fillStyle='#ffdc30';c.beginPath()
      for(let i=0;i<10;i++){
        const b=a+i*PI/5,w=i%2?.381966:1
        c.lineTo(x+cos(b)*r*w,y+sin(b)*r*w)
      }
      c.closePath();c.fill()
    }
    star(5,5,3,-PI/2)
    for(const [x,y] of [[10,2],[12,4],[12,7],[10,9]])star(x,y,1,Math.atan2(5-y,5-x))
  })
  const material=flatMat({map,vertexColors:false,side:T.DoubleSide,emissiveMap:map,emissive:0x4e3836})
  const n=26,m=14,w=2.895,h=w*2/3
  const geo=new T.PlaneGeometry(w,h,n,m)
  const flag=new T.Mesh(geo,material)
  flag.position.set(X+.085,H-.312,Z)
  geo.boundingSphere=new T.Sphere(new T.Vector3(1.11,-.946,0),3.36)
  flag.castShadow=flag.receiveShadow=true
  const pos=geo.getAttribute('position') as T.BufferAttribute
  pos.setUsage(T.DynamicDrawUsage)
  let last=-1
  const update=(time:number,rain:boolean,far:boolean)=>{
    if(Math.abs(last-time)<(far?.09:.022))return
    last=time
    const wind=.718+.115*sin(time*.884)+.146*sin(time*1.89)+(rain?.14:0)
    for(let j=0;j<=m;j++){
      // Integrate along the stripe. The free edge moves while the length of
      // the cloth remains fixed, with extra flutter towards the bottom corner.
      const v=j/m
      let dx=0,dy=-h*v,dz=.023*v
      for(let i=0;i<=n;i++){
        pos.setXYZ(j*(n+1)+i,dx,dy,dz)
        const u=i/n,a=time*(rain?5.92:4.24)-u*9.1+v*.898
        const angle=.27*sin(time*.613)+(.172+.504*u)*sin(a)+.127*sin(a*2.463+v*3.329)*u
        const sag=(.438-.464*wind)*(.766+.297*u)+.089*sin(a+.91)+.163*u*v*sin(a*1.79)
        dx+=w/n*cos(angle)*cos(sag);dy-=w/n*sin(sag);dz+=w/n*sin(angle)*cos(sag)
      }
    }
    pos.needsUpdate=true;geo.computeVertexNormals()
  }
  return {flag,update}
}
function gift(s:Surfaces,b:Batch,root:T.Group){
  const g=b.get(s.plain),stone=b.get(s.masonry),metal=b.get(s.metal)
  const slab='#b9b1a6'
  stone.floor(flagPaving,.071,slab,1.671)
  for(let i=-7;i<=7;i++)g.flat(X+.812*i,.074,Z+.289,.016,7.802,'#8d867e')
  for(let i=-4;i<=4;i++)g.flat(X,.075,Z+.289+.83*i,12.274,.019,'#857e75')
  stone.box(X,.207,Z,1.539,.313,1.304,'#93887b',.01,.968)
  stone.box(X,.341,Z,1.546,.057,1.321,'#aaa298',.01,1.172)
  const base=.371,top=1.461
  const v=(s:number,t:number,j:number):P3=>[X+s*(.339-.065*j),base+(top-base)*j,Z+t*(.334-.062*j)]
  for(const [a,c,e,f] of [[-1,1,1,1],[1,1,1,-1],[1,-1,-1,-1],[-1,-1,-1,1]]){
    stone.quad(v(a,c,0),v(e,f,0),v(e,f,1),v(a,c,1),'#928574',[0,0,.716,1.183])
  }
  stone.box(X,top,Z,.55,.05,.55,'#967f6b',0,1.187)
  metal.box(X,top+.061,Z,.471,.09,.461,'#826254')
  metal.pole(X,top+.088,Z,.143,.068,H-top-.131,'#c4c9ce',16)
  metal.ellipsoid(X,H,Z,.111,.111,.111,'#d1b585',11,7)
  // Tie-off points and the return line behind the pole.
  for(const h of [1.749,2.353]){
    metal.pole(X,h,Z,.154,.152,.059,'#898a87',12)
    metal.box(X-.159,h,Z,.163,.034,.061,'#c6cbc4')
    metal.pole(X-.206,h-.097,Z,.022,.022,.198,'#afb0a9',7)
  }
  for(const d of [-1,1]){
    metal.rod([X-.211,1.746,Z+d*.013],[X-.106,H-.147,Z+d*.016],.009,.008,'#ece3cd',5)
  }
  const text=canvasMap(464,768,c=>{
    const write=(str:string,x:number,size:number,color:string)=>{
      c.textBaseline='middle';c.textAlign='center'
      c.font=`${size>50?400:600} ${size}px ${size>50?'Brush':'serif'}`
      for(const [i,t] of Array.from(str).entries()){
        const y=size>50?34+700*(i+.5)/str.length:(x<200?299:134)+25.31*(i+.5)
        c.fillStyle='#462621';c.fillText(t,x-2,y-2)
        c.fillStyle=color;c.fillText(t,x,y)
      }
    }
    write('祖国万岁',236,162,'#981f17')
    write('浙江大学一九八二届毕业生敬立',78,30,'#87291f')
    write('一九八二年四月一日',389,30,'#87291f')
  })
  const letters=new T.Mesh(new T.PlaneGeometry(.547,1.079),flatMat({map:text,vertexColors:false,alphaTest:.45}))
  letters.rotation.x=-.05681;letters.position.set(X,.911,Z+.312)
  root.add(letters)
}

function paving(){
  const r=rng(37981)
  return tileTexture(canvasMap(512,512,c=>{
    c.fillStyle='#817c76';c.fillRect(0,0,512,512)
    c.lineJoin='round'
    for(let i=0;i<512;i+=64)for(let j=0;j<512;j+=64){
      const v=165+Math.round(21*r())
      c.fillStyle=`rgb(${v+5},${v-1},${v-5})`
      c.fillRect(i+1,j+1,62.53,62.63)
      // Rounded directional grooves, alternating between adjacent tiles.
      c.save();c.translate(i+32,j+32)
      if((i+j)%128)c.rotate(PI*.5)
      for(const step of [0,1]){
        c.strokeStyle=step?'#69584a66':'#fffeecb0';c.lineWidth=1.76
        c.beginPath()
        for(let u=-38;u<32;u+=14){
          const v=u-step*1.61
          c.moveTo(-30,Math.max(-30,v+8));c.lineTo(-9,v+8)
          c.lineTo(6,v+21);c.lineTo(30,v+21)
        }
        c.clip(new Path2D('M-31 -31H31V31H-31Z'))
        c.stroke()
      }
      c.restore()
    }
    const img=c.getImageData(0,0,c.canvas.width,c.canvas.height)
    for(let i=0;i<img.data.length;i+=4){
      const k=(r()+r()-1)*37
      for(let j=0;j<3;j++)img.data[i+j]+=k
    }
    c.putImageData(img,0,0)
  }),8)
}

function walk(b:Batch,s:Surfaces,w:Campus,root:T.Group){
  // The two 118 m surfaces cross a dip in the road. Clip their faces on
  // the terrain grid and mark them as absolute before grading the props.
  const surface=new T.Group(),layer=new Batch(()=>new Paving())
  surface.name='大草坪 · 两侧道路';surface.userData.surveyed=true
  const path=flatMat({map:paving(),aoMap:s.ao})
  const drive=flatMat({map:s.maps.asphalt,aoMap:s.ao,color:new T.Color(.58,.855,1.331)})
  s.lawnStreets.push(path,drive)
  const stones=b.get(s.plain),p=layer.get(path),r=rng(8752)
  const markings=layer.get(s.lines),asphalt=layer.get(drive)
  for(const side of [-1,1]){
    p.flat(19.541*side,.052,-181.72,3.811,118.156,'#fffdf9',0,2.697)
    p.flat(32.39*side,.052,-181.498,3.991,118.511,'#e0dbd3',0,2.697)
    asphalt.flat(25.911*side,.044,-181.72,9.014,118.156,'#ffffff',0,3.815)
    for(const z of lawnBays){
      const x=side*29.043
      for(const k of [-1,1]){
        markings.flat(x,.065,z+k*2.973,2.291,.065,'#d6cec0')
        markings.flat(x-side*1.132,.065,z+k*2.665,.059,.67,'#d6cec0')
      }
    }
    for(const t of w.trees){
      if(t.z> -126||t.z< -240||Math.abs(t.x*side-25.537)>8.4)continue
      const {x,z}=t
      stones.flat(x,.061,z,1.315,1.411,'#554935')
      for(const k of [-1,1]){
        stones.box(x,.066,z+k*.731,1.524,.062,.09,'#928c7f')
        stones.box(x+.709*k,.066,z,.096,.061,1.376,'#9d978a')
      }
      for(let j=0;j<23;j++){
        const a=TAU*r(),f=.353+r()*.352
        stones.flat(x+cos(a)*f,.065+r()*.012,z+sin(a)*f,.068+r()*.077,.045,tint('#936e3b',.31+r()*.927),a)
      }
    }
  }
  layer.finish(surface,false,true);root.add(surface)
}
export function frontLawn(s:Surfaces,w:Campus){
  const root=new T.Group(),b=new Batch(),r=rng(8721)
  gift(s,b,root)
  walk(b,s,w,root)
  const leaves=b.get(s.bushes),stone=b.get(s.masonry),g=b.get(s.plain)
  for(const [x,z,w,d,h] of lawnHedges){
    const red=d<1
    stone.box(x,.076,z,w+.102,.112,d+.122,'#afa995',0,1.368)
    leaves.box(x,h*.543,z,w,h*.762,d,red?'#793835':'#668736',0,1.317)
    const n=Math.ceil(w/.693),m=Math.ceil(d/.735)
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const v=x-w/2+w*(i+.5)/n,u=z-d/2+d*(j+.5)/m
      leaves.ellipsoid(v,h-.05,u,w/n*.798,.123+r()*.123,d/m*.76,
        tint(red?'#923f32':'#7da344',r()*.315+.719),7,4)
    }
  }
  for(const side of [-1,1]){
    for(const [z,d] of [[-124.826,51.402],[-185.087,54.263]]){
      for(let j=0;j<2;j++){
        const x=side*(17.648+j*3.785)
        const n=Math.ceil(d/1.4)
        for(let i=0;i<n;i++)stone.box(x,.061,z-d*(i+.5)/n,.125,.104,d/n,'#c8c2b1',0,1.732)
      }
    }
    for(const z of [-140.217,-166.441,-201.632,-220.761]){
      const x=21.756*side
      g.flat(x,.067,z,.52,1.061,'#85817b')
      for(let j=-4;j<=4;j++)g.flat(x,.071,z+j*.108,.384,.047,'#484339')
    }
  }
  b.finish(root)
  const {flag,update}=ensign()
  root.add(flag)
  return {root,update(x:number,z:number,time:number,rain:boolean){
    const dist=(x-X)**2+(z-Z)**2
    root.visible=dist<355**2
    if(root.visible)update(time,rain,dist>79**2)
  }}
}
