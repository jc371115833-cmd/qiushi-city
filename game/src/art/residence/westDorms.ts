import {buildings,type Building} from '../../world/campus'
import {D8,westHeights,westDoors,dormWings,bridges} from '../../world/buildings/westCourts'
import {type Point,line,sample,lerp} from '../../math'
import {Geo} from '../core/mesh'
import {Front,fronts} from '../core/front'
import {hipped,clayTiles} from '../core/slate'
import {aircon,ledStrip,type ShopKit,type Zone} from '../retail/shopfront'

const milk='#f2eee4',concrete='#c6c0b4',iron='#4d4946',shadow='#463d3c'
const brick='#c7c3c6',rust='#b3958b',porcelain='#eae4da'
const garment=['#c8bcb0','#3c5160','#536672','#834b47','#929390','#e3dad2','#94aebc']

function casement(f:Front,k:Zone,u:number,y:number,w:number,h:number,framed=false,balcony=false){
  const i=Math.floor(8*k.random()),v=w>2.041?0:.5
  f.face(k.g,u,y,.026,w+.188,h+.174,shadow)
  f.face(k.g,u,y,.05,w+.117,h+.131,framed?milk:'#c9c1b7')
  k.pane.quad(f.at(u-w/2,y-h/2,.061),f.at(u+w/2,y-h/2,.061),f.at(u+w/2,y+h/2,.061),f.at(u-w/2,y+h/2,.061),
    balcony?'#a9a7a6':framed?'#fbfbf9':'#d4d4d1',[i/8+.004,v+.007,(i+1)/8-.004,v+.493])
  f.face(k.finish,u,y,.092,.06,h,porcelain)
  f.face(k.finish,u,y+h*.129,.093,w,.061,framed?milk:'#c6c3bc')
  if(!balcony&&w>.91)f.box(k.finish,u,y-h*.5-.068,.119,w+.218,.123,.294,concrete)
}

// A deep recess, slab, waist panel, guard rails and two drying rails form
// each bay. The bars and laundry disappear before the slab silhouettes do.
function loggia(f:Front,k:Zone,u:number,y:number,width:number,height:number,tiled:boolean,ground=false){
  const w=width-.36,r=k.random
  f.face(k.g,u,y+height*.5,.014,w+.02,height-.047,ground?'#4f4440':'#695550')
  casement(f,k,u,y+1.303,w*.817,2.33,false,true)
  for(const s of [-1,1]){
    f.box(k.g,u+s*w*.5,y+height*.5,.602,.16,height,1.244,tiled?milk:brick)
    f.face(k.finish,u+s*(w*.5-.074),y+height*.5,1.247,.066,height,'#bca899')
  }
  f.box(k.g,u,y+height-.154,.649,width-.079,.287,1.533,porcelain)
  f.face(k.finish,u,y+height-.263,1.421,width-.091,.078,'#bdb5ad')
  if(ground){
    for(let i=0;i<=14;i++)f.face(k.finish,u+(.5-i/14)*(w-.16),y+1.437,1.151,.029,2.865,'#aba49b')
    for(const t of [1.648,2.677])f.box(k.finish,u,y+t,1.148,w,.061,.095,iron)
    return
  }
  const band=tiled?.747:.406
  f.box(k.g,u,y+.121,.742,width-.259,.228,1.594,concrete)
  f.box(k.g,u,y+band*.5,1.463,w,.023+band,.19,milk)
  f.face(k.g,u,y+band+.187,1.493,w-.084,.049,iron)
  f.box(k.g,u,y+1.107,1.431,w-.055,.095,.11,tiled?concrete:iron)
  for(const dy of [.92,.738,1.028])if(dy>band+.029)f.face(k.finish,u,y+dy,1.469,w-.1,.035,iron)
  for(let i=0;i<=12;i++){
    const x=u+(i/12-.5)*(w-.13)
    f.face(k.finish,x,y+.534,1.481,i%6===0?.052:.024,1.085,iron)
  }
  f.face(k.finish,u,y+2.411,1.011,w-.026,.043,'#aaa297')
  if(r()<.147)aircon(f,k,u+.768,y+1.955,.35,.913)
  if(r()<.526){
    const c=sample(r,garment),q=u+(r()-.5)*w*.617
    f.face(k.finish,q,y+1.821,1.035,.57,.93,c)
    f.box(k.finish,q,y+2.1,1.036,.919,.278,.068,c)
    f.line(k.little,[q-.331,y+2.149,1.05],[q,y+2.401,1.05],.014,'#b8b6b2',4)
    f.line(k.little,[q+.331,y+2.149,1.05],[q,y+2.401,1.05],.014,'#b8b6b2',4)
    if(r()>.51)f.box(k.finish,u-.36,y+1.059,1.544,.862,.738,.046,sample(r,garment))
  }
}

function lobby(k:Zone,id:number){
  const {x,z,w,d,yaw,h}=westDoors[id===D8?0:1]
  const f=new Front([x,z],[x+8*Math.cos(yaw),z-8*Math.sin(yaw)])
  const {g,wall,stone,finish,little,metal,bright}=k
  const lintel=h-1.54
  f.box(stone,0,h-.424,d*.5,w,.551,d,concrete,2.653)
  f.box(g,0,h-.104,d*.5,w+.204,.238,d+.106,'#bdbab2')
  f.box(g,0,h-.024,d*.5,w+.287,.067,d+.201,'#7a766b')
  f.box(finish,0,h-.582,d+.013,w-.061,.081,.093,'#756d60')
  f.face(g,0,lintel*.5,.103,w-1.357,lintel,'#49525a')
  f.face(g,0,lintel*.697,.119,w-1.543,lintel*.57,'#68787a')
  f.box(wall,0,lintel+.579,.459,w-1.401,1.397,.926,'#d9d2c6',2.973)
  f.box(g,0,lintel+.061,.609,w-1.116,.146,.834,'#3b3933')
  for(let i=-4;i<=4;i++){
    const a=i*(w-1.612)/8
    f.box(finish,a,lintel*.5,.157,.095,lintel,.103,'#cecdc9')
    if(i!==4){
      const b=a+(w-1.612)/16
      f.face(finish,b,1.042,.165,(w-1.664)/8,.068,'#b5b591')
      f.face(finish,b,.327,.166,(w-1.7)/8,.542,'#454c51')
    }
  }
  f.box(g,0,lintel*.718,.165,w-1.341,.102,.114,'#383734')
  f.box(g,0,1.276,.238,3.634,2.57,.216,'#636867')
  f.face(g,0,1.33,.367,3.541,2.52,'#445158')
  for(let j=-2;j<=2;j++)f.box(finish,j*.882,1.273,.424,.052,2.527,.074,'#c5c2b8')
  for(const s of [-1,1]){
    f.box(metal,s*.169,1.336,.535,.036,.711,.036,'#dfd5bd')
    for(const v of [.72,d-.802]){
      const u=s*(w*.5-1.567)
      f.box(stone,u,(h-.59)/2,v,.484,h-.59,.494,'#d6cfc2',2.112)
      f.box(finish,u,.557,v,.548,1.133,.558,'#938c82')
      for(let i=1;i<5;i++)f.face(finish,u,1.131+i*.759,v+.251,.48,.019,'#918a80')
    }
    const u=s*1.628,[a,,b]=f.at(u,0,1.27)
    const y=lintel-.749
    finish.pole(a,y+.22,b,.021,.021,.849,iron,6)
    finish.ellipsoid(a,y,b,.445,.31,.443,'#be2628',15,7)
    for(let j=0;j<11;j++){
      const ang=j*Math.PI*2/11
      const p=(q:number,t:number):[number,number,number]=>[a+Math.cos(ang)*q,y+t,b+Math.sin(ang)*q]
      for(const o of [-1,1])little.rod(p(.444,0),p(.172,.293*o),.014,.011,'#da5031',4,false)
    }
    bright.pole(a,y-.397,b,.115,.101,.121,'#edb738',10)
    finish.pole(a,y+.262,b,.138,.122,.085,'#f3c365',9)
    for(let i=-2;i<=2;i++)finish.pole(a+i*.031,y-.644,b,.012,.011,.245,'#cd2926',4)
    ledStrip(f,k,s*w*.283,h-.735,d*.571,2.163,.34)
  }
  const u=w*.5-2.15
  f.box(finish,-u,1.718,.472,1.069,1.564,.168,'#536372')
  f.panel(k.signs,-u,2.206,.58,.991,.414,'值班室',{bg:'#416997',color:'#f8faf9',width:256})
  f.face(little,-u,1.523,.566,.922,.862,'#e3e2da')
  for(let i=0;i<10;i++)f.face(little,-u,1.827-i*.066,.57,.71,.016,'#686d75')
  f.panel(k.signs,u,2.019,.386,.851,.626,id===D8?'8 舍':'32 舍',{bg:'#254972',color:'#fffbe9',width:256})
}

function frontEight(f:Front,k:Zone){
  const m=(westDoors[0].x-f.start[0])/f.bx,H=bridges[D8]
  const count=4,gap=2.218,r=count*gap/2+.974
  f.face(k.brick,f.len/2,H/2,0,f.len,H,brick,1.612)
  for(const end of [-1,1]){
    const a=end<0?0:m+r,b=end<0?m-r:f.len
    const n=Math.round((b-a)/3.725),w=(b-a)/n
    for(let i=0;i<n;i++){
      const u=a+(i+.5)*w
      loggia(f,k,u,0,w,3.911,false,true)
      for(let j=0;j<3;j++)loggia(f,k,u,3.911+3.066*j,w,3.066,false)
      f.box(k.g,a+i*w,8.594,1.163,.212,9.145,.482,porcelain)
      f.face(k.finish,a+i*w,6.925,1.409,.047,12.229,'#9c8d81')
    }
    f.box(k.g,(a+b)/2,H+.031,.782,b-a+.062,.632,1.536,milk)
    f.box(k.finish,(a+b)/2,H-.263,1.561,b-a,.088,.082,concrete)
  }
  for(let j=0;j<2;j++)for(let i=0;i<count;i++)
    casement(f,k,m+(i-1.5)*2.641,7.006+j*3.121,1.673,1.859,true)
  for(let i=-2;i<=2;i++){
    f.box(k.g,m+2.618*i,9.445,.297,.246,8.394,.637,milk)
    f.box(k.finish,m+2.618*i,9.445,.654,.064,8.394,.086,'#ebdfd2')
  }
  for(const level of [6.847,8.512,10.022,11.61,13.117])
    f.box(k.g,m,level,.197,10.849,.122,.427,porcelain)
  f.box(k.g,m,5.257,.437,11.136,.174,.882,concrete)
  f.box(k.g,m,H,.343,2*r,.521,.69,porcelain)
  f.box(k.g,f.len*.5,H+.832,.345,f.len,.079,.107,'#533933')
  f.box(k.finish,f.len*.5,H+.541,.336,f.len,.051,.098,iron)
  for(let i=0;i<48;i++)f.face(k.finish,f.len*(i+.5)/48,H+.412,.347,.044,.843,iron)
}

function range(b:Building,fs:Front[],k:Zone){
  const eight=b.id===D8,head=bridges[b.id]
  k.g.floor(b.p,head,'#847d74')
  for(const [idx,f] of fs.entries()){
    if(eight&&idx===9){frontEight(f,k);continue}
    const m=f.len/2,H=head
    const court=!eight&&(idx===2||idx===4)||eight&&(idx===0||idx===2||idx===4||idx===6)
    const rooms=f.len>11&&Math.abs(f.nx)>.815
    const connector=!eight&&idx===12
    f.face(k.brick,m,H*.5,0,f.len,H,eight?brick:rust,1.612)
    f.box(k.g,m,H-.152,.053,f.len+.063,.286,.25,porcelain)
    f.face(k.g,m,.385,.024,f.len,.765,'#72665e')
    const count=eight?4:3,pitch=(H-.319)/count
    if(f.len<6.4||!eight&&[1,7].includes(idx))continue
    if(eight&&Math.abs(f.nz)>.8&&idx%4===3||!eight&&[1,5,7,17].includes(idx))continue
    const n=Math.max(1,Math.round(f.len/(rooms?3.95:3.228))),w=f.len/n
    for(let j=0;j<count;j++){
      const t=j*pitch
      if(j)f.face(k.g,m,t,.036,f.len,.106,'#d4c1aa')
      for(let i=0;i<n;i++){
        const u=(i+.5)*w
        if(rooms&&(eight||court))loggia(f,k,u,t,w,pitch,!eight,!j)
        else if(!connector||j>0)casement(f,k,u,t+1.878,w*.644,1.602,false)
      }
    }
  }
  lobby(k,b.id)
}

function vents(f:Front,k:Zone,u:number,y:number,d:number){
  const w=.699
  f.box(k.stone,u,y+.214,d,w*2,1.306,1.792,'#a17d66',2.471)
  f.face(k.g,u,y+.501,d+.904,1.017,.552,'#393738')
  for(let i=-1;i<=1;i++)f.face(k.finish,u,y+.485+i*.128,d+.908,1.067,.027,'#8e8578')
  f.box(k.g,u,y+.871,d,w*2.31,.133,1.923,'#66605b')
  f.box(k.finish,u,y+.812,d+.976,w*2.332,.067,.091,'#988c7b')
}

// Panels follow the roof plane. The small, repeated vents along the hipped
// roofs are most conspicuous from the tea plots above the residences.
export function rooftop(k:Zone,f:Front,base:number,h:number,span:number,solar:boolean){
  const y=(d:number)=>lerp(base,h,(.842-d)/(span+.842))
  const n=Math.max(2,Math.floor((f.len-9.04)/5.032))
  for(let i=0;i<n;i++){
    const u=4.575+(i+.5)*(f.len-9.15)/n
    if((i%2===0||!solar)&&u>7&&f.len-u>7)vents(f,k,u,y(-3.561),-3.561)
    if(!solar)continue
    const v=-1.757
    const panel=(a:number,b:number,d:number,t:number,z:number,c:string)=>
      k.g.quad(f.at(a,y(d)+z,d),f.at(b,y(d)+z,d),f.at(b,y(t)+z,t),f.at(a,y(t)+z,t),c)
    for(const s of [-1,1]){
      const a=u+s*1.022-1.005
      panel(a,a+2.01,v+1.157,v-.944,.213,'#b9b6b0')
      panel(a+.061,a+1.951,v+1.089,v-.868,.242,'#485b6a')
      for(let j=0;j<6;j++){
        const x=a+.241+.31*j
        panel(x,x+.029,v+1.084,v-.865,.253,'#78858e')
      }
    }
    f.line(k.g,[u-1.976,y(v-.897)+.43,v-.897],[u+1.976,y(v-.897)+.43,v-.897],.151,'#bdbcb2')
  }
}

function upper(k:Zone,b:Building,poly:Point[],tiles:Geo,index:number){
  const fs=fronts(poly),base=bridges[b.id],eight=b.id===D8
  const h=eight?18.507:18.782,mid=eight&&index===1
  const m0=line(poly[0],poly[1],.5),m1=line(poly[2],poly[3],.5)
  const a=line(m0,m1,Math.min(.28,(eight?4.791:9.411)/fs[1].len)),c=line(m1,m0,Math.min(.28,(eight?4.791:9.411)/fs[1].len))
  for(const [idx,f] of fs.entries()){
    const m=f.len*.5,side=idx%2===1
    if(!eight&&idx===2){
      // Both gables are stepped in plan. Continue the short return walls
      // above the connector instead of draping one sloping wall across them.
      const plan=fronts(b.p)
      for(const [i,j] of (index?[17,0,1]:[5,6,7]).entries()){
        const q=plan[j],u=q.len*.5
        q.face(k.brick,u,(base+h-.178)/2,0,q.len,h-base+.193,rust,1.612)
        q.box(k.g,u,h-.137,.202,q.len+.274,.288,.537,porcelain)
        for(let step=0;step<6;step++){
          const y=1.423+step*(h-.556)/6
          if(step)q.face(k.g,u,y-1.444,.073,q.len,.109,'#d2b398')
          if(i===0)for(const s of [-1,1])casement(q,k,u+s*.734,y,.69,1.321)
        }
      }
      continue
    }
    f.face(k.brick,m,(h+base-.104)/2,0,f.len,h-base+.104,eight?brick:rust,1.612)
    f.box(k.g,m,h-.21,.117,f.len+.118,.429,.567,porcelain)
    f.box(k.g,m,h-.513,.116,f.len,.109,.321,concrete)
    f.box(k.g,m,base+.046,.022,f.len,.119,.164,'#d7bda7')
    if(!side){
      if(idx===0&&eight){
        const ladder=mid?m+3.793:m
        casement(f,k,ladder,h-1.764,1.772,1.213,true)
        for(const s of [-1,1])f.box(k.g,ladder+s*1.079,(h+base-.336)/2,.123,.278,h-base-.336,.298,milk)
        f.face(k.g,ladder,base+.899,.251,2.091,.48,'#524943')
        if(mid)f.panel(k.signs,ladder-3.423,h-2.299,.133,.941,.755,'8',{bg:'#eeece8',color:'#586e81',width:128})
      }else if(idx===2){
        for(const s of [-1,1]){
          for(let j=0;j<(eight?5:6);j++){
            const y=1.754+j*(h-.548)/(eight?5:6)
            casement(f,k,m+s*.689,y,.706,1.336)
            if(j&&s===1)f.face(k.g,m,y-1.479,.049,f.len,.102,'#d2b398')
          }
        }
      }else{
        for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)casement(f,k,m+i*3.883,base+2.102+j*3.101,1.867,1.594)
      }
    }else{
      const n=Math.round(f.len/3.947),w=f.len/n,rows=eight?1:3,step=(h-base-.421)/rows
      for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
        const u=(i+.5)*w,y=base+j*step
        if(!eight&&(idx===1&&index===0||idx===3&&index===1))
          loggia(f,k,u,y,w,step,true)
        else{
          casement(f,k,u,y+step*.566,w*.526,1.562)
          if(i%3!==2&&j%2===0)aircon(f,k,u-.54,y+.538,.273,.82)
        }
      }
      rooftop(k,f,h,b.h,fs[0].len*.5,eight&&idx===1)
    }
  }
  const contour=eight?fs:fronts([poly[0],poly[1],poly[2],index?[628.571,-524.27]:[586.138,-511.967]])
  hipped(k,tiles,contour,[a,a,c,c],h,b.h,.842,'#cbc6bf')
}

export function westDormitories(kit:ShopKit){
  const tiles=new Geo()
  for(const b of buildings)if(westHeights[b.id]){
    const fs=fronts(b.p)
    const axis=b.id===D8?fs[9]:fs[12]
    kit.zone(axis,k=>{
      range(b,fs,k)
      for(const [i,p] of dormWings[b.id].entries())upper(k,b,p,tiles,i)
    },b.id===D8?114:117)
  }
  kit.root.add(tiles.mesh(clayTiles()))
}
