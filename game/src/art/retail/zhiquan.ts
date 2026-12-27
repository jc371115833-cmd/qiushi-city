import {Front,fronts} from '../core/front'
import {retailBay} from './retail'
import {coffeeShop} from './coffee'
import {verticalText} from './yuguMarket'
import {type ShopKit,type Zone,grocer,ledStrip,windowPane,aircon,letters,soot,chalk,steel} from './shopfront'
import {eastShops,westShops,ext,extraShops,type StreetFrame} from '../../world/streets/highStreet'
import {rng,TAU,cos,sin} from '../../math'

function kioskRow(k:Zone,v:StreetFrame){
  const {g,wall,metal,finish}=k,body=extraShops.find(b=>b.id===v.id)!
  const front=new Front(v.a,v.b),h=body.h
  g.floor(v.p,h-.158,'#797d7e')
  for(const f of fronts(v.p)){
    const main=f.nx*front.nx+f.nz*front.nz>.9
    const u=f.len*.5
    f.box(g,u,h-.125,.027,f.len+.285,.225,.331,'#b9bdb2')
    f.box(metal,u,h+.021,.034,f.len+.355,.099,.363,'#81908c')
    if(main&&v!==ext){
      f.face(g,u,h-.297,-.084,f.len,.408,'#828277');continue
    }
    f.face(wall,u,h/2,0,f.len,h,'#e7e6db',2.713)
    if(v===ext&&f.nz>.81)continue
    const n=Math.max(1,Math.floor(f.len/3.1))
    for(let i=0;i<n;i++){
      const x=(i+.5)*f.len/n
      windowPane(f,k,x,2.012,.082,1.934,1.753)
      if(i%3===1)aircon(f,k,x,3.564,.338,.889)
    }
    for(const x of [.414,f.len-.419])f.box(finish,x,2.115,.14,.093,4.163,.094,'#a4a698')
    f.box(g,u,.226,.05,f.len,.413,.127,'#8b8879')
  }
  const n=Math.floor(front.len/7.228)
  for(let j=0;j<n;j++){
    const u=(j+.5)*front.len/n
    front.box(finish,u,h-.064,-6.32,1.517,.293,1.228,steel)
    front.box(g,u,h+.198,-6.32,1.043,.269,.978,'#616b6f')
    front.box(metal,u,h+.374,-6.32,1.253,.083,1.176,steel)
  }
  return front
}
function teaShop(f:Front,k:Zone){
  const a=29.195,b=westShops.w,x=(a+b)/2,w=b-a
  retailBay(f,k,a,b,['','#0d6e6b',chalk,'shop'])
  f.box(k.g,x,3.783,.412,w-.115,1.239,.167,'#105f63')
  for(let i=0;i<14;i++){
    const u=a+.246+i*.419
    f.line(k.metal,[u,i%2?4.188:3.434,.509],[u+.389,i%2?4.301:3.282,.509],.012,'#91a996')
  }
  f.box(k.finish,a+.875,3.817,.522,.804,.811,.089,'#fff7e1')
  f.panel(k.signs,a+.876,3.812,.579,.778,.592,'求是',{color:'#166566',width:159})
  letters(f,k,x+.697,3.918,.533,3.489,.722,'浙大超市',chalk,'#32675f')
  f.panel(k.signs,x+.681,3.402,.531,1.768,.317,'求是茶业',{width:286,color:'#f2ebca'})
  for(const s of [-1,1]){
    f.box(k.slats,x+2.308*s,1.591,.62,.644,2.844,.269,'#726555',2.029)
    verticalText(f,k,x+2.307*s,1.619,.764,.28,2.487,
      s===-1?'九曲翠山茶聖第':'一溪活水讀書窗','#bcac91','#514339')
  }
  f.box(k.finish,x,.078,1.055,1.913,.054,1.047,'#a53329')
  const r=new Front(westShops.b,westShops.pt(westShops.w,-7.915))
  r.box(k.g,3.918,3.792,.284,8.039,1.218,.649,'#146963')
  letters(r,k,3.119,3.767,.634,3.862,.661,'求是茶业',chalk,'#1c4e3e')
}
function eyewear(f:Front,k:Zone){
  const {finish,g,metal,clear,inside,bright,little}=k,x=3.499
  f.box(g,x,1.685,-.021,6.941,3.367,.297,'#42484b')
  f.box(g,x,3.756,.172,6.989,1.324,.531,'#1e5453')
  for(let j=0;j<53;j++){
    const u=.11+j*.13
    f.box(finish,u,3.776,.45,.026,1.243,.029,'#306562')
  }
  f.box(g,x,2.979,.311,6.934,.843,.607,'#e1e1d5')
  letters(f,k,1.472,2.999,.637,2.636,.541,'求是生活','#5e6367','#b7b8b7')
  letters(f,k,5.212,2.999,.637,2.785,.541,'亮点眼镜','#555a61','#a9b7bb')
  f.panel(k.signs,x,3.876,.493,4.556,.608,'亮 点 眼 镜',{width:428})
  for(const s of [-1,1]){
    const u=x+s*.267
    for(let i=0;i<14;i++){
      const pt=(j:number):[number,number,number]=>[u+.197*cos(j*TAU/14),3+.131*sin(j*TAU/14),.638]
      f.line(finish,pt(i),pt(i+1),.024,'#6c4d42',5)
    }
  }
  f.box(finish,x,3.018,.639,.126,.045,.036,'#694e44')
  for(const u of [.182,2.635,4.279,6.794]){
    f.box(k.wall,u,1.381,.217,.296,2.749,.44,chalk,1.514)
  }
  for(const u of [1.379,5.538]){
    f.box(inside,u,1.31,.177,2.106,2.39,.095,'#bfd1cf')
    for(let j=0;j<5;j++){
      const y=.462+j*.342
      f.box(finish,u,y,.32,2.142,.064,.41,steel)
      f.box(bright,u,y-.033,.482,1.997,.027,.032,'#c7f6ff')
      for(let l=0;l<6;l++){
        const p=u+(l-2.5)*.336
        f.box(little,p,y+.094,.355,.211,.107,.105,chalk)
        f.box(little,p,y+.138,.417,.193,.014,.012,soot)
        for(const s of [-1,1])f.box(little,p+s*.054,y+.119,.421,.068,.052,.016,l%2?'#4e4b49':'#223854')
      }
    }
    f.face(clear,u,1.313,.573,2.095,2.442,'#a2cdd5')
  }
  f.face(clear,x,1.334,.367,1.414,2.446,'#b3c8d7')
  for(const s of [-1,1])f.box(metal,x+.114*s,1.306,.474,.051,.674,.106,steel)
  f.box(finish,x,.104,.436,6.795,.121,1.016,'#999993')
  const r=new Front(eastShops.pt(0,-7.971),eastShops.a)
  r.box(g,4.02,3.75,.271,8.017,1.307,.464,'#215554')
  letters(r,k,5.013,3.703,.541,3.293,.614,'亮点眼镜')
}

function bread(f:Front,k:Zone){
  const a=7.021,b=15.406,w=b-a,x=(a+b)*.5,gold='#fade83'
  const {g,slats,finish,inside,bright,metal,fixtures,little,clear}=k
  const rnd=rng(1732)
  f.box(g,x,2.231,-.163,w,4.671,.424,'#5d463d')
  f.box(slats,x,3.859,.202,w-.094,1.363,.541,'#7a6a5f',3.24)
  letters(f,k,x,3.864,.509,3.813,.866,'达克布蕾',gold,'#4f3e30')
  f.box(g,x,3.208,.772,w,.158,1.688,'#65544d')
  f.box(finish,x,3.255,1.539,w+.093,.082,.15,'#e3d1a8')
  f.box(bright,x,3.122,1.588,w-.123,.029,.055,'#fff4c8')
  for(let j=0;j<4;j++)ledStrip(f,k,a+1.11+j*2.042,3.083,.706,.418,.162)
  for(const u of [a+.26,x-1.374,x+1.304,b-.255]){
    f.box(slats,u,1.613,.328,.487,3.245,.673,'#927966',2.908)
    f.box(metal,u,.182,.363,.511,.313,.669,soot)
  }
  for(const s of [-1,1]){
    const u=x+s*2.775
    f.box(inside,u,1.367,.098,2.223,2.211,.098,'#9b805f')
    for(let j=0;j<3;j++){
      const y=.628+j*.551
      f.box(finish,u,y,.354,2.173,.077,.405,'#734e39')
      f.box(bright,u,y-.064,.523,2.098,.036,.024,'#ffeabc')
      for(let i=0;i<6;i++){
        const p=u+(i-2.5)*.344
        const [cx,,cz]=f.at(p,y,.393)
        fixtures.ellipsoid(cx,y+.157,cz,.145,.086+.091*rnd(),.129,
          j===0?'#d59c50':j===1?'#f6ce87':'#ae683c',9,5)
        f.box(little,p,y+.075,.358,.294,.043,.272,'#dbab6d')
      }
    }
    f.face(clear,u,1.562,.564,2.32,2.162,'#c2d6d2')
    f.panel(k.signs,u,2.611,.654,1.747,.427,s===1?'手作烘焙':'现烤面包',{color:gold,width:256})
  }
  f.face(inside,x,1.329,.182,2.116,2.271,'#5a4540')
  f.face(clear,x,1.354,.519,2.171,2.33,'#cee2e1')
  f.panel(k.signs,x,2.763,.559,1.527,.426,'COFFEE',{color:gold,width:312})
  for(const s of [-1,1])f.box(metal,x+s*.126,1.22,.586,.039,.593,.048,'#ddbe75')
  f.box(g,x,.079,.537,w,.114,1.317,'#c2b3a1')
  f.box(finish,x,.151,.811,1.875,.035,.712,'#9c3032')
  f.box(metal,x+1.536,.61,1.416,.077,1.132,.074,steel)
  f.box(metal,x+1.536,.09,1.416,.435,.072,.407,steel)
  f.box(finish,x+1.536,1.217,1.339,.618,.572,.06,chalk)
  f.panel(k.signs,x+1.536,1.23,1.376,.539,.524,'今日面包',{width:157,color:'#64433c',sub:'BAKERY'})
  // A folding canvas sunshade, scaled from the ochre parasol by the entrance.
  const base=x-2.991
  f.line(metal,[base,.022,1.794],[base,2.673,1.794],.034,steel)
  const pt=(i:number,h:number,r:number)=>f.at(base+cos(i*TAU/8)*r,h,1.794+sin(i*TAU/8)*r)
  for(let i=0;i<8;i++){
    const l=pt(i,2.423,1.391),r=pt(i+1,2.423,1.391),t=pt(0,2.811,0)
    finish.tri(l,r,t,'#bd744f');finish.tri(r,l,t,i%2?'#ce8957':'#df9565')
    finish.quad(l,pt(i,2.259,1.391),pt(i+1,2.259,1.391),r,'#bc7656')
  }
}
function fastFood(f:Front,k:Zone){
  const a=15.465,b=eastShops.w,w=b-a,x=(a+b)/2
  const red='#b62333',ink='#292e35',{g,finish,metal,bright,signs}=k
  retailBay(f,k,a,b,['',ink,chalk,'food'])
  f.box(g,x,3.775,.504,w-.132,1.512,.322,red)
  f.panel(signs,x-.879,3.784,.696,2.331,1.272,'KFC',{color:'#fff9ec',width:390,emissive:.638})
  letters(f,k,x+1.465,3.764,.692,1.84,.661,'肯德基',chalk,'#7b2b2a')
  for(const s of [-1,1])for(const b of [0,1,2])f.box(finish,x+s*(3.25+b*.35),3.772,.673,.149,1.418,.033,chalk)
  for(const s of [-1,1]){
    const p=x+s*3.286
    f.box(finish,p,1.484,.562,1.313,1.73,.079,'#ede6d5')
    f.panel(signs,p,1.501,.609,1.144,1.561,s>0?'自助点餐':'到店取餐',{width:213,bg:s>0?'#9f2028':'#662c2e',sub:s>0?'ORDER':'PICK UP'})
    f.box(metal,x+s*1.468,1.549,.431,.213,2.89,.428,ink)
  }
  f.box(bright,x,2.977,.551,w-.566,.042,.066,'#ffe8cb')
  f.box(metal,x+.984,2.506,.853,.096,.079,1.434,metalColor)
  const edge=new Front(eastShops.pt(x+.996,1.666),eastShops.pt(x+.996,.372))
  edge.box(g,.624,2.649,0,.765,.771,.089,red)
  edge.panel(signs,.63,2.658,.058,.731,.575,'KFC',{width:159,color:chalk})
  new Front(edge.end,edge.start).panel(signs,.651,2.658,.058,.731,.575,'KFC',{width:159,color:chalk})
}
const metalColor='#424446'
function forecourt(k:Zone){
  const f=grocer,{g,finish}=k,r=rng(194)
  f.box(g,17.558,.357,8.681,6.429,.651,3.94,'#a97663')
  f.box(g,17.558,.681,8.681,6.506,.117,4.047,'#dabd9a')
  f.box(finish,17.556,.783,8.678,6.298,.123,3.839,'#393c28')
  for(let i=0;i<104;i++){
    const bush=i<24,u=17.56+(r()-.5)*(bush?4.15:5.949),d=8.68+(r()-.5)*(bush?1.712:3.169)
    const [x,,z]=f.at(u,0,d)
    k.green.ellipsoid(x,bush?1.197:.892,z,bush?.794:.526,bush?.437:.184,bush?.711:.499,
      bush?i%2?'#624038':'#663634':i%2?'#7d9d37':'#6b992f',9,5)
  }

}
export function zhiquanRow(kit:ShopKit){
  kit.zone(new Front(westShops.a,westShops.b),k=>{
    kioskRow(k,ext)
    const f=kioskRow(k,westShops)
    retailBay(f,k,.018,3.718,['','#583c32',chalk,'shop'])
    retailBay(f,k,3.745,9.329,['果果茶','#e8a847','#5c382b','tea'])
    // No reliable tenant for this bay. Keep the display anonymous.
    retailBay(f,k,9.373,19.21,['','#375f55',chalk,'shop'])
    coffeeShop(k,1);teaShop(f,k)
    forecourt(k)
  },85)
  kit.zone(new Front(eastShops.a,eastShops.b),k=>{
    const f=kioskRow(k,eastShops)
    eyewear(f,k);bread(f,k);fastFood(f,k)
  },74)
}
