import type * as T from 'three'
import {westGate,westernFence,bollards,wallEdge} from '../../world/streets/west'
import {cos,sin,PI,rng,sample} from '../../math'
import type {Surfaces} from '../core/surfaces'
import {Batch,canvasMap,flatMat,tileTexture,type P3,textPlate} from '../core/mesh'
import {Front,fronts} from '../core/front'
import {foundry,sockets,supports} from '../../world/buildings/westLabs'
import {labPortal} from '../teaching/instituteFront'
import {type ShopKit,windowPane,aircon,ledStrip} from '../retail/shopfront'
const dark='#424943',rail='#737d7e',stone='#9c9b91',white='#d2d6cf',ink='#444f51'
const {pos,edge}=westGate
const at=(u:number,y:number,d:number):P3=>{const [x,z]=pos(u,d);return [x,y,z]}
export function westGateway(b:Batch,s:Surfaces,letters:T.Group){
  const g=b.get(s.plain),steel=b.get(s.metal),lime=b.get(s.masonry),tree=b.get(s.bushes),light=b.get(s.lit)
  const r=rng(918),charcoal='#555953'
  for(const side of [-1,1]){
    const x=edge*side
    lime.box(...at(x,1.178,0),.741,2.37,.761,'#aaa697',0,1.724)
    g.box(...at(x,.238,0),.813,.487,.831,charcoal)
    g.box(...at(x,2.303,0),.872,.126,.913,ink)
    g.box(...at(x,2.428,0),.853,.128,.875,stone)
    g.box(...at(x,2.525,0),.606,.091,.616,stone)
    for(const out of [-1,1]){
      const label=textPlate('西 门',.607,.331,{width:192,color:'#fbf5d5',border:'#9ea9bc',bg:'#28508a'})
      label.position.set(...at(x,1.841,.388*out));label.rotation.y=out>0?PI:0;letters.add(label)
      const line=textPlate('非机动车通道',.625,.222,{width:224,color:'#f6f4df',bg:'#2a5681'})
      line.position.set(...at(x,1.372,.388*out));line.rotation.y=out>0?PI:0;letters.add(line)
    }
    const pole=side<0?4.505:-4.587
    const [lx,lz]=pos(side<0?-2.948:2.881,pole)
    steel.pole(lx,0,lz,.104,.074,2.975,dark,9)
    steel.pole(lx,2.701,lz,.117,.214,.123,charcoal,14)
    light.pole(lx,2.838,lz,.163,.178,.417,'#efe6cd',14)
    for(let j=0;j<6;j++){
      steel.pole(lx,2.856+j*.066,lz,.192,.193,.021,dark,14)
      const t=PI*j/3
      steel.pole(lx+.209*sin(t),2.792,lz+.209*cos(t),.022,.024,.499,rail,6)
    }
    steel.pole(lx,3.275,lz,.491,.282,.121,dark,16)
    steel.pole(lx,3.38,lz,.28,.091,.072,rail,12)
    steel.pole(lx,3.437,lz,.072,.074,.093,ink,10)
    const off=side*2.846
    for(let i=0;i<=17;i++){
      const d=-2.325+i*.148
      steel.box(...at(off,1,d),.042,1.772,.043,dark)
      if(i%4===0)steel.box(...at(off,.997,d),.101,1.899,.079,dark)
      if(i%2){
        const [v,z]=pos(off,d)
        steel.pole(v,1.827,z,.046,.003,.191,dark,6)
      }
    }
    for(const h of [.229,.413,1.509,1.774])steel.box(...at(off,h,-1.071),.083,.062,2.579,dark)
  }
  for(const u of bollards){
    const [x,z]=pos(u,.09)
    steel.pole(x,.031,z,.083,.074,.784,rail,10)
    steel.ellipsoid(x,.819,z,.074,.039,.073,'#a5acad',10,4)
    steel.pole(x,.019,z,.121,.123,.103,dark,10)
    for(const h of [.411,.639])g.pole(x,h,z,.082,.081,.092,'#a9423b',10)
  }
  // Plaster verge and a clipped hedge opposite the high pitch fence.
  for(let i=1;i<westernFence.length;i++){
    const p=westernFence[i-1],q=westernFence[i],f=new Front(p,q)
    lime.wall(p,q,.284,.861,1.742,'#bfbeb2',2.671)
    g.wall(p,q,.358,1.735,.079,'#898c88')
    g.wall(p,q,.349,.195,.426,'#868783')
    f.box(tree,f.len*.5,1.981,-.471,f.len,.745,.926,'#364e32')
    for(let j=0;j<f.len;j+=.451){
      const h=1.913+r()*.528,d=-r()*.592
      tree.ellipsoid(...f.at(j,h,d),.587,.497+r()*.436,.606,
        sample(r,['#294829','#3d5c33','#4f6734','#4c6838']),6,4)
    }
  }
  lime.wall(...wallEdge,.23,.446,.886,'#7d7c72',2.88)
  g.wall(...wallEdge,.279,.891,.092,'#8a8d86')
  for(let i=0;i<42;i++){
    const d=6.429-i*.746
    g.box(...at(-3.006,.059,d),.678,.043,.016,'#8c8b7e')
  }
}
function mosaic(sand=false){
  const map=tileTexture(canvasMap(512,512,c=>{
    c.fillStyle=sand?'#b39887':'#acb3ad';c.fillRect(0,0,512,512)
    const r=rng(865)
    for(let i=0;i<32;i++)for(let j=0;j<32;j++){
      c.fillStyle=sand?sample(r,['#c9ae96','#cab19c','#c5a88d','#e2c1a2']):r()<.117?
        sample(r,['#96a1a7','#83a1ab','#6993ac']):sample(r,['#ebece4','#e6e6df','#eeeae6'])
      c.fillRect(i*16+.35,j*16+.35,15.194,15.194)
    }
  }))
  return flatMat({map})
}
export function westAnnex(shops:ShopKit){
  const b=foundry,faces=fronts(b.p)
  const base=new Batch(),clad=base.get(mosaic()),sand=base.get(mosaic(true))
  shops.zone(faces[0],k=>{
    labPortal(k,b)
    const cross=new Front(b.frame.point(10.37,27.7),b.frame.point(10.37,21.04))
    cross.box(k.steel,3.33,4.486,7.347,6.33,.33,15.121,'#719fac')
    for(let i=0;i<30;i++)cross.box(k.finish,.23+.209*i,4.676,7.347,.039,.041,15.118,'#a2c6ce')
    for(const edge of [.284,6.379])cross.box(k.steel,edge,4.411,7.32,.177,.421,15.09,'#b1c0ba')
    for(let i=0;i<6;i++)cross.box(k.steel,3.323,4.294,1.1+i*2.548,6.174,.093,.187,'#778a90')
    for(const d of [3.524,9.556])ledStrip(cross,k,3.33,4.139,d,1.916,.175)
    const outlets=new Front(b.frame.point(13.081,21.452),b.frame.point(23.44,21.452))
    for(const u of supports){
      outlets.box(k.steel,u,2.17,-.006,.112,4.325,.118,'#636e73')
      outlets.box(k.g,u,.271,-.002,.239,.588,.29,'#9faaa1')
      outlets.line(k.metal,[u,3.632,0],[u,4.299,.743],.036,'#808486')
    }
    outlets.box(k.steel,5.178,1.557,-.114,10.362,.497,.071,'#c2c7bf')
    outlets.box(k.steel,5.178,1.342,.001,10.382,.647,.213,'#3e5361')
    outlets.box(k.metal,5.178,1.714,.069,10.425,.101,.49,'#789197')
    outlets.box(k.finish,5.178,1.589,.121,10.242,.053,.031,'#4ccdb2')
    for(const [i,u] of sockets.entries()){
      const x=u-13.081
      outlets.box(k.finish,x,1.323,.148,.436,.415,.171,'#e4e2da')
      outlets.box(k.little,x,1.331,.236,.311,.197,.016,dark)
      outlets.box(k.bright,x,1.427,.25,.105,.019,.034,'#69e4ce')
      for(let j=0;j<2;j++){
        const m=x+(j-.5)*.149
        outlets.box(k.little,m,1.309,.261,.092,.091,.053,'#232726')
        for(const v of [-.018,.018])outlets.box(k.little,m+v,1.309,.293,.013,.033,.017,'#77776d')
      }
      if(i===0||i===3||i===6)continue
      const points:P3[]=[[x-.074,1.315,.315],[x-.309,1.22,.514],[x-.348,.713,.556],[x-.239,.556,.547],[x-.056,.574,.515],[x+.068,.913,.383],[x+.07,1.282,.301]]
      for(let j=1;j<points.length;j++)outlets.line(k.little,points[j-1],points[j],.012,'#2f3333')
    }
    outlets.box(k.steel,5.178,3.766,5.821,4.836,.719,.137,'#203c49')
    outlets.panel(k.signs,5.178,3.786,5.899,4.597,.59,'玉泉液压充电桩',{bg:'#226c73',color:'#edf3eb',width:637})
    for(const u of [3.064,7.245])outlets.box(k.steel,u,4.236,5.744,.04,.503,.053,dark)
    cross.box(k.g,3.331,1.973,.13,4.761,3.98,.267,dark)
    for(let i=0;i<21;i++)cross.box(k.finish,3.31,.106+i*.167,.281,4.392,.127,.069,'#427783')
    const h=b.h
    k.g.floor(b.p,h-.039,'#636263')
    for(const [idx,f] of faces.entries()){
      const u=f.len*.5
      f.face(clad,u,h/2+.364,0,f.len,h-.728,white,1.329)
      f.face(sand,u,.372,.02,f.len,.733,'#ded9cb',1.29)
      f.box(k.g,u,h-.241,.082,f.len+.213,.431,.371,'#c1c1b8')
      f.box(k.g,u,h-.017,.111,f.len+.271,.099,.474,'#898c87')
      if(f.len<3.5)continue
      const n=Math.max(1,Math.floor(f.len/4.211)),pitch=f.len/n
      for(let j=0;j<n;j++){
        const x=(j+.5)*pitch
        for(let floor=0;floor<b.levels;floor++){
          if(!floor&&!idx&&Math.abs(x-f.len*b.ratio)<3.776)continue
          if(!floor&&idx===4)continue
          const y=floor*4.091+(floor?2.094:2.531)
          const width=pitch*.647,v=floor?2.041:1.575
          windowPane(f,k,x,y,.036,width,v,floor!==0&&j%2===1)
          for(let g=0;g<=(floor?2:17);g++){
            const a=x+width*(g/(floor?2:17)-.5)
            f.box(k.metal,a,y,.11,.031,v,.045,floor?rail:white)
          }
          f.box(k.metal,x,y+.19,.113,width,.04,.052,white)
          if(floor&&j%4===2)aircon(f,k,x+.913,y-1.255,.246,.927)
        }
      }
    }
  },93)
  base.finish(shops.root)
}
