import {drawingContext} from '../../../platform/drawing'
import {random} from './campus'
import {grove,type Specimen} from './grove'

const W=720,H=522,ink='#244c40',rust='#9c472d'
const serif='KaiTi, STKaiti, serif'
type Ctx=CanvasRenderingContext2D

// A leaf is drawn once at print resolution. The game reveals that same
// drawing with a wax pencil. Only points inside the outline count.
function silhouette(t:Specimen){
  const path=new Path2D()
  if(t.id==='camphor'){
    path.moveTo(257,418)
    path.bezierCurveTo(178,285,240,157,389,113)
    path.bezierCurveTo(472,89,510,104,566,52)
    path.bezierCurveTo(519,127,547,158,516,236)
    path.bezierCurveTo(466,367,357,440,257,418)
  }else{
    // The two lateral tips and the central tip stay distinct. Subdivide
    // each curved edge to draw the fine teeth on a Chinese sweet gum.
    let a=[360,420]
    path.moveTo(a[0],a[1])
    const side=(u:number,v:number,x:number,y:number,n:number)=>{
      const curve=(s:number)=>[a[0]*(1-s)**2+2*u*(1-s)*s+x*s*s,a[1]*(1-s)**2+2*v*(1-s)*s+y*s*s]
      for(let i=0;i<n;i++){
        const p=curve(i/n),q=curve((i+1)/n),r=curve((i+.62)/n)
        path.lineTo(r[0]-(q[1]-p[1])*.26,r[1]+(q[0]-p[0])*.26)
        path.lineTo(q[0],q[1])
      }
      a=[x,y]
    }
    side(461,454,524,350,18);side(551,303,653,209,15)
    side(542,206,447,230,18);side(442,143,361,27,18)
    side(279,148,273,230,19);side(166,196,68,205,16)
    side(146,292,190,358,15);side(262,455,360,420,18)
  }
  path.closePath()
  return path
}

function paper(c:Ctx,w:number,h:number){
  c.fillStyle='#f2e9d1';c.fillRect(0,0,w,h)
  const rand=random(713)
  for(let j=0;j<w*h/40;j++){
    c.fillStyle=j%2?'#836a3d11':'#ffffff5a'
    c.fillRect(rand()*w,rand()*h,rand()*5,.84)
  }
  c.strokeStyle='#9b8d6950';c.lineWidth=1
  c.strokeRect(10.5,10.5,w-21,h-21)
}

function drawing(t:Specimen,path:Path2D,blank=false){
  const c=drawingContext(W,H)
  const camphor=t.id==='camphor'
  const primary=t.ink,dark=camphor?'#174d42':'#833d23',bright=camphor?'#9fae45':'#f1a139'
  const rand=random(camphor?87:51)
  paper(c,W,H)
  c.fillStyle='#66785f';c.font='bold 18px Georgia'
  c.fillText(camphor?'02':'01',36,48)
  for(let i=0;i<21;i++)c.fillRect(34+i*5,476,1,i%5?6:14)
  c.textAlign='right'
  c.font='italic 17px Georgia';c.fillText(t.latin,W-28,H-28)
  c.save();c.clip(path)
  const grad=c.createLinearGradient(125,90,426,422)
  grad.addColorStop(0,bright);grad.addColorStop(.49,primary);grad.addColorStop(1,dark)
  c.fillStyle=blank?'#ddd5b9':grad;c.fillRect(0,0,W,H)
  if(!blank){
    // Dry flecks and broken pressure marks on the paper.
    for(let j=0;j<17500;j++){
      const x=rand()*W,y=rand()*H
      c.fillStyle=j%4===0?'#efe6c5aa':j%2?'#f8f4d937':'#142e2a44'
      c.fillRect(x,y,rand()*4+.31,rand()*2+.65)
    }
  }
  c.strokeStyle=blank?'#bdb992':'#fff0bb'
  c.lineCap=c.lineJoin='round'
  function vein(x:number,y:number,u:number,v:number,a:number,b:number,width:number){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,a,b);c.lineWidth=width;c.stroke()
  }
  function fan(x:number,y:number,u:number,v:number,a:number,b:number,branches:number,r:number){
    const pos=(p:number)=>[x*(1-p)**2+2*p*(1-p)*u+p*p*a,y*(1-p)**2+2*p*(1-p)*v+p*p*b]
    vein(x,y,u,v,a,b,3.76)
    for(let i=1;i<=branches;i++)for(const side of [1,-1]){
      const f=(i-(side===1?.12:.46))/(branches+1)
      const [cx,cy]=pos(f),[tx,ty]=pos(f+.12)
      const k=r*(.33+.67*Math.sin(pi*f)**.72)/Math.hypot(tx-cx,ty-cy)
      const dx=(ty-cy)*k*side,dy=-(tx-cx)*k*side
      vein(cx,cy,tx+dx*.55,ty+dy*.55,2*tx-cx+dx,2*ty-cy+dy,1.67)
      if(!blank)for(let j=1;j<=4;j++){
        const d=j*.18,s=cx+(tx-cx+dx*.5)*d*2,h=cy+(ty-cy+dy*.5)*d*2
        vein(s,h,s+dx*.12,h+dy*.12,s+dx*.16+(tx-cx)*.63,h+dy*.16+(ty-cy)*.63,.76)
      }
    }
  }
  const pi=Math.PI
  if(camphor){
    // The first strong pair of lateral veins starts above the leaf base.
    fan(257,418,367,233,566,52,5,84)
    vein(275,391,204,202,464,97,3.64)
    vein(275,391,431,429,523,202,3.64)
  }else{
    fan(360,420,354,215,361,27,8,83)
    fan(360,420,221,249,68,205,6,75)
    fan(360,420,491,258,653,209,6,78)
  }
  c.restore()
  c.strokeStyle=blank?'#898764':dark;c.lineWidth=1.87;c.stroke(path)
  c.lineCap='round'
  if(camphor)vein(257,418,231,463,185,486,5.8)
  else vein(360,420,362,479,342,492,5.8)
  return c.canvas
}

export function leafSheet(t:Specimen){
  return drawing(t,silhouette(t))
}
export function albumSheet(){
  const c=drawingContext(1560,954)
  paper(c,1560,954)
  c.fillStyle=ink;c.font='bold 62px '+serif;c.fillText('月轮山 · 古树叶谱',59,96)
  c.fillStyle=rust;c.textAlign='right';c.font='bold 22px Georgia'
  c.fillText('ZHIJIANG     /     FIELD NOTES       01 — 02',1500,87)
  c.fillRect(58,123,1444,3)
  for(const [i,t] of grove.entries()){
    const x=45+i*751
    c.drawImage(leafSheet(t),x,144,W,H)
    c.textAlign='left';c.fillStyle=t.ink;c.font='bold 47px '+serif
    c.fillText(t.species,x+16,728)
    c.fillStyle=ink;c.font='bold 27px sans-serif';c.fillText(t.site,x+153,724)
    c.font='26px '+serif;c.fillText(t.feature,x+16,779,680)
    c.font='23px Georgia';c.fillText('No.  '+t.number,x+16,825)
  }
  c.fillStyle='#a28a62';c.fillRect(58,854,1444,1)
  c.textAlign='left';c.font='24px sans-serif'
  c.fillText('浙江大学之江校区　 /　 求是之城　 ·　 游戏插画',58,907)
  c.textAlign='right';c.fillText('纸上摹叶，树上留荫',1500,907)
  return c.canvas
}

// Track sparse samples of the actual silhouette. Repeating a stroke cannot
// raise its total. A fast swipe fills the entire segment between events.
export function rubbing(t:Specimen){
  const path=silhouette(t),base=drawing(t,path,true),color=leafSheet(t)
  const c=base.getContext('2d')!
  const dots:{x:number,y:number,done:boolean}[]=[]
  for(let y=4;y<H;y+=8)for(let x=4;x<W;x+=8){
    if(c.isPointInPath(path,x*base.width/W,y*base.height/H))dots.push({x,y,done:false})
  }
  const radius=62
  let count=0
  const stroke=(x:number,y:number,a=x,b=y)=>{
    const dx=a-x,dy=b-y,den=dx*dx+dy*dy
    for(const p of dots){
      if(p.done)continue
      const v=den?Math.min(1,Math.max(0,((p.x-x)*dx+(p.y-y)*dy)/den)):0
      if((p.x-x-dx*v)**2+(p.y-y-dy*v)**2>radius**2)continue
      p.done=true;count++
    }
    c.save();c.beginPath();c.arc(x,y,radius,0,2*Math.PI);c.clip()
    c.drawImage(color,0,0,W,H);c.restore()
    if(den){
      c.save()
      const q=Math.atan2(dy,dx),u=Math.cos(q)*radius,v=Math.sin(q)*radius
      c.beginPath();c.moveTo(x+v,y-u);c.lineTo(a+v,b-u)
      c.arc(a,b,radius,q-Math.PI/2,q+Math.PI/2);c.lineTo(x-v,y+u);c.closePath()
      c.clip();c.drawImage(color,0,0,W,H);c.restore()
    }
    const percent=Math.floor(100*count/dots.length)
    if(percent>=75)c.drawImage(color,0,0,W,H)
    return percent
  }
  return {base,stroke,width:W,height:H}
}
