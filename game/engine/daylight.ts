import type {DirectionalLight,Vector3} from 'three'

/** One campus day takes 28 min 48 s. Activity lighting is a display override. */
export function advanceHour(hour:number,seconds:number){
  return (hour+seconds/72)%24
}

export type Weather='sun'|'rain'|'mist'|'fall'|'spring'
export type Phase='day'|'dusk'|'night'

// These discrete labels drive keyboard shortcuts, the clock and the beacon.
// The sun, fog, reflected light and sky are continuous across each boundary.
export function phaseAt(hour:number):Phase{
  return hour<5.5||hour>=19.5?'night':hour<7||hour>=17?'dusk':'day'
}
export const phaseIcon={day:'sun',dusk:'sunset',night:'moon'} as const
export const phaseHour={day:10,dusk:18,night:21} as const

// A deep link previews a time of day without overwriting the shared clock.
// The lighthouse's forced night also takes priority over a dusk preview.
export function displayHour(hour:number,preview:string|null,scripted:boolean){
  return scripted||preview==='night'?phaseHour.night:preview==='dusk'?phaseHour.dusk:hour
}

function smooth(t:number){
  const p=Math.max(0,Math.min(1,t))
  return p*p*(3-2*p)
}

/** Yuquan's original solar curve. The painted panoramas have their own
 * bearings, but use these same sky weights and cloud attenuation. */
export function daylight(hour:number,weather:Weather='sun'){
  const altitude=Math.sin((hour-6.05)*Math.PI/12)
  const east=Math.cos((hour-6)*Math.PI/12)
  const elevation=Math.max(.18,altitude*.95+.05)
  const night=1-smooth((altitude+.24)/.41)
  const dusk=(1-smooth((altitude-.04)/.53))*(1-night)
  const day=1-night-dusk
  const cover=weather==='rain'?.98:weather==='mist'?.623:0
  return {
    day,dusk,night,east,elevation,cover,
    direct:1-.76*cover,
    diffuse:1+.24*cover,
    haze:cover*(1-.96*night),
    autumn:weather==='fall'?1-night:0,
  }
}

// Snap the two image axes of the light, not the campus grid. This keeps
// shadows aligned to whole texels as the player walks along sloping roads.
export function placeSun(sun:DirectionalLight,direction:Vector3,across:Vector3,up:Vector3,
  x:number,y:number,z:number,distance:number){
  const {shadow,target}=sun,t=target.position
  t.set(x,y,z)
  const pitch=(shadow.camera.right-shadow.camera.left)/shadow.mapSize.x
  across.set(direction.z,0,-direction.x).normalize()
  up.crossVectors(direction,across)
  const snap=(v:number)=>Math.round(v/pitch)*pitch-v
  t.addScaledVector(across,snap(t.dot(across)))
  t.addScaledVector(up,snap(t.dot(up)))
  sun.position.copy(direction).multiplyScalar(distance).add(t)
}
