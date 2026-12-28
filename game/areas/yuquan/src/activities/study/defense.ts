import {clamp,cos,ease,lerp,PI,sin} from '../../math'
import {fanD,rowR,rowRun,rowSizes,seatRows,stageY,sciencePoint,scienceFloor} from '../../world/buildings/scienceHall'
import type {Controls,Dispatch} from '../../state'

// Right as seen from the stage is world -X. Distances are real scene
// metres. The room is simulated with the same fixed step as walking.
export const passMark=72
export const launch={x:.245,y:stageY+1.491,d:32.727}
type Script={row:number;seat:number;name:string;ask:string;thanks:string;tip:string;gust:number;lift:number;bias:number;arc:number}
export const questions:Script[]=[
  {row:6,seat:10,name:'后排观察员',ask:'老师，这张课件能发一下吗？',thanks:'收到，还是原尺寸的。',tip:'沿金环飞到举手处，第一趟可以直飞',gust:0,lift:0,bias:1,arc:.774},
  {row:7,seat:4,name:'骑车上教七的同学',ask:'能把助推器的图纸也发我吗？',thanks:'明早终于可以多睡五分钟。',tip:'向右轻推，松手后留一点滑行距离',gust:-.446,lift:.123,bias:.624,arc:.828},
  {row:9,seat:17,name:'在等外卖的同学',ask:'能演示一下，逆风配送吗？',thanks:'刚好，外卖也到东门了！',tip:'空调往右吹，向左修正，注意高度',gust:1.221,lift:.33,bias:.734,arc:.975},
  {row:5,seat:7,name:'求是鹰眼纪录保持者',ask:'第三行那个小字到底写了什么？',thanks:'看清了，原来是「略」。',tip:'压住上升气流，过第二个环后收手',gust:.69,lift:1.56,bias:.736,arc:.846},
  {row:12,seat:16,name:'最后一排的助教',ask:'还差一张签到表，能飞到最后吗？',thanks:'人齐了。今天提前下课！',tip:'中途风向会反转，按住慢动作微调',gust:-1.68,lift:-.734,bias:.911,arc:1.19}
]
export const recipients=questions.map(q=>seatRows[q.row-1][q.seat-1])
export const seatLabel=(a:{row:number;number:number})=>a.row+' 排 '+a.number+' 座'
export const audience=seatRows.flat().filter(a=>recipients.includes(a)||((a.index*31+a.number*13)%29)<5)
export type Aim={x:number;y:number;d:number}
export type Mark=Aim&{r:number;passed:boolean;hit:boolean;t:number}
export type PaperResult={points:number;hit:boolean;distance:number;rings:number;line:string;status:string}
type Phase='ready'|'cast'|'fly'|'land'|'end'
const hits=(r:PaperResult)=>r.hit
const gravity=9.81
const target=(i:number)=>{
  const seat=recipients[i]
  return {x:-seat.u,y:seat.h+1.498,d:seat.d+.244}
}
const bubble=(i:number)=>i===0?1.17:i<3?1.063:.987
function trim(i:number,progress:number){
  const q=questions[i],t=target(i)
  return {x:lerp(launch.x,t.x,progress),d:lerp(launch.d,t.d,progress),
    y:lerp(launch.y,t.y,progress)+4*progress*(1-progress)*q.arc}
}
function marks(i:number):Mark[]{
  return [.344,.693].map((t,j)=>{
    const p=trim(i,t)
    if(i===4)p.x+=j===0?-.675:.397
    return {...p,r:i<2?1.026:.954,t,passed:false,hit:false}
  })
}
export class PaperDefense{
  index=0
  phase:Phase='ready'
  results:PaperResult[]=[]
  plane={...launch,vx:0,vy:0,speed:0,bank:0,pitch:0}
  rings=marks(0)
  elapsed=0
  flight=0
  slow=1
  slowing=false
  wind=0
  paid=0
  record=false
  unlocked=false
  private armed=false
  private slant=0
  private slide=0
  private rise=0
  private energy=0
  private duration=0
  private stopped=false
  constructor(private send:Dispatch){}
  get score(){return this.results.reduce((a,r)=>a+r.points,0)}
  get delivered(){return this.results.filter(hits).length}
  get question(){return questions[this.index]}
  get seat(){return recipients[this.index]}
  get target(){return target(this.index)}
  get radius(){return bubble(this.index)}
  get end(){return this.phase==='end'}
  get last(){return this.results.at(-1)}
  get flying(){return this.phase==='fly'}
  get progress(){return clamp((launch.d-this.plane.d)/(launch.d-this.target.d))}
  get next():Aim{return this.rings.find(r=>!r.passed)??this.target}
  // Offset from the next hoop if the player stops steering now. The
  // preview accounts for inertia, not unseen future gusts.
  get guidance(){
    const p=this.plane,g=this.next
    if(!this.flying)return {x:0,y:0}
    const t=Math.max(0,(p.d-g.d)/p.speed),slide=(1-Math.exp(-t*8.75))/8.75
    const x=p.x+this.slant*t+this.slide*slide+sin(p.bank)*4.36*slide*(1-Math.exp(-t*6))
    const y=p.y+p.vy*t-.5*this.energy*t*t+this.rise*(1-Math.exp(-t*9.514))/9.514
    return {x:g.x-x,y:g.y-y}
  }
  private sound(name:'kick'|'whoosh'|'collect'|'bell'|'tap'|'success'|'swoosh'|'fail'|'swish'|'bounce',vol:number){
    this.send({type:'sfx',name,vol})
  }
  cast(){
    if(this.phase==='land'&&this.elapsed>.472){this.advance();return}
    if(this.phase!=='ready')return
    this.phase='cast';this.elapsed=0
    const p=this.plane,t=this.target,range=launch.d-t.d
    p.speed=4.822+.142*this.index
    this.duration=range/p.speed
    this.slant=(t.x-p.x)*this.question.bias/this.duration
    p.vx=this.slant
    p.vy=(t.y-p.y+4*this.question.arc)/this.duration
    this.energy=8*this.question.arc/(this.duration*this.duration)
    this.armed=false;this.stopped=false
    this.sound('tap',.42)
  }

  step(dt:number,c:Controls){
    if(this.end)return
    this.elapsed+=dt
    if(this.phase==='ready'){
      if(c.jump||c.release)this.cast()
      return
    }
    if(this.phase==='land'){
      if(this.elapsed>1.899||c.jump&&this.elapsed>.46)this.advance()
      return
    }
    if(this.phase==='cast'){
      if(this.elapsed<.209)return
      this.phase='fly';this.elapsed=0;this.sound('whoosh',.779)
    }
    if(!c.brake)this.armed=true
    this.slowing=this.slow>0&&(this.armed&&c.brake||c.fast)
    if(this.slowing)this.slow=Math.max(0,this.slow-dt*.578)
    let rest=dt*(this.slowing?.344:1)
    while(rest>1e-7&&!this.stopped){
      const h=Math.min(rest,1/120,this.duration-this.flight)
      this.fly(h,c)
      rest-=h
    }
  }
  private fly(dt:number,c:Controls){
    const p=this.plane,q=this.question,t=this.target
    const k=this.flight/this.duration
    this.flight+=dt
    const belly=sin(PI*k)
    this.wind=q.gust*belly*(this.index===4?2.1*cos(PI*k):1)
    // Rolls ease in before accelerating laterally. The plane retains some
    // slip after release. Pulling up adds lift; banking bleeds a little.
    p.bank=ease(p.bank,c.x*.742,9.16,dt)
    this.slide=ease(this.slide,5.9*sin(p.bank)+this.wind,8.75,dt)
    this.rise=ease(this.rise,c.forward*3.32+q.lift*belly,9.514,dt)
    const lift=(gravity-this.energy)*cos(p.bank*.312)
    const vx=this.slant+this.slide
    p.x+=(p.vx+vx)*dt*.5
    p.vx=vx
    const vy=p.vy+(lift-gravity)*dt
    p.y+=dt*((p.vy+vy)*.5+this.rise)
    p.vy=vy
    p.d=launch.d-this.flight*p.speed
    p.pitch=Math.atan2(p.vy+this.rise,Math.hypot(p.vx,p.speed))
    for(const m of this.rings){
      if(m.passed||p.d>m.d)continue
      m.passed=true
      if(Math.hypot(m.x-p.x,m.y-p.y)<=m.r){
        m.hit=true;this.sound('collect',.529)
      }
    }
    if(this.flight>=this.duration-1e-6){
      const gap=Math.hypot(p.x-t.x,p.y-t.y)
      this.land(gap<=this.radius,gap,gap<=this.radius?'':this.miss())
      return
    }
    if(Math.abs(p.x)>10.37||p.y>8.661){this.land(false,Infinity,p.y>8.661?'撞到了吊顶，试试按下俯冲':'碰到墙了，试着提前松手');return}
    const [x,z]=sciencePoint(-p.x,p.d),floor=scienceFloor(x,z,8)
    if(p.y<floor+.113){this.land(false,Infinity,'贴地滑行，下一趟抬高一点');return}
    const r=Math.hypot(p.x,fanD-p.d),row=Math.round((r-rowR(0))/rowRun)
    if(row<0||row>=rowSizes.length||Math.abs(r-rowR(row))>.395||p.y>floor+1.102)return
    if(seatRows[row].some(a=>Math.abs(a.u+p.x)<.454&&a.index!==this.seat.index)){
      this.land(false,Infinity,'卡在椅背上了，试试向上推')
    }
  }
  private miss(){
    const p=this.plane,t=this.target,x=p.x-t.x,y=p.y-t.y
    return Math.abs(y)>Math.abs(x)?(y>0?'从头顶掠过了，压低机头':'差一点高度，轻轻往上推'):
      (x>0?'偏右了，往左收一点':'偏左了，往右收一点')
  }
  private land(hit:boolean,distance:number,line:string){
    this.stopped=true
    this.phase='land';this.elapsed=0;this.slowing=false
    const rings=this.rings.filter(r=>r.hit).length
    const points=rings*3+(hit?(distance<.458?14:12):0)
    this.results.push({points,hit,distance,rings,line:hit?this.question.thanks:line,status:hit?distance<.458?'正中掌心':'稳稳接住':'错过座位'})
    this.sound(hit?'swish':'bounce',.74)
  }
  advance(){
    if(this.phase!=='land')return
    this.elapsed=0
    if(this.index===questions.length-1){
      this.phase='end'
      this.sound(this.score>=passMark?'success':'bell',.84)
      return
    }
    this.index++
    this.rings=marks(this.index);this.flight=0
    this.slow=1;this.wind=0;this.rise=0;this.slide=0
    Object.assign(this.plane,launch,{vx:0,vy:0,bank:0,pitch:0,speed:0})
    this.phase='ready'
    this.sound('bell',.42)
  }
}