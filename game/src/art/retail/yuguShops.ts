import {Front,fronts} from '../core/front'
import {aircon,letters,plantTub,steel,windowPane,type ShopKit,type Zone} from './shopfront'
import {hotel,huang,lobby,postal} from '../../world/streets/yuguShops'
import {retailBay,type ShopBay} from './retail'
import {verticalText,yuguMarket} from './yuguMarket'
import {sin,TAU} from '../../math'
import {canvasMap} from '../core/mesh'
import * as T from 'three'
const mist='#ecf0f3',lead='#3e484e',cloud='#b2bac3',ice='#b5c2cb'
const tower=new Front(huang.a,huang.b),storey=3.451
function ribbons(f:Front,k:Zone,y:number,d:number,left:number,right:number,n:number,tint:string){
  const bay=(right-left)/n
  f.box(k.g,(left+right)/2,y,d+.012,right-left,1.587,.073,'#485563')
  for(let i=0;i<n;i++){
    const u=left+(i+.5)*bay
    windowPane(f,k,u,y,d+.064,bay-.077,1.514,i%4!==1)
    f.box(k.finish,u-bay/2,y,d+.113,.074,1.694,.156,tint)
    if(i&&i%8===3)f.box(k.metal,u-.514,y,d+.268,1.048,1.527,.07,'#65717b')
  }
  f.box(k.g,(left+right)/2,y+.861,d+.092,right-left+.145,.118,.327,tint)
}
function huangTower(k:Zone){
  const f=tower
  const slab=(a:number,b:number,bottom:number,top:number,back:number,d:number,paint:string)=>{
    f.box(k.wall,(a+b)/2,(bottom+top)/2,(back+d)/2,b-a,top-bottom,d-back,paint,3.41)
    f.box(k.g,(a+b)/2,top+.018,(back+d)/2,b-a+.095,.146,d-back+.195,'#abaead')
    f.box(k.g,(a+b)/2,top-.123,d+.049,b-a+.153,.285,.264,mist)
  }
  slab(0,22.1,.061,9.162,-18.68,0,'#d8d9d5')
  slab(22.1,70.18,.053,4.669,-18.68,-.037,'#d9d9d1')
  slab(22.1,79.84,4.62,36.38,-18.68,0,mist)
  slab(79.84,huang.w,3.715,18.39,-18.68,0,mist)
  slab(70.168,79.86,3.691,4.677,-18.68,0,'#dfe2e3')
  f.box(k.g,88.34,1.899,-9.247,1.589,3.81,18.752,'#d9dad5')
  f.box(k.g,78.935,1.946,-18.146,17.642,3.921,1.071,'#d5d6d3')
  const side=new Front(huang.b,huang.p[3])
  const back=new Front(huang.p[3],huang.p[2]),north=new Front(huang.p[2],huang.a)
  const southTop=new Front(huang.pt(79.84,0),huang.pt(79.84,-18.694))
  const northTop=new Front(huang.pt(22.1,-18.68),huang.pt(22.1,0))
  const mid=huang.w-79.84
  for(let j=0;j<9;j++){
    const y=6.385+j*storey
    ribbons(f,k,y,.009,23.12,78.867,16,mist)
    ribbons(back,k,y,.104,mid+1.11,65.342,14,ice)
    f.box(k.g,50.95,y+1.434,.011,57.678,.051,.067,cloud)
    for(const x of [35.427,60.258]){
      f.box(k.g,x,y+.016,.325,2.419,storey+.029,.727,mist)
      f.box(k.g,x,y,.688,2.153,.99,.062,'#656e72')
      for(let n=-1;n<=1;n++)f.box(k.finish,x,y+.226*n,.748,2.2,.115,.125,ice)
    }
    for(const face of [southTop,northTop])if(j>3||face===northTop){
      ribbons(face,k,y,.01,5.369,12.873,3,ice)
      windowPane(face,k,15.775,y,.083,1.186,1.445,false)
      face.box(k.g,3.766,y,.329,1.051,3.462,.713,mist)
      face.box(k.g,13.486,y,.243,.554,3.461,.487,mist)
      if(j%2===0)aircon(face,k,14.451,y-.859,.326,.902)
    }
    if(j<4){
      ribbons(f,k,y,.026,80.29,88.241,3,mist)
      if(j<=1)windowPane(side,k,3.299,y,.168,2.66,1.414)
      windowPane(back,k,4.342,y,.048,3.481,1.437)
    }
  }
  ribbons(f,k,6.32,.05,1.249,21.07,6,ice)
  f.box(k.g,10.949,4.823,.191,22.04,.389,.622,cloud)
  for(let i=0;i<10;i++)side.box(k.finish,9.26,4.518+i*1.357,.083,18.49,.047,.041,'#acb7bf')
  verticalText(side,k,8.871,10.992,.239,.929,11.921,'黄鸿年科技综合大楼','#caa969','#604a2b')
  side.box(k.g,14.429,7.937,.532,6.34,15.631,1.364,'#303c4a')
  for(let i=0;i<4;i++){
    const x=12.099+i*1.56
    for(let j=0;j<4;j++)side.face(k.finish,x,5.095+j*3.038,1.218,1.461,2.928,j===3?'#657481':'#30404d')
    side.box(k.steel,x-.751,8.944,1.236,.075,13.518,.131,steel)
  }
  side.box(k.g,14.388,3.258,1.482,6.615,.656,1.653,'#533931')
  letters(side,k,14.415,3.289,2.337,5.798,.542,'黄鸿年科技综合大楼','#ebcc98')
  for(const a of [0,1,2,3]){
    windowPane(side,k,11.979+a*1.618,1.533,1.262,1.45,2.855)
    side.box(k.metal,11.241+a*1.618,1.618,1.339,.079,2.962,.104,lead)
  }
  for(const x of [27.52,45.539,66.212,74.425]){
    f.box(k.g,x,37.126,-9.532,5.265,1.731,6.344,'#bfc2c0')
    f.box(k.g,x,38.009,-9.556,5.508,.195,6.544,'#939b9c')
    for(const d of [-4.93,-14.21])f.box(k.g,x,36.957,d,4.719,.927,1.326,'#8c9497')
  }
  north.box(k.g,9.264,3.856,.151,18.431,.321,.558,lead)
}
function groundRow(k:Zone){
  const frontage:[number,ShopBay][]=[
    [8.235,['麦哥烧饼','#593f32','#ffebc4','food']],
    [16.62,['依缘小啜','#244038','#fff5de','food']],
    [22.1,['修表','#8a2722','#f8db9a','shop']],
    [34.404,['黄鸿年科技综合大楼','#575456','#ecdcaa','medical']],
    [44.22,['大谢复印店','#236998','#f4f5eb','shop','复印   ·   打印   ·   装订']],
    [51.911,['中国体育彩票','#2f5591','#f6f5f4','food']],
    [70.173,['科海书店','#244347','#fff3cd','shop','图 书  ·  教 材  ·  文 具']]
  ]
  let a=.022
  for(const [b,style] of frontage){
    retailBay(tower,k,a,b-.035,style,a<22)
    tower.box(k.wall,b,2.321,.169,.324,4.637,.743,'#dcddda',3.502)
    a=b
  }
  for(const d of [22.941,33.618])plantTub(tower,k,d,1.054,.08,.893)
}
export function yuguDistrict(shops:ShopKit){
  shops.zone(new Front(hotel.a,hotel.b),orangeHalls,78)
  shops.zone(new Front(lobby.a,lobby.b),mainLobby,61)
  shops.zone(new Front(postal.a,postal.b),postBlock,85)
  shops.zone(tower,huangTower,115)
  shops.zone(new Front(huang.a,huang.pt(70,0)),groundRow,88)
  shops.zone(new Front(huang.pt(70.13,0),huang.pt(87.67,0)),yuguMarket,54)
}

// The hotel entrance faces across the narrow lane. The storefront strip
// turns the corner onto Yugu Rd, where the bakery occupies the north end.
function orangeHalls(k:Zone){
  for(const f of fronts(hotel.p)){
    const south=f.nx<-.94&&f.len>10
    f.box(k.wall,f.len*.5,south?13.411:11.134,-.16,f.len+.047,south?17.718:22.272,.307,'#f1f0ea',3.564)
    f.box(k.g,f.len*.5,22.102,-.062,f.len+.278,.391,.47,'#b4b7b6')
    if(f.len<5.08)continue
    const count=Math.max(2,Math.floor(f.len/3.777)),pitch=(f.len-.882)/count
    for(let j=0;j<count;j++){
      const u=.441+(j+.5)*pitch
      f.box(k.g,u,13.083,.033,pitch*.689,16.487,.127,j%3?'#898e8d':'#7a7e7e')
      for(let i=0;i<5;i++){
        const y=6.837+i*3.254
        windowPane(f,k,u,y,.121,pitch*.621,1.966,true)
        if(!south&&i%2)aircon(f,k,u+pitch*.282,y-1.261,.338)
        if(south||j%3===1)for(const s of [-1,1]){
          f.box(k.finish,u+s*pitch*.326,y,.295,pitch*.186,3.231,.058,'#b9bbb8')
          for(let m=-5;m<=5;m++)f.box(k.little,u+s*pitch*.326,y+m*.267,.322,pitch*.176,.093,.047,'#9aa0a6')
        }
      }
    }
  }
  k.g.floor(hotel.p,22.195,'#9f9c92')
  const f=new Front(hotel.a,hotel.b)
  f.box(k.g,16.523,22.582,-11.267,11.67,1.157,5.13,cloud)
  for(const [a,b,style] of [
    [.006,9.29,['可莎蜜儿','#70242a','#fff5d5','food','玉 泉 店']],
    [9.32,18.315,['便利店','#325347','#eff9e3','shop']],
    [18.35,25.334,['链家','#108252','#f6fcf0','medical','L I A N J I A']],
    [25.363,35.811,['','#393c43','#dadcd7','shop']]
  ] as [number,number,ShopBay][])retailBay(f,k,a,b,style)
  // Two pastry display cases with wood trays, price tabs and shelf lights.
  for(const u of [1.767,7.567]){
    f.box(k.g,u,.912,.495,2.408,1.571,.145,'#52362b')
    for(let j=0;j<3;j++){
      f.box(k.inside,u,.524+.398*j,.688,2.318,.311,.253,'#97664c')
      f.box(k.metal,u,.415+.397*j,.862,2.364,.057,.334,'#3b3031')
      f.box(k.bright,u,.776+.397*j,.896,2.367,.023,.044,'#ffdf92')
      for(let i=0;i<6;i++){
        const x=u+(i-2.5)*.363,[a,,b]=f.at(x,0,.899)
        k.fixtures.ellipsoid(a,.513+j*.4,b,.147,.094,.097,(i+j)%3?'#ebb15c':'#b87532',7,4)
        f.box(k.little,x,.607+j*.4,.991,.124,.069,.021,'#fff2dc')
      }
    }
    f.face(k.clear,u,1.185,1.042,2.354,1.676,'#a9c2c2')
  }
}
function mainLobby(k:Zone){
  const f=new Front(lobby.a,lobby.b),u=8.046
  f.box(k.g,u,2.42,-4.61,15.773,4.99,.27,'#665942')
  f.box(k.inside,u,.358,-1.87,15.719,.516,5.161,'#e0cbb2')
  f.box(k.inside,u,3.897,-1.99,15.796,.33,5.681,'#e3bea1')
  for(const v of [.319,15.482])f.box(k.g,v,2.185,-1.868,.811,4.87,5.393,'#544e44')
  for(const v of [3.012,13.051]){
    f.box(k.finish,v,2.092,-1.93,5.661,4.697,3.791,'#a57745')
    for(let j=0;j<23;j++){
      const x=v-2.563+j*.238
      const t=Math.abs(x-v)/3
      f.box(k.fixtures,x,2.127,.053,.135,3.452,.121,t>.58?'#b7845b':'#ffcc85')
      f.box(k.bright,x,2.152,.019,.241,3.329,.073,t>.63?'#a5764c':'#cf996b')
    }
  }
  f.face(k.bright,u,2.13,-4.469,5.083,3.125,'#edb570')
  f.box(k.inside,u+.441,1.145,-3.363,3.513,1.142,.746,'#754635')
  for(let j=0;j<3;j++)f.box(k.bright,u+.391,1.062+.218*j,-2.967,3.327,.029,.049,'#ffd495')
  f.box(k.fixtures,u-.283,1.849,-3.248,.641,.342,.112,'#574a39')
  f.box(k.finish,u,3.036,-4.361,3.977,.671,.135,'#774423')
  f.panel(k.signs,u,3.034,-4.278,3.713,.527,'O R A N G E',{color:'#ffdc9d',emissive:.93,width:512})
  for(const x of [5.887,10.041]){
    f.box(k.inside,x,2.047,-2.597,.342,3.682,3.878,'#d99354')
    f.box(k.bright,x,2.092,-.653,.076,3.289,.058,'#ffe198')
  }
  for(let i=0;i<3;i++)f.box(k.bright,u,3.723,-3.786+i*1.655,4.152,.058,.142,'#ffdb7e')
  f.box(k.bright,u,.639,-.511,4.734,.022,.073,'#ffc374')
  f.box(k.finish,u,.881,-1.191,3.355,.483,.241,'#a66540')
  for(let i=0;i<9;i++){
    const x=u+(i-4)*1.519
    f.box(k.finish,x,3.111,.527,1.514,.062,.106,lead)
    if(i===2||i===6)f.box(k.finish,x,2.211,.53,.216,3.481,.169,'#4e4138')
    f.box(k.steel,x-.727,2.138,.691,.094,3.219,.103,'#302f2b')
    f.face(k.clear,x,2.164,.676,1.415,3.229,'#94aac2')
    f.box(k.bright,x,3.653,.733,1.261,.052,.022,'#ffde9e')
  }
  for(const s of [-1,1]){
    f.box(k.finish,u+.167*s,1.882,.768,.048,1.102,.091,'#ebc486')
    f.box(k.g,u+2.465*s,1.996,.652,.398,3.376,.435,'#312c2b')
    for(const i of [0,1]){
      const [x,,z]=f.at(u+s*(2.777+i*.589),0,1.019)
      k.finish.pole(x,.617,z,.147,.304,.451-.126*i,'#6d4534',12)
      k.bright.ellipsoid(x,1.245-.235*i,z,.26-.043*i,.26-.043*i,.26-.043*i,'#ffbe6f',12,7)
    }
    const x=u+s*4.398
    f.box(k.finish,x,.447,2.379,3.786,.876,.96,'#252f30')
    f.box(k.bright,x,.867,2.422,3.761,.04,.911,'#efc073')
    for(let b=-1;b<=1;b++){
      const [a,,d]=f.at(x+b*1.178,0,2.437)
      k.finish.ellipsoid(a,1.194,d,.478,.477,.449,b?'#425828':'#3f5728',9,5)
    }
  }
  for(let n=0;n<4;n++){
    const d=1.177+.388*n,h=[.614,.473,.329,.177][n]
    f.box(k.stone,u,h/2,d/2,13.511,h,d,'#efe0c9',2.64)
    f.box(k.bright,u,h-.046,d+.017,5.153,.043,.034,'#ffd274')
  }
  f.box(k.g,u,4.088,1.014,14.638,.961,2.141,'#372e2a')
  for(let i=-6;i<=6;i++){
    const [x,,z]=f.at(u+i*1.033,0,1.775)
    k.bright.pole(x,3.559,z,.063,.063,.087,'#ffe4af',8)
  }
  letters(f,k,u-1.948,4.113,2.091,3.124,.815,'桔子酒店','#ffc27d','#c94d0a')
  f.panel(k.signs,u+1.991,4.123,2.099,4.036,.892,'ORANGE Ⓗ',{color:'#ffb366',width:480,emissive:1.348})
  const sign=canvasMap(1024,94,c=>{
    c.fillStyle='#384349';c.fillRect(0,0,1024,94)
    for(let n=0;n<12;n++){
      c.save();c.translate(n*107,48+sin(n*3.185+.573)*41);c.rotate(n*.86)
      for(let b=0;b<(n%3?1:2);b++){
        c.fillStyle=['#bb5c32','#798ba3','#977747','#beb075','#d08468'][(n+b)%5]
        c.beginPath();c.arc(0,0,58-18*b,0,TAU);c.fill()
      }
      if(n%2)for(let j=-10;j<=10;j++){c.fillStyle='#384349';c.fillRect(j*6.6,-64,3.5,134)}
      c.restore()
    }
  })
  const art=new T.Mesh(new T.PlaneGeometry(14.16,1.296),new T.MeshLambertMaterial({map:sign,emissiveMap:sign,emissive:0x76716c}))
  art.position.set(...f.at(u,5.241,.477));art.rotation.y=f.yaw;k.signs.add(art)
}

function postBlock(k:Zone){
  const f=new Front(postal.a,postal.b)
  const green='#006d50'
  f.box(k.wall,21.087,8.94,-8.211,42.211,17.885,16.423,'#e9e3d8',3.52)
  f.box(k.g,21.099,17.848,-8.211,42.419,.284,16.654,'#a6a298')
  for(let i=0;i<4;i++){
    const y=6.28+3.194*i
    for(const face of fronts(postal.p)){
      const n=Math.max(3,Math.floor(face.len/3.242))
      for(let j=0;j<n;j++){
        const u=face.len*(j+.5)/n
        windowPane(face,k,u,y,.109,2.324,1.605,i!==1)
        if((i+2*j)%3===0)aircon(face,k,u+.56,y-1.289,.29,.929)
      }
      face.box(k.g,face.len/2,y-1.534,.082,face.len+.261,.185,.341,'#b7bbae')
    }
  }
  for(const x of [2.248,17.663,32.694]){
    f.box(k.g,x,18.442,-7.49,3.871,1.202,5.34,cloud)
    for(let i=0;i<3;i++)f.box(k.steel,x,18.217,-3.441+i*3.13,1.676,.548,1.217,'#879296')
  }
  retailBay(f,k,13.177,21.453,['','#5b463a','#fff5d7','food'])
  retailBay(f,k,21.502,32.072,['','#64523d','#ebeadc','shop'])
  retailBay(f,k,32.126,42.187,['','#a9a89c','#cabab2','food'])
  f.box(k.g,6.579,2.124,.196,13.14,4.215,.581,'#596560')
  for(let i=0;i<8;i++){
    const u=1.753+1.423*i
    windowPane(f,k,u,1.644,.51,1.39,2.898,false)
    f.box(k.metal,u-.704,1.712,.593,.101,3.27,.147,steel)
    f.face(k.clear,u,1.648,.649,1.341,2.981,'#6faa9d')
    f.box(k.finish,u,1.293,.689,1.428,.096,.03,green)
    if(i===3||i===4)f.box(k.metal,u+(i===3?.48:-.48),1.321,.765,.063,.866,.093,'#d2c6aa')
  }
  for(const u of [1.167,12.44])f.box(k.stone,u,1.612,.588,.64,3.211,1.189,'#ded8c7',2.43)
  f.box(k.g,6.6,3.884,.733,13.22,1.473,1.574,green)
  f.box(k.inside,6.6,3.274,1.526,13.179,.068,.043,'#ebbd55')
  letters(f,k,4.309,3.933,1.543,4.391,1.05,'中国邮政','#fffcde')
  f.panel(k.signs,9.656,3.975,1.538,4.975,.938,'浙大玉泉校区邮政所',{sub:'CHINA POST',emissive:.53,width:628})
  f.box(k.bright,6.617,3.119,1.263,11.397,.043,.077,'#fffade')
  const [x,,z]=f.at(11.575,0,2.02)
  for(const [y,r,t,h] of [[.073,.328,.283,.115],[.188,.26,.24,1.098],[1.286,.308,.306,.078],[1.365,.282,.051,.153]])
    k.g.pole(x,y,z,r,t,h,green,16)
  f.box(k.finish,11.575,1.12,2.27,.28,.101,.026,'#25322a')
  f.panel(k.signs,11.575,.924,2.283,.311,.133,'邮　筒',{color:'#ecd6a6',width:104})
  f.box(k.finish,1.167,2.043,1.204,.561,.396,.028,'#0a4e80')
  f.panel(k.signs,1.167,2.043,1.226,.543,.373,'157',{width:128,sub:'玉古路'})
}
