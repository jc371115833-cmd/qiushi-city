import {buildings} from '../../world/campus'
import {type Point,line,sample,rng} from '../../math'
import {dorms,type Dorm} from '../../world/buildings/dormRoutes'
import {Geo,type P3} from '../core/mesh'
import {Front,fronts} from '../core/front'
import {type Zone,type ShopKit,aircon,ledStrip,windowPane} from '../retail/shopfront'
import {hipped,clayTiles} from '../core/slate'
import {rooftop} from './westDorms'
import {sevenWall,sevenParking} from './seven'
import {eastBlock} from '../../world/buildings/eastDorms'
import {eastParking,eastRoof,eastWall,facingBrick} from './eastBuildings'

const alabaster='#ede7d5',salt='#d7d5ca',graphite='#454340',iron='#555d60'
const laundry=['#8d5249','#e5dcd5','#586578','#c9c0b0','#5a6445','#9ebcb4','#b19691']
const cream='#f4e8c8'

// The number, Chinese name and access walk use the same measured edge.
function threshold(k:Zone,f:Front,d:Dorm){
  const {no,breadth:w,t,len}=d
  const m=t*len,a=w/2-.383,wide=no===7,hood=wide?3.893:2.653
  const {wall,g,finish,metal,little,signs}=k
  const color=wide?'#803526':no>=23?'#754836':no>=16?'#435459':'#63554d'
  f.box(wall,m,1.685,.182,w,3.37,.369,salt,2.147)
  f.face(g,m,1.664,.382,w-1.113,3.19,graphite)
  f.face(g,m,1.654,.397,w-1.286,3.06,'#60757b')
  f.face(g,m,1.41,.406,Math.min(w-1.414,3.327),2.619,'#3a4548')
  for(const s of [-1,1]){
    f.box(wall,m+s*a,1.743,.552,.523,3.5,.711,cream,1.847)
    f.box(k.stone,m+s*a,.437,.521,.598,.855,.913,'#8d8277',2.084)
    f.box(finish,m+s*1.601,1.378,.463,.091,2.768,.11,'#c8c9bd')
    f.box(metal,m+s*.167,1.306,.638,.047,.68,.047,'#bdb5a0')
    f.box(finish,m+s*.819,.213,.457,1.443,.306,.051,'#818a88')
    for(let j=-1;j<=1;j++)f.face(finish,m+s*.818,1.329+j*.068,.472,1.491,.046,'#d2c9a8')
  }
  f.box(finish,m,1.376,.463,.076,2.744,.083,'#b9bfb7')
  f.box(finish,m,2.689,.428,w-1.21,.097,.113,'#91968e')
  f.box(g,m,3.558,hood*.5,w,.398,hood,color)
  f.box(g,m,3.931,hood*.5,w+.271,.149,hood+.137,alabaster)
  f.box(g,m,3.838,hood*.5,w+.069,.191,hood+.065,'#968b7b')
  f.box(finish,m,3.408,hood+.031,w-.162,.052,.077,'#c4a082')
  const text=no===14?'14  ·  15 舍':no+' 舍'
  f.panel(signs,m,3.61,hood+.073,no===14?2.871:1.494,.419,text,
    {color:'#fff4d9',bg:color,width:384})
  f.panel(signs,m-a,2.393,.948,.415,.362,String(no),{color:'#fff',bg:'#25487e',border:'#bbcaca',width:128})
  ledStrip(f,k,m,3.326,hood*.588,1.433,.26)
  if(!wide&&no!==14){
    f.box(finish,m+2.168,1.513,.484,.669,1.052,.083,'#3a5571')
    f.face(little,m+2.168,1.419,.532,.597,.805,'#ede8db')
    for(let i=0;i<7;i++)f.face(little,m+2.168,1.708-i*.054,.536,.426,.014,'#7a8281')
  }
  if(wide){
    for(const s of [-1,1])for(const offset of [4.019,4.421]){
      f.box(wall,m+s*offset,2.227,.883,.279,4.425,1.467,'#d9bc93',2.31)
      f.box(g,m+s*offset,.286,.908,.369,.527,1.498,'#766d63')
      f.box(g,m+s*offset,4.37,.849,.429,.158,1.776,cream)
    }
    f.box(wall,m,4.138,.655,w,.528,1.311,salt,2.63)
    f.panel(signs,m,4.128,1.328,3.63,.476,'学生宿舍  七',{color:'#593931',bg:cream,width:512})
  }
}

function windowRow(k:Zone,f:Front,u:number,y:number,width:number,j:number,no:number,side:boolean){
  const {g,finish,little}=k
  const old=no>=13&&no<=22
  const h=old?1.842:1.774,r=k.random,b=width*.648
  const c=old?'#b3b1a3':'#e8e0d5'
  f.face(g,u,y,.031,b+.283,h+.214,old?'#715d4c':'#9b8f81')
  f.face(g,u,y,.048,b+.136,h+.096,c)
  windowPane(f,k,u,y,.059,b,h,r()<.57)
  f.face(finish,u,y+h*.216,.076,b,.055,c)
  for(const s of [-1,1])f.face(finish,u+b*.241*s,y,.083,.038,h,c)
  if(j===0){
    for(let i=0;i<10;i++)f.face(little,u+(.5-i/9)*b,y,.233,.022,h,iron)
    f.box(finish,u,y-.173,.214,b+.115,.043,.047,iron)
  }else if(side){
    f.face(finish,u,y+.161,.596,b+.349,.046,graphite)
    for(const s of [-1,1])f.line(little,[u+s*b*.531,y-.211,.097],[u+s*b*.531,y+.146,.605],.018,'#726659',4)
    if(r()>.641){
      f.box(finish,u-.389,y-.169,.613,.627,.683,.037,sample(r,laundry))
      f.face(finish,u+.298,y-.241,.627,.415,.819,sample(r,laundry))
    }
  }
  if(side&&j>0&&r()>(old?.731:.581))aircon(f,k,u+b*.191,y-1.262,.26,.836)
}

function balcony(k:Zone,f:Front,u:number,y:number,width:number,h:number,round:boolean,level:number){
  const {g,finish,little}=k,w=width-.416
  f.face(g,u,y+h/2,.018,w+.116,h-.154,'#55423c')
  windowPane(f,k,u,y+1.311,.038,w*.777,2.351,false)
  f.face(g,u-.074,y+1.232,.041,.087,2.313,salt)
  for(const s of [-1,1]){
    f.box(g,u+s*(width-.128)*.5,y+h*.5,.592,.136,h,1.171,round?'#ba947d':'#cc987d')
    f.face(finish,u+s*(width-.153)*.5,y+h*.5,1.182,.031,h,'#895943')
  }
  if(round){
    const p=(t:number,q:number,extra=0):P3=>f.at(u+w*(t-.5),y+q,.951+1.83*t*(1-t)+extra)
    for(let i=0;i<5;i++){
      const a=i/5,b=a+.2
      g.quad(p(a,-.156),p(b,-.156),p(b,.246),p(a,.246),alabaster)
      g.quad(p(a,.246),p(b,.246),p(b,.246,-.949),p(a,.246,-.949),salt)
      g.quad(p(a,1.012),p(b,1.012),p(b,1.082),p(a,1.082),iron)
      for(const t of [a,a+.1])finish.quad(p(t,.244),p(t+.01,.244),p(t+.01,1.081),p(t,1.081),iron)
    }
  }else{
    f.box(g,u,y+.051,.633,width-.041,.227,1.401,salt)
    f.face(g,u,y+.339,1.337,w,.431,'#e5dcca')
    f.face(g,u,y+1.053,1.331,w,.089,iron)
    for(let i=0;i<12;i++)f.face(finish,u+w*(i/11-.5),y+.798,1.333,.035,.538,graphite)
  }
  f.face(finish,u,y+2.342,.98,w,.044,iron)
  if(level&&k.random()>.296){
    const a=u+w*(k.random()-.5)*.523,color=sample(k.random,laundry)
    f.box(finish,a,y+1.796,1.002,.511,.746,.05,color)
    f.face(finish,a,y+2.018,1.044,.824,.231,color)
    f.line(little,[a-.266,y+2.139,1.031],[a,y+2.333,1.045],.013,iron,4)
    f.line(little,[a+.266,y+2.139,1.031],[a,y+2.333,1.045],.013,iron,4)
  }
}

function equipment(k:Zone,f:Front,h:number){
  const n=Math.floor((f.len-4)/4.007)
  for(let i=0;i<n;i++){
    const u=f.len/2+(i+.5-n/2)*4.016
    for(const v of [-2.08,-5.307]){
      const panel=(t:number,a:number,extra=0)=>f.at(u+t,h+.33+.864*a+extra,v-2.378*a)
      k.g.quad(panel(-1.937,0),panel(1.937,0),panel(1.937,1),panel(-1.937,1),'#415363')
      for(let j=0;j<=6;j++){
        const x=3.833*(j/6-.5)
        k.g.quad(panel(x-.026,0,.019),panel(x+.026,0,.019),panel(x+.026,1,.019),panel(x-.026,1,.019),'#909898')
      }
      f.line(k.g,[u-1.915,h+1.205,v-2.152],[u+1.915,h+1.205,v-2.152],.107,'#b9b6ad',5)
      for(const s of [-1,1])f.box(k.finish,u+s*1.389,h+.597,v-2.047,.071,1.168,.138,'#545a5e')
    }
  }
}

function roof(d:Dorm,k:Zone,fs:Front[],tiles:Geo){
  const e=d.wall,c=d.no
  if(c===7){
    const sw:Point=[175.832,-46.044],nw:Point=[175.78,-92.5],ne:Point=[287.936,-91.137],se:Point=[287.766,-43.48]
    const p:Point=[175.718,-62.337],a:Point=[193.36,-62.04],b:Point=[259.187,-60.914],q:Point=[287.295,-60.849]
    hipped(k,tiles,fs,[sw,p,a,a,b,b,q,se,se,ne,ne,q,b,b,p,nw,nw,sw],e,d.h,.777,'#e9ebef')
  }else if(d.pitched){
    const p=fs.map(f=>f.start),a=line(p[0],p[1],.5),b=line(p[2],p[3],.5)
    const high=line(a,b,.196),low=line(a,b,.817)
    hipped(k,tiles,fs,[high,high,low,low],e,d.h,.853,'#d8d6d2')
    rooftop(k,fs[3],e,d.h,fs[0].len*.5,true)
    rooftop(k,fs[1],e,d.h,fs[0].len*.5,false)
  }else{
    for(const f of fs){
      f.box(k.g,f.len*.5,e+.139,-.083,f.len+.046,.556,.229,alabaster)
      f.box(k.g,f.len*.5,e+.437,-.083,f.len+.109,.119,.393,'#b5ada1')
    }
    if(eastBlock(c)){eastRoof(k,d,fs);return}
    const outward=fs.filter(f=>f.nx>.73).sort((a,b)=>b.len-a.len)[0]
    if(outward&&c!==13){
      const m=outward.len/2
      if(!(c>=16&&c<=22))equipment(k,outward,e)
      outward.box(k.wall,m-1.614,e+.623,-9.582,4.24,1.317,2.734,'#c2bbae',1.917)
      outward.box(k.g,m-1.614,e+1.309,-9.582,4.429,.143,3.04,alabaster)
    }
  }
}

function block(k:Zone,d:Dorm,tiles:Geo){
  const b=buildings.find(r=>r.id===d.id)!,fs=fronts(b.p),c=d.no
  const red=c>=25,low=c===13||c===14
  if(eastBlock(c))k={...k,random:rng(d.id)}
  const face=red?k.brick:low?k.stucco:k.wall
  const tone=red?c>=27?'#d3c7c1':'#bfaca9':low?'#e6d5a9':c>=23?'#e8e6df':'#d5cfc3'
  k.g.floor(b.p,d.wall-.011,'#888179')
  for(const [i,f] of fs.entries()){
    if(c===7){sevenWall(k,f,d,i);continue}
    if(eastBlock(c)){eastWall(k,f,d,i);continue}
    const half=f.len*.5,m=f.len*d.t,h=d.wall
    f.face(face,half,h*.5,0,f.len,h,tone,red?1.72:3.337)
    f.box(k.g,half,.286,.063,f.len+.156,.563,.165,'#91857a')
    f.box(k.g,half,h-.24,.107,f.len+.149,.424,.456,salt)
    f.box(k.finish,half,h-.52,.122,f.len+.033,.068,.299,'#898982')
    if(f.len<5.69)continue
    const side=Math.abs(f.nx)>.78&&f.len>13
    const loggias=side&&red&&(c<27||f.nx>0)
    const openAir=side&&c>=23&&c<=24&&f.nx<0
    const broad=red?3.641:3.812
    const n=Math.max(1,Math.round((f.len-.413)/broad)),w=(f.len-.413)/n
    const start=i===d.face
    const step=(h-.389)/d.floors
    if(!side&&red){
      for(let j=0;j<d.floors;j++){
        const y=(j+.57)*step
        if(j!==0||!start){
          for(const s of [-1,1])windowRow(k,f,half+s*.767,y,1.384,j,c,false)
        }
        if(j)f.face(k.g,half,step*j+.003,.052,f.len,.126,'#e5d8cd')
      }
    }else for(let j=0;j<d.floors;j++){
      const y=(j+.575)*step
      if(j&&(!loggias||openAir)){
        f.face(k.g,half,j*step,.025,f.len,.156,alabaster)
        if(openAir)f.box(k.g,half,j*step,.677,f.len,.218,1.446,alabaster)
      }
      if(low)f.face(k.g,half,y-.224,.031,f.len,1.372,j%2?'#d4ad6e':'#ddbb78')
      for(let l=0;l<n;l++){
        const u=.206+(l+.5)*w
        if(start&&j===0&&Math.abs(u-m)<d.breadth*.5+w*.292)continue
        if(loggias)balcony(k,f,u,j*step,w,step,c===25||c===26,j)
        else windowRow(k,f,u,y,w,j,c,side)
      }
      if(openAir){
        f.face(k.g,half,j*step+.479,1.302,f.len,.738,'#edece4')
        f.box(k.finish,half,j*step+.984,1.299,f.len,.084,.13,iron)
      }
    }
    for(let a=0;a<=n;a++){
      const u=a*w+.205
      if(a%2!==0&&!low&&!openAir)continue
      if(openAir)f.box(k.g,u,h*.5,1.236,.219,h,.269,alabaster)
      else if(!loggias&&side&&(!start||Math.abs(u-m)>d.breadth*.5)){
        if(low)f.box(k.g,u,h*.5,.107,.227,h,.265,salt)
        if(a%6===0){
          f.box(k.finish,u+.186,h*.5,.203,.116,h-.18,.122,'#937e70')
          for(let j=0;j<d.floors;j++)f.face(k.little,u+.186,(j+.55)*step,.269,.164,.084,'#615b56')
        }
      }
    }
  }
  if(c===7)sevenParking(k)
  if(c===10)eastParking(k)
  threshold(k,fs[d.face],d)
  roof(d,k,fs,tiles)
}

export function studentRows(kit:ShopKit){
  const tiles=new Geo(),brick=new Geo()
  const rows:[number,number,Point,Point,number][]=[
    [7,7,[168,-59],[295,-61],113],[9,11,[314,-84],[433,-84],106],
    [13,15,[517,-457],[578,-459],91],[16,19,[490,-121],[613,-128],102],
    [20,22,[338,-541],[411,-542],82],[23,24,[675,-489],[724,-494],86],
    [25,26,[665,-245],[732,-246],94],[27,29,[421,-534],[497,-524],85]
  ]
  for(const [lo,hi,a,b,radius] of rows){
    kit.zone(new Front(a,b),k=>{
      if(eastBlock(lo))k={...k,brick}
      for(const d of dorms)if(d.no>=lo&&d.no<=hi)block(k,d,tiles)
    },radius)
  }
  kit.root.add(tiles.mesh(clayTiles()),brick.mesh(facingBrick()))
}
