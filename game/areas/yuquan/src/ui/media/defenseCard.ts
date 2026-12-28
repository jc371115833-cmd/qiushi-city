import {download} from '../ui'
import {pad} from '../../format'
import {type PaperDefense,passMark,questions,recipients} from '../../activities/study/defense'
import {rng} from '../../math'

export function saveReport(r:PaperDefense){
  if(!r.end)return
  const canvas=document.createElement('canvas')
  canvas.width=1080;canvas.height=1440
  const c=canvas.getContext('2d')!,ink='#11374e',rust='#ba502c',sand='#f9f1db',light='#99dfd5',gold='#ffca4e',random=rng(2015117)
  const rect=(x:number,y:number,w:number,h:number,paint:string)=>{c.fillStyle=paint;c.fillRect(x,y,w,h)}
  function label(str:string,x:number,y:number,size:number,paint=ink,align:CanvasTextAlign='left',face='Microsoft YaHei',limit=930){
    c.textAlign=align;c.fillStyle=paint;c.font='bold '+size+'px "'+face+'",sans-serif';c.fillText(str,x,y,limit)
  }
  rect(0,0,1080,1440,sand);rect(0,0,1080,414,ink)
  label('GTA：求是之城     /     玉泉校区',72,98,34,sand)
  label('117  •  YUQUAN',1004,98,31,light,'right','Arial')
  rect(72,139,930,2,'#5b8190')
  label('纸飞机答辩',64,279,102,sand)
  label('邵逸夫科学馆   ·   第 117 讲',74,354,37,light)
  function piece(points:number[][],color:string){
    c.beginPath();for(const [x,y] of points)c.lineTo(x,y)
    c.closePath();c.fillStyle=color;c.fill()
  }
  piece([[677,242],[982,165],[788,312]],sand)
  piece([[788,312],[982,165],[817,381]],'#98c6d2')
  piece([[817,381],[828,300],[866,324]],'#418696')
  piece([[828,300],[982,165],[915,375]],gold)
  label(String(r.score),64,614,165,ink,'left','Race')
  label('总成绩  /  100',74,678,34)
  label('投递成功   '+r.delivered+' / 5',984,543,40,ink,'right')
  label('穿过金环   '+r.results.reduce((n,v)=>n+v.rings,0)+' / 10',984,619,40,ink,'right')
  label('FLIGHT   LOG    /    飞行记录',73,785,26,rust)
  rect(72,809,929,5,ink)
  r.results.forEach((v,i)=>{
    const yy=873+84*i,a=recipients[i]
    label(pad(i+1),73,yy,39,ink,'left','Race')
    label(pad(a.row)+' 排 '+pad(a.number)+' 座',167,yy,31)
    label(questions[i].name,413,yy,30,ink,'left','Microsoft YaHei',280)
    label(v.hit?'送达':'错过',821,yy,31,v.hit?'#217360':rust,'right')
    label('+'+v.points,989,yy,39,ink,'right','Race')
    rect(72,yy+23,929,2,'#c5b9a2')
  })
  label(r.score>=passMark?'论 DDL 与升力的关系，答辩通过。':'折痕是飞行的起点。下节课继续！',72,1333,31)
  label('GTA：求是之城  ·  游戏纪念卡',72,1390,25,'#6a726e')
  c.translate(865,1324);c.rotate(-.126)
  c.strokeStyle=rust;c.lineWidth=6
  c.strokeRect(-128,-55,258,102);c.lineWidth=2;c.strokeRect(-119,-46,240,84)
  label(r.score===100?'满分下课':r.score>=passMark?'顺利下课':'下次一定',0,12,43,rust,'center')
  c.resetTransform()
  for(let i=0;i<80000;i++)rect(random()*1080,random()*1440,1.8,2.34,i%2?'#51301f0b':'#ffefcf25')
  download(canvas.toDataURL('image/jpeg',.943),'求是之城-纸飞机答辩-'+r.score+'分.jpg')
}
