import {stories} from '../../activities/study/margins'
import {download} from '../ui'
import {pad} from '../../format'
import {rng,TAU} from '../../math'

// Original, printable lending slip. No screenshots or names from the save.
export function saveLibraryCard(index:number,best:number){
  const v=stories[index],paper=document.createElement('canvas')
  paper.width=1080;paper.height=1480
  const c=paper.getContext('2d')!,random=rng(3876+index)
  const milk='#f7efda',ink=v.ink,slate='#263534',red='#b64c31'
  function box(x:number,y:number,w:number,h:number,color:string){
    c.fillStyle=color;c.fillRect(x,y,w,h)
  }
  function type(str:string,x:number,y:number,font:string,tint=slate,align:CanvasTextAlign='left',w=920){
    c.font=font;c.fillStyle=tint;c.textAlign=align;c.fillText(str,x,y,w)
  }
  box(0,0,1080,1480,milk)
  box(0,0,1080,426,ink)
  c.lineWidth=3;c.strokeStyle=milk;c.strokeRect(38,38,1004,350)
  type('求 是 之 城    /    玉 泉 分 馆',82,106,'bold 31px "Microsoft YaHei"',milk)
  type('YUQUAN   ·   N° '+pad(index+1),998,106,'bold 28px monospace',milk,'right')
  c.save()
  c.beginPath();c.rect(40,145,1000,245);c.clip()
  c.beginPath();c.arc(774,257,86,0,TAU);c.fillStyle='#edb86e';c.fill()
  for(let i=0;i<380;i++){
    const x=random()*1080,y=306+Math.sin(x*.011)*34+random()*44
    c.beginPath();c.arc(x,y,16+random()*25,0,TAU);c.fillStyle='#fff6d611';c.fill()
  }
  box(149,217,782,183,milk)
  box(135,208,810,15,milk)
  box(365,178,350,39,milk)
  box(409,163,262,16,milk)
  c.beginPath();c.moveTo(401,164);c.lineTo(540,133);c.lineTo(679,164);c.fillStyle='#edb86e';c.fill()
  for(let i=0;i<18;i++)for(let j=0;j<5;j++){
    const x=158+i*42.88,y=231+j*29.9
    box(x,y,36.72,19.65,ink);box(x+17,y,2.67,19.65,milk)
    box(x,y+4.7,37,1.96,milk)
  }
  box(253,315,574,97,milk);box(238,307,604,9,milk)
  type('图   书   馆',540,345,'33px Brush,serif',ink,'center')
  for(let i=0;i<9;i++)box(276+i*59.2,353,52.31,42,ink)
  c.restore()
  type('漂 流 借 书 卡',81,513,'bold 30px "Microsoft YaHei"',ink)
  type(v.name,78,618,'bold 81px "Microsoft YaHei"',slate)
  type('架 号    /   地 点',82,715,'bold 26px "Microsoft YaHei"',ink)
  type('书 名',466,715,'bold 26px "Microsoft YaHei"',ink)
  type('索 书 号',993,715,'bold 26px "Microsoft YaHei"',ink,'right')
  box(80,735,920,4,ink)
  for(const [i,{to,code,title}] of v.entries.entries()){
    const y=799+i*87
    type(to.level+'F   '+to.room,82,y,'bold 34px "Microsoft YaHei"',slate,'left',356)
    type(title,466,y,'33px "Microsoft YaHei"',slate,'left',295)
    type(code,994,y,'bold 34px monospace',ink,'right')
    box(80,y+25,920,1.8,'#7775688c')
  }
  type('寻书用时   '+best.toFixed(1)+' 秒',82,1284,'bold 39px "Microsoft YaHei"',ink)
  type('书已归架，故事留在这里。',82,1356,'34px "Microsoft YaHei"',slate)
  type('YUQUAN   /   AFTER CLASS     •     '+v.entries.map(v=>v.code.split(' ')[1]).join('  '),82,1420,'bold 21px monospace',ink)
  c.save();c.translate(865,1308);c.rotate(-.19)
  c.strokeStyle=red
  for(const r of [119,105]){c.lineWidth=r>110?7:2;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()}
  type('玉 泉',0,-42,'bold 29px "Microsoft YaHei"',red,'center')
  type(v.sticker,0,18,'bold 51px "Microsoft YaHei"',red,'center')
  type('已 集 齐',0,66,'bold 24px "Microsoft YaHei"',red,'center')
  c.restore()
  for(let j=0;j<73000;j++)box(random()*1080,random()*1480,1.77,2.14,random()>.6?'#fffef039':'#4d290713')
  download(paper.toDataURL('image/jpeg',.94),'求是之城-漂流借书卡-'+v.name+'.jpg')
}
