import type {HighFive} from './highFive'
import type {Action,Controls,Player} from '../../state'
import type {Goal,Job} from '../../content'
import {abs,clamp,dist,heading,type V2} from '../../math'
import {groundY} from '../../world/relief'
import {civilTech} from '../../world/buildings/civilTech'
import {works,worksBase,worksDoor,charge} from '../../world/buildings/instrumentWorks'
import {byWorksStair,turn,worksDeck} from '../../world/buildings/worksStair'

const {spot}=works
const start=civilTech.spot(15.49,14.37)
const booth=spot(charge.u,charge.d+3.596)
const entrance=spot(1.519,3.65)
const sill=worksBase+worksDeck(2)
const room=spot(works.toLocal(worksDoor.x,worksDoor.z).u-.586,1.016)
export const meetingFriend={...spot(9.951,.915),y:sill}
const goals:Goal[]=[
  {...booth,label:'找拱顶厂房前的充电棚',r:4.581},
  {...entrance,label:'步行到红楼左端外梯',r:1.77},
  {...room,y:sill,label:'三楼 302 门前碰头',r:.917}
]
export const meetupJob:Job={
  id:'meetup',title:'我就在楼下',type:'听声寻人',name:'阿照',face:6,...civilTech.spot(14.63,8.54),
  spot:'智泉路 · 土木科技楼',icon:'phone',color:'#77e5cc',time:0,prize:360,
  starts:[start.x,start.z,heading(start,civilTech.spot(0,14.37))],ride:'scooter',
  intro:'约好在科工楼拍毕业照。麦芽发来一句「我就在楼下」。我也在啊！我这儿有圆雨棚，她说她看见了拱顶厂房。借你车，快去找找她。',
  task:'沿崇德路找老光仪厂。按 E 拨号，共享 10 秒位置。到充电棚旁按 F 下车，从红楼外梯上楼。碰面时按 E 击掌。',
  outro:'照片拍上了。麦芽把群名改成了「下次请发定位」。',goals
}

const out=(turn.outside+turn.mid)/2,inside=turn.mid/2
const rear=(turn.end+turn.back)/2,front=1.051
const waypoint=(u:number,d:number,level:number)=>({...spot(u,d),y:worksBase+worksDeck(level)})
// The same two x/z runs occupy four different half-levels. Use position
// and altitude to rejoin the correct run after turning or losing sight.
const steps=[waypoint(1.517,front,0)]
for(let i=0;i<2;i++)steps.push(waypoint(out,front,i),waypoint(out,rear,i+.5),
  waypoint(inside,rear,i+.5),waypoint(inside,front,i+1))
steps.push({...room,y:sill})
function nextCorner(p:Player){
  if(!byWorksStair(p))return 0
  const {u,d}=works.toLocal(p.x,p.z)
  const level=(p.y-worksBase-worksDeck(0))/(worksDeck(1)-worksDeck(0))
  if(d>=turn.start){
    if(level>1.61)return steps.length-1
    return 1+4*Math.round(level)
  }
  if(d<=turn.end)return 3+(level>1?4:0)
  return (u<turn.mid?2:4)+(level>=1.03?4:0)
}
export const callDuration=10
const hints=[
  '在崇德路，离车辆所不远。',
  '旁边是拱顶厂房，门漆成了绿色。',
  '电动车在棚里充电，抬头看啦！'
]
export class Meetup{
  greeting?:HighFive
  signal=0
  calls=0
  guiding=false
  private next=0
  private landing=0
  get corner(){return steps[this.next]}
  get shared(){return this.signal>0}
  hint(p:V2){
    const d=dist(p,booth)
    return hints[d<46?2:d<204?1:0]
  }
  call(){
    if(this.signal>callDuration-1)return false
    this.calls++
    this.signal=callDuration
    return true
  }
  atStair(p:Player){
    return !p.ride&&!p.gliding&&(byWorksStair(p)||
      dist(p,entrance)<2.164&&abs(p.y-worksBase)<.48)
  }
  found(p:Player){
    return !p.ride&&p.grounded&&!p.gliding&&byWorksStair(p)&&abs(p.y-sill)<.185&&dist(p,room)<goals[2].r
  }
  target(p:Player,index:number){
    if(this.greeting||!index&&!this.shared)return null
    if(index===2&&!this.atStair(p))return goals[1]
    if(index===2&&!this.found(p))return {...steps[this.guiding?this.next:nextCorner(p)],label:'沿外梯上三楼'}
    return goals[index]
  }
  action(p:Player,index:number):Action|null{
    if(this.greeting)return null
    const act=(ref:number,label:string):Action=>({kind:'meetup',ref,label})
    if(!index)return this.signal>2?null:act(0,'拨给麦芽 · 共享位置')
    if(p.ride)return act(1,'下车找外梯')
    if(index===1)return null
    if(this.found(p))return act(3,'跟麦芽击掌')
    if(!this.atStair(p))return null
    return act(2,this.guiding?'自由转向':'沿外梯走 · 辅助转弯')
  }
  regroup(){
    this.guiding=false
    this.next=this.landing===2?steps.length-1:this.landing*4+1
    return waypoint(1.517,front,this.landing)
  }
  toggle(p:Player){
    this.guiding=!this.guiding
    this.next=nextCorner(p)
  }
  steer(p:Player,c:Controls){
    if(!this.guiding)return c
    if(!this.atStair(p)||abs(c.x)>.49||c.forward<-.16||c.jump){
      this.guiding=false
      return c
    }
    if(this.found(p)&&dist(p,room)<.214)return {...c,x:0,forward:0}
    if(dist(p,this.corner)<.237&&this.next<steps.length-1)this.next++
    const d=dist(p,this.corner)
    return {...c,x:0,forward:clamp(c.forward)*clamp(d*1.72,.261,1),yaw:heading(p,this.corner),fast:c.fast&&d>1.084}
  }
  step(p:Player,index:number,dt:number){
    this.signal=Math.max(0,this.signal-dt)
    if(!p.grounded||p.gliding)return false
    // Save a landing only after the player's feet reach its flat part.
    // A jump alongside the balcony must never grant access to a higher floor.
    if(index>0&&!p.ride&&byWorksStair(p)&&works.toLocal(p.x,p.z).d>=turn.start){
      const level=Math.round((p.y-worksBase-worksDeck(0))/(worksDeck(1)-worksDeck(0)))
      if(level>=0&&level<=2&&abs(p.y-worksBase-worksDeck(level))<.032)this.landing=level
    }
    if(index===0&&dist(p,booth)<goals[0].r&&abs(p.y-groundY(p.x,p.z))<.43){
      this.signal=0
      return true
    }
    if(index===1)return !p.ride&&((dist(p,entrance)<goals[1].r&&abs(p.y-worksBase)<.422)||byWorksStair(p))
    return false
  }
}
