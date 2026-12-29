// The chapter and the day keep independent bookmarks when switching activities.
// Nothing in this module depends on the renderer or a DOM.
export type Plan='free'|'letter'|'day'
export const endings={
  margin:{title:'写在页边',text:'你们把回信留在借阅夹里。下一个借到这本书的人，会读到两代人眼里的同一片草坪。'},
  reunion:{title:'相约树下',text:'那张旧照片有了续篇。两张照片背后，都写着今天的日期和你们的名字。'},
  voice:{title:'在掌声之前',text:'灯光暗下，观众第一次听见了那位幕后同学的故事。散场时，门口多了一整排回信。'},
  seat:{title:'第七排的空位',text:'座椅里的票根等到了主人。她没有上台，坐在最喜欢的位置，跟着大家笑到了最后。'},
}
type Ending=keyof typeof endings
const steps=['gate','library','theatre','lawn','seats','done'] as const
const hours=['lesson','quiz','result','club','photo','run','dorm','rest'] as const
export const societies={photo:'摄影社',run:'跑步社'}
type Society=keyof typeof societies
export const RUN_GOAL=80
export const quiz=[
  {text:'拍骑行中的同学，想定格车轮上的水珠，选哪一档快门？',answers:['1/15 秒','1/1000 秒','1 秒'],correct:1,why:'曝光时间越短，运动留下的拖影通常越少。'},
  {text:'站在原地，想把正门和两侧树木都收进画面，怎么做？',answers:['换更短的焦距','换更长的焦距','提高快门速度'],correct:0,why:'同样大小的感光元件下，短焦距能收进更宽的场景。'},
  {text:'用同一支镜头，位置和对焦距离不变，怎样让身后的树更虚？',answers:['缩小光圈到 f/16','调整白平衡','开大光圈到 f/2'],correct:2,why:'光圈的数值越小，开口越大，景深越浅。'},
] as const
export interface Life {
  plan:Plan
  letter:typeof steps[number]
  endings:Ending[]
  last:Ending|null
  day:typeof hours[number]
  answers:number[]
  club:Society|null
  metres:number
  badges:Society[]
  best:number
}
export const newLife=():Life=>({
  plan:'free',letter:'gate',endings:[],last:null,day:'lesson',answers:[],club:null,metres:0,badges:[],best:0,
})
function known<T extends string>(values:readonly T[],x:unknown):x is T{
  return typeof x==='string'&&values.includes(x as T)
}
const isSociety=(x:unknown):x is Society=>x==='photo'||x==='run'
export const grade=(life:Life)=>life.answers.reduce((n,a,i)=>n+Number(quiz[i]?.correct===a),0)
export function restoreLife(raw:unknown):Life{
  const l=newLife()
  if(!raw||typeof raw!=='object')return l
  const v=raw as Record<string,unknown>
  if(v.plan==='letter'||v.plan==='day')l.plan=v.plan
  if(Array.isArray(v.endings))l.endings=(Object.keys(endings) as Ending[]).filter(k=>(v.endings as unknown[]).includes(k))
  if(known(l.endings,v.last))l.last=v.last
  if(known(steps,v.letter)&&(v.letter!=='done'||l.last))l.letter=v.letter
  if(Array.isArray(v.badges))l.badges=([...new Set(v.badges.filter(isSociety))])
  if(typeof v.best==='number'&&Number.isInteger(v.best)&&v.best>=0&&v.best<=quiz.length)l.best=v.best
  if(known(hours,v.day)&&v.day!=='lesson'){
    const answers=v.answers
    if(!Array.isArray(answers)||answers.length>quiz.length||answers.some(a=>!Number.isInteger(a)||a<0||a>2))return l
    if(v.day==='quiz'?answers.length>=quiz.length:answers.length!==quiz.length)return l
    if(v.day==='photo'||v.day==='run'||v.day==='dorm'||v.day==='rest'){
      if(!isSociety(v.club)||(v.day==='photo'||v.day==='run')&&v.club!==v.day)return l
      l.club=v.club
      if(v.club==='run'&&typeof v.metres==='number'&&Number.isFinite(v.metres))
        l.metres=Math.max(0,Math.min(v.day==='run'?RUN_GOAL-.001:RUN_GOAL,v.metres))
    }
    l.day=v.day;l.answers=answers.slice()
    if(l.day!=='quiz')l.best=Math.max(l.best,grade(l))
  }
  return l
}

// Destination numbers are the stable indices of the original Yuquan atlas.
interface Scene {place:number;name:string;seed:number;verb:string;line:string;choices:readonly string[]}
const letters={
  gate:{place:0,name:'林小满',seed:12,verb:'接过信封',line:'整理旧物时，我捡到一封没寄出的信。写信的学姐想找当年陪她排戏的人。信里夹着一张借书单和半张票根，你觉得先去哪儿问？',choices:['沿着借书单，去图书馆','拿着旧票根，去永谦剧场']},
  library:{place:4,name:'周师兄',seed:34,verb:'核对借书单',line:'这本剧集是她们一起借的。扉页上的小树就是求是大草坪那棵。小满在树下等你，带上这张夹在书里的合影吧。',choices:['把旧合影带到大草坪']},
  theatre:{place:9,name:'沈宜',seed:17,verb:'拼起票根',line:'这张票的另一半一直夹在我的提词本里。写信的是当年的灯光师。今晚她会来，你愿意和小满一起迎接她吗？',choices:['去剧场侧门找小满']},
  lawn:{place:1,name:'林小满',seed:12,verb:'一起写回信',line:'找到了！学姐回消息说，想让这段故事继续下去。她同意我们把回信留给读者，也想回这里再拍一张照片。你会怎么回？',choices:['把故事留给下一个读者','约她回到树下，重拍合影']},
  seats:{place:9,name:'林小满',seed:12,verb:'等候开场',line:'她已经到了，还特意嘱咐我，信可以读，也可以留在这里。离开场只剩一分钟，你想怎么安排？',choices:['请沈宜在开场前读信','把两半票根拼好，留在第七排']},
} satisfies Record<Exclude<Life['letter'],'done'>,Scene>
const lessons={
  lesson:{place:2,name:'顾老师',seed:27,verb:'上摄影课',line:'今天练三件事。拍运动，用快快门定格瞬间。拍校门，用短焦距收进整片树荫。拍人像，开大光圈虚化背景，光圈数值要调小。记住了吗？',choices:['开始随堂测验']},
  club:{place:9,name:'沈宜',seed:17,verb:'报名社团',line:'我们在给新生做一本玉泉手册。摄影社还缺一张正门的照片，跑步社正准备沿校园小路热身。哪个更适合你？',choices:['摄影社 · 拍一张正门','跑步社 · 徒步或跑步 80 米']},
  photo:{place:0,name:'摄影社',seed:-1,verb:'拍摄正门',line:'从校外朝着门楣取景。把正门放在画面中央，按空格或点快门。拍摄后退出相机即可查看进度。',choices:[]},
  run:{place:8,name:'跑步社',seed:-1,verb:'校园热身',line:'校园里任选一条路，徒步或跑步累计 80 米。按住 Shift 可以跑步，搭车和快速前往不计里程。',choices:[]},
  dorm:{place:10,name:'室友阿齐',seed:49,verb:'回宿舍',line:'给你留了盏灯。今天的小测和社团活动都收录到日记里了，签上名字就早点休息吧。',choices:['写下今天的日记']},
} satisfies Record<Exclude<Life['day'],'quiz'|'result'|'rest'>,Scene>
export function chapter(l:Life):Scene|null{
  if(l.plan==='letter')return l.letter==='done'?null:letters[l.letter]
  if(l.plan!=='day'||l.day==='rest')return null
  if(l.day==='quiz'){
    const q=quiz[l.answers.length]
    return {...lessons.lesson,verb:'继续测验',line:q.text,choices:q.answers}
  }
  if(l.day==='result')return {...lessons.lesson,verb:'查看成绩',line:grade(l)===quiz.length?'满分！把这双善于观察的眼睛带去社团吧。':'看看下面的讲评。你可以再试一次，或带着笔记去社团看看。',choices:['去永谦选社团','回顾课堂再考一次']}
  return lessons[l.day]
}
export function choosePlan(l:Life,plan:Plan){
  if(plan==='letter'&&l.letter==='done')l.letter='gate'
  if(plan==='day'&&l.day==='rest'){l.day='lesson';l.answers=[];l.club=null;l.metres=0}
  l.plan=plan
}
// Only a previously unseen ending or club awards inspiration.
export function respond(l:Life,index:number){
  const step=chapter(l)
  if(!step||!Number.isInteger(index)||!step.choices[index])return 0
  if(l.plan==='letter'){
    if(l.letter==='gate')l.letter=index===0?'library':'theatre'
    else if(l.letter==='library')l.letter='lawn'
    else if(l.letter==='theatre')l.letter='seats'
    else{
      l.last=l.letter==='lawn'?(index===0?'margin':'reunion'):(index===0?'voice':'seat')
      l.letter='done'
      if(!l.endings.includes(l.last)){l.endings.push(l.last);return 120}
    }
  }else if(l.day==='lesson')l.day='quiz'
  else if(l.day==='quiz'){
    l.answers.push(index)
    if(l.answers.length===quiz.length){l.day='result';l.best=Math.max(l.best,grade(l))}
  }else if(l.day==='result'){
    if(index===0)l.day='club'
    else{l.day='lesson';l.answers=[]}
  }else if(l.day==='club'){
    l.club=index===0?'photo':'run';l.day=l.club;l.metres=0
  }else if(l.day==='dorm'&&l.club){
    l.day='rest'
    if(!l.badges.includes(l.club)){l.badges.push(l.club);return 80+grade(l)*10}
  }
  return 0
}
export function acceptPhoto(l:Life,ref:number){
  if(l.plan!=='day'||l.day!=='photo'||ref!==0)return false
  l.day='dorm'
  return true
}
export function countSteps(l:Life,metres:number,dt:number){
  if(l.plan!=='day'||l.day!=='run'||!Number.isFinite(metres)||!(dt>0&&dt<=.12)||metres<=0||metres>dt*14)return false
  l.metres=Math.min(RUN_GOAL,l.metres+metres)
  if(l.metres<RUN_GOAL)return false
  l.day='dorm'
  return true
}
