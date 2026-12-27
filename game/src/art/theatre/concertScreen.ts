import * as T from 'three'
import {sin,PI,rng} from '../../math'
import {canvasMap} from '../core/mesh'

export const concertName='散场前再来一首'
export const marqueeHue=['#65ceff','#ffa26b','#e55dee','#53f1cb','#ffc749']
function artwork(c:CanvasRenderingContext2D,w:number,h:number,t:number,show:number,bars:number,grade:number,theme:string){
  const pulse=1-(t*2%1)
  const grad=c.createLinearGradient(0,0,w*.79,h)
  grad.addColorStop(0,'#061846');grad.addColorStop(.33,'#21398c')
  grad.addColorStop(.64,show>.1?'#311378':'#1536a2');grad.addColorStop(1,'#090938')
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  const r=rng(536)
  for(let i=0;i<137;i++){
    const x=r()*w,y=r()*h,a=r()
    c.beginPath();c.arc(x,y,.7+r()*2,0,PI*2)
    c.fillStyle=a>.72?'#ffe3a0':'#abeaff93';c.fill()
  }
  c.save();c.translate(w*.748,h*.464);c.rotate(-.217)
  for(let i=0;i<26;i++){
    const k=i/26
    c.beginPath()
    c.ellipse(0,0,108+208*k,213+77*k+38*pulse*show,.18+t*.149+k*1.22,0,2*PI)
    c.lineWidth=i===25?6:2.41
    c.strokeStyle=i%4===2?'#f6aef8':theme;c.globalAlpha=.64+.32*k;c.stroke()
  }
  c.restore()
  const halo=c.createRadialGradient(w*.723,h*.456,14,w*.723,h*.456,331)
  halo.addColorStop(0,'#fff9d1');halo.addColorStop(.283,theme);halo.addColorStop(1,'#66c5ff00')
  c.fillStyle=halo;c.fillRect(0,0,w,h)
  c.textBaseline='middle'
  c.fillStyle=theme;c.font='bold 26px "Microsoft YaHei",sans-serif'
  c.fillText('浙  江  大  学     /     玉  泉  毕  业  季',72,66,623)
  c.fillStyle='#fff8d6';c.font='126px Brush, "Microsoft YaHei"'
  c.save();c.translate(69,222);c.rotate(-.076)
  c.fillText('散场前',0,0,461);c.fillText('再来一首',62,126,701)
  c.restore()
  c.fillStyle='#ebefff';c.font='bold 33px "Microsoft YaHei",sans-serif'
  c.fillText('永谦剧场    /    校园乐队专场',79,471)
  c.fillStyle=theme;c.fillRect(79,513,491,.89)
  c.fillStyle='#c6d4ff';c.font='bold 19px Arial'
  c.fillText('Y U Q U A N    ·    A F T E R   C L A S S      /      1 2 0   B P M',80,541)
  if(show>.1){
    c.fillStyle='#fff8da';c.font='bold 33px Arial'
    c.textAlign='right';c.fillText(String(bars).padStart(2,'0')+'  /  28',1081,58)
    c.textAlign='left'
  }
  for(let j=0;j<63;j++){
    const h=(.33+.67*Math.abs(sin(j*27.16+t*2)))*(.17+(.44+.56*grade)*show*(.28+.72*pulse))
    c.fillStyle=j%2?'#ffe1a2':theme
    const height=h*(j>33?113:53)
    c.fillRect(14+j*18,629-height,8,height)
  }
}
export function concertScreen(root:T.Group){
  const width=1152,height=648
  const map=canvasMap(width,height,c=>artwork(c,width,height,0,0,0,0,marqueeHue[0]))
  const ctx=(map.image as HTMLCanvasElement).getContext('2d')!
  map.generateMipmaps=false;map.minFilter=T.LinearFilter
  const screen=new T.MeshBasicMaterial({map,fog:false,toneMapped:false})
  function panel(x:number,y:number,d:number,w:number,h:number,a=0,strip=false){
    const geo=new T.PlaneGeometry(w,h)
    if(strip){
      const uv=geo.getAttribute('uv')
      for(let i=0;i<uv.count;i++)uv.setX(i,.581+uv.getX(i)*.257)
    }
    const v=new T.Mesh(geo,screen)
    v.position.set(x,y,-d);v.rotation.y=a;root.add(v)
  }
  panel(0,5.873,65.521,12.645,7.117)
  for(const side of [-1,1]){
    panel(7.556*side,5.729,64.642,2.001,8.385,-.29*side,true)
    panel(9.966*side,6.094,54.698,3.544,1.99,-.323*side)
  }
  let last=0
  return function update(t:number,show:number,grade:number,theme:string){
    const key=show?Math.floor(t*14)+1:0
    if(key===last)return
    last=key
    artwork(ctx,width,height,t,show,Math.min(28,Math.floor(t*.5)+1),grade,theme)
    map.needsUpdate=true
  }
}
