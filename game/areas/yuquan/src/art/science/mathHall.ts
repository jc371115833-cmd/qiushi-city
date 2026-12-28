import * as T from 'three'
import {alcoves,foyer as y,gateAxis,doorPlane,maths,soffit,stacks,tables} from '../../world/buildings/mathCentre'
import {ease,clamp} from '../../math'
import {abovePad} from '../../world/grades'
import {Front} from '../core/front'
import {flatMat,Geo} from '../core/mesh'
import {contact,ledStrip,type ShopKit,type Zone} from '../retail/shopfront'
import type {Visitor} from '../core/doorStrips'
import {gallery} from './mathGallery'
import {bookSpines} from '../library/libraryKit'
import {liftDoors} from './mathTerraces'
const oak='#b88554',walnut='#804e36',ink='#293e3d',sage='#9baba0'
function readingTables(f:Front,k:Zone){
  for(const [u,d] of tables){
    f.box(k.inside,u,y+.754,d,3.248,.094,1.277,oak)
    contact(f,k,u,y,d,4.23,3.97)
    for(const s of [-1,1]){
      f.box(k.inside,u+s*1.403,y+.363,d,.084,.724,1.126,walnut)
      f.box(k.metal,u+s*1.15,y+1.035,d,.035,.5,.057,ink)
      for(const i of [-1,1]){
        const x=u+s*.802,z=d+i*.998
        f.box(k.inside,x,y+.432,z,.56,.077,.509,'#7d5335')
        f.box(k.inside,x,y+.738,z+.232*i,.564,.364,.061,'#a97545')
        for(const dx of [-.214,.214]){
          f.box(k.metal,x+dx,y+.311,z+.18*i,.035,.64,.031,ink)
          f.box(k.metal,x+dx,y+.219,z-.19*i,.035,.437,.031,ink)
        }
        if(i===1&&s===-1)continue
        f.box(k.fixtures,x,y+.826,d+.412*i,.312,.047,.341,i>0?sage:ink)
        f.box(k.fixtures,x,y+.824,d+.412*i,.307,.028,.347,'#f0e4c9')
        f.box(k.fixtures,x+.027,y+.852,d+.433*i,.186,.006,.055,'#e6d3a3')
      }
    }
    f.box(k.metal,u,y+1.328,d,2.79,.191,.308,'#29655c')
    f.box(k.bright,u,y+1.246,d,2.679,.043,.336,'#ffdc93')
    f.box(k.inside,u,y+1.347,d,2.815,.019,.317,'#cca664')
  }
}
function shelves(f:Front,k:Zone){
  for(const [i,u] of stacks.entries()){
    f.box(k.inside,u,y+1.07,-12.505,.598,2.118,6.117,'#372f2c')
    for(let j=0;j<=6;j++)f.box(k.inside,u,y+.105+.337*j,-12.501,.717,j===6?.077:.045,6.113,oak)
    for(let j=0;j<6;j++){
      const z=-9.454-1.222*j
      f.box(k.inside,u,y+1.086,z,.713,2.156,.064,j%5?walnut:oak)
    }
    contact(f,k,u,y,-12.471,1.502,7.766)
    f.panel(k.signs,u,y+1.679,-9.409,.49,.387,['分析','几何','概率','拓扑'][i],
      {color:'#f1e2b9',bg:'#28493f',sub:'YSX   /   0'+(i+1),width:136})
  }
}
export function mathBooks(shops:ShopKit,f:Front){
  const g=new Geo()
  for(const [i,u] of stacks.entries())for(const s of [-1,1]){
    const edge=u+.318*s
    for(let j=0;j<6;j++)for(let n=0;n<2;n++){
      const row=(i+j+Math.abs(3*s+j)+n)%8
      const a=-12.506+3.049*n,z=a-3.049
      const low=y+.127+.337*j,h=low+.303
      const left=s<0?z:a,right=s<0?a:z
      const start=(.26*n+j*.15+i*.131)% .412
      g.quad(f.at(edge,low,left),f.at(edge,low,right),f.at(edge,h,right),f.at(edge,h,left),
        '#fff4e2',[start,row/8+.002,start+.558,(row+1)/8-.004])
    }
  }
  const material=flatMat({map:bookSpines(),emissive:0xffffff,emissiveMap:bookSpines(),emissiveIntensity:.316})
  const mesh=g.mesh(material,false,true)
  shops.root.add(mesh)
  return mesh
}
function sideGlass(f:Front,k:Zone,a:number,b:number){
  const n=Math.ceil((b-a)/1.438),w=(b-a)/n,m=(a+b)/2,h=soffit-y
  for(const [low,high] of [[-.84,y+.89],[y+2.854,soffit]])f.box(k.inside,m,(low+high)/2,-1.317,b-a,high-low,.292,'#d9cbb4')
  f.box(k.inside,m,y+.89,-1.257,b-a,.089,.519,oak)
  f.box(k.inside,m,y+.092,-1.478,b-a,.169,.08,'#71594a')
  for(let i=0;i<=n;i++){
    f.box(k.metal,a+i*w,y+h*.55,-1.338,.062,2.088,.129,'#6a6a60')
    if(i!==n){
      const x=a+w*(i+.5)
      f.face(k.clear,x,y+1.867,-1.31,w,1.952,'#98bac4')
      f.box(k.finish,x,y+2.49,-1.33,w,.055,.11,'#747872')
      for(let j=0;j<4+i%4;j++)f.box(k.little,x,y+2.791-j*.064,-1.489,w-.017,.049,.071,'#f0e0c9')
    }
  }
}
function hallSigns(f:Front,k:Zone){
  const entrance=new Front(maths.pt(26.949,-4.985),maths.pt(26.949,-10.121))
  entrance.box(k.inside,2.56,y+2.995,.02,4.598,.748,.18,walnut)
  entrance.panel(k.signs,2.56,y+2.999,.119,3.536,.489,'数学科学图书馆',
    {sub:'YSX    /    MATHEMATICS LIBRARY',color:'#ffe1ae',emissive:.46})
  entrance.panel(k.signs,4.985,y+1.655,.048,.48,.77,'室内阅览',{sub:'不外借',bg:'#2b534d',width:165})
  f.box(k.inside,38.637,y+1.713,-16.83,9.141,3.34,.149,'#aa825a')
  for(let j=0;j<55;j++)f.box(k.finish,34.165+j*.166,y+1.693,-16.734,.061,3.322,.087,walnut)
  f.box(k.inside,38.677,y+1.949,-16.671,6.137,1.228,.123,'#3a5953')
  f.panel(k.signs,38.678,y+1.975,-16.597,5.772,1.018,'数学科学研究中心',
    {sub:'CENTER OF MATHEMATICAL SCIENCES',color:'#fde9b6',width:768,emissive:.47})
  f.panel(k.signs,33.037,y+1.739,-16.787,1.71,.61,'← 格架露台',
    {sub:'LIFT   /   6F',color:'#fffbe1',bg:'#375950',width:256})
  const back=new Front(maths.pt(36.87,-5.357),maths.pt(44.13,-5.357))
  back.box(k.metal,3.63,y+2.74,0,3.642,.475,.073,'#2c4742')
  back.panel(k.signs,3.63,y+2.743,.047,3.485,.437,'← 图书馆   ↑ 电梯   摆波 →',{width:512,color:'#fff6d3',emissive:.49})
  for(const u of [2.13,5.13])back.box(k.metal,u,y+3.181,0,.034,.476,.034,ink)
}
function vestibule(f:Front,k:Zone){
  const u=gateAxis,d=doorPlane
  for(const s of [-1,1]){
    const a=u+s*2.809
    f.face(k.clear,a,y+1.298,d,2.054,2.571,'#aac8be')
    f.box(k.metal,a,y+1.102,d,2.03,.102,.029,'#28514d')
    for(let j=-4;j<=4;j++)f.box(k.little,a+j*.187,y+1.099,d,.042,.038,.038,'#ead9a3')
    for(const b of [1.797,3.811])f.box(k.metal,u+s*b,y+1.622,d,.069,3.24,.125,'#707268')
    f.box(k.inside,a,y+.104,d,2.037,.207,.119,'#81857e')
  }
  f.box(k.metal,u,y+2.633,d,7.697,.16,.232,'#67675a')
  f.face(k.clear,u,y+2.995,d,7.692,.64,'#8dbcb9')
  f.box(k.inside,u,y+2.973,d,3.243,.553,.086,'#5f5547')
  f.panel(k.signs,u,y+2.973,d+.053,2.781,.42,'数学科学研究中心',{color:'#f9e8c3',width:432})
  f.box(k.inside,u,y+.015,d-.193,3.878,.021,1.579,'#24413f')
  for(let j=0;j<13;j++)f.box(k.little,u,y+.028,d-.947+j*.124,3.812,.005,.036,'#406361')
}
export function mathHall(f:Front,k:Zone){
  for(const [i,[a,b,c,d]] of alcoves.entries()){
    if(i===3||i===4){sideGlass(f,k,a,b);continue}
    f.box(k.inside,(a+b)/2,(soffit+y)*.5,(c+d)*.5,b-a,soffit-y,d-c,'#e7d9be')
    f.box(k.inside,(a+b)/2,y+.113,(c+d)*.5,b-a+.068,.226,d-c+.073,'#7d6852')
  }
  f.box(k.tile,32.04,y-.363,-9.091,31.402,.728,15.689,'#f3e4d2',6.051)
  f.box(k.inside,32.04,soffit-.023,-9.091,31.41,.051,15.68,'#f4ead9')
  for(let a=17.11;a<47;a+=1.828)f.box(k.finish,a,soffit-.052,-9.091,.025,.014,15.61,'#b5a68a')
  for(let a=-16.45;a< -1;a+=1.474)f.box(k.finish,32.04,soffit-.052,a,31.396,.013,.026,'#b5a68a')
  for(let i=0;i<8;i++)for(let j=0;j<4;j++)ledStrip(f,k,19.01+i*3.704,soffit-.147,-3.177-j*3.745,1.189,.37)
  for(const u of [28.191,35.846,39.192,41.794])f.box(k.finish,u,y+.007,-9.17,.053,.008,15.476,'#998364')
  for(const d of [-5.724,-8.967,-14.146])f.box(k.finish,37.146,y+.008,d,19.793,.008,.048,'#998364')
  gallery(f,k);vestibule(f,k);readingTables(f,k);shelves(f,k);hallSigns(f,k)
  liftDoors(f,k,false)
}
export function mathDoors(shops:ShopKit,f:Front){
  const root=new T.Group(),books=mathBooks(shops,f)
  const leaves=[-1,1].map(s=>{
    const leaf=new T.Group(),glass=new Geo(),frame=new Geo()
    glass.box(0,1.286,0,1.747,2.547,.021,'#a3d2d3')
    for(const x of [-.877,.877])frame.box(x,1.282,0,.053,2.553,.067,'#979887')
    for(const h of [.068,1.102,2.499])frame.box(0,h,0,1.801,.132,.044,h===1.102?'#345955':'#b1a892')
    for(const z of [-.091,.091])frame.box(-.72*s,1.227,z,.043,.711,.028,'#cfae69')
    for(let j=-3;j<=3;j++)frame.box(j*.18,1.102,0,.036,.037,.048,'#dcc99e')
    leaf.add(glass.mesh(shops.pane,false,false),frame.mesh(shops.s.metal))
    root.add(leaf)
    return {s,leaf}
  })
  root.position.set(...f.at(gateAxis,y,doorPlane+.123))
  root.rotation.y=f.yaw;shops.root.add(root)
  let slide=0
  return (x:number,z:number,dt:number,p?:Visitor)=>{
    const {u,d}=maths.toLocal(x,z)
    root.visible=books.visible=Math.abs(u-34)<45&&Math.abs(d+7)<43
    if(!root.visible){slide=0;return}
    let target=0
    if(p&&abovePad(p)<3.16){
      const v=maths.toLocal(p.x,p.z)
      if(Math.abs(v.u-gateAxis)<3.74)target=clamp((4.711-Math.abs(v.d-doorPlane))*.78)
    }
    const camera=1-clamp((Math.abs(d-doorPlane)-.63)*1.39)
    if(Math.abs(u-gateAxis)<2.62)target=Math.max(target,camera)
    slide=ease(slide,target,slide>target?4.26:14.77,dt)
    for(const {s,leaf} of leaves)leaf.position.x=s*(.898+slide*1.774)
  }
}
