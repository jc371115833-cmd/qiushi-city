import {type Batch,tint,type Geo,type P3} from '../core/mesh'
import type {Finish} from './yishanFinish'
import {chair} from './mealSeats'
import {sideTables,diningRooms,columns,deck,pass,length,eastGate} from '../../world/dining/fourth'
import {floor} from '../../world/dining/yishan'
import {rng,cos,sin,PI} from '../../math'

const pale='#e5b373',warm='#fff8e9',bronze='#a07855',dark='#514338'

function roundSet(b:Batch,f:Finish,u:number,d:number,up:boolean,privateRoom:boolean){
  const g=b.get(f.mat),wood=b.get(f.oak),y=(up?deck:0)+floor
  const radius=privateRoom?1.17:.876,around=privateRoom?1.419:1.127,n=privateRoom?8:6
  wood.pole(u,y,-d,.312,.251,.739,bronze,18)
  wood.pole(u,y+.706,-d,radius-.017,radius,.057,pale,36)
  wood.disk(u,y+.768,-d,radius-.008,'#ffda9d',36,2.674)
  for(let j=0;j<17;j++){
    const angle=j*PI*2/17
    g.rod([u+.314*sin(angle),y,-d+.314*cos(angle)],[u+.252*sin(angle),y+.701,-d+.252*cos(angle)],.014,.013,pale,5,false)
  }
  if(privateRoom){
    g.pole(u,y+.769,-d,.246,.251,.071,bronze,16)
    g.pole(u,y+.842,-d,.721,.731,.019,'#c2d1c5',32)
    g.pole(u,y+.864,-d,.116,.184,.116,warm,12)
    g.pole(u,y+.979,-d,.18,.114,.164,'#549651',10)
  }
  for(let j=0;j<n;j++){
    const angle=2*PI*j/n
    chair(wood,u+around*sin(angle),-d+around*cos(angle),angle,false,y)
    if(!privateRoom)continue
    const x=u+.928*sin(angle),z=-d+.928*cos(angle)
    g.pole(x,y+.769,z,.097,.143,.025,warm,13)
    g.pole(x,y+.794,z,.058,.091,.076,warm,13)
    for(const i of [0,1])g.box(x+cos(angle)*(.169+i*.022),y+.781,z-sin(angle)*(.169+i*.022),.012,.015,.236,dark,angle)
    g.pole(x-.212*cos(angle),y+.772,z+.212*sin(angle),.051,.052,.103,warm,10)
  }
}

function foliage(g:Geo,u:number,y:number,d:number,seed:number){
  const random=rng(seed)
  g.pole(u,y,-d,.148,.196,.366,'#e2dcd0',10)
  g.pole(u,y+.34,-d,.198,.196,.038,'#d5cbbb',10)
  g.disk(u,y+.38,-d,.175,'#594a32')
  for(let j=0;j<19;j++){
    const a=j*2.398,r=.17+.16*random(),z=-d
    const pt=(t:number,v:number,p:number):P3=>[u+cos(a)*t-sin(a)*p,y+v,z+sin(a)*t+cos(a)*p]
    const h=.412+.518*random(),c=tint(j%2?'#4c8235':'#779a39',.78+random()*.46)
    g.rod(pt(0,.298,0),pt(r*.32,h,0),.013,.009,'#45612a',4,false)
    g.quad(pt(r*.32,h,0),pt(r,h+.092,.102),pt(r*1.35,h-.044,0),pt(r,h+.117,-.098),c)
  }
}

function endScreen(g:Geo,wood:Geo,up:boolean){
  // The photographed white patterned panels sit between wood uprights.
  const y=up?deck:0,x=length-.329
  for(const [l,r] of [[.476,eastGate.d-3.008],[eastGate.d+3.01,19.481]]){
    const width=r-l,n=Math.round(width/2.47),w=width/n
    wood.box(x,y+1.924,-(l+r)/2,.063,3.804,width,'#cd955e',0,1.668)
    for(let i=0;i<n;i++){
      const d=l+(i+.5)*w
      const cols=Math.max(3,Math.round((w-.3)/.288))
      g.box(x-.046,y+1.806,-d,.047,2.809,w-.326,'#f1f0df')
      for(let j=0;j<cols;j++)for(let k=0;k<9;k++){
        const q=d+(j+.5-cols*.5)*(w-.387)/cols,z=-q
        const h=y+.623+k*.296,v=x-.072
        g.quad([v,h-.056,z-.063],[v,h-.056,z+.063],[v,h+.056,z+.063],[v,h+.056,z-.063],'#b3bba9')
      }
      wood.box(x-.096,y+1.858,-l-i*w,.166,3.526,.186,pale,0,1.226)
    }
  }
}

export function fourthRoom(b:Batch,f:Finish,up:boolean){
  const g=b.get(f.mat),wood=b.get(f.oak),light=b.get(f.lamp)
  const y=up?deck:0
  endScreen(g,wood,up)
  for(const {u,d} of sideTables)roundSet(b,f,u,d,up,false)
  for(const u of [1.556,7.491,19.527,31.563,43.679,49.824])
    foliage(g,u,y+floor,1.226,Math.floor(236*u))
  for(const v of [6.626,15.08])foliage(g,length-.896,y+floor,v,Math.round(v*3962))
  for(const u of columns){
    if(up)foliage(g,u-.016,y+floor,5.369,Math.round(u*1068))
    else for(const d of [2.185,6.174,9.911,13.674,17.267])
      g.flat(u,y+.079,-d,.714,.711,'#b88168')
  }
  // Interior headers and oak reveals along the high windows.
  const step=length/17
  if(!up){
    g.box(length/2,3.357,-.412,length-.489,.538,.146,'#fffaed')
    g.box(length/2,.512,-.374,length-.47,.936,.136,'#f9ecd8')
    g.box(length/2,.124,-.416,length-.52,.136,.101,'#69635b')
    return
  }
  wood.box(length/2,y+3.576,-.392,length-.337,.433,.141,'#dfb381',0,2.311)
  for(let j=1;j<17;j++){
    wood.box(j*step,y+1.768,-.412,.465,3.427,.19,'#edbb87',0,1.811)
  }
  const walls=diningRooms
  g.box(49.643,y+1.935,-21.391,2.642,3.83,3.741,'#f4e8d7')
  g.box(49.596,y+1.487,-19.456,1.819,2.791,.174,'#b0a087')
  g.box(49.583,y+1.912,-19.356,1.517,.911,.052,'#54666a')
  g.box(49.619,y+1.029,-19.35,1.95,.153,.554,'#c4c7c1')
  for(const x of walls)g.box(x,y+1.96,-24.543,.164,3.897,10.081,'#f2e5d0')
  for(let j=0;j<walls.length-1;j++){
    const a=walls[j],r=walls[j+1],x=(a+r)/2,w=r-a,d=24.437
    roundSet(b,f,x,d,true,true)
    for(const s of [-1,1]){
      const m=(w*.5-.77)
      wood.box(x+s*(.77+m*.5),y+1.957,-pass-.092,m,3.857,.168,pale,0,1.278)
      wood.box(x+s*.803,y+1.324,-pass-.051,.117,2.654,.257,bronze,0,1.236)
      for(let k=0;k<3;k++)wood.box(x+s*(1.084+k*.66),y+1.832,-pass+.006,.031,3.538,.046,bronze)
    }
    wood.box(x,y+3.194,-pass-.088,w,1.289,.193,pale,0,1.633)
    wood.box(x,y+2.606,-pass-.046,1.691,.128,.288,bronze)
    g.box(x,y+2.897,-pass+.059,.509,.286,.144,dark)
    for(let i=0;i<=j;i++)light.box(x+(i-j*.5)*.096,y+2.898,-pass+.136,.028,.137,.013,'#ffe0a8')
    g.pole(x,y+2.876,-d,.021,.021,.906,bronze,7)
    g.pole(x,y+2.691,-d,.682,.476,.277,bronze,24)
    light.pole(x,y+2.683,-d,.659,.639,.02,'#ffedd1',24)
    wood.box(x,y+1.932,-29.361,w-.172,3.821,.135,'#bf8b5d',0,1.282)
    g.box(x,y+1.827,-29.216,3.44,1.395,.159,'#755331')
    g.box(x,y+1.831,-29.128,3.331,1.28,.031,'#c5cac1')
    for(let k=-3;k<=3;k++)
      g.tri([x+k*.394-.413,y+1.223,-29.106],[x+k*.394+.38,y+1.223,-29.106],
        [x+k*.39,y+1.94+.271*sin(k*13.23+j),-29.106],k%2?'#68817b':'#84958f')
    foliage(g,a+.597,y+floor,28.713,6281+j)
  }
}
