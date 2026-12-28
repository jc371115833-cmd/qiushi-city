import * as T from 'three'
import {Batch,textPlate,tint,canvasMap,flatMat,type P3} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {branchReach,cedarBase,cedarRise} from '../../world/streets/mainEntrance'
import {sites} from '../../world/survey'
import {academyStone} from './academyStone'
import {boundaryStone,oldCamphor} from '../../world/scenery/gardens'
import {TAU,PI,cos,sin,rng} from '../../math'

function sprays(){
  const r=rng(2741)
  const map=canvasMap(384,192,c=>{
    c.lineCap='round'
    function twig(x:number,y:number,len:number,a:number,w:number){
      c.strokeStyle='#afa284'
      const u=cos(a)*len,v=sin(a)*len
      c.beginPath();c.moveTo(x,y);c.lineTo(x+u,y+v);c.lineWidth=w;c.stroke()
      for(let j=0;j<43;j++){
        const f=(j+r())/43
        for(const side of [-1,1]){
          const b=a+side*(.48+r()*1.07),s=(3+r()*12)*(1-f*.57)
          const k=Math.floor(133+r()*122)
          c.strokeStyle=`rgb(${k},${k},${k})`
          c.lineWidth=1+r()*1.28
          const t=x+u*f,q=y+v*f
          c.beginPath();c.moveTo(t,q);c.lineTo(t+s*cos(b),q+s*sin(b));c.stroke()
        }
      }
    }
    twig(6,97,361,0,4)
    for(let j=0;j<24;j++)for(const dir of [-1,1]){
      const t=(j+.75*r())/24,len=(54+52*r())*(1-.63*t)
      twig(9+t*319,95+r()*4,len,dir*(.47+.62*r()),2.7)
    }
  })
  map.anisotropy=4
  return flatMat({map,alphaTest:.31,side:T.DoubleSide})
}
// Replacement cedar in the gate square. Geometry follows the point of the tree,
// independent of the game's camera, traffic paths and entrance spawn.
function gateCedar(root:T.Group,s:Surfaces,b:Batch){
  const g=b.get(s.plain),bark=b.get(s.bark),stone=b.get(s.paving),twigs=b.get(sprays())
  const {x,z}=sites.cedar,r=rng(8502)
  stone.box(x,.097,z,4.84,.136,3.59,'#b4aba0',0,1.54)
  g.box(x,.179,z,4.55,.117,3.29,'#876c50')
  for(const dir of [-1,1]){
    g.box(x,.204,z+1.71*dir,4.68,.166,.155,'#dfd9c9')
    g.box(x+2.34*dir,.204,z,.148,.166,3.56,'#e2d9c5')
    for(let i=0;i<5;i++)g.box(x+(i-2)*.93,.222,z+1.7*dir,.017,.166,.151,'#968e80')
  }
  for(let i=0;i<48;i++){
    g.ellipsoid(x+r()*4.23-2.11,.269,z+r()*2.99-1.49,.16,.085,.094,tint('#886541',.51+r()*.51),6,4)
  }
  const trunk=(h:number):P3=>[x+.053*sin(h*1.2),h,z-.006*h]
  for(let i=0;i<10;i++)bark.rod(trunk(.733*i),trunk(.733*(i+1)),.138-i*.012,.126-i*.012,'#b39677',8,false,1.5)
  for(let i=0;i<126;i++){
    const t=i/126,angle=i*2.4+r()*.54
    const h=cedarBase+t*cedarRise+.044*sin(i*13),size=branchReach(t,r())
    const point=(u:number,side=0):P3=>{
      const p=trunk(h),a=angle+sin(PI*u)*.063
      return [p[0]+u*size*cos(a)-side*sin(a),p[1]+size*(u*u*.24-.143*sin(2.7*u)+.155*t*u),p[2]+u*size*sin(a)+side*cos(a)]
    }
    for(let k=0;k<3;k++)g.rod(point(k/3),point((k+1)/3),(.028-.007*k)*(1-t*.71),(.019-.007*k)*(1-t*.71),'#634d3b',4,false)
    for(let k=0;k<5;k++){
      const a=k*.137+.035,b=a+.42
      const w=size*(.251-.031*k),off=(r()-.5)*w
      const c=tint(t>.7?'#6e986c':'#42694b',.84+.59*r())
      const u=point(a,-w+off),v=point(b,-.56*w+off),l=point(a,w+off),p=point(b,.56*w+off)
      twigs.quad(u,v,p,l,c,[0,0,1,1],[0,1,0])
      const top=point(b,off),bot=point(a,off)
      twigs.quad([bot[0],bot[1]-.145,bot[2]],[top[0],top[1]-.11,top[2]],
        [top[0],top[1]+.16,top[2]],[bot[0],bot[1]+.12,bot[2]],c,[0,0,1,1],[0,1,0])
    }
  }
  for(let i=0;i<3;i++){
    const a=.4+TAU*i/3
    bark.rod([x+cos(a)*1.42,.229,z+sin(a)*1.41],[x+cos(a)*.13,2.73,z+sin(a)*.12],.056,.053,'#d5ac70',7,false,1.5)
  }
  for(let i=0;i<4;i++)g.pole(x,2.46+i*.043,z,.198,.195,.048,'#565446',10)
  // The small identification tag faces the waiting area rather than the gate.
  const placard=textPlate('报 告 树',.642,.315,{color:'#f3e5bc',bg:'#355945',border:'#d4c697',sub:'雪松    Cedrus deodara'})
  placard.position.set(x+1.6,.71,z-.72);placard.rotation.y=1.001;root.add(placard)
  g.box(x+1.59,.461,z-.73,.041,.51,.068,'#323f3a')
}
function oldStone(root:T.Group,b:Batch,s:Surfaces){
  root.add(academyStone())
  const {x,z}=boundaryStone
  const g=b.get(s.plain),light=b.get(s.lit)
  // Small flush lights and stone benches flank the red paving.
  for(const side of [-1,1]){
    const d=z+side*1.644
    b.get(s.masonry).box(x+.974,.2,d,1.622,.413,.398,'#bebbb0',0,.828)
    g.pole(x-3.968,.006,d,.066,.063,.389,'#84908d',8)
    light.pole(x-3.968,.394,d,.055,.061,.055,'#f7da99',8)
    g.pole(x-3.968,.449,d,.067,.018,.052,'#7b827e',8)
  }
  const tree=oldCamphor
  const label=textPlate('樟',.35,.278,{font:'Brush',color:'#f4efda',bg:'#38694a',sub:tree.id,width:192})
  g.box(tree.x-.434,1.437,tree.z+.015,.125,.171,.12,'#554532')
  label.position.set(tree.x-.501,1.451,tree.z+.015);label.rotation.y=-PI/2;root.add(label)
}
export function gateGarden(s:Surfaces){
  const root=new T.Group(),b=new Batch()
  gateCedar(root,s,b);oldStone(root,b,s)
  b.finish(root,true,true)
  return root
}
