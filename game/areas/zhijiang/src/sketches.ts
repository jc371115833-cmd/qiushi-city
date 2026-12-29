import {byId,dist,type Point} from './campus'

// Each choice changes one part of the same drawing. The first view of the
// building contains the answer, no historical trivia or reading required.
export const houses=[
  {id:'green',old:'维勒邦格楼',question:'二层墙面铺的是什么？',
    options:['红砖','绿色横板','灰石'],answer:1,tint:'#41816b'},
  {id:'white',old:'卡特楼',question:'小门廊前有几根柱子？',
    options:['四根','六根','两根'],answer:2,tint:'#bc9672'},
  {id:'lower',old:'帕斯顿楼',question:'两排柱子中间是什么样子？',
    options:['平梁','下层三拱','上下两层拱'],answer:0,tint:'#c57651'},
  {id:'villa',old:'北太平洋楼',question:'一楼外廊有几道砖拱？',
    options:['一道','三道','五道'],answer:1,tint:'#aa4633'},
  {id:'grey',old:'康沃斯楼',question:'两侧拱廊的窗框是什么颜色？',
    options:['朱红','赭黄','青绿'],answer:2,tint:'#7c8782'}
]
export type House=typeof houses[number]
export function atHouse(p:Point){
  return houses.find(h=>dist(p,byId(h.id))<6)
}
export function restoreSketches(raw:unknown){
  if(!Array.isArray(raw))return []
  return houses.map(h=>h.id).filter(id=>raw.includes(id))
}
export function sketch(done:string[],p:Point,id:string,choice:number){
  const house=atHouse(p)
  if(!house||house.id!==id||choice!==house.answer)return false
  if(!done.includes(id))done.push(id)
  return true
}
export function nextHouse(done:string[],at?:House){
  const i=at?houses.indexOf(at)+1:0
  return [...houses.slice(i),...houses.slice(0,i)].find(h=>!done.includes(h.id))
}
