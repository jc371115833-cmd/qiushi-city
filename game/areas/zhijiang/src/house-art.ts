import {byId,random} from './campus'
import {houses,type House} from './sketches'

type Pen=CanvasRenderingContext2D
const ochre='#edac56',pine='#204f45',lagoon='#117560',tea='#14413c'
const cream='#fff3cd',brick='#a84932',clay='#703629',paper='#f7edcf'
const face='STKaiti,KaiTi,SimSun,serif'

function pill(c:Pen,x:number,y:number,w:number,h:number,color:string){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,Math.min(w,h)*.5);c.fill()
}

// A front elevation seen through a field notebook, in a 200 × 126 frame.
// The same strokes make the multiple-choice cards and the souvenir print.
function houseArt(c:Pen,house:House,option:number){
  c.save()
  const white=house.id==='white',green=house.id==='green',grey=house.id==='grey',upper=house.id==='villa'
  const wood=green?pine:clay
  const wall=white?'#b3a88d':green?'#a69e83':grey?'#999e91':upper?'#bd573e':'#c16d4c'
  function rect(x:number,y:number,w:number,h:number,color=tea){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function paint(d:string,color:string){c.fillStyle=color;c.fill(new Path2D(d))}
  function window(x:number,y:number,width=12,height=22){
    const frame=grey?[brick,'#bc7c28','#288572'][option]:green?pine:clay
    rect(x-1,y-1,width+2,height+2,frame)
    rect(x+1,y+1,width-2,height-2,grey?'#ffefc6':tea)
    if(!grey)rect(x+2,y+2,width-4,height*.33,ochre)
    rect(x+width/2-1,y,2,height,frame);rect(x,y+height*.43,width,2,frame)
    rect(x-2,y+height+1,width+4,2,cream)
  }
  function gable(x:number,y:number,w:number,h:number,tint:string){
    paint('M'+x+' '+y+' l'+(w*.5)+' '+(-h)+' '+(w*.5)+' '+h+'Z',tint)
    c.strokeStyle=wood;c.lineWidth=4;c.lineJoin='round'
    c.beginPath();c.moveTo(x-2,y);c.lineTo(x+w*.5,y-h);c.lineTo(x+w+2,y);c.stroke()
  }
  function railing(x:number,y:number,w:number){
    rect(x,y,w,2,clay);rect(x,y+10,w,3,clay)
    for(let i=0;i<=w;i+=4)rect(x+i,y,1.35,12,clay)
  }
  function arches(x:number,y:number,span:number,count:number,rise:number,color:string){
    const unit=span/count
    rect(x,y-3,span,3,color)
    for(let i=0;i<count;i++){
      c.save();c.translate(x+unit*(i+.5),y+rise)
      c.scale(unit*.5,rise)
      c.beginPath();c.moveTo(-1,-1);c.lineTo(1,-1);c.lineTo(1,0)
      c.arc(0,0,1,0,Math.PI,true);c.closePath()
      c.fillStyle=color;c.fill();c.restore()
      c.beginPath();c.ellipse(x+unit*(i+.5),y+rise,unit*.5-1.3,rise,0,Math.PI,Math.PI*2)
      c.strokeStyle=cream;c.lineWidth=2.3;c.stroke()
    }
    for(let i=0;i<=count;i++){
      rect(x+i*unit-2.9,y,6.4,33,clay);rect(x+i*unit-2.9,y,5.3,33,color);rect(x+i*unit-4.1,y+rise,8.2,2,cream)
    }
  }
  rect(16,44,168,71,wall);rect(14,112,172,5,wood)
  rect(18,117,172,3,'#c5b08b');rect(80,111,40,4,'#ceaa73')
  if(green){
    const boards=[brick,'#458266','#95988b'][option]
    gable(11,44,178,35,boards)
    rect(16,44,168,34,boards)
    for(let j=0;j<13;j++){
      const x=Math.max(16,100-j*13.8)
      rect(x,11+j*5,2*(100-x),1.3,option===1?'#255544':'#49362d66')
    }
    rect(51,14,13,98,'#95876b');rect(49,12,17,4,wood)
    rect(89,27,22,9,tea)
  }else{
    paint('M6 43 34 21H168L194 43Z',wood)
    rect(33,19,136,4,tea);rect(8,42,184,5,tea)
    for(let j=0;j<3;j++)rect(35-j*6,25+j*5,131+j*12,1.2,'#e8a36199')
  }
  const n=green?4:5
  for(let i=0;i<n;i++){
    const x=27+i*(132/(n-1))
    if(!grey||i!==2)window(x,51,14,20)
    if(i!==2||green)window(x,85,14,21)
  }
  rect(89,82,22,31,wood);rect(91,84,18,9,tea);rect(99,83,2,29,wood)
  rect(96,99,2,2,ochre);rect(102,99,2,2,ochre)
  if(white||green){
    if(white){
      const columns=[4,6,2][option]
      for(let i=0;i<columns;i++){
        const x=66+68*i/(columns-1)
        rect(x-3,78,6,36,wood);rect(x-2,79,1.49,33,'#ce7549')
        for(const y of [77,81,111])rect(x-4.5,y,9,2,wood)
      }
      gable(59,77,82,16,brick)
      rect(57,76,86,4,wood);rect(84,117,32,3,cream)
    }else rect(83,80,34,4,pine)
  }else if(grey){
    for(const x of [36,128]){
      gable(x-5,43,46,22,wall)
      for(const y of [47,80]){
        arches(x,y,36,1,12,'#717c73')
        railing(x+1,y+21,34)
      }
    }
    railing(77,68,46)
  }else{
    for(const x of [57,143]){
      rect(x-12,19,24,22,brick);window(x-6,22,12,14)
      gable(x-13,18,26,9,brick)
    }
    for(const x of [13,163]){
      rect(x,82,24,28,'#da9261');window(x+4,84,16,21)
      rect(x-1,80,26,4,clay)
    }
    rect(42,78,116,4,clay);rect(44,82,112,30,'#421b12a8')
    railing(44,65,112)
    for(let i=0;i<=3;i++){
      const x=43+i*38
      rect(x-3,46,6,33,brick);rect(x-4,49,8,2,cream)
      if(!upper&&option===0){rect(x-3,80,6,33,'#e49667');rect(x-4,84,8,2,cream)}
    }
    if(upper||option!==0)arches(43,80,114,upper?[1,3,5][option]:3,13,brick)
    if(!upper&&option===2)arches(43,46,114,3,12,brick)
  }
  for(const x of [13,177])for(let i=0;i<3;i++)
    pill(c,x-6+6*i,107-i*2,11,10+2*i,[pine,lagoon,'#63904e'][i])
  c.restore()
}

export function thumbnail(canvas:HTMLCanvasElement,house:House,choice:number){
  canvas.width=400;canvas.height=252
  const c=canvas.getContext('2d')!
  c.scale(2,2)
  c.fillStyle=paper;c.fillRect(0,0,200,126)
  houseArt(c,house,choice)
}

// Split the five studies across a pair of sloping ridges so each title
// and motif remains legible at postcard size. Nothing depends on the GPU.
export function hillside(canvas:HTMLCanvasElement){
  canvas.width=2160;canvas.height=1350
  const c=canvas.getContext('2d',{willReadFrequently:true})!
  c.scale(2,2)
  const rand=random(176)
  const text=(s:string,x:number,y:number,size:number,color=tea,font=face)=>{
    c.fillStyle=color;c.font='bold '+size+'px '+font;c.fillText(s,x,y)
  }
  c.fillStyle=paper;c.fillRect(0,0,1080,675)
  c.save();c.beginPath();c.rect(24,24,1032,627);c.clip()
  c.fillStyle='#f9e3b4';c.fillRect(0,0,1080,675)
  pill(c,846,60,106,106,'#d78249')
  for(let n=0;n<6;n++){
    const base=156+n*38
    c.beginPath();c.moveTo(10,675)
    for(let x=10;x<=1070;x+=4){
      const y=base+53*Math.cos(x*.008+n*.903)+11*Math.sin(x*.032+n)+rand()*3
      c.lineTo(x,y)
    }
    c.lineTo(1070,675);c.closePath()
    c.fillStyle=['#edca94','#cfb07a','#a0ae82','#87a179','#548875',pine][n]
    c.fill()
  }
  const tree=(x:number,y:number,h:number,tone:string)=>{
    c.fillStyle=tea;c.fillRect(x-2,y-h,4,h)
    pill(c,x-.19*h,y-h*1.19,.38*h,.96*h,tone)
    c.beginPath();c.moveTo(x,y-h*.102);c.lineTo(x,y-h*.971)
    for(let j=0;j<4;j++){
      c.moveTo(x,y-h*(.36+j*.137));c.lineTo(x+(j%2?1:-1)*h*.136,y-h*(.477+j*.137))
    }
    c.strokeStyle=tea;c.lineWidth=1.41;c.stroke()
  }
  function hedges(y:number){
    for(let n=0;n<90;n++){
      const x=21+n*12,h=12+rand()*43
      pill(c,x-h*.5,y-h*.46,h,h,pine)
    }
    c.fillStyle=pine;c.fillRect(0,y+6,1080,675-y)
  }
  hedges(293)
  for(const [x,y,h] of [[52,298,108],[97,294,75],[167,299,121],[207,298,65],[536,295,113],[940,299,82],[1018,298,144]])
    tree(x,y,h,rand()>.47?lagoon:'#d6863b')
  function study(i:number,x:number,y:number,scale:number){
    const house=houses[i]
    c.save();c.translate(x-100*scale,y-119*scale);c.scale(scale,scale)
    houseArt(c,house,house.answer)
    c.restore()
    c.textAlign='center'
    const name=byId(house.id).name
    text(name,x,y+35,26,cream)
    text(house.old,x,y+56,15,'#b8d6b0')
  }
  study(1,372,294,1.33);study(4,747,294,1.33)
  c.fillStyle='#143b36';c.fill(new Path2D('M0 415Q368 352 563 403T1080 383V674H0Z'))
  for(let i=0;i<1300;i++){
    c.fillStyle=rand()<.5?'#5d8e6344':'#d6c69426'
    c.fillRect(rand()*1080,419+rand()*260,rand()*7,1.6)
  }
  for(const [x,h] of [[62,154],[358,119],[384,80],[687,128],[726,86],[1023,111]])
    tree(x,544,h,rand()>.37?lagoon:'#c47843')
  study(0,211,542,1.48);study(2,542,542,1.48);study(3,876,542,1.48)
  c.textAlign='left'
  text('月轮山居图',68,101,57)
  text('之 江 校 区    /    山 居 速 写    ·    五 景',72,137,17)
  pill(c,378,57,36,52,brick)
  text('之',387,79,18,cream);text('江',387,98,18,cream)
  c.fillStyle='#f2d28d';c.fillRect(60,616,960,1)
  text('求是之城    ·    浙江大学之江校区',62,638,14,cream)
  c.textAlign='right';text('Z H I J I A N G    /    0 5',1016,638,14,cream,'Georgia')
  c.restore()
  c.strokeStyle=tea;c.lineWidth=2;c.strokeRect(16,16,1048,643)
}
