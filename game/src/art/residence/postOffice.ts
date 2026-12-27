import {Front,fronts} from '../core/front'
import {litFloor,register,placard,type,fadePanel,canopyShade,edgeTrim} from '../retail/shopDetails'
import {Parcels} from '../retail/parcelBoxes'
import {depot as f,letters,windowPane,aircon,ledStrip,curtain,contact,steel,soot,type Zone} from '../retail/shopfront'
import {sample} from '../../math'
import {post,parcelShelves} from '../../world/streets/service'

const navy='#2e3a48',white='#f5f4ef',ink='#222831'
function rack(k:Zone,u:number,index:number){
  const z=-7.635
  for(const a of [-1,1])for(const b of [-1,1]){
    f.box(k.finish,u+.574*a,1.582,z+b*1.814,.067,2.328,.059,'#315d89')
    f.box(k.little,u+.577*a,.733,z+b*1.817,.086,.126,.082,'#d9a442')
  }
  for(let level=0;level<5;level++){
    const y=.59+.462*level
    f.box(k.inside,u,y,z,1.185,.068,3.646,'#e2e1d8')
    f.box(k.finish,u,y,z+1.827,1.22,.061,.038,'#df8135')
    for(const sign of [-1,1])f.box(k.inside,u+sign*.585,y,z,.053,.061,3.66,'#dd802f')
    for(let j=-2;j<=2;j++){
      f.box(k.little,u+j*.215,y+.018,z+1.847,.135,.044,.011,'#f1eee6')
      f.box(k.little,u+j*.215+.042,y+.018,z+1.854,.039,.027,.008,j===-1?'#c03c21':'#284175')
    }
  }
  const label=String.fromCharCode(65+index)
  f.box(k.finish,u,2.772,z+1.821,1.28,.462,.085,'#236fa2')
  f.panel(k.signs,u,2.779,z+1.873,1.181,.41,label+' 区',{color:'#fffef8',width:192,emissive:.25})
}
function windows(k:Zone,a:Front){
  const u=a.len*.5
  a.face(k.wall,u,6.066,0,a.len,4.413,'#e4e3de',2.39)
  a.box(k.steel,u,8.29,.102,a.len+.33,.21,.479,'#7c888a')
  a.box(k.g,u,8.119,.061,a.len+.28,.154,.371,white)
  a.box(k.g,u,5.501,.05,a.len,.083,.223,'#afaeaa')
  const count=Math.round(a.len/3.49),step=a.len/count
  for(let j=0;j<count;j++){
    const x=step*(j+.5)
    windowPane(a,k,x,6.702,.057,step-.337,2.099)
    for(const y of [5.627,7.711])a.box(k.steel,x,y,.154,step-.172,.099,.144,ink)
    for(let t=-1;t<=1;t++)a.box(k.metal,x+(step-.35)*t/2,6.654,.096,.061,2.074,.094,ink)
    if(j%3===1&&a.nz<.9)aircon(a,k,x,5.434,.387,.99)
  }
  const front=a.nz>.9
  if(!front){
    a.face(k.wall,u,2,.007,a.len,4,'#d3d0c8',2.61)
    for(let j=0;j<count;j++)windowPane(a,k,(j+.5)*step,2.34,.066,step-.55,1.927,false)
  }
}
function sortingHall(k:Zone){
  f.box(k.g,20.17,.177,-5.9,40.35,.348,12.486,'#adaba3')
  litFloor(f,k,.4135,[.015,40.334,-11.993,.273],[7.37,12.71,19.99,27.26,33.43],[-2.66,-6.18,-9.533],[20.244],'#d3d1c7',5.13)
  f.box(k.inside,20.165,3.885,-5.76,40.251,.106,11.947,'#dfdfd8')
  for(let i=0;i<21;i++)f.box(k.fixtures,20.18,3.828,-.115-i*.585,40.083,.007,.012,'#acaba5')
  for(let i=0;i<66;i++)f.box(k.fixtures,.438+i*.607,3.828,-5.707,.014,.007,11.776,'#b8b5ac')
  f.box(k.inside,20.17,2.078,-11.864,40.27,3.81,.317,white)
  for(const x of [.16,40.18])f.box(k.inside,x,2.029,-6.016,.313,3.869,12.61,white)
  for(const x of [7.37,12.71,19.99,27.26,33.43])for(const z of [-2.66,-6.18,-9.533])ledStrip(f,k,x,3.77,z,2.1,.276)
  const boxes=new Parcels(k)
  for(const [i,u] of parcelShelves.entries()){
    rack(k,u,i)
    boxes.load(u,-7.635,i)
  }
  for(let i=0;i<3;i++)boxes.parcel(17.764,1.462+.124*i,-4.014,.366,.119,.264,3,3-i)
  for(let i=0;i<3;i++)boxes.parcel(14.483,.416+.342*i,-3.139,.575,.339,.49,1,i)
  boxes.finish()
  contact(f,k,14.493,.416,-3.138,.985,.743)
  contact(f,k,16.181,.416,-3.967,5.258,2.334)
  deskDetails(k)
  for(const x of [4.2,10.48,16.66,22.78,28.95,35.19]){
    const c=x>12&&x<27?'#44779c':'#6d9397'
    f.box(k.finish,x,1.818,-11.497,5.956,2.79,.537,c)
    for(let j=0;j<8;j++){
      const u=x-2.61+j*.746
      for(let h=0;h<5;h++){
        const y=.694+h*.53
        f.box(k.fixtures,u,y,-11.196,.711,.505,.094,j===2||j===5?'#cfdee3':'#9cb8c7')
        f.box(k.fixtures,u+.216,y,-11.136,.136,.033,.038,'#485459')
      }
    }
  }
  f.box(k.inside,16.13,.892,-3.97,4.017,.951,.871,'#afaca2')
  f.box(k.inside,16.13,1.407,-3.982,4.147,.101,.993,white)
  f.box(k.finish,16.13,.998,-3.525,3.94,.69,.051,'#2b759b')
  f.panel(k.signs,16.13,1.012,-3.48,2.138,.534,'取件服务',{width:288})
  for(const x of [15.06,16.19,17.129])register(f,k,x,-4.02,1.457)
}
function deskDetails(k:Zone){
  f.box(k.inside,16.173,3.257,-3.926,3.273,.643,.112,'#175e8a')
  f.box(k.bright,16.174,2.978,-3.921,3.197,.029,.072,'#ccedee')
  for(const x of [14.913,17.431])f.box(k.metal,x,3.673,-3.923,.046,.319,.06,steel)
  f.panel(k.signs,16.187,3.278,-3.858,2.992,.588,'取件服务  ·  签收',{width:480,emissive:.63})
  f.box(k.little,14.463,1.579,-4.063,.389,.262,.357,'#dedfda')
  f.box(k.little,14.463,1.528,-3.886,.311,.099,.023,'#353b3f')
  f.box(k.little,14.463,1.541,-3.806,.247,.012,.211,white)
  f.box(k.bright,14.536,1.689,-3.878,.061,.016,.017,'#5adaa4')
  for(const z of [-1.847,-5.014]){
    for(const [a,b] of [[1.46,13.154],[23.52,38.785]]){
      const x=(a+b)/2
      f.box(k.inside,x,.419,z,b-a,.006,.044,'#e1b331')
      f.box(k.inside,x,.42,z-.068,b-a,.006,.069,'#355b80')
    }
  }
  // Make the outer faces easy to see on the way back from an aisle.
  for(const [i,u] of parcelShelves.entries()){
    const a=new Front(post.pt(u+.697,-9.576),post.pt(u-.697,-9.576))
    a.box(k.finish,.697,2.692,.025,1.19,.418,.075,'#276791')
    a.panel(k.signs,.697,2.695,.073,1.111,.36,String.fromCharCode(65+i)+' 区',{sub:'PICKUP',width:192,emissive:.32})
  }
  const rear=new Front(post.pt(40.153,-.315),post.pt(.282,-.315))
  rear.box(k.finish,19.916,3.298,-.031,3.914,.643,.216,'#205f68')
  rear.panel(k.signs,19.916,3.322,.087,3.781,.502,'出 口      ·      智 泉 路',{width:448,emissive:.59})
  for(let j=0;j<3;j++){
    const u=[6.937,13.796,31.829][j]
    rear.face(k.inside,u,2.359,.021,3.517,1.46,'#356184')
    rear.panel(k.signs,u,2.61,.029,3.107,.704,['A — D 区','E — H 区','菜 鸟 驿 站'][j],{width:384,emissive:.33})
    rear.panel(k.signs,u,1.999,.033,3.161,.179,['进门左手边','进门右手边','玉泉校区  ·  浙江大学邮递服务站'][j],{width:448})
    rear.box(k.metal,u,1.62,0,3.603,.05,.07,steel)
  }
}
function hedge(k:Zone,low:number,high:number){
  const center=(low+high)*.5,w=high-low
  f.box(k.wall,center,.319,1.14,w,.618,1.11,'#a39f9a',1.9)
  f.box(k.g,center,.63,1.14,w+.102,.091,1.176,'#e2d8ce')
  f.box(k.g,center,.8,1.14,w-.06,.292,.96,'#395a33')
  for(let i=0;i<72;i++){
    const [x,,z]=f.at(low+.24+(w-.48)*k.random(),0,.856+k.random()*.59)
    k.finish.ellipsoid(x,.956+.082*k.random(),z,.34,.169+k.random()*.079,.342,
      sample(k.random,['#4b773e','#587941','#748e41','#406531','#638249']),6,3)
  }
}
function entrance(k:Zone){
  const u=20.255,blue='#30669a'
  // The photographed black entrance has two returns, a tiled recess and
  // three pale treads. The wayfinding letters stand in their own planter.
  for(const sign of [-1,1]){
    const x=u+sign*10.68,w=9.84
    f.box(k.g,u+sign*2.9,2.214,.014,2.527,3.661,.52,'#e3e1d9')
    f.box(k.steel,x,2.05,-.011,w,3.834,.403,'#29323f')
    for(let j=-1;j<=1;j++){
      f.box(k.steel,x+j*4.968,2.049,.234,.313,3.809,.264,blue)
      f.box(k.finish,x+j*4.968,2.013,.373,.169,3.746,.021,'#4fa9ea')
    }
    f.box(k.g,u+sign*17.772,2.029,.043,4.679,4.038,.486,'#dfdfd8')
    windowPane(f,k,u+sign*17.85,2.414,.316,3.891,2.22)
    f.box(k.finish,x,3.725,.439,w+.54,.411,.706,white)
    const q=u+sign*5.13
    f.box(k.steel,q,2.184,1.377,.628,3.721,2.956,ink)
    f.box(k.finish,q,2.002,2.877,.607,3.518,.047,'#22252e')
  }
  for(const x of [15.64,24.74])f.box(k.wall,x,2.083,.032,1.667,4.044,.463,'#ede9df',2.23)
  f.box(k.steel,u,3.862,1.52,11.498,.286,2.991,ink)
  f.box(k.g,u,4.483,2.923,11.598,1.221,.231,navy)
  f.box(k.steel,u,5.071,2.944,11.631,.081,.301,'#565f65')
  letters(f,k,u,4.479,3.074,7.1,.718,'浙江大学邮递服务站',white,'#121c29','700',.22)
  for(const x of [16.73,18.994,21.382,23.673]){
    const [a,,b]=f.at(x,0,1.77)
    k.bright.pole(a,3.716,b,.097,.097,.031,'#fff8db',12)
  }
  for(let j=0;j<3;j++){
    const d=3.685-.354*j
    f.box(k.stone,u,.087+j*.127,d/2,11.91-.104*j,.159,d,'#d6cfc4',1.68)
    f.box(k.finish,u,.148+j*.127,d,11.99-.112*j,.029,.051,'#dddcd8')
    f.box(k.metal,u,.171+j*.127,d-.104,11.829-.11*j,.007,.061,'#8b837a')
  }
  f.box(k.finish,u,3.338,.124,3.444,1.031,.316,'#7f796e')
  f.box(k.steel,u,2.898,.287,3.502,.174,.172,'#202834')
  f.box(k.metal,u,2.874,.389,3.39,.022,.031,'#65737b')
  f.box(k.finish,u,.436,.378,3.271,.043,.782,'#625952')
  for(let j=0;j<13;j++)f.box(k.little,u,.461,.049+j*.059,3.131,.009,.014,'#3c3e40')
  // The canopy shades a small inset lobby flanked by delivery notices.
  for(const j of [-1,1]){
    const a=u+3.212*j
    fadePanel(f,k.inside,a,2.025,.317,2.879,3.151,'#958d86','#ddd9ce')
    edgeTrim(f,k,a,.491,.339,2.938)
    canopyShade(f,k,a,.433,3.775,.329,2.973,.893)
    contact(f,k,u+5.118*j,.42,1.344,1.606,4.515)
    for(let i=0;i<8;i++)f.box(k.fixtures,a,1.756+i*.233,.327,2.86,.009,.006,'#958f85')
  }
  contact(f,k,20.331,.42,1.002,13.355,4.642)
  contact(f,k,23.224,.42,.833,3.443,1.534)
  f.box(k.little,16.617,.892,.981,1.948,.083,.799,steel)
  f.box(k.little,16.674,.574,.734,1.89,.093,.56,'#afada6')
  for(const x of [15.842,17.362])f.box(k.little,x,.706,.914,.064,.579,.077,soot)
  f.box(k.little,16.583,1.99,.398,1.913,.749,.077,'#c9c0ae')
  placard(f,k,16.584,1.993,.451,1.867,.701,[512,192],c=>{
    c.fillStyle='#f1eeeb';c.fillRect(0,0,512,192)
    for(let i=0;i<3;i++){
      const x=88+168*i
      type(c,['物品寄递','自助取件','服务时间'][i],x,30,24,'#214366',137)
      for(let j=0;j<7;j++){
        c.fillStyle=j%3?'#535861':'#969c9e';c.fillRect(x-68,63+j*16,112+(i*j*9)%26,5)
      }
    }
  },.19)
  for(const x of [18.573,21.916]){
    f.box(k.metal,x,1.667,.328,.093,2.509,.112,steel)
    f.box(k.metal,x,1.564,.324,.04,.541,.087,soot)
  }
  curtain(f,k,18.69,21.82,.418,2.837,.317,.173)
  f.box(k.finish,23.249,.921,.679,1.943,1.013,.871,white)
  for(let j=0;j<3;j++)f.box(k.metal,22.438+j*.813,.922,1.121,.031,.859,.042,steel)
  f.box(k.finish,23.232,1.462,.68,2.012,.1,.941,'#dedcd7')
  for(let j=0;j<3;j++)f.panel(k.signs,16.231+.738*j,2.54,.371,.696,.286,
    ['寄快递','取包裹','服务台'][j],{bg:'#235991',color:white,width:192})
  f.panel(k.signs,23.36,2.806,.365,1.96,.214,'校 园 邮 政 服 务',{color:'#65533e',width:288})
  f.panel(k.signs,23.363,2.467,.375,1.34,.161,'浙江大学  ·  玉泉校区',{color:'#695f51',width:288})
  f.box(k.little,21.906,1.99,.405,.165,.284,.164,soot)
  f.face(k.bright,21.906,2.02,.489,.113,.105,'#95c9d0')
  f.box(k.g,17.811,1.02,.763,.709,1.201,.11,'#397abb')
  f.panel(k.signs,17.815,1.269,.829,.624,.418,'自助取件',{width:192})
  for(let j=0;j<4;j++)f.box(k.little,17.836,.785+j*.073,.828,.58,.024,.016,'#dde7e6')
  for(const [a,b] of [[.38,14.31],[26.38,39.976]])hedge(k,a,b)
  contact(f,k,29.143,.085,2.675,7.32,2.344)
  f.box(k.g,29.15,.311,2.607,5.341,.639,.772,'#344557')
  f.box(k.g,29.15,.667,2.607,5.32,.078,.784,'#23374c')
  for(const [x,y,t,w,h] of [[27.69,1.639,'CAI',1.437,.69],[27.989,1.011,'NIAO',1.988,.789],
    [30.362,1.022,'菜鸟驿站',2.52,.72]] as const)
    letters(f,k,x,y,2.837,w,h,t,white,'#3c5062',t.length===3?'500':'700',.052)
  for(const x of [27.221,28.352,29.169,30.34,31.368])
    f.box(k.metal,x,.844,2.65,.017,.247,.079,'#9a9fa2')
  f.line(k.metal,[15.68,.431,2.71],[15.68,1.56,2.71],.038,steel)
  for(let j=0;j<2;j++){
    f.line(k.metal,[15.68,.6+j*.853,.581],[15.68,.6+j*.853,2.71],.041,steel)
  }
}
export function postOffice(k:Zone){
  for(const a of fronts(post.p))windows(k,a)
  f.box(k.g,20.174,3.961,-5.981,40.31,.223,12.315,'#dad7cc')
  k.g.floor(post.p,8.23,'#83827b')
  for(let j=0;j<4;j++)f.box(k.g,5+j*9.58,8.512,-7.056,5.72,.58,2.594,'#b5b4ae')
  entrance(k);sortingHall(k)
}
