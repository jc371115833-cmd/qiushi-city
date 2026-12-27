import {entryU,lobby,medical} from '../../world/buildings/clinic'
import {Front} from '../core/front'
import {contact,ledStrip,plantTub,type Zone} from '../retail/shopfront'
import {PI,rng} from '../../math'

const blue='#206482',pine='#227b7d',ivory='#f4f3e9',metal='#b4bebe',navy='#1a384c'
const {level:Y,left:L,right:R,back:B,ceiling:H}=lobby
const mid=(L+R)*.5
const perpendicular=(x:number,d:number,side:number)=>new Front(medical.pt(x,d),medical.pt(x,d-side))
function glazing(f:Front,k:Zone){
  const {inside:g,signs,metal:m,clear}=k
  const a=entryU
  for(const side of [-1,1]){
    f.box(k.stone,a+side*2.803,1.807,.628,.451,3.621,.486,'#5a4c49',1.7)
    f.box(m,a+side*2.551,1.374,.594,.076,2.46,.347,'#7d8a89')
    for(let i=0;i<2;i++){
      const u=a+side*(1.963-.067*i),d=.634-.206*i
      f.face(clear,u,1.348,d,1.172,2.296,'#a8bfc3')
      for(const v of [-1,1])f.box(m,u+v*.569,1.348,d,.039,2.323,.073,metal)
      for(const y of [.211,2.507])f.box(m,u,y,d,1.179,.086,.092,'#8d9d9b')
      f.box(g,u,1.189,d+.01,1.146,.115,.024,'#345c94')
      for(const j of [-1,1])f.box(m,u+.19*j,1.38,d+.022,.016,.173,.042,'#b2d0dc')
    }
    f.box(k.little,a+side*1.411,1.309,.341,.046,.484,.082,'#aca386')
    f.panel(signs,a+side*1.951,1.188,.667,.913,.081,'浙 江 大 学 校 医 院',{color:ivory,width:320,emissive:.372})
  }
  f.box(m,a,2.535,.455,5.164,.153,.592,'#8b9090')
  f.box(g,a,2.609,.788,.302,.084,.064,'#171e20')
  f.box(g,a,2.886,-.228,6.12,.724,.23,blue)
  f.panel(signs,a,2.858,-.347,1.963,.384,'安全出口   EXIT',{bg:'#14613f',width:496,emissive:.78}).rotation.y+=PI
  f.box(g,a,Y+.005,-.168,3.996,.023,2.417,'#606969')
  for(let j=-16;j<=16;j++)f.box(k.little,a+j*.116,Y+.017,-.164,.029,.009,2.379,'#48565c')
  f.box(m,a,Y+.034,.495,2.678,.025,.236,'#959890')
}

function waiting(f:Front,k:Zone){
  const {inside:g,fixtures,metal:m,little}=k
  for(const [j,side] of [1,-1].entries()){
    const outer=j?9.897:.599,d=j?-7.763:-5.066
    const row=perpendicular(outer,d,side)
    contact(row,k,1.338,Y+.011,.257,4.313,1.247)
    row.box(m,1.346,Y+.311,.276,3.459,.098,.148,metal)
    for(const u of [.171,2.521]){
      row.box(m,u,Y+.182,.29,.059,.307,.085,metal)
      row.box(m,u,Y+.044,.217,.119,.091,.691,'#a7b1b3')
      for(const k of [-.041,.481])row.box(g,u,Y+.022,k,.136,.047,.118,'#343c3d')
    }
    for(let i=0;i<5;i++){
      const u=.673*i,c=i%2?'#3b839b':'#458da2'
      row.box(g,u,Y+.423,.291,.627,.069,.515,c)
      row.box(m,u,Y+.394,.551,.614,.068,.063,metal)
      row.box(g,u,Y+.674,.014,.611,.477,.077,c)
      row.box(g,u,Y+.951,-.037,.611,.129,.092,c)
      for(let z=-3;z<=3;z++){
        row.box(little,u+z*.064,Y+.709,.057,.014,.363,.007,'#24617b')
        row.box(little,u+z*.064,Y+.783,.059,.014,.012,.009,'#a1c7c9')
      }
      if(i!==1&&i!==3)for(const sign of [-1,1]){
        row.line(m,[u+sign*.307,Y+.401,.254],[u+sign*.307,Y+.612,.424],.022,metal)
        row.box(m,u+sign*.307,Y+.633,.259,.041,.052,.363,'#c1c9c9')
      }
    }
    const x=j?9.874:.71
    const self=perpendicular(x,-2.591,side)
    self.box(g,0,Y+.873,0,1.022,1.751,.543,'#eef2ef')
    self.box(g,0,Y+.463,.238,1.036,.902,.478,blue)
    self.box(g,0,Y+1.736,.219,1.037,.277,.165,pine)
    self.box(g,0,Y+1.283,.305,.817,.575,.123,'#233744')
    self.box(k.bright,0,Y+1.29,.374,.751,.469,.012,'#b4f1ff')
    for(let i=0;i<3;i++)for(let t=0;t<2;t++)
      self.box(fixtures,(i-1)*.223,Y+1.213+t*.175,.39,.192,.147,.007,i===0?blue:i===1?'#efa741':'#3e9791')
    self.box(fixtures,0,Y+.823,.481,.598,.073,.052,'#192d3a')
    self.box(k.little,.327,Y+.76,.493,.066,.016,.032,'#61bf6c')
    self.panel(k.signs,0,Y+1.742,.313,.858,.202,'自助服务',{width:264,emissive:.45})
    contact(self,k,0,Y+.011,.113,1.513,1.254)
    plantTub(f,k,x,-9.713,Y,.893)
    contact(f,k,x,Y+.01,-9.71,1.363,1.295)
  }
}

function counters(f:Front,k:Zone){
  const {inside:g,little,clear,signs}=k,rand=rng(8133)
  for(const [i,u] of [2.016,8.924].entries()){
    const w=i?2.58:3.451,c=i?blue:pine
    const side=i?-1:1
    f.box(g,u+side*(w/2-.06),1.847,-14.045,.119,3.434,5.644,'#deded4')
    f.box(g,u,.626,-11.825,w,.986,.628,ivory)
    f.box(g,u,.298,-11.504,w,.189,.042,'#8899a1')
    f.box(g,u,.83,-11.492,w,.136,.067,c)
    f.box(g,u,1.096,-11.47,w+.123,.083,.694,'#c2c7c7')
    f.box(g,u,2.97,-11.775,w,1.176,.453,'#c9d5d4')
    f.box(g,u,2.705,-11.532,w-.092,.491,.15,c)
    f.panel(signs,u,2.722,-11.447,w-.347,.424,i?'02   挂号收费':'01   门诊药房',{sub:i?'REGISTRATION':'PHARMACY',width:704,emissive:.673})
    f.face(clear,u,1.873,-11.565,w-.101,1.256,'#c7e1e7')
    for(const a of [-1,1])f.box(k.metal,u+.297*w*a,1.755,-11.542,.029,1.252,.057,metal)
    f.box(g,u,2.247,-11.541,w-.119,.229,.116,'#162122')
    f.panel(signs,u,2.248,-11.475,w*.674,.198,i?'暂停服务　请用自助机':'请保持一米距离',{color:'#ffa576',width:416,emissive:.91})
    f.box(g,u-.17,1.34,-11.93,.07,.38,.06,navy)
    f.box(g,u-.17,1.488,-11.931,.532,.314,.06,'#28343b')
    f.box(g,u-.17,1.116,-11.951,.326,.028,.201,navy)
    for(let j=0;j<7;j++){
      const height=.227+j*.374
      f.box(g,u,height,-14.651,w-.097,.032,.372,ivory)
      if(i)continue
      for(let m=0;m<13;m++){
        const x=u-1.459+m*.234,h=.12+rand()*.159
        f.box(g,x,height+.017+h/2,-14.571,.19,h,.182,'#deded5')
        f.box(little,x,height+.067,-14.471,.18,.051,.022,rand()>.52?'#6eaba6':'#6283ac')
      }
    }
    f.box(g,u,1.483,-14.832,w,2.88,.09,'#647980')
    contact(f,k,u,Y+.011,-11.607,w+.761,1.268)
    f.box(g,u,Y+.012,-10.181,w-.202,.011,.081,'#dfa631')
  }
}

function arcade(f:Front,k:Zone){
  const {inside:g,fixtures,signs,bright}=k
  const u=5.381,d=-16.339
  f.box(g,u,Y+.108,d,2.068,.216,.859,navy)
  f.box(g,u,Y+1.201,d,1.822,2.113,.693,pine)
  f.box(g,u,Y+1.988,d+.371,1.721,.451,.112,blue)
  f.panel(signs,u,Y+1.994,d+.439,1.58,.381,'求是鹰眼',{sub:'DIRECTION   CHALLENGE',width:512,emissive:.716})
  f.box(g,u,Y+1.176,d+.391,1.513,1.122,.116,navy)
  f.box(bright,u,Y+1.176,d+.458,1.374,1.008,.021,'#ecf6e9')
  const e=(x:number,y:number,size:number,dir:number)=>{
    const a=dir*PI*.5,c=Math.cos(a),s=Math.sin(a)
    const bar=(p:number,q:number,w:number,h:number)=>f.box(fixtures,x+(p*c-q*s)*size,Y+y+(q*c+p*s)*size,d+.476,size*(dir%2?h:w),size*(dir%2?w:h),.018,navy)
    bar(-.4,0,.201,1)
    for(let j=-1;j<=1;j++)bar(.091,j*.4,.82,.201)
  }
  e(u,1.446,.301,0)
  for(let j=0;j<4;j++)e(u+(j-1.5)*.281,1.151,.166,[2,1,0,3][j])
  for(let j=0;j<6;j++)e(u+(j-2.5)*.194,.896,.131,(j+1)%4)
  for(let i=0;i<4;i++)f.box(g,u+(i-1.5)*.26,Y+.455,d+.375,.217,.129,.078,'#ddd79b')
  contact(f,k,u,Y+.011,d,2.384,1.441)
}
export function outpatientHall(f:Front,k:Zone){
  const {inside:g,fixtures,tile,bright,signs}=k
  f.box(tile,mid,Y-.057,B/2,R-L,.114,-B+.254,'#f7f9f8',4.88)
  f.box(g,mid,H+.039,B/2,R-L,.106,-B+.07,'#f4f1e7')
  f.box(g,mid,1.84,B,R-L,3.75,.186,'#e9ebe8')
  for(const x of [L,R]){
    const side=x===L?1:-1,wall=perpendicular(x,-6.552,side)
    f.box(g,x,1.782,B/2,.115,3.52,-B+.311,'#f6f2e9')
    f.box(g,x,1.195,B/2,.167,.158,-B,'#8bc8b9')
    f.box(g,x,.313,B/2,.163,.303,-B,'#739195')
    f.box(g,x+side*.967,Y+.004,-5.167,.062,.006,9.86,'#427f83')
    f.box(g,x+side*1.13,Y+.004,-5.167,.047,.006,9.86,'#a59569')
    f.box(g,x+side*1.179,H-.126,B/2,2.289,.264,-B,ivory)
    f.box(g,x+side*2.345,H-.112,B/2,.031,.218,-B,'#94a7a3')
    f.box(bright,x+side*2.48,H-.082,B/2,.067,.029,-B,'#fff8c8')
    for(let i=0;i<3;i++){
      const u=(i-1)*1.155
      wall.box(g,u,1.993,.082,.974,1.16,.063,metal)
      wall.box(g,u,1.978,.119,.914,1.097,.026,ivory)
      wall.box(g,u,2.377,.137,.904,.254,.026,i===0?blue:pine)
      for(let j=0;j<7;j++)wall.box(fixtures,u-.057*(j%3),2.117-j*.088,.139,.707-.11*(j%3),.033,.024,'#74868c')
    }
    wall.panel(signs,0,2.381,.159,.796,.218,side>0?'门诊公告':'服务指南',{width:224})
    const a=x+side*.653
    f.box(g,a,1.431,B+.114,1.186,2.58,.128,'#96b4b4')
    f.box(g,a,2.44,B+.221,.801,.264,.035,blue)
    f.box(g,a,1.355,B+.218,.047,1.997,.026,'#536b73')
  }
  for(let j=0;j<19;j++)f.box(fixtures,mid,H-.031,-.447-j*.889,5.331,.011,.016,'#c2c4be')
  for(let i=-2;i<=2;i++)f.box(fixtures,mid+i*.879,H-.032,B/2,.013,.013,-B,'#d4c7b9')
  for(let j=0;j<6;j++)for(const side of [-1,1]){
    const x=mid+side*1.292,d=-1.991-j*2.595
    ledStrip(f,k,x,H-.095,d,1.178,.544)
    f.box(bright,mid+side*3.54,H-.275,d,.263,.029,.263,'#fff6d3')
  }
  for(const sign of [-1,1])f.box(k.metal,mid+sign*1.971,3.212,-6.176,.024,.648,.024,'#686966')
  f.box(g,mid,2.933,-6.176,4.689,.54,.126,blue)
  f.panel(signs,mid,2.933,-6.102,4.526,.448,'↖  门诊药房       挂号收费  ↗',{color:ivory,width:768,emissive:.56})
  f.panel(signs,mid,2.933,-6.25,4.526,.448,'门诊大厅    ｜    出口  ↑',{color:ivory,width:768,emissive:.56}).rotation.y+=PI
  f.box(g,5.643,2.863,-14.533,3.677,.524,.104,pine)
  f.panel(signs,5.643,2.865,-14.46,3.485,.423,'2F  特检科     3F  耳鼻喉科',{color:ivory,width:624,emissive:.57})
  for(const x of [4.12,7.161])f.box(k.metal,x,3.301,-14.533,.024,.474,.024,'#607272')
  glazing(f,k);waiting(f,k);counters(f,k);arcade(f,k)
}
