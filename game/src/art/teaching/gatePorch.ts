import {courtCars,eleven,side11,type GateEntry,type GateHall} from '../../world/buildings/gateHalls'
import {Front} from '../core/front'
import {contact,ledStrip,letters,type Zone} from '../retail/shopfront'
import {labGlass} from './labGlass'
import {levelWork} from './labEntry'

const silver='#bdc2bd',granite='#93928b',pale='#dbd9ce'
function treads(k:Zone,f:Front,e:GateEntry){
  const {width,steps,tread,depth,top,rise,m}=e,w=width-.32
  for(let j=0;j<steps;j++){
    const y=top-j*rise,d=depth-(steps-1-j)*tread,a=j?d-tread-.013:-.04
    f.box(k.wall,m,y-.384,(a+d)/2,w,.767,d-a,'#cbc8bd',2.189)
    f.box(k.g,m,y-.019,d,w,.038,.057,'#e3e2d8')
    f.face(k.finish,m,y-.062,d+.01,w,.018,'#65655c')
    for(const line of [d-.093,d-.126])f.box(k.finish,m,y+.004,line,w-.25,.009,.014,'#817e75')
    if(!j)for(const s of [-1,1]){
      f.box(k.finish,m+s*(w/2-.861),y+.008,d/2,.212,.012,d-.3,'#98938a')
    }
  }
}
function surround(k:Zone,f:Front,e:GateEntry){
  const {m,projection,half,posts,width,depth,soffit,slab,top}=e
  const tone=e===side11?'#dfdbd1':'#d0cec3'
  // A wide slab rests on square columns. The stone cheeks run through the
  // outside edges of the two lowest treads, leaving a clear central stair.
  f.box(k.stucco,m,soffit+slab*.5,projection/2,width,slab,projection,tone,2.517)
  f.box(k.g,m,soffit+.054,projection/2,width+.031,.111,projection+.028,granite)
  f.box(k.g,m,soffit+slab-.029,projection/2,width+.134,.078,projection+.134,pale)
  f.box(k.finish,m,soffit-.013,projection/2,width-.352,.034,projection-.527,'#e3e1d7')
  for(const u of posts){
    const d=projection-.442,b=projection-.849
    f.box(k.wall,u,soffit/2,d,.324,soffit,.324,pale,1.87)
    f.box(k.g,u,soffit-.138,d,.407,.276,.407,'#b2b0a5')
    f.box(k.stone,u,top/2+.213,(b+depth)/2,.464,top+.814,depth-b,granite,1.948)
    f.box(k.g,u,top+.613,(b+depth)/2,.508,.065,depth-b+.092,'#d3d2c9')
    f.box(k.finish,u,top+.177,depth+.009,.303,.468,.024,'#777875')
    contact(f,k,u,top,d,.726,.84)
  }
  for(const s of [-1,0,1])ledStrip(f,k,m+s*half*.571,soffit-.108,projection*.53,.885,.198)
  if(e.side){
    // Thin steel conduit and a box light under the outer edge.
    f.box(k.metal,m,soffit-.065,projection*.55,width-.51,.05,.06,'#a29e93')
    for(let j=1;j<8;j++)f.box(k.little,m-half+width*j/8,soffit+slab*.55,projection+.006,.012,slab-.169,.01,granite)
  }
}
function glazing(k:Zone,f:Front,e:GateEntry){
  const {m,half,top,soffit}=e
  const height=soffit-top,w=(half-.92)*2,span=w/3
  if(e!==side11)f.face(k.g,m,top+height/2,.09,w+.16,height,'#3a4548')
  for(let j=-1;j<=1;j++){
    const u=m+span*j
    if(e===side11&&j===0){
      const h=height-2.31
      f.face(k.clear,u,soffit-h/2,.193,span,h,'#95a5a4')
      f.box(k.steel,u,top+2.341,.138,span,.132,.333,silver)
      f.box(k.steel,u,top+2.639,.176,span,.112,.133,silver)
      f.box(k.steel,u,soffit-h/2,.176,.061,h,.134,silver)
      continue
    }
    if(e!==side11)labGlass(f,k,u,top+height/2,.102,span-.047,height-.03,true,'#717e78')
    f.face(k.clear,u,top+height/2,.193,span-.07,height-.077,'#95a5a4')
    for(const dx of [-span/2,span/2,0])f.box(k.steel,u+dx,top+height/2,.177,dx===0?.061:.103,height,.134,silver)
    for(const y of [.075,2.311,2.639])f.box(k.steel,u,top+y,.189,span,.112,.107,silver)
    if(e!==side11)for(const s of [-1,1]){
      const a=u+s*.178
      f.line(k.metal,[a,top+.811,.345],[a,top+1.525,.345],.024,silver,9)
      for(const y of [.904,1.432])f.line(k.metal,[a,top+y,.204],[a,top+y,.345],.02,silver)
    }
    f.box(k.finish,u,top+1.146,.268,span-.131,.076,.009,'#355471')
    for(let t=-4;t<=4;t++)f.face(k.little,u+t*.223,top+1.146,.276,.118,.027,'#e7e9e5')
  }
  for(const s of [-1,1])f.box(k.wall,m+s*(half-.453),soffit/2,.11,.919,soffit,.284,pale,2.77)
  contact(f,k,m,top,.551,w+1.153,1.185)
}
export function porchWorks(k:Zone,f:Front,e:GateEntry){
  treads(k,f,e)
  surround(k,f,e)
  glazing(k,f,e)
}

export function gatePorch(k:Zone,f:Front,hall:GateHall,e:GateEntry){
  const {datum,projection,m,half,top,soffit,slab,side}=e
  const old=hall===eleven
  levelWork(k,datum,()=>{
    porchWorks(k,f,e)
    const number=old?'11':'12'
    const plaque=m-half+.473
    f.box(k.steel,plaque,top+1.815,.281,.627,.853,.074,'#d8cdb8')
    f.panel(k.signs,plaque,top+1.815,.328,.553,.763,number,
      {bg:'#204364',color:'#f9f2e3',sub:'YUQUAN',width:128})
    if(side){
      const u=m+half-.46
      f.box(k.steel,u,top+1.62,.294,.367,2.17,.069,'#9d9383')
      f.panel(k.signs,u,top+1.62,.333,.337,2.131,hall.visit.name,{color:'#363733',bg:'#d5c6a1',vertical:true,width:96})
      return
    }
    const y=soffit+slab*.538
    const w=old?5.861:5.353
    f.box(k.stucco,m,y,projection+.022,w,.562,.166,old?'#dfdbc9':'#e6e2da',2.781)
    f.box(k.g,m,y+.291,projection+.029,w+.143,.059,.259,'#b5b3a7')
    letters(f,k,m,y,projection+.124,w-.89,.39,hall.visit.name,old?'#7c3729':'#304153','#493c34')
    for(const u of [m-half+.411,m+half-.411]){
      f.box(k.finish,u,top+2.436,projection-.263,.287,.218,.07,'#51595a')
      f.box(k.bright,u,top+2.429,projection-.204,.236,.139,.072,'#faf3d1')
    }
  })
}

export function courtMarkings(k:Zone,hall:GateHall){
  const {f,m}=hall.side
  for(const bay of courtCars)if(bay.f===f){
    const {u,d}=bay
    for(const s of [-1,1]){
      const edge=u+s*1.561
      k.finish.stripe(f.pt(edge,d-2.756),f.pt(edge,d+2.741),.099,.055,'#ece5ce')
    }
    k.finish.stripe(f.pt(u-1.561,d-2.756),f.pt(u+1.561,d-2.756),.089,.057,'#ece5ce')
  }
  for(const s of [-1,1]){
    const a=m+s*5.829,b=m+s*11.864
    for(const d of [2.578,5.27])k.finish.stripe(f.pt(a,d),f.pt(b,d),.081,.053,'#e5dfc7')
    for(const u of [a,b])k.finish.stripe(f.pt(u,2.57),f.pt(u,5.294),.081,.054,'#e5dfc7')
    const u=m+s*2.12
    k.finish.stripe(f.pt(u,13.43),f.pt(u,hall.side.approach-4.81),.14,.056,'#b9ad9c')
  }
}
