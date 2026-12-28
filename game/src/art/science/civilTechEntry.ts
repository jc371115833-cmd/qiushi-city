import {civilTech,drum,ring,porchLight,porchPiers,port as p,flatEdge,civilRail,rampLevel} from '../../world/buildings/civilTech'
import {Front} from '../core/front'
import {type P3} from '../core/mesh'
import {type Zone,letters,contact,ledStrip} from '../retail/shopfront'
import {labGlass} from '../teaching/labGlass'

const nickel='#99a4a3',dark='#36454e',stone='#c3c1b8',flint='#858986'
function roundBay(k:Zone,f:Front){
  const {cap,eave,span,r,segments}=drum
  const arc=(rad:number,i:number,y:number):P3=>{
    const [u,d]=ring(rad,i)
    return f.at(u,y,d)
  }
  const rim=(i:number,v:number)=>arc(span*v,i,cap-(cap-eave)*v*v)
  const [x,,z]=arc(0,0,0)
  k.stone.pole(x,-.532,z,r+.061,r+.061,1.117,flint,segments,2.17)
  k.steel.pole(x,eave-.314,z,span,span,.337,'#687888',segments)
  for(let i=0;i<segments;i++){
    const start=ring(r,i),stop=ring(r,i+1)
    if(Math.max(start[1],stop[1])<0)continue
    const bay=new Front(civilTech.pt(...start),civilTech.pt(...stop))
    const w=bay.len
    const tone=i%4<2?'#7e959f':'#91a9b6'
    bay.face(k.g,w/2,2.263,-.016,w,3.392,dark)
    labGlass(bay,k,w/2,2.207,.015,w-.022,3.151,true,tone)
    bay.face(k.clear,w/2,2.237,.048,w,3.198,'#6896ac')
    bay.box(k.steel,0,2.217,.061,.072,3.351,.144,dark)
    for(const h of [.593,1.274,3.432,3.871])bay.box(k.finish,w/2,h,.058,w+.033,.061,.098,dark)
    bay.box(k.stone,w/2,.581,.056,w+.058,.116,.163,stone,1.72)
  }
  for(let i=0;i<segments;i++){
    k.g.tri(rim(i,0),rim(i,.25),rim(i+1,.25),'#486786')
    for(let j=1;j<4;j++){
      const a=j/4,b=(j+1)/4
      const from=rim(i,a),out=rim(i,b),next=rim(i+1,b)
      k.g.quad(from,out,next,rim(i+1,a),i%3?'#456382':'#516e8d')
      k.metal.rod(out,next,.024,.024,'#708b9f',4,false)
    }
    if(i%2===0)for(let j=0;j<4;j++)k.steel.rod(rim(i,j/4),rim(i,(j+1)/4),.053,.053,'#698197',5,false)
    k.g.rod(arc(span,i,eave-.261),arc(span,i+1,eave-.261),.043,.043,nickel,5,false)
  }
  k.steel.pole(x,cap-.076,z,.379,.296,.188,'#758996',segments)
}

function stair(k:Zone,f:Front){
  const w=p.right-p.left,y=p.landing
  for(let j=0;j<p.steps;j++){
    const d=p.depth-j*p.tread,h=y-(p.steps-1-j)*p.rise
    f.box(k.stone,p.mid,h-.173,d/2,w,.346,d,stone,1.472)
    f.box(k.finish,p.mid,h-.041,d,w,.055,.044,flint)
    f.face(k.finish,p.mid,h-.074,d+.028,w-.079,.017,'#616360')
    for(let i=1;i<7;i++)f.box(k.little,p.left+w*i/7,h+.001,d-.185,.009,.004,.362,'#a4a7a2')
  }
  const {right:a,rampEnd:b,rampIn:c}=p,d=flatEdge
  const edge=(u:number,v:number)=>f.at(u,rampLevel(u,v),v)
  k.stone.quad(edge(a,d),edge(b,d),edge(b,c),edge(a,c),stone,[0,0,(b-a)/2,(d-c)/2])
  for(const v of [c,d]){
    const [l,r]=v===c?[b,a]:[a,b]
    k.stone.quad(f.at(l,-.44,v),f.at(r,-.44,v),edge(r,v),edge(l,v),flint,[0,0,(b-a)/2,.329])
    const u=(i:number)=>civilRail[0]+(civilRail[1]-civilRail[0])*i/6
    for(const h of [.343,.925])f.line(k.steel,[u(0),rampLevel(u(0),v)+h,v],[u(6),rampLevel(u(6),v)+h,v],.039,nickel,7)
    for(let i=0;i<=6;i++){
      const x=u(i),y=rampLevel(x,v)
      f.line(k.steel,[x,y-.013,v],[x,y+.933,v],.036,nickel)
      f.box(k.finish,x,y+.027,v,.149,.063,.144,flint)
    }
  }
}

function vestibule(k:Zone,f:Front){
  const u=p.mid,b=p.landing,y=p.soffit,span=p.right-p.left
  f.box(k.stone,u,(b+y)/2,.131,span+.233,y-b,.436,'#696d6c',2.238)
  const step=(span-1.29)/6,mid=b+1.609
  f.face(k.g,u,mid,.356,span-1.207,3.267,dark)
  for(let j=0;j<6;j++){
    const a=u+(j-2.5)*step
    labGlass(f,k,a,mid,.363,step-.023,3.122,true,'#72868c')
    f.face(k.clear,a,mid,.391,step-.02,3.102,'#81a6b3')
    f.box(k.g,a-step/2,mid,.422,.077,3.27,.092,nickel)
    for(const h of [.101,1.18,2.43,3.193]){
      const band=h===1.18
      f.box(k.finish,a,b+h,.421,step,band?.13:.093,.089,band?'#31587a':nickel)
      if(band)for(let i=-3;i<=3;i++)f.face(k.little,a+i*.089,b+h,.468,.042,.026,'#ebeae3')
    }
    if(j===2||j===3){
      const x=u+Math.sign(a-u)*.164
      f.line(k.steel,[x,b+.79,.57],[x,b+1.63,.57],.028,'#ddd8c3',8)
      for(const h of [.868,1.557])f.line(k.finish,[x,b+h,.445],[x,b+h,.574],.021,nickel)
    }
  }
  for(const dir of [-1,1]){
    const x=u+dir*(span/2-.231)
    f.box(k.stone,x,(b+y)/2,.299,.774,y-b,.601,'#a9aaa5',1.347)
    f.box(k.finish,x,b+.188,.322,.854,.419,.66,flint)
    for(let j=1;j<6;j++)f.face(k.finish,x,b+.554*j,.603,.77,.019,'#6c7370')
    contact(f,k,x,b,.754,1.334,1.193)
  }
  f.box(k.g,u,y+.078,p.reach/2,span+.884,.16,p.reach,'#c6c6bb')
  f.box(k.stone,u,p.canopy-.099,p.reach/2,span+1.048,.217,p.reach+.094,'#c9c6b7',2.077)
  for(let i=-3;i<=3;i++)f.box(k.finish,u+i*1.029,y-.007,p.reach/2,.027,.017,p.reach-.15,'#9f9c92')
  for(let i=-1;i<=1;i++)ledStrip(f,k,u+i*2.217,y-.036,1.895,.13,1.726)
  for(const {u:x,d,w} of porchPiers){
    f.box(k.stone,x,(b+y)/2,d,w,y-b,w,'#ded8c6',2.468)
    f.box(k.stone,x,b+.104,d,w+.092,.227,w+.092,'#aca893',1.816)
    f.box(k.finish,x,y-.047,d,w+.103,.094,w+.103,'#b9b6ac')
    for(let j=1;j<=3;j++)f.face(k.finish,x,b+j*.79,d+w/2+.003,w,.009,'#8c8f89')
    contact(f,k,x,b,d,1.077,1.264)
  }
  const warm='#d9d3bc'
  f.box(k.stone,u,p.canopy-.056,p.reach+.021,span+.931,.618,.322,warm,2.183)
  f.box(k.stone,u,p.canopy+.263,p.reach+.021,span+.992,.054,.361,flint,1.82)
  letters(f,k,u,p.canopy-.033,p.reach+.189,4.395,.513,'土木科技楼','#74523a','#cfc9b1')
  const [lx,,lz]=f.at(porchLight[0],0,porchLight[1])
  const lamp='#303338'
  k.steel.pole(lx,-.278,lz,.083,.052,3.07,lamp,10)
  k.steel.pole(lx,-.238,lz,.163,.12,.354,lamp,10)
  k.steel.pole(lx,2.789,lz,.069,.218,.166,lamp,8)
  k.bright.pole(lx,2.948,lz,.171,.307,.413,'#d9ddcc',8)
  k.steel.pole(lx,3.359,lz,.349,.124,.091,lamp,8)
  for(const s of [-1,1])for(const j of [-1,1]){
    k.metal.rod([lx+s*.131,2.948,lz+j*.131],[lx+s*.212,3.361,lz+j*.212],.022,.018,lamp,5)
  }
  contact(f,k,u,b,.714,span-.82,1.566)
}
export function civilTechEntry(k:Zone,f:Front){
  roundBay(k,f)
  stair(k,f)
  vestibule(k,f)
}
