import {seventh,eighth,chemistry,chemistryEntrance,stairSide,lift,wingTop,towerTop,towerPlan,labTop} from '../../world/buildings/hillHalls'
import {Front,fronts} from '../core/front'
import {fireStairs} from '../landscape/hillStair'
import {letters,ledStrip,windowPane,aircon,type Zone,type ShopKit} from '../retail/shopfront'
import {rng,TAU,sin,cos} from '../../math'

const ivory='#ebe7de',ash='#b7afa4',umber='#82736c',granite='#a7a196',rail='#57616a'
const rose='#d0b7ad',brown='#ab8e7d'
const tallFace=new Front(seventh.a,seventh.b),labFace=new Front(eighth.a,eighth.b)
const entrance=new Front(chemistry.a,chemistry.b)
export function hillsideHalls(shops:ShopKit){
  shops.zone(tallFace,k=>{screening(k);tower(k);fireStairs(tallFace,k)},158)
  shops.zone(labFace,k=>{laboratories(k);chemist(entrance,k)},136)
}
function concrete(f:Front,k:Zone,y:number,h:number,color:string,l=0,r=f.len){
  f.box(k.wall,(l+r)/2,y+h*.5,-.223,r-l+.031,h,.446,color,3.782)
  f.box(k.g,(l+r)/2,y+h-.056,.013,r-l+.267,.124,.68,ash)
  if(!y)f.box(k.g,(l+r)/2,.372,.056,r-l,.74,.141,granite)
}
function band(f:Front,k:Zone,l:number,r:number,y:number,h:number,n:number,d=.029){
  const pitch=(r-l)/n
  f.face(k.g,(l+r)/2,y,d,r-l,h+.158,'#434a4c')
  for(let i=0;i<n;i++){
    const u=l+pitch*(i+.5)
    windowPane(f,k,u,y,d+.014,pitch-.079,h-.022,true)
    f.box(k.finish,u,y+h*.233,d+.053,pitch-.02,.052,.066,rail)
  }
}
function door(f:Front,k:Zone,x:number,y:number,d:number,n:number,w:number,h:number){
  const run=w/n
  f.box(k.g,x,y+h/2,d-.12,w+.35,h+.25,.345,'#272e33')
  for(let i=0;i<n;i++){
    const u=x+(i+.5)*run-w/2
    windowPane(f,k,u,y+h/2,d+.095,run-.057,h-.137,false)
    for(const s of [-1,1]){
      f.box(k.metal,u+s*(run/2-.027),y+h*.5,d+.123,.061,h,.078,'#96988e')
      f.box(k.metal,u,y+.047+h*(s<0?0:.72),d+.114,run,.086,.093,'#bec0bc')
    }
    f.box(k.finish,u,y+1.052,d+.123,run,.129,.034,'#89b3aa')
    if(i>=n/2-2&&i<n/2+2)f.box(k.metal,u+(i%2?-1:1)*(run/2-.167),y+1.258,d+.198,.037,.714,.057,'#e2e0da')
  }
}
function screening(k:Zone){
  const facets=fronts(seventh.p)
  k.g.floor(seventh.p,wingTop,'#8b8176',4)
  for(const [j,f] of facets.entries()){
    if(j===1||j===8||j===9)continue
    const n=Math.max(1,Math.round(f.len/3.776))
    const edge=j===0?stairSide-6.86:f.len
    concrete(f,k,0,wingTop,'#ceb9a8',0,edge)
    if(edge<8)continue
    for(let row=0;row<3;row++){
      const y=row*3.686+2.207
      band(f,k,.78,edge-.78,y,1.871,j===0?8:n)
      f.box(k.wall,edge/2,y+1.68,.033,edge,1.172,.218,'#c7ad9e',3.695)
      f.box(k.g,edge/2,y-1.038,.059,edge,.189,.429,ivory)
    }
    for(let i=0;i<=n;i++)f.box(k.wall,i*edge/n,5.736,.191,.324,11.402,.478,ivory,3.41)
    if(j===3){
      const x=f.len*.5
      door(f,k,x,.034,.541,8,9.113,3.188)
      f.box(k.wall,x,3.686,1.493,15.61,.833,3.698,ivory,3.72)
      letters(f,k,x,3.735,3.363,3.096,.58,'影视厅','#c4aa74','#583e30')
      for(let i=-2;i<=2;i++)ledStrip(f,k,x+i*2.722,3.25,2.4,1.39,.296)
    }
  }
  // Mechanical plant along the low rear wing.
  for(let i=0;i<4;i++){
    const u=6.07+i*4.86
    tallFace.box(k.g,u,wingTop+.466,-12.44,3.473,.926,2.745,'#beb7ae')
    for(let j=0;j<5;j++)tallFace.box(k.finish,u,wingTop+.189+.14*j,-11.053,3.12,.074,.086,rail)
  }
}
function tower(k:Zone){
  const f=tallFace,faces=fronts(towerPlan),w=f.len-stairSide
  const centre=stairSide+w/2,gap=6.476,left=centre-gap/2,right=centre+gap/2
  k.g.floor(towerPlan,towerTop,'#9e9589',3.763)
  f.box(k.stucco,centre,towerTop/2,-.259,w,towerTop,.516,'#967869',3.19)
  for(const [l,r] of [[stairSide,left],[right,f.len]]){
    const n=6,span=r-l,half=(l+r)*.5,pitch=span/n
    f.box(k.wall,half,14.359,.156,span,28.695,.445,'#d9c4b1',3.401)
    for(let i=0;i<8;i++){
      const h=1.931+lift*i
      f.face(k.g,half,h,.39,span,2.302,'#414446')
      for(let j=0;j<n;j++){
        const u=l+(j+.5)*pitch
        windowPane(f,k,u,h,.409,pitch-.078,2.128,false)
        f.box(k.finish,u,h+.573,.432,pitch,.052,.056,'#6f7876')
        const cond=i===6&&(j===0||j===1&&l<left||j===5&&l>left)||i===2&&j===5&&l<left||i===4&&j===1&&l>left
        if(cond)aircon(f,k,u,h-.987,.699,.953)
      }
      f.box(k.g,half,h+1.115,.542,span,.165,.367,'#898074')
      f.box(k.wall,half,h-1.71,.403,span,1.314,.188,i?'#dcc7b7':'#ada094',3.121)
    }
    for(let j=0;j<=n;j++){
      f.box(k.wall,l+pitch*j,14.325,.609,j===0||j===n?.316:.199,28.404,.621,ivory,3.941)
      f.box(k.finish,l+pitch*j-.074,14.37,.926,.029,28.336,.047,ash)
    }
    f.box(k.stucco,half,29.344,.27,span+.28,2.144,1.481,brown,2.929)
    f.box(k.g,half,28.138,.599,span+.313,.153,.769,'#74695e')
    f.box(k.g,half,30.39,.282,span+.389,.109,1.577,'#c2b9af')
  }
  for(let i=0;i<6;i++)band(f,k,left+.31,right-.31,2.14+i*lift,2.267,4)
  for(let j=0;j<=4;j++)f.box(k.stucco,left+.17+j*(gap-.34)/4,12.103,.227,.264,24.206,.524,'#966d5a',3.715)
  // Boxed projection over the recessed central glazing.
  f.box(k.g,centre,26.243,.53,gap-.24,4.267,1.816,'#665d59')
  for(let i=0;i<6;i++)for(let j=0;j<7;j++)f.box(k.g,centre+(i-2.5)*1.034,24.503+j*.579,1.435,1.017,.562,.134,(i+j)%3?'#d7c7bd':'#d1c2b8')
  f.box(k.wall,centre,29.428,-.894,gap,1.927,1.86,'#c3ac9a',3.279)
  band(f,k,left+.12,right-.12,28.956,.843,3,.103)
  for(let i=0;i<=16;i++)f.box(k.finish,left+gap*i/16,30.86,-.336,.034,.906,.034,rail)
  f.box(k.g,centre,31.313,-.336,gap,.052,.051,rail)
  door(f,k,centre,.014,.555,6,5.816,3.315)
  f.box(k.wall,centre,3.612,1.236,6.532,.462,2.838,'#bbac9a',3.147)
  for(const sign of [-1,1])ledStrip(f,k,centre+1.559*sign,3.339,1.75,1.734,.263)
  for(let i=1;i<faces.length;i++)towerSide(faces[i],i,k)
  crown(f,k)
}

function towerSide(f:Front,id:number,k:Zone){
  const y=id===1?0:wingTop-.11,w=f.len
  concrete(f,k,y,towerTop-y,'#b79b87')
  if(w<8)return
  if(id===1||id===5){
    // Banded circulation bays alternating with narrow shaft windows.
    const u=id===1?6.43:w-6.07
    for(let i=0;i<8;i++){
      const h=2.507+i*lift
      if(h<y)continue
      band(f,k,u-1.838,u+1.838,h,2.652,2,.042)
      f.box(k.g,u,h+.065,.26,7.361,1.098,.619,'#514c4b')
      band(f,k,u-3.511,u+3.511,h+.071,.849,4,.58)
      f.box(k.g,u,h+.616,.403,7.554,.133,.658,'#d4c9bd')
      f.box(k.g,u,h-.508,.346,7.379,.081,.75,umber)
      if(i>0&&i<7)for(const sign of [-1,1]){
        if(i===3&&sign<0)continue
        aircon(f,k,u+2.193*sign,h-.982,.35)
        if(i%2)aircon(f,k,u+.74*sign,h-.955,.35)
      }
    }
    const start=id===1?11.86:.57,end=id===1?w-.192:w-11.943
    if(end-start<2)return
    const n=Math.round((end-start)/1.739)
    for(let i=0;i<15;i++){
      const h=1.419+i*1.869
      if(h>y)band(f,k,start,end,h,1.318,n,.028)
    }
    for(let i=0;i<=n;i++)f.box(k.wall,start+(end-start)*i/n,(towerTop+y)*.5,.226,i===0||i===n?.394:.151,towerTop-y,.572,'#a98f7b',2.781)
  }else{
    const n=Math.round((w-1.61)/3.04)
    for(let i=3;i<8;i++){
      const h=2.017+i*lift
      band(f,k,.804,w-.806,h,2.191,n)
      f.box(k.wall,w/2,h-1.636,.064,w,1.126,.263,'#b89b85',4.133)
      if(i%2)for(let j=0;j<n;j+=2)aircon(f,k,.457+(j+.5)*(w-1.61)/n,h-1.569,.364)
    }
    for(let i=0;i<=n;i++)f.box(k.wall,.70+i*(w-1.4)/n,20.603,.193,.327,17.441,.604,'#c9b29e',3.208)
  }
}
function crown(f:Front,k:Zone){
  const u=41.905,d=-8.1
  f.box(k.wall,u,31.828,d,4.804,3.033,5.533,'#b99e8d',3.684)
  f.box(k.g,u,33.329,d,4.885,.185,5.624,umber)
  // Raised rooftop lantern with upturned corners and a slender finial.
  f.box(k.wall,u,33.725,d,1.999,1.075,1.982,ash,3.689)
  for(let i=0;i<12;i++){
    const v=(a:number,r:number,t:number)=>f.at(u+cos(a*TAU/12)*r,t,d+sin(a*TAU/12)*r)
    const e=(a:number)=>v(a,a%3?1.761:2.121,a%3?34.227:34.824)
    k.g.quad(e(i),v(i,.138,35.156),v(i+1,.138,35.156),e(i+1),'#5e5350')
    k.g.rod(e(i),e(i+1),.079,.079,'#674838',5)
    k.g.rod(e(i),v(i,.151,35.191),.049,.049,'#aa8271',4)
  }
  f.line(k.g,[u,35,d],[u,36.62,d],.071,umber,6)
  f.line(k.g,[u-1.84,33.239,d-1.958],[u-1.84,37.966,d-1.958],.041,rail)
  f.box(k.finish,u,31.611,-5.298,1.477,2.37,.152,'#625c56')
  f.box(k.metal,u+.519,31.417,-5.187,.137,.042,.164,ivory)
  for(let i=0;i<5;i++){
    const x=57.25+i*1.879
    f.line(k.g,[x,towerTop,-16.724],[x,towerTop+1.561,-16.724],.249,'#a2a19b',8)
    f.box(k.g,x,towerTop+1.51,-16.724,.711,.187,.773,ash)
  }
}

const floorHeight=3.574
function laboratories(k:Zone){
  const facets=fronts(eighth.p),random=rng(82123)
  k.g.floor(eighth.p,labTop,'#a3a29b',4.82)
  for(const [i,f] of facets.entries()){
    const long=i===6,recess=i===5,plain=i===7||i===3
    const w=f.len,n=long?13:plain?2:Math.max(1,Math.round(w/3.774)),pitch=w/n
    concrete(f,k,0,labTop,plain?'#e9dbce':rose)
    f.box(k.stucco,w*.5,29.114,.121,w,1.934,.534,'#b49e95',3.952)
    f.box(k.g,w*.5,28.144,.32,w,.113,.321,umber)
    if(plain){
      for(let j=0;j<8;j++){
        const y=2.164+j*floorHeight
        band(f,k,w*.267,w*.735,y,2.052,3)
        for(const side of [-1,1])f.box(k.wall,w*(.5+.241*side),y,.119,.289,3.597,.436,ivory,3.82)
        if(j===1||j===2||j===5)aircon(f,k,w*.66,y-1.319,.249)
      }
      continue
    }
    for(let j=0;j<8;j++){
      const y=2.037+j*floorHeight
      if(recess&&!j)continue
      for(let m=0;m<n;m++){
        const u=(m+.5)*pitch
        f.face(k.g,u,y,.042,pitch-.072,2.172,'#404d53')
        windowPane(f,k,u,y,.053,pitch-.19,1.995,true)
        // Deep green transoms and concrete heads underneath the cream fins.
        f.box(k.finish,u,y+.494,.105,pitch-.104,.073,.111,'#5d6766')
        f.box(k.finish,u,y-1,.152,pitch-.09,.094,.272,'#8e837d')
        if(j>0&&random()<(long?.77:.35)){
          const sign=random()>.49?1:-1
          const x=u+sign*(pitch*.5-.854)
          aircon(f,k,x,y-.953,.442,.961)
          if(long&&random()<.294)aircon(f,k,x-1.002*sign,y-.953,.44,.912)
          f.line(k.metal,[x+.309*sign,y-1.21,.336],[x+.701*sign,y-1.523,.204],.027,'#c5cbcb',5)
        }
      }
      f.box(k.wall,w/2,y-1.764,.086,w,1.245,.264,j===0?'#a9998b':j%3?rose:'#c9afa3',3.692)
      f.box(k.g,w/2,y+1.036,.18,w,.136,.279,'#837971')
      f.box(k.g,w/2,y+1.141,.129,w,.07,.237,'#e7d8cd')
    }
    if(!recess)for(let j=0;j<=n;j++){
      const u=j*pitch
      f.box(k.wall,u,14.936,.279,long?.462:.367,29.331,.969,ivory,3.17)
      f.box(k.g,u-.17,15.098,.777,.062,28.856,.055,'#cfc5b6')
      if(long&&j>0&&j<n){
        const h=.56+random()*1.021
        f.line(k.g,[u-.551,labTop,-1.435],[u-.551,labTop+h,-1.435],.169,'#606669',8)
        f.line(k.g,[u-.551,labTop+h,-1.435],[u-.551,labTop+h+.289,-1.435],.279,'#9c9c99',8)
        f.box(k.g,u-.551,labTop+h+.297,-1.435,.711,.071,.633,'#787e80')
      }
    }
    if(long){
      for(let i=0;i<9;i++){
        const u=4.94+i*6.364,h=labTop+1.187
        f.box(k.g,u,h-.637,-5.417,1.219,1.123,1.023,'#cecbc3')
        f.line(k.g,[u,h-.117,-5.417],[u,h+.76,-5.417],.221,rail,8)
        f.line(k.g,[u,h+.599,-5.417],[u,h+.786,-5.417],.349,ash,8)
      }
    }
  }
}
function chemist(f:Front,k:Zone){
  const u=chemistryEntrance,red='#bda398',edge='#ceb6aa'
  // A recessed entrance in the elbow of the L. The overhang faces east,
  // separate from the long laboratory wall seen across the lawn.
  f.box(k.stone,12.132,4.052,1.697,23.34,.895,3.681,red,3.21)
  f.box(k.g,12.11,4.536,1.759,23.56,.116,3.72,'#776961')
  for(let i=0;i<21;i++)f.box(k.finish,1.09+i*1.098,4.041,3.559,.013,.853,.031,'#998079')
  f.box(k.stucco,u,1.859,.099,14.19,3.711,.239,'#877568',3.58)
  for(const x of [2.58,19.21]){
    f.box(k.stone,x,1.86,2.736,.571,3.72,.602,'#9a8676',3.119)
    f.box(k.stone,x,.375,2.736,.862,.742,.851,'#907f76',2.813)
  }
  door(f,k,u,.573,.334,10,10.852,2.997)
  for(const i of [-2,-1,0,1,2])ledStrip(f,k,u+i*2.244,3.579,2.939,1.628,.349)
  for(let j=0;j<5;j++){
    f.box(k.stone,u,.062+j*.117,2.598-j*.194,12.134,.124,4.592-.388*j,j%2?'#af9e92':'#c3b2a6',3.113)
    f.box(k.finish,u,.119+j*.117,4.892-.388*j,12.168,.044,.044,ivory)
  }
  for(const side of [-1,1]){
    f.box(k.wall,u+6.188*side,.424,2.68,.287,.811,4.661,edge,3.43)
    f.box(k.g,u+6.188*side,.858,2.68,.327,.066,4.706,'#ded7cd')
  }
  f.box(k.g,26.544,1.711,.083,7.07,3.417,.219,'#afa196')
  band(f,k,23.783,29.84,1.932,2.318,2,.292)
  letters(f,k,u-2.426,4.079,3.582,4.481,.595,'浙江大学化学系','#e4cf9e','#604733','700',.015)
  const brass={width:1024,color:'#efd59f',edge:'#514339'}
  f.panel(k.signs,u+2.492,4.204,3.582,4.504,.244,'DEPARTMENT OF CHEMISTRY',brass)
  f.panel(k.signs,u+2.492,3.926,3.582,4.067,.247,'ZHEJIANG UNIVERSITY',brass)
}
