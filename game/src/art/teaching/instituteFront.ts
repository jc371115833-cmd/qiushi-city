import {flow,foundry,polymer,type WestSite} from '../../world/buildings/westLabs'
import {Front} from '../core/front'
import {labGlass,glassMarquise} from './labGlass'
import {ledStrip,letters,contact,type Zone} from '../retail/shopfront'

// Steps, reveals, door leaves and trim share the entrance axis used for
// fast travel. Hardscape outside the stairs continues to follow the slope.
export function entryFront(b:WestSite){
  return new Front(b.pt(-b.span/2,0),b.pt(b.span/2,0))
}
export function landing(k:Zone,b:WestSite){
  const f=entryFront(b),m=b.span*.5
  for(let n=0;n<b.steps;n++){
    const y=b.top-n*b.rise,end=b.depth-(b.steps-1-n)*.351,start=n?end-.358:-.051
    f.box(k.stucco,m,y-.573,(start+end)/2,b.span,1.146,end-start,b===polymer?'#b2a795':'#b2b1a9',2.04)
    f.box(k.g,m,y-.031,end,b.span+.013,.062,.057,'#dddcd1')
    f.face(k.finish,m,y-.091,end+.007,b.span,.038,'#827f76')
    for(let i=1;i<Math.ceil(b.span/1.12);i++)
      f.box(k.little,b.span*i/Math.ceil(b.span/1.12),y+.001,(start+end)/2,.008,.004,end-start,'#7d7971')
    for(let i=0;i<3;i++)f.box(k.finish,m,y+.003,end-.08-i*.038,b.span-.136,.005,.011,'#767979')
  }
  return f
}
export function labPortal(k:Zone,b:WestSite){
  const f=landing(k,b),w=f.len,m=w*.5,top=b.top
  const steel=b===polymer?'#505f63':'#b5b7ad',h=b===polymer?4.412:b===flow?4.22:3.11
  const span=w+.46,cover=b.depth-.25
  if(b===foundry){
    f.box(k.g,m,h+.042,.614,4.6,.216,1.468,'#b6baad')
  }else if(b===polymer)glassMarquise(f,k,-.23,w+.23,h+.09,.011,cover,4)
  else{
    f.box(k.stucco,m,h+.124,cover*.5,span,.248,cover,b===flow?'#9c9a90':'#c9c8be',2.15)
    f.box(k.steel,m,h+.247,cover*.5,span+.069,.063,cover+.061,'#848988')
    f.face(k.finish,m,h+.051,cover+.01,span+.022,.074,'#7f7f79')
  }
  for(const side of [-1,1])ledStrip(f,k,m+side*w*.254,h-.086,cover*.624,w*.228,.137)
  if(b===flow)return
  const blue=b===foundry
  const n=b===polymer?6:blue?2:4,width=blue?2.647:w-.52,cell=width/n
  f.box(k.g,m,h/2,.049,width+.186,h,.088,'#383d3e')
  for(let i=0;i<n;i++){
    const u=m+(i-(n-1)/2)*cell
    if(blue){
      f.box(k.steel,u,h*.5,.111,cell-.047,h-.25,.093,'#4c7798')
      f.box(k.finish,u,1.698,.169,cell-.313,1.733,.031,'#46708d')
      for(let j=0;j<8;j++)f.box(k.metal,u,.486+j*.052,.168,cell*.61,.026,.058,'#355472')
    }else{
      labGlass(f,k,u,(top+h)/2,.114,cell-.044,h-top-.136,true,'#aec6c0')
      f.face(k.clear,u,(top+h)/2,.152,cell-.058,h-top-.216,'#acb6b0')
      f.box(k.steel,u,top+.155,.153,cell,.297,.082,steel)
      f.box(k.finish,u,top+1.14,.196,cell-.06,.049,.014,'#d4e5e3')
      f.box(k.steel,u,top+2.323,.154,cell,.091,.107,steel)
    }
    f.box(k.steel,u-cell/2,(top+h)/2,.162,.078,h-top,.107,steel)
  }
  f.box(k.steel,m+width/2,(top+h)/2,.162,.087,h-top,.107,steel)
  for(const side of [-1,1]){
    const u=m+side*.147
    f.box(k.metal,u,top+1.167,.308,.044,.684,.052,'#c3c3b7')
    for(const y of [.868,1.47])f.box(k.metal,u,top+y,.24,.041,.032,.155,'#949791')
  }
  const text=b.name,plates=b===polymer
  const signW=plates?6.386:Math.min(4.367,w*.982)
  const above=h+(plates?.865:.734),fontH=plates?.807:.448
  if(!plates){
    f.box(k.g,m,above,.034,signW+.331,.711,.136,blue?'#2e5468':'#c6bca9')
    f.box(k.metal,m,above-.33,.096,signW+.371,.036,.105,'#979587')
  }
  letters(f,k,m,above,plates?.181:.172,signW,fontH,text,blue?'#e3edeb':plates?'#efdfbd':'#434944',blue?'#344b57':'#5b564a')
  const e=blue?m+1.861:w+.513
  f.box(k.metal,e,top+1.54,.053,.297,.386,.124,'#565d5c')
  f.box(k.little,e,top+1.58,.121,.147,.081,.023,'#465564')
  f.box(k.little,e,top+1.45,.12,.025,.02,.02,'#91dbad')
  contact(f,k,m,top,.294,width+.172,.693)
}
