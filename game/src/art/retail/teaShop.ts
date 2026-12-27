import {kiosk as f,letters,contact,chalk,steel,soot,type Zone} from './shopfront'
import {type,placard,fadePanel,register,edgeTrim} from './shopDetails'
import {flavors} from '../../activities/delivery/errands'
import {Front} from '../core/front'
import {store} from '../../world/streets/service'
import {PI,TAU,cos,sin} from '../../math'

// These signs are drawn at runtime on transparent plates using the layout
// visible in the service office's photograph. No photo is shipped.
export function fascia(k:Zone){
  placard(f,k,.238,4.026,1.829,1.095,1.116,[320,320],c=>{
    c.shadowColor='#342919b5';c.shadowBlur=6;c.shadowOffsetX=-5;c.shadowOffsetY=5
    c.fillStyle='#f8fbf6'
    c.fill(new Path2D('M10 56H68V20H132V42H185V60H252V24H310V300H126V285H10Z'))
    c.shadowColor='transparent'
    c.fillStyle='#154259'
    c.fill(new Path2D('M31 76H86V39H113V76H138Q149 74 153 59L174 60Q172 97 138 99H113V178Q113 241 50 243V218Q86 217 86 180V99H31Z M25 150L48 112L71 150Z'))
    c.fill(new Path2D('M171 128Q171 88 204 88H284V138Q284 173 254 173H171V156L141 143Z M150 187H285V211H244V259H285V281H228Q204 281 183 266L172 281H146Q149 229 205 223V245L193 248Q204 257 220 257V211H150Z'))
    c.fillStyle='#fbfff6'
    for(let n=0;n<5;n++)c.fillRect(248,105+n*10,12,3)
    type(c,'QIU SHI',63,178,11,'#114262',58)
    type(c,'MARKET',65,190,11,'#114262',55)
    type(c,'浙大超市',71,262,13,'#14425d',96)
    type(c,'生活',276,46,13,'#16435c',40)
    c.strokeStyle='#a33638';c.lineWidth=6;c.beginPath();c.arc(269,234,9,0,TAU);c.stroke()
  })
  letters(f,k,4.94,4.081,1.843,7.429,.991,'浙大超市 求是生活',chalk,'#4d4542','900',.089)
  letters(f,k,8.207,3.388,1.85,1.486,.493,'启园店',chalk,'#564c45')
  for(let j=0;j<36;j++){
    const pt=(t:number,r:number):[number,number,number]=>[9.922+.501*cos(t),4.083+.507*sin(t),r]
    f.line(k.finish,pt(TAU*j/36,1.76),pt(TAU*(j+1)/36,1.76),.054,'#454646',6)
    f.line(k.finish,pt(TAU*j/36,1.822),pt(TAU*(j+1)/36,1.822),.036,chalk,6)
  }
  placard(f,k,9.922,4.085,1.82,.965,.973,[192,192],c=>{
    c.fillStyle='#353239';c.beginPath();c.arc(96,96,96,0,TAU);c.fill()
    c.fillStyle='#fcfff4'
    c.fill(new Path2D('M83 16Q111 19 106 49L101 91H88Z M26 52Q49 48 78 51V68Q37 68 26 52 M116 52Q145 47 166 69L115 66Z'))
    c.fill(new Path2D('M41 99H138L148 108L133 161L102 158L63 162L57 149Z M73 117L78 143H118L123 117Z'),'evenodd')
  })
  placard(f,k,10.72,4.052,1.853,.459,.824,[112,224],c=>{
    c.shadowColor='#231e1b';c.shadowOffsetX=-4;c.shadowOffsetY=4
    type(c,'茶',32,63,56,'#fffdf7',50)
    type(c,'饮',32,145,56,'#fffdf7',50)
    c.rotate(PI/2);type(c,'GOOD ME',111,-84,37,'#fffdf7',198,600)
  },.42)
  letters(f,k,11.867,4.035,1.873,1.813,1.133,'古茗','#fffef4','#362e2b','900',.081)
}

function cupImage(c:CanvasRenderingContext2D,x:number,y:number,s:number,tint:string){
  c.save();c.translate(x,y);c.scale(s,s)
  c.fillStyle='#17322d25';c.beginPath();c.ellipse(12,102,58,9,0,0,TAU);c.fill()
  const v=c.createLinearGradient(0,-74,0,95)
  v.addColorStop(0,'#f8edce');v.addColorStop(.28,tint);v.addColorStop(.87,tint);v.addColorStop(1,'#7e4833')
  c.fillStyle=v
  c.fill(new Path2D('M-59 -74H59L44 93Q0 109 -44 93Z'))
  c.fillStyle='#64452d'
  for(let i=0;i<13;i++){c.beginPath();c.arc(-34+(i%6)*13,79-12*Math.floor(i/6)+4*sin(6*i),6,0,TAU);c.fill()}
  c.fillStyle='#ffffff98';c.fillRect(-44,-64,5,97)
  c.fillStyle='#f7f4e8';c.fillRect(-65,-82,130,12)
  c.fillStyle='#252723';c.fillRect(-26,-122,9,41)
  c.fillStyle='#fffaf0';c.beginPath();c.arc(0,-5,32,0,TAU);c.fill()
  type(c,'古',0,-3,40,'#373c30',53)
  c.restore()
}
function menu(k:Zone){
  f.box(k.inside,9.397,2.473,-5.45,3.332,.816,.187,'#392f2a')
  f.box(k.bright,9.397,2.479,-5.349,3.266,.752,.031,'#fff8e7')
  placard(f,k,9.4,2.478,-5.326,3.238,.737,[1024,232],c=>{
    c.fillStyle='#fff8e8';c.fillRect(0,0,1024,232)
    for(const [i,q] of flavors.entries()){
      const x=i*342
      c.fillStyle=['#fbedd3','#ebf3da','#fbe3d3'][i];c.fillRect(x+3,3,333,227)
      c.fillStyle=['#f4d398','#d7e4a0','#f5bf9c'][i];c.beginPath();c.arc(x+88,118,75,0,TAU);c.fill()
      cupImage(c,x+89,124,.835,q.tint)
      type(c,'玉 泉   限 定',x+242,55,20,'#855335',154,600)
      type(c,q.name,x+242,114,38,'#33261f',160)
      type(c,q.effect,x+242,177,25,'#755c43',164,600)
    }
  },.67)
  for(let j=0;j<2;j++)f.box(k.metal,8.861+j*1.073,2.479,-5.317,.03,.79,.042,'#625249')
}
function sealer(k:Zone,u:number,z:number){
  // The heat-sealing press has a fork, a film spool, a cup well and two
  // rails. Leave the operator's side of the countertop clear.
  const body='#433f39'
  f.box(k.fixtures,u,1.289,z,.367,.065,.451,body)
  f.box(k.fixtures,u,1.551,z-.104,.317,.511,.209,steel)
  f.box(k.fixtures,u,1.732,z+.069,.346,.138,.286,body)
  for(const a of [-1,1])f.box(k.little,u+.133*a,1.49,z+.096,.018,.374,.018,steel)
  let [x,,v]=f.at(u,0,z+.094)
  k.little.pole(x,1.321,v,.105,.105,.043,steel,12)
  k.little.pole(x,1.365,v,.055,.07,.183,'#d3a46d',12)
  k.little.pole(x,1.541,v,.075,.075,.019,chalk,12)
  f.box(k.bright,u-.072,1.716,z+.216,.103,.041,.009,'#53ddbe')
  for(let i=0;i<2;i++)f.box(k.little,u+.048+i*.055,1.714,z+.216,.03,.03,.012,i?'#e6ebdd':'#e84821')
  for(let j=0;j<2;j++){
    const d=z-.074+j*.198
    f.line(k.little,[u,1.792,d],[u,1.882,d],.025,steel)
    k.fixtures.rod(f.at(u-.129,1.9,d),f.at(u+.127,1.9,d),.089,.089,j?'#e4cd9e':'#eee8db',14,true)
    for(const edge of [-1,1])f.line(k.little,[u+.13*edge,1.9,d],[u+.147*edge,1.9,d],.026,soot)
  }
}

export function brewArea(k:Zone){
  const back='#ae8869'
  f.box(k.inside,9.436,1.52,-5.727,3.37,2.779,.195,'#d7c3a5')
  f.box(k.inside,9.46,.702,-5.115,3.38,1.095,.821,back)
  f.box(k.finish,9.46,1.235,-5.133,3.43,.071,.926,'#e4dcca')
  f.box(k.inside,9.462,1.746,-5.58,3.426,.893,.059,'#72563e')
  f.box(k.bright,9.441,2.06,-5.347,3.137,.029,.13,'#ffebb4')
  f.box(k.inside,7.783,1.53,-4.633,.117,2.711,2.079,'#857058')
  menu(k)
  for(let j=0;j<4;j++){
    const u=8.062+j*.481,d=-5.153
    f.box(k.fixtures,u,1.615,d,.421,.684,.511,j%2?'#b4b3ad':'#524f47')
    f.box(k.little,u,1.79,d+.26,.351,.161,.041,soot)
    f.box(k.fixtures,u,1.495,d+.273,.231,.289,.034,'#343532')
    f.box(k.little,u,1.612,d+.335,.073,.062,.137,steel)
    f.box(k.little,u,1.346,d+.314,.333,.031,.194,steel)
    f.box(k.bright,u-.075,1.807,d+.287,.116,.046,.012,j%2?'#f6c376':'#94d3b5')
    f.box(k.little,u+.067,1.793,d+.287,.078,.059,.015,'#877c6a')
  }
  for(let j=0;j<6;j++){
    const u=9.919+j*.167,[x,,z]=f.at(u,0,-5.005)
    const h=.268+.063*(j%3)
    k.fixtures.pole(x,1.284,z,.061,.068,h,j%2?'#ac6050':'#d8985f',10)
    k.little.pole(x,1.284+h,z,.044,.03,.067,steel,8)
    k.little.pole(x,1.351+h,z,.018,.014,.078,soot,7)
    k.little.pole(x,1.381,z,.068,.068,.111,chalk,10)
    f.box(k.little,u+.022,1.431+h,-5.005,.093,.018,.027,soot)
  }
  f.box(k.inside,10.391,1.782,-5.138,1.233,.084,.573,back)
  for(let j=0;j<5;j++){
    const [x,,z]=f.at(9.914+j*.23,0,-5.124)
    k.fixtures.pole(x,1.821,z,.081,.091,.214,j%2?'#e8cd9c':'#81955c',12)
    k.fixtures.pole(x,2.023,z,.093,.093,.024,'#ede4d3',12)
  }
  const a=9.419
  contact(f,k,a,.197,-3.294,4.927,2.84)
  f.box(k.inside,a,.667,-2.966,3.387,.941,1.039,'#a98b69')
  f.box(k.inside,a,1.173,-2.946,3.467,.164,1.159,'#f1e8d9')
  for(let j=0;j<48;j++)f.box(k.fixtures,7.77+j*.07,.657,-2.428,.029,.807,.038,j%3?'#c5a57d':'#d3b58e')
  edgeTrim(f,k,a,.239,-2.42,3.391,'#766953')
  f.box(k.bright,a,1.091,-2.415,3.382,.017,.031,'#ffdb91')
  f.box(k.inside,9.407,.716,-2.4,1.712,.492,.068,'#f7efdf')
  f.panel(k.signs,9.41,.733,-2.354,1.639,.46,'古  茗  ·  取 茶',{color:'#493825',sub:'GOOD ME     YUQUAN',width:384,emissive:.49})
  register(f,k,8.144,-2.73,1.254)
  sealer(k,10.757,-2.917)
  for(let j=0;j<4;j++){
    const [x,,z]=f.at(8.754+j*.235,0,-2.627-.051* cos(j*2))
    const h=.19+.017*(j%2)
    k.fixtures.pole(x,1.258,z,.06,.073,h,flavors[j%3].tint,14)
    k.little.pole(x,1.29,z,.063,.066,.036,'#673b25',10)
    k.little.pole(x,1.332,z,.068,.071,.073,'#f1ebd9',12)
    k.little.pole(x,1.258+h,z,.079,.079,.021,'#f6f4ed',14)
    k.little.pole(x,1.279+h,z,.009,.009,.089,soot,6)
    contact(f,k,8.754+j*.235,1.254,-2.627-.051*cos(j*2),.276,.307)
  }
  for(let j=0;j<3;j++){
    const [x,,z]=f.at(10.023+j*.156,0,-3.068)
    const n=6+j%2*4
    k.fixtures.pole(x,1.262,z,.056,.066,.178+.025*n,'#ece7d9',12)
    for(let i=0;i<n;i++)k.little.pole(x,1.446+i*.025,z,.072,.072,.013,chalk,12)
  }
  // A return tiled wall, glass return, warm strip lights and a pickup ledge.
  for(const x of [7.986,9.267,10.534]){
    const [u,,z]=f.at(x,0,-2.987)
    k.little.pole(u,2.684,z,.01,.01,.235,soot,5)
    k.little.pole(u,2.543,z,.136,.066,.152,'#704b33',10)
    k.bright.pole(u,2.522,z,.117,.117,.022,'#ffebbf',10)
  }
  const side=new Front(store.pt(11.045,-5.79),store.pt(11.045,.056))
  fadePanel(side,k.inside,2.904,1.484,0,5.784,2.687,'#dfd7c4','#b79c78')
  for(let i=0;i<19;i++)side.box(k.metal,.191+i*.3,1.49,.016,.008,2.636,.013,'#957f6b')
  side.box(k.inside,4.538,1.693,.044,1.314,1.695,.094,'#644732')
  placard(side,k,4.538,1.693,.095,1.236,1.619,[384,512],c=>{
    c.fillStyle='#e5edcf';c.fillRect(0,0,384,512)
    type(c,'桂 花 轻 乳',192,61,52,'#384a31',333)
    type(c,'玉 泉  ·  九 月',192,122,23,'#657c44',266)
    cupImage(c,192,308,1.42,flavors[1].tint)
    type(c,'古 茗      GOOD ME',192,479,20,'#425039',264)
  },.47)
}

export function promo(k:Zone){
  f.box(k.inside,10.542,.951,.452,.573,1.501,.172,'#e69534')
  f.box(k.metal,10.542,.242,.438,.647,.08,.413,'#646861')
  placard(f,k,10.542,.956,.546,.558,1.467,[176,464],c=>{
    c.fillStyle='#fede52';c.fillRect(0,0,176,464)
    type(c,'8.9',88,54,92,'#aa3918',152,900)
    type(c,'鲜 果 茶',88,127,35,'#a13a16',144)
    c.fillStyle='#f6933c';c.beginPath();c.arc(71,293,108,0,TAU);c.fill()
    cupImage(c,84,288,1.137,'#bc6242')
    type(c,'古 茗',88,428,30,'#451d17',125)
  },.37)
}
