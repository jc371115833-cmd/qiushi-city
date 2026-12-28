import * as T from 'three'
import {type Batch,type Geo,canvasMap,tileTexture,flatMat,textPlate} from '../core/mesh'
import {sin,cos,PI} from '../../math'
import {ethnic,startBay,bay,opening,door,posts} from '../../world/dining/ethnic'
import type {Surfaces} from '../core/surfaces'

const enamel='#156679',trim='#227283',white='#fffbec'
const half=bay/2,spring=2.043,radius=1.341,eave=3.638,z=1.043

// Clip each diagonal at the circular opening. Keeping the grille in open
// space casts a real shadow and permits views through it from upstairs.
function grille(g:Geo,x:number){
  const tube=(u:number,h:number,v:number,k:number,r:number,col:string,d=z)=>
    g.rod([x+u,h,d],[x+v,k,d],r,r,col,5,false)
  for(let j=0;j<26;j++){
    const a=PI*j/26,b=PI*(j+1)/26
    tube(cos(a)*radius,spring+sin(a)*radius,cos(b)*radius,spring+sin(b)*radius,.029,enamel)
  }
  for(const sign of [-1,1]){
    tube(sign*half,spring,sign*radius,spring,.025,enamel)
    const slope=1.12,h=eave-spring
    for(let i=-6;i<12;i++){
      const b=i*.404
      const l=Math.max(-half,-b/slope),r=Math.min(half,(h-b)/slope)
      if(l>=r)continue
      const segment=(l:number,r:number)=>{
        if(r>l+.002)tube(sign*l,spring+slope*l+b,sign*r,spring+slope*r+b,.0124,trim,z+sign*.0085)
      }
      const a=1+slope*slope,q=a*radius*radius-b*b
      if(q<=0)segment(l,r)
      else{
        const centre=-slope*b/a,cut=Math.sqrt(q)/a
        segment(l,Math.min(r,centre-cut));segment(Math.max(l,centre+cut),r)
      }
    }
  }
}

function frieze(){
  const map=tileTexture(canvasMap(256,256,c=>{
    c.fillStyle='#fbf8eb';c.fillRect(0,0,256,256)
    const pattern=(dx:number,dy:number,color:string,w:number)=>{
      c.save();c.translate(128+dx,128+dy)
      c.strokeStyle=color;c.lineWidth=w;c.lineJoin='round';c.beginPath()
      for(let i=0;i<4;i++){
        c.moveTo(0,0);c.lineTo(128,0);c.moveTo(128,39)
        c.lineTo(94,39);c.bezierCurveTo(83,77,77,83,39,94)
        c.lineTo(39,128)
        c.moveTo(0,77);c.quadraticCurveTo(61,70,77,0)
        c.moveTo(87,128);c.lineTo(87,112);c.lineTo(112,87);c.lineTo(128,87)
        c.rotate(PI/2)
      }
      c.stroke();c.restore()
    }
    pattern(-3,4,'#aca18e',11)
    pattern(1,-1,'#fffdf3',10)
  }))
  return flatMat({map})
}
function doorLeaves(root:T.Group,g:Geo,panes:Geo){
  // Swing both leaves outward, leaving the central route open.
  for(const sign of [-1,1]){
    const x=door+sign*opening
    for(const d of [-.11,.982]){
      g.box(x,1.378,d,.064,2.392,.043,'#433b2f')
      g.box(x+sign*.033,1.379,d,.012,2.392,.042,'#bd9864')
    }
    for(const h of [.217,2.552])g.box(x,h,.433,.076,.084,1.136,'#ba9554')
    panes.box(x,1.382,.428,.013,2.305,1.091,'#b7c7c7')
    for(const s of [-1,1]){
      g.box(x+s*.056,1.168,.867,.025,.692,.046,'#cfb899')
      for(const h of [.874,1.462])g.box(x+s*.027,h,.867,.063,.019,.025,'#726454')
      const strip=textPlate('民 族 餐 厅',1.083,.179,{bg:'#173680',color:'#f0f5f5',font:'KaiTi,serif',width:252})
      strip.position.set(x+s*.022,1.304,.434);strip.rotation.y=s*PI/2;root.add(strip)
    }
  }
  const plate=textPlate('民族餐厅',.666,.292,{color:'#fffdf7',bg:'#203357',width:225})
  plate.position.set(door-1.514,1.745,.041);root.add(plate)
  g.box(door-1.514,1.754,.016,.702,.329,.034,'#c2c4c2')
  for(let j=0;j<2;j++){
    g.box(door,.041+j*.069,.496,3.204-j*.128,.079,1.482-j*.368,j?'#b6ada1':'#8b8174')
    g.box(door,.079+j*.069,1.197-j*.191,3.204-j*.128,.016,.046,'#c5bfb6')
  }
  g.box(door,2.718,-.121,2.395,.217,.259,white)
  for(const u of [-1,1])g.box(door+u*(opening+.054),1.391,-.145,.108,2.609,.331,'#ece6d9')
}

export function ethnicArcade(root:T.Group,b:Batch,near:Batch,s:Surfaces,glass:T.Material){
  const g=b.get(s.trim),fine=near.get(s.metal),lit=near.get(s.lit)
  g.box(door,3.983,.498,5*bay+.365,.729,1.667,'#e7dfc7')
  g.box(door,3.628,.509,5*bay+.365,.067,1.677,'#ded4b8')
  const tiles=near.get(frieze())
  const a=startBay-.094,r=ethnic.w-.072
  tiles.quad([a,3.704,1.345],[r,3.704,1.345],[r,4.325,1.345],[a,4.325,1.345],white,[0,0,53,2])
  for(const y of [3.68,4.34]){
    g.box(door,y,1.364,5*bay+.354,.081,.108,white)
    g.box(door,y+.046,1.358,5*bay+.36,.034,.138,'#c9c2ac')
  }
  for(const u of posts){
    g.pole(u,-.057,z,.099,.092,3.703,enamel,12)
    g.pole(u,.003,z,.115,.108,.065,'#475858',12)
  }
  for(let j=-2;j<=2;j++){
    const u=door+j*bay
    grille(fine,u)
    g.pole(u,eave-.088,.536,.105,.107,.047,'#685d4c',10)
    lit.pole(u,eave-.099,.536,.077,.071,.021,'#fffbdb',10)
    if(!j)continue
    fine.pole(u,3.038,.008,.072,.071,.114,'#292827',10)
    fine.box(u,3.082,.058,.174,.186,.097,'#9e9b89')
    fine.ellipsoid(u,3.021,.112,.087,.082,.072,'#27282a',8,5)
  }
  doorLeaves(root,fine,near.get(glass))
  const pipeX=startBay+.279
  g.pole(pipeX,.015,.109,.056,.056,7.299,'#d6cdb4',9)
  for(let j=0;j<4;j++)fine.pole(pipeX,.332+j*1.866,.109,.071,.071,.07,'#aa9e87',9)
  g.box(pipeX,.044,.214,.555,.118,.48,'#837c6e')
  for(const x of [door+5.188,door-4.828]){
    fine.box(x,.057,1.432,.492,.036,.323,'#494d48')
    for(let j=-4;j<=4;j++)fine.box(x+.048*j,.078,1.432,.02,.026,.273,'#7f8377')
  }
}
