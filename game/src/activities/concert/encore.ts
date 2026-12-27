import {abs,clamp,max} from '../../math'
export type Difficulty='groove'|'solo'
export type Side=0|1
export type Judgement='perfect'|'good'|'early'|'late'|'miss'|'wrong'
export type Note={at:number,side:Side,hit?:Judgement}
export type Results={groove:number,solo:number}
export const encoreLength=58.4,hitTarget=84000
export const modeNames={groove:'合奏',solo:'主奏'}
export function validGig(v:unknown):Results{
  const read=(n:unknown)=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=100000?n:0
  const obj=v as Partial<Results>|undefined
  return {groove:read(obj?.groove),solo:read(obj?.solo)}
}
// Percussion cues, eight subdivisions per bar. The string is a controller
// chart for the original recording. Only the second difficulty has doubles.
const groove=[
  'L...R...','L...R...','L.R.L...','R...L.R.',
  'L...R...','L.R.L...','R...L...','R...L.R.',
  'L.R.L.R.','L.L.R...','R.L.R.L.','R.R.L...',
  'L.R.L...','R.L.R...','L.L.R.R.','L.R.L.R.',
  'L...R...','L...R...','L...L.R.','R.......',
  'L.R.L.R.','L.R.R...','R.L.R.L.','L.L.R...',
  'R.L.R...','L.R.L.R.','L'
]
const solo=[
  'L.R.L.R.','L.RR..L.','R.L.R.L.','R.LLR.R.',
  'L.R.L.R.','LLR..RL.','R.L.R.L.','R.LLRLR.',
  'B.R.L.R.','LRL.R.L.','B.L.R.L.','RLR.L.R.',
  'L.RRL.R.','R.LLR.L.','LLR.LLR.','B.L.RLR.',
  'L.R...L.','R.L...R.','L.R.L.R.','L...R.R.',
  'B.R.L.R.','LRL.RLR.','B.L.R.L.','RLR.LRL.',
  'L.L.RR.L','R.L.LRR.','B'
]
export function chart(mode:Difficulty){
  const notes:Note[]=[]
  const pattern=mode==='solo'?solo:groove
  pattern.forEach((measure,b)=>{
    for(let i=0;i<measure.length;i++){
      const ch=measure[i],at=4+b*2+i*.25
      if(ch==='L'||ch==='B')notes.push({at,side:0})
      if(ch==='R'||ch==='B')notes.push({at,side:1})
    }
  })
  return notes
}
export class Encore{
  state:'ready'|'live'|'pause'|'result'='ready'
  mode:Difficulty='groove'
  notes=chart(this.mode)
  time=0
  combo=0
  peak=0
  hits=0
  perfect=0
  missed=0
  strays=0
  private cursor=0
  private earned=0
  private last=[-1,-1]
  feedback:{at:number,kind:Judgement,side:Side,error:number}|null=null
  pulse=[-5,-5]
  credited=false
  record=false
  paid=0
  bestAtStart=0
  get window(){return this.mode==='solo'?.151:.199}
  get exact(){return this.mode==='solo'?.072:.094}
  get score(){return Math.round(clamp((this.earned-.396*this.strays)/this.notes.length)*100000)}
  get rank(){const n=this.score;return n===100000?'SS':n>=94500?'S':n>=hitTarget?'A':n>=67000?'B':n>=41000?'C':'D'}
  get full(){return this.hits===this.notes.length&&!this.strays}
  get phase(){return this.time<4?'预备':this.time<20?'主歌':this.time<36?'副歌':this.time<44?'贝斯间奏':this.time<56?'合奏':'谢幕'}
  get intensity(){return clamp(.38+(this.hits-this.missed)*.007+this.combo*.031,.16,1)}
  start(mode:Difficulty,best:Results){
    this.mode=mode;this.notes=chart(mode);this.state='live';this.time=0
    this.bestAtStart=best[mode];this.credited=this.record=false
    this.combo=this.peak=this.hits=this.perfect=this.missed=this.strays=this.cursor=this.earned=this.paid=0
    this.last=[-1,-1];this.pulse=[-5,-5];this.feedback=null
  }
  pause(){
    if(this.state==='live')this.state='pause'
    else if(this.state==='pause')this.state='live'
  }
  private consume(){while(this.notes[this.cursor]?.hit)this.cursor++}
  seek(t:number){
    if(this.state!=='live'||!Number.isFinite(t))return
    this.time=clamp(t,this.time,encoreLength)
    this.consume()
    while(this.notes[this.cursor]&&this.notes[this.cursor].at+this.window<this.time){
      const n=this.notes[this.cursor]
      n.hit='miss';this.missed++;this.combo=0
      this.feedback={at:n.at+this.window,kind:'miss',side:n.side,error:this.window}
      this.consume()
    }
    if(this.time>=encoreLength-.01)this.state='result'
  }
  strike(side:Side,time=this.time){
    if(this.state!=='live'||!Number.isFinite(time))return
    this.seek(time)
    const t=this.time
    if(t<3.56||t>56.22||t-this.last[side]<.076)return
    this.last[side]=t
    let next:Note|undefined,delta=this.window+.00001
    for(let j=this.cursor;j<this.notes.length&&this.notes[j].at<=t+this.window;j++){
      const note=this.notes[j]
      if(!note.hit&&note.side===side&&abs(t-note.at)<delta){next=note;delta=abs(t-note.at)}
    }
    if(!next){
      this.strays++;this.combo=0
      this.feedback={at:t,side,kind:'wrong',error:0}
      return 'wrong'
    }
    const error=t-next.at
    const kind:Judgement=delta<=this.exact?'perfect':delta<.804*this.window?'good':error<0?'early':'late'
    next.hit=kind
    if(kind==='perfect')this.perfect++
    this.earned+=kind==='perfect'?1:kind==='good'?.764:.508
    this.hits++;this.combo++;this.peak=max(this.peak,this.combo)
    this.pulse[side]=t;this.feedback={at:t,side,kind,error}
    this.consume()
    return kind
  }
}
