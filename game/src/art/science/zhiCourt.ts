import {Front} from '../core/front'
import {type ShopKit,type Zone,contact} from '../retail/shopfront'
import {labGlass} from '../teaching/labGlass'
import {zhiLandscape} from './zhiLandscape'
import {clayStoreys,gallery,sideWindows} from './zhiFacade'
import {
  type Extent,blocks,court,columns,coreBoxes,pierWidth,lower,story,topD,roof,
  deck,lip,ramps,run,lobbySteps,tread,landing,risers,roofCage,cageHeight,hatchHeight,hatches
} from '../../world/buildings/zhiCourt'

const f=new Front(court.a,court.b)
const cement='#c4c4ba',steel='#514f4b'
function faces([a,b,c,d]:Extent){
  const p=court.pt
  return [
    new Front(p(a,d),p(b,d)),new Front(p(b,d),p(b,c)),
    new Front(p(b,c),p(a,c)),new Front(p(a,c),p(a,d))
  ]
}
function mass(k:Zone,[a,b,c,d]:Extent,y:number,h:number,color:string){
  f.box(k.stucco,(a+b)/2,y+h/2,(c+d)/2,b-a,h,d-c,color,2.482)
}
function badge(k:Zone,end:Front){
  const u=.943,y=lower+.592
  k.g.rod(end.at(u,y,.111),end.at(u,y,.152),.457,.457,'#ecede9',20)
  k.g.rod(end.at(u,y,.151),end.at(u,y,.174),.41,.41,'#3b4970',20)
  end.panel(k.signs,u,y,.19,.878,.945,'D',{font:'Georgia, serif',width:128})
}
function stair(k:Zone,s:typeof lobbySteps[number]){
  const face=s.side?new Front(court.pt(0,s.b),court.pt(0,s.a)):new Front(court.pt(s.a,0),court.pt(s.b,0))
  const w=face.len
  for(let j=0;j<risers;j++){
    const d=s.edge-j*tread,y=landing*(j+1)/risers
    face.box(k.stucco,w/2,y*.5-.045,(d+s.wall)/2,w,y+.09,d-s.wall,'#c7c6bc',1.875)
    face.box(k.finish,w/2,y-.028,d,w,.049,.067,'#92948e')
  }
}

function platform(k:Zone){
  const incline=(a:number,b:number,start:number,end:number)=>{
    const high=(v:number)=>f.at(v,landing,start),low=(v:number)=>f.at(v,.036,end)
    const [l,r]=start<end?[a,b]:[b,a]
    k.stone.quad(low(l),low(r),high(r),high(l),'#c4c4bc',[0,0,(b-a)/2,Math.abs(end-start)/2])
    k.stone.tri(low(l),high(l),f.at(l,.003,start),cement)
    k.stone.tri(f.at(r,.003,start),high(r),low(r),cement)
  }
  incline(deck.a,deck.b,deck.wall,deck.rear)
  let cursor=deck.a
  for(const [a,b] of ramps){
    stair(k,{...lobbySteps[0],a:cursor,b:a})
    mass(k,[a,b,deck.wall,lip],-.046,landing+.046,'#c5c3ba')
    incline(a,b,lip,lip+run)
    cursor=b
  }
  stair(k,{...lobbySteps[0],a:cursor})
  stair(k,lobbySteps[1])
}

function lobby(k:Zone,face:Front,plaque:boolean){
  const w=face.len,m=w/2,h=lower-.363
  face.face(k.g,m,h/2,.041,w-.108,h,'#343d40')
  const bays=12,l=w/bays
  for(let i=0;i<bays;i++){
    const u=(i+.5)*l,door=i===5||i===6
    labGlass(face,k,u,2.039,.069,l-.078,2.979,true,'#929fa3')
    labGlass(face,k,u,5.16,.064,l-.077,2.806,true,'#98a4ac')
    if(door){
      const v=m+(i===5?-.229:.229)
      face.box(k.metal,v,1.704,.206,.066,1.111,.059,'#c0b8a3')
      for(const y of [1.239,2.179])face.box(k.metal,v,y,.16,.053,.054,.158,'#a8a391')
    }
    face.box(k.finish,i*l,h*.5,.118,.071,h,.107,steel)
    face.face(k.finish,u,1.934,.147,l-.034,.041,'#b6c3c3')
  }
  face.box(k.g,m,3.56,.215,w-.164,.396,.514,steel)
  face.box(k.bright,m,3.361,.382,w-.712,.028,.053,'#fce6b7')
  if(plaque){
    face.box(k.metal,m,4.297,.145,5.426,.948,.137,'#414748')
    face.panel(k.signs,m,4.302,.223,5.265,.881,'智 泉 大 楼',
      {color:'#f4f4ec',sub:'ZHIQUAN  BUILDING',width:576})
  }
}

function support(k:Zone){
  for(const [i,box] of coreBoxes.entries()){
    const sides=faces(box)
    mass(k,box,-.12,lower+.12,i===6?'#813f32':'#999b94')
    if(i<=1)lobby(k,sides[i],i===1)
    if(i===6){
      for(const j of [0,1,3])clayStoreys(k,sides[j],false)
    }else if(i===5)clayStoreys(k,sides[1],false)
    for(const [j,face] of sides.entries()){
      if(i===6||i<2&&i===j||i===5&&j===1)continue
      const m=face.len/2,n=Math.max(1,Math.round(face.len/3.33)),bay=face.len/n
      face.face(k.g,m,3.37,.034,face.len,5.724,'#4d5050')
      for(let l=0;l<n;l++){
        const x=(l+.5)*bay
        labGlass(face,k,x,1.924,.052,bay-.229,2.581,false,'#a2a4a4')
        labGlass(face,k,x,4.898,.052,bay-.226,2.338,false,'#c0c6c4')
        face.box(k.g,x+bay*.5-.016,3.301,.08,.121,5.657,.218,'#898b85')
      }
    }
  }
  platform(k)
  for(const [u,d] of columns){
    const a=pierWidth
    f.box(k.stucco,u,lower/2-.073,d,a,lower+.151,a,'#c5c4b9',2.623)
    f.box(k.stone,u,.137,d,a+.056,.321,a+.056,'#827d71',1.52)
    f.box(k.g,u,lower-.162,d,a+.203,.372,a+.203,'#adaa9f')
    contact(f,k,u,.022,d,2.221,2.221)
    for(let j=0;j<3;j++)f.face(k.finish,u,1.033+1.79*j,d+a/2+.004,a,.019,'#99978f')
  }
}

function upper(k:Zone){
  const {west,lift,turn,left,right,annex}=blocks
  const mid=lower+2*story
  for(const box of [west,lift,turn,left,right]){
    for(let i=0;i<3;i++)mass(k,box,lower+i*story,.531,cement)
    if(box!==right){
      const [a,b,c,d]=box
      f.box(k.g,(a+b)/2,roof-.026,(c+d)/2,b-a-.295,.079,d-c-.294,'#757776')
    }
  }
  const depth=2.486
  const [a,b,c]=west
  mass(k,[a,b,c,-depth],lower+.1,2*story,cement)
  mass(k,turn,lower+.1,2*story,cement)
  mass(k,lift,lower+.1,2*story,cement)
  mass(k,[left[0],-depth,-depth,left[3]],lower+.1,2*story,cement)
  mass(k,[right[0]+depth,right[1],right[2],right[3]-depth],lower+.1,2*story,cement)
  mass(k,right,mid+.422,topD-mid-.422,'#985642')
  // Wrap the balcony around the exposed end of block D, leaving a
  // sightline down both long sides of the same corridor.
  const east=faces(right),south=faces(left),rear=faces(west)
  gallery(k,f,depth)
  gallery(k,south[1],depth)
  gallery(k,east[0],depth)
  gallery(k,new Front(court.pt(court.w,0),court.pt(court.w,right[3])),depth)
  badge(k,east[0])
  for(const face of east)clayStoreys(k,face,true)
  for(const face of [east[1],east[2],south[3],rear[2],rear[3],...faces(turn).slice(0,2)])
    sideWindows(k,face,lower,2)
  sideWindows(k,new Front(court.pt(left[0],left[3]),court.pt(-depth,left[3])),lower,2)
  const [l,r,t,z]=annex
  mass(k,annex,-.13,roof+.131,'#c7bfb2')
  f.box(k.g,(l+r)/2,roof-.03,(t+z)/2,r-l-.415,.087,z-t-.433,'#636764')
  for(const a of faces(annex))sideWindows(k,a,-.371,4,'#b6c1c6')
}

// The exposed steel screen on the low bridge is visible from the
// opposite end of the court. Its frame encloses a smaller plant room.
function rooftop(k:Zone){
  const [l,r,a,b]=roofCage,m=(l+r)/2,t=(a+b)/2
  const frame='#565c5c',slat='#969c99'
  mass(k,[l+1.337,r-1.337,a+1.516,b-1.516],roof,2.841,'#929690')
  for(const wall of faces(roofCage)){
    const w=wall.len
    for(let i=0;i<7;i++){
      wall.box(k.steel,w*i/7,roof+cageHeight/2,0,.094,cageHeight,.107,frame)
      wall.face(k.clear,w*(i+.5)/7,roof+cageHeight/2,0,w/7-.087,cageHeight,'#adb6b4')
    }
    for(const y of [.078,2.781,cageHeight-.073])wall.box(k.steel,w/2,roof+y,0,w,.154,.14,frame)
    wall.line(k.metal,[0,roof+.154,-.134],[w,roof+cageHeight-.137,-.135],.055,frame,4)
  }
  f.box(k.g,m,roof+cageHeight-.066,t,r-l,.126,b-a,slat)
  for(let i=0;i<12;i++)f.box(k.finish,l+.26+i*.727,roof+cageHeight+.015,t,.052,.037,b-a,frame)

  const [x,z,c,d]=blocks.right
  f.box(k.stone,(x+z)/2,topD-.018,(c+d)/2,z-x-.42,.067,d-c-.443,'#727572',4.364)
  for(const face of faces(blocks.right))face.box(k.stone,face.len/2,topD+.092,-.113,face.len,.284,.226,'#969893',1.994)
  for(const {area,y} of hatches){
    const [a,b,c,d]=area,m=(a+b)/2
    mass(k,area,y-.04,hatchHeight,'#adaea8')
    f.box(k.stone,m,y+hatchHeight-.067,(c+d)/2,b-a+.449,.135,d-c+.447,'#93948b',2.434)
    f.face(k.steel,m,y+1.31,d+.096,b-a-.752,1.922,'#3b4141')
    for(let i=0;i<15;i++)f.face(k.finish,m,y+.458+i*.127,d+.122,b-a-.753,.068,slat)
    f.box(k.steel,m,y+1.338,d+.128,.129,1.966,.083,frame)
  }
  // The balustrade on the bridge follows the same line as the lower two.
  const n=36
  f.face(k.clear,court.w/2,roof+.424,.005,court.w,.797,'#a0afae')
  for(let i=0;i<=n;i++)f.box(k.finish,court.w*i/n,roof+.422,0,.047,.827,.054,frame)
  f.box(k.g,court.w/2,roof+.833,0,court.w,.062,.067,frame)
}

export function zhiCourt(kit:ShopKit){
  kit.zone(new Front(court.pt(-60,18),court.pt(72,18)),k=>{
    support(k)
    upper(k)
    rooftop(k)
    zhiLandscape(k,f)
  },124)
}
