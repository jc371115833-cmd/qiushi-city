import {RenderPace} from '../../../platform/renderPace'
import {clamp} from './campus'

// Screen pixels and CSS coordinates stay independent. Allow a little extra
// resolution for thin railings on high-density displays, within a pixel cap.
export function pixelBudget(w:number,h:number,dpr:number,mobile:boolean){
  return Math.min(dpr||1,1.52,Math.sqrt((mobile?1250000:2304000)/Math.max(1,w*h)))
}

export class Fidelity{
  private pace=new RenderPace()
  private seconds=0
  private frames=0
  private settle=1.6
  scale=1
  reset(){
    this.frames=this.seconds=0
    this.settle=1.6;this.scale=1
  }
  tick(now:number,interval:number,playing:boolean){
    this.pace.sampleFrame(now)
    if(!playing||interval<=0||interval>.45){
      this.frames=this.seconds=0
      return false
    }
    if(this.settle>0){this.settle-=interval;return false}
    this.frames++
    this.seconds+=interval
    if(this.seconds<2.1)return false
    const fps=this.frames/this.seconds,rate=this.pace.relative(fps)
    const factor=rate<42||fps<26?.88:rate>=56?1.075:1
    const next=clamp(this.scale*factor,.63,1)
    this.frames=this.seconds=0
    if(Math.abs(next-this.scale)<.008)return false
    this.scale=next;this.settle=1
    return true
  }
}
