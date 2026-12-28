import * as T from 'three'
import {arc,entry,porch,stepsAcross,foyerY,hallPt,panelSplit} from '../../world/buildings/theatre'
import {sin,cos,TAU,type Point} from '../../math'
import {Batch,Geo,canvasMap,textPlate,type P3} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'

// A low inlay over the existing terrain, split into short radial bands
// so the stone sits on the same crossfall as the surrounding plaza.
export function pavingRose(batch:Batch,s:Surfaces){
  const g=batch.get(s.stone)
  function stone(a:number,r:number,y=.052):P3{
    const [x,z]=hallPt(...arc(a,r))
    return [x,y,z]
  }
  function ring(r:number,R:number,count:number,light:string,dark=light){
    for(let i=0;i<count;i++){
      const a=i*TAU/count,b=(i+1)*TAU/count
      g.quad(stone(a,r),stone(b,r),stone(b,R),stone(a,R),i%2?dark:light,[0,0,r*(b-a)*.356,(R-r)*.356])
    }
  }
  ring(.005,.36,16,'#b7afa5','#bbb8b6')
  ring(.36,.418,32,'#70645c')
  ring(.418,.783,32,'#cdccc3','#bbb2a8')
  ring(.783,1.824,32,'#5b5453','#d1c5b6')
  ring(1.824,1.87,64,'#79645e')
  ring(1.87,2.528,32,'#c9beb0','#d5cbbe')
  ring(2.528,2.842,64,'#675751','#c4baac')
  ring(2.842,2.908,64,'#af9589')
  for(let i=0;i<6;i++)ring(2.908+i*1.37,4.278+i*1.37,72,i%2?'#bcb5af':'#c4bbb1','#b3ada8')
  ring(11.128,11.267,96,'#956f63')
  ring(11.267,11.682,96,'#a29287','#cfc1b6')
  ring(11.682,11.826,96,'#936b5f')
  for(let i=0;i<22;i++){
    const a=i*panelSplit-.715,b=a+panelSplit
    g.quad(stone(a,11.83),stone(b,11.83),stone(b,14.74),stone(a,14.74),'#bcb4ac')
    g.quad(stone(a,14.74),stone(b,14.74),stone(b,17.72),stone(a,17.72),'#c6beb7')
  }
}
const at=(a:number,r:number,y:number):P3=>[sin(a)*r,y,-cos(a)*r]
const pt=(a:number,r:number):Point=>[sin(a)*r,-cos(a)*r]
const cream='#f8f8f1',stone='#d3cabe'
export function banner(g:T.Group){
  const shape=new Geo(),width=2048,height=136
  const map=canvasMap(width,height,ctx=>{
    ctx.fillStyle='#a01e2b';ctx.fillRect(0,0,width,height)
    const grad=ctx.createLinearGradient(0,0,width,height*.74)
    for(const [k,v] of ['#a71627','#ce262f','#af1a28','#c62129','#921d24'].entries())grad.addColorStop(k*.25,v)
    ctx.fillStyle=grad;ctx.fillRect(0,0,width,height)
    ctx.fillStyle='#fff6de'
    ctx.font='700 78px "Microsoft YaHei", sans-serif'
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillText('浙江大学  ·  玉泉毕业季    「散场前再来一首」校园乐队专场',1024,59,1962)
    for(const y of [6,126])ctx.fillRect(0,y,width,3)
    for(let i=0;i<220;i++){
      ctx.fillStyle=i%3?'#8e191416':'#ffdbbe13';ctx.fillRect(i*9.32,0,4+(i%4),height)
    }
  })
  const mat=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.68,side:T.DoubleSide})
  for(let j=0;j<52;j++){
    const span=.445,a=-span+2*span*j/52,b=a+2*span/52
    const f=(t:number,y:number)=>at(t,porch-.39+.034*cos(t*61),y+.137*(t/span)**2)
    shape.quad(f(a,5.238),f(b,5.238),f(b,6.491),f(a,6.491),'white',[j/52,0,(j+1)/52,1])
  }
  g.add(shape.mesh(mat,false,false))
}

export function colonnade(root:T.Group,s:Surfaces,white:T.MeshLambertMaterial,glass:T.MeshLambertMaterial){
  const batch=new Batch(),g=batch.get(s.plain),m=batch.get(s.metal),pan=batch.get(white)
  const light=batch.get(s.windowLight),tile=batch.get(s.stone),v=batch.get(glass)
  for(let i=-12;i<12;i++){
    const a=i*panelSplit,b=a+panelSplit,h=(a+b)/2
    const band=(geo:Geo,r:number,y:number,w:number,depth:number,tone:string)=>geo.wall(pt(a,r),pt(b,r),depth,y,w,tone,geo===pan?2.65:0)
    const front=(geo:Geo,r:number,lo:number,hi:number,shade:string)=>geo.quad(at(a,r,lo),at(b,r,lo),at(b,r,hi),at(a,r,hi),shade)
    const flat=(geo:Geo,r:number,R:number,y:number,tone:string)=>geo.quad(at(a,r,y),at(b,r,y),at(b,R,y),at(a,R,y),tone,[0,0,r*.034,(R-r)*.5])
    for(const [j,p] of stepsAcross.entries()){
      const next=stepsAcross[j+1]?.r??entry+.21
      flat(tile,p.r,next,p.y,stone)
      front(tile,p.r,j?p.y-.18:-.31,p.y,'#a89e95')
      band(g,p.r+.043,p.y+.001,.014,.049,'#8a8278')
      band(g,p.r,p.y-.029,.023,.029,'#e3dad1')
      if(i%2===0)tile.wall(pt(a,p.r),pt(a,next),.014,p.y+.003,.007,'#98908e')
    }
    // Deep overhang. The upper floor is screened with leaning, white fins.
    band(pan,21.91,5.202,.554,2.691,cream)
    band(g,porch-.041,4.97,.096,.176,'#a1a6a0')
    band(m,porch-.07,5.54,.106,.192,'#eaeae8')
    for(let j=0;j<4;j++)band(m,porch+.005,5.746+j*.235,.031,j===3?.061:.034,'#bebfbb')
    if(i%2===0){
      const [x,z]=pt(a,porch+.043)
      m.box(x,5.888,z,.073,1.138,.059,'#afb1b2',-a)
      light.pole(x+sin(a)*1.053,4.889,z-cos(a)*1.053,.102,.129,.062,'#ffe4ac')
    }
    band(pan,21.197,8.648,.285,1.361,cream)
    band(g,21.16,8.366,.179,1.619,'#d3d7d8')
    band(g,21.056,8.261,.061,1.786,'#9c9f9f')
    band(pan,21.192,9.095,.921,1.261,'#ffffff')
    band(m,21.152,9.603,.097,1.47,'#d5d7d7')
    for(const k of [0,1])band(m,21.628+k*.46,8.026,.141,.144,'#b3b2ac')
    if(i%2===0||i===11){
      const t=i===11?b:a
      const [x,z]=pt(t,20.554)
      pan.box(x,6.992,z,.206,3.384,.261,'#ffffff',-t,2.4)
      pan.rod(at(t,20.554,8.592),at(t,21.49,9.835),.173,.158,'#fefef8',4)
      m.rod(at(t,21.229,8.272),at(t,entry,8.272),.122,.128,'#d1d1c8',4)
    }
    front(v,entry,5.405,8.885,i%4===0?'#a9c4ca':'#d5d9d3')
    band(pan,entry+.19,9.738,1.94,.46,'#f7f2e9')
    band(pan,entry+.2,5.993,1.171,.512,'#eae6dc')
    band(m,entry-.081,7.616,.088,.092,'#999c95')
    const [x,z]=pt(a,entry-.082)
    m.box(x,7.469,z,.078,2.432,.134,'#b1ada4',-a)
    if(i< -2||i>=2){
      front(v,entry,foyerY,4.937,i%3?'#eef4f4':'#c7d5ce')
      band(m,entry-.018,2.152,.084,.113,'#b79f82')
      band(m,entry-.037,1.067,.268,.127,'#777f7d')
      if(i%2===0&&Math.abs(h)<.58){
        const t=i<0?b:a
        m.rod(at(t+.006,entry-.174,1.788),at(t+.006,entry-.174,2.49),.029,.029,'#e6d4a1')
      }
    }
    if(i<=-2||i>=2)m.box(x,2.919,z,.124,4.091,.179,'#8f958c',-a)
    if(i>=-2&&i<2)front(v,entry,4.147,5.06,'#c9d5df')
    band(m,entry-.053,4.14,.135,.189,'#8b8a79')
    if(i%3===0&&i!==0&&Math.abs(i)<12){
      const [X,Z]=pt(a,entry-.282)
      pan.box(X,2.941,Z,.469,4.199,.51,'#d6c7b4',-a,2.16)
      tile.box(X,1.191,Z,.564,.511,.594,'#90847c',-a,2)
    }
    if(i>=-8&&i<8){
      front(v,26.36,10.453,13.868,'#9caeac')
      band(pan,26.46,10.52,.54,.483,'#edebea')
      band(pan,26.38,13.67,1.4,.576,'#caa07d')
      for(let k=0;k<5;k++)band(g,24.1+.159*k,12.225+.154*k,.265,.245,k===0?'#b02927':'#cd4038')
      band(g,24.096,11.91,.488,.221,'#cb342c')
      band(g,25.105,12.836,.18,.79,'#a42b2c')
      if(i%2===0){
        const [X,Z]=pt(a,23.985)
        g.box(X,11.47,Z,.252,1.731,.213,cream,-a)
        g.rod(at(a,23.985,12.295),at(a,24.96,13.177),.196,.161,'#fcfcff',4)
      }
    }
  }
  for(const sign of [-1,1]){
    const [x,z]=pt(panelSplit*2*sign,entry-.099)
    m.box(x,2.518,z,.131,3.208,.217,'#c2b18b',-panelSplit*2*sign)
    const signpost=textPlate(sign<0?'永谦剧场':'楼座  →',1.73,.499,
      {width:384,color:'#ffe9bb',bg:'#705543',emissive:.77,sub:sign<0?'THEATRE':'BALCONY'})
    const a=sign*.268
    signpost.position.set(...at(a,entry-.56,3.65));signpost.rotation.y=-a
    root.add(signpost)
  }
  const name=textPlate('永谦学生活动中心',5.31,.721,{width:768,color:'#ffe9be',bg:'#624633',font:'Brush',emissive:.68})
  name.position.set(0,4.521,-22.483);root.add(name)
  const notice=textPlate('入 场',1.09,.302,{bg:'#225a4e',emissive:1.2})
  notice.position.set(0,3.936,-22.793);root.add(notice)
  banner(root)
  batch.finish(root)
}
