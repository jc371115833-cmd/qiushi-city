import {cos,TAU,clamp} from '../../math'

// The same normalized displacement drives each brass bob, the instrument
// readout and the shutter. The deliberate time remap applies only while
// the player is at the exhibit. A missed pattern swings back into view.
export const count=15,period=48,offset=18,amplitude=.582,passScore=33
export const bobLength=(i:number)=>9.81*(period/(TAU*(i+offset)))**2
export const displacement=(i:number,t:number)=>cos((i+offset)*TAU*t/period)
export const patterns=[
  {title:'一起下课',description:'十五颗摆球朝着同一边',phase:0,span:1.132,rate:.447,tolerance:.355},
  {title:'奇偶分流',description:'邻座向相反的方向摆动',phase:24,span:.998,rate:.486,tolerance:.31},
  {title:'错峰出行',description:'等一列波浪穿过摆阵',phase:3.144,span:.618,rate:.218,tolerance:.294}
]
export type Print={stage:number,t:number,hits:number}
export class WaveRun{
  state:'ready'|'playing'|'hold'|'finish'='ready'
  frames:Print[]=[]
  stage=0
  elapsed=0
  paused=false
  private hold=0
  credited=false
  get target(){return patterns[this.stage]}
  get time(){
    const {phase,span,rate}=this.target
    if(this.state==='hold'||this.state==='finish')return this.frames[this.stage].t
    if(this.state==='ready')return this.elapsed+3.21
    const v=this.elapsed*rate%(4*span)
    return (phase+span-Math.abs(v-2*span)+period)%period
  }
  matches(i:number,t=this.time){
    return Math.abs(displacement(i,t)-displacement(i,this.target.phase))<=this.target.tolerance
  }
  get hits(){
    let n=0
    const t=this.time
    for(let i=0;i<count;i++)if(this.matches(i,t))n++
    return n
  }
  get score(){return this.frames.reduce((n,p)=>n+p.hits,0)}
  get prize(){return this.score*3+(this.score===45?45:0)}
  step(dt:number){
    if(this.paused||this.state==='finish')return
    if(this.state==='hold'){
      this.hold-=clamp(dt,0,.104)
      if(this.hold>0)return
      if(this.frames.length===patterns.length){this.state='finish';return}
      this.stage++;this.elapsed=0;this.state='playing'
    }else this.elapsed+=clamp(dt,0,.104)
  }
  press(){
    if(this.paused||this.state==='hold')return
    if(this.state==='ready'){
      this.state='playing';this.elapsed=0;return
    }
    if(this.state!=='playing'||this.elapsed<.31)return
    const frame={stage:this.stage,t:this.time,hits:this.hits}
    this.frames.push(frame)
    this.hold=1.15;this.state='hold'
    return frame
  }
  get result(){
    if(this.score===45)return '全员准点'
    return this.score>=passScore?'神同步':this.score>=22?'大部分赶上了':'再约个时间'
  }
}
