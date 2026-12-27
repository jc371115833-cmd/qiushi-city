import {download} from '../ui'
import {pad} from '../../format'
import {displacement,patterns,count,passScore,type Print,type WaveRun} from '../../activities/study/pendulum'
const golden='#ffda53',mint='#83f2d0',paper='#f9f5e6',ink='#102b32'
const face='"Microsoft YaHei","PingFang SC",sans-serif'
export function trace(c:CanvasRenderingContext2D,w:number,h:number,shot:Print,light=false){
  const {stage,t}=shot,{phase,tolerance}=patterns[stage]
  const unit=w/count,r=Math.min(h*.076,unit*.225)
  const x=(i:number)=>(i+.5)*unit,y=(i:number,v:number)=>h*(.5-.38*displacement(i,v))
  const hits=(i:number)=>Math.abs(displacement(i,t)-displacement(i,phase))<=tolerance
  const green=light?'#146e60':mint,lime=light?'#ac5d25':golden
  c.save();c.lineCap='round';c.lineJoin='round'
  c.lineWidth=1;c.strokeStyle=light?'#22484332':'#ecfff12a'
  c.beginPath()
  for(let j=0;j<count;j++){
    c.moveTo(x(j),.074*h);c.lineTo(x(j),.926*h)
  }
  c.moveTo(.2*unit,h*.5);c.lineTo(w-.2*unit,h*.5);c.stroke()
  // Angular displacement, not displacement in centimetres. A short bob
  // can be in the same phase as a long one.
  for(const ghost of [true,false]){
    const stamp=ghost?phase:t
    c.strokeStyle=ghost?(light?'#1e383899':'#ecf9ffae'):lime
    c.lineWidth=ghost?r*.275:r*.45;c.setLineDash(ghost?[r*.6,r*.75]:[])
    c.beginPath()
    for(let j=0;j<count;j++)c.lineTo(x(j),y(j,stamp))
    c.stroke();c.setLineDash([])
    for(let j=0;j<count;j++){
      const good=hits(j),tone=good?green:lime
      c.beginPath();c.arc(x(j),y(j,stamp),r*(ghost?1.17:.8),0,Math.PI*2)
      if(ghost){c.strokeStyle=light?'#738785':'#f7fffc';c.stroke();continue}
      c.fillStyle=tone;c.shadowColor=tone;c.shadowBlur=good&&!light?r*1.627:0;c.fill();c.shadowBlur=0
    }
  }
  c.restore()
}
export function takePlate(scene:HTMLCanvasElement){
  const c=document.createElement('canvas')
  c.width=1140;c.height=397
  const ctx=c.getContext('2d')!
  // The physical lens is sized to hold the full row on a narrow phone.
  const h=Math.min(scene.height,scene.width*c.height/c.width),w=h*c.width/c.height
  const y=Math.max(0,Math.min(scene.height-h,scene.height*.423-h/2))
  ctx.drawImage(scene,(scene.width-w)*.5,y,w,h,0,0,c.width,c.height)
  return c
}
export function wavePoster(r:WaveRun,plates:HTMLCanvasElement[]){
  if(plates.length!==3||r.state!=='finish')return
  const paperSheet=document.createElement('canvas')
  paperSheet.width=1280;paperSheet.height=1800
  const c=paperSheet.getContext('2d')!
  c.fillStyle=paper;c.fillRect(0,0,1280,1800)
  function text(s:string,x:number,y:number,size:number,color:string,right=false,font=face){
    c.font='bold '+size+'px '+font;c.fillStyle=color;c.textAlign=right?'right':'left';c.fillText(s,x,y)
  }
  c.fillStyle=ink;c.fillRect(0,0,1280,258)
  text('GTA：求是之城     /     永谦数学大楼',66,79,29,mint)
  text('摆波快照',62,201,94,paper)
  text('我的同步率',1195,73,28,mint,true)
  text(Math.round(r.score/45*100)+'%',1208,201,131,golden,true,'Race,Arial')
  for(const [i,shot] of r.frames.entries()){
    const top=309+i*464
    c.save();c.beginPath();c.roundRect(68,top,1144,348,12);c.clip()
    c.drawImage(plates[i],68,top-25,1144,398)
    c.fillStyle='#081f26dc';c.fillRect(86,top+18,107,53)
    text('0'+(i+1),105,top+58,42,paper,false,'Race,Arial')
    c.restore()
    c.save();c.translate(340,top+359);trace(c,622,77,shot,true);c.restore()
    text(patterns[i].title,72,top+393,41,ink)
    text('T  +  '+shot.t.toFixed(2)+' s',74,top+427,24,'#476563')
    text(pad(shot.hits)+' / 15',1207,top+417,63,ink,true,'Race,Arial')
  }
  c.fillStyle=ink;c.fillRect(0,1705,1280,95)
  text('玉泉校区      ·      十五只摆，四十八秒重逢',68,1765,28,paper)
  text(r.result+'    /    '+r.score+' 分',1202,1766,31,r.score>=passScore?golden:mint,true)
  download(paperSheet.toDataURL('image/jpeg',.95),'求是之城-摆波快照-'+r.score+'分.jpg')
}
