import * as T from 'three'
import {type Batch,type Geo,type P3,canvasMap,basicMat} from '../core/mesh'
import {type DinerFinish} from './dinerFinish'
import {Front} from '../core/front'
import {HALL,dinePoint,tables,loungeColumns,longTable} from '../../world/dining/dining'
import {pastryCase} from './patisserie'
import {rng,sin,cos} from '../../math'

const walnut='#735643',mustard='#d89a46',brass='#ad8845',dark='#342e2c',stone='#a9a297'
function lamp(r:Geo,lit:Geo,u:number,d:number,h:number,rad:number){
  const [x,z]=dinePoint(u,d)
  r.pole(x,h,z,.014,.014,4.149-h,dark,6)
  r.pole(x,h-.044,z,rad,rad,.103,dark,14)
  lit.pole(x,h-.061,z,rad-.012,rad-.012,.019,'#fff6d6',14)
}
function plant(g:Geo,x:number,y:number,z:number,size:number){
  g.pole(x,y,z,.12*size,.152*size,.217*size,'#f6f2e6',8)
  g.pole(x,y+.209*size,z,.142*size,.142*size,.013*size,'#524635',8)
  for(let j=0;j<11;j++){
    const a=j*2.412,r=(.113+.122*(j%5)/5)*size,h=y+(.348+.127*sin(j*3.184))*size
    const leaf=(u:number,v:number,q:number):P3=>[x+u*cos(a)+v*sin(a),q,z+u*sin(a)-v*cos(a)]
    const c=j%2?'#47892f':'#629c46'
    g.quad(leaf(0,0,y+.206*size),leaf(r*.659,r*.327,h),leaf(r,0,h-.052*size),leaf(r*.684,-r*.351,h),c)
    g.tri(leaf(0,0,y+.247*size),leaf(r*.752,r*.041,h+.042*size),leaf(r,0,h-.074*size),'#487336')
  }
}
function easyChair(f:Front,g:Geo,r:Geo,x:number,z:number,s:number,c:string){
  f.box(g,x,.568,z,.484,.119,.463,c)
  f.box(g,x+.236*s,.772,z,.093,.414,.463,c)
  f.box(r,x+.258*s,.772,z,.068,.394,.441,c)
  for(const side of [-1,1]){
    const [cx,,cz]=f.at(x+.236*s,.568,z+.227*side)
    r.pole(cx,.566,cz,.058,.054,.411,c,7)
    f.line(r,[x-.222,.569,z+.227*side],[x+.222,.569,z+.227*side],.055,c,7)
  }
  f.line(r,[x+.236*s,.969,z-.228],[x+.236*s,.969,z+.228],.056,c,8)
  for(const k of [-1,1]){
    f.box(r,x+.194*s,.795,z+k*.252,.082,.349,.05,c)
    for(const i of [-1,1])
      f.line(r,[x,.475,z],[x+i*.203,.087,z+k*.217],.023,dark,5)
  }
  f.box(g,x,.497,z,.197,.077,.189,dark)
}
export function bistroSeats(f:Front,b:Batch,small:Batch,m:DinerFinish){
  const g=b.get(m.room),wood=b.get(m.wood),fine=small.get(m.room),lit=b.get(m.lit),random=rng(173)
  const palette=[mustard,'#d79943','#d3b074','#bd654d','#94a2a2']
  // Low tables and honey-coloured shell seats in the glazed perimeter.
  for(const {u,d,y,booth} of tables){
    if(y!==0)continue
    f.box(wood,u,.812,-d,.923,.071,1.82,'#bf8e60',1.824)
    for(const s of [-1,1]){
      f.box(g,u,.416,-d+s*.688,.085,.764,.083,dark)
      f.box(g,u,.109,-d+s*.688,.782,.071,.082,dark)
      const x=u+s*.926
      const colour=palette[Math.floor(random()*palette.length)]
      if(booth){
        f.box(g,x,.289,-d,.699,.429,1.92,dark)
        f.box(g,x,.563,-d,.703,.178,1.913,colour)
        f.box(g,x+s*.316,.808,-d,.186,.697,1.933,colour)
        for(let j=-4;j<=4;j++)f.box(fine,x+s*.217,.908,-d+j*.194,.011,.48,.012,'#866341')
        for(const j of [-1,1])f.box(g,x,.589,-d+j*.928,.699,.456,.078,colour)
      }else for(const j of [-1,1])easyChair(f,g,fine,x,-d+.47*j,s,colour)
    }
    if(random()>.466){
      const [x,z]=dinePoint(u,d)
      plant(fine,x,.844,z,.814)
    }else{
      const [x,z]=dinePoint(u,d+.385)
      fine.pole(x,.846,z,.132,.123,.022,'#eaded1')
      fine.pole(x,.866,z,.077,.094,.125,'#fff3e8')
      fine.pole(x,.992,z,.085,.084,.008,'#603626')
      const [a,v]=dinePoint(u-.271,d-.477)
      fine.pole(a,.855,v,.056,.08,.207,'#c4ccc3')
    }
  }
  // A timber alcove with one continuous twelve-seat communal table.
  const {u,d,length}=longTable
  f.box(wood,u,.075,-d,4.231,.035,length+.513,'#ebd3a9',3.774)
  f.box(wood,u,.82,-d,1.056,.078,5.671,'#cbad87',2.984)
  f.box(g,u,3.327,-d,4.051,.093,length+.366,'#423e3c')
  for(const s of [-1,1]){
    for(let j=-1;j<=1;j++){
      f.box(g,u+s*.435,.444,-d+j*2.484,.062,.727,.065,dark)
      f.box(g,u,.112,-d+j*2.484,.931,.058,.066,dark)
    }
    for(let i=0;i<6;i++)easyChair(f,g,fine,u+s*.938,-d+(i-2.5)*.899,s,mustard)
    const edge=u+s*1.978
    // Alternating timber portals and recessed screens. The front shelf
    // and illuminated aisle keep an open view through the communal table.
    for(let i=0;i<10;i++){
      const z=-d+(i-4.5)*.784
      f.box(wood,edge,1.685,z,.207,3.262,.151,'#897a72',1.813)
      if(s===1)f.box(wood,u,3.187,z,3.894,.182,.153,'#94877e',1.864)
      if(i===9)continue
      f.box(g,edge,1.614,z+.391,.053,3.109,.651,'#6c6865')
      for(let j=0;j<6;j++){
        const h=.112+j*.112
        f.box(fine,edge,1.609,z+h,.061,3.115,.056,j%2?'#908982':'#797572')
      }
      f.box(wood,edge,.149,z+.391,.151,.179,.673,walnut,2.143)
    }
  }
  for(let i=-2;i<=2;i++){
    lamp(fine,lit,u,d+1.189*i,2.452,.287)
    const [cx,cz]=dinePoint(u,d+1.189*i)
    fine.pole(cx,2.509,cz,.123,.062,.078,'#292926',12)
    const [x,z]=dinePoint(u,d+1.226*i)
    plant(fine,x,.857,z,.836)
  }
  for(let i=0;i<6;i++){
    const z=-(d-length*.5)+.137,h=.117+i*.552
    f.box(wood,u-1.556,h,z,.939,.056,.401,'#b09b88',1.763)
    f.box(wood,u-1.103,h+.252,z,.038,.508,.393,'#a7937f',1.763)
    if(i%2||i===2){
      const [x,v]=dinePoint(u-1.531,-z)
      plant(fine,x,h+.034,v,1.074)
    }
  }
}

export function bistroCeiling(f:Front,b:Batch,small:Batch,m:DinerFinish){
  const g=b.get(m.room),r=small.get(m.room),stonework=b.get(m.stone),lit=b.get(m.lit)
  // The dark slatted ceiling changes to a pale linear one above the
  // serving aisle. Both stop at the open stair well.
  for(const [l,h,d,e,c] of [[.222,HALL-.211,.244,9.429,'#3a3939'],[.222,HALL-.211,9.43,13.771,'#aaa8a1'],
    [.218,31.984,13.769,17.49,'#41403e'],[43.62,HALL-.22,13.769,17.49,'#444243']] as const){
    f.box(g,(l+h)*.5,4.149,-(d+e)*.5,h-l,.183,e-d,c)
    for(let j=d;j<e;j+=.122)f.box(r,(l+h)*.5,4.022,-j,h-l,.073,.051,'#38383a')
  }
  for(const x of loungeColumns){
    f.box(stonework,x,2.082,-4.48,.592,4.165,.602,stone,2.57)
    for(const h of [.159,1.951,3.784])f.box(r,x,h,-4.48,.604,.028,.613,'#716e68')
  }
  for(let i=0;i<23;i++){
    const u=1.278+i*2.326
    for(const d of [2.276,6.67,10.812]){
      if(d>7&&u>44&&u<48)continue
      f.box(lit,u+.211,3.953,-d,.051,.029,d<8?2.68:2.851,'#fff4df')
      f.box(r,u+.211,3.994,-d,.093,.041,d<8?2.696:2.911,'#413b38')
    }
    if(i%2&&u>31&&u<44)lamp(r,lit,u,8.661,3.307,.274)
  }
  for(let i=0;i<6;i++){
    const x=32.693+i*3.729
    f.box(g,x,2.094,-17.347,.671,4.079,.344,stone)
    for(let j=0;j<7;j++)f.box(r,x-.261+j*.084,2.067,-17.153,.063,4.122,.083,walnut)
  }
}

function cafeMenu(){
  const board=canvasMap(1024,512,c=>{
    c.fillStyle='#22241f';c.fillRect(0,0,1024,512)
    c.textAlign='center';c.textBaseline='middle'
    const entries=[['☕','浓 缩','拿 铁','美 式'],['手作烘焙','羊角面包','松饼','吐司'],['甜品','焦糖布丁','芝士蛋糕','水果挞']]
    for(let j=0;j<3;j++){
      const u=177+335*j
      c.strokeStyle='#c1aa74';c.lineWidth=3;c.strokeRect(u-151,23,295,460)
      c.fillStyle='#f3d8a2';c.font='bold 41px Georgia, KaiTi'
      c.fillText(['COFFEE','BAKERY','DESSERT'][j],u,82)
      for(let i=0;i<4;i++){
        c.fillStyle=i===0?'#e6c996':'#eadfca'
        c.font='33px KaiTi,serif'
        c.fillText(entries[j][i],u,164+i*79)
        c.fillRect(u-92,194+i*79,183,1.03)
      }
    }
  })
  return basicMat({map:board,fog:false})
}
export function bistroLine(root:T.Group,f:Front,b:Batch,small:Batch,m:DinerFinish){
  const g=b.get(m.room),wood=b.get(m.wood),glass=b.get(m.glass)
  const r=small.get(m.room),tile=small.get(m.stone),lit=b.get(m.lit)
  const steel='#a6b2b5',ivory='#fffcf1'
  const box=(x:number,y:number,d:number,w:number,h:number,l:number,c:string)=>f.box(r,x,y,-d,w,h,l,c)
  function lampAt(u:number,d:number){
    const [x,z]=dinePoint(u,d)
    r.pole(x,1.872,z,.011,.012,1.906,dark,5)
    r.pole(x,1.824,z,.166,.038,.179,brass,10)
    r.pole(x,1.779,z,.189,.168,.057,'#b89242',10)
    lit.pole(x,1.766,z,.152,.154,.016,'#fff7de')
  }
  for(const [l,e] of [[4.077,17.87],[19,31]]){
    const x=(l+e)*.5,w=e-l,cafe=l<18
    f.box(wood,x,.561,-12.565,w,1.037,1.28,cafe?'#a3663e':'#bd8054',2.715)
    for(let j=0;j<9;j++)box(x,.146+j*.103,11.922,w,.012,.016,'#693e23')
    f.box(g,x,.136,-12.514,w,.156,1.283,dark)
    f.box(g,x,1.096,-12.525,w+.072,.148,1.455,ivory)
    f.box(g,x,3.853,-12.838,w+.023,.489,1.874,dark)
    f.box(lit,x,3.596,-12.687,w-.036,.035,.117,'#fff7dd')
    f.box(g,x,2.057,-17.194,w,4.026,.385,cafe?'#76422f':'#e1e1d8')
    for(const a of [l,e])f.box(g,a,2.121,-15.229,.127,4.218,4.04,stone)
    for(let i=0;i<8;i++)lampAt(l+.718+i*(w-1.504)/7,12.464)
    for(let i=0;i<6;i++){
      const u=l+w*(i+.5)/6
      if(!cafe||i>2)f.box(glass,u,2.447,-12.083,w/6-.029,2.576,.019,'#a1c2cd')
      if(cafe&&i<2)f.box(glass,u,2.842,-12.083,w/6-.031,1.747,.015,'#b8c9cb')
      box(u+w/12,2.445,12.072,.024,2.614,.039,steel)
      if(!cafe||i<2){
        for(const h of [cafe?1.981:1.624,2.971,3.229])box(u,h,12.063,w/6,.019,.029,'#d2dcd7')
      }
    }
    f.box(g,x,.608,-16.614,w,.992,.884,steel)
    f.box(g,x,1.12,-16.462,w,.099,1.211,'#d4d6d3')
    for(let i=0;i<7;i++){
      const u=l+w*(i+.5)/7
      box(u,.648,16.151,w/7-.071,.818,.042,'#858789')
      box(u+.183,.876,16.105,.187,.029,.066,'#d2d5d7')
    }
  }
  // Central hot kitchen with a tiled splashback, extract hood, open
  // preparation stations, plate warmers and brass warming lamps.
  for(let j=0;j<6;j++)f.box(tile,25,1.393+j*.389,-16.926,11.89,.383,.071,'#dfdfd7',.393)
  f.box(g,25,2.795,-15.836,9.427,.767,1.623,'#929c9b')
  box(25,2.405,15.713,9.482,.059,1.963,steel)
  for(let k=0;k<14;k++){
    const u=20.842+k*.642
    box(u,2.554,15.018,.573,.148,.054,'#464e51')
    for(let j=0;j<8;j++)box(u-.245+j*.068,2.566,14.982,.026,.123,.038,steel)
  }
  for(const u of [20.065,22.74,25.69,27.355,29.61]){
    const [x,z]=dinePoint(u,16.253)
    r.pole(x,1.165,z,.259,.282,.357,steel)
    r.pole(x,1.52,z,.296,.063,.13,'#d0d3d1')
    box(u,1.674,16.253,.193,.091,.044,dark)
    box(u,1.327,16.253,.772,.046,.066,'#535d5d')
    for(const a of [-1,1])box(u+.271*a,1.197,16.003,.127,.051,.096,brass)
  }
  const names=['西式简餐','意面','现烤披萨','西式套餐','饮品']
  for(let i=0;i<names.length;i++){
    const u=20.216+i*2.344
    box(u,2.963,11.868,1.727,.4,.087,'#493629')
    f.panel(root,u,2.961,-11.813,1.54,.387,names[i],{color:'#f5e7d3',width:256,emissive:.891})
    // Plates of food behind the full-height sneeze screen.
    for(let k=0;k<3;k++){
      const a=u-.531+.528*k
      const [x,z]=dinePoint(a,12.398)
      r.pole(x,1.182,z,.168,.244,.057,ivory,16)
      if(i===2){
        r.pole(x,1.237,z,.213,.211,.057,'#dd972f',16)
        r.pole(x,1.293,z,.194,.186,.008,'#ffca65',16)
        for(let j=0;j<7;j++)r.pole(x+.137*cos(j*.898),1.304,z+.137*sin(j*.898),.036,.033,.008,'#ae4720',6)
      }else{
        r.ellipsoid(x,1.273,z,.137,.052,.126,i===1?'#efc677':'#924930',9,4)
        for(let j=0;j<9;j++)r.box(x+cos(.697*j)*.162,1.254,z+sin(.697*j)*.162,.059,.051,.074,j%4?'#789a37':'#d95130',j)
      }
    }
    box(u+.816,1.216,11.962,.314,.113,.225,dark)
    box(u+.816,1.351,11.918,.291,.19,.04,steel)
    box(u+.816,1.358,11.895,.262,.159,.025,'#293f46')
    f.box(lit,u+.814,1.374,-11.874,.12,.021,.012,'#79c9be')
  }
  // The café and bakery share the western half of the ground floor.
  for(let i=0;i<23;i++){
    const y=.15+i*.174
    f.box(wood,10.971,y,-16.947,13.722,.17,.147,'#a4663f',2.766)
  }
  f.face(small.get(cafeMenu()),10.543,2.372,-16.857,4.269,2.031,'#ffffff')
  for(const u of [5.48,8.543,11.27,15.273]){
    box(u,1.377,16.017,1.321,.399,.489,dark)
    box(u,1.846,16.017,1.321,.274,.487,steel)
    box(u,1.66,16.1,1.319,.44,.267,'#393a35')
    for(let j=0;j<3;j++){
      const [x,z]=dinePoint(u-.391+j*.391,15.776)
      r.pole(x,1.576,z,.058,.089,.097,ivory)
      r.pole(x,1.698,z,.021,.021,.097,steel,6)
    }
  }
  for(const u of [5.643,14.361,16.247]){
    box(u,1.329,12.372,1.283,.349,.671,steel)
    box(u,1.628,12.426,1.194,.169,.476,dark)
    for(let j=0;j<6;j++){
      const [x,z]=dinePoint(u-.487+j*.191,12.511)
      r.pole(x,1.719,z,.068,.081,.152,ivory,8)
      r.pole(x,1.876,z,.083,.067,.027,'#483e34',8)
    }
  }
  pastryCase(f,r,lit,glass)
  // Keep one cup on the service ledge beside the payment terminal.
  const [cx,cz]=dinePoint(10.327,12.177)
  r.pole(cx,1.173,cz,.194,.199,.023,'#ddd9cf',14)
  r.pole(cx,1.195,cz,.079,.137,.139,'#f5f0e2',14)
  r.pole(cx,1.332,cz,.127,.124,.009,'#9e663c',14)
  for(let j=-3;j<=3;j++)for(const s of [-1,1]){
    r.ellipsoid(cx+j*.023,1.342,cz+s*.029,.014,.003,.037-.002*j*j,'#fbe4b4',6,3)
  }
  r.rod([cx-.085,1.343,cz],[cx+.099,1.343,cz],.008,.003,'#ffedc7',5)
  r.rod([cx,1.237,cz+.119],[cx,1.282,cz+.188],.014,.016,ivory,6)
  r.rod([cx,1.282,cz+.188],[cx,1.304,cz+.122],.016,.014,ivory,6)
  box(11.031,1.413,12.039,.534,.441,.092,dark)
  box(11.031,1.415,11.984,.479,.382,.025,'#31545c')
  for(let i=0;i<4;i++)f.box(lit,10.943,1.312+.071*i,-11.963,.184+.029*i,.023,.025,'#d9f1ec')
  // Illuminated drinks cabinet and chilled shelves by the west wall.
  f.box(g,2.194,1.158,-15.692,2.283,2.142,1.209,'#e9e9e3')
  f.box(g,2.194,1.228,-15.369,2.127,1.823,.759,'#c4c9bd')
  f.box(glass,2.194,1.262,-14.835,2.156,1.943,.022,'#fff9de')
  for(let j=0;j<5;j++){
    const y=.312+.377*j
    box(2.194,y,15.064,2.153,.037,.457,ivory)
    f.box(lit,2.194,y+.041,-14.844,2.088,.019,.038,'#d2f1ff')
    for(let i=0;i<15;i++){
      const [x,z]=dinePoint(1.274+i*.131,15.011)
      const c=['#393c70','#dfb72a','#e2582e','#a1ce6b','#7078aa'][j]
      r.pole(x,y+.031,z,.054,.052,.242,'#dce5d4',6)
      r.pole(x,y+.081,z,.055,.056,.125,c,6)
      r.pole(x,y+.265,z,.042,.029,.054,c,6)
    }
  }
}
