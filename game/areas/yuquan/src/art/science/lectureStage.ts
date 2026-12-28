import * as T from 'three'
import {Batch,canvasMap} from '../core/mesh'
import type {Surfaces} from '../core/surfaces'
import {Front} from '../core/front'
import {lectureFinish,linen,mahogany,brass,wood} from './lectureFinish'
import {roomHalf,stageY as y,frontStage as d,stageRun,stageSteps,stageWidth,desk,pit} from '../../world/buildings/scienceHall'

function projection(root:T.Group){
  const map=canvasMap(1344,756,c=>{
    c.fillStyle='#f7f4eb';c.fillRect(0,0,1344,756)
    const blue='#154776',copper='#b66a3f'
    c.fillStyle=blue;c.fillRect(0,0,21,756)
    c.fillRect(114,146,1112,3)
    c.fillStyle=copper;c.fillRect(114,146,141,5)
    c.font='bold 32px "Microsoft YaHei"';c.fillStyle=blue
    c.fillText('GTA：求是之城   /   玉泉公开课',114,108)
    c.font='bold 24px Arial';c.fillText('SHAW   •   117',1063,106)
    c.font='bold 107px "Microsoft YaHei"';c.fillStyle='#153657';c.fillText('纸飞机答辩',104,348)
    c.font='bold 40px "Microsoft YaHei"';c.fillStyle=copper
    c.fillText('论   D D L   与   升 力   的 关 系',114,453)
    c.font='29px "Microsoft YaHei"';c.fillStyle='#435770'
    c.fillText('主讲人    /    下一位走上讲台的同学',114,583)
    c.strokeStyle='#9ea3a2';c.lineWidth=2;c.setLineDash([9,9])
    c.beginPath();c.moveTo(831,610);c.bezierCurveTo(1090,477,708,469,866,451);c.quadraticCurveTo(919,446,965,381);c.stroke()
    c.translate(918,246)
    const piece=(fill:string,points:number[][])=>{
      c.fillStyle=fill;c.beginPath();for(const [x,y] of points)c.lineTo(x,y)
      c.closePath();c.fill()
    }
    piece('#5786a5',[[0,68],[280,0],[89,133]])
    piece('#bb6b41',[[88,129],[280,0],[102,205]])
    piece(blue,[[114,122],[280,0],[195,208]])
    piece('#203e57',[[114,121],[102,205],[138,144]])
  })
  const screen=new T.Mesh(new T.PlaneGeometry(8.217,4.622),new T.MeshBasicMaterial({map,fog:false}))
  screen.position.set(0,4.632,-35.116)
  root.add(screen)
  return screen
}
export function lectureStage(s:Surfaces,b:Batch,root:T.Group){
  const mat=lectureFinish(),g=b.get(mat.plain),lit=b.get(s.lit),rug=b.get(mat.carpet)
  const width=2*roomHalf
  g.box(0,(y+pit)/2,-d-3.228,width,y-pit,6.456,'#593032')
  rug.box(0,y-.035,-d-3.22,width,.07,6.465,'#ad3640',0,2.1)
  g.box(0,y-.09,-d+.006,width,.029,.029,brass)
  for(const u of stageSteps)for(let j=0;j<5;j++){
    const h=(j+1)*.122,z=-d+stageRun*(1-(j+.5)/5)
    g.box(u,pit+h*.5-.014,z,stageWidth,h,stageRun/5,'#762733')
    rug.box(u,pit+h-.016,z+.012,stageWidth,.032,stageRun/5+.026,'#ba343f',0,1.91)
    g.box(u,pit+h-.033,z+.166,stageWidth,.021,.019,brass)
  }
  g.box(0,5.309,-35.554,21.596,8.823,.542,'#d7c4aa')
  g.box(0,4.411,-35.258,8.978,6.085,.199,'#1a1920')
  g.box(0,7.211,-35.12,8.858,.275,.244,'#514443')
  for(const side of [-1,1]){
    const t=4.442
    g.box(side*t,4.421,-35.133,.355,6.579,.35,linen)
    for(let j=0;j<7;j++){
      g.box(side*(t+.437+.564*j),4.584,-35.148+.067*j,.564,6.297,.399,j%2?'#ebdec9':'#f4e9d5',-.114*side)
    }
    g.box(side*9.69,4.857,-35.943,2.376,7.476,2.507,'#dcd0ba')
    g.box(side*8.617,4.892,-34.632,.417,7.374,.295,linen)
    g.box(side*9.109,4.923,-34.468,.452,6.892,.241,'#d4bf9d')
    g.box(side*9.909,4.934,-34.324,1.25,6.99,.123,'#f7e9d3')
    g.box(side*9.911,3.326,-34.191,.971,3.724,.142,mahogany)
    g.box(side*9.936,3.363,-34.074,.831,3.495,.127,'#292629')
    for(let j=0;j<31;j++)g.box(side*9.931,1.697+j*.112,-34.008,.852,.019,.015,'#514c49')
    g.box(side*8.863,y+.235,-30.981,.955,.47,.664,'#252429')
    for(let j=-3;j<=3;j++)g.box(side*8.863,y+.226+j*.048,-30.637,.854,.014,.014,'#494646')
  }
  g.box(0,8.457,-30.321,width,1.919,1.072,linen)
  g.box(0,8.364,-29.723,width,1.207,.134,'#ad252b')
  g.box(0,7.659,-30.023,width,.188,.628,'#c3ae90')
  const banner=new Front([-10,-29.635],[10,-29.635])
  banner.panel(root,10,8.408,0,15.13,1.034,'求 是 之 城    玉 泉 校 园 创 意 飞 行 交 流 会',{color:'#fff9da',width:1380,emissive:.52})
  for(let j=-4;j<=4;j++)lit.pole(j*2.321,7.478,-30.189,.106,.124,.102,'#fff3d2',14)
  const {u,d:v,w,l}=desk
  g.box(u,y+.076,-v,w-.091,.149,l-.047,mahogany)
  g.box(u,y+.528,-v,w-.388,.886,l-.189,wood)
  g.box(u,y+.591,-v+.258,w-.283,.91,.094,mahogany)
  g.box(u,y+.616,-v+.306,w-.39,.767,.038,wood)
  g.box(u,y+1.049,-v,w,.16,l,mahogany)
  g.box(u,y+1.112,-v,w+.029,.042,l+.028,brass)
  g.box(u,y+1.142,-v,w+.029,.047,l+.028,wood)
  g.flat(u+.125,y+1.169,-v,.211,.296,'#ffefd0',.256)
  const plaque=new Front([u-.45,-v+.342],[u+.45,-v+.342])
  plaque.panel(root,.45,y+.672,0,.796,.253,'求 是 之 城',{color:'#ffdeb3',sub:'YUQUAN',emissive:.591,width:256})
  g.rod([u-.474,y+1.181,-v+.118],[u-.417,y+1.546,-v+.068],.016,.014,'#28201d',7)
  g.rod([u-.417,y+1.546,-v+.068],[u-.241,y+1.646,-v-.143],.014,.018,'#312a29',7)
  g.ellipsoid(u-.241,y+1.648,-v-.145,.05,.056,.062,'#201f20')
  return projection(root)
}
