import {Geo,type P3} from '../core/mesh'
import {Front} from '../core/front'
import {contact,ledStrip,letters,type Zone} from '../retail/shopfront'
import {glassMarquise,labGlass} from './labGlass'
import {type Lab,engineering,control,eighteenth,tenth} from '../../world/buildings/researchCourt'
import {padY} from '../../world/grades'

// placeOnGrades adds the terrain height to each vertex after batching.
// Compensate only the new geometry of a level overhang, never the pavement.
export function levelWork(k:Zone,y:number,build:()=>void){
  const offsets=new Map<Geo,number>()
  for(const g of Object.values(k))if(g instanceof Geo)offsets.set(g,g.pos.length)
  const signs=k.signs.children,n=signs.length
  build()
  for(const [g,offset] of offsets){
    const p=g.pos
    for(let i=offset;i<p.length;i+=3)p[i+1]+=y-padY(p[i],p[i+2])
  }
  for(let i=n;i<signs.length;i++){
    const pos=signs[i].position
    pos.y+=y-padY(pos.x,pos.z)
  }
}
function vestibule(k:Zone,f:Front,b:Lab,d:number){
  const {m,soffit,top}=b,lim=soffit-top
  const tea=b===eighteenth,metal=tea?'#282d31':b===control?'#695248':'#878f8f'
  const span=tea?9.906:b===control?5.472:b.mouth-.892
  const panes=tea?8:6,w=span/panes
  f.box(k.g,m,top+lim/2,d+.01,span+.24,lim+.05,.103,'#283338')
  for(let j=0;j<panes;j++){
    const x=m+(j+.5-panes*.5)*w
    labGlass(f,k,x,top+lim*.5,d+.081,w-.014,lim-.09,true,'#a4b3b1')
    f.box(k.metal,x-w/2,top+lim*.5,d+.129,.084,lim,.094,metal)
    f.box(k.metal,x,top+.071,d+.131,w,.141,.083,metal)
    f.box(k.metal,x,top+2.254,d+.131,w,.079,.082,metal)
    if(Math.abs(x-m)<w*1.45){
      const u=m+Math.sign(x-m)*.144
      f.box(k.metal,u,top+1.251,d+.243,.04,.767,.056,'#c0c7bf')
      for(const y of [.903,1.586])f.box(k.metal,u,top+y,d+.185,.033,.028,.13,'#828984')
      f.box(k.little,x,top+1.143,d+.112,w-.154,.083,.02,'#244c66')
      for(let l=-3;l<=3;l++)f.box(k.little,x+.097*l,top+1.143,d+.124,.054,.041,.007,'#e6e4d7')
    }else if(tea&&(j<2||j>5)){
      // The vertical boards sit against the fixed side panes.
      f.box(k.finish,x,top+1.313,d+.137,.746,2.132,.035,'#244b62')
      f.box(k.finish,x,top+1.32,d+.16,.661,1.89,.023,'#f6f3e7')
      // The departments are relevant to this building. The plaques are
      // game signage, not a transcription of today's tenant list.
      const text=['控制科学与工程学院','智能系统与控制研究所','','','','','智能机器人','系统与控制'][j]
      for(const s of [-1,1]){
        f.box(k.little,x+s*.266,top+1.325,d+.181,.014,1.678,.009,'#57a9af')
        f.box(k.little,x,top+1.325+s*.849,d+.181,.537,.017,.009,'#57a9af')
        for(const l of [-1,1])f.box(k.little,x+l*.227,top+1.325+s*.797,d+.186,.036,.036,.014,'#6c979c')
      }
      f.panel(k.signs,x,top+1.347,d+.196,.214,1.509,text,{color:'#20344c',vertical:true,width:82})
    }
  }
  f.box(k.metal,m+span/2,top+lim*.5,d+.129,.084,lim,.094,metal)
  f.face(k.clear,m,top+lim*.5,d+.187,span,lim-.082,'#75858d')
  contact(f,k,m,top,.844,span+.91,1.472)
}
function stair(k:Zone,f:Front,b:Lab){
  const {m,top,tread,depth,steps,rise,mouth}=b
  const trim=b===control?'#d6c2ad':b===eighteenth?'#dbcec8':'#d9d4c7'
  for(let i=0;i<steps;i++){
    const y=top-i*rise,d=depth-(steps-1-i)*tread,back=i?d-tread-.02:-.082
    f.box(k.stucco,m,y-.6,(back+d)/2,mouth,1.198,d-back,trim,1.73)
    f.box(k.finish,m,y-.022,d+.008,mouth+.031,.044,.069,'#f1ede2')
    f.face(k.finish,m,y-.061,d+.004,mouth,.028,'#908575')
    for(let j=-3;j<=3;j++)if(Math.abs(1.2*j)<mouth/2)f.line(k.little,[m+1.2*j,y+.001,Math.max(0,back)],[m+1.2*j,y+.001,d-.036],.006,'#a79b8a',4)
    for(const s of [-1,1])for(const edge of [1.239,1.141,1.043]){
      const x=m+s*(mouth/2-1.47+edge)
      f.box(k.little,x,y+.002,d-.178,.047,.009,.241,'#a89660')
    }
  }
  const back=depth-(steps-1)*tread
  if(b!==tenth)return
  for(const s of [-1,1]){
    const u=m+s*(mouth/2-.131)
    for(let j=0;j<=2;j++){
      const d=back+j*.956,y=top+.889-j*rise*2.43
      f.line(k.metal,[u,y-.96,d],[u,y,d],.037,'#879091')
    }
    for(const height of [.487,.889]){
      const a:P3=[u,top+height,back],c:P3=[u,top+height-5*rise,depth-.082]
      f.line(k.metal,a,c,.041,'#a8aaa2')
      f.line(k.metal,c,[u,c[1],c[2]+.309],.041,'#a8aaa2')
    }
  }
}
export function labEntry(k:Zone,f:Front,b:Lab){
  const {m,top,soffit,projection,span,slab,width,datum}=b
  const tone=b===control?'#d5bdae':b===eighteenth?'#e4dedc':'#e9e4d8'
  levelWork(k,datum,()=>{
    stair(k,f,b)
    vestibule(k,f,b,b===engineering?.459:.023)
    if(b===engineering){
      glassMarquise(f,k,m-width/2,m+width/2,soffit+.136,.289,projection-.289,5)
      return
    }
    f.box(k.g,m,soffit+slab/2,projection/2-.061,width,slab,projection+.122,tone)
    if(b===eighteenth){
      f.box(k.finish,m,soffit+slab-.028,projection+.032,width+.078,.127,.124,'#e8e6de')
      f.box(k.finish,m,soffit+.066,projection+.037,width+.084,.106,.097,'#c8beb0')
      for(const sign of [-1,1]){
        const a=m+sign*span
        f.box(k.stucco,a,top+.241,projection-.677,.528,.51,.52,'#967c69',1.54)
        f.box(k.finish,a,top+.52,projection-.677,.561,.067,.58,'#d5c3ac')
        for(let j=0;j<4;j++)f.box(k.little,a,top+.862+j*.477,projection-.452,.425,.014,.013,'#a89f95')
      }
      // Narrow strips below the canopy, separate from the lit soffit.
      for(const sign of [-1,1])for(let j=0;j<3;j++){
        f.box(k.metal,m+sign*(4.816+j*.153),soffit-.114,1.018,.058,.39,1.479,'#a89985')
      }
      f.box(k.finish,m,top+.012,.912,3.756,.019,1.203,'#3f5559')
      for(let i=0;i<12;i++)f.box(k.little,m,top+.026,.39+i*.091,3.617,.011,.021,'#627171')
    }
    f.box(k.finish,m,soffit+.009,projection/2,width+.031,.062,projection+.047,'#908477')
    f.box(k.g,m,soffit+slab,projection/2,width+.079,.094,projection+.108,'#c6beb1')
    for(let i=-4;i<=4;i++)f.box(k.little,m+i*width*.107,soffit+slab/2,projection,.012,slab-.092,.012,'#afa499')
    for(let i=-2;i<=2;i++)ledStrip(f,k,m+i*width*.174,soffit-.104,projection-.807,.767,.147)
    for(const side of [-1,1]){
      const u=m+side*span,d=projection-.678
      f.box(b===eighteenth?k.stucco:k.wall,u,(soffit-.58)*.5,d,.434,soffit+.59,.434,tone,2.672)
      f.box(k.g,u,(top-.21)*.5,d,.493,top+1.024,.49,'#9a887d')
      f.box(k.finish,u,soffit-.14,d,.482,.28,.483,'#beb0a1')
    }
    if(b!==control)letters(f,k,m,soffit+slab*.502,projection+.028,b===eighteenth?3.396:3.818,Math.min(.48,slab*.782),b.visit.name,'#5c4a3b','#aa9278')
    if(b===tenth){
      for(const side of [-1,1]){
        const p=m+side*5.99
        f.box(k.steel,p,2.067,.076,.815,1.014,.122,'#705d42')
        f.panel(k.signs,p,2.071,.151,.726,.89,'10',{color:'#fff0cf',bg:'#42524e',width:144})
      }
    }
  })
}
