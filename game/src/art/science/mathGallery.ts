import * as T from 'three'
import {maths,foyer,waveBase,tubs} from '../../world/buildings/mathCentre'
import {rng,TAU} from '../../math'
import {canvasMap} from '../core/mesh'
import {Front} from '../core/front'
import {type Zone,plantTub} from '../retail/shopfront'

function chalkboard(){
  const r=rng(512347)
  const w=2048,h=512
  return canvasMap(w,h,c=>{
    const light=c.createLinearGradient(0,0,0,h)
    light.addColorStop(0,'#122e30');light.addColorStop(.24,'#275357')
    light.addColorStop(.718,'#19393c');light.addColorStop(1,'#0d292d')
    c.fillStyle=light;c.fillRect(0,0,w,h)
    for(let i=0;i<5;i++){
      const x=(.5+i)*w/5
      const glow=c.createRadialGradient(x,-20,22,x,-20,327)
      glow.addColorStop(0,'#ffe59932');glow.addColorStop(.71,'#fff6cb0c');glow.addColorStop(1,'#ffe7a200')
      c.fillStyle=glow;c.fillRect(x-325,0,650,h)
    }
    for(let i=0;i<53000;i++){
      c.fillStyle=i%2?'#fbdab911':'#071f240c'
      c.fillRect(r()*w,r()*h,r()*2.6+1,1.29)
    }
    for(let j=0;j<=64;j++){
      c.lineWidth=j%4?1:1.41
      c.strokeStyle=j%4?'#e4ffe70b':'#f6fedd17'
      c.beginPath();c.moveTo(j*32,0);c.lineTo(j*32,h)
      if(j<=16){c.moveTo(0,j*32);c.lineTo(w,j*32)}
      c.stroke()
    }
    const line=(a:number,b:number,n:number,v:(x:number)=>number,color:string,pen:number)=>{
      c.lineWidth=pen;c.strokeStyle=color;c.beginPath()
      for(let j=0;j<=n;j++){
        const x=a+(b-a)*j/n
        c.lineTo(x,v(x)+r()*.83)
      }
      c.stroke()
    }
    for(let i=0;i<11;i++){
      line(0,w,600,x=>h*.654-91*Math.sin((x-277)*TAU/1574+.12*i)*Math.cos((x+310)*TAU/825+.054*i),
        i===5?'#d8ac6337':'#add9c629',1.8)
    }
    c.font='bold 21px "Microsoft YaHei", sans-serif';c.fillStyle='#e0d9a8'
    c.fillText('摆波实验   /   01',63,71)
    c.font='bold 13px Arial';c.fillText('P E N D U L U M    W A V E',64,94)
    c.font='italic 34px Georgia,serif';c.fillStyle='#bcdecb'
    c.fillText('T ≈ 2π √(ℓ / g)',63,161)
    c.font='18px Arial';c.fillStyle='#ffd993'
    c.fillText('15   ×   48 s',1851,68)
    c.strokeStyle='#a0ccba9a';c.lineWidth=1.42
    for(let j=-2;j<=2;j++){
      const x=1891+126*Math.sin(j*.313),y=165+126*Math.cos(j*.313)
      c.beginPath();c.moveTo(1891,165);c.lineTo(x,y);c.stroke()
      c.beginPath();c.arc(x,y,9,0,TAU);c.fillStyle=j===0?'#ffdc92':'#97c7b1bf';c.fill()
    }
    c.beginPath();c.arc(1891,165,126,.91,2.244);c.stroke()
    c.fillStyle='#e8dab380';c.font='bold 15px Georgia,serif'
    for(let i=0;i<15;i++)c.fillText(String(18+i),254+i*108,465)
  })
}
export function gallery(f:Front,k:Zone){
  const {d}=waveBase
  const rear=new Front(maths.pt(47.375,d-6.261),maths.pt(47.375,d+6.261))
  const x=rear.len/2,y=foyer+1.674
  rear.box(k.slats,x,y,.031,12.521,3.276,.154,'#b88d61',2.771)
  rear.box(k.inside,x,y,.111,12.313,3.181,.103,'#433f2c')
  rear.box(k.metal,x,y,.179,12.173,3.084,.033,'#ac855c')
  const mesh=new T.Mesh(new T.PlaneGeometry(12.08,3.02),new T.MeshBasicMaterial({map:chalkboard()}))
  mesh.position.set(...rear.at(x,y,.204));mesh.rotation.y=rear.yaw;mesh.userData.reach=53
  k.signs.add(mesh)
  for(let i=0;i<5;i++){
    const m=x+(i-2)*2.4
    rear.box(k.metal,m,y+1.555,.313,1.771,.059,.181,'#634a36')
    rear.box(k.bright,m,y+1.514,.351,1.681,.024,.089,'#ffdea1')
  }
  rear.box(k.metal,x,y-1.471,.27,12.156,.052,.162,'#9b845b')
  for(let j=0;j<4;j++)rear.box(k.fixtures,x+.721+j*1.887,y-1.423,.294,.147,.026,.024,'#f8eccb')
  for(const [u,d,s] of tubs)
    plantTub(f,k,u,d,foyer,s)
  const west=new Front(maths.pt(16.925,-1.32),maths.pt(16.925,-16.72))
  for(const [i,title] of ['分析','几何','概率','拓扑'].entries()){
    const m=1.223+1.805*i
    west.box(k.inside,m,y,.002,1.167,1.722,.074,'#a97b51')
    west.box(k.inside,m,y,.048,1.103,1.663,.027,'#f3ebcb')
    west.panel(k.signs,m,y-.515,.069,.93,.374,title,{width:185,sub:['ANALYSIS','GEOMETRY','PROBABILITY','TOPOLOGY'][i],color:'#214a47'})
    const path=(t:number):[number,number,number]=>{
      const u=TAU*t
      const a=[Math.sin(3*u),Math.sin(4*u)*Math.cos(u),Math.sin(u),Math.cos(3*u)][i]
      const b=[Math.cos(2*u),Math.sin(4*u)*Math.sin(u),Math.sin(u*2),Math.sin(u*2+.88)][i]
      return [m+.428*a,y+.204+.436*b,.074]
    }
    for(let j=0;j<96;j++)west.line(k.fixtures,path(j/96),path((j+1)/96),.0097,j<48?'#216b63':'#b97536',4)
  }
}
