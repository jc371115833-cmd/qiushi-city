import {clamp,min,max,TAU} from '../../math'
import type {Encore,Side} from '../../activities/concert/encore'

const cyan='#68f7ed',gold='#ffd464',shades=[cyan,gold]
export const verdict={perfect:'精准',good:'合拍',early:'稍早',late:'稍晚',miss:'漏拍',wrong:'错键'}
export function beatLane(canvas:HTMLCanvasElement,r:Encore,time:number,touch:boolean){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w<2||h<2)return
  const c=canvas.getContext('2d')!,dpr=Math.min(devicePixelRatio,2)
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  }
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h)
  const half=w*.5,y=h*.5,rad=min(h*.224,23,w*.044)
  const offset=rad*1.661,run=half-offset-rad*.487
  const travel=clamp(run*.00454,1.026,1.625)
  const path=(x:number,n:number,side:Side)=>{
    c.beginPath()
    if(side===0)c.arc(x,y,n,0,TAU)
    else{c.moveTo(x,y-n*1.113);c.lineTo(x+n*1.113,y);c.lineTo(x,y+n*1.113);c.lineTo(x-n*1.113,y);c.closePath()}
  }
  function lane(side:Side){
    const color=shades[side],sg=side?1:-1,x=half+sg*offset
    // Resume includes a count-in before the most recent hit.
    const age=time-r.pulse[side]
    const pulse=age<0?0:clamp(1-age/.26)
    const light=max(0,1-(time%.5)*4.791)
    const grad=c.createLinearGradient(x,0,x+sg*run,0)
    grad.addColorStop(0,color+'58');grad.addColorStop(1,color+'00')
    c.fillStyle=grad;c.fillRect(x,y-rad*.86,sg*run,rad*1.72)
    c.fillStyle=color+'84';c.fillRect(x,y,sg*run,1)
    c.fillStyle=color+'68'
    for(let j=Math.ceil(time*2);j<=2*(time+travel);j++){
      const lx=x+sg*run*(j*.5-time)/travel
      const length=j%4?rad*.688:rad*1.197
      c.fillRect(lx,y-length/2,1.16,length)
    }
    path(x,rad*(1.184+light*.111),side)
    c.lineWidth=2;c.strokeStyle=color+'55';c.stroke()
    path(x,rad,side)
    c.lineWidth=2.714;c.strokeStyle=color;c.fillStyle=pulse>.2?color:'#172232'
    c.fill();c.stroke()
    if(pulse>0){
      c.globalAlpha=pulse
      path(x,rad*(2.1-pulse),side);c.lineWidth=2;c.strokeStyle='#fff';c.stroke();c.globalAlpha=1
    }
    const label=touch?side?'右':'左':side?'J':'F'
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=pulse>.21?'#092636':color
    c.font='900 '+Math.round(rad*1.024)+'px Arial,"Microsoft YaHei"'
    c.fillText(label,x,y+1)
    for(const note of r.notes){
      const gap=note.at-time
      if(gap>travel+.11)break
      if(note.side!==side||note.hit)continue
      c.globalAlpha=clamp((travel+.013-gap)*7)*clamp((gap+.235)*6.74)
      const pos=x+sg*run*gap/travel
      path(pos,rad*.654,side)
      c.fillStyle=color;c.shadowBlur=12;c.shadowColor=color
      c.fill();c.shadowBlur=0;c.strokeStyle='#eefeff';c.lineWidth=1.65;c.stroke()
      path(pos,rad*.248,side)
      c.fillStyle='#122739';c.fill()
      c.globalAlpha=1
    }
  }
  lane(0);lane(1)
}
