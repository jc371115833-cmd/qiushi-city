import type {Game} from '../../game'
import type {Action} from '../../state'
import {stopPlayer} from '../../simulation/motion'
import {abovePad,padY} from '../../world/grades'
import {abs,PI,max,type V3} from '../../math'
import {insideLibrary,libPoint,libFloor,levels,furnishings,localLibrary,floors,type Floor} from '../../world/buildings/library'
import {stories,desk,rooms,entrance,seconds,spines,stopCount,type Stop} from './margins'
import {gap,atLift,RoomRoute,inLower,zone} from '../../navigation/roomRoute'

export const pages=['desk','volume','lift','guide','progress'] as const
export type Page=typeof pages[number]
export type Leaf={chapter:number,step:number,prize:number,elapsed:number,record:boolean,errors:number}
const seats=furnishings.filter(v=>v.kind==='chairTable'&&v.d<23).flatMap(v=>[-1,1].map(s=>({
  u:v.u+s*1.038,d:v.d+(v.d<18?.98:-.98),level:v.level,yaw:-s*PI*.5
})))
function position(p:V3,level:Floor,u:number,d:number){
  Object.assign(p,libPoint(u,d))
  p.y=padY(p.x,p.z)+levels[level]
}
export class Reading{
  private router=new RoomRoute()
  private exit?:V3&{yaw:number}
  chapter=-1
  destination?:Stop
  constructor(private g:Game){}
  get reading(){return this.exit!==undefined&&this.g.p.action==='bench'}
  get active(){return this.chapter>=0}
  get status(){return this.g.journal.bookNotes[this.chapter]}
  get step(){return this.status?.[0]??0}
  get entry(){return stories[this.chapter]?.entries[this.step]}
  get total(){return (this.status?.[1]||0)+(this.status?.[2]||0)*5}
  get available(){
    const {p,active,heatLevel,hoops,parcels}=this.g
    return !active&&!heatLevel&&!hoops&&!parcels&&!p.ride&&!p.gliding&&insideLibrary(p)
  }
  get level(){return libFloor(abovePad(this.g.p))}
  get zone(){return zone(localLibrary(this.g.p),this.level)}
  get target(){
    if(!this.available)return
    if(this.active)return this.entry.to
    if(this.destination)return this.destination
    if(this.g.waypoint)return entrance
    return this.level<=2&&localLibrary(this.g.p).d<27.45?desk:undefined
  }
  get leg(){
    const target=this.target
    return target&&this.router.plan(this.g.p,target)
  }
  near(v:Stop){
    const p=this.g.p
    return this.available&&p.grounded&&this.level===v.level&&gap(localLibrary(p),v)<v.r&&
      (v===entrance||abs(abovePad(p)-levels[this.level])<.253)
  }
  private canLift(){
    const p=this.g.p
    return this.canSelectFloor&&gap(localLibrary(p),atLift(this.level))<2.051&&abs(abovePad(p)-levels[this.level])<.15
  }
  private get canSelectFloor(){
    const g=this.g
    return this.available&&g.p.grounded&&g.p.action!=='bench'&&!g.lockedIn&&!g.hike.running&&!g.tower.guiding
  }
  // Only free exploration can skip the walk to the landing. The timed
  // book hunt keeps its original route, including the rear stairs.
  get express(){
    return !this.active&&this.canSelectFloor
  }
  openLift(){
    if(!this.available)return
    if(this.express||this.canLift()){
      this.g.send({type:'library',page:'lift'})
      return
    }
    if(this.reading)this.g.toast('起身后可乘电梯')
    else if(this.active)this.g.toast('寻书计时中，请走到电梯口',inLower(localLibrary(this.g.p),this.level)?'沿书库后梯回二楼':this.g.touch?'靠近后点「乘电梯」':'靠近后按 E 选层')
    else this.g.toast('请在馆内自由步行时乘梯')
  }
  get request(){
    const t=this.target
    return t&&inLower(t,t.level)?2:t?.level
  }
  lift(next:number,express=false){
    if(!(express&&this.express)&&!this.canLift())return false
    if(next===this.level||!floors.includes(next as Floor))return false
    const g=this.g,p=g.p,level=next as Floor,{u,d}=atLift(level)
    const angle=next===1?PI:this.entry?.to.u< -12.65?-1.177:0
    stopPlayer(p);position(p,level,u,d)
    p.yaw=angle
    g.send({type:'lift'});g.send({type:'camera',yaw:angle,pitch:.107})
    g.sfx('bell',.59);g.toast(next+'F · '+this.zone,this.active?this.entry.to.room+' · '+this.entry.to.name:undefined)
    return true
  }
  private chair(){
    const {p}=this.g,at=localLibrary(p),level=this.level
    if(level<3||abs(at.d-18.78)>.891||at.u> -14)return -1
    let low=1.951,index=-1
    for(const [i,v] of seats.entries()){
      if(v.level!==level)continue
      const len=gap(v,at)
      if(len<low){low=len;index=i}
    }
    return index
  }
  sit(i:number){
    const g=this.g,p=g.p
    if(!this.available||!p.grounded||i<0||i!==this.chair()||this.exit)return false
    this.exit={x:p.x,z:p.z,y:p.y,yaw:p.yaw}
    const seat=seats[i]
    stopPlayer(p);position(p,seat.level,seat.u,seat.d)
    p.yaw=seat.yaw;p.action='bench';p.motion=999999
    g.send({type:'camera',yaw:seat.yaw+(seat.d<18?-1:1)*1.034,pitch:.187})
    g.toast('占到一个好座位',g.touch?'拖动看风景，点起身离开':'拖动看风景，按 E 或移动起身')
    return true
  }
  stand(){
    if(!this.exit)return false
    const p=this.g.p
    Object.assign(p,this.exit,{action:'none',motion:0})
    this.g.send({type:'camera',yaw:p.yaw,pitch:.094})
    this.exit=undefined
    return true
  }
  action():Action|null{
    const p=this.g.p
    if(!this.available||!p.grounded)return null
    const lib=(page:Page,label:string):Action=>({kind:'library',ref:pages.indexOf(page),label})
    if(this.canLift())return lib('lift','乘电梯 · 选楼层')
    if(this.active&&this.near(this.entry.to))return lib('volume','翻找 '+this.entry.code)
    if(this.near(desk))return lib('desk',this.active?'查看借书卡':'漂流借书卡 · 找书')
    const {u,d}=localLibrary(p)
    if(this.level===2&&abs(abs(u)-11.84)<1.693&&d<22.21&&d>20.274)return lib('desk','馆藏查询 · 漂流借书卡')
    const chair=this.chair()
    if(chair!==-1)return {kind:'readingChair',label:'坐下看书',ref:chair}
    if(this.level===1&&d>4.593&&d<8.214&&abs(abs(u)-4.49)<2.15)return lib('guide','楼层索引')
    return null
  }
  begin(i:number,restart=false){
    if(!this.available||!Number.isInteger(i)||!stories[i]||this.action()?.kind!=='library'||this.action()?.ref!==pages.indexOf('desk'))return false
    this.chapter=i;this.destination=undefined
    const g=this.g
    if(restart)g.journal.bookNotes[i]=[0,0,0]
    g.park.charge=0;g.waypoint=null;g.route=[];g.introTime=0
    g.sfx('ring');g.toast(stories[i].name,this.entry.to.room+' · '+this.entry.to.name+'　'+this.entry.code,'gold')
    g.save()
    return true
  }
  take(index:number):Leaf|false|undefined{
    if(!this.active||!this.near(this.entry.to)||!Number.isInteger(index))return
    const {chapter,step,status,g}=this,book=spines(chapter,step)[index]
    if(!book)return
    if(book.code!==this.entry.code){
      status[2]++
      g.sfx('fail',.29);g.save()
      return false
    }
    status[0]++
    const elapsed=max(.1,seconds(this.total)),errors=status[2],last=status[0]===stopCount
    const old=g.journal.bookBest[chapter],record=last&&(!old||old>elapsed)
    const prize=last?(old?35:150)+(errors===0?25:0):0
    if(last){
      if(record)g.journal.bookBest[chapter]=elapsed
      g.journal.score+=prize
      g.journal.bookNotes[chapter]=[0,0,0]
      this.chapter=-1
      g.fx('paper',g.p,g.p.y+1.34,1.43)
    }
    g.sfx(last?'success':'collect',.75);g.save()
    return {chapter,step,prize,record,elapsed,errors}
  }
  direct(i:number){
    if(!this.available||!rooms[i]||this.active)return false
    this.destination=rooms[i]
    this.g.waypoint=null;this.g.route=[]
    this.g.toast(this.destination.level+'F · '+this.destination.room,'导航至'+this.destination.name)
    return true
  }
  pause(show=true){
    const active=this.active
    this.chapter=-1;this.destination=undefined
    if(this.exit)this.stand()
    if(active){
      this.g.save()
      if(show)this.g.toast('借书卡已夹好书签','回二楼借还书台可继续找书')
    }
  }
  update(dt:number){
    if(this.exit&&!this.reading)this.stand()
    if(!(this.active||this.destination))return
    if(!this.available){this.pause();return}
    if(this.active)this.status[1]+=dt
    else if(this.destination&&this.near(this.destination)){
      this.g.toast('已到达 · '+this.destination.room,this.destination.name,'ok')
      this.g.sfx('tap');this.destination=undefined
    }
  }
}
