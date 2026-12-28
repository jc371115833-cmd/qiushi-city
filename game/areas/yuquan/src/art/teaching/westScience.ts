import {foundry,flow,physics,polymer,hydride,westLabs,hydridePolys,hydrideWings,type WestSite} from '../../world/buildings/westLabs'
import type {Point} from '../../math'
import {Front,fronts} from '../core/front'
import {labGlass,labRibbon,framedGlass} from './labGlass'
import {levelWork} from './labEntry'
import {labPortal,entryFront} from './instituteFront'
import {fluidHall} from './flowHall'
import {type Zone,type ShopKit,aircon,contact} from '../retail/shopfront'

const pale='#e4e5df',grey='#a2a9a4',dark='#434e50'
function shell(k:Zone,p:Point[],h:number,finish:string,masonry=false){
  const faces=fronts(p)
  k.stucco.floor(p,h,'#aaa9a1',3.51)
  for(const f of faces){
    const m=f.len*.5
    f.face(masonry?k.brick:k.stucco,m,h*.5-.56,0,f.len,h+1.12,finish,masonry?2.23:2.93)
    f.face(k.stone,m,.099,.011,f.len,1.034,'#a7a69f',1.697)
    f.box(k.g,m,h-.189,.049,f.len+.18,.308,.27,'#c6c4b8')
    f.box(k.g,m,h+.027,.035,f.len+.29,.118,.416,'#909796')
    f.face(k.g,m,h-.394,.014,f.len,.11,'#7b827f')
    if(f.len>5.021){
      f.box(k.g,m,.642,.071,f.len+.065,.096,.133,'#c2bfb6')
      f.line(k.metal,[.277,.182,.144],[.277,h-.15,.144],.061,'#aba9a1',8)
      for(let y=.91;y<h-.361;y+=3.39)f.box(k.little,.277,y,.124,.164,.041,.203,'#63645d')
    }
  }
  return faces
}
function condenser(k:Zone,f:Front,x:number,y:number,side:number){
  aircon(f,k,x,y,.334,.981)
  f.line(k.metal,[x+.379*side,y-.121,.334],[x+.734*side,y-.268,.194],.028,'#565958')
  f.line(k.metal,[x+.734*side,y-.268,.194],[x+.853*side,y+1.072,.063],.028,'#686861')
  f.box(k.little,x,y-.393,.381,.954,.044,.41,'#8c8e88')
}
function casement(k:Zone,f:Front,x:number,y:number,width:number,screen:boolean){
  const h=1.998,green='#547571'
  framedGlass(f,k,x,y,.022,width,h,'#686b63')
  f.box(k.g,x,y-h/2-.107,.141,width+.284,.142,.362,'#c9cac1')
  for(const s of [-1,1])f.box(k.finish,x+s*(width*.5+.078),y,.131,.165,2.262,.226,pale)
  f.box(k.finish,x,y+1.113,.159,width+.382,.159,.377,'#e3e3dc')
  f.box(k.finish,x,y+.578,.089,width,.065,.102,green)
  f.box(k.finish,x,y-.228,.109,.058,1.547,.103,green)
  if(screen)for(let j=-5;j<=5;j++)f.box(k.metal,x+width*.082*j,y,.229,.025,1.993,.032,'#626c6e')
}
function physical(k:Zone){
  const b=physics
  const faces=shell(k,b.p,b.h,'#d8d8d1')
  for(const [i,f] of faces.entries()){
    if(f.len<3.31)continue
    const pitch=f.len/Math.max(1,Math.round(f.len/4.39))
    for(let l=0;l<b.levels;l++){
      const y=2.122+l*3.751
      f.box(k.g,f.len/2,y+1.367,.059,f.len,.089,.154,'#c4c4bb')
      for(let j=0;j<Math.round(f.len/pitch);j++){
        const x=pitch*(j+.5)
        if(!l&&i===b.edge&&Math.abs(x-f.len*b.ratio)<3.883)continue
        const width=pitch*(i===3?.485:.548)
        casement(k,f,x,y,width,!l)
        if(l>0&&(i+j*3+l)%4!==0&&pitch>3.93){
          const side=(i+j+l)%2?1:-1
          condenser(k,f,x+side*width*.417,y-1.594,side)
        }
      }
    }
    if(i===3||i===4)f.wire(k.metal,.19,f.len-.2,3.943,.467,.491,.022,'#4b4640')
  }
  labPortal(k,b)
}
function storage(k:Zone){
  for(const [i,[,,,,h,,levels]] of hydrideWings.entries()){
    const faces=shell(k,hydridePolys[i],h,'#d1d3ca')
    for(const [edge,f] of faces.entries()){
      if(edge===1&&i===1||edge===3&&i>=2||edge===1&&i===2||i===0&&edge===2)continue
      const n=Math.max(1,Math.floor(f.len/3.54)),pitch=f.len/n
      for(let j=0;j<n;j++){
        const x=(j+.5)*pitch
        for(let l=0;l<levels;l++){
          const y=2.16+(h-.432)/levels*l
          if(!l&&edge===2&&i===2&&Math.abs(x-10.72)<3.637)continue
          const width=pitch*.706
          framedGlass(f,k,x,y,.02,width,2.276)
          const divs=l?2:13
          for(let d=1;d<divs;d++)f.box(k.finish,x+(d/divs-.5)*width,y,.154,.034,2.282,.071,l?'#dfdfd4':dark)
          f.box(k.finish,x,y+.413,.156,width,.047,.081,'#5a746e')
          if(l&&(j+i)%3!==0&&edge%2===0)condenser(k,f,x+.57,y-1.713,1)
        }
      }
      if(edge%2===0){
        f.wire(k.metal,.241,f.len-.332,4.386,.26,.493,.024,'#6b6563')
        f.box(k.g,f.len*.5,3.867,.083,f.len,.114,.186,pale)
      }
    }
    const left=faces[3]
    for(let j=0;j<Math.floor(left.len/.553);j++){
      left.box(k.finish,.319+j*.553,h+.048,-faces[0].len*.5,.048,.041,faces[0].len-.23,'#898c88')
    }
  }
  labPortal(k,hydride)
}
function polyWing(k:Zone,f:Front){
  const m=f.len/2
  f.box(k.steel,m,11.832,.115,f.len-.32,22.58,.406,'#636d72')
  for(let i=0;i<6;i++){
    const y=2.291+i*3.792
    labRibbon(f,k,.46,f.len-.44,y,.378,3.53,5,'#c0dcdf','#ecece4')
    f.box(k.steel,m,y-1.79,.519,f.len-.655,.184,.312,'#e6e2d9')
    f.face(k.clear,m,y,.539,f.len-.912,3.419,'#aecacf')
  }
  for(const u of [.397,f.len-.397])f.box(k.g,u,11.75,.374,.253,22.872,.746,'#c0baa9')
}
function polymerHall(k:Zone){
  const b=polymer,faces=shell(k,b.p,b.h,'#b66d57',true)
  for(const [i,f] of faces.entries()){
    if(i===4||i===8){polyWing(k,f);continue}
    if(f.len<3.16)continue
    const n=Math.max(1,Math.round((f.len-1.7)/4.593)),step=(f.len-1.69)/n
    const balcony=i===3||i===9
    for(let l=0;l<6;l++){
      const y=2.312+l*3.795
      for(let j=0;j<n;j++){
        const x=.845+step*(j+.5)
        if(i===6&&Math.abs(x-f.len*b.ratio)<5.498&&l<2)continue
        const width=step*(i===0?.689:.803)
        labGlass(f,k,x,y,.046,width,2.79,false,'#b6d1d3')
        for(const s of [-1,1])f.box(k.finish,x+s*width*.5,y,.081,.073,2.891,.157,pale)
        f.box(k.g,x,y-1.409,.118,width+.261,.118,.324,'#e2dcd0')
        f.box(k.finish,x,y+.693,.144,width,.061,.059,pale)
        f.box(k.finish,x,y-.334,.119,.065,2.077,.092,pale)
        if(!balcony&&j%3===0&&l&&i===0)condenser(k,f,x+.827,y-1.768,1)
      }
      if(balcony&&l){
        f.box(k.g,f.len/2,y-1.793,.317,f.len-.145,.271,.978,'#cecabe')
        for(let r=0;r<=n*2;r++)f.box(k.finish,.398+(f.len-.796)*r/(n*2),y-1.144,.736,.054,1.089,.059,dark)
        for(let r=0;r<5;r++)f.box(k.steel,f.len/2,y-.623-r*.201,.741,f.len-.743,.048,.07,'#4e5154')
      }
    }
  }
  const f=faces[6],m=f.len*b.ratio
  f.box(k.wall,m,4.091,-.167,10.452,8.772,.379,'#e3e0d6',2.047)
  labRibbon(f,k,m-4.37,m+4.37,6.836,.289,2.051,6)
  for(const u of [m-4.688,m+4.688])f.box(k.stone,u,4.061,.325,.867,8.3,.871,'#b5b0a3',2.08)
  labPortal(k,b)
  const top=faces[0]
  top.box(k.stucco,22.043,25.274,-8.016,6.237,2.715,4.922,'#a49f98',3.18)
  top.box(k.g,22.043,26.625,-8.016,6.431,.24,5.135,pale)
  for(const v of [15.294,28.49,31.362,34.234]){
    top.box(k.steel,v,24.51,-7.313,1.765,1.29,2.648,grey)
    for(let j=0;j<7;j++)top.box(k.finish,v,24.19+j*.103,-5.921,1.451,.047,.097,dark)
  }
}
function renderSite(k:Zone,b:WestSite){
  levelWork(k,b.datum,()=>{
    if(b===flow)fluidHall(k)
    if(b===physics)physical(k)
    if(b===hydride)storage(k)
    if(b===polymer)polymerHall(k)
  })
  const f=entryFront(b)
  contact(f,k,f.len/2,.077,b.depth+.22,f.len*1.457,2.742)
}
export function westScience(shops:ShopKit){
  for(const b of westLabs)if(b!==foundry){
    const f=entryFront(b)
    shops.zone(f,k=>renderSite(k,b),b===flow?103:91)
  }
}
