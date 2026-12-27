import type * as T from 'three'
import {xinqiaoBooth,checkLanes,footLanes,xinqiao,xiaoqiao} from '../../world/streets/bridges'
import {type Batch,type Geo} from '../core/mesh'
import {Front} from '../core/front'
import type {Surfaces} from '../core/surfaces'
import {sin,PI} from '../../math'

const dark='#282f34',charcoal='#414c54',iron='#797e7f',zinc='#bdc3c4',chalk='#ecebe3',blue='#174680'
type Layout=typeof xinqiao
function equipment(b:Batch,s:Surfaces,f:Layout){
  const face=new Front(f.pos(0,0),f.pos(1,0)),reverse=new Front(f.pos(0,0),f.pos(-1,0))
  return {g:b.get(s.plain),metal:b.get(s.metal),masonry:b.get(s.masonry),glass:b.get(s.glass),lit:b.get(s.lit),face,reverse}
}
type Kit=ReturnType<typeof equipment>
// Narrow steel reader cabinets with black lids and a flush clear inner panel.
// All dimensions below use the same gate coordinates as the collision spans.
function scanner(q:Kit,u:number,d:number,w:number,l:number){
  const {g,face:f,metal,glass,lit}=q
  f.box(metal,u,.613,d,w,1.038,l,zinc)
  f.box(g,u,1.138,d,w+.03,.068,l+.024,dark)
  f.box(g,u,.121,d,w+.008,.15,l+.02,iron)
  for(const side of [-1,1]){
    f.box(glass,u+side*w*.497,.669,d,.018,.548,l-.582,'#39444b')
    f.box(metal,u+side*w*.516,.923,d,.018,.061,l-.39,'#939c9d')
    f.box(g,u,1.174,d+side*(l*.5-.239),w-.062,.017,.275,'#285268')
    f.box(lit,u,1.193,d+side*(l*.5-.241),w-.106,.015,.193,'#4ed9bc')
    const v=d+side*l/2
    f.box(g,u,.986,v,.171,.171,.082,charcoal)
    for(const sign of [-1,1])f.line(lit,[u,.986+.031,v+side*.049],[u+.048*sign,.986-.029,v+side*.049],.012,'#a1f8b5',5)
  }
  const v=d+.367
  f.box(metal,u,1.291,v,.048,.286,.068,iron)
  f.box(g,u,1.472,v,.173,.236,.071,dark)
  f.box(glass,u,1.459,v+.044,.145,.167,.023,'#4c8792')
}
function canopy(q:Kit,a:number,b:number,d:number,l:number,top:number){
  const {face:f,g,metal,lit}=q,low=top-.254
  const mid=(a+b)*.5
  const at=(x:number,t:number,end:number)=>f.at(x,low+.23*sin(t*PI),d+(t-.5)*l+end)
  f.box(g,mid,low-.071,d,b-a,.115,l,'#484e52')
  for(let j=0;j<9;j++){
    const i=j/9,v=(j+1)/9
    metal.quad(at(a,i,0),at(a,v,0),at(b,v,0),at(b,i,0),j%2?'#788188':'#697178')
  }
  const count=Math.max(1,Math.round((b-a)/.729))
  for(let h=0;h<=count;h++){
    const u=a+(b-a)*h/count
    for(let j=0;j<9;j++)metal.rod(at(u,j/9,0),at(u,(j+1)/9,0),.024,.024,zinc,4,false)
  }
  for(const side of [-1,1]){
    f.box(g,mid,low-.045,d+side*l/2,b-a+.05,.176,.067,dark)
    f.box(lit,mid,low-.137,d+side*l*.269,(b-a)*.57,.019,.059,'#e6f2f3')
  }
}
function stonePost(f:Front,u:number,q:Kit,h=2.612){
  for(let j=0;j<5;j++)f.box(q.masonry,u,(j+.5)*h/5,.016,.513,h/5-.009,.577,'#c1bcb6',1.873)
  f.box(q.g,u,.191,.016,.54,.289,.619,'#8b8882')
  f.box(q.g,u,h+.042,.016,.538,.081,.597,'#a7a5a1')
}
function hut(q:Kit,u:number,d:number,w:number,l:number){
  const {face:f,g,metal,glass}=q
  f.box(g,u,1.312,d,w,2.551,l,dark)
  f.box(metal,u,.511,d,w+.11,.981,l+.101,charcoal)
  f.box(metal,u,1.039,d,w+.146,.077,l+.148,zinc)
  for(const sign of [-1,1]){
    const a=u+sign*w*.5,v=d+sign*l*.5
    f.box(glass,u,1.687,v,w-.113,1.119,.035,'#42616c')
    f.box(glass,a,1.673,d,.028,1.148,l-.145,'#445a64')
    f.box(metal,u,1.948,v,w-.027,.058,.077,iron)
    f.box(g,u-.118,1.64,v,.061,1.304,.063,dark)
    f.box(g,a,1.713,d,.074,1.416,.093,dark)
    for(const b of [-1,1]){
      f.box(metal,a,1.288,d+sign*l*.467*b,.095,2.448,.112,'#676c6c')
      f.box(metal,a,1.712,d+.303*l*b,.072,1.384,.067,iron)
    }
    f.box(metal,u,2.276,v,w+.031,.094,.102,iron)
    f.box(g,u,2.394,v,w+.091,.099,.073,'#515a5a')
  }
  canopy(q,u-w/2-.183,u+w/2+.183,d,l+.36,2.778)
}
function wicket(f:Front,g:Geo,u:number,d:number,l:number){
  for(const y of [.171,1.85])f.box(g,u,y,d,.082,.089,l,dark)
  const n=Math.ceil(l/.149)
  for(let i=0;i<=n;i++)f.box(g,u,1.078,d+(i/n-.5)*l,.053,i%3?1.894:2.084,i&&i<n?.038:.097,dark)
}
function smallGate(q:Kit,labels:T.Group){
  const {g,face:f,reverse:r}=q
  for(const sign of [-1,1]){
    stonePost(f,sign*xiaoqiao.edge,q,2.384)
    for(const u of footLanes)if(Math.sign(u)===sign)scanner(q,u,-1.51,.241,2.124)
    wicket(f,g,sign*2.495,-1.903,3.717)
    for(const d of [.02,-3.754])f.box(g,2.463*sign,1.24,d,.112,2.552,.112,charcoal)
  }
  hut(q,3.963,-1.271,2.041,2.375)
  canopy(q,-2.674,2.674,-1.828,4.354,2.915)
  f.panel(labels,3.963,2.347,-.023,1.435,.277,'浙大 · 小桥门',{width:320,color:'#eee9cf'})
  f.panel(labels,0,2.559,.394,1.292,.277,'小 桥 门',{width:256,bg:dark})
  f.panel(labels,-2.855,1.751,.326,.825,.392,'东1门',{width:256,bg:blue})
  f.panel(labels,-2.862,1.262,.321,.857,.39,'步行 · 骑行',{width:256,bg:blue,color:'#e8edf6'})
  r.panel(labels,-2.85,1.547,.314,.802,.362,'小桥门',{width:256,bg:blue})
  for(let i=0;i<13;i++){
    f.box(g,-2.382+i*.397,.08,.681,.297,.021,.214,'#e3cd65')
    f.box(g,-2.382+i*.397,.08,-3.917,.297,.021,.214,'#e3cd65')
  }
}

function bridgeHouse(q:Kit,labels:T.Group){
  const {face:f,g,glass,metal,lit}=q
  const u=-8.843,d=3.246,front=d+1.576
  f.box(g,u,1.746,d,5.909,3.44,3.129,'#d1d2c9')
  f.box(g,u,.279,d,5.969,.524,3.172,'#828380')
  for(let i=0;i<18;i++)f.box(g,u,.61+i*.151,front,5.887,.012,.022,'#adb7b5')
  for(let i=-5;i<=5;i++)f.box(g,u+i*.503,1.906,front,.017,2.722,.02,'#bcc0b9')
  f.box(g,-8.152,3.451,3.142,7.979,.666,3.624,'#c9cdcc')
  f.box(metal,-8.152,3.791,3.142,8.063,.064,3.711,'#a2aaa8')
  f.box(g,-8.152,3.114,3.142,7.943,.073,3.521,'#636764')
  f.box(lit,-5.094,3.075,3.649,1.411,.027,.086,'#e8f1ed')
  const x=-9.318
  f.box(g,x,1.809,front+.015,3.986,1.742,.145,iron)
  for(let j=0;j<4;j++){
    const m=x+(j-1.5)*.968
    f.box(glass,m,1.808,front+.079,.882,1.593,.059,'#40535a')
    f.box(metal,m,2.327,front+.145,.921,.049,.056,zinc)
    f.box(metal,m-.48,1.772,front+.138,.075,1.697,.037,zinc)
    f.box(g,m,1.357,front+.126,.277,.133,.023,cloudPaper)
  }
  f.box(g,x,.973,front+.123,4.096,.137,.324,'#b3b6b6')
  f.box(g,x,2.742,front+.149,4.262,.119,.385,'#a4abae')
  f.box(g,-5.902,1.274,3.32,.079,2.408,1.742,iron)
  f.box(glass,-5.847,1.61,3.347,.03,1.602,1.516,'#3d555a')
  f.panel(labels,-6.629,2.069,front+.062,1.009,.905,'新桥门',{bg:blue,sub:'XINQIAO GATE',width:288,border:'#d4e3e7'})
  f.panel(labels,-6.629,2.786,front+.066,.882,.262,'浙江大学',{bg:'#284154',color:'#ededda',width:192})
}
const cloudPaper='#ddd4b5'
function traffic(q:Kit,labels:T.Group){
  const {face:f,g,metal}=q
  // Inbound lane on the driver's right, outbound lane on the south side.
  f.box(g,.96,.065,10.833,.092,.012,12.284,'#e6d095')
  for(const side of [-1,1]){
    const u=.954+1.726*side,d=11.276
    f.box(g,u,.073,d,.206,.013,3.433,chalk)
    const mark=(a:number,v:number,b:number,h:number)=>g.stripe(xinqiao.pos(a,v),xinqiao.pos(b,h),.181,.077,chalk)
    for(const s of [-1,1])mark(u,d-side*1.727,u+s*.517,d-.143*side)
    if(side<0){
      f.box(g,u-.656,.075,d,.996,.011,.231,chalk)
      for(const s of [-1,1])mark(u-1.122,d,u-.535,d+s*.279)
    }
    const x=side*6.134
    f.box(q.masonry,x,.207,20.863,.416,.376,.446,'#bdb9af',1.024)
    f.box(g,x,.424,20.863,.411,.118,.437,'#c64532')
    f.box(q.masonry,x,.518,20.863,.433,.068,.446,'#dedbcd',1.29)
  }
  for(let j=0;j<35;j++)f.box(g,-4.67+j*.274,.066,17.928,.263,.066,.235,j%2?dark:'#e0b23b')
  f.box(metal,4.067,1.649,1.316,.132,3.236,.132,iron)
  for(const y of [2.073,2.944]){
    const disk=(d:number,a:number,c:string)=>g.rod(f.at(4.068,y,d),f.at(4.068,y,d+.043),a,a,c,20)
    disk(1.39,.412,'#bd3831');disk(1.431,.326,'#eceee9')
  }
  f.panel(labels,4.065,2.056,1.491,.611,.608,'15',{width:160,color:'#23232b'})
  f.panel(labels,4.065,2.948,1.491,.555,.246,'慢行',{width:160,color:'#252731'})
  f.panel(labels,4.875,1.603,.36,.773,.872,'车辆慢行',{width:256,bg:blue,sub:'SLOW'})
}
function newGate(q:Kit,labels:T.Group){
  const {face:f,g,metal,reverse}=q
  for(const x of [-5.1,-1.718,5.1])stonePost(f,x,q)
  bridgeHouse(q,labels)
  traffic(q,labels)
  for(const u of checkLanes)scanner(q,u,-.712,.227,1.932)
  for(const d of [-2.819,1.207])f.box(metal,-1.718,1.297,d,.138,2.543,.118,iron)
  canopy(q,-4.964,-1.482,-.848,4.335,2.835)
  hut(q,...xinqiaoBooth)
  wicket(f,g,4.839,-1.719,3.496)
  wicket(f,g,-1.587,-1.277,2.373)
  reverse.panel(labels,1.728,1.519,.353,.908,.366,'人行通道',{width:240,bg:blue})
  f.panel(labels,-3.238,2.508,1.386,1.472,.227,'人 行 通 道',{width:320,bg:dark,color:'#f6f4ee'})
  f.panel(labels,-1.71,1.56,.311,.614,.331,'新桥门',{width:256,bg:blue})
}
export function riverGateways(b:Batch,s:Surfaces,labels:T.Group){
  smallGate(equipment(b,s,xiaoqiao),labels)
  newGate(equipment(b,s,xinqiao),labels)
}
