import {rng,clamp} from '../../math'

export const EAGLE_TARGET=12,EAGLE_TIME=18
export const directionKeys:Record<string,number>={KeyW:0,KeyD:1,KeyS:2,KeyA:3,ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3}

// An arcade reaction game. Directions use clockwise quarter turns from up.
export class EagleRound {
  private rand=rng(9238)
  mode:'intro'|'run'|'score'='intro'
  faces:number[]=[]
  credited=false
  target=-1
  right=0
  wrong=0
  streak=0
  longest=0
  seconds=EAGLE_TIME
  get direction(){return this.faces[this.target]}
  get prize(){return this.right*4+Math.min(this.longest,20)*2}
  start(seed:number){
    this.rand=rng(seed);this.target=-1
    this.credited=false;this.mode='run';this.right=this.wrong=this.streak=this.longest=0
    this.seconds=EAGLE_TIME
    this.next()
  }
  private next(){
    const old=this.target
    // Spread the next target over the board so a repeated key is still legible.
    this.target=old===-1?4:(old+1+Math.floor(this.rand()*8))%9
    this.faces=Array.from({length:9},()=>Math.floor(this.rand()*4))
  }
  tick(dt:number){
    if(this.mode!=='run')return false
    this.seconds=Math.max(0,this.seconds-Math.max(dt,0))
    if(this.seconds>0)return false
    this.mode='score'
    return true
  }
  answer(d:number){
    if(this.mode!=='run'||!Number.isInteger(d)||d<0||d>3)return 'ignore'
    if(d===this.direction){
      this.right++;this.streak++
      this.longest=Math.max(this.longest,this.streak)
      this.next()
      return 'hit'
    }
    this.wrong++;this.streak=0;this.seconds=Math.max(0,this.seconds-1.25)
    this.next()
    return 'miss'
  }
}

// Equivalent focal lengths for the sensor diagonal of a 35 mm camera.
// Use the current frame aspect, including when the phone is rotated.
const sensor=(aspect:number)=>Math.hypot(36,24)/2/Math.hypot(1,aspect)
export const lensMm=(fov:number,aspect:number)=>sensor(aspect)/Math.tan(fov*Math.PI/360)
export const lensAngle=(mm:number,aspect:number)=>Math.atan(sensor(aspect)/mm)*360/Math.PI
export function changeLens(fov:number,aspect:number,dir:number,unlocked:boolean){
  const current=lensMm(fov,aspect),limit=lensMm(20,aspect)
  if(unlocked&&(fov<19.999||dir<0&&fov<=20)){
    const stops=[limit,70,93,135,170,200].filter(n=>n>=limit).sort((a,b)=>a-b)
    const next=dir<0?stops.find(n=>n>current+.1)??stops.at(-1)!:
      stops.reverse().find(n=>n<current-.1)??limit
    return next===limit?20:lensAngle(next,aspect)
  }
  return clamp(fov+dir*7,20,96)
}
