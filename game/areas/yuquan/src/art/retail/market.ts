import {Front,fronts} from '../core/front'
import {grocer as f,letters,windowPane,ledStrip,aircon,plantTub,steel,soot,chalk,type Zone} from './shopfront'
import {packets} from './packaging'
import {stock} from './yuguMarket'
import {market,marketRows,shopHeights,MARKET} from '../../world/streets/service'
import {cos,sin,TAU,sample} from '../../math'
// The sign over the three steps is recessed between two single-storey
// roadside wings. Keep the older roof's clerestory above the new fascia.
export function northMarket(k:Zone){
  const H=shopHeights[MARKET]
  for(const a of fronts(market.p)){
    const front=a.nz>.95,n=Math.round(a.len/4.36),w=a.len/n
    if(front){
      a.face(k.stone,a.len/2,5.036,0,a.len,3.164,'#d6caba',1.99)
      for(const x of [7.055,43.853])a.box(k.wall,x,1.769,-.023,x<10?14.11:11.251,3.601,.093,'#dacfbf',2.516)
    }else a.face(k.stone,a.len/2,H/2,0,a.len,H,'#d6caba',1.99)
    a.box(k.g,a.len/2,H-.13,.046,a.len+.34,.271,.51,'#666b68')
    a.box(k.g,a.len/2,H-.397,.132,a.len+.39,.237,.697,chalk)
    a.box(k.g,a.len/2,4.13,.064,a.len,.213,.316,'#ebe8d7')
    for(let j=0;j<n;j++){
      const u=(j+.5)*w
      if(!front)windowPane(a,k,u,2.142,.061,w*.625,1.794)
      if(!front&&j%3===1)aircon(a,k,u-.788,3.809,.393)
      windowPane(a,k,u,5.359,.069,w*.452,.779,false)
      if(!front&&j)a.box(k.g,u-w*.5,H*.478,.107,.161,H*.947,.284,'#e1d7c5')
    }
  }
  k.g.floor(market.p,H-.06,'#7c7f7d')
  f.box(k.g,27.4,H+.88,-9.3,8.96,1.87,5.719,'#c8bdae')
  f.box(k.g,27.4,H+1.974,-9.3,9.31,.329,6.247,'#716f68')
  const u=26.18
  for(let j=0;j<3;j++){
    const d=3.19-j*.516
    f.box(k.tile,u,.071+j*.113,d/2,23.34,.134,d,'#a99789',3.41)
    f.box(k.metal,u,.146+j*.113,d-.12,23.33,.015,.081,'#978374')
  }
  salesFloor(k)
  for(const [x,w] of [[18.678,8.708],[33.555,8.724]]){
    f.box(k.g,x,2.114,.161,w,3.357,.259,'#665146')
  }
  f.box(k.g,u,5.047,.19,24.756,2.623,.499,'#c2ab96')
  f.box(k.g,u,6.329,.144,25.13,.341,1.334,'#ded5be')
  f.box(k.g,u,3.773,1.127,23.772,.217,2.326,'#bca491')
  f.box(k.g,u,4.955,2.084,23.768,2.233,.279,'#874a31')
  f.box(k.g,u,6.079,2.174,24.13,.133,.511,chalk)
  f.box(k.g,u,3.894,2.152,23.791,.091,.521,'#b8a291')
  for(let j=0;j<=30;j++){
    const x=14.424+.781*j
    f.box(k.finish,x,4.993,2.241,.033,2.08,.049,'#78452d')
    if(j%3===0){
      f.box(k.metal,x,6.237,2.437,.716,.146,.299,soot)
      f.line(k.metal,[x,6.25,2.39],[x,5.85,2.08],.031,steel)
      ledStrip(f,k,x,3.622,1.516,1.721,.134)
    }
  }
  letters(f,k,25.862,5.028,2.372,13.81,1.19,'浙大超市 求是生活',chalk,'#432f28','900',.184)
  letters(f,k,16.32,5.141,2.391,1.429,1.126,'求是','#46c0b7','#2b4542')
  letters(f,k,35.486,4.566,2.355,2.264,.589,'玉泉店')
  for(let j=0;j<8;j++){
    const x=15.817+2.976*j
    if(j===3||j===4)continue
    f.box(k.g,x-1.399,1.983,.516,.328,3.217,.591,'#c7ab91')
    f.face(k.g,x,2.016,.386,2.769,3.119,'#333738')
    f.box(k.finish,x,3.28,.479,2.623,.094,.104,'#dbcdb7')
    f.box(k.metal,x,1.897,.614,.059,2.922,.11,'#615f51')
    for(let i=0;i<4;i++){
      const y=.745+i*.542
      f.box(k.finish,x,y,.481,2.485,.051,.136,'#dfdac8')
      for(let v=0;v<11;v++){
        const h=.179+k.random()*.276
        const t=x-1.124+.224*v
        f.box(k.fixtures,t,y+h/2+.026,.49,.193,h,.128,
          sample(k.random,['#bd614c','#578686','#DFBA54','#82a556','#becebc']))
        packets(f,k.labels,t,y+.027,.562,.193,h,(j*7+i*2+Math.floor(v/3))%46,h>.28?1:2)
      }
    }
    f.face(k.clear,x,1.981,.651,2.614,2.931,'#aeced4')
    f.box(k.finish,x,1.598,.671,2.591,.126,.046,'#5a9896')
  }
  for(const x of [19.63,32.61])plantTub(f,k,x,2.861,.197,1.011)
  const a=17.153
  f.box(k.finish,a,1.672,3.901,.048,2.931,.047,steel)
  const p=(i:number,y:number,r:number)=>f.at(a+cos(TAU*i/12)*r,y,3.91+sin(TAU*i/12)*r)
  for(let i=0;i<12;i++){
    const color=i%3?'#d32c37':'#db4856'
    k.finish.tri(p(i+1,2.594,1.645),p(i,2.594,1.645),p(0,3.017,0),color)
    k.finish.tri(p(i,2.594,1.645),p(i+1,2.594,1.645),p(0,3.017,0),'#b33f48')
    k.finish.quad(p(i,2.374,1.645),p(i,2.594,1.645),p(i+1,2.594,1.645),p(i+1,2.374,1.645),color)
  }
  f.box(k.finish,a,.571,3.91,1.62,1.09,.792,'#cd4848')
  f.box(k.finish,a,1.146,3.91,1.724,.134,.903,chalk)
  f.panel(k.signs,a,.718,4.33,1.341,.449,'今日推荐',{width:288})
  for(let j=0;j<3;j++)f.box(k.finish,a-.567+j*.538,1.458,3.94,.393,.478,.402,['#f0d672','#497174','#b5c9bf'][j])
}

// The sales floor is about 20 cm above Yugu Road's branch. Shelving keeps
// the same product pitch and a larger selection of aisles here.
class Raised extends Front{
  override at(u:number,y:number,d=0){
    return super.at(u,y+.214,d)
  }
}
function salesFloor(k:Zone){
  const {g,inside,finish,bright,clear,signs,metal,tile}=k
  const teal='#146f65',off='#e8e6d7'
  f.box(tile,26.17,.217,-9.211,24.286,.336,19.071,'#f4eee3',4.616)
  f.box(inside,26.173,3.709,-9.213,24.52,.127,19.27,'#eee9dc')
  for(const u of [14.124,38.209])f.box(inside,u,2,-9.22,.193,3.336,18.83,off)
  f.box(g,26.181,2.018,-18.641,24.161,3.318,.213,'#d4ded9')
  f.box(finish,26.226,3.277,.479,6.351,.626,.226,'#434843')
  f.panel(signs,26.24,3.24,.605,2.318,.352,'欢迎光临',{width:349,emissive:.481})
  for(const x of [23.174,24.78,27.738,29.188]){
    f.box(g,x,1.699,.527,.115,2.647,.121,'#45443c')
  }
  for(const d of [-1,1]){
    const u=26.251+d*2.206
    f.face(clear,u,1.648,.516,1.546,2.566,'#9ab6bd')
    f.box(metal,u,.446,.537,1.58,.176,.079,soot)
    f.box(metal,u,1.453,.56,1.56,.175,.076,teal)
    f.panel(signs,u,1.469,.603,1.126,.158,'浙大超市',{width:218})
    f.box(metal,26.273+d*1.68,1.703,.614,.035,.744,.07,steel)
  }
  const at=(a:number,b:number,c:number,d:number)=>new Raised(market.pt(a,b),market.pt(c,d))
  stock(k,{f:new Raised(market.a,market.b),aisles:marketRows,
    zones:['日用','零食','饮料','速食','烘焙','文具','文创'],back:at(14.644,-17.869,37.797,-17.869),
    left:at(14.902,-5.55,14.902,-15.121),right:at(37.433,-15.121,37.433,-5.55)})
  const reg=26.336
  f.box(inside,reg,.884,-3.951,3.744,1.002,1.147,teal)
  f.box(inside,reg,1.388,-3.947,3.824,.093,1.262,'#dcc09b')
  f.box(bright,reg,1.325,-3.345,3.664,.03,.038,'#ffdd9e')
  f.panel(signs,reg,.986,-3.345,2.016,.468,'人 工 收 银',{width:352})
  f.box(metal,reg+.531,1.656,-3.868,.109,.466,.109,soot)
  f.box(finish,reg+.531,1.808,-3.822,.683,.458,.084,'#394344')
  f.panel(signs,reg+.531,1.814,-3.771,.606,.356,'求是生活',{width:174,bg:teal,sub:'YUQUAN',emissive:.482})
  f.box(finish,reg-1.125,1.568,-3.779,.673,.251,.554,steel)
  for(let i=0;i<3;i++){
    const u=17.412+i*1.847
    f.box(finish,u,.883,-3.593,1.126,1.041,1.138,'#b7baba')
    f.box(metal,u,1.422,-3.595,1.264,.082,1.195,steel)
    f.box(inside,u,1.479,-3.373,.678,.067,.39,soot)
    f.box(finish,u,1.655,-3.877,.133,.384,.121,soot)
    f.box(inside,u,1.978,-3.832,.496,.602,.069,soot)
    f.panel(signs,u,1.973,-3.788,.441,.536,'自助结账',{bg:teal,width:144,sub:'0'+(i+1),emissive:.661})
  }
  for(let j=0;j<6;j++)for(let n=0;n<6;n++){
    ledStrip(f,k,16.422+j*3.887,3.543,-1.566-n*3.045,2.619,.138)
  }
}
