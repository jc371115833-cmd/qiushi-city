import {ninth,tenth,eighteenth,control,engineering,labs,labRoofs,labBays,bushes,type Lab} from '../../world/buildings/researchCourt'
import {Front} from '../core/front'
import {type ShopKit,type Zone,letters} from '../retail/shopfront'
import {labWindow} from './labWindows'
import {labRibbon,labGlass} from './labGlass'
import {labEntry} from './labEntry'
import {campusClock} from '../landscape/campusClock'

const white='#f4f2ec',bone='#d0cabb'
function envelope(k:Zone,b:Lab){
  const {p}=b.f,h=b.h
  k.stucco.floor(p,h,'#b7b1a5',3.27)
  for(let edge=0;edge<p.length;edge++){
    const f=new Front(p[(edge+1)%p.length],p[edge])
    const a=f.len*.5,trim=b===eighteenth?'#80523b':bone
    const tile=b===ninth?(edge>=8&&edge<=19?'#d7b799':'#f2e2d1'):b===eighteenth?'#955e48':b===tenth?'#fcfbf5':white
    f.face(k.wall,a,h*.5-.57,0,f.len,h+1.14,tile,b===eighteenth?4.15:2.967)
    f.box(k.g,a,.048,.052,f.len,.711,.128,b===eighteenth?'#857870':'#b9b5a8')
    f.box(k.g,a,h-.153,-.011,f.len+.043,.26,.36,trim)
    f.box(k.g,a,h+.041,-.031,f.len+.084,.117,.49,b===eighteenth?'#ccb8a8':white)
    labWindow(k,f,b,edge)
  }
}
function roofKit(k:Zone,b:Lab){
  const {h}=b
  const lift=(edge:number,u:number,w:number,d:number,rise:number)=>{
    const p=b.f.p,f=new Front(p[(edge+1)%p.length],p[edge])
    const length=-d/2-1.114
    f.box(k.wall,u,h+rise/2-.022,length,w,rise+.062,d,white,2.913)
    f.box(k.g,u,h+rise+.039,length,w+.296,.158,d+.293,'#cdcac3')
    for(let j=0;j<9;j++)f.box(k.finish,u,h+.591+j*.127,-1.071,w*.49,.077,.13,'#676a68')
  }
  for(const [block,...dims] of labRoofs)if(b===block)lift(...dims)
  const f=new Front(b.f.a,b.f.b)
  const n=b===ninth||b===tenth?5:2
  for(let i=0;i<n;i++){
    const u=2.71+i*3.941
    f.box(k.steel,u,h+.383,-6.091,1.718,.774,1.476,'#a1a299')
    f.box(k.g,u,h+.806,-6.091,1.87,.123,1.653,'#e1dfd6')
    f.box(k.g,u,h+.403,-5.35,1.43,.513,.039,'#545654')
  }
}
function controlStair(k:Zone,f:Front){
  const c=11.415,col='#a8a69e'
  f.box(k.wall,c,10.132,-1.732,4.512,20.524,4.332,white,2.895)
  f.box(k.wall,c-1.678,17.254,-1.947,4.736,1.76,3.957,white,2.893)
  f.box(k.g,c,9.012,.761,4.396,17.509,.848,'#363c40')
  f.box(k.g,c,17.797,.826,4.581,.17,1.182,'#7e7f79')
  for(let j=0;j<5;j++){
    const y=.426+j*3.707,h=j===4?2.311:3.621
    labGlass(f,k,c,y+h*.5,1.194,4.23,h,false,'#9ca9ad')
    f.face(k.clear,c,y+h*.5,1.319,4.257,h,'#9bb1b6')
    for(const v of [y,y+1.041])f.box(k.steel,c,v,1.281,4.372,.083,.111,col)
    if(j)for(const v of [.314,.623,.949])f.box(k.metal,c,y+v,1.229,3.732,.037,.051,'#b7babb')
  }
  for(const x of [-2.123,-1.029,1.029,2.123])f.box(k.steel,c+x,9.018,1.259,.081,17.447,.141,col)
  letters(f,k,c,18.626,.457,3.873,.832,'控制系','#f5dfb0','#66533b')
  f.panel(k.signs,c,19.61,.463,1.703,.472,'CSE',{font:'Georgia, serif',color:'#9a7746',width:240})
  f.panel(k.signs,14.272,1.91,.218,.347,1.58,'工控所楼',{color:'#40342b',bg:'#d3b57b',vertical:true,width:96})
}
function engineeringAtrium(k:Zone,f:Front){
  const {m}=engineering
  f.box(k.wall,m,10.033,.115,10.34,20.297,.676,'#f6f5ef',2.837)
  f.box(k.g,m,11.48,.487,7.676,15.967,.141,'#5c656a')
  for(let j=0;j<4;j++){
    labRibbon(f,k,m-3.74,m+3.74,5.562+j*3.882,.561,3.711,4,'#b9c3c7','#bfc3bf')
    f.box(k.steel,m,5.148+j*3.882,.693,7.56,.071,.1,'#bbbfbc')
  }
  f.face(k.clear,m,11.391,.756,7.533,15.416,'#a2aeb1')
  for(const s of [-1,1]){
    const u=m+4.82*s
    f.box(k.wall,u,10.029,.496,.745,20.279,.402,white,2.737)
    for(const d of [-.251,.251])for(const y of [2.183,2.527]){
      if(d*s>0&&y===2.183)continue
      f.box(k.metal,u+d,y,.743,.467,.311,.082,y<2.4?'#d7be8b':'#886849')
    }
  }
  letters(f,k,m,4.204,.808,5.73,.684,'工程控制中心楼','#ead5a8','#534237')
}
function topiary(k:Zone,f:Front){
  for(const [i,{u,d}] of bushes.entries()){
    const [x,,z]=f.at(u,0,d)
    f.box(k.stucco,u,.134,d,3.42,.364,2.673,'#c5b49f',1.74)
    f.box(k.green,u,.436,d,3.117,.73,2.344,'#68934b')
    k.green.ellipsoid(x,.948,z,1.117,1.029,1.085,i%2?'#547e44':'#506f3b',10,6)
  }
}
export function researchCourt(shops:ShopKit){
  let clock:(hour:number,night:number)=>void
  for(const b of labs){
    const f=new Front(b.f.a,b.f.b)
    shops.zone(f,k=>{
      envelope(k,b)
      roofKit(k,b)
      for(const bay of labBays)if(bay.b===b){
        const {u,d,stall}=bay
        for(const s of [-1,1]){
          const a=u+s*stall/2
          if(s===1||bay.i===0)k.finish.stripe(b.f.pt(a,d-2.786),b.f.pt(a,d+2.842),.086,.067,'#eee6cb')
          f.box(k.finish,u+s*.756,.125,d-2.012,.599,.136,.179,'#3f403e')
          f.box(k.finish,u+s*.756,.194,d-2.012,.214,.038,.172,'#ddb340')
        }
        k.finish.stripe(b.f.pt(u-stall/2,d-2.786),b.f.pt(u+stall/2,d-2.786),.089,.066,'#eee6cb')
      }
      if(b===control)controlStair(k,f)
      if(b===engineering)engineeringAtrium(k,f)
      if(b===tenth)clock=campusClock(f,k)
      if(b===eighteenth)topiary(k,f)
      labEntry(k,f,b)
    },b===ninth||b===tenth?102:86)
  }
  return (hour:number,night:number)=>clock(hour,night)
}
