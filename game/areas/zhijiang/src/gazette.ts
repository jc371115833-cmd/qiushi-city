// 《山窗》 is a fictional student paper. The building notes and student
// interviews are printed separately so the two cannot be mistaken.
export const staff=[
  {id:'press',name:'山窗报摊',person:'乔禾',role:'主编',x:91.5,z:101.8,w:3.98,d:1.98,face:-1,
    note:'草坪东边的绿篷下，乔禾在等两篇新稿。可以先去听排练，也可以先去看书车。'},
  {id:'promptbook',name:'排练记录台',person:'闻夏',role:'剧社场记',x:120,z:-26.1,w:3.38,d:1.38,face:1,
    note:'小礼堂石墙前，闻夏刚合上排练簿。问问她，演出前后最忙的是什么人。'},
  {id:'bookcart',name:'流动书车',person:'林择',role:'读书会成员',x:178.7,z:-8.51,w:3.44,d:1.22,face:1,
    note:'图书馆台阶西侧，林择正收拾读书会的书车。借出去的书里夹着什么？'}
] as const
export type Desk=typeof staff[number]
export type Topic=Exclude<Desk['id'],'press'>
export type Choice=0|1
export const deskStop=(s:Desk)=>({x:s.x,z:s.z+s.face*2.74})
export const reporter=(s:Desk)=>({x:s.x+s.face*(s.id==='press'?.9:.79),z:s.z+s.face*(s.id==='press'?-.23:.15)})
export const assignments=staff.filter((s):s is Exclude<Desk,typeof staff[0]>=>s.id!=='press')
export const contact=(topic:Topic)=>assignments.find(s=>s.id===topic)!

export const stories={
  promptbook:{
    name:'小礼堂',issue:'01',section:'台前幕后',teaser:'舞台之外的那一页',
    fact:'小礼堂原名都克堂，1919 年 1 月落成。后来，这里成为学生活动的多功能厅。',
    caption:['小礼堂的石墙与侧塔','山墙下嵌着一道拱窗'],
    intro:'场记本上除了台词，还有一页只记椅子和脚步声。你想从哪儿写起？',
    answers:[
      {ask:'开场前，谁先到了？',headline:['比演员更早的人','第一排的脚步声'],
        quote:'我来得最早的那天，门里已经亮了。有个同学在最后一排，挨把试椅子响不响。',
        copy:'在小礼堂，排练先从观众席开始。剧社场记闻夏翻开本子，页角一串铅笔点，是她和同学试过的座位。台词还没响起，最后一排已经有人忙完了。'},
      {ask:'谢幕以后还要记什么？',headline:['掌声退到门外','最后一把折椅'],
        quote:'我总在最后一把椅子收起来以后才合上本子。那一声“咔嗒”，是我们的散场铃。',
        copy:'演出散场，剧社场记闻夏又数了一遍折椅。有人在门口扶住两扇门，等搬道具的同学一一走过。场记本的最后一行，留给了这群没上台的人。'}
    ]
  },
  bookcart:{
    name:'图书馆',issue:'02',section:'山中书事',teaser:'一辆书车的往返',
    fact:'校友募建的之江大学图书馆于 1932 年 7 月落成，现为光华法学院图书馆。',
    caption:['图书馆前的长阶与高窗','挑出的阳台和窗前的栏杆'],
    intro:'今天车上最轻的东西是张纸，最重的倒不是书。你想先听哪一个？',
    answers:[
      {ask:'那张纸上写了什么？',headline:['一张借来的晴天','书页里的天气'],
        quote:'纸上只写着“放晴了，去草坪读完最后两页”。我也照做了。那天的云走得很快。',
        copy:'读书会的林择把夹在还书里的纸片收进了失物盒。他没有留下原件，却记住了那句天气预报。午后，车上多了一叠空白书签，等着下一位读者落笔。'},
      {ask:'什么东西比书还重？',headline:['上坡时多了一双手','书车最后一程'],
        quote:'是这辆空车呀。下坡时我一个人能推，上坡总得有人搭把手。好在每次都有人来。',
        copy:'图书馆外，林择给书车的轮子上了油。每周读书会结束，他总沿山路把书车推回来。还书名单上看不到那些帮忙推车的同学，车把上却多了一圈新缠的棉带。'}
    ]
  }
} as const

// Store the editorial decisions, never pixels, raw text or a player's name.
// Reopening a published story keeps its first edition on display until reprint.
export type Draft={topic:Topic,reply?:Choice,frame?:Choice}
export type Issue=Required<Draft>&{layout:Choice,title:Choice}
export type Gazette={draft?:Draft,issues:Issue[]}
type Notes={paper?:Gazette}
const choice=(v:unknown):v is Choice=>v===0||v===1
function asDraft(item:Partial<Draft>|null|undefined):Draft|undefined{
  if(!item||(item.topic!=='promptbook'&&item.topic!=='bookcart'))return
  const d:Draft={topic:item.topic}
  if(choice(item.reply)){
    d.reply=item.reply
    if(choice(item.frame))d.frame=item.frame
  }
  return d
}
export function readGazette(value?:Gazette):Gazette|undefined{
  const draft=asDraft(value?.draft),issues:Issue[]=[]
  if(Array.isArray(value?.issues))for(const raw of value.issues){
    const d=asDraft(raw)
    if(!d||d.reply===undefined||d.frame===undefined||!choice(raw.layout)||!choice(raw.title))continue
    if(!issues.some(i=>i.topic===d.topic))issues.push({topic:d.topic,reply:d.reply,frame:d.frame,layout:raw.layout,title:raw.title})
  }
  if(draft)return {draft,issues}
  return issues.length?{issues}:undefined
}
export function nextDesk(book:Notes){
  const draft=book.paper?.draft
  if(draft)return draft.frame===undefined?draft.topic:'press'
  return book.paper?.issues.length===assignments.length?undefined:'press'
}
export function assign(book:Notes,topic:Topic){
  if(book.paper?.draft||!contact(topic))return false
  book.paper??={issues:[]}
  book.paper.draft={topic}
  return true
}
export function interview(book:Notes,where:Desk['id'],reply:Choice){
  const d=book.paper?.draft
  if(!d||d.topic!==where||!choice(reply))return false
  d.reply=reply
  delete d.frame
  return true
}
export function photograph(book:Notes,where:Desk['id'],frame:Choice){
  const d=book.paper?.draft
  if(!d||d.topic!==where||d.reply===undefined||!choice(frame))return false
  d.frame=frame
  return true
}
export function proof(book:Notes,layout:Choice,title:Choice):Issue|undefined{
  const d=book.paper?.draft
  if(d&&d.reply!==undefined&&d.frame!==undefined&&choice(layout)&&choice(title))
    return {topic:d.topic,reply:d.reply,frame:d.frame,layout,title}
  return undefined
}
export function publish(book:Notes,issue:Issue){
  const g=book.paper,p=proof(book,issue.layout,issue.title)
  if(!g||!p||p.topic!==issue.topic||p.reply!==issue.reply||p.frame!==issue.frame)return false
  g.issues=[...g.issues.filter(v=>v.topic!==p.topic),p]
  delete g.draft
  return true
}
export function withdraw(book:Notes){
  if(!book.paper)return
  if(book.paper.issues.length)delete book.paper.draft
  else delete book.paper
}
