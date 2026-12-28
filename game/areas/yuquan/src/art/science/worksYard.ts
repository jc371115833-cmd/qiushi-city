import {Front,fronts} from '../core/front'
import {aircon,type ShopKit,type Zone} from '../retail/shopfront'
import {levelWork} from '../teaching/labEntry'
import {labGlass} from '../teaching/labGlass'
import {padY} from '../../world/grades'
import {works,charge,barrelBase,worksBlocks,worksTrees} from '../../world/buildings/instrumentWorks'
import {barrelFront,barrelHall} from './barrelHall'
import {factoryWindow} from './worksWindows'

const ink='#3a4548',green='#256557',white='#e8e6d6'
const {u,d,width,depth,height:h}=charge
const shelter=new Front(works.pt(u-width/2,d),works.pt(u+width/2,d))

function chargingPoint(k:Zone){
  const f=shelter,m=width*.5,y=h-.156
  f.box(k.steel,m,1.266,-1.157,width,.394,.119,green)
  f.box(k.stone,m,.046,-1.176,width,.342,.271,'#b9ad94',1.76)
  f.box(k.steel,m,y,0,width,.153,depth,ink)
  f.box(k.steel,m,h-.063,0,width+.076,.127,depth+.073,'#6f9986')
  for(let i=0;i<=8;i++)f.box(k.metal,i*width/8,h+.019,0,.038,.057,depth+.092,white)
  for(const x of [.149,width-.149]){
    f.box(k.steel,x,h/2-.173,-.901,.11,h+.216,.117,green)
    f.box(k.stone,x,.095,-.901,.241,.534,.245,'#b3ad9f',.591)
    f.line(k.steel,[x,1.798,-.899],[x,y,.373],.069,green,4)
    for(let j=0;j<4;j++)f.box(k.finish,x,.539+.169*j,-.9,.118,.081,.132,'#eaa542')
  }
  for(let i=0;i<4;i++){
    const x=m+(i-1.5)*1.185
    f.box(k.finish,x,1.32,-1.064,.293,.184,.083,white)
    f.box(k.bright,x-.062,1.35,-1.017,.113,.033,.02,i===2?'#80fb94':'#ed7a4d')
    for(const s of [-1,1])f.box(k.little,x+.078+s*.028,1.298,-1.018,.015,.056,.012,ink)
  }
  f.box(k.steel,m,h-.166,depth*.5+.015,width,.342,.098,green)
  f.panel(k.signs,m,h-.161,depth*.5+.071,2.663,.231,'科工楼  ·  电动自行车充电点',{color:white,width:531})
  f.box(k.bright,m,y-.093,-.276,.976,.054,.127,'#fffada')
}


type Annex=typeof worksBlocks[number]
function serviceDoor(k:Zone,f:Front,x:number,datum:number){
  const [px,,pz]=f.at(x,0)
  const h=padY(px,pz)-datum+.026
  f.box(k.g,x,h+1.174,.099,2.771,2.597,.236,'#474240')
  for(const s of [-1,1]){
    f.box(k.steel,x+s*.603,h+1.124,.245,1.184,2.514,.063,'#616d6d')
    labGlass(f,k,x+s*.61,h+1.724,.289,.967,.994,true,'#9babb1')
    f.box(k.metal,x+s*.154,h+1.071,.35,.14,.038,.124,white)
  }
  f.box(k.stone,x,h+2.563,.291,3.087,.179,.874,'#a9a291',.92)
}
function colonnade(k:Zone,f:Front,b:Annex){
  const levels=b.levels,n=11,w=f.len/n
  for(let i=0;i<=n;i++){
    const x=i*w
    if(i===0||i>4)f.box(k.stucco,x,b.h/2-.718,.281,.238,b.h+1.366,.558,white,1.87)
    else f.box(k.stucco,x,b.h*.5+3.718,.281,.238,b.h-7.485,.558,white,1.87)
  }
  for(let j=0;j<levels;j++){
    const y=j*b.h/levels
    for(let i=0;i<n;i++){
      if(j<2&&i<4)continue
      const x=(i+.5)*w
      if(j===0&&i===6)serviceDoor(k,f,x,b.datum)
      else factoryWindow(k,f,x,y+1.763,w-.709,1.923,3,i+j)
      if(j)f.box(k.stucco,x,y+.253,.344,w,.762,.27,white,1.894)
    }
  }
}
function annex(k:Zone,b:Annex){
  const {id,h,levels,datum}=b
  const side=fronts(b.p)
  const tin=id===-8305||id===-8308||id===-8309,grey=id===-8303||id===-8306
  const wall=grey?'#c9c6b7':tin?'#b9afa0':id===-8307?'#dfc28f':'#d2b49d'
  const cap=tin?id===-8308?'#806179':'#437893':grey?'#8a857d':'#856655'
  k.stone.floor(b.p,h-.031,cap,3.547)
  side.forEach((s,j)=>{
    const w=s.len
    if(id===-8304&&j===4)return
    s.face(k.stucco,w/2,(h-2.085)/2,0,w,h+2.085,wall,4.27)
    s.box(k.g,w/2,h-.125,.036,w+.047,.247,.176,cap)
    s.box(k.finish,w/2,h-.249,.117,w+.149,.077,.283,'#c9c0ae')
    s.face(k.stone,w/2,-.509,.023,w,2.722,'#837b70',2.23)
    if(id===-8303&&j===1){colonnade(k,s,b);return}
    const n=Math.max(1,Math.floor(w/(id===-8307?4.814:3.674)))
    const span=w/n
    if(w<2.87)return
    const loading=id===-8305?2:id===-8308?3:0
    for(let level=0;level<levels;level++){
      const y=(level+.533)*h/levels
      for(let i=0;i<n;i++){
        const x=span*(i+.5)
        if(!level&&j===loading&&i===Math.floor(n/2)){serviceDoor(k,s,x,datum);continue}
        const ww=Math.min(span*.719,3.699)
        if(level&&(i+j)%4===0&&!tin)aircon(s,k,x+.461,y-1.188,.299,.821)
        const high=grey?1.64:1.926
        s.face(k.g,x,y,.044,ww+.128,high+.112,ink)
        labGlass(s,k,x,y,.061,ww,high,false,grey?'#b8c1bc':'#b6b4a2')
        s.face(k.finish,x,y,.081,.056,high,white)
        s.box(k.finish,x,y-high/2,.103,ww+.178,.077,.223,'#aea99b')
      }
    }
    if(w>5.671){
      s.line(k.steel,[w-.381,-1.379,.186],[w-.381,h-.123,.186],.066,'#b4ae9d')
      for(let j=0;j<levels;j++)s.box(k.metal,w-.381,(j+.35)*h/levels,.119,.143,.06,.181,ink)
    }
  })
  if(tin)for(let x=b.p[0][0]+.319;x<b.p[1][0];x+=.478){
    const a=b.p[0][1],c=b.p[2][1]
    k.metal.box(x,h,(a+c)*.5,.036,.106,a-c,cap)
  }
}
function yardSurface(k:Zone){
  for(const [x,z] of worksTrees.slice(0,5)){
    k.stone.disk(x,.044,z,.992,'#b8b4a5',16,1.65)
    k.finish.disk(x,.047,z,.873,'#493e32',16,1)
    for(let i=0;i<24;i++){
      const a=Math.PI*i/12,dx=Math.sin(a),dz=Math.cos(a)
      k.metal.box(x+.667*dx,.056,z+.667*dz,.062,.029,.425,'#4e5248',a)
    }
    k.shadow.flat(x,.06,z,2.506,2.484,'#1d221c')
  }
  for(let j=0;j<=4;j++){
    const p=works.pt(u+(j-2)*1.189,d+.116)
    k.finish.flat(p[0],.044,p[1],.066,2.354,'#e4dfb9')
  }
  for(let j=0;j<4;j++){
    const [x,z]=works.pt(u+(j-1.5)*1.189,d+1.273)
    k.finish.flat(x,.044,z,1.184,.052,'#e4dfb9')
    k.shadow.flat(x,.04,z-1.956,1.694,1.411,'#221f1c')
  }
  for(const [x,z] of [[-179.69,-69.564],[-200.593,-85.823],[-215.462,-86.335],[-226.709,-95.443]]){
    k.finish.flat(x,.05,z,.663,.381,'#504b44')
    k.finish.flat(x,.052,z,.607,.346,'#2c3030')
    for(let i=-4;i<=4;i++)k.metal.box(x+.064*i,.054,z,.032,.007,.362,'#706f66')
  }
}
export function worksYard(kit:ShopKit){
  kit.zone(barrelFront,k=>{
    yardSurface(k)
    levelWork(k,barrelBase,()=>barrelHall(k))
    levelWork(k,padY(...works.pt(u,d)),()=>chargingPoint(k))
  },79)
  for(const bs of [worksBlocks.slice(2,5),worksBlocks.slice(5)]){
    const root=fronts(bs[0].p)[0]
    kit.zone(root,k=>{
      for(const b of bs)levelWork(k,b.datum,()=>annex(k,b))
    },94)
  }
}
