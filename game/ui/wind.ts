import {drawingContext} from '../platform/drawing'

// A keepsake for the two-campus walk. Its illustration is drawn only on
// demand and uses no campus textures, player data or saved screenshots.
export function windPrint(){
  const ctx=drawingContext(1800,920)
  ctx.scale(2,2)
  const paper='#fff2cf',ink='#173f46',rust='#bb4a32',gold='#f9b84c'
  function block(x:number,y:number,w:number,h:number,c:string){
    ctx.fillStyle=c;ctx.fillRect(x,y,w,h)
  }
  function dot(x:number,y:number,r:number,c:string){
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=c;ctx.fill()
  }
  function draw(d:string,c:string,stroke=0){
    const p=new Path2D(d)
    if(!stroke){ctx.fillStyle=c;ctx.fill(p)}
    else {ctx.lineWidth=stroke;ctx.strokeStyle=c;ctx.stroke(p)}
  }
  const sky=ctx.createLinearGradient(70,240,795,0)
  sky.addColorStop(0,'#ffac65');sky.addColorStop(.4,'#ffdb95');sky.addColorStop(1,'#5eb8bd')
  block(0,0,900,460,paper)
  ctx.save();ctx.beginPath();ctx.rect(17,17,866,348);ctx.clip()
  ctx.fillStyle=sky;ctx.fillRect(17,17,866,348)
  dot(453,192,92,'#fff4c6')
  draw('M34 121h118l-27-6-15 1-20-8-32 10ZM310 151h220l-83-6-25 1-26-6-16 6ZM633 113h108l-28-4-20-5-30 6Z',paper)
  draw('M0 204L90 142 175 214 338 156 466 223 555 164 593 184 782 128 910 186V320H0Z','#79aca0')
  draw('M0 200L135 165 288 229 364 206 493 257 595 209 691 227 836 169 902 210V320H0Z','#43877f')
  // Lake, covered walks and the vertical fins of the research tower.
  block(350,278,550,95,'#408c8c')
  block(350,278,550,5,'#96cabc')
  for(let n=0;n<3;n++){
    const x=498+n*140,y=247-12*Math.sin(n*2)
    block(x,y,120,277-y,'#efbe82')
    for(let j=0;j<3;j++)block(x,y+4+j*10,120,6,ink)
    for(let j=0;j<13;j++)block(x+9*j,y,2,277-y,'#ffeece')
  }
  draw('M604 264V133L656 115V262Z','#e6ad69')
  draw('M656 115L711 140V266H656Z',ink)
  for(let j=0;j<9;j++){
    const x=608+5.5*j,y=135-1.9*j
    block(x,y,3,257-y,'#376471')
    block(658+6*j,120+2.72*j,2,139-2.72*j,'#be915b')
  }
  for(let j=0;j<16;j++){
    const y=124+j*8.4
    draw('M604 '+(y+(16-j))+'L656 '+y+'L711 '+(y+1.4*(16-j)),'#f6d692',1.2)
  }
  block(596,257,121,19,paper)
  for(let j=0;j<9;j++){
    const x=604+13*j
    dot(x,268,5,ink);block(x-5,268,10,9,ink)
  }
  // Brick clock tower and its stepped archway.
  block(62,245,324,60,rust);block(60,241,330,6,ink)
  block(150,190,148,105,rust);block(147,188,154,5,ink)
  block(184,148,80,137,'#d85c37');block(181,144,86,6,ink)
  block(198,131,52,13,rust);block(195,128,58,4,ink)
  for(let n=0;n<3;n++)block(202,133+4*n,44,2,ink)
  for(let j=0;j<12;j++){
    const x=75+26*j
    if(x>178&&x<262)continue
    for(const y of x>145&&x<300?[200,225,250]:[256]){
      block(x,y,12,21,paper);block(x+2,y+1,8,19,ink);block(x+5,y+1,1.5,19,paper)
    }
  }
  dot(224,182,24,ink);dot(224,182,20,paper)
  for(let i=0;i<12;i++)dot(224+17*Math.cos(i*Math.PI/6),182+17*Math.sin(i*Math.PI/6),1.3,ink)
  draw('M214 175L224 182L234 173',ink,3)
  block(218,211,12,30,paper)
  ctx.textAlign='center';ctx.fillStyle=ink;ctx.font='bold 7px serif'
  Array.from('经济学馆').forEach((letter,i)=>ctx.fillText(letter,224,218+7*i))
  dot(224,278,32,paper);block(192,278,64,26,paper)
  dot(224,278,27,ink);block(197,278,54,25,ink)
  dot(224,278,19,'#f2ba6d');block(205,278,38,24,'#f2ba6d')
  draw('M0 298H350Q420 294 488 335L583 366H0Z',ink)
  draw('M205 298H243L277 374H159Z',paper)
  for(let i=0;i<6;i++)block(157,301+i*i*1.75,140,1+i*.46,ink)
  let seed=71
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let i=0;i<80;i++){
    const x=422+random()*468
    block(x,282+random()*82,3+random()*43,random()*2+.5,i%5?'#aad4b995':'#ffdd91')
  }
  for(const [x,y,r] of [[55,190,57],[100,242,30],[357,245,35],[388,285,22],[797,246,25],[848,227,33],[883,190,51]]){
    block(x-4,y,8,(x<400?316:278)-y,ink)
    for(let i=0;i<42;i++){
      const a=random()*Math.PI*2,b=random()*r
      dot(x+Math.cos(a)*b,y+Math.sin(a)*b,r*(.21+random()*.32),x<140?
        ['#923e32','#c25229','#de6b32','#fd983d'][i%4]:[ink,'#315e55','#366c56','#6a904f'][i%4])
    }
  }
  draw('M614 333L905 312V380H838Z',ink)
  draw('M610 331L900 310M616 311L900 284',ink,3)
  for(let i=0;i<15;i++)block(616+i*20,310-i*1.9,3,23+i*.5,ink)
  // A single gust travels from the two leaves to the three flying kites.
  draw('M22 128C155 114 105 28 215 67S324 136 359 93C385 60 340 51 342 81S425 121 530 73',paper,2)
  ctx.save();ctx.translate(150,73);ctx.rotate(-.61)
  draw('M0 19Q-17 21-19 10L-33-9-12-4 0-34 12-4 33-9 19 10Q17 21 0 19',rust)
  draw('M0 32V-25M-24-4L0 16 24-4',paper,1.6)
  ctx.restore()
  draw('M273 100Q285 64 325 67Q313 108 273 100',ink)
  draw('M264 105Q297 90 319 72',paper,1.6)
  for(const [index,x,y,angle,size] of [[0,540,68,.3,1.1],[1,685,62,-.38,.8],[2,803,92,.6,1.2]]){
    const color=[rust,'#36527c','#177671'][index]
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(size,size)
    draw('M0 32C25 62-37 77-15 106S-5 135-31 157',paper,1.75)
    draw('M0-26L25-2 0 34-25-2Z',color)
    draw('M0-26L25-2H0L-1 34-25-2H0Z',gold)
    draw('M0-26V34M-25-2H25M0-26L25-2 0 34-25-2Z',paper,1.4)
    if(!index){dot(0,-2,10,paper);dot(0,-2,7,gold)}
    if(index===1)draw('M0-16L14-2 0 14-14-2Z',paper,2)
    if(index===2)draw('M-12 9Q0-6 12 9M-18 3Q0-14 18 3',paper,2)
    ctx.restore()
  }
  ctx.restore()
  block(17,370,866,2,ink)
  ctx.textAlign='center'
  for(const [x,title,id] of [[145,'之 江','Z H I J I A N G'],[450,'风 与 叶','W I N D   &   L E A V E S'],[755,'义 乌','Y I W U']] as const){
    ctx.fillStyle=x===450?rust:ink
    ctx.font='bold '+(x===450?33:23)+'px KaiTi, STKaiti, serif'
    ctx.fillText(title,x,414)
    ctx.font='bold 13px Georgia, serif'
    ctx.fillText(id,x,437)
  }
  for(const x of [280,620]){
    block(x-45,408,90,1,ink);dot(x,408,7,paper);dot(x,408,4,rust)
  }
  for(let i=0;i<31000;i++)block(random()*900,random()*460,random()+.4,.9,i%2?'#fffee728':'#12372c16')
  return ctx.canvas
}
