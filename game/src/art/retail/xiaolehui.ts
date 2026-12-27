import {yDeck} from '../../world/dining/yishan'
import {cos,sin,PI,rng} from '../../math'
import {type Batch,type Geo,type P3,tint} from '../core/mesh'
import type {Finish} from '../dining/yishanFinish'

type Display=(x:number,y:number,z:number,w:number,h:number,l:number,t:number,r:number,b:number)=>void
const dark='#252728',steel='#919a9d',enamel='#e3ddce',silver='#c2cbca'

// Profile of one of the five copper heat lamps over the open kitchen.
// Vertical strips pick up the long reflection of the front windows.
function pendant(g:Geo,lit:Geo,x:number,bottom:number,z:number){
  g.pole(x,bottom+.238,z,.006,.006,yDeck+2.383-bottom-.238,dark,5)
  g.pole(x,yDeck+2.231,z,.022,.055,.106,dark,10)
  g.pole(x,bottom+.221,z,.047,.04,.059,dark,10)
  const profile=[[.154,0],[.151,.052],[.136,.085],[.057,.157],[.039,.177],[.039,.232]]
  const seg=24,step=PI*2/seg
  const p=(i:number,j:number):P3=>[x+profile[j][0]*cos(i*step),bottom+profile[j][1],z+profile[j][0]*sin(i*step)]
  for(let j=0;j<profile.length-1;j++)for(let i=0;i<seg;i++){
    const a=(i+.5)*step
    const gleam=.41+.283*sin(a*4.8)+.304*cos(a)+1.09*Math.pow(Math.abs(cos(a*2+.59)),19)
    const bright=(i===3||i===9||i===15||i===20)&&j<4
    g.quad(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),bright?'#ffd797':
      tint(j===1?'#fcac59':'#d97936',Math.max(.22,gleam)))
  }
  g.pole(x,bottom-.009,z,.155,.154,.015,'#ffb465',seg)
  lit.pole(x,bottom-.012,z,.146,.146,.009,'#fff1c7',seg)
}

// Distinct Sichuan stall, following the logistics service photograph.
// The depth behind the pass is compressed into the kitchen scenery.
export function xiaolehui(b:Batch,f:Finish,x:number,card:Display){
  const g=b.get(f.mat),lit=b.get(f.lamp),y=yDeck,rand=rng(81293)
  const box=(u:number,h:number,d:number,w:number,v:number,l:number,c:string)=>
    g.box(x+u,y+h,-d,w,v,l,c)
  box(0,1.48,26.243,3.992,2.932,.242,'#ccc6b6')
  box(0,2.467,25.165,3.998,.181,1.821,'#dad7cb')
  for(let j=-3;j<=3;j++)box(j*.535,1.621,26.114,.009,2.396,.024,'#aea998')
  for(let j=0;j<5;j++)box(0,.819+j*.339,26.108,3.966,.009,.02,'#afa798')
  for(const s of [-1,1]){
    box(s*1.984,1.49,25.174,.041,2.706,1.943,enamel)
    box(s*1.045,1.025,25.923,1.746,.079,.365,steel)
    for(const h of [1.32,1.674]){
      box(s*1.052,h,25.93,1.463,.04,.316,silver)
      for(let j=0;j<5;j++)box(s*(.478+j*.282),h+.065,25.91,.231,.101,.208,j%3?steel:dark)
    }
    for(const u of [.323,1.785])box(s*u,1.384,25.95,.026,.701,.026,steel)
    // Extract hoods, strip grilles, side ranges with woks.
    box(s*1.602,2.172,25.409,.768,.418,1.191,steel)
    box(s*1.56,1.935,25.413,.839,.102,1.201,silver)
    box(s*1.56,1.874,25.417,.736,.038,1.174,'#4a5152')
    for(let j=0;j<9;j++)box(s*1.539,1.851,24.918+j*.124,.689,.013,.07,'#858d8a')
    box(s*1.628,.684,25.257,.713,.594,1.558,'#686d6a')
    box(s*1.628,1.008,25.257,.716,.074,1.562,steel)
    for(const d of [24.952,25.493]){
      const u=s*1.643
      g.pole(x+u,y+1.025,-d,.098,.198,.089,dark,16)
      g.pole(x+u,y+1.111,-d,.204,.208,.014,steel,16)
      g.pole(x+u,y+1.125,-d,.196,.197,.007,'#393b3b',16)
      g.rod([x+u,y+1.1,-d],[x+u-s*.37,y+1.177,-d+.128],.022,.029,dark,6)
    }
    // Open prep islands with sauce canisters. Keep the centre for the cook.
    box(s*.905,.938,25.1,.569,.21,.756,silver)
    for(let i=0;i<3;i++)for(let j=0;j<4;j++){
      const u=s*(.717+i*.186),d=24.874+j*.169,h=1.142+rand()*.048
      g.pole(x+u,y+1.041,-d,.078,.072,h-1.041,steel,9)
      g.pole(x+u,y+h,-d,.077,.078,.012,silver,9)
      g.pole(x+u,y+h+.012,-d,.066,.066,.004,j%2?'#9b5032':'#945423',9)
    }
    for(const d of [24.708,25.666])lit.box(x+s*.777,y+2.365,-d,.487,.021,.447,'#fff9e0')
  }
  box(0,1.396,25.916,.559,1.021,.369,dark)
  box(0,1.397,25.724,.479,.91,.034,'#434848')
  for(let i=0;i<4;i++)box(0,1.121+i*.201,25.703,.461,.014,.019,'#989890')
  box(0,.555,24.662,3.976,.948,.888,enamel)
  box(0,.142,24.605,3.982,.13,.754,'#52594c')
  box(0,1.043,24.629,3.997,.096,1.094,steel)
  box(0,1.058,24.111,3.992,.053,.109,silver)
  box(0,.864,24.186,3.968,.028,.079,dark)
  for(let i=-2;i<=2;i++)pendant(g,lit,x+.812*i,y+1.864-.076*Math.abs(i),-24.387)
  // Point of sale, card terminal and shallow trays on the steel pass.
  box(.126,1.137,24.353,.752,.088,.277,dark)
  box(.047,1.267,24.399,.167,.257,.073,steel)
  box(.024,1.481,24.332,.541,.352,.097,dark)
  card(x+.024,1.48,-24.279,.491,.302,783,805,1022,1017)
  box(-.383,1.178,24.329,.271,.177,.195,dark)
  lit.box(x-.383,y+1.193,-24.224,.178,.089,.013,'#328dc5')
  box(.429,1.177,24.369,.167,.171,.163,silver)
  box(.429,1.196,24.283,.127,.128,.011,dark)
  box(.764,1.175,24.386,.34,.166,.223,dark)
  box(-1.313,1.15,24.451,.409,.126,.27,silver)
  for(let i=0;i<11;i++)g.rod([x-1.465+i*.029,y+1.16,-24.453],[x-1.406+i*.029,y+1.246+rand()*.076,-24.578],.009,.013,steel,5)
  for(let j=0;j<2;j++)for(let i=0;i<4;i++){
    const u=-1.031+i*.144,d=24.385+j*.171
    box(u,1.124,d,.139,.05,.168,'#d7c8a7')
    box(u,1.154,d,.121,.016,.142,i%2?'#d8a958':'#b47648')
  }
}
