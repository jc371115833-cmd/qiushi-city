import {buildings,type Building} from '../../world/campus'
import {QF,EXIT_C,metro,oldRow,cycles,qfHomes,qfTowers,qf,qfSteps} from '../../world/streets/xixi'
import {rng,sample} from '../../math'
import {Front,fronts} from '../core/front'
import {aircon,plantTub,ShopKit,windowPane,type Zone} from '../retail/shopfront'
import {retailBay,fruitStand,type ShopBay} from '../retail/retail'
import {station} from '../retail/station'

const porcelain='#e7e6da',gray='#939598',frame='#616a6d',ash='#b4aca1',red='#9f4538'
export function xixiDistrict(shops:ShopKit){
  const mall=new Front(qf.a,qf.b)
  for(const b of buildings){
    if(b.id===QF)shops.zone(mall,k=>arcade(k,b,mall),103)
    if(b.id===EXIT_C)shops.zone(new Front(metro.a,metro.b),station,108)
    if(qfTowers.includes(b.id)||qfHomes.includes(b.id)){
      const faces=fronts(b.p),high=qfTowers.includes(b.id)
      const street=faces.filter(a=>a.nx<-.72).sort((a,b)=>b.len-a.len)[0]
      shops.zone(street,k=>stack(k,b,faces,high),high?97:76)
    }
  }
  for(const row of [oldRow,cycles]){
    const f=new Front(row.a,row.b)
    shops.zone(f,k=>roadshop(k,f,row===oldRow),72)
  }
}
function stack(k:Zone,b:Building,faces:Front[],high:boolean){
  const {g,wall,finish,pane,little,metal}=k
  const h=b.h,lower=high?4.848:0,stories=high?17:5
  const r=rng(b.id),color=high?'#dfdace':'#c3bfb3',step=(h-.732-lower)/stories
  g.floor(b.p,h-.68,'#717575')
  const base=lower+.042
  for(const f of faces){
    const len=f.len,m=len/2
    f.face(wall,m,(h+base)/2,0,len,h-base,color,high?3.214:4.761)
    f.box(g,m,h-.351,-.126,len+.162,.758,.274,ash)
    f.box(g,m,h-.073,-.123,len+.232,.154,.497,porcelain)
    const bays=Math.max(1,Math.round((len-.22)/3.448)),w=(len-.22)/bays
    const plain=!high&&Math.abs(f.nz)>.7
    const front=f.nx<-.704
    if(plain||len<4.81){
      f.box(g,m,h-.61,.365,len+.87,.143,.984,ash)
      for(let i=0;i<stories;i++){
        const y=lower+(i+.57)*step
        windowPane(f,k,m,y,.088,.694,1.18,false)
        if(i%2===0&&plain)aircon(f,k,m+1.976,y-.437,.229,.811)
      }
      continue
    }
    const balcony=front||Math.abs(f.nz)>.48
    for(let i=0;i<stories;i++){
      const y=lower+i*step
      const rail=high&&i%3!==2
      if(front||!high)f.box(g,m,y+.141,.165,len+.13,.224,.562,'#c5c2b9')
      if(front&&high&&i%2===0){
        f.box(g,m,y+step-.149,.354,len+.411,.241,.911,'#b7b0a4')
      }
      for(let j=0;j<bays;j++){
        const x=.11+w*(j+.5),end=j===0||j===bays-1
        const loggia=balcony&&(high?j%4!==0||end:j%3!==1)
        const ww=loggia?w-.28:w*.596,wh=loggia?1.905:1.607
        const z=loggia?high?.58:.73:.074
        const wy=y+step*.542
        if(loggia){
          f.box(g,x,y+.263,z*.526,w-.026,.379,z+.134,'#797b76')
          f.box(g,x,y+.58,z*.5,w-.079,.435,z+.135,high?'#cbc8bd':'#b4ada1')
          if(i===stories-1)f.box(g,x,y+step-.15,z*.5,w+.117,.21,z+.176,'#827c74')
          for(const side of [-1,1])if(side===1||end)f.box(finish,x+side*(w-.139)*.5,y+step*.5,z*.5,.124,step,z+.09,color)
        }
        const idx=Math.floor(r()*8),v=r()>.48?.5:0
        const depth=rail&&loggia?.185:z+.048
        pane.quad(f.at(x-ww/2,wy-wh/2,depth),f.at(x+ww/2,wy-wh/2,depth),f.at(x+ww/2,wy+wh/2,depth),
          f.at(x-ww/2,wy+wh/2,depth),sample(r,['#bcc2c1','#f4efe4','#d3dbdd','#cccfcb']),[idx/8+.001,v+.003,(idx+1)/8-.001,v+.497])
        f.box(finish,x,wy-wh*.5-.073,z,ww+.258,.136,.252,ash)
        if(!loggia||!rail){
          f.box(finish,x,wy+.672,z+.078,ww,.042,.064,frame)
          if(front)for(let j=-1;j<=1;j++)f.box(finish,x+ww*.25*j,wy,z+.086,.046,wh,.059,frame)
        }else{
          f.box(finish,x,y+1.212,z+.043,ww+.182,.057,.084,frame)
          for(let a=-4;a<=4;a++)f.box(little,x+a*ww/9,y+1.016,z+.037,.027,.383,.032,frame)
        }
        if((end||!loggia)&&r()<.54){
          const u=x+w*.314
          if(i<5)aircon(f,k,u,y+.476,z+.163,.827)
          else{
            f.box(finish,u,y+.639,z+.16,.785,.528,.391,'#d8d1bc')
            f.box(metal,u-.09,y+.637,z+.36,.402,.368,.028,'#7b8583')
          }
        }
        if(loggia&&r()<.16){
          const xx=x+r()-.5
          f.box(finish,x,y+2.152,z+.344,ww+.098,.043,.034,'#686d67')
          for(let a=-1;a<=1;a++)f.box(finish,xx+a*.662,y+1.705,z+.338,.535,.896,.019,sample(r,['#bbb8ac','#aa9db6','#9f8178','#baced0','#c7bbb5']))
        }
      }
    }
    if(high)for(const edge of [-1,1])f.box(g,m+edge*(m-.158),.5*(h+lower),.303,.412,h-lower,.696,porcelain)
  }
  if(high){
    const [x,z]=b.p[0]
    g.box(x-7.24,h+.527,z+8.27,5.433,2.788,6.132,ash,-.229)
    g.box(x-7.24,h+1.96,z+8.27,5.71,.132,6.755,gray,-.229)
  }
}
const bays:ShopBay[]=[
  ['古茗','#efe9da','#3e3127','tea','GOOD ME    ·    玉泉北门店'],
  ['勤益药店','#37695d','#fff5ca','medical'],['Hola','#ede6da','#36465a','food'],
  ['刘氏绿康果业','#914338','#fff1dd','shop'],['天猫小店','#a8302b','#ffffff','shop','庆 丰 公 寓 店'],
  ['川上','#4c3d38','#fff6cd','food'],['小林刺身','#232a2d','#e1ccac','food','西 溪 路 店'],
  ['维军超市','#cc4731','#fffade','shop'],['1点点','#176450','#fefdeb','tea','玉 泉 北 门 店']
]
function arcade(k:Zone,b:Building,f:Front){
  const {g,wall}=k
  const h=b.h
  g.floor(b.p,h,'#716d65')
  for(const side of fronts(b.p)){
    if(side.nx>-.86)side.face(wall,side.len/2,h/2,-.02,side.len,h,'#bea589',2.117)
    side.box(g,side.len/2,h-.182,.031,side.len+.241,.316,.478,'#ad957a')
  }
  f.box(g,f.len*.5,h/2,-.188,f.len,h,.58,'#5e5349')
  for(const [j,style] of bays.entries())retailBay(f,k,qfSteps[j],qfSteps[j+1],style)
  for(const u of qfSteps){
    f.box(wall,u,2.407,.238,.322,4.783,.376,'#b19779',1.429)
    f.box(g,u,.44,.264,.371,.831,.465,'#544643')
  }
  for(const u of [1.73,9.52])plantTub(f,k,u,.47,.084,.933)
  for(const sign of [-1,1]){
    const u=5.711+sign*3.675
    f.box(k.slats,u,1.548,.62,1.931,2.675,.071,'#c39b76',.909)
    f.panel(k.signs,u,1.862,.677,1.586,1.528,sign<0?'好 茶':'鲜 果',{width:256,bg:'#f3e3c6',color:'#5a442f',sub:sign<0?'OOLONG':'FRESH FRUIT',emissive:.524})
  }
}
function roadshop(k:Zone,f:Front,fruit:boolean){
  const {g,finish,wall}=k
  const len=f.len,m=len/2,l=fruit?4.22:3.78
  f.box(wall,m,1.994,-l/2-.171,len,4.032,l-.112,'#b7ac9f',1.863)
  f.box(g,m,3.994,-l/2,len+.447,.161,l+.438,frame)
  for(const side of [-1,1]){
    const a=side===1?0:-l
    const up=(u:number,t:number)=>f.at(u,4.091+t*.862,a-side*(l/2+.29)*t+side*.244)
    const pts=[up(-.235,0),up(len+.235,0),up(len+.235,1),up(-.235,1)]
    if(side<0)pts.reverse()
    g.quad(pts[0],pts[1],pts[2],pts[3],fruit?'#873c2b':'#545559')
    for(let i=0;i<=Math.round(len/.215);i++){
      const x=.215*i
      finish.rod(up(x,0),up(x,1),.056,.055,fruit?red:'#6b6b6e',6,false)
    }
  }
  f.box(g,m,4.952,-l/2,len+.487,.159,.149,fruit?'#7c3227':'#4b4b4b')
  if(fruit){
    retailBay(f,k,0,5.979,['大卡杯','#db9d38','#503a2b','tea'],true)
    retailBay(f,k,5.979,15.31,['新鲜水果店','#eae9dc','#b73826','fruit'],true)
    retailBay(f,k,15.31,len,['豪大大鸡排','#f3e6bd','#a24c1f','food'],true)
    for(const u of [8.433,10.81,13.189])fruitStand(f,k,u)
  }else{
    retailBay(f,k,.015,len-.021,['绿源电动车','#298464','#f6f4e8','cycle'],true)
    for(let i=0;i<7;i++){
      const x=1.33+1.757*i,color=sample(k.random,['#bba690','#dedbbd','#556276','#8f4338','#8e9c99'])
      f.box(finish,x,.592,.653,.644,.641,.51,color)
      f.box(finish,x,.883,.867,.491,.363,.258,frame)
      f.line(k.metal,[x,.39,.842],[x,1.302,.771],.032,'#575e5f')
      f.line(k.metal,[x-.364,1.291,.772],[x+.364,1.291,.772],.041,'#36373d')
      finish.rod(f.at(x-.079,.331,.902),f.at(x+.079,.331,.902),.21,.21,'#303131',11)
    }
  }
}
