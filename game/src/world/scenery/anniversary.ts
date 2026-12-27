import {heading,type Point} from '../../math'
import type {Campus} from '../campus'

// May 2026 flag relay, Yuquan. The display sits on asphalt at the near
// edge of the small entrance lawn, along the sight line through the arch.
export const countdown={x:.042,z:-26.872,r:1.379,h:2.192,name:'校庆倒计时'}
const arrival={x:-.758,z:-20.949}
export const anniversaryVisit={...arrival,name:'130 周年校庆倒计时',plot:countdown,
  zone:'正大门内 · 近门草坪',yaw:heading(arrival,countdown)-.306}
export const clockApron:Point[]=[[-16.995,-20.195],[16.502,-20.946],[16.502,-29.815],[-16.995,-28.688]]
export const lawnStakes=[-10.96,-5.71,0,5.71,10.96].map(x=>({x,z:-29.26-.0337*x}))
export const relayLights=[{x:-10.392,z:-29.226},{x:10.373,z:-29.914}]

export function clockWalls(w:Campus){
  const {x,z,r,h,name}=countdown
  w.post(x,z,r,.374,'校庆花坛')
  w.solid([[x-.529,z+.338],[x+.393,z+.338],[x+.393,z-.282],[x-.475,z-.282]],h,name)
  for(const p of lawnStakes)w.post(p.x,p.z,.055,.609,'草坪护桩')
  for(const p of relayLights)w.post(p.x,p.z,.197,3.966,'草坪花灯')
}

const day=86400000
// Hangzhou civil dates, independent of device time zone and the game's
// accelerated day/night cycle. A negative value switches to commemorative text.
export function daysToAnniversary(now:number){
  return Date.UTC(2027,4,21)/day-Math.floor((now+8*3600000)/day)
}

export function clockReading(days:number){
  return days>0?days+' 天':days===0?'校庆日':'130 周年'
}
