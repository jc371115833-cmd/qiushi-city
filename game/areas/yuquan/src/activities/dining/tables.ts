import {abs,PI,type V3} from '../../math'
import {axis,insideYishan,seats,yBase,yDeck,yLocal,yPos,yStalls} from '../../world/dining/yishan'
import type {Campus} from '../../world/campus'

// There are two lines at 怡家馆. Their offerings look different but they
// stamp the same stall on the player's card. Saves keep the public names.
export const canteenCard=Array.from(new Set(yStalls.map(s=>s.name)))
export const plates=['年糕小火锅','煎饺拼盘','荷包蛋刀削面','南瓜鸡肉沙拉','辣子鸡盖饭','葱油拌面','玫瑰套餐','番茄炒蛋饭','红烧肉饭','麻婆豆腐饭'] as const

export type DiningChair=V3&{yaw:number,table:number,guest:boolean,reach:number}
const chairs:DiningChair[]=[]
export const guests:DiningChair[]=[]
const shared=new Set<number>()
const rows=new Map<number,DiningChair[]>()
const row=(upper:boolean,d:number)=>(upper?100:0)+Math.floor(d/2)
for(const [i,t] of seats.entries()){
  const {u,d,style,upper,across}=t,y=yBase+(upper?yDeck:0)
  const occupied=(i*61+13)%19<=1
  function place(x:number,z:number,yaw:number,guest=false,reach=.433){
    const chair={...yPos(x,z),yaw,table:i,guest,y,reach}
    if(guest){guests.push(chair);shared.add(i);return}
    const key=row(upper,z),group=rows.get(key)??[]
    group.push(chair);rows.set(key,group);chairs.push(chair)
  }
  if(style==='round'){
    // The three loose chairs are in front of the curved banquette.
    for(const a of [-.663,0,.663])place(u+.878*Math.cos(a),d-.878*Math.sin(a),axis+a-PI/2,false,.526)
    continue
  }
  for(const sign of [-1,1])for(const x of style==='pair'?[0]:[-.355,.355]){
    const guest=occupied&&sign===(i%2?1:-1)&&(!x||x===(i%3?.355:-.355))
    place(u+(across?sign*.65:x),d+(across?x:sign*.65),axis+(across?-sign*PI/2:sign>0?PI:0),guest)
  }
}
export const freeChairs:readonly DiningChair[]=chairs
export function nearbyChair(p:V3,world:Campus){
  if(!insideYishan(p,0,false))return
  const {d}=yLocal(p),r=row(p.y>yBase+2,d)
  let seat:DiningChair|undefined,best=1.48**2
  for(let i=r-1;i<=r+1;i++){
    const group=rows.get(i)
    if(!group)continue
    for(const chair of group){
      const dx=chair.x-p.x,dz=chair.z-p.z,q=dx*dx+dz*dz
      if(q>=best||abs(p.y-chair.y)>.12)continue
      // Approach from the aisle or the side. Do not reach through a table,
      // a light frame, or the glass partition of the western room.
      if(dx*Math.sin(chair.yaw)-dz*Math.cos(chair.yaw)<-.194)continue
      const hit=world.hit(p.x+dx*.56,p.z+dz*.56,.137,p.y,1.593,false)
      if(hit&&hit.tag!=='餐桌')continue
      best=q;seat=chair
    }
  }
  return seat
}
export const tablemates=(seat:DiningChair)=>shared.has(seat.table)
const tableTalk=[
  '我说五分钟到的时候，刚从紫金港出来。',
  '从东门骑到这里，这顿饭我已经消耗一半了。',
  '今天的早八我去了。教室没去对。',
  '选课没摇上，选菜倒是选到了。',
  '实验做完了。结果好像还想再做一遍。',
  '上次约跑步，最后绕着食堂走了两圈。',
  '等菜的工夫，我又想到了一个毕设题目。',
  '组会改线上了，回头发现导师坐在隔壁桌。'
]
export const remark=(seat:DiningChair)=>tableTalk[seat.table%tableTalk.length]
