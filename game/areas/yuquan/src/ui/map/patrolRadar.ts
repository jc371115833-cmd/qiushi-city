import type {Game} from '../../game'
import type {Patrol} from '../../state'
import {dist,heading,max,PI,type V2,type Point} from '../../math'
import {el,hint} from '../ui'
import {createPursuitDisplay} from '../../../../../ui/hud/pursuit'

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

let show:ReturnType<typeof createPursuitDisplay>|undefined

export function patrolDisplay(g:Game,yaw:number){
  if(!g.heatLevel){show?.();return}
  show??=createPursuitDisplay(el<HTMLButtonElement>('heat'),el('approach'),hint)
  let nearest:Patrol|undefined,gap=Infinity
  for(const car of g.crowd.police){
    const d=dist(g.p,car)
    if(car.visible&&d<gap){gap=d;nearest=car}
  }
  show({
    heat:g.heat,capture:g.capture,cooling:g.cooling,distance:gap,stopped:g.stopRemaining,
    bearing:nearest?heading(g.p,nearest)-yaw:undefined,yielding:nearest?.brakeTime,
    closing:g.capture>.025&&gap<5.1&&g.currentSpeed<6.77,
    searching:g.crowd.patrol.unseen<=.493,intercept:nearest?.mode==='intercept',
  })
}
