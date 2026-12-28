import type {Game} from '../../game'
import {neutral,spawnPlayer,type Controls,type Action} from '../../state'
import {courses,bestOf,type Circuit,type DriveMode} from './rcCourse'
import {RCRun,clearGrid,recordRun} from './rcRun'
import {heading,dist,abs,move} from '../../math'
import {groundY} from '../../world/relief'
import {abovePad} from '../../world/grades'
import {stopPlayer} from '../../simulation/motion'
import {tenth,control} from '../../world/buildings/researchCourt'
import {insideLibrary} from '../../world/buildings/library'
import {insideScience} from '../../world/buildings/scienceHall'
import {inMathHall} from '../../world/buildings/mathCentre'
import {oldFoyer} from '../../world/buildings/gateHalls'
import {inAtrium} from '../../world/buildings/bme'

export class RadioClub {
  open=false
  run:RCRun|null=null
  error=''
  assist=true
  private back=0
  private marker=spawnPlayer()
  constructor(private g:Game){}
  best(id:Circuit){return bestOf(this.g.journal.rc,id)}
  get points(){return Object.keys(this.g.journal.rc).length}
  get available(){
    const g=this.g,p=g.p
    return !g.active&&!g.hoops&&!g.seminar.round&&!g.parcels&&!g.heatLevel&&!p.ride&&!p.gliding
      &&p.grounded&&p.action!=='bench'&&!g.hike.running&&abovePad(p)<1.664&&
      !insideLibrary(p)&&!insideScience(p)&&!inMathHall(p)&&!inAtrium(p)&&!oldFoyer.inside(p)&&g.world.ceiling(p.x,p.z,p.y+1.84,p.y+13)>p.y+2.48
  }
  action():Action|null{
    const p=this.g.p
    if(!this.open&&[tenth,control].some(b=>dist(b.visit,p)<4.433||dist(b.door,p)<6.41)&&this.available)
      return {kind:'rc',label:'小车大作业 · 遥控赛',ref:0}
    return null
  }
  enter(fromKit=false){
    if(this.open||!this.available||!(fromKit&&this.points||this.action()))return false
    const g=this.g,p=g.p,y=p.y
    this.back=p.yaw;this.assist=g.options.assist
    stopPlayer(p);p.y=y
    g.park.charge=0;g.introTime=0
    this.open=true;this.error=''
    g.send({type:'rc'})
    return true
  }
  select(){
    if(!this.open)return
    this.run=null;this.error=''
    this.g.send({type:'rc'})
  }
  start(mode:DriveMode){
    if(!this.open||mode!=='free'&&!Object.hasOwn(courses,mode))return false
    const g=this.g,p=g.p
    const env={world:g.world,parked:g.crowd.parked,traffic:g.crowd.traffic,wet:g.options.weather==='rain'}
    const track=mode==='free'?null:courses[mode]
    const spawn=track?{...track.start,yaw:track.yaw}:{...move(p,this.back,1.262),yaw:this.back}
    const grid=clearGrid(env,spawn)
    if(!grid){
      this.error='起点被占用了，挪开车辆或换个位置试试'
      this.run=null;g.send({type:'rc'});return false
    }
    this.error=''
    this.run=new RCRun(mode,env,g.send,grid,mode==='free'?undefined:g.journal.rc[mode])
    p.yaw=heading(p,grid);g.sfx('start',.583);g.send({type:'rc'})
    return true
  }
  pause(value:boolean){
    const r=this.run
    if(!r||r.end)return
    r.paused=value;this.g.send({type:'rc'})
  }
  leave(){
    if(!this.open)return
    this.run=null;this.open=false
    const g=this.g
    g.p.yaw=this.back
    g.send({type:'camera',yaw:this.back,pitch:.113})
    g.send({type:'rc'})
  }
  step(dt:number,input:Controls){
    const r=this.run,g=this.g
    if(!r||r.end||r.paused)return
    g.p.clock+=dt
    if(g.options.autoTime)g.hour=(g.hour+dt/72)%24
    r.step(dt,input,this.assist)
    const c=r.car,m=this.marker
    // Let students and vehicles respond to the moving car while the driver
    // stays put. Only the miniature collides with footballs, boxes and cones.
    Object.assign(m,{x:c.x,y:c.y,z:c.z,yaw:c.yaw,vx:c.vx,vz:c.vz,speed:abs(c.speed)})
    g.crowd.update(m,dt,g.send,false,-1)
    g.park.update(m,neutral(c.yaw),dt,false,g.clock,g.send,s=>{
      g.fx('spark',s,groundY(s.x,s.z)+.26,.33)
    })
    if(!r.end||r.mode==='free')return
    const result=recordRun(r.mode,r)
    if(result){
      g.journal.rc[r.mode]=result
      g.journal.score+=r.reward
      g.save()
    }
    g.send({type:'rc'})
  }
}
