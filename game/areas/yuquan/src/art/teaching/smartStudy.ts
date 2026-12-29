import {PI,cos,sin} from '../../math'
import {studyFurniture,studyDesks,type HallNumber} from '../../world/buildings/studyDesks'
import {loungeDesks} from '../../world/buildings/studyWings'
import {Geo,canvasMap,basicMat} from '../core/mesh'
import {type RoomKit,loc} from '../library/libraryKit'
import {textbook} from '../library/libraryShelves'

// The fourth hall uses paired white tables and nesting chairs on castors.
// Both the small room and the hall share the same player pose and hit box.
const white='#f8fafb',shell='#eef3f4',frame='#424e56',rubber='#242e38',alloy='#bac6cb'
const deskSize=studyFurniture[0]

function chair(k:RoomKit,u:number,h:number,d:number){
  const part=(x:number,y:number,z:number)=>loc(u+x,h+y,d+z)
  k.glowPatch(u,h+.017,d,.858,.827,'#293c49',true)
  for(const s of [-1,1]){
    const x=s*.223
    for(const t of [-1,1]){
      const z=t*.206
      k.solid.rod(part(x-.018,.031,z),part(x+.018,.031,z),.031,.031,rubber,6)
      k.solid.rod(part(x,.048,z),part(x,-t*.009+.423,-t*.161),.016,.016,shell,5)
    }
    k.solid.rod(part(x*.98,.398,-.157),part(x*.9,.72,-.217),.019,.017,shell,5)
    k.box(u+x,h+.635,d-.063,.046,.033,.266,white)
    k.box(u+x,h+.539,d+.042,.024,.189,.035,alloy)
    const hinge=(y:number,z:number)=>part(x+s*.017,y,s*z)
    k.solid.quad(hinge(.231,-.022),hinge(.231,.022),hinge(.275,.022),hinge(.275,-.022),frame)
  }
  k.box(u,h+.415,d,.465,.043,.397,shell)
  k.box(u,h+.444,d+.006,.448,.025,.378,'#a5adaf')
  // Tapered corners and a slight rearward rake on the moulded shell.
  const profile=[[.591,.171,-.186],[.645,.223,-.193],[.824,.232,-.236],[.873,.189,-.246]]
  const rows=profile.map(([y,x,z])=>[part(-x,y,z),part(x,y,z),part(x,y,z-.027),part(-x,y,z-.027)])
  for(let i=1;i<rows.length;i++){
    const lo=rows[i-1],hi=rows[i]
    for(let j=0;j<4;j++){
      const next=(j+1)%4
      k.solid.quad(lo[next],lo[j],hi[j],hi[next],j%2?alloy:shell)
    }
  }
  const a=rows[0],b=rows[rows.length-1]
  k.solid.quad(a[0],a[1],a[2],a[3],alloy)
  k.solid.quad(b[3],b[2],b[1],b[0],white)
}

export function smartDesk(k:RoomKit,u:number,d:number,seed:number,h=0){
  const {w}=deskSize,y=h+.751
  k.glowPatch(u,h+.016,d,1.73,1.296,'#2b4152',true)
  k.box(u,y-.014,d,w,.028,.578,white)
  k.box(u,y-.048,d,w-.012,.041,.564,frame)
  k.box(u,h+.379,d+.056,.238,.642,.26,'#63717c')
  k.box(u,h+.38,d-.071,.222,.599,.028,'#919da5')
  for(const s of [-1,1]){
    k.box(u+s*.213,h+.054,d+.032,.467,.048,.083,frame)
    k.box(u+s*.419,h+.031,d+.024,.063,.06,.455,frame)
    for(let j=0;j<4;j++){
      const x=u+s*(.028+j*.018),z=d-.087
      k.solid.quad(loc(x-.005,h+.169,z),loc(x+.005,h+.169,z),loc(x+.005,h+.311,z),loc(x-.005,h+.311,z),frame)
    }
  }
  chair(k,u,h,d-.45)
  if(seed%7===0){
    const x=u-.165
    k.box(x,y+.009,d,.351,.018,.231,alloy)
    k.solid.flat(x,y+.019,-d-.029,.306,.119,rubber)
    k.solid.flat(x,y+.019,-d+.073,.104,.057,'#859299')
    k.box(x,y+.093,d+.108,.32,.168,.017,frame)
    k.box(x,y+.093,d+.097,.3,.154,.006,'#88b2c8')
    k.box(x,y+.093,d+.093,.227,.133,.004,'#f5fcff')
  }else if(seed%4===0){
    textbook(k,u+.262,y+.004,d,seed,.093)
    k.box(u-.086,y+.006,d,.247,.012,.32,'#fffdf2',-.117)
    k.box(u-.04,y+.018,d,.013,.012,.15,'#395972',.384)
  }
}

// One screen surface per room, sharing a single standby image. All bezels,
// rails and lights remain part of the normal room geometry batches.
function standby(){
  return basicMat({map:canvasMap(512,288,c=>{
    const g=c.createLinearGradient(0,0,34,288)
    g.addColorStop(0,'#497caa');g.addColorStop(.66,'#a5d1ed');g.addColorStop(1,'#648fbd')
    c.fillStyle=g;c.fillRect(0,0,512,288)
    c.fillStyle='#dceeff55';c.fillRect(0,248,512,1)
    c.fillStyle='#f2fbffcc';c.font='20px "Microsoft YaHei",sans-serif'
    c.textAlign='center';c.fillText('浙江大学',256,141)
    for(let i=0;i<5;i++)c.fillRect(210+i*22,161,5,3)
    for(let i=0;i<6;i++)c.fillRect(34+i*17,263,9,8)
    c.fillRect(443,264,41,6)
  })})
}
let screenMat:ReturnType<typeof standby>
function display(k:RoomKit,geo:Geo,u:number,y:number,d:number,width:number,angle:number){
  const c=cos(angle),s=sin(angle),height=width*9/16
  const face=(x:number,v:number)=>loc(u+c*x+s*.058,y+v,d+s*x-c*.058)
  k.box(u,y,d,width+.091,height+.105,.108,rubber,angle)
  k.box(u,y+height/2+.096,d,width*.8,.082,.116,alloy,angle)
  k.box(u+s*.062,y+height/2+.094,d-c*.062,.066,.034,.012,rubber,angle)
  k.box(u+s*.062,y-height/2-.036,d-c*.062,width*.26,.015,.018,alloy,angle)
  const a=width/2,b=height/2
  geo.quad(face(-a,-b),face(a,-b),face(a,b),face(-a,b),'#ffffff')
}
function hangScreens(k:RoomKit,geo:Geo){
  k.group.add(geo.mesh(screenMat??=standby(),false,false))
}

function writingWall(k:RoomKit,x:number,y:number,d:number,w:number){
  k.box(x,y,d,.071,1.59,w,rubber)
  for(const s of [-1,1]){
    const z=d+s*w*.25
    k.box(x+.045,y,z,.031,1.513,w*.5-.061,'#325656')
    k.box(x+.064,y+.53,z,.012,.26,w*.5-.076,'#426568')
  }
  k.box(x+.064,y,d,.009,1.54,.022,alloy)
  k.box(x+.067,y-.778,d,.135,.034,w,alloy)
  k.box(x+.085,y-.733,d+.71,.076,.055,.184,'#d0aa61')
  for(let i=0;i<3;i++)k.box(x+.06+.021*i,y-.749,d-.64+i*.03,.014,.017,.088,white)
}

// An adjustable console, tilted touch panel and high stool fit together
// inside the existing 1.49 m × .659 m lectern footprint.
export function smartLectern(k:RoomKit,u:number,d:number,h=0){
  const x=u+.245,z=d-.018
  k.glowPatch(u,h+.016,d,2.52,1.351,'#25384a',true)
  k.box(x,h+.064,d,.785,.066,.101,shell)
  for(const s of [-1,1]){
    k.box(x+s*.38,h+.037,d,.076,.074,.625,shell)
    k.box(x+s*.301,h+.274,d,.073,.458,.107,alloy)
    k.box(x+s*.301,h+.514,d,.101,.471,.129,white)
  }
  k.box(x,h+.594,d+.049,.864,.451,.448,shell)
  k.box(x,h+.776,d-.177,.738,.033,.013,alloy)
  k.box(x,h+.836,d,.973,.086,.629,'#d8b178')
  k.box(x,h+.876,d,.972,.018,.628,'#edd3ad')
  k.box(x,h+.915,d+.082,.439,.064,.199,frame)
  const panel=(a:number,b:number,t:number)=>loc(x+a,h+.973+b*.52+t,z+b)
  k.solid.quad(panel(-.31,-.157,0),panel(.31,-.157,0),panel(.31,.157,0),panel(-.31,.157,0),rubber)
  k.solid.quad(panel(-.281,-.137,.004),panel(.281,-.137,.004),panel(.281,.137,.004),panel(-.281,.137,.004),'#6089a1')
  k.solid.quad(panel(.31,-.157,-.022),panel(-.31,-.157,-.022),panel(-.31,.157,-.022),panel(.31,.157,-.022),frame)
  for(const s of [-1,1]){
    k.solid.quad(panel(-s*.309,s*.156,0),panel(s*.309,s*.156,0),panel(s*.309,s*.156,-.022),panel(-s*.309,s*.156,-.022),rubber)
    k.solid.quad(panel(s*.309,s*.156,0),panel(s*.309,-s*.156,0),panel(s*.309,-s*.156,-.022),panel(s*.309,s*.156,-.022),rubber)
  }
  k.box(x+.396,h+.902,d-.127,.106,.036,.14,frame)
  k.bar(loc(x+.396,h+.907,d-.112),loc(x+.378,h+1.029,d+.061),.009,rubber)
  k.box(x+.379,h+1.031,d+.068,.024,.027,.055,rubber)
  const seat=u-.474
  k.pole(seat,h+.063,d,.037,.54,frame)
  k.pole(seat,h+.586,d,.214,.062,rubber,.224,14)
  k.box(seat,h+.782,d+.194,.343,.292,.057,rubber)
  for(let i=0;i<5;i++){
    const a=i*PI*.4,px=seat+cos(a)*.226,pd=d+sin(a)*.226
    k.bar(loc(seat,h+.086,d),loc(px,h+.058,pd),.017,frame)
    k.solid.rod(loc(px-.016,h+.03,pd),loc(px+.016,h+.03,pd),.03,.03,rubber,7)
  }
  const rest=(a:number)=>loc(seat+cos(a)*.19,h+.26,d+sin(a)*.19)
  for(let i=0;i<12;i++){
    const a=i*PI/6
    k.solid.rod(rest(a),rest(a+PI/6),.012,.012,frame,5,false)
    if(i%4===0)k.bar(loc(seat,h+.26,d),rest(a),.011,frame)
  }
}

export function smartCabinet(k:RoomKit,h:number){
  const {u,d,w,l}=studyFurniture[studyDesks.length+1],screens=new Geo()
  k.glowPatch(u,h+.016,d,w*1.33,l*1.92,'#283944',true)
  k.box(u,h+.389,d,w,.754,l,alloy)
  for(let i=0;i<4;i++){
    const x=u+(i-1.5)*w/4
    k.box(x,h+.404,d-l/2,w/4-.014,.656,.026,white)
    k.box(x,h+.641,d-l/2-.018,.164,.021,.022,frame)
  }
  k.box(u,h+.787,d,w,.047,l,'#d9b782')
  k.box(u,h+1.39,d+.133,.167,1.209,.14,frame)
  display(k,screens,u,h+1.4,d,1.90,0)
  display(k,screens,u,h+1.936,3.951,1.89,PI)
  hangScreens(k,screens)
  writingWall(k,2.279,h+1.815,7.826,5.96)
}

// The optics hall uses the same seating plan, with one prism diagram
// on each side wall. The beam fans out from red to violet.
function optics(k:RoomKit,s:number){
  const x=s*7.297,d=21.23,tint='#163a4e'
  k.box(x,1.892,d,.078,1.864,4.723,frame)
  k.box(x-s*.043,1.892,d,.024,1.772,4.642,tint)
  k.print(x-s*.058,2.48,d,3.103,.396,'求是之光  ·  棱镜色散',white,tint,-s*PI/2)
  const pt=(z:number,y:number)=>loc(x-s*.073,y,d-s*z)
  const a=pt(-.91,1.272),b=pt(.248,1.272),c=pt(-.331,2.244)
  k.solid.tri(a,b,c,'#467388')
  for(const [v,w] of [[a,b],[b,c],[c,a]])k.bar(v,w,.016,alloy)
  const entry=pt(-.62,1.76),exit=pt(-.043,1.76)
  k.glow.rod(pt(-2.069,1.352),entry,.018,.018,white,5)
  k.glow.rod(entry,exit,.018,.018,white,5)
  const colors=['#ff745a','#ffae5b','#ffe559','#7ce2a5','#4cc9ff','#879cff','#bb8cff']
  for(const [i,color] of colors.entries())k.glow.rod(exit,pt(2.032,1.47-i*.052),.008,.017,color,5)
}

export function smartStudy(k:RoomKit,level:number,no:HallNumber=4){
  for(const [i,{u,d}] of loungeDesks.entries())smartDesk(k,u,d,i+level*11)
  const screens=new Geo()
  for(const s of [-1,1]){
    display(k,screens,s*4.45,1.852,14.708,2.382,PI)
    if(no===3)optics(k,s)
    else display(k,screens,s*7.295,1.852,21.23,2.382,-s*PI/2)
  }
  hangScreens(k,screens)
  writingWall(k,-7.297,1.813,27.923,7.37)
  smartLectern(k,-4.3,30.7)
}
