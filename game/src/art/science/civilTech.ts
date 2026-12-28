import {
  civilTech,rearDoor,civilTechOutline,civilBase,civilFirst,civilFloors,civilRise,civilRoof,penthouses,plantHeight
} from '../../world/buildings/civilTech'
import {Front,fronts} from '../core/front'
import {type ShopKit,type Zone,aircon} from '../retail/shopfront'
import {labGlass} from '../teaching/labGlass'
import {levelWork} from '../teaching/labEntry'
import {civilTechEntry} from './civilTechEntry'

const f=new Front(civilTech.a,civilTech.b),sides=fronts(civilTechOutline)
const grout='#b6b1a4',ivory='#e9e4d7',frame='#586266',bronze='#857e71'
function windows(k:Zone,side:Front,length:number,u:number,y:number,seed:number,front:boolean){
  const h=front?1.923:1.886,trim=front?ivory:'#d2cec2'
  side.face(k.g,u,y,.029,length+.16,h+.18,'#363f45')
  const n=Math.max(2,Math.round(length/1.232)),span=length/n
  for(let i=0;i<n;i++){
    const mid=u+(i+.5-n/2)*span
    labGlass(side,k,mid,y,.049,span-.033,h,true,(seed+i)%7<3?'#b2c0c7':'#919fa3')
    if(i)side.face(k.finish,mid-span*.5,y,.072,.065,h,frame)
  }
  side.face(k.g,u,y+.478,.081,length,.051,frame)
  for(const s of [-1,1]){
    side.box(k.g,u,y+s*(h/2+.053),.138,length+.158,.119,.291,trim)
    side.face(k.finish,u+s*length/2,y,.091,.063,h,frame)
  }
  if(seed%7===1){
    const left=u-length/2+.048,right=left+span-.092
    const base=y+.48,top=y+h/2
    k.clear.quad(side.at(left,base,.329),side.at(right,base,.329),side.at(right,top,.089),side.at(left,top,.089),'#869799')
    side.box(k.finish,(left+right)/2,base,.336,right-left,.048,.052,frame)
    for(const x of [left,right])side.line(k.finish,[x,base,.326],[x,top,.091],.027,frame,4)
  }
}

function facade(k:Zone,side:Front,i:number){
  const w=side.len,front=i===6,flank=i===5||i===7
  const n=front?8:flank?6:Math.max(2,Math.round(w/3.777)),span=(w-.684)/n
  side.face(k.wall,w/2,(civilRoof-.569)/2,0,w,civilRoof+.569,front?'#ebe7dd':'#dad7cc',3.42)
  side.box(k.stone,w/2,.134,.048,w,.589,.125,'#8e8b82',1.714)
  for(let j=0;j<civilFloors;j++){
    const y=j===0?2.174:civilFirst+(j-.52)*civilRise
    const line=civilFirst+j*civilRise
    if(front||flank){
      side.box(k.wall,w/2,line-.068,0,w+.233,.273,.434,ivory,2.967)
      side.face(k.g,w/2,line-.242,.029,w,.102,bronze)
    }
    for(let l=0;l<n;l++){
      if(j===0&&(front&&l<5||i===2&&l===1))continue
      if(front&&j===1&&l<2){
        side.face(k.wall,.342+(l+.5)*span,y,.074,span-.14,2.493,grout,2.631)
        continue
      }
      const u=.342+(l+.5)*span
      const seed=j*41+l*7+i*3+j*l
      const size=front?span-.491:flank?span-.874:span*.683
      windows(k,side,size,u,y,seed,front)
      if(!front&&j>0&&(seed+j)%4===1)aircon(side,k,u+size*.337,y-1.381,.056,.888)
    }
  }
  if(front||flank){
    for(let j=0;j<=n;j++){
      if(front&&j===4)continue
      const u=.342+j*span,start=front&&j<6?civilFirst:0
      side.box(k.wall,u,(civilRoof+start)/2,.11,.351,civilRoof-start,.371,ivory,2.492)
      side.face(k.finish,u-.163,(civilRoof+start)/2,.298,.023,civilRoof-start,grout)
    }
    const u=w-.232
    side.line(k.finish,[u,.151,.446],[u,civilRoof-.564,.446],.074,'#c6c6c2',7)
    for(let j=0;j<civilFloors;j++)side.box(k.finish,u,civilFirst-.64+j*civilRise,.359,.163,.066,.286,bronze)
  }
  side.box(k.wall,w/2,civilRoof-.325,.022,w+.216,.622,.234,ivory,2.472)
  side.box(k.stone,w/2,civilRoof-.018,-.063,w+.53,.101,.598,'#a9aea8',2.426)
}

function rearBay(k:Zone,side:Front){
  const {depth,width,top,bottom}=rearDoor,u=side.len/2
  side.box(k.stone,u,(top+bottom)/2,depth/2,width,top-bottom,depth,'#aeafa5',2.175)
  side.box(k.g,u,1.51,.007,2.934,2.992,.098,'#363f43')
  side.face(k.g,u,.218,.109,2.583,.39,frame)
  for(const s of [-1,1]){
    const x=u+s*.626
    labGlass(side,k,x,1.679,.097,1.214,2.564,true,'#96a4a3')
    for(const y of [.41,2.253,2.924])side.box(k.finish,x,y,.142,1.257,.107,.097,'#acb2ad')
    side.box(k.finish,u+s*.041,1.437,.168,.077,2.256,.048,grout)
    side.box(k.steel,u+s*.204,1.204,.247,.047,.652,.062,'#c7bfb1')
    // Low white lines frame the two separate cycle bays.
    for(const a of [2.698,4.768])side.box(k.finish,u+s*a,.029,1.687,.063,.015,2.498,'#e7e1ce')
    side.box(k.finish,u+s*3.733,.029,2.904,2.128,.015,.073,'#e7e1ce')
    side.box(k.steel,u+s*1.774,1.427,.089,.068,2.824,.103,'#999c95')
    side.line(k.finish,[u+s*1.774,2.727,.137],[u+s*1.774,bottom,1.238],.037,'#8c948f',6)
  }
  side.box(k.bright,u,bottom-.029,1.236,1.391,.033,.137,'#efeadb')
  side.box(k.finish,u-1.747,1.338,.187,.194,.291,.114,frame)
  side.face(k.bright,u-1.747,1.406,.245,.074,.031,'#7cd891')
}

function rooftop(k:Zone){
  k.stone.floor(civilTechOutline,civilRoof-.022,'#797e7e',6)
  f.box(k.steel,13.147,civilRoof-.015,-6.611,24.632,.116,11.625,'#698090')
  for(let i=0;i<43;i++)f.box(k.finish,1.096+i*.573,civilRoof+.063,-6.61,.041,.073,11.646,'#899da4')
  for(const [a,b,c,d] of penthouses){
    const u=(a+b)*.5,y=civilRoof+plantHeight,d0=(c+d)*.5
    f.box(k.wall,u,y-plantHeight/2-.05,d0,b-a,plantHeight+.1,d-c,'#d3cfc2',2.91)
    f.box(k.stone,u,y-.056,d0,b-a+.316,.133,d-c+.293,'#b4b3a9',2.426)
    f.face(k.steel,u,y-1.476,d+.026,b-a-.989,1.951,frame)
    for(let j=0;j<15;j++)f.face(k.finish,u,y-.611-.126*j,d+.044,b-a-.984,.072,'#898e89')
    for(let j=0;j<3;j++)f.box(k.finish,u+(j-1)*1.528,y-1.498,d+.062,.057,1.933,.106,grout)
    for(let j=0;j<2;j++){
      const [x,,z]=f.at(u+(j-.5)*1.355,0,d0)
      k.steel.pole(x,y,z,.319,.319,.417,'#c9c8bc',10)
      k.g.pole(x,y+.285,z,.287,.287,.146,frame,10)
      k.steel.pole(x,y+.413,z,.37,.05,.218,'#d1cec1',10)
    }
  }
}

export function civilTechBuilding(kit:ShopKit){
  kit.zone(f,k=>{
    levelWork(k,civilBase,()=>{
      sides.forEach((s,i)=>facade(k,s,i))
      rooftop(k)
      civilTechEntry(k,f)
      rearBay(k,sides[2])
    })
  },83)
}
