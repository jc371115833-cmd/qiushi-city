import * as T from 'three'
import {type Batch,type Geo,canvasMap,basicMat,tint} from '../core/mesh'
import type {Finish} from './yishanFinish'
import {counterStart,stationStep,weigh,deck} from '../../world/dining/fourth'
import {rng,PI} from '../../math'

const panel='#f7f5ee',brushed='#a3afb3',chrome='#dde1df',black='#22282c',steel='#6b7374'
const food=['#c68a44','#a43e25','#629551','#d39929','#9b4a2c','#e0cbab','#44704a','#f1d18e']

// The digital screens sit inside a long dark band above the ground-floor
// windows. Only the category and order number are shown, without prices.
export function fourthMenu(){
  return basicMat({map:canvasMap(1024,512,c=>{
    c.textAlign='center';c.textBaseline='middle'
    const names=['手工面点','大众菜','热菜','主食','窗口取餐','新鲜时蔬','点餐区','玉泉 · 食天一隅']
    for(const [i,name] of names.entries()){
      const x=i%4*256,y=128*Math.floor(i/4)
      c.fillStyle='#d9f5ff';c.fillRect(x,y,256,128)
      c.fillStyle='#256284';c.fillRect(x+2,y+2,252,29)
      c.fillStyle='#f5fcff';c.font='bold 19px "Microsoft YaHei", sans-serif'
      c.fillText('浙 江 大 学',x+128,y+17)
      c.fillStyle='#194b63';c.font='bold 31px "Microsoft YaHei", sans-serif'
      c.fillText(name,x+128,y+66,213)
      c.fillStyle='#338d81';c.fillRect(x+14,y+95,228,22)
      c.fillStyle='#efffff';c.font='16px sans-serif';c.fillText('按需取餐  ·  珍惜粮食',x+128,y+107)
    }
    for(let i=0;i<2;i++){
      c.fillStyle=i?'#f5f1e7':'#785131';c.fillRect(0,256+i*128,1024,128)
      c.fillStyle=i?'#473b30':'#fff6d7';c.font='bold 72px KaiTi, STKaiti, serif'
      c.fillText(i?'自  助  称  重':'玉 泉  ·  食 天 一 隅',512,322+i*128)
    }
  }),fog:false,side:T.DoubleSide})
}

function tray(g:Geo,u:number,y:number,d:number,i:number){
  const c=food[i%food.length],r=rng(729+i*3436)
  g.box(u,y+.039,-d,.419,.086,.52,steel)
  g.box(u,y+.085,-d,.431,.025,.528,chrome)
  g.box(u,y+.097,-d,.39,.029,.493,c)
  for(let j=0;j<13;j++){
    const a=r()-.5,z=r()-.5
    g.box(u+.318*a,y+.128+r()*.041,-d+.393*z,.054+r()*.062,.049,.072,
      j>10?food[(i+3)%food.length]:tint(c,.73+r()*.589),r()*PI)
  }
  g.rod([u,y+.156,-d+.057],[u+.071,y+.213,-d+.366],.021,.014,chrome,5)
}

function terminal(g:Geo,light:Geo,u:number,y:number,d:number){
  g.box(u,y+.048,-d,.289,.083,.168,black)
  g.box(u,y+.139,-d,.062,.143,.071,brushed)
  g.box(u,y+.208,-d,.247,.162,.066,black)
  light.box(u,y+.21,-d+.035,.203,.123,.011,'#325779')
  for(let k=0;k<3;k++)light.box(u,y+.176+.035*k,-d+.043,.104+.029*k,.009,.004,'#90e5dc')
}

export function fourthLine(b:Batch,f:Finish,menu:T.Material,upper:boolean){
  const g=b.get(f.mat),lights=b.get(f.lamp),wood=b.get(f.oak),glass=b.get(f.glass),title=b.get(menu)
  const y=upper?deck:0,n=upper?6:10,w=stationStep,mid=counterStart+n*w/2
  const label=(u:number,h:number,d:number,w:number,height:number,x:number,v:number,s:number,t:number)=>{
    const a=u-w/2,z=-d
    title.quad([a,h,z],[a+w,h,z],[a+w,h+height,z],[a,h+height,z],'#ffffff',
      [(x+2)/1024,1-(v+t-2)/512,(x+s-2)/1024,1-(v+2)/512])
  }
  // A glazed pass with a lowered front edge for handing over a tray.
  g.box(mid,y+1.758,-22.993,w*n,3.637,.173,panel)
  g.box(mid,y+2.874,-20.933,w*n,.231,4.142,panel)
  g.box(mid,y+3.414,-19.582,w*n,1.186,.518,upper?'#cfa780':'#d9c19f')
  g.box(mid,y+2.562,-19.651,w*n,.681,.372,upper?'#805634':'#1d2023')
  g.box(mid,y+.529,-20.039,w*n,1.065,1.035,upper?'#d7ba91':panel)
  g.box(mid,y+1.055,-20.033,w*n,.097,1.247,upper?brushed:'#f9faf7')
  g.box(mid,y+.193,-19.503,w*n,.223,.052,'#343736')
  g.box(mid,y+1.567,-19.844,w*n,.039,.042,chrome)
  g.box(mid,y+1.036,-22.482,w*n,.12,.831,brushed)
  g.box(mid,y+2.098,-22.33,w*n,.373,.928,steel)
  for(let k=0;k<n;k++){
    const x=counterStart+(k+.5)*w
    const ui=upper?6:k%6
    const j=k%3===0
    for(const s of [-1,1]){
      const u=x+s*(w*.5-.044)
      g.box(u,y+1.358,-19.728,.077,2.695,.514,panel)
      g.box(u,y+.471,-19.436,.111,.887,.061,'#2c302f')
      g.box(u,y+1.619,-20.566,.041,2.216,1.159,chrome)
      g.box(u,y+1.921,-22.861,.019,1.682,.072,'#b8bfc1')
      lights.box(x+s*.78,y+2.739,-20.313,1.186,.051,.119,'#fffdf3')
      // Recessed pan wells and plate stacks visible in the logistics footage.
      g.box(x+s*.808,y+.947,-21.445,.895,.366,1.724,brushed)
      g.box(x+s*.809,y+1.131,-21.602,.847,.025,1.298,'#828a85')
      for(let i=-1;i<=1;i++)g.box(x+s*.809,y+1.154,-21.667+i*.402,.829,.033,.369,'#b1b4aa')
    }
    glass.box(x,y+1.891,-19.871,w-.173,.658,.017,'#9dc0c1')
    g.box(x,y+2.559,-19.429,1.079,.531,.058,black)
    label(x,y+2.326,19.391,.942,.468,(ui%4)*256,Math.floor(ui/4)*128,256,128)
    g.box(x-.988,y+1.592,-22.856,.843,.887,.067,'#636b6e')
    g.box(x-.988,y+1.594,-22.806,.768,.846,.046,'#455355')
    for(let i=0;i<6;i++)g.box(x-.985,y+1.311+i*.116,-22.754,.679,.011,.118,brushed)
    g.pole(x+.772,y+1.095,-22.374,.27,.288,.454,brushed,12)
    g.pole(x+.772,y+1.543,-22.374,.301,.086,.089,chrome,12)
    g.box(x+.772,y+1.648,-22.374,.16,.052,.048,black)
    for(let i=0;i<6;i++)g.box(x-.978,y+1.123+i*.029,-19.887,.574,.021,.366,j?'#5593aa':chrome)
    for(let i=0;i<3;i++)tray(g,x-.328+i*.489,y+1.102,20.098,i+k*3)
    terminal(g,lights,x+1.159,y+1.099,19.628)
  }
  const right=counterStart+w*n
  for(const [l,r] of [[7.194,counterStart],[right,upper?30.754:50.986]]){
    const u=(l+r)/2
    g.box(u,y+2.038,-20.72,r-l,4.121,2.303,panel)
    g.box(u,y+1.941,-19.53,r-l-.198,2.806,.106,'#e2dbcb')
    if(r-l<2)continue
    g.box(u,y+1.62,-19.426,4.638,1.253,.175,'#5c615e')
    g.box(u,y+.994,-19.328,4.794,.094,.373,brushed)
    for(let j=-6;j<=6;j++)g.box(u+j*.318,y+1.117,-19.33,.281,.137,.338,j%3?panel:'#769692')
  }
  if(!upper)return
  const {l,r,front,rear}=weigh
  const d=(front+rear)/2,u=(l+r)/2
  label(18.71,y+3.112,19.305,6.171,.661,0,256,1024,128)
  wood.box(u,y+.572,-d,r-l,.997,rear-front,'#c09a6c',0,2.076)
  g.box(u,y+1.119,-d,r-l,.089,rear-front,brushed)
  g.box(u,y+.159,-d,r-l,.132,rear-front+.021,'#7d715b')
  g.box(u,y+1.71,-d,r-l,.079,.459,'#675c4e')
  glass.box(u,y+1.498,-d+.156,r-l,.431,.029,'#b2cecf')
  for(let k=0;k<=6;k++){
    const v=l+.073+(r-l-.146)*k/6
    g.box(v,y+1.406,-d,.045,.529,.049,chrome)
    if(k&&k<6)lights.box(v,y+1.662,-d,.976,.037,.167,'#fff1d5')
  }
  for(let k=-8;k<=8;k++)tray(g,u+k*.496,y+1.161,d+.116,k+32)
  for(const v of [l+.59,r-.59]){
    g.box(v,y+1.181,-d,.764,.092,.867,panel)
    g.box(v,y+1.254,-d,.719,.073,.721,brushed)
    terminal(g,lights,v,y+1.231,d-.455)
  }
  for(const v of [u-1.874,u+1.874])g.pole(v,y+2.188,-d,.018,.017,1.911,steel,6)
  g.box(u,y+2.425,-d,4.172,.584,.144,'#825b42')
  label(u,y+2.171,d-.075,4.097,.501,0,384,1024,128)
}
