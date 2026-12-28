import {type V2,dist,lerp,clamp} from '../math'
import {groundY,grade} from '../world/relief'

// Measure the route the navigator will actually draw. Use the road surface,
// avoiding spurious elevation gain from roof vertices or individual treads.
export function roadProfile(route:V2[]){
  const samples:{d:number,h:number}[]=[]
  let d=0,rise=0,fall=0,high=-Infinity,low=Infinity
  for(let i=0;i<route.length;i++){
    const b=route[i],a=i?route[i-1]:b
    const length=dist(a,b),count=Math.ceil(length/2.4)
    for(let j=i?1:0;j<=count;j++){
      const t=count?j/count:0
      const h=groundY(lerp(a.x,b.x,t),lerp(a.z,b.z,t))
      if(samples.length){
        const delta=h-samples[samples.length-1].h
        if(delta>0)rise+=delta
        else fall-=delta
      }
      high=Math.max(high,h);low=Math.min(low,h)
      samples.push({d:d+length*t,h})
    }
    d+=length
  }
  return {samples,d,rise,fall,high,low}
}
export function elevationChart(profile:ReturnType<typeof roadProfile>){
  const {samples,d,rise,fall,high,low}=profile
  if(d<23||!samples.length)return ''
  const span=Math.max(high-low,3.4)
  const A=(n:number)=>+n.toFixed(1)
  const trace=samples.map(({d:s,h})=>A(3+s/d*122)+','+A(16-(h-(high+low)*.5)*23/span))
  const note=rise<.55&&fall<.55?'基本平坦':
    '爬升 '+Math.round(rise)+' m · 下降 '+Math.round(fall)+' m'
  return `<div class="route-profile"><svg viewBox="0 0 128 32" preserveAspectRatio="none" role="img" aria-label="沿途坡度变化"><path d="M3,31 L${trace.join(' ')} L125,31Z" fill="#6bdfba26"/><polyline points="${trace.join(' ')}" fill="none" stroke="#8ee9cb" stroke-width="1.8" stroke-linejoin="round"/><circle cx="3" cy="${trace[0].split(',')[1]}" r="2.6" fill="#7aeece"/><circle cx="125" cy="${trace[trace.length-1].split(',')[1]}" r="2.7" fill="#ffdb61"/></svg><span>${note}</span></div>`
}
// Signed slope of the road in the direction of travel, not the angle
// of the rider leaning into a corner or of an airborne vehicle.
export function slopeReading(p:{x:number,z:number,speed:number,yaw:number,grounded:boolean}){
  if(!p.grounded)return 0
  const slope=Math.tan(grade(p.x,p.z,p.yaw,clamp(2.26+Math.abs(p.speed)*.134,2.5,5.28)))
  return Math.round(100*slope)*(p.speed<-.44?-1:1)
}
