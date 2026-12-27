import type {Game} from '../../game'
import type {Action,Controls} from '../../state'
import {stopPlayer} from '../../simulation/motion'
import {padY} from '../../world/grades'
import {PaperDefense,audience,passMark,seatLabel} from './defense'
import {seats,scienceSpot,localScience,insideScience,stageY,SX,SZ,hallDoor,frontStage} from '../../world/buildings/scienceHall'
import {abs,PI} from '../../math'

type ReturnSpot={x:number;y:number;z:number;yaw:number}
export class Seminar{
  round:PaperDefense|null=null
  private back?:ReturnSpot
  chair=-1
  gold=false
  constructor(private g:Game,private earned:()=>void){}
  get seated(){return this.chair!==-1}
  get available(){
    const g=this.g,p=g.p
    return !g.active&&!g.parcels&&!g.heatLevel&&!g.hoops&&!p.ride&&!p.gliding&&insideScience(p)
  }
  get zone(){
    const {d}=localScience(this.g.p)
    return d<hallDoor?'邵科馆 · 门厅':d>frontStage?'117 · 讲台':'117 · 报告厅'
  }
  action():Action|null{
    if(!this.available||this.round)return null
    const {u,d}=localScience(this.g.p)
    if(d>=frontStage-1.9&&abs(u)<8.543||d<11.181&&abs(u)<5.33)
      return {kind:'lecture',ref:0,label:d>frontStage-1.9?'纸飞机答辩':'登台 · 纸飞机答辩'}
    if(d>10&&d<28.5){
      let chosen=-1,nearest=.971
      for(const v of seats){
        const dist=(u-v.u)**2+(d-v.d)**2
        if(dist>nearest||audience.includes(v))continue
        nearest=dist;chosen=v.index
      }
      if(chosen>=0)return {kind:'lectureSeat',ref:chosen,label:'入座 · '+seatLabel(seats[chosen])}
    }
    return null
  }
  private remember(){
    const p=this.g.p
    this.back={x:p.x,y:p.y,z:p.z,yaw:p.yaw}
    stopPlayer(p);this.g.park.charge=0;this.g.introTime=0
  }
  private restore(){
    const p=this.g.p
    if(this.back){
      stopPlayer(p);Object.assign(p,this.back);this.back=undefined
      this.g.send({type:'camera',yaw:p.yaw,pitch:.123})
    }
  }
  sit(i:number){
    if(this.seated||this.round||this.action()?.kind!=='lectureSeat'||this.action()?.ref!==i)return false
    this.remember()
    const seat=seats[i],p=this.g.p
    this.chair=i
    Object.assign(p,scienceSpot(seat.u,seat.d),{y:padY(SX,SZ)+seat.h,yaw:-seat.angle,action:'bench',motion:99999})
    this.g.send({type:'camera',yaw:p.yaw,pitch:-.081})
    return true
  }
  stand(){
    if(!this.seated)return false
    this.chair=-1;this.restore()
    return true
  }
  start(){
    if(this.round?!this.round.end:!this.available||this.seated||!this.g.p.grounded||this.action()?.kind!=='lecture')return false
    if(!this.round)this.remember()
    const g=this.g
    Object.assign(g.p,scienceSpot(.018,33.32),{y:padY(SX,SZ)+stageY,yaw:PI,action:'none'})
    g.waypoint=null;g.route=[]
    this.round=new PaperDefense(g.send)
    g.send({type:'defense'})
    g.sfx('bell',.65)
    return true
  }
  leave(){
    if(!this.round)return
    this.round=null;this.restore()
    this.g.sfx('tap');this.g.send({type:'defense'})
  }
  step(dt:number,input:Controls){
    const r=this.round
    if(!r||r.end)return
    const g=this.g
    g.p.clock+=dt
    r.step(dt,input)
    g.p.action=r.phase==='cast'||r.phase==='fly'&&r.elapsed<.274?'throw':'none'
    if(!r.end)return
    const j=g.journal
    r.record=r.score>j.paperBest
    r.unlocked=j.paperBest<passMark&&r.score>=passMark
    r.paid=r.score+(r.record?35:0)
    j.score+=r.paid
    j.paperBest=Math.max(j.paperBest,r.score)
    if(r.unlocked)this.gold=true
    this.earned();g.save()
  }
}
