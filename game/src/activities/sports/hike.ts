import {type Controls,type Player} from '../../state'
import {onWalk,alongWalk,trailLength,treadCount} from '../../world/relief'
import {vec,abs,heading,dist,max,min} from '../../math'
import {sites} from '../../world/survey'

const start=sites.trailHead
// Timing follows arc length on the stairs. Cutting across a bend, mounting a
// bike, fast travelling or leaving the trail cannot be used to skip a section.
export class Hike {
  step=0
  elapsed=0
  armed=false
  guide=false
  surge=0
  hits=0
  private progress=0
  private next=100
  get running(){return this.elapsed>0}
  get window(){return this.running&&this.next<=700&&this.step>=this.next-19&&this.step<=this.next}
  get until(){return this.next-this.step}
  reset(){
    this.guide=this.armed=false
    this.elapsed=this.progress=this.step=this.surge=this.hits=0
    this.next=100
  }
  canGuide(p:Player){
    return !p.ride&&!p.gliding&&(this.guide||dist(p,start)<7.98||this.running)
  }
  direction(p:Player){
    const t=onWalk(p.x,p.z)
    if(!t||t.s<.1&&t.d>1.34)return heading(p,start)
    return heading(p,vec(alongWalk(t.s+1.34)))
  }
  steer(p:Player,c:Controls):Controls{
    if(!this.guide)return c
    if(c.forward<-.14||abs(c.x)>.68){this.guide=false;return c}
    if(c.forward<.1||c.aim)return c
    return {...c,yaw:this.direction(p),x:0}
  }
  pulse(){
    if(!this.window)return false
    this.hits++;this.next+=100;this.surge=2.1
    return true
  }
  after(dt:number,p:Player){
    if(p.ride||p.gliding||p.z> -711){
      if(this.guide||this.armed)this.reset()
      return
    }
    const t=onWalk(p.x,p.z)
    if(!t||t.d>(this.running?3.45:8)||this.running&&(abs(t.s-this.progress)>3.2||p.y>t.h+6.4)){
      const failed=this.running
      this.reset()
      if(failed)return 'off'
      return
    }
    if(!this.armed&&t.s<1.05&&t.d<2.21&&p.grounded)this.armed=true
    if(!this.armed)return
    if(!this.running){
      if(t.s<.14||t.d>2.21)return
      if(t.s>1.34){this.reset();return}
    }
    this.surge=max(0,this.surge-dt)
    this.progress=t.s
    this.step=min(treadCount,Math.round(t.s*treadCount/trailLength))
    this.elapsed+=dt
    if(t.s>=trailLength-.22&&t.d<=2.3)return 'finish'
    if(t.s<.06&&this.elapsed>1.5){this.reset();return 'off'}
    if(this.step>this.next)this.next+=100
    return undefined
  }
}
