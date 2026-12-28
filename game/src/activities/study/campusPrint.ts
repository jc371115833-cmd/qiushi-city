import {rng} from '../../math'
import type {Journal} from '../../save'

export const printColumns=4,printRows=2,printPieces=printColumns*printRows
export const fewestMoves=printPieces-1

// A single random cycle gives every player eight misplaced pieces with
// the same shortest solution. Two clicks count as one swap.
export class CampusPrint{
  readonly pieces=Array.from({length:printPieces},(_,i)=>i)
  selected=-1
  moves=0
  private settled=false
  get correct(){return this.pieces.reduce((n,p,i)=>n+Number(p===i),0)}
  get finished(){return this.correct===printPieces}
  constructor(seed:number){
    const r=rng(seed)
    for(let i=printPieces-1;i>0;i--)this.swap(i,Math.floor(r()*i))
  }
  private swap(a:number,b:number){
    const x=this.pieces[a];this.pieces[a]=this.pieces[b];this.pieces[b]=x
  }
  pick(i:number){
    if(this.finished||!Number.isInteger(i)||i<0||i>=printPieces||this.pieces[i]===i)return
    const prev=this.selected
    this.selected=-1
    if(prev===i)return
    if(prev<0){this.selected=i;return}
    this.swap(prev,i);this.moves++
    return [prev,i] as const
  }
  record(journal:Journal){
    if(!this.finished||this.settled)return
    this.settled=true
    const best=journal.printBest
    const prize=best?0:120
    if(!best||this.moves<best)journal.printBest=this.moves
    journal.score+=prize
    return {prize,improved:best>this.moves}
  }
}
