import {byId} from './campus'
import {subjects,type Subject} from './photography'

// Line drawings of the six motifs in the game, in a 160 × 100 frame.
// Both the album and the print are redrawn from IDs. No photo data or
// second WebGL context is needed, including after reloading a save.
const ink='#183f3b',brick='#b75437',shade='#783828',stone='#b2a68a'
const cream='#fff4d8',paper='#f6edce',jade='#699589',gold='#efb254'
const type='STKaiti,KaiTi,"Songti SC",SimSun,serif'
type Pen=CanvasRenderingContext2D
function motif(c:Pen,subject:Subject){
  c.save()
  const rect=(x:number,y:number,w:number,h:number,color=ink)=>{
    c.fillStyle=color;c.fillRect(x,y,w,h)
  }
  function path(d:string,color=ink){
    c.fillStyle=color;c.fill(new Path2D(d))
  }
  function disc(x:number,y:number,r:number,color:string){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
  }
  function text(value:string,x:number,y:number,size:number,font=type){
    c.font='bold '+size+'px '+font
    c.textBaseline='middle';c.textAlign='center';c.fillStyle=ink
    c.fillText(value,x,y)
  }
  function window(x:number,y:number,w:number,h:number){
    rect(x-w/2-1,y-1,w+2,h+2,shade);rect(x-w/2,y,w,h)
    rect(x-.35,y,.7,h,stone);rect(x-w/2,y+h*.36,w,.7,stone)
    rect(x-w/2-1.6,y+h,w+3.2,1.4,cream)
  }
  function rail(x:number,y:number,w:number){
    rect(x,y,w,1.3);rect(x,y+8,w,2)
    for(let j=0;j<=w;j+=3)rect(x+j,y,1,8)
  }
  function arch(x:number,y:number,r:number,h:number,color:string){
    rect(x-r,y,2*r,h,color)
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,Math.PI,2*Math.PI);c.fill()
  }
  function tree(x:number,y:number,s:number,color:string){
    c.save();c.translate(x,y);c.scale(s,s)
    path('M0 0L-2-21L-13-31L-9-47L-1-55L11-49L15-33L9-24L2-21L1 0Z',color)
    path('M1 0L-1 0L0-25L-8-37L0-29L2-45L2-32L9-39L2-28Z',ink)
    c.restore()
  }
  rect(0,0,160,100,cream)
  c.beginPath();c.rect(0,0,160,100);c.clip()
  const sun=subject.id==='chapel'?39:121
  disc(sun,26,16,gold)
  path('M0 49L12 47L36 31L41 34L47 32L65 44L92 41L105 31L112 34L131 27L160 46V100H0Z','#bdc9a9')
  path('M0 57L16 44L36 54L64 46L83 57L103 53L133 46L149 36L160 39V100H0Z',jade)
  for(const x of [10,19,143,154])tree(x,88,x%2?.84:1.19,ink)
  rect(0,87,160,15,ink)
  switch(subject.id){
    case 'gate':
      rect(22,47,113,41,ink);rect(22,47,110,4,stone)
      for(let i=0;i<13;i++)disc(25+7*i,46-i%3,5+i%2,ink)
      rect(33,54,72,30,stone);rect(34,55,70,28,cream)
      text('浙 江 大 学',69,62,7);text('之 江 学 院',69,74,10)
      rect(115,31,14,57,stone);rect(118,31,7,57,paper)
      for(let i=0;i<5;i++)rect(115,39+i*10,14,.65,shade)
      path('M115 37L108 20H136L129 37Z',stone)
      for(let i=0;i<5;i++){
        c.save();c.translate(122+(i-2)*2.8,35);c.rotate((i-2)*.23)
        path('M0 0Q-4-6 0-14Q4-6 0 0Z',cream);c.restore()
      }
      rect(107,17,30,3,ink);rect(111,14,22,3,paper)
      rect(111,82,22,6,paper)
      for(let i=0;i<5;i++)rect(137+4*i,71,2,16,cream)
      rect(136,69,20,3,brick)
      break
    case 'clock':
      rect(20,69,120,18,brick);rect(19,68,122,2,shade)
      for(const x of [26,36,46,114,124,134])window(x,74,4,8)
      rect(52,33,56,54,brick);rect(70,14,20,21,brick);rect(74,5,12,10,brick)
      rect(76,8,8,5);rect(73,4,14,1.5);rect(68,14,24,2);rect(69,33,22,1.5)
      for(const x of [52,69,89,106]){
        rect(x,31,2,56,shade);rect(x-.7,29,3.4,3,brick)
      }
      for(const x of [61,99])for(const y of [39,56,73])window(x,y,5.8,10)
      rect(76,38,8,18,paper)
      for(let i=0;i<4;i++)text('经济学馆'[i],80,40.7+i*4.2,4.2)
      disc(80,24.6,8.4,ink);disc(80,24.6,7.3,cream)
      for(let i=0;i<12;i++){
        c.save();c.translate(80,24.6);c.rotate(i*Math.PI/6)
        rect(-.31,-6.7,.62,1.6);c.restore()
      }
      path('M76 22L80 24L85 21L80 25.5Z')
      window(80,59,5,6)
      arch(80,78,9.5,9,stone);arch(80,78,8,9,ink)
      break
    case 'main':
      rect(21,34,118,54,brick)
      path('M16 35L31 20H129L144 35Z')
      rect(20,34,120,2.5,cream)
      for(const x of [30,44,58,102,116,130]){
        window(x,40,7,9);window(x,54,7,10);window(x,71,7,12)
      }
      arch(80,46,11,11,cream);arch(80,46,9.5,11,ink)
      rect(79,36,2,19,stone);rect(71,44,18,1,stone)
      rect(70,66,20,22);rect(79.5,66,1,22,stone)
      for(const x of [42,64,96,118]){
        rect(x-2.2,65,4.4,21,cream);rect(x-3.5,64,7,3,stone)
        rect(x-3.5,84,7,3,stone)
      }
      rail(35,49,90);rect(34,57,92,7,cream)
      text('S E V E R A N C E   H A L L',80,60.8,4.9,'Georgia,serif')
      break
    case 'chapel':
      rect(107,27,33,61,stone);rect(105,25,37,3)
      path('M103 24L115 15H132L144 24Z')
      for(const x of [118,129])arch(x,37,3.4,12,ink)
      rect(107,54,33,2,cream)
      path('M23 88V51L68 23L113 51V88Z',stone)
      path('M18 50L68 19L118 50L114 53L68 25L22 53Z')
      for(const x of [32,47,89,104])arch(x,64,4.5,17,ink)
      arch(68,48,12,11,paper);arch(68,48,10.4,10,ink)
      for(const x of [63,68,73])rect(x-.6,39,1.2,19,stone)
      for(const y of [47,52])rect(58,y,20,1,stone)
      arch(68,74,13,14,cream);arch(68,74,10.4,14,ink)
      rect(60,65,16,5,cream);text('都克堂',68,67.6,4)
      break
    case 'library':
      rect(18,36,124,52,brick)
      path('M14 36L30 24H130L146 36Z')
      path('M47 36L80 18L113 36Z',cream);path('M56 34L80 22L104 34Z',shade)
      rect(16,35,128,2,cream)
      for(let x=18;x<142;x+=4)rect(x,37,2,2,paper)
      for(const x of [29,49,111,131]){window(x,41,15,20);window(x,68,9,13)}
      window(80,41,32,20)
      for(const x of [71,89])rect(x,41,1,20,stone)
      for(const x of [63,95])rect(x-1.5,40,3,37,cream)
      rect(70,72,20,16);rect(79.5,71,1,16,stone)
      rect(69,66,22,6,cream);text('館 書 圖',80,69,4)
      rail(59,55,42);rect(57,64,46,2,stone)
      for(let i=0;i<4;i++)rect(67-4*i,84+2*i,26+8*i,1.3,stone)
      break
    case 'villa':
      rect(27,37,106,51,brick)
      path('M19 39L30 20H130L141 39Z')
      for(const x of [58,102]){
        c.save();c.translate(x,0)
        path('M-9 28V17L0 12L9 17V28Z',brick)
        path('M-11 18L0 10L11 18V20L0 14L-11 20Z',shade)
        window(0,19,10,8);c.restore()
      }
      for(const x of [49,80,111]){
        window(x,42,11,13)
        arch(x,73,15,15,stone);arch(x,73,13,15,shade)
        window(x,69,13,17);rect(x-2,57,4,4,paper)
      }
      for(const x of [33.5,64.5,95.5,126.5]){
        rect(x-2,35,4,23,shade);rect(x-3,34,6,2,cream);rect(x-3,72,6,2,cream)
      }
      rail(32,49,96)
      break
  }
  tree(8,94,.82,brick);tree(151,94,.68,gold)
  rect(23,88,114,.8,cream);rect(32,91,96,.6,stone)
  c.restore()
}

function page(width:number,height:number){
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  return canvas
}
export function vignette(subject:Subject){
  const canvas=page(480,300),c=canvas.getContext('2d')!
  c.scale(3,3);motif(c,subject)
  canvas.setAttribute('aria-hidden','true')
  return canvas
}

export function ticket(id:string|undefined){
  const subject=subjects.find(s=>s.id===id)??subjects[1]
  const canvas=page(1280,524),c=canvas.getContext('2d')!
  c.fillStyle=paper;c.fillRect(0,0,1280,524)
  c.fillStyle=ink;c.fillRect(0,0,1280,88)
  c.font='bold 37px '+type;c.fillStyle=cream
  c.fillText('之 江  /  月轮放映会',46,56)
  c.textAlign='right';c.font='bold 28px Georgia,serif'
  c.fillText('Z H I J I A N G     ·     C I N E M A',1230,54)
  c.save();c.translate(42,126);c.scale(3.5,3.5)
  motif(c,subject);c.restore()
  c.textAlign='left';c.font='bold 76px '+type;c.fillStyle=ink;c.fillText('之江一日',655,220)
  c.fillStyle=brick;c.font='bold 34px '+type;c.fillText('小礼堂　/　都克堂',662,298)
  c.fillStyle=ink;c.fillRect(658,336,350,2)
  c.font='30px '+type
  c.fillText('票面　'+subject.title,661,395)
  c.fillText('求是之城 · 游戏纪念票',661,460)
  c.strokeStyle=jade;c.lineWidth=3;c.setLineDash([7,9])
  c.beginPath();c.moveTo(1064,90);c.lineTo(1064,520);c.stroke()
  c.setLineDash([]);c.textAlign='center'
  c.font='bold 27px Georgia,serif';c.fillText('ADMIT',1170,168)
  c.font='bold 102px Georgia,serif';c.fillStyle=brick
  c.fillText('0'+(subjects.indexOf(subject)+1),1170,287)
  c.font='bold 31px '+type;c.fillStyle=ink;c.fillText('纪 念',1170,365)
  for(let i=0;i<25;i++)c.fillRect(1098+i*6,402,i%3?2:5,64)
  return canvas
}

export function folio(){
  // A printable page is read back as PNG. Keep its line antialiasing
  // independent of whether the live 3D view is using the GPU.
  const canvas=page(1440,1920),c=canvas.getContext('2d',{willReadFrequently:true})!
  c.fillStyle=paper;c.fillRect(0,0,1440,1920)
  c.lineWidth=4;c.strokeStyle=ink;c.strokeRect(40,40,1360,1840)
  c.lineWidth=1;c.strokeRect(50,50,1340,1820)
  c.fillStyle=ink;c.font='bold 89px '+type;c.fillText('月 轮 拾 景',115,183)
  c.font='bold 29px Georgia,serif';c.fillText('Z H I J I A N G    /    0 1 — 0 6',120,246)
  c.textAlign='right';c.font='bold 40px '+type;c.fillText('浙江大学 · 之江校区',1320,169)
  c.fillStyle=brick;c.font='31px '+type;c.fillText('求是之城　古建复拍纪念',1320,240)
  c.textAlign='left'
  subjects.forEach((subject,i)=>{
    c.save();c.translate(115+(i%2)*630,310+Math.floor(i/2)*494)
    c.lineWidth=1.8;c.strokeRect(-10,-10,600,457)
    c.save();c.scale(3.625,3.625);motif(c,subject);c.restore()
    c.fillStyle=brick;c.font='bold 33px Georgia,serif';c.fillText('0'+(i+1),6,419)
    c.fillStyle=ink;c.font='bold 38px '+type;c.fillText(byId(subject.id).name,74,421)
    c.textAlign='right';c.font='29px '+type;c.fillText(subject.title,574,420)
    c.restore()
  })
  c.textAlign='center';c.fillStyle=ink;c.font='bold 27px Georgia,serif'
  c.fillText('·     Z H E J I A N G    U N I V E R S I T Y     ·',720,1825)
  return canvas
}
