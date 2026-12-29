import {PI} from '../../math'
import {RoomKit,loc,teak,brass,ink,pale} from '../library/libraryKit'

const walnut='#673b27',gilt='#d4ac65',stone='#dedbd2'
export function signalHall(k:RoomKit,h:number){
  k.box(0,.003,1.97,14.62,.009,3.49,stone)
  for(const s of [-1,1]){
    k.box(s*2.14,.012,1.951,.109,.009,3.48,walnut)
    k.box(s*2.27,.012,1.951,.042,.009,3.48,walnut)
    k.box(0,.012,1.95+s*1.623,4.28,.009,.079,walnut)
    k.box(s*1.817,h-.082,1.963,.15,.163,3.47,ink)
    k.light(s*1.817,h-.172,1.963,.081,.025,3.458,'#caebff')
    const u=2.317*s
    k.oak.box(u,1.658,-3.661,.681,3.271,.117,'#efdfcb',0,2.2)
    for(let i=0;i<6;i++)k.box(u+(i-2.5)*.101,1.652,3.597,.01,3.2,.022,'#a3724f')
    for(const y of [.179,3.143])k.light(u,y,3.568,.67,.043,.043)
    k.box(u,1.758,3.536,.487,1.234,.07,walnut)
    for(let i=0;i<4;i++)k.print(u,2.172-i*.28,3.492,.34,.286,(s<0?'信息电子':'求是创新')[i],'#ffdf8e',walnut)
    for(let i=0;i<4;i++){
      const x=s*(1.751+i*.932)
      k.oak.box(x,1.691,-.237,.922,3.263,.058,'#e7c695',0,2.18)
      k.box(x,1.684,.269,.858,1.186,.029,walnut)
      k.print(x,1.684,.295,.831,.706,['信','息','电','子'][s>0?3-i:i],pale,ink,PI)
      k.light(x,3.24,.292,.92,.053,.071)
      k.light(x,.167,.292,.92,.041,.046)
    }
    k.print(s*5.822,1.693,.323,2.698,.48,'出 口   ·   求是北路',pale,ink,PI)
  }
  for(const d of [.322,1.95,3.552]){
    k.box(0,h-.088,d,3.612,.158,.119,ink)
    k.light(0,h-.174,d,3.56,.024,.074,'#def4ff')
  }
  for(let i=0;i<5;i++)k.box(0,.013,.758+i*.594,2.14,.011,.418,'#9b8574')
}

// A stepped octagonal cornice with a ring of stylised baoxiang flowers.
// The lower frame and balcony surround the actual opening in the second floor.
const ring=[[-.966,1.1],[.966,1.1],[1.49,1.476],[1.49,2.404],[.966,2.78],[-.966,2.78],[-1.49,2.404],[-1.49,1.476]]
function rim(k:RoomKit,y:number,scale:number,r:number,tint:string){
  const pts=ring.map(([x,d])=>loc(x*scale,y,1.94+(d-1.94)*scale))
  for(let i=0;i<8;i++)k.bar(pts[i],pts[(i+1)%8],r,tint)
}
function flower(k:RoomKit,u:number,h:number,d:number,r:number){
  k.pole(u,h-.011,d,r,.036,'#687676',r,16)
  for(let j=0;j<8;j++){
    const a=j*PI/4,x=Math.sin(a),z=Math.cos(a)
    k.pole(u+x*r*.678,h-.028,d+z*r*.678,r*.217,.02,'#fbf7eb',r*.223,7)
    k.pole(u+x*r*.471,h-.041,d+z*r*.471,r*.185,.029,'#c8cec7',r*.25,8)
  }
  k.pole(u,h-.063,d,r*.311,.046,'#efcd6b',r*.311,12)
  k.pole(u,h-.082,d,r*.17,.043,'#853c29',r*.17,10)
}
export function opticsAtrium(k:RoomKit,level:number,h:number){
  if(level===1){
    k.box(0,.013,1.94,3.548,.02,2.336,stone)
    for(const t of [1,1.133])rim(k,.021,t,.018,walnut)
    for(let i=0;i<8;i++){
      const [u,d]=ring[i]
      k.pole(u,.023,d,.069,.008,brass)
    }
    return
  }
  if(level!==2)return
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const u=1.49*sx,d=1.94+.84*sz
    const a=loc(u,0,d),b=loc(u-.524*sx,0,d),c=loc(u,0,d-.376*sz)
    const top=sx*sz>0?[a,b,c]:[a,c,b]
    const [p,q,r]=top,lower=top.map(([x,,z])=>loc(x,-.215,-z))
    k.solid.quad(p,q,r,p,stone)
    k.solid.quad(lower[0],lower[2],lower[1],lower[0],stone)
    k.solid.quad(q,lower[1],lower[2],r,teak)
  }
  for(const [i,[x,z]] of ring.entries()){
    const [a,b]=ring[(i+1)%8],count=Math.ceil(Math.hypot(a-x,b-z)/.445)
    k.pole(x,1.072,z,.075,.107,walnut,.092,10)
    k.pole(x,1.179,z,.092,.052,walnut,.031,10)
    for(let j=0;j<count;j++){
      const u=x+(a-x)*j/count,d=z+(b-z)*j/count
      const dx=(a-x)/count,dz=(b-z)/count,iron='#72928b'
      k.pole(u,.0,d,j?.016:.051,1.075,j?iron:walnut)
      for(const y of [.21,.86]){
        const tip=loc(u+dx/2,y,d+dz/2)
        k.bar(loc(u,.538,d),tip,.018,iron)
        k.bar(tip,loc(u+dx,.538,d+dz),.018,iron)
      }
      if(!j)k.pole(u,.972,d,.064,.087,gilt)
    }
  }
  rim(k,-.211,1.05,.086,walnut);rim(k,-.154,1.018,.037,gilt)
  for(const a of [.058,.229,.843,1.081])rim(k,a,1,a>1?.061:.037,a>1?teak:walnut)
  k.box(0,h-.043,1.935,4.787,.084,3.43,'#849596')
  for(const t of [1.566,1.466,1.355,1.213])rim(k,h-.119,t,.062,t>1.415?walnut:gilt)
  for(const s of [-1,1]){
    k.box(s*.738,h-.137,1.94,.123,.132,2.44,'#dbd8ca')
    k.box(0,h-.137,1.94+s*.618,3.62,.132,.116,'#dbd8ca')
    flower(k,s*1.283,h-.145,1.94,.42)
    flower(k,0,h-.145,1.94+s*.883,.182)
    for(const v of [-1,1])flower(k,s*1.047,h-.145,1.94+v*.832,.173)
  }
  k.light(0,h-.153,1.94,1.366,.032,1.143,'#fff2ce')
  k.pole(0,h-.684,1.94,.029,.517,brass)
  for(let i=0;i<6;i++){
    const a=i*PI/3,x=.382*Math.cos(a),z=1.94+.382*Math.sin(a)
    k.bar(loc(0,h-.664,1.94),loc(x,h-.57,z),.018,brass)
    k.pole(x,h-.564,z,.059,.131,pale,.107,9)
    k.light(x,h-.432,z,.126,.029,.126,'#fff6dd')
  }
  k.pole(0,h-.747,1.94,.154,.091,walnut,.181)
  k.pole(0,h-.819,1.94,.058,.074,gilt,.113)
  k.print(-4.971,1.719,.204,3.022,.66,'求 是 之 光',gilt,walnut,PI)
}
