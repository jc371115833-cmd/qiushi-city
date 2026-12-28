import {sin,sample} from '../../math'
import type {Dorm} from '../../world/buildings/dormRoutes'
import {suites} from '../../world/buildings/eastDorms'
import {aircon,windowPane,type Zone} from '../retail/shopfront'
import type {Front} from '../core/front'
import {tint} from '../core/mesh'

const pine='#24443e',jade='#375a4f',lime='#efe8db',dark='#293538'
const cotton=['#244055','#f1e5d9','#858b92','#b1695e','#4b6262','#253844','#b4aca0','#597489','#e1d4c9','#52475d']
const yarn=['#b3c7bb','#ede1be','#c5d0a8','#bf897d','#eee9dd']

// Folded bedding hangs outside the rail. Shirts and trousers hang on
// a second line in the shade, leaving the foreground guard visible.
function drying(k:Zone,f:Front,u:number,y:number,d:number,w:number){
  const random=k.random,g=k.finish
  const point=(x:number,v:number,z:number)=>f.at(u+x,y+v,d+z)
  if(random()<.126){
    const c=sample(random,yarn),b=w*(.396+.219*random()),low=.213+random()*.217
    for(let i=0;i<5;i++){
      const x=b*(i/5-.5),fold=.174+.035*sin(i*2.64),next=.174+.035*sin((i+1)*2.64)
      g.quad(point(x,low,fold),point(x+b/5,low,next),point(x+b/5,1.116,.152),point(x,1.116,.152),tint(c,1-i%2*.119))
    }
    f.face(k.little,u,1.026+y,d+.162,b,.037,'#91676a')
    f.box(g,u,y+1.117,d+.105,b,.036,.132,c)
  }
  if(random()<.397)return
  f.face(g,u,y+2.423,d-.121,w,.032,'#b7bcb3')
  const n=1+Math.floor(random()*3)
  for(let i=0;i<n;i++){
    const center=(i+.5-n/2)*.548+.142*(random()-.5),a=.192+.068*random(),z=-.108+i*.014
    const top=2.316-.124*random(),color=sample(random,cotton)
    const p=(x:number,h:number,extra=0)=>point(center+x,top-h,z+extra)
    const leg=random()<.236,drop=leg?1.017:.571+.249*random()
    f.face(k.little,u+center,y+(top+2.421)*.5,d+z,.018,2.426-top,dark)
    if(leg){
      for(const s of [-1,1]){
        const left=s<0?-a:.023,right=s>0?a:-.023
        g.quad(p(left,drop,.024),p(right,drop,.014),p(right-.022*s,0),p(left-.022*s,0),color)
      }
      g.quad(p(-a,.17,.019),p(a,.17,.019),p(a,0,.019),p(-a,0,.019),color)
    }else{
      g.quad(p(-a,drop,.039),p(.012,drop-.033,.075),p(0,0,.021),p(-a,.051),color)
      g.quad(p(.012,drop-.033,.075),p(a,drop,.023),p(a,.051),p(0,0,.021),tint(color,.86))
      g.quad(p(-a-.155,.212),p(-a+.017,.268),p(-a+.033,.047),p(-a-.037,.045),tint(color,.93))
      g.quad(p(a-.013,.255),p(a+.143,.187),p(a+.037,.047),p(a-.033,.047),tint(color,.81))
    }
  }
}

function guard(k:Zone,f:Front,u:number,y:number,z:number,w:number){
  f.box(k.g,u,y+1.066,z,w+.064,.084,.101,pine)
  f.face(k.g,u,y+.14,z,w,.073,pine)
  for(let i=0;i<3;i++)f.face(k.finish,u,y+.374+i*.231,z,.037+w,.039,pine)
  for(const j of [-1,0,1])f.face(k.g,u+j*(w-.094)/2,y+.538,z+.026,.066,1.071,j?pine:jade)
}

export function suiteWall(k:Zone,f:Front,d:Dorm,side:number,clay:string){
  const banks=suites(d,side,f.len)
  if(!banks.length)return false
  const h=d.wall,step=(h-.428)/d.floors,ten=d.no===10
  const {brick,g,finish}=k,back=-.841
  f.face(brick,f.len/2,h*.5,back-.094,f.len,h,clay,2.175)
  f.box(k.stone,f.len/2,.031,.067,f.len,.703,.21,'#847568',1.84)
  for(const {a,b,n,depth:z,first} of banks){
    const pitch=(b-a)/n,m=(a+b)/2,w=pitch-(ten?1.107:1.039),pier=pitch-w
    const slab=z+.183,base=first?3.427:.013
    for(let i=0;i<=n;i++){
      const u=a+pitch*i
      const left=i===0?u:u-pier/2,right=i===n?u:u+pier/2
      f.box(brick,(left+right)*.5,(h+base)*.5,(z+back-.123)*.5,right-left,h-base,z-back+.123,clay,2.083)
      if(!first&&i>0&&i<n&&i%2){
        const x=u+.121
        f.box(finish,x,h*.502,z+.069,.082,h-.038,.093,'#d0c2aa')
        for(let j=0;j<d.floors;j++)f.face(k.little,x,j*step+.73,z+.127,.143,.057,pine)
      }
    }
    if(!first)f.box(k.stone,m,.037,z*.5,b-a,.458,z+.268,'#97867c',1.948)
    for(let j=first;j<=d.floors;j++){
      const y=j*step+.356
      f.box(g,m,y-.111,(slab+back)/2,b-a,.225,slab-back,lime)
      f.face(finish,m,y-.209,slab+.007,b-a,.041,'#a29787')
      if(j===d.floors)break
      for(let i=0;i<n;i++){
        const u=a+(i+.5)*pitch,s=i%2?1:-1
        f.face(g,u,y+step*.458,back,w+.019,step-.184,j%3?'#91796a':'#947e6e')
        f.face(g,u,y+1.322,back+.019,w-.046,2.641,pine)
        windowPane(f,k,u,y+1.593,back+.041,w-.148,1.842,(j*13+i*3)%7<4)
        f.face(finish,u+s*w*.267,y+.381,back+.053,w*.391,.697,j%2?'#536961':'#334842')
        f.face(finish,u-s*w*.19,y+.353,back+.057,w*.502,.596,'#baab94')
        f.face(finish,u+s*w*.052,y+1.313,back+.083,.081,2.605,pine)
        if(k.random()<.293)f.face(finish,u+s*w*.267,y+1.185,back+.097,w*.388,2.238,'#273436')
        guard(k,f,u,y,z+.079,w+.116)
        if(j>0||k.random()>.56)drying(k,f,u,y,z,w)
        if((i+2*j)%4===2)aircon(f,k,u-s*(w/2+.041),y+2.349,z+.168,.758)
        if(ten&&i===2)f.face(g,u,y+.515,z+.116,w,.691,j%2?'#c8ab8a':'#d9c7aa')
      }
    }
  }
  return true
}
