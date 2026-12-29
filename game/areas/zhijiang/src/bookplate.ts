import {grid,type Design,type Offset} from './plates'
import {random} from './campus'

// Two print blocks on a 360 × 480 sheet. Moving the colour plate leaves
// all knockouts, window tracery and registration crosses on the key plate.
const dark='#153f3d',pale='#faefcd',grass='#5f8977'
const type='STKaiti,KaiTi,SimSun,serif'
const latin='Georgia,Times New Roman,serif'
export function makePrint(design:Design,scale=3){
  function sheet(){
    const canvas=document.createElement('canvas')
    canvas.width=360*scale;canvas.height=480*scale
    const ctx=canvas.getContext('2d',{willReadFrequently:true})!
    ctx.scale(scale,scale)
    return ctx
  }
  const base=sheet(),plate=sheet(),lines=sheet(),out=sheet()
  let c=base
  const ink=design.ink
  function rect(x:number,y:number,w:number,h:number,color=dark){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function path(d:string,color=dark){c.fillStyle=color;c.fill(new Path2D(d))}
  function stroke(d:string,color=dark,width=1){
    c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(d))
  }
  function circle(x:number,y:number,r:number,color=dark){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
  }
  function text(value:string,x:number,y:number,size:number,font=type,color=dark){
    c.fillStyle=color;c.font='bold '+size+'px '+font;c.textAlign='center';c.textBaseline='middle'
    c.fillText(value,x,y)
  }
  function pane(x:number,y:number,w:number,h:number){
    rect(x-w/2-.8,y-.8,w+1.6,h+1.6,pale)
    rect(x-w/2,y,w,h)
    rect(x-.63,y,1.26,h,pale);rect(x-w/2,y+h*.36,w,1.46,pale)
    rect(x-w/2-1,y+h+1,w+2,1.54)
  }
  rect(0,0,360,480,pale)
  for(const margin of [12,17,37]){
    const w=360-margin*2,h=480-margin*2
    stroke('M'+margin+' '+margin+' h'+w+' v'+h+' h-'+w+' Z',dark,margin===12?3:1.25)
  }
  text('E X   L I B R I S',180,64,26,latin)
  stroke('M50 85 H310 M50 88 H310',dark,1)
  const arch='M48 333 V212 A132 118 0 0 1 312 212 V333Z'
  c.save();c.clip(new Path2D(arch))
  rect(48,94,264,238,'#efe0ac')
  for(let i=-50;i<=50;i++){
    const theta=i*Math.PI/50
    stroke('M226 170 l'+(Math.sin(theta)*256)+' '+(Math.cos(theta)*256),pale,2)
  }
  path('M44 290 V217 L86 181 L120 210 L145 192 L236 198 L257 217 L290 179 L323 205 V265 H44Z',grass)
  c.restore()
  c=plate
  c.save();c.clip(new Path2D(arch))
  circle(241,165,33,ink)
  if(design.id==='clock'){
    path('M62 312 V263 H128 V199 H154 V147 H164 V135 H196 V147 H206 V199 H232 V263 H298 V312Z',ink)
  }else if(design.id==='main'){
    path('M62 312 V198 H298 V312 Z M133 198 V181 H227 V198Z',ink)
  }else{
    path('M64 312 V190 H150 L180 165 L210 190 H296 V312Z',ink)
  }
  c.restore()
  c=lines
  c.save();c.clip(new Path2D(arch))
  if(design.id==='clock'){
    path('M60 258 H126 V207 H155 V268 H60Z')
    path('M205 207 H234 V258 H300 V268 H205Z')
    for(const x of [139,221]){
      rect(x-13,200,26,85,ink);rect(x-13,200,26,4)
      for(const y of [213,246,276])pane(x,y,11,22)
    }
    rect(153,147,54,4);rect(161,134,38,3)
    for(let i=0;i<3;i++)rect(169,139+i*2.5,22,1.4)
    for(const x of [76,96,116,244,264,284])pane(x,277,11,21)
    circle(180,175,19);circle(180,175,16,pale)
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6
      circle(180+Math.cos(a)*13,175+Math.sin(a)*13,1.14)
    }
    stroke('M171 169 L180 175 L190 168',dark,2.2)
    rect(173,203,14,48,pale)
    for(const [i,t] of Array.from('经济学馆').entries())text(t,180,211+i*10.5,10)
    path('M159 315 V289 A21 16 0 0 1 201 289 V315Z')
    path('M166 315 V291 A14 11 0 0 1 194 291 V315Z',pale)
    stroke('M157 290 A23 19 0 0 1 203 290',pale,2)
  }else if(design.id==='main'){
    for(const x of [80,104,256,280])for(const y of [214,246,277])pane(x,y,15,23)
    rect(120,192,120,118)
    rect(124,190,112,13,pale)
    text('SEVERANCE HALL',180,197,9,latin)
    rect(126,206,108,4,pale)
    for(const x of [131,159,201,229]){
      rect(x-5,225,10,74,pale);rect(x-7,220,14,6,pale);rect(x-7,298,14,5,pale)
      rect(x+2,226,1,70,grass)
    }
    for(const h of [214,222])rect(119,h,122,3,pale)
    for(let i=0;i<17;i++)rect(121+i*7.25,214,2,8,pale)
    rect(170,264,20,40,pale);rect(172,267,16,37,ink)
    for(let i=0;i<3;i++)rect(119-i*4,304+3*i,122+8*i,2,pale)
  }else{
    stroke('M60 190 H150 L180 163 L210 190 H300',dark,5)
    stroke('M145 203 L180 174 L215 203',pale,3)
    for(const x of [84,110,136,166,194,224,250,276]){
      pane(x,208,17,43)
      if(x<160||x>200)pane(x,272,16,24)
    }
    rect(158,267,44,45);rect(179,270,2,40,pale)
    for(const x of [147,210])rect(x,258,4,53,pale)
    rect(135,251,90,11,pale);rect(133,262,94,4)
    for(let i=0;i<18;i++)rect(137+i*5,249,1.3,11)
    rect(134,248,92,2)
  }
  // Cypress branches and the shadow line below the central path.
  const rand=random(1936)
  for(const x of [57,300]){
    rect(x-2,240,4,77)
    for(let i=0;i<62;i++){
      const z=rand(),w=z*38+6
      circle(x+(rand()-.5)*w,194+z*74,4+rand()*6,i%4?dark:grass)
    }
    for(let i=0;i<45;i++)circle(x+(rand()-.5)*90,303+rand()*9,2+rand()*8,i%3?dark:grass)
  }
  rect(46,310,268,28)
  path('M164 310 H196 L242 334 H118Z',pale)
  for(let y=311;y<=333;y+=4)rect(120,y,120,.8)
  c.restore()
  stroke(arch,dark,3)
  text(design.title.split('').join('　'),180,363,24)
  text(design.en.toUpperCase().split('').join(' '),180,389,12,latin)
  stroke('M52 402 H308 M52 405 H308')
  text('月轮藏书票',103,424,15)
  text('ZHIJIANG  /  '+design.call,246,424,11,latin,ink)
  for(const x of [27,333])for(const y of [27,453]){
    c=lines
    rect(x-7,y-.75,14,1.5);rect(x-.75,y-7,1.5,14)
    c=plate
    c.lineWidth=2.3;c.strokeStyle=ink;c.beginPath();c.arc(x,y,6.8,0,Math.PI*2);c.stroke()
  }
  c=lines
  for(let i=0;i<6200;i++){
    c.globalAlpha=rand()*.18
    rect(rand()*360,rand()*480,rand()*1.1+.16,.6,i%2?pale:dark)
  }
  c.globalAlpha=1
  return ({x,y}:Offset={x:0,y:0})=>{
    out.drawImage(base.canvas,0,0,360,480)
    out.drawImage(plate.canvas,x*grid,y*grid,360,480)
    out.drawImage(lines.canvas,0,0,360,480)
    return out.canvas
  }
}
