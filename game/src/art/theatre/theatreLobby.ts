import * as T from 'three'
import {Batch,textPlate,type P3} from '../core/mesh'
import {lerp,type Point} from '../../math'
import type {TheatreFinish} from './theatreFinish'
import {foyerY,entry,panelSplit,arc,lobbyWall,rearY,stairU,stairD,landing,landingD,upperEnd,
  stairHeight,rails,rearLevel,doorU,doorHalf,entryStairs} from '../../world/buildings/theatre'

export function foyer(root:T.Group,f:TheatreFinish){
  const b=new Batch(),w=b.get(f.wood),g=b.get(f.plain),stone=b.get(f.tile),light=b.get(f.glow)
  const wood='#916142',dark='#372831',gold='#c49755',rim='#ffd597',linen='#e4d8c9'
  const strip=(a:Point,p:Point,thick:number,y:number,h:number,tone:string)=>g.wall([a[0],-a[1]],[p[0],-p[1]],thick,y,h,tone)
  const bottom=foyerY-.002
  const form:Point[]=[...lobbyWall.map(([u,d]):Point=>[u,-d]),[16.02,-31.12],[-16.02,-31.12]]
  stone.floor(form,bottom,'#e3d2bd',3.16)
  for(let j=0;j<4;j++)stone.box(0,bottom+.003,-(23.41+j*.832),14.82,.009,.053,'#825846')
  g.floor(form,10.441,linen)
  for(let j=0;j<24;j++){
    const span=panelSplit*(j-12)
    const glass=(r:number,y:number,h:number,tone:string)=>strip(arc(span,r),arc(span+panelSplit,r),.04,y,h,tone)
    if(j<10||j>13){
      glass(entry+.137,2.553,3.17,j%2?'#527583':'#62747c')
      glass(entry+.048,2.14,.077,'#af9172')
      glass(entry+.039,1.12,.297,'#877256')
      const [u,d]=arc(span,entry+.043)
      g.box(u,2.502,-d,.088,3.28,.091,'#b4a88b',-span)
    }
    strip(arc(span,entry+.161),arc(span+panelSplit,entry+.161),.043,7.437,6.582,'#e5d7bd')
    glass(entry+.169,4.44,.581,'#6d5042')
    glass(entry+.172,4.765,.083,rim)
    for(let k=0;k<5;k++){
      const t=span+panelSplit*k/5
      const [x,d]=arc(t,entry+.236)
      w.box(x,7.568,-d,.106,5.286,.114,'#b4845d',-t,2.024)
    }
    glass(entry+.162,9.885,.318,wood)
    if(j%2===0){
      const [x,z]=arc(span,entry+1.642)
      light.pole(x,10.318,-z,.158,.185,.124,'#fff4d8',9)
    }
  }
  for(const side of [-1,1]){
    w.box(15.903*side,5,-24.471,.278,11.31,15.881,wood,0,3.1)
    for(let i=0;i<3;i++){
      const h=2.92+3.382*i
      g.box(15.744*side,h,-25.517,.056,.097,13.222,'#62412f')
    }
    g.box(10.327*side,2.82,-28.937,5.67,4.42,4.04,'#8f684c')
    w.box(7.36*side,3.672,-28.968,.142,5.661,4.049,'#c18c69',0,1.758)
    for(let j=0;j<16;j++)w.box(side*7.254,4.32,-27.11-.243*j,.081,4.26,.092,'#bb8259',0,1.817)
    g.box(side*7.215,6.352,-28.946,.112,.16,4.057,'#624432')
    light.box(side*7.18,6.244,-28.946,.034,.044,4.026,rim)
    g.box(side*10.496,6.462,-26.924,6.334,.155,.175,'#967759')
    w.box(side*10.41,5.759,-27.104,6.214,1.473,.303,'#a2714b',0,2.31)
    g.box(10.37*side,5.297,-28.952,5.782,.102,4,'#8b6050')
    for(let j=0;j<20;j++){
      let d=(landing-stairU)/20,h=stairHeight(j+1),u=side*(stairU+(j+.5)*d)
      stone.box(u,h/2,-(stairD+landingD)/2,d+.002,h,landingD-stairD,'#ccb7a7',0,1.89)
      g.box(u-side*d*.4,h-.016,-(stairD+landingD)/2,.059,.038,landingD-stairD,'#b38c65')
      d=(upperEnd-landingD)/20;h=stairHeight(21+j)
      stone.box(14.587*side,h*.5,-(landingD+(j+.5)*d),2.804,h,d+.001,'#c6af99',0,2.33)
      g.box(14.587*side,h-.023,-(landingD+(j+.121)*d),2.816,.048,.067,'#933f2a')
    }
    g.box(14.587*side,stairHeight(20)/2,-(stairD+landingD)/2,2.804,stairHeight(20),landingD-stairD,'#c6af99')
    g.box(14.587*side,rearLevel*.5,-(34.59+upperEnd)/2,2.805,rearLevel,34.59-upperEnd,'#c6af99')
    for(let j=0;j<5;j++){
      const d=26.881+j*.937
      light.box(15.936*side,7.85,-d,.092,.111,.299,'#ffe4b8')
    }
  }
  for(const r of rails){
    const horiz=Math.abs(r.r-r.l)>.25
    const edge=(t:number,h=0):P3=>[lerp(r.l,r.r,horiz?t:.5),lerp(r.from,r.to,t)+h,-lerp(r.a,r.b,horiz?.5:t)]
    for(const offset of [-.79,-.291,0])g.rod(edge(0,offset),edge(1,offset),.052,.052,offset===0?gold:dark,7)
    for(let i=0;i<=10;i++)g.rod(edge(i/10,-1.127),edge(i/10),.031,.031,'#6e4934',6)
  }
  for(let j=0;j<entryStairs;j++){
    const h=foyerY+(rearY-foyerY)*(j+1)/entryStairs
    const d=26.32+(j+.5)*.243
    stone.box(0,(foyerY+h)*.5,-d,14.671,h-foyerY,.244,'#d0bdaa',0,2.236)
    g.box(0,h-.02,-d+.102,14.663,.048,.072,'#967963')
    for(const side of [-1,1])light.box(7.041*side,h-.073,-d+.124,.31,.029,.014,'#ffe7bb')
  }
  g.box(0,rearY/2,-30.642,14.56,rearY,1.012,'#d0bdaa')
  for(const [width,u] of [[(doorU-doorHalf)*2,0],[5.97,10.123],[5.97,-10.123]]){
    w.box(u,6.93,-30.969,width,13.856,.318,'#956644',0,2.916)
    g.box(u,2.819,-30.965,width,.531,.39,'#684433')
    g.box(u,6.017,-30.965,width,.246,.42,'#50312b')
    for(let i=.073;i<width-.043;i+=.279){
      w.box(u-width/2+i,5.416,-30.735,.108,5.456,.151,'#b27b57',0,1.85)
    }
  }
  for(const side of [-1,1]){
    const k=side*doorU
    w.box(k,9.51,-30.963,2*doorHalf,8.782,.298,wood,0,2.91)
    for(const j of [-1,1]){
      const x=k+j*doorHalf
      g.box(x,3.832,-30.943,.113,2.698,.473,dark)
      g.box(x,3.832,-30.715,.023,2.698,.015,gold)
    }
    g.box(k,5.127,-30.943,2.573,.141,.473,dark)
    const number=textPlate(side<0?'1 号门':'2 号门',1.961,.497,{sub:'一楼池座   STALLS',color:'#ffe5b9',bg:'#402526',emissive:.83})
    number.position.set(k,5.578,-30.673)
    root.add(number)
    const balcony=textPlate(side<0?'← 二楼楼座':'二楼楼座 →',2.49,.697,{color:'#fff7cd',bg:'#583928',emissive:.7,sub:'BALCONY'})
    balcony.position.set(10.238*side,4.67,-26.79);root.add(balcony)
    for(const d of [24.47,27.23,29.9])for(let i=0;i<5;i++){
      const u=side*(1.463+3.13*i)
      if(Math.hypot(u,d)<23.211)continue
      g.pole(u,10.399,-d,.22,.22,.04,'#645b4e')
      light.pole(u,10.341,-d,.149,.173,.061,'#fff8d6')
    }
  }
  const logo=textPlate('永 谦 剧 场',5.363,1.178,{font:'Brush',sub:'Y. C. TANG  /  THEATRE',color:'#ffe9bb',emissive:.924})
  logo.position.set(0,6.885,-30.401);root.add(logo)
  // Digital box office. A single bitmap for a lit, legible façade poster.
  const show=textPlate('散场前再来一首',6.62,1.57,{sub:'校园乐队专场    ·    入场后沿两侧过道走上舞台',color:'#ffebbe',bg:'#88372a',emissive:.856})
  show.position.set(0,4.256,-30.452);root.add(show)
  g.box(0,4.257,-30.54,6.788,1.728,.12,'#382323')
  for(let i=0;i<4;i++){
    const x=2.818-1.876*i
    light.box(x,7.705,-30.498,.686,.037,.099,'#ffe5b6')
  }
  for(const [x,y,z,sz] of [[0,3.94,-23.455,1.28],[-5.98,4.807,-31.472,.954],[5.98,4.807,-31.472,.954]]){
    const exit=textPlate('安全出口',sz,.279,{bg:'#16724c',color:'#d4ffce',emissive:1.087})
    exit.rotation.y=Math.PI;exit.position.set(x,y,z);root.add(exit)
  }
  b.finish(root,false,false)
}
