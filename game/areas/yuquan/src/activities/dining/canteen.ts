import type {Game} from '../../game'
import {PI,sin,cos,move} from '../../math'
import type {Action} from '../../state'
import {stopPlayer} from '../../simulation/motion'
import {insideYishan,yStalls} from '../../world/dining/yishan'
import {canteenCard,nearbyChair,plates,remark,tablemates,type DiningChair} from './tables'

type Place={chair:DiningChair,leave:{x:number,y:number,z:number,yaw:number}}

// Only the stamps persist. The tray and the way back into the aisle belong
// to the current visit and must not survive travel, rescue, or a new game.
export class Canteen{
  order=-1
  place:Place|null=null
  private chat=0
  constructor(private game:Game){}
  get dish(){return plates[this.order]}
  get eating(){return !!this.place&&this.order>=0}
  get focus(){
    const chair=this.place?.chair
    return chair&&tablemates(chair)?.633:.424
  }
  get carrying(){return !this.place&&this.order>=0}
  get progress(){return this.game.journal.canteen.length+' / '+canteenCard.length}
  reset(){this.place=null;this.order=-1;this.chat=0}
  take(index:number){
    this.order=index
    const g=this.game,stall=yStalls[index]
    const fresh=!g.journal.canteen.includes(stall.name)
    g.toast(stall.name+' · '+plates[index],fresh?'找个空位坐下，收集这家窗口的印章。':'端着餐盘去找座位，也可以出门打包带走。','ok')
  }
  action():Action|null{
    const g=this.game,chair=nearbyChair(g.p,g.world)
    if(!chair)return null
    const share=tablemates(chair)
    const label=this.carrying?(share?'拼桌吃':'坐下吃')+this.dish:share?'拼桌聊一会儿':'坐一会儿'
    return {kind:'diningChair',ref:chair.table,label}
  }
  frame(){
    const g=this.game,p=g.p
    if(g.cameraMode===2){
      g.send({type:'camera',yaw:p.yaw,pitch:.648})
      return
    }
    // An aisle can be against a wall, a column or the slatted divider.
    // Check both sides once on sitting. A manual orbit stays under player control.
    const focus=move(p,p.yaw,this.focus)
    const pitch=.448
    let yaw=p.yaw+PI-1.212,clear=0
    for(const delta of [-1.212,1.212,-.873,.873,-1.658,1.658,-.414,.414,0]){
      const a=p.yaw+PI+delta
      let d=.36
      for(;d<3.247;d+=.29){
        const eye=move(focus,a,-d*cos(pitch))
        if(g.world.hit(eye.x,eye.z,.176,p.y+.936+d*sin(pitch),.3))break
      }
      if(d>clear){yaw=a;clear=d}
      if(clear>3.18)break
    }
    g.send({type:'camera',yaw,pitch})
  }
  sit(){
    const g=this.game,p=g.p,chair=nearbyChair(p,g.world)
    if(!chair||this.place)return
    const {x,y,z,yaw}=p
    this.place={chair,leave:{x,y,z,yaw}}
    stopPlayer(p)
    Object.assign(p,{x:chair.x,y:chair.y,z:chair.z,yaw:chair.yaw,action:'bench',motion:999999})
    this.frame()
    if(this.order<0){
      if(tablemates(chair))g.toast('同桌的同学',remark(chair))
      else g.toast('怡膳堂 · 有空座','去窗口取餐，再坐下就能收集印章。')
      return
    }
    const stall=yStalls[this.order],stamps=g.journal.canteen
    const first=!stamps.includes(stall.name)
    if(first){
      stamps.push(stall.name);g.journal.score+=25
      g.fx('spark',p,p.y+1.062,.573)
    }
    g.sfx(first?'collect':'tap')
    g.toast((first?'新印章 · ':'')+stall.name+'　'+this.progress,stall.note+(first?'　+25 灵感':''),first?'gold':'ok')
    if(first)g.save()
    if(tablemates(chair))this.chat=3.9
  }
  stand(){
    if(!this.place)return false
    const g=this.game,p=g.p
    Object.assign(p,this.place.leave,{action:'none',motion:0})
    this.reset()
    g.send({type:'camera',yaw:p.yaw,pitch:.113})
    return true
  }
  tick(dt:number){
    const g=this.game,p=g.p
    if(this.place){
      if(p.action!=='bench'){this.reset();return}
      if(this.chat>0&&(this.chat-=dt)<=0)g.toast('同桌的同学',remark(this.place.chair))
    }else if(this.carrying&&(p.ride||p.gliding||!insideYishan(p,.653))){
      this.reset()
      g.toast('已打包带走','下次在食堂落座，就能盖一枚窗口印章。')
    }
  }
}
