import {PI} from '../../math'
import {wardEntry as u,wardLobby,inpatient} from '../../world/buildings/clinic'
import {Front} from '../core/front'
import {contact,ledStrip,type Zone} from '../retail/shopfront'
import {clinicPot} from './clinicGarden'

const {left:L,right:R,ceiling:H,back:D,level:y,half}=wardLobby
const mint='#408982',dark='#29464c',frame='#a4b2ad',ivory='#f0ebdf',wood='#b79168'
const mid=(L+R)*.5

export function wardReception(k:Zone,f:Front){
  const {inside:g,metal:m,signs}=k
  const side=new Front(inpatient.pt(L,-2.783),inpatient.pt(L,-3.783))
  const opposite=new Front(inpatient.pt(R,-3.314),inpatient.pt(R,-2.314))
  const back=new Front(inpatient.pt(L,D),inpatient.pt(R,D))
  f.box(k.tile,mid,y-.029,D*.5+.215,R-L,.058,-D+.484,'#faf7f1',2.67)
  f.box(g,mid,H+.048,D*.5,R-L,.114,-D+.011,ivory)
  for(const [a,b] of [[L,u-half*2],[u+half*2,R]])f.box(g,(a+b)/2,H*.5,.152,b-a,H,.395,ivory)
  for(const [wall,center,len] of [[side,-D*.5-2.783,-D],[opposite,D*.5+3.314,-D],[back,mid-L,R-L]] as const){
    wall.box(g,center,H*.5,-.038,len,H,.089,ivory)
    wall.box(g,center,.596,.021,len,.984,.038,'#bed2c9')
    wall.box(g,center,.156,.059,len,.139,.065,'#768786')
    wall.box(g,center,1.122,.067,len,.095,.083,mint)
    wall.box(g,center,H-.017,.063,len,.091,.15,'#cecabe')
  }
  for(let j=0;j<4;j++){
    const d=-1.25-1.996*j
    for(const s of [-1,1])ledStrip(f,k,mid+s*2.279,H-.067,d,1.243,.565)
  }
  for(let i=0;i<=12;i++)f.box(k.fixtures,L+i*.847,H-.011,D*.5,.017,.013,-D,'#cfcabc')
  for(let i=0;i<12;i++)f.box(k.fixtures,mid,H-.011,-i*.81,R-L,.012,.018,'#c5c7bd')
  for(const t of [-1,1]){
    const x=u+half*t*1.5
    f.face(k.clear,x,1.284,.536,half,2.36,'#9ac1bd')
    for(const s of [-1,1])f.box(m,x+s*(half/2-.028),1.287,.526,.066,2.427,.071,frame)
    f.box(g,x,1.189,.529,half,.148,.031,mint)
    f.panel(signs,x,1.189,.553,.954,.109,'浙江大学校医院',{width:308,color:ivory})
    f.box(m,x,y+.056,.537,half,.112,.09,frame)
  }
  f.box(m,u,2.502,.449,4*half+.11,.148,.308,frame)
  f.box(g,u,2.604,.524,.377,.091,.169,dark)
  f.box(g,u,2.831,-.064,4*half,.727,.182,ivory)
  f.panel(signs,u,2.836,-.17,1.777,.342,'安全出口   EXIT',{width:512,bg:'#237e62',emissive:.732}).rotation.y+=PI
  f.box(g,u,y+.005,-.381,3.118,.014,1.876,'#555d5d')
  for(let j=-14;j<=14;j++)f.box(k.fixtures,u+j*.104,y+.014,-.386,.019,.011,1.812,'#6c706c')
  chairBank(k,side)
  clinicPot(f,k,L+.505,-1.923,y,.892)
  clinicPot(f,k,R-.463,-7.552,y,1.028)
  serviceCabinet(k,opposite)
  receptionDesk(f,k)
  contact(f,k,mid,y+.016,D+.831,10.51,2.718)
}

function chairBank(k:Zone,f:Front){
  const {inside:g,metal:m}=k
  contact(f,k,1.786,y+.014,.513,4.746,1.731)
  f.box(m,1.766,.432,.536,3.578,.103,.148,frame)
  for(const x of [.336,3.133]){
    f.box(m,x,.236,.494,.084,.415,.091,frame)
    f.box(m,x,.104,.494,.125,.053,.767,frame)
  }
  for(let i=0;i<5;i++){
    const x=.321+.724*i,tone=i%2?'#799f96':'#79a49d'
    f.box(g,x,.511,.562,.673,.062,.542,tone)
    f.box(g,x,.769,.255,.668,.549,.073,tone)
    f.box(m,x,.479,.843,.661,.053,.036,frame)
    f.box(m,x,1.054,.264,.656,.04,.089,frame)
  }
  for(let j=0;j<6;j++){
    const x=-.041+j*.724
    f.box(m,x,.63,.693,.037,.325,.045,frame)
    f.box(m,x,.814,.507,.037,.052,.419,frame)
  }
  f.box(g,1.769,2.031,.069,3.382,1.408,.083,wood)
  f.box(g,1.769,2.031,.119,3.261,1.293,.029,'#e5e6d7')
  f.panel(k.signs,1.769,2.513,.146,2.778,.232,'来访请先登记　 谢谢配合',{color:dark,width:524})
  for(let i=0;i<3;i++){
    const x=.81+i*.952
    f.box(g,x,1.931,.148,.851,.767,.012,'#fdf7ed')
    f.box(g,x,2.216,.166,.774,.113,.026,mint)
    for(let j=0;j<6;j++)f.box(k.fixtures,x-.043*(j%3),2.094-.087*j,.164,.721-.086*(j%3),.021,.013,'#88877d')
  }
}

function serviceCabinet(k:Zone,f:Front){
  const {inside:g,metal:m}=k
  f.box(g,.711,1.107,.512,2.098,2.059,1.013,'#667a78')
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const u=-.032+i*.498,h=.365+j*.422
    f.box(g,u,h,1.026,.475,.406,.042,'#e9e8df')
    f.box(m,u+.16,h+.127,1.063,.073,.042,.043,dark)
    f.box(g,u-.127,h-.114,1.064,.128,.044,.026,mint)
  }
  f.panel(k.signs,.714,1.979,1.038,1.372,.182,'临时寄存',{width:296,emissive:.613})
}

function receptionDesk(f:Front,k:Zone){
  const {inside:g,metal:m,little,signs}=k
  // The public hall ends at a pair of closed, recessed doors.
  f.box(g,7.185,1.735,-8.719,5.99,3.45,.364,'#d3cbbd')
  for(const s of [-1,1]){
    const x=7.296+s*.712
    f.box(m,x,1.301,D+.352,1.459,2.549,.082,frame)
    f.box(g,x,1.302,D+.401,1.381,2.433,.034,'#719a98')
    f.box(g,x,1.68,D+.427,.614,.953,.026,ivory)
    f.box(g,x,1.68,D+.45,.546,.889,.023,'#425c5e')
    f.box(m,x-s*.531,1.07,D+.468,.044,.473,.052,frame)
  }
  f.panel(signs,7.28,2.829,D+.455,2.462,.419,'病 区　 止 步',{bg:dark,width:416,emissive:.56})
  const x=12.24
  f.box(g,x,.613,-6.273,4.069,1.096,.947,wood)
  f.box(g,x,1.202,-6.256,4.168,.106,1.103,ivory)
  f.box(g,x,.696,-5.782,4.073,.541,.057,mint)
  f.panel(signs,x,.712,-5.738,2.18,.345,'接待台    RECEPTION',{width:483,emissive:.42})
  f.box(m,x-.67,1.426,-6.167,.134,.377,.137,dark)
  f.box(g,x-.67,1.63,-6.163,.655,.389,.074,'#233a42')
  for(let i=0;i<3;i++){
    f.box(g,x+.571+.191*i,1.441,-6.476,.158,.361,.311,i===2?dark:'#5e9c92')
    f.box(little,x+.571+.191*i,1.473,-6.313,.078,.109,.008,ivory)
  }
  f.box(g,x-.019,1.269,-5.996,.481,.029,.339,'#f8f3e0')
  f.box(little,x+.178,1.29,-5.961,.019,.014,.227,'#435666')
  f.box(g,x,2.497,-8.746,3.33,.639,.133,mint)
  f.panel(signs,x,2.503,-8.662,3.169,.43,'住院部　 接待厅',{width:583,emissive:.57})
  contact(f,k,x,y+.026,-6.161,5.484,2.936)
}
