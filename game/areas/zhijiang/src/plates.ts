import type {Journal} from './journal'

// Three fictional pairs of prints. English on the spine describes the
// illustration. Only the Chinese captions stand for building names.
export const designs=[
  {id:'clock',title:'同怀堂',en:'Clock Tower',clue:'四面钟与穿堂拱门',call:'CT',ink:'#ad4128'},
  {id:'main',title:'慎思堂',en:'Main Hall',clue:'四根白柱托起露台',call:'MH',ink:'#9c3244'},
  {id:'library',title:'图书馆',en:'Library',clue:'高窗与挑出的阳台',call:'LB',ink:'#995524'}
] as const
export type Design=typeof designs[number]
export type PlateId=Design['id']
export const sheet=(id:unknown)=>designs.find(d=>d.id===id)

export function readPrints(raw:Partial<Journal>){
  const loan=sheet(raw.loan)?.id
  const stored=raw.prints
  const prints=designs.filter(d=>Array.isArray(stored)&&stored.includes(d.id)).map(d=>d.id)
  return {...(loan?{loan}:{}),...(prints.length?{prints}:{})}
}
export const spines=[0,2,1,2,1,0].map((index,i)=>({design:designs[index],key:i<3}))
export function matchPair(one:number,two:number){
  const a=spines[one],b=spines[two]
  return a&&b&&a.key!==b.key&&a.design===b.design?a.design:undefined
}
// All four targets stay inside the 27-unit margin, including the ring.
export const grid=5
export const initialOffset={x:4,y:-3}
export function shift(x:number,y:number){
  const snap=(n:number)=>Math.max(-4,Math.min(4,Math.round(n)))||0
  return {x:snap(x),y:snap(y)}
}
export type Offset=ReturnType<typeof shift>
export function stamp(book:Journal,p:Offset){
  const work=sheet(book.loan)
  if(!work||p.x!==0||p.y!==0)return false
  const finished=book.prints??=[]
  if(!finished.includes(work.id))finished.push(work.id)
  delete book.loan
  return true
}
