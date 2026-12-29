import {Art,painted,pi} from './art'
import {consoleDesk,gallery,ground} from './campus'

// A fictional open-air exhibit. The truss pattern continues along both
// rails, with clear sight lines through the centre towards the terrace.
export function bridgeGallery(a:Art){
  const {x,z,w,d}=gallery,y=ground(x,z),start=x-w/2
  const steel='#175456',seam='#417370',brass='#d4a051',cream='#e6d5ae'
  const deck='#985d39',beam='#643d2c'
  const box=(u:number,h:number,v:number,width:number,height:number,depth:number,tint:string)=>
    a.box(u,y+h,v,width,height,depth,tint)
  // Continuous bearer under the deck. Small gaps reveal the dark timber.
  box(x,-.12,z,w,.23,d,beam)
  for(let j=0;j<60;j++)box(start+j*.4+.2,.009,z,.388,.035,d-.1,j%3?deck:'#a56844')
  for(const side of [-1,1]){
    const v=z+side*d/2
    box(x,.09,v,w+.28,.18,.29,steel)
    box(x,.93,v,w,.11,.175,steel)
    box(x,1.03,v,w,.075,.2,brass)
    box(x,3.58,v,w+.45,.32,.26,steel)
    box(x,3.48,v,w+.48,.035,.28,seam)
    box(x,3.76,v+side*.19,w+.69,.11,.1,brass)
    box(x,.041,v-side*.36,w,.018,.066,cream)
    for(let j=0;j<=6;j++){
      const u=start+j*4
      box(u,1.84,v,.24,3.68,.24,steel)
      box(u,.17,v,.31,.33,.33,seam)
      for(const h of [.4,1.18,3.28])box(u,h,v,.26,.085,.26,brass)
      if(j===6)break
      for(const sign of [1,-1]){
        const q=u+2+2*sign
        a.rod([q,y+.29,v],[u+2,y+3.46,v],.128,seam)
        a.rod([q,y+2.62,v],[q,y+3.46,v-side*.86],.115,steel)
      }
      box(u+2,3.33,v,.31,.27,.27,brass)
      for(let k=1;k<12;k++)box(u+k/3,.55,v,.041,.8,.056,steel)
    }
  }
  for(let j=0;j<=6;j++){
    const u=start+4*j
    box(u,3.57,z,.21,.27,d+.46,steel)
    if(j===0||j===6){
      const dir=j===0?-1:1
      box(u,3.25,z,.21,.77,2.96,beam)
      a.label(u+dir*.115,y+3.25,z,2.93,.72,'月 轮 桥 廊',dir*pi/2,true)
    }else{
      box(u,3.25,z,.24,.45,.24,steel)
      a.part('octagon',u,y+3.02,z,.4,.41,.4,'#ffd998',a.lantern)
      box(u,2.79,z,.43,.059,.43,brass)
    }
  }
  for(let j=0;j<48;j++){
    box(start+j*.5+.25,3.8,z,.194,.12,d+.64,j%2?beam:deck)
  }
  const diagram=painted(896,312,c=>{
    c.fillStyle='#103b3e';c.fillRect(0,0,896,312)
    c.strokeStyle='#e8c175';c.lineWidth=4;c.strokeRect(10,10,876,292)
    c.fillStyle='#f9e5b7';c.font='bold 39px serif'
    c.fillText('钱塘江大桥   /   一桥两用',43,62)
    for(let i=0;i<2;i++){
      const offset=43+i*296
      c.strokeStyle='#77c8b1';c.lineWidth=7;c.strokeRect(offset,104,296,87)
      c.beginPath()
      for(let j=0;j<=8;j++)c.lineTo(offset+j*37,j%2?104:191)
      c.stroke()
      c.fillStyle='#ffe0a0';c.fillRect(offset-5,197,14,35)
    }
    c.fillRect(630,197,14,35)
    c.font='bold 26px sans-serif';c.fillStyle='#fcf7e7'
    c.fillText('上层 · 公路',690,118);c.fillText('下层 · 铁路',690,201)
    c.fillText('16 孔钢桁梁    ·    15 座桥墩    /    穿廊右转去望江台试航',43,277)
  })
  // Interpretive board inset in the rail. No legs extend into the path.
  box(x,1.62,z-d/2,3.52,1.28,.18,beam)
  a.panel(x,y+1.62,z-d/2+.112,3.45,1.2,diagram)

  const {x:u,z:v,w:width,d:depth}=consoleDesk,h=ground(u,v)
  for(const side of [-1,1]){
    a.box(u+side*.81,h+.52,v,.21,1.04,.74,steel)
    a.box(u+side*.81,h+.07,v,.31,.14,.8,seam)
  }
  a.box(u,h+.89,v,width,.24,depth,beam)
  a.box(u,h+1.01,v,width+.04,.066,depth+.03,brass)
  a.box(u,h+1.045,v,width,.034,depth,steel)
  a.box(u,h+1.395,v+.31,1.67,.74,.16,steel)
  a.label(u,h+1.4,v+.219,1.6,.65,'钱塘巡桥',pi,true)
  a.label(u,h+1.4,v+.397,1.6,.65,'模型艇',0,true)
  for(const side of [-1,1]){
    const q=u+side*.53
    a.part('post',q,h+1.09,v-.18,.27,.06,.27,brass)
    a.part('post',q,h+1.22,v-.18,.058,.32,.058,steel)
    a.part('orb',q,h+1.36,v-.18,.156,.156,.156,side===1?'#b5422b':'#e9d4b1')
    for(let i=0;i<3;i++)a.part('post',u+side*(.12+i*.09),h+1.08,v-.19,.067,.036,.067,'#f9d987',a.lantern)
  }
  a.rod([u+.93,h+1.08,v+.19],[u+.93,h+2.21,v+.19],.041,steel)
  a.part('orb',u+.93,h+2.21,v+.19,.132,.132,.132,'#ffb443',a.lantern)
}
