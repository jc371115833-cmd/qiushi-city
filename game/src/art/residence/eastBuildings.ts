import {eastBikes,dormBays,dormLot,roofFrames,nineGreen} from '../../world/buildings/eastDorms'
import type {Dorm} from '../../world/buildings/dormRoutes'
import type {Front} from '../core/front'
import {canvasMap,tileTexture,flatMat} from '../core/mesh'
import {rng} from '../../math'
import {type Zone,windowPane,aircon} from '../retail/shopfront'
import {suiteWall} from './eastSuites'

const bone='#efeadd',chalk='#e8e6dd',slate='#6c7171',pine='#25413d'

// Staggered terracotta facing strips. Keep the mortar in the same
// weathered palette so the joint pattern recedes across the courtyard.
export function facingBrick(){
  const r=rng(910)
  return flatMat({map:tileTexture(canvasMap(512,512,c=>{
    c.fillStyle='#bdb7ab';c.fillRect(0,0,512,512)
    for(let row=0;row<32;row++)for(let i=-1;i<12;i++){
      const u=(i+(row%2)*.5)*512/12,v=16*row
      const k=202+Math.round(r()*49)
      c.fillStyle=`rgb(${k},${k-3},${k-6})`
      c.fillRect(u+.86,v+.91,512/12-1.76,14.727)
      c.fillStyle='#67564936';c.fillRect(u+.86,v+14.217,512/12-1.756,1.124)
      c.fillStyle='#fff2dc68';c.fillRect(u+1.011,v+1.132,512/12-1.98,1.282)
      for(let a=0;a<18;a++){
        c.fillStyle=a%3?'#6a554913':'#ffe6cc21'
        c.fillRect(u+1+r()*36,v+2+r()*11,1+r()*4,1.28)
      }
    }
  }))})
}

function nineHedges(k:Zone,f:Front){
  for(const [a,b] of nineGreen){
    const m=(a+b)/2
    f.box(k.stone,m,.094,1.271,b-a,.264,1.133,'#a29b8c',1.693)
    f.box(k.green,m,.484,1.311,b-a-.121,.517,.881,'#507543',1.626)
    const count=Math.round((b-a)/.984)
    for(let i=0;i<count;i++){
      const u=a+(i+.5)*(b-a)/count,[x,,z]=f.at(u,0,1.253+k.random()*.117)
      k.green.ellipsoid(x,.602,z,.635,.204+.153*k.random(),.513,i%3?'#668645':'#557638',6,3)
    }
  }
}

function eleven(k:Zone,f:Front,d:Dorm,index:number){
  const m=f.len/2,h=d.wall,step=(h-.428)/d.floors
  const end=[6,8].includes(index),transverse=Math.abs(f.nx)<.25
  const side=end?1.547:transverse?1.296:1.063
  const n=end?2:Math.round((f.len-side)/3.834),pitch=(f.len-side)/n
  const {g,finish,little}=k
  f.face(k.stucco,m,h*.5,0,f.len,h,'#e2bf9e',3.054)
  f.box(k.stone,m,.061,.029,f.len+.029,.867,.117,'#a39889',2.27)
  f.box(g,m,h-.207,.093,f.len+.294,.427,.264,chalk)
  for(let j=1;j<=d.floors;j++){
    const v=j*step+.103
    f.box(k.stucco,m,v,.038,f.len+.196,.921,.135,chalk,2.979)
    f.face(finish,m,v-.475,.114,f.len+.19,.051,'#ad9c8c')
  }
  for(let i=0;i<n;i++){
    const u=m+(i+.5-n*.5)*(end?3.517:pitch)
    const w=end?1.307:transverse?1.679:1.992
    const near=index===d.face&&Math.abs(u-f.len*d.t)<d.breadth*.5+1.215
    const side=i%2?1:-1
    for(let j=near?1:0;j<d.floors;j++){
      const base=j*step,y=base+1.832
      f.face(g,u,y,.061,w+.191,2.009,'#765f50')
      f.face(g,u,y,.078,w+.107,1.948,pine)
      windowPane(f,k,u,y,.092,w,1.846,(i+3*j)%7<3)
      f.face(g,u,y+.493,.114,w+.034,.057,pine)
      f.face(finish,u-.141*w,y-.22,.121,.054,1.46,pine)
      if(!end)f.face(finish,u+.236*w,y-.224,.121,.042,1.461,pine)
      if(!j){
        for(let l=-4;l<=4;l++)f.face(little,u+l*w/9,y,.197,.027,1.948,pine)
        for(const a of [-1,1])f.face(finish,u,y+a*.551,.206,w,.045,pine)
      }
      if(end||!j||near&&j===1)continue
      const x=u+(i%3===1?w*.584*side:-.488)
      aircon(f,k,x,base+.427,.343,.929)
      f.line(little,[x+.387,base+.436,.331],[x+.543,base+.841,.132],.03,'#dfd8cb',4)
      f.face(little,u,y-.982,.212,w+.106,.043,'#858379')
    }
    if(!end&&!near&&i%3===1){
      const x=u+pitch*.438
      f.box(finish,x,h*.493,.157,.087,h-.419,.085,'#afa79e')
      for(let j=0;j<d.floors;j++)f.face(little,x,j*step+.883,.201,.149,.067,'#686663')
    }
  }
}

// Small stepped ledges and the blank flank of the recessed western wing
// distinguish 9 from the regularly spaced bays on 10.
function stairWindow(k:Zone,f:Front,u:number,y:number,w:number){
  f.face(k.g,u,y,.046,w+.213,1.972,'#544338')
  f.face(k.g,u,y,.057,w+.108,1.921,pine)
  windowPane(f,k,u,y,.073,w,1.807,k.random()>.714)
  f.face(k.finish,u,y+.417,.111,w,.061,pine)
  f.face(k.finish,u,y-.239,.116,.053,1.321,pine)
}

export function eastWall(k:Zone,f:Front,d:Dorm,index:number){
  if(d.no===11){eleven(k,f,d,index);return}
  const m=f.len/2,h=d.wall,step=(h-.428)/d.floors
  const nine=d.no===9,clay=nine?'#d9a99a':'#bf887b'
  if(nine&&index===d.face)nineHedges(k,f)
  if(suiteWall(k,f,d,index,clay))return
  const yard=f.nx>.8,shoulder=nine&&index===0,east=f.nz>.8
  const {g,finish}=k
  f.face(k.brick,m,h*.5,0,f.len,h,clay,2.172)
  f.box(k.stone,m,.034,.062,f.len+.143,.798,.157,'#8e8175',2.761)
  for(let j=0;j<d.floors;j++){
    const base=j*step+.341,y=base+1.559
    f.face(g,m,base,.023,f.len,.176,bone)
    if(shoulder){
      const u=f.len-1.702
      stairWindow(k,f,u,y,1.013)
      f.box(g,u,base-.038,.397,1.805,.158,.859,chalk)
      f.box(finish,u,base+.331,.779,1.768,.048,.061,pine)
      for(const s of [-1,1])f.box(finish,u+.852*s,base+.158,.762,.038,.364,.053,pine)
      continue
    }
    if(!yard){
      const count=east?(nine?5:3):2,spacing=east?(nine?4.364:3.419):3.417
      for(let i=0;i<count;i++)stairWindow(k,f,m+(i+.5-count/2)*spacing,y,east?1.584:1.286)
      if(nine&&east&&j){
        const width=f.len-5.72,mid=m-.731
        f.box(g,mid,base-.061,.534,width,.191,1.312,bone)
        f.box(g,mid,base+.922,1.096,width,.078,.093,pine)
        for(let i=0;i<18;i++){
          f.face(finish,mid+width*(i/17-.5),base+.517,1.091,.048,.918,pine)
        }
      }
      continue
    }
    const n=nine?24:22,pitch=(f.len-.793)/n
    for(let i=0;i<n;i++){
      const u=.396+pitch*(i+.5),tower=i%7===3||i===n-3
      const door=index===d.face&&Math.abs(u-f.len*d.t)<d.breadth*.5+1.256
      if(!j&&door)continue
      if(tower){
        f.face(k.stucco,u,base+step*.5,.037,pitch*.94,step,chalk,2.17)
        for(const s of [-1,1]){
          f.face(g,u+s*.469,y,.079,.759,2.417,pine)
          windowPane(f,k,u+s*.469,y,.092,.674,2.298,j%3!==1)
        }
      }else{
        stairWindow(k,f,u,y,2.046)
        if(j&&(!door||j>1)&&i%4!==2)aircon(f,k,u+.864,base+.294,.283,.839)
      }
    }
  }
  if(yard||east)for(let i=0;i<Math.round(f.len/10);i++){
    const u=1.261+i*10.491
    if(u>f.len-.363||index===d.face&&Math.abs(u-f.len*d.t)<d.breadth/2+.491)continue
    f.box(finish,u,h*.489,.168,.119,h-.434,.143,'#dbd5c8')
  }
}

// Raised perimeter beams above an open light well. On 10 the outside
// edge slopes down into a shallow, grey hipped roof.
export function eastRoof(k:Zone,d:Dorm,fs:Front[]){
  const h=d.wall,g=k.g
  if(d.no===11){
    const f=fs[7],m=f.len*.48
    f.box(k.stucco,m,h+1.06,-7.183,4.349,2.173,4.027,chalk,2.5)
    f.box(g,m,h+2.21,-7.183,4.773,.178,4.448,'#adaba4')
    f.box(g,m+2.181,h+.973,-7.061,.041,1.928,1.031,'#6b7473')
    return
  }
  const nine=d.no===9,f=fs[nine?1:3]
  for(const {u,w,d:depth} of roofFrames(d.no,f.len)){
    const z=nine?-6.111:-8.039,top=h+(nine?1.671:1.494)
    const offset=nine?.844:2.233
    const points=[[-1,1],[1,1],[1,-1],[-1,-1]]
    const outer=points.map(([x,v])=>f.at(u+x*w/2,h+.396,z+v*depth/2))
    const inner=points.map(([x,v])=>f.at(u+x*(w/2-offset),top,z+v*(depth/2-offset)))
    const low=points.map(([x,v])=>f.at(u+x*(w/2-offset),h+.046,z+v*(depth/2-offset)))
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      if(!nine)g.quad(outer[i],outer[j],inner[j],inner[i],'#746963')
      g.quad(low[j],low[i],inner[i],inner[j],nine?'#958679':'#584f4b')
    }
    for(const s of [-1,1]){
      const front=z+s*depth/2
      if(nine){
        const n=Math.ceil(w/4.478)
        for(let i=0;i<=n;i++){
          f.box(k.brick,u+(i/n-.5)*(w-.444),h+.794,front,.415,1.644,.511,'#bb907e',2.21)
        }
        f.box(g,u,top-.101,front,w+.133,.237,.638,bone)
        f.box(g,u+s*(w-.314)/2,top-.102,z,.507,.236,depth+.128,bone)
        f.box(g,u,top-.266,front,w,.093,.559,'#9a8a78')
      }else{
        f.box(g,u,h+.241,front,w+.104,.487,.168,slate)
        f.box(g,u+s*w/2,h+.241,z,.177,.488,depth,slate)
        f.box(g,u,top,z+s*(depth/2-offset),w-offset*2+.096,.104,.116,'#c1baae')
        f.box(g,u+s*(w/2-offset),top,z,.116,.104,depth-offset*2+.096,'#c1baae')
      }
    }
    const center=f.at(u,h+.051,z)
    g.flat(center[0],center[1],center[2],w-offset*2,depth-offset*2,nine?'#8f8176':'#b7aa9a',f.yaw)
  }
  if(nine){
    // Small service heads along the opposite parapet. Bays between
    // them stay open. The exact service doors are not surveyed.
    const rear=fs[3]
    for(const [i,u] of [10.482,25.556,42.653,58.782,75.326].entries()){
      const w=i===4?6.673:4.946
      rear.box(k.brick,u,h+.877,-3.167,w,1.784,4.774,'#b88475',2.036)
      rear.box(g,u,h+1.817,-3.167,w+.228,.18,5.133,chalk)
      rear.box(g,u,h+1.907,-3.167,w-.074,.032,4.875,'#a99f92')
      rear.face(g,u,h+.858,-.741,1.388,1.677,slate)
      if(i<4)rear.box(g,u+1.219,h+.246,-7.966,4.521,.414,4.366,'#b4aba0')
    }
  }
  const end=fs[nine?2:0],width=end.len-3.227,half=end.len/2
  for(const s of [-1,1])for(const v of [-.428,-4.871]){
    end.box(g,half+s*(width-1.292)/2,h+.681,v,.37,1.347,.342,bone)
  }
  for(const v of [-.428,-4.871])end.box(g,half,h+1.261,v,width,.238,.274,bone)
  for(let x=1.437;x<end.len-1.263;x+=.825)end.box(g,x,h+1.474,-2.431,.184,.229,6.041,chalk)
}

export function eastParking(k:Zone){
  const f=dormLot,{g}=k
  for(const {u,d} of dormBays){
    for(const v of [u-1.398,u+1.398])g.stripe(f.pt(v,d-2.6),f.pt(v,d+2.6),.085,.065,chalk)
    g.stripe(f.pt(u-1.39,d-2.533),f.pt(u+1.39,d-2.533),.091,.072,chalk)
    for(const s of [-1,1]){
      const [x,z]=f.pt(u+s*.677,d-1.979)
      k.finish.box(x,.093,z,.158,.143,.642,'#353631')
      k.finish.box(x,.121,z,.169,.093,.294,'#e3b73b')
    }
  }
  for(const {x,z} of eastBikes){
    g.stripe([x-1.082,z-.486],[x+1.029,z-.486],.055,.066,chalk)
  }
}
