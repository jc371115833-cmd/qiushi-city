import {clamp,rng} from './math'
export const LUNCH_LIMIT=24
export const LUNCH_TARGET=5
export const dishes=['红烧肉','荷包蛋','小青菜','鲜橙汁']
export class LunchRound{
  mode:'intro'|'serve'|'score'='intro'
  tickets:number[][]=[]
  served=0
  run=0
  missed=0
  slot=0
  remaining=LUNCH_LIMIT
  streak=0
  bestStreak=0
  private random=rng(123)
  private ticket(){
    const n=this.run<2?2:this.run<6?3:this.run<12?4:5
    const order:number[]=[]
    for(let i=0;i<n;i++){
      let dish=Math.floor(this.random()*4)
      while(i>0&&order[i-1]===dish)dish=Math.floor(this.random()*4)
      order.push(dish)
    }
    this.run++
    return order
  }
  get prize(){return this.served*12+this.bestStreak*4}
  start(seed:number){
    this.mode='serve';this.random=rng(seed)
    this.remaining=LUNCH_LIMIT
    this.run=this.served=this.missed=this.streak=this.bestStreak=this.slot=0
    this.tickets=[this.ticket(),this.ticket()]
  }
  tick(dt:number){
    if(this.mode!=='serve')return false
    this.remaining=Math.max(0,this.remaining-dt)
    if(!this.remaining){this.mode='score';return true}
    return false
  }
  serve(dish:number){
    if(this.mode!=='serve'||!Number.isInteger(dish)||dish<0||dish>3)return 'ignore'
    const order=this.tickets[0]
    if(dish!==order[this.slot]){
      this.streak=0;this.missed++
      this.remaining=Math.max(0,this.remaining-1.5)
      return 'mistake'
    }
    this.slot++
    if(this.slot<order.length)return 'added'
    this.tickets.shift();this.tickets.push(this.ticket())
    this.slot=0;this.served++;this.streak++
    this.bestStreak=Math.max(this.bestStreak,this.streak)
    return 'next'
  }
}
