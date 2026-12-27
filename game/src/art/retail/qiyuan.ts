import {fronts} from '../core/front'
import {kiosk as f,contact,windowPane,aircon,ledStrip,curtain,chalk,steel,soot,type Zone} from './shopfront'
import {sample,sin} from '../../math'
import {packets} from './packaging'
import {qDoors,groceryShelves,dormTwo,shopHeights,SECOND} from '../../world/streets/service'
import {brewArea,fascia,promo} from './teaShop'
import {canopyShade,fadePanel,litFloor,register,edgeTrim} from './shopDetails'

// The tall white gable, exposed condenser brackets and small reception booth
// are prominent behind the short shop beside the second residence.
export function secondDorm(k:Zone){
  const H=shopHeights[SECOND]
  for(const a of fronts(dormTwo.p)){
    const w=a.len,u=w/2,short=w<20,ground=a.nz<-.9
    a.face(k.wall,u,H/2,0,w,H,'#f7f3e7',1.47)
    a.box(k.g,u,.717,.074,w,1.44,.136,'#b1b2ab')
    a.box(k.g,u,H-.197,.216,w+.52,.389,.56,chalk)
    a.box(k.g,u,H+.034,.187,w+.66,.098,.683,'#afa99e')
    a.box(k.steel,u,H+.124,.091,w+.75,.136,.67,'#575b5c')
    for(const p of [.69,w-.59]){
      a.line(k.finish,[p,.21,.139],[p,H-.37,.139],.073,'#dbd5c5')
      for(let i=0;i<5;i++)a.box(k.metal,p,1.044+i*3.1,.088,.191,.066,.25,'#a2a19a')
    }
    for(let i=0;i<5;i++){
      const y=1.93+3.093*i
      if(short){
        for(const x of [1.71,w-1.81])windowPane(a,k,x,y,.031,.78,1.56,false)
        a.face(k.wall,u,y,.031,3.04,3.1,'#e9e5d6',2.5)
        windowPane(a,k,u,y-.155,.064,1.96,1.91,true)
      }else{
        const n=10
        for(let j=0;j<n;j++){
          const x=(j+.5)*w/n
          windowPane(a,k,x,y,.043,j===4?1.8:2.493,1.573,true)
          if(j!==4){
            for(const sign of [-1,1])a.line(k.metal,[x+sign,.0+y-.821,.09],[x+sign,y-.794,.555],.023,soot,5)
            a.line(k.metal,[x-1.238,y-.772,.548],[x+1.238,y-.772,.548],.031,soot,5)
            if(i&&j%2===0){
              aircon(a,k,x+1.947,y-.4,.288,.883)
              aircon(a,k,x+1.947,y+.43,.288,.883)
              a.line(k.finish,[x+1.51,y-.38,.17],[x+1.21,y-.884,.169],.041,'#d0cbbf',5)
            }
          }
        }
      }
    }
    if(ground){
      a.box(k.g,u,1.537,.163,4.6,3.081,.415,'#ccc4b5')
      a.box(k.steel,u,1.509,.431,3.745,2.961,.147,soot)
      windowPane(a,k,u,1.492,.519,3.4,2.872,false)
      a.box(k.steel,u,3.189,.9,5.32,.383,2.039,'#5a5c60')
      a.panel(k.signs,u,3.209,1.932,2.77,.352,'学 生 二 舍',{width:384})
      a.panel(k.signs,u-2.68,2.56,.162,.686,.58,'2 舍',{bg:'#284966',color:'#f3f7e7',border:'#eee7ce'})
    }
  }
  k.g.floor(dormTwo.p,H+.09,'#a9a291')
}
function reception(k:Zone){
  f.box(k.g,14.46,1.432,.756,2.316,2.843,2.242,'#646966')
  f.box(k.g,14.46,2.871,.752,2.47,.256,2.44,'#51575b')
  for(let j=0;j<3;j++){
    const x=13.82+j*.619
    f.box(k.finish,x,1.231,1.903,.592,2.28,.084,chalk)
    f.box(k.metal,x,1.682,1.958,.51,1.288,.043,soot)
    f.box(k.clear,x,1.682,1.987,.49,1.268,.038,'#6797a1')
    if(j===0){
      f.face(k.finish,x,1.164,2.016,.417,.653,'#e7e2ca')
      f.face(k.finish,x,.958,2.022,.416,.211,'#4a769c')
    }
  }
  f.box(k.steel,13.253,1.598,.921,.151,1.476,1.413,soot)
  f.box(k.finish,13.174,.866,.921,.221,.065,1.56,steel)
  f.panel(k.signs,14.473,2.523,1.986,2.047,.378,'宿舍值班室',{bg:'#274358',color:'#f6f8fa',sub:'RESIDENCE SERVICE',width:384})
  f.wire(k.metal,11.18,13.28,3.141,.08,.421,.023,'#34352f')
}
function products(k:Zone){
  const mix=['#ea8053','#9b3442','#55732f','#31688a','#89a5ae','#e3b150','#f4eed8','#c6c093']
  const pick=()=>sample(k.random,mix)
  // Repeated aisle modules share the collision footprints in service.ts.
  for(const [i,u] of groceryShelves.entries()){
    const slot=[16,24,40][i]
    contact(f,k,u,.1965,-8.667,2.305,7.423)
    f.box(k.inside,u,2.473,-6.001,.903,.31,.08,'#115652')
    f.panel(k.signs,u,2.481,-5.953,.828,.259,['01  零食','02  速食','03  日用'][i],{width:224,emissive:.59})
    for(const offset of [-.309,.309])f.box(k.little,u+offset,2.762,-6.005,.022,.288,.023,steel)
    f.box(k.inside,u,1,-8.645,.17,1.67,5.42,'#a8acaa')
    for(const x of [u-.45,u+.45])for(const d of [-11.27,-8.63,-6.024])
      f.box(k.finish,x,1.035,d,.044,1.716,.053,steel)
    for(let j=0;j<5;j++){
      const y=.342+j*.379
      f.box(k.inside,u,y,-8.646,1.009,.065,5.47,chalk)
      f.box(k.fixtures,u,y+.018,-5.891,1.014,.065,.019,'#a43b2a')
      f.box(k.fixtures,u,y+.184,-6.055,.882,.266,.317,pick())
      packets(f,k.labels,u,y+.053,-5.882,.881,.26,slot+j,5)
      for(const x of [-.319,0,.319])f.box(k.little,u+x,y+.027,-5.877,.183,.042,.011,chalk)
      for(const sign of [-1,1]){
        const color=pick()
        for(let n=0;n<11;n++){
          const h=.198+.147*k.random(),d=-6.215-n*.465
          f.box(k.fixtures,u+.29*sign,y+h*.5+.036,d,.321,h,.449,n%3?color:pick())
          packets(f,k.labels,u+.459*sign,y+.036,d,.449,h,slot+(j*2+Math.floor(n/3))%7,3,sign)
        }
      }
    }
  }
  contact(f,k,4.84,.196,-13.832,14.627,2.731)
  for(let j=0;j<10;j++){
    const x=-.236+1.123*j
    f.box(k.inside,x,1.237,-14.045,1.12,2.085,.659,j<3?'#bd4034':'#314953')
    for(let r=0;r<5;r++){
      const y=.47+r*.305
      f.box(k.fixtures,x,y,-13.75,.985,.042,.29,'#f3f2dc')
      for(let i=0;i<6;i++)f.box(k.fixtures,x-.404+i*.164,y+.109,-13.684,.146,.182,.107,i<3?mix[r]:mix[r+2])
      packets(f,k.labels,x,y+.019,-13.618,.985,.189,(j*3+r)%16,8)
    }
    f.box(k.metal,x-.419,1.409,-13.565,.024,.689,.062,'#beccce')
    f.face(k.clear,x,1.317,-13.603,1.05,1.864,'#95c4d6')
    f.box(k.bright,x,2.08,-13.616,1.031,.11,.074,'#fff9d4')
  }
  for(const d of [-1.1,-4.38,-7.56,-10.72,-13.4])for(const x of [.14,2.53,5.65,9.27])ledStrip(f,k,x,2.864,d,1.303,.124)
  const u=3.41,d=-3.22
  contact(f,k,u,.196,d,3.422,2.286)
  f.box(k.inside,u,.696,d,2.54,.993,1.048,'#306456')
  f.box(k.inside,u,1.205,d,2.61,.094,1.172,'#e2dcd1')
  edgeTrim(f,k,u,.253,-2.681,2.57)
  f.box(k.fixtures,u,.691,-2.685,2.46,.466,.044,'#29584e')
  f.panel(k.signs,u,.698,-2.659,1.971,.35,'求是生活   收银台',{width:384})
  register(f,k,u-.64,d+.141,1.257)
  for(let j=0;j<3;j++){
    const x=3.665+j*.309
    f.box(k.little,x,1.325,d+.22,.301,.142,.287,'#985942')
    packets(f,k.labels,x,1.328,d+.37,.295,.176,16+j*2,3)
  }
  brewArea(k)
}
function boxes(k:Zone){
  for(const [x,d,n] of [[4.81,.53,2],[5.112,.54,2],[7.479,.412,3]]){
    const c=x>7?'#547298':'#c9b499'
    for(let j=0;j<n;j++){
      const y=.317+j*.243
      f.box(k.inside,x,y,d,.303,.233,.472,c)
      f.box(k.fixtures,x,y+.044,d+.245,.126,.049,.018,'#57493b')
      f.box(k.fixtures,x,y+.094,d,.32,.033,.495,x>7?'#39547a':'#c8c3b7')
      for(let k0=0;k0<4;k0++)f.box(k.fixtures,x-.125+k0*.083,y-.054,d+.238,.02,.07,.014,'#8a7768')
    }
  }
  for(const [x,d] of [[4.851,.544],[5.083,.529],[7.484,.434]]){
    const tea=x>7
    contact(f,k,x,.193,d,.853,1.089)
    for(let j=0;j<(tea?3:2);j++)packets(f,k.labels,x,.253+j*.241,d+.26,.306,.134,tea?13:9,3)
  }
  promo(k)
}
export function qiyuan(k:Zone){
  // The upper casing projects over the strip curtains and reaches the
  // neighbouring reception booth. The two signs share one narrow slat grid.
  f.box(k.g,5.081,3.86,-7.34,12.61,1.888,15.01,'#e3ddd0')
  f.box(k.wall,-1.073,1.488,-7.316,.314,2.978,14.85,chalk,3.1)
  f.box(k.wall,11.223,1.488,-7.316,.313,2.978,14.85,chalk,3.1)
  f.box(k.stone,5.1,1.488,-14.651,12.58,3.054,.349,'#ddd9c8',2.76)
  f.box(k.g,5.046,4.812,-7.36,12.78,.147,15.158,'#767973')
  f.box(k.g,5.926,3.068,.733,14.36,.275,1.819,'#ece8de')
  f.box(k.g,5.951,4.04,1.456,14.412,1.987,.211,'#5a412d')
  f.box(k.slats,5.951,4.041,1.583,14.38,1.99,.073,'#a3876b',2.24)
  f.box(k.steel,5.928,5.054,1.383,14.601,.099,.818,'#515859')
  for(let j=0;j<140;j++){
    const h=3.991+sin(j*37)*.008
    f.box(k.finish,-1.176+j*.10245,h,1.658,.056,1.994,.104,j%4?j%2?'#ab7b55':'#b18b62':'#a47f59')
  }
  for(const y of [3.096,5.004])f.box(k.metal,11.078,y,1.717,4.036,.032,.071,chalk)
  for(const u of [9.07,13.054])f.box(k.metal,u,4.05,1.717,.038,1.935,.072,chalk)
  fascia(k)
  for(const x of [.086,1.831])aircon(f,k,x,5.412,1.113,1.13)
  for(const [a,b] of [[-1.213,-.61],[1.72,2.19],[4.63,5.29],[7.34,7.71],[10.22,11.38]])
    f.box(k.wall,(a+b)/2,1.52,0,b-a,3.076,.374,chalk,3.1)
  f.box(k.g,5.07,2.809,.01,12.51,.39,.419,'#e9e6d9')
  for(let j=0;j<3;j++){
    const [a,b]=qDoors[j],u=(a+b)*.5
    for(let i=0;i<(j===2?1:6);i++)f.box(k.metal,u,2.923-.054*i,.22,b-a,.049,.038,steel)
    curtain(f,k,a,b,.194,j===2?2.865:2.592,.087,j===1?.975:j===2?.267:.096)
    ledStrip(f,k,u,2.887,.76,(b-a)*.81,.124)
  }
  canopyShade(f,k,5.013,.199,2.923,.181,12.411,.82)
  f.box(k.metal,1.961,2.136,.213,.395,.294,.044,'#837767')
  f.panel(k.signs,1.961,2.128,.242,.36,.236,'求是生活',{sub:'启园店',color:'#e6ded2',bg:'#40484a',width:192})
  fadePanel(f,k.inside,3.402,1.974,.056,2.416,1.463,'#52605a','#8d9784')
  f.face(k.clear,3.41,1.499,.109,2.44,2.641,'#7eaca8')
  f.box(k.metal,3.403,1.44,.173,.052,2.643,.054,'#746c5a')
  f.box(k.finish,3.404,1.183,.2,2.46,.129,.047,'#29606b')
  f.panel(k.signs,3.4,1.183,.23,2.31,.124,'浙 大 超 市     求 是 生 活',{width:416})
  f.box(k.inside,3.33,.713,-.34,2.427,.986,.572,'#bd5546')
  f.panel(k.signs,2.479,.683,.218,.544,.849,'优选',{bg:'#88a230',color:'#faf8f0',width:192})
  for(let j=0;j<3;j++)packets(f,k.labels,2.479,.272+j*.178,.233,.514,.172,5+4*j,4)
  f.box(k.little,2.471,.976,.239,.512,.107,.015,'#b92c43')
  contact(f,k,3.251,.194,-.482,3.924,1.777)
  f.box(k.g,5.041,.085,-6.18,12.58,.131,16.93,'#c68b62')
  litFloor(f,k,.1965,[-1.197,11.349,-14.51,.102],[.14,2.53,5.65,9.27],[-1.1,-4.38,-7.56,-10.72,-13.4],[.579,6.362,8.998],'#d5d1c2')
  f.box(k.inside,5.06,2.924,-7.19,12.491,.052,14.653,'#dbd8cc')
  for(let j=0;j<25;j++)f.box(k.fixtures,5.06,2.895,-.11-j*.586,12.209,.006,.012,'#afa799')
  for(let j=0;j<20;j++)f.box(k.fixtures,-.81+j*.61,2.895,-7.082,.014,.006,14.242,'#b7afa2')
  f.box(k.tile,5.852,.118,1.223,14.158,.147,2.414,'#ba7753',2.59)
  contact(f,k,4.931,.193,.05,16.08,3.747)
  f.box(k.stone,5.812,.055,3.119,14.189,.071,1.412,'#d3cec1',1.88)
  for(let j=0;j<3;j++){
    f.box(k.metal,1.23+.425*j,.094,3.29,.397,.019,.832,'#757971')
    for(let i=-3;i<=3;i++)f.box(k.little,1.23+.425*j,.109,3.29+.095*i,.315,.013,.037,soot)
  }
  reception(k);products(k);boxes(k)
}
