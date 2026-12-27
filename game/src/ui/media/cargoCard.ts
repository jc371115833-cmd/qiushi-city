import {pickup} from '../../activities/delivery/freight'
import type {StackRun} from '../../activities/delivery/loader'
import type {Result} from '../../state'
import {download} from '../ui'
import {duration} from '../../format'

const paper='#fffae9',ink='#132f38',ochre='#ffbf4a',stamp='#be4730'
const family='"Microsoft YaHei","PingFang SC",sans-serif'

// The strip is photographed straight from the current WebGL frame before
// the next swap. Only keep the three small crops needed by one run.
export class CargoCard{
  private run?:StackRun
  private frames:HTMLCanvasElement[]=[]
  watch(r:StackRun,screen:HTMLCanvasElement){
    if(this.run!==r){this.run=r;this.frames=[]}
    if(!r.lowering||r.progress<.48||this.frames[r.delivered])return
    const c=document.createElement('canvas')
    c.width=744;c.height=638
    const w=screen.width,h=screen.height,scale=Math.max(c.width/w,c.height/h)
    const ctx=c.getContext('2d')!
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(screen,(c.width-w*scale)/2,(c.height-h*scale)/2,w*scale,h*scale)
    this.frames[r.delivered]=c
  }
  save(result:Result){
    const score=result.cargo
    if(!score||!result.win)return
    const page=document.createElement('canvas')
    page.width=1080;page.height=1440
    const c=page.getContext('2d')!
    const box=(color:string,x:number,y:number,w:number,h:number)=>{
      c.fillStyle=color;c.fillRect(x,y,w,h)
    }
    const text=(s:string,x:number,y:number,size:number,color=ink,bold=600,max=1000,align:CanvasTextAlign='left')=>{
      c.textAlign=align;c.fillStyle=color;c.font=bold+' '+size+'px '+family
      c.fillText(s,x,y,max)
    }
    const rule=(y:number,dashed=false)=>{
      c.save()
      c.beginPath();c.moveTo(70,y);c.lineTo(1010,y)
      c.setLineDash(dashed?[11,9]:[]);c.strokeStyle=ink;c.lineWidth=dashed?2:4;c.stroke()
      c.restore()
    }
    box(ink,0,0,1080,1440)
    box(paper,32,32,1016,1376)
    box(ochre,32,32,1016,111)
    for(let i=0;i<6;i++){
      c.save();c.translate(889+24*i,121);c.transform(1,0,-.326,1,0,0)
      box(ink,0,-66,14,66);c.restore()
    }
    text('求 是 之 城     /     玉 泉 放 学 后',72,102,34,ink,800)
    text('实验室交接单',65,257,92,ink,900)
    text('师兄说就一箱',73,327,38,ink)
    text('玉泉  ·  液压楼',1006,231,33,ink,700,408,'right')
    text('YQ    /    170    —    03',1006,296,28,ink,700,408,'right')
    rule(366)
    for(const [i,v] of pickup.entries()){
      const x=73+320*i
      box(ink,x,404,296,263)
      const f=this.frames[i]||this.frames.find(Boolean)
      if(f)c.drawImage(f,x+4,408,288,255)
      else text(v.mark,x+88,574,94,paper)
      box(ink,x,657,296,64)
      text(v.mark,x+17,700,30,ochre,800)
      text(v.label,x+89,700,31,paper,700,188)
      text(i===2?'未批改 · 特别重':'已码放   /   0'+(i+1)+' 层',x+1,764,27,i===2?stamp:ink,600)
    }
    rule(812,true)
    text('搬运用时',75,884,32)
    text(duration(score.time,true),64,1005,114,ink,900,582)
    text('精准 '+score.perfect+' 次     /     对准 '+score.accuracy+' 分',74,1081,36,ink,700)
    text(score.resets?'复位 '+score.resets+' 次，已计入 '+score.penalty+' 秒':'三层一次交齐，零复位',74,1143,30,'#456167',600)
    c.save()
    c.translate(847,1001);c.rotate(-.173)
    c.strokeStyle=stamp
    for(const radius of [132,121]){
      c.lineWidth=radius===132?6:2;c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.stroke()
    }
    text('玉 泉 小 铲',0,-57,25,stamp,800,204,'center')
    box(stamp,-101,-36,202,4);box(stamp,-101,47,202,4)
    text(['','稳稳落地','搬运能手','满绩叉手'][result.medal],0,26,46,stamp,900,222,'center')
    text('★'.repeat(result.medal),0,87,34,stamp,800,164,'center')
    c.restore()
    rule(1192)
    text('「辛苦了，还有个小件。」',65,1282,44,ink,800)
    text('阿策   /   新消息  1',74,1345,29,'#48626a',600)
    for(let j=0;j<42;j++)box(ink,745+6*j,1251,(j*j*17)%5+1,j%6===0?90:81)
    download(page.toDataURL('image/jpeg',.942),'求是之城-交接单-'+score.time.toFixed(2)+'秒.jpg')
  }
}
