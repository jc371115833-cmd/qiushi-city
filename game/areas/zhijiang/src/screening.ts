import {roomDepth,roomPoint,type Building} from './campus'
import type {Journal} from './journal'

// Local activities. Dates refer to completion, not the start of construction.
// The project, meal requests and collection slip are fictional.
export const tasks=[
  {id:'main',title:'老楼旧名',place:'慎思堂',fixture:'讲台',action:'配好字幕',depth:5.9},
  {id:'library',title:'给底片排年',place:'图书馆',fixture:'地方志书架',action:'整理底片',depth:5.5},
  {id:'market',title:'备好放映用品',place:'生活超市',fixture:'收银台',action:'领取清单',depth:5.3},
  {id:'post',title:'取回拷贝',place:'邮递站 · B1',fixture:'取件台',action:'查找胶片',depth:5.5},
  {id:'dining',title:'散场前的晚饭',place:'之江食堂',fixture:'窗口',action:'给同伴备餐',depth:6}
] as const
export const extras=[
  {id:'chapel',title:'月轮放映会',place:'小礼堂',fixture:'舞台',action:'打开放映机',depth:8.8},
  {id:'visitor',title:'今日放映',place:'访客大厅',fixture:'服务台',action:'查看场次',depth:5.3},
  {id:'shop',title:'印一张电影票',place:'文创店 · B1',fixture:'印票台',action:'挑选票面',depth:3.8}
] as const
export const bookDesks=[
  {id:'science',title:'借图版',place:'四号楼 · 外文馆',fixture:'图版架',action:'寻找图版',depth:4.8},
  {id:'seminar',title:'套印藏书票',place:'五号楼 · 学术共享空间',fixture:'印刷台',action:'套印藏书票',depth:4.5}
] as const
export const allActivities=[...tasks,...extras,...bookDesks]
export type Activity=typeof allActivities[number]
export type Task=typeof tasks[number]
export function desk(b:Building,lower:boolean){
  const id=lower?b.room==='visitor'?'shop':'post':b.room
  const event=allActivities.find(t=>t.id===id)
  if(!event)return undefined
  return {event,...roomPoint(b,0,event.depth-roomDepth(b)/2)}
}
export function address(id:string){
  const lower=id==='post'||id==='shop'
  return {room:id==='post'?'market':id==='shop'?'visitor':id,lower}
}
export function restoreClips(input:unknown):string[]{
  if(!Array.isArray(input))return []
  return tasks.filter(t=>input.includes(t.id)&&(t.id!=='post'||input.includes('market'))).map(t=>t.id)
}
export function ready(book:Journal){
  return tasks.every(t=>book.clips.includes(t.id))
}

export const headings=[
  {id:'east',name:'东斋',before:'甘卜堂',hint:'一号楼在中心草坪东面，旧名第一个字是「甘」。'},
  {id:'west',name:'西斋',before:'惠德堂',hint:'二号楼在西面，与一号楼相对，旧名里有个「惠」。'},
  {id:'villa',name:'上红房',before:'北太平洋楼',hint:'有三道砖拱的上红房，旧名是一片海洋。'}
]
export const archive=[
  {id:'library',year:1932,name:'图书馆',note:'校友募建的图书馆于 1932 年 7 月落成。'},
  {id:'clock',year:1936,name:'同怀堂',note:'再过四年，草坪另一头的四面钟也落成了。'},
  {id:'zeng',year:2002,name:'曾宪梓教学楼',note:'新世纪的 2002 年，曾宪梓教学楼落成。'}
]
export const shelves=[
  {id:'notebook',name:'场记本',type:'文具'},
  {id:'cake',name:'桂花糕',type:'食品'},
  {id:'tape',name:'纸胶带',type:'文具'},
  {id:'cloth',name:'擦镜布',type:'百货'},
  {id:'tea',name:'茶叶',type:'杭州特产'}
]
export const menu=[
  {id:'noodles',name:'笋片肉丝面',type:'面食'},
  {id:'shrimp',name:'清炒虾仁',type:'风味小炒'},
  {id:'egg',name:'番茄炒蛋',type:'家常菜'},
  {id:'buns',name:'小笼包',type:'点心'},
  {id:'porridge',name:'南瓜粥',type:'汤粥'}
]
export const parcelNumber=8
export const racks=['01–03','04–06','07–09','10–12']
export const questions:Record<Task['id'],{prompt:string,choices:{id:string,name:string,type:string}[],
  answer:string[],info:string[],done:string}> = {
  main:{
    prompt:'校对三行字幕。按下方楼名的顺序，依次点选旧称。',
    choices:[1,2,0].map(i=>({id:headings[i].id,name:headings[i].before,type:'旧称'})),
    answer:headings.map(h=>h.id),info:headings.map(h=>h.hint),
    done:'两斋隔着草坪相望。山坡上那座有三道砖拱的上红房，从前是教员住宅。'
  },
  library:{
    prompt:'照片背面的落成日期褪色了。翻看馆藏索引，从早到晚排好三张底片。',
    choices:[2,0,1].map(i=>({id:archive[i].id,name:archive[i].name,type:'底片'})),
    answer:archive.map(h=>h.id),info:[archive[2].note,archive[0].note+archive[1].note],
    done:'1932 年的图书馆、1936 年的同怀堂、2002 年的曾宪梓教学楼，三处都可以在地图里找到。'
  },
  market:{
    prompt:'按便条上的顺序，把三件放映用品放进提袋。零食和茶叶留到下次吧。',
    choices:shelves,answer:['cloth','notebook','tape'],
    info:['先擦干净镜头。','再找一本能记下每个镜头的本子。','最后把散开的标签贴牢。'],
    done:'店员把取件条夹进了场记本。请到本楼负一层，按取件号 08 找到装有拷贝的纸盒。'
  },
  post:{
    prompt:'取件号 08。柜台后的蓝色架号每三个一组，胶片盒在哪一组？',
    choices:racks.map((name,i)=>({id:String(i),name,type:'货架'})),
    answer:[String(Math.floor((parcelNumber-1)/3))],info:['从 01、04、07、10 四个起点里，找出最靠近且不超过 08 的一个。'],
    done:'找到了。纸盒上的小字写着「之江一日 · 放映用拷贝」。'
  },
  dining:{
    prompt:'三位同伴在小礼堂等晚饭。按留言顺序替他们各取一份。',
    choices:menu,answer:['buns','noodles','porridge'],
    info:['场记想吃一笼带汤汁的面点。','摄影要一碗热面，多放笋片。','放映员想喝一碗金黄色的甜粥。'],
    done:'点心、热面和南瓜粥都打包好了。片尾灯一亮，就能一起开饭。'
  }
}
export function verifyPick(task:Task,selected:string[]){
  const {answer}=questions[task.id]
  return selected.length===answer.length&&selected.every((id,i)=>id===answer[i])
}
export function award(book:Journal,task:Task,selected:string[]){
  if(task.id==='post'&&!book.clips.includes('market')||!verifyPick(task,selected))return false
  if(!book.clips.includes(task.id))book.clips.push(task.id)
  return true
}
