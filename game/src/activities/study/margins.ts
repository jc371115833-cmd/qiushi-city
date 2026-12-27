import {libPoint,furnishings,rangeMark,type Floor} from '../../world/buildings/library'
import {rng} from '../../math'

// Original stories and shelf marks for the game. None are real catalogue
// entries, personal details or excerpts from the books in the library.
export type Stop={u:number,d:number,level:Floor,name:string,room:string,r:number,shelf?:number}
export type Entry={to:Stop,title:string,code:string,text:string}
export type Story={name:string,subtitle:string,ink:string,sticker:string,entries:Entry[]}
const shelf=(id:number):Stop=>{
  const v=furnishings.find(v=>v.kind==='shelf'&&v.id===id)!
  return {level:v.level,u:v.u,d:v.d-v.l*.5-1.067,name:rangeMark(id)+' 架',room:v.level===2?'上层书库':'下层书库',r:1.57,shelf:id}
}
export const desk:Stop={level:2,u:0,d:22.71,name:'借还书台',room:'200 流通大厅',r:3.86}
export const entrance:Stop={level:1,u:0,d:.72,name:'正门',room:'入馆大厅',r:1.95}
export const quiet:Stop={level:3,u:-24.286,d:18.781,name:'窗边书桌',room:'301 自修室',r:1.837}
export const loft:Stop={level:3,u:-5.967,d:29.98,name:'第一张圆桌',room:'300 阅览室',r:1.994}
export const journalRack:Stop={level:5,u:-16.24,d:23.197,name:'第一排报架',room:'501 报刊室',r:1.711}
export const gallery:Stop={level:4,u:1.16,d:29.841,name:'木栏杆',room:'阅览阁楼',r:1.836}
export const reference:Stop={level:4,u:-24.64,d:23.063,name:'参 03 架',room:'401 参考室',r:1.624,shelf:50}
export const forum:Stop={level:2,u:28.925,d:24.342,name:'木屏风',room:'研讨区',r:2.211}
export const toWorld=(v:Stop)=>libPoint(v.u,v.d)
export const rooms=[desk,quiet,loft,reference,gallery,journalRack,forum,entrance]
export const stories:Story[]=[
  {name:'星期八的早课',subtitle:'点名册里夹了一张日期不对的课表。',ink:'#1e6d70',sticker:'第八日',
  entries:[
    {to:shelf(6),title:'时间与钟摆',code:'O4 012',text:'课表的第一行写着「星期八，早上八点，带一件总想做又一直没空做的事」。地点被一滴茶泡开了。'},
    {to:shelf(35),title:'折纸飞行器',code:'V2 071',text:'我把待办清单折成一架纸飞机。它越过碧玉池，落进了一个刚从教七下课的同学的车篮。'},
    {to:quiet,title:'给山画一扇窗',code:'J2 108',text:'他在机翼背面画了条路线。从自修室抬头看一眼老和山，去听一次没选上的课，傍晚再回来。'},
    {to:reference,title:'空白的半小时',code:'TB 035',text:'这本书前面每页都排得密密麻麻，只有最后一页是空的。书签上有行小字，「这页留给你」。'},
    {to:journalRack,title:'校历之外',code:'G6 008',text:'我在空白页上写了「今天，和朋友吃了顿很长的晚饭」。原来星期八一直藏在星期三下午。'}
  ]},
  {name:'一只猫的毕业照',subtitle:'照片里十七个人，签名却有十八个。',ink:'#9b532f',sticker:'旁听生',
  entries:[
    {to:shelf(19),title:'窗台之上',code:'Q9 018',text:'缺席的是那只橘猫。它在我们班旁听四年，出勤率比我高。最后一节课，它从窗台上跳了下去。'},
    {to:shelf(40),title:'食堂地理志',code:'K9 204',text:'师傅记得它。「你们走了，还有新生来。这位呢，每到六月都会在这里等几个不再来的人。」'},
    {to:loft,title:'声学与纸箱',code:'O4 096',text:'我在圆桌下捡到一撮橘毛。学妹拿走了装过快递的纸箱，说要在南边的屋檐下给它安个新家。'},
    {to:gallery,title:'楼上看楼下',code:'TU 062',text:'从阁楼向下看，纸箱的阴影正好是个学士帽。我忽然想起拍照那天，摄影师笑出了声。'},
    {to:journalRack,title:'底片边缘',code:'J4 017',text:'校报登出了没裁边的照片。我们身后，一条尾巴高高翘起。第十八个签名，是一枚沾了墨的爪印。'}
  ]},
  {name:'老和山来电',subtitle:'一台没装电池的收音机，每晚九点报时。',ink:'#41558b',sticker:'山间台',
  entries:[
    {to:shelf(0),title:'无线电入门',code:'TN 091',text:'「这里是老和山，听到请回答。」声音很轻。室友说是隔壁实验室串台，拔掉电源，声音还在。'},
    {to:shelf(47),title:'不可靠的回声',code:'P2 137',text:'我带着收音机沿求是小路往上走。每多爬一级台阶，杂音里就多一声车铃。'},
    {to:quiet,title:'校园声景',code:'J6 014',text:'在自修室，一位同学悄悄推来耳机。里面是雨落梧桐、篮球擦板，还有我在食堂说的「再加点饭」。'},
    {to:reference,title:'第七百十九阶',code:'TP 719',text:'那是大一时我们录给毕业那天的声音明信片。我忘记了这件事，也忘记了自己曾经那么爱笑。'},
    {to:forum,title:'再听一遍',code:'I2 021',text:'九点了，研讨室里几个新生把麦克风递过来。我按下录音键。「这里是玉泉。老和山，收到。」'}
  ]}
]
export const stopCount=stories[0].entries.length
export const completed=(best:number[])=>stories.filter((_,i)=>best[i]>0).length
export const seconds=(v:number)=>Math.round(v*10)/10
export function validBest(raw:unknown){
  return stories.map((_,i)=>Array.isArray(raw)&&Number.isFinite(raw[i])&&raw[i]>0&&raw[i]<1e8?seconds(raw[i]):0)
}
export function validNotes(raw:unknown){
  const a=Array.isArray(raw)?raw:[]
  return stories.map((_,i)=>{
    const q=a[i]
    return Array.isArray(q)&&q.length===3&&q.every(v=>Number.isFinite(v)&&v>=0&&v<1e8)&&
      Number.isInteger(q[0])&&q[0]<stopCount&&Number.isInteger(q[2])?[...q]:[0,0,0]
  })
}
// Near matches make the player check both the subject letters and the
// serial number. Keep every distractor unique and stable across reloads.
export function spines(chapter:number,step:number){
  const entry=stories[chapter].entries[step],random=rng(2357+chapter*131+step*71)
  const [cat,digits]=entry.code.split(' '),serial=+digits
  const list=Array.from({length:7},(_,i)=>{
    const num=String(serial+(i%4)*3).padStart(3,'0')
    const code=(i>=4?(cat[0]==='O'?'Q':'O')+cat.slice(1):cat)+' '+num
    const title=i===0?entry.title:stories[(chapter+1+i%2)%3].entries[(i+step)%5].title
    return {code,title,cover:(chapter*3+i+step)%9}
  })
  for(let i=6;i>0;i--){
    const j=Math.floor(random()*(i+1))
    const a=list[j];list[j]=list[i];list[i]=a
  }
  return list
}
