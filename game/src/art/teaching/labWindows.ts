import {Front} from '../core/front'
import {labRibbon,labGlass,framedGlass} from './labGlass'
import {type Zone,aircon} from '../retail/shopfront'
import {ninth,tenth,eighteenth,engineering,control,type Lab} from '../../world/buildings/researchCourt'

const cream='#ede7df',white='#eeece7',sash='#cbc4b7'
const brown='#946750',umber='#724a3b'
function drain(k:Zone,f:Front,x:number,h:number){
  f.line(k.finish,[x,.1,.257],[x,h-.693,.257],.087,'#dcd8ce',8)
  f.line(k.finish,[x,h-.711,.258],[x,h-.48,-.024],.083,'#dedbd0',8)
  for(let j=0;j<6;j++)f.box(k.little,x,1.151+j*(h-1.98)/5,.176,.189,.075,.347,'#a29c90')
}
function condensers(k:Zone,f:Front,b:Lab,x:number,y:number,salt:number,scale=.885){
  // Keep the ground-floor glazing legible. Stagger units instead of
  // repeating identical compressor stacks along every office.
  const v=Math.abs(Math.sin(salt*57.478+x*13.37+y*8.617))
  if(v<(b===tenth?.853:.946)||y<4.72)return
  const sign=v>.981?-1:1
  const u=x+.46*sign
  aircon(f,k,u,y-1.494,.322,scale)
  f.line(k.little,[u+.39,y-1.53,.144],[u+.824,y-1.66,.154],.018,'#b1a18b',5)
  f.line(k.little,[u+.824,y-1.66,.154],[u+.848,y-1.093,.052],.018,'#b1a18b',5)
}
function rows(k:Zone,f:Front,b:Lab,left:number,right:number,edge:number,solid=false){
  const first=b===eighteenth?2.235:b===tenth?2.26:2.182
  const pitch=(b.h-first-1.888)/(b.floors-1)
  if(right-left<1.65)return
  const n=Math.max(1,Math.round((right-left)/(solid?3.761:3.193))),w=(right-left)/n
  for(let j=0;j<b.floors;j++){
    const y=first+pitch*j
    const panels=(a:number,c:number)=>{
      if(c-a<1.543)return
      const num=Math.max(1,Math.round((c-a)/3.917))
      labRibbon(f,k,a,c,y,.02,b===ninth?1.945:1.814,num,b===control?'#c9d2cd':'#e1e5df',sash)
      for(let i=0;i<num;i++)condensers(k,f,b,a+(i+.5)*(c-a)/num,y,i+edge)
    }
    const main=edge===b.edge
    if(!solid){
      if(main&&!j){
        panels(left,Math.min(right,b.m-b.width/2-.359))
        panels(Math.max(left,b.m+b.width/2+.359),right)
      }else panels(left,right)
    }else for(let i=0;i<n;i++){
      const x=left+(i+.5)*w
      if(main&&!j&&Math.abs(x-b.m)<b.width/2+w/2)continue
      const width=Math.min(2.655,w*.716)
      framedGlass(f,k,x,y,.018,width,1.866,'#797971')
      if(b===control)f.face(k.finish,x,y+.121,.094,width,.047,'#cecdc4')
      condensers(k,f,b,x,y,i+edge)
    }
  }
  if(b===ninth||b===tenth)for(const x of [left-.153,right+.171]){
    if(x<.062||x>f.len-.061||right-left<13)continue
    drain(k,f,x,b.h)
  }
}
function ninthEnd(f:Front,k:Zone){
  const m=f.len*.5
  // Recessed white escape landings between two plain cheeks, towards Chongde Rd.
  for(const side of [-1,1]){
    const x=m+side*(m+1.684)*.5
    f.box(k.wall,x,11.28,.247,m-1.697,23.41,.523,'#eedfcf',3.631)
    f.box(k.g,x,22.996,.249,m-1.65,.167,.642,'#fff8e6')
    drain(k,f,m+side*1.852,22.9)
  }
  f.face(k.g,m,11.172,.03,3.382,22.389,'#695d50')
  for(let j=0;j<6;j++){
    const y=.339+j*3.777
    labGlass(f,k,m,y+1.729,.047,2.964,2.811,true)
    f.box(k.g,m,y,.452,3.43,.243,.934,white)
    for(let a=0;a<5;a++)f.line(k.metal,[m-1.575+a*.789,y,.863],[m-1.575+a*.789,y+1.123,.863],.027,'#d5d4cd')
    for(const t of [.369,.674,1.121])f.box(k.g,m,y+t,.883,3.421,.052,.061,white)
  }
}
function tenthWindows(f:Front,k:Zone,edge:number){
  if(edge===5){
    // The photograph from Tiyuan Rd shows an almost blind gable with a
    // narrow projecting stair at its eastern end.
    const c=f.len-7.459
    f.box(k.g,c,11.303,.328,3.721,21.795,.718,'#515860')
    for(let j=0;j<6;j++)labRibbon(f,k,c-1.793,c+1.793,2.276+j*3.71,.694,3.477,2,'#bec6c7','#767d7d')
    for(const u of [c-1.823,c+1.823])f.box(k.steel,u,11.252,.369,.097,21.685,.849,'#6c7372')
    for(const u of [2.713,c-3.619])drain(k,f,u,tenth.h)
    return
  }
  if(edge===8){
    const m=tenth.m
    rows(k,f,tenth,.619,m-2.535,edge,true)
    rows(k,f,tenth,m+2.613,f.len-.489,edge)
    f.box(k.wall,m,13.749,.177,5.18,18.755,.393,'#faf7ee',3.01)
    for(let j=0;j<4;j++)labRibbon(f,k,m-2.133,m+2.133,6.026+3.478*j,.381,3.204,3,'#b1c8cc','#88867e')
    f.box(k.g,m,18.442,.352,4.896,.183,.487,'#b7ad99')
    return
  }
  if(edge===0||edge===4||edge===7){
    if(edge!==7)rows(k,f,tenth,f.len*.282,f.len*.719,edge,true)
    return
  }
  rows(k,f,tenth,.521,f.len-.532,edge,edge===1||edge===9)
  if(edge===6)for(const j of [1,3,5])f.box(k.wall,f.len/2,4.136+j*3.729-3.81,.164,f.len+.012,1.576,.448,white,3.61)
}
function copper(f:Front,k:Zone,edge:number){
  const m=eighteenth.m
  if(edge===0||edge===6){
    for(let j=0;j<3;j++)framedGlass(f,k,f.len*.573,2.303+j*4.071,.048,2.118,2.664,'#563627')
    return
  }
  const short=f.len<13
  function bays(a:number,b:number,j:number){
    const n=Math.max(1,Math.round((b-a)/(short?4.22:5.45))),w=(b-a)/n,y=2.341+j*4.026
    for(let i=0;i<n;i++){
      const x=a+(i+.5)*w
      f.face(k.g,x,y,.026,w-.247,2.965,'#412b23')
      labRibbon(f,k,x-w*.5+.246,x+w*.5-.246,y,.053,2.773,2,'#a5bcc9','#2e404a')
      f.box(k.finish,x,y+.136,.172,w-.453,.079,.127,'#2c3840')
      f.box(k.wall,x,y+1.494,.12,w,.204,.324,brown,4.1)
    }
    for(let i=0;i<=n;i++)f.box(k.wall,a+i*w,y,.121,.34,3.231,.355,brown,4.1)
  }
  for(let j=0;j<3;j++){
    if(edge===4&&!j){bays(.47,m-6.139,j);bays(m+6.139,f.len-.47,j)}
    else bays(.378,f.len-.378,j)
  }
  for(let j=0;j<=3;j++){
    const y=.341+j*4.037
    f.box(k.wall,f.len*.5,y,.077,f.len,.897,.381,j?brown:umber,4.21)
    f.box(k.finish,f.len*.5,y+.388,.224,f.len,.103,.15,'#80513f')
  }
}
export function labWindow(k:Zone,f:Front,b:Lab,edge:number){
  const len=f.len
  if(b===tenth)tenthWindows(f,k,edge)
  else if(b===ninth){
    if(!edge)ninthEnd(f,k)
    else if(edge===6||edge===9||edge===11||edge===15||edge===17){
      for(let j=0;j<6;j++)framedGlass(f,k,len*.516,2.27+j*3.713,.021,1.78,2.141)
    }else{
      rows(k,f,b,.54,len-.57,edge,edge>=8&&edge!==20)
      if(len>17)for(let j=0;j<6;j++)
        f.box(k.g,len*.5,3.538+3.702*j,.108,len,.258,.317,cream)
    }
  }else if(b===eighteenth)copper(f,k,edge)
  else if(b===control){
    if(edge===5){
      for(let j=0;j<4;j++)for(const x of [3.687,8.081]){
        const y=2.258+j*4.051
        framedGlass(f,k,x,y,.021,1.332,1.619)
        if(x>5&&j!==1)aircon(f,k,x,y-1.25,.261,.906)
      }
      drain(k,f,len-.612,b.h)
    }else if(len>6)rows(k,f,b,.672,len-.671,edge,edge===0||edge===6)
  }else if(b===engineering){
    if(edge===1){
      rows(k,f,b,.64,b.m-5.236,edge)
      rows(k,f,b,b.m+5.248,len-.638,edge)
    }else if(edge===2)rows(k,f,b,3.811,len-4,edge,true)
    else rows(k,f,b,.631,len-.639,edge,edge===0||edge===3)
  }
}
