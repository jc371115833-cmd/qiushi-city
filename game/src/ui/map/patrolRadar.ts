import type {Game} from '../../game'
import {ESCAPE_TIME} from '../../game'
import type {Patrol} from '../../state'
import {clamp,dist,heading,max,PI,type V2,type Point} from '../../math'
import {bar,el,update} from '../ui'
import {icon} from '../icons'

type Screen=(v:V2)=>Point
const tint=(v:Patrol)=>v.visible?'#ff5943':v.mode==='search'?'#ffcc51':'#ff924b'

// The envelope is drawn in world space. The map's rotation applies to
// both the cart and its rays, even when the driver looks backwards.
export function coverage(c:CanvasRenderingContext2D,g:Game,pt:Screen,scale:number){
  const team=g.crowd.patrol
  c.save()
  c.lineJoin='round'
  for(const car of team.cars){
    if(!car.fan.length)continue
    const [x,y]=pt(car),shade=tint(car)
    const fade=c.createRadialGradient(x,y,0,x,y,max(1,car.range*scale))
    fade.addColorStop(0,shade+'c2');fade.addColorStop(1,shade+'3f')
    c.beginPath()
    for(const edge of car.fan)c.lineTo(...pt(edge))
    c.closePath()
    c.fillStyle=fade;c.fill()
    c.lineWidth=1.3;c.strokeStyle=shade+'e2';c.stroke()
  }
  if(!g.seen&&team.last&&team.unseen>.493){
    const [x,y]=pt(team.last)
    c.lineWidth=1.8;c.strokeStyle='#ffdc80'
    c.setLineDash([4.9,3.8])
    c.beginPath();c.arc(x,y,8.32,0,2*PI);c.stroke()
    c.setLineDash([])
    c.beginPath()
    c.moveTo(x-2.6,y-2.6);c.lineTo(x+2.6,y+2.6)
    c.moveTo(x-2.6,y+2.6);c.lineTo(x+2.6,y-2.6);c.stroke()
  }
  c.restore()
}
export function cartMarkers(c:CanvasRenderingContext2D,g:Game,pt:Screen){
  for(const car of g.crowd.police){
    c.save();c.translate(...pt(car));c.rotate(car.yaw)
    c.beginPath()
    c.moveTo(0,-8);c.lineTo(5.65,-.29);c.lineTo(4.73,5.33)
    c.lineTo(-4.73,5.33);c.lineTo(-5.65,-.29);c.closePath()
    c.lineWidth=2.2;c.strokeStyle='#281919';c.stroke()
    c.fillStyle=tint(car);c.fill()
    c.fillStyle='#fffdf0';c.fillRect(-3.48,-.28,6.96,2.32)
    c.restore()
  }
}

const lights=[1,2,3].map(level=>[1,2,3].map(i=>`<span class="${i>level?'off':''}">${icon('siren',20)}</span>`).join(''))
export function patrolDisplay(g:Game,yaw:number){
  const heat=g.heatLevel,edge=el('approach'),card=el('heat')
  if(!heat){edge.hidden=true;update(card,'');return}
  let nearest:Patrol|undefined,gap=Infinity
  for(const car of g.crowd.police){
    const d=dist(g.p,car)
    if(car.visible&&d<gap){gap=d;nearest=car}
  }
  const yielding=!!nearest?.brakeTime
  const catching=!yielding&&g.capture>.025&&gap<5.1&&g.currentSpeed<6.77
  const clear=!nearest&&g.crowd.patrol.unseen>.493
  const opening=gap>17&&!yielding
  const label=yielding?'巡逻车让行':catching?'正在拦停':clear?'脱离视线':!nearest?'搜寻中':opening?'拉开距离':nearest.mode==='intercept'?'前方拦截':'被发现'
  const tally=yielding?nearest!.brakeTime.toFixed(1)+'s':catching?Math.round(g.capture*100)+'%':!nearest?Math.floor(g.cooling*100/ESCAPE_TIME)+'%':Math.round(gap)+' m'
  const shade=yielding?'#ffe58e':catching?'#ff796d':clear?'#71f9c7':opening?'#ffcc51':'#79dcc3'
  update(card,`<div class="${clear||yielding?'escape':!catching&&opening?'searching':''}">${lights[heat-1]}<span class="reading">${label} <b>${tally}</b>${bar(catching?g.capture:g.cooling/ESCAPE_TIME,shade)}</span></div>`)
  edge.hidden=!nearest||gap>23||yielding
  if(!edge.hidden&&nearest){
    const side=heading(g.p,nearest)-yaw
    edge.style.transform=`translate(-50%,-50%) rotate(${side}rad)`
    edge.style.opacity=String(clamp((24-gap)*.071,.1,.964))
    edge.classList.toggle('urgent',catching)
  }
}
