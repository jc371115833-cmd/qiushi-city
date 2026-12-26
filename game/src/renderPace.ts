// A display, battery saver or browser can pace animation frames at 30 Hz.
// Detect that cadence independently of menu throttling. Real stalls remain
// visible to the budget controller, and the public FPS counter stays raw.
export class RenderPace {
  private last=0
  private sample:number[]=[]
  cap=60
  sampleFrame(stamp:number){
    const elapsed=stamp-this.last
    this.last=stamp
    if(elapsed<5||elapsed>95)return
    this.sample.push(elapsed)
    if(this.sample.length<48)return
    const times=this.sample.sort((a,b)=>a-b)
    this.sample=[]
    // A low but regular cadence with occasional missed refreshes. Preserve
    // resolution at that rate only, never when a slow GPU is dropping frames.
    const mid=times[19]
    if(times[4]<25)this.cap=60
    else if(mid>=26&&mid<=35.9&&times[34]-times[4]<1.32)this.cap=1000/mid
    else this.cap=60
  }
  relative(fps:number){
    // Keep a floor on frame-time headroom even on a 30 Hz screen.
    return fps*60/Math.max(29.8,this.cap)
  }
}
