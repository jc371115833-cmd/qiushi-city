// Approximate city coordinates from UNGEGN and timeanddate.com. The four
// event clocks use fixed offsets. These are not travel or medical services.
export const yiwu = {
  city:'义乌', cityEn:'Yiwu', lat:29.3, lon:120.07, offset:8, greeting:'你好', thanks:'谢谢',
  color:0xe9b855,
}

export const destinations = [
  {
    city:'内罗毕', cityEn:'Nairobi', lat:-(1+17/60), lon:36+49/60, offset:3,
    greeting:'Jambo!', thanks:'Asante', tongue:'斯瓦希里语', lang:'Swahili', code:'sw', color:0x159887,
  },
  {
    city:'塔什干', cityEn:'Tashkent', lat:41+19/60, lon:69+17/60, offset:5,
    greeting:'Salom!', thanks:'Rahmat', tongue:'乌兹别克语', lang:'Uzbek', code:'uz', color:0xde6a42,
  },
  {
    city:'曼谷', cityEn:'Bangkok', lat:13+44/60, lon:100+30/60, offset:7,
    greeting:'สวัสดี!', thanks:'ขอบคุณ', tongue:'泰语', lang:'Thai', code:'th', color:0x3975ba,
  },
]

export const exhibit = { x:338, z:-58.5 }
export function atExhibit(pos) {
  return Math.hypot(pos.x-exhibit.x,pos.z-exhibit.z)<7.5
}
export function eventClock(city,hour) {
  const local = hour + city.offset - yiwu.offset
  return {day:Math.floor(local/24),hour:(local+24)%24}
}

// This matches the UV coordinates of THREE.SphereGeometry. The equator
// meets the Greenwich meridian at +X and east runs towards -Z.
export function spherePoint({lon,lat}) {
  const phi=lat*Math.PI/180, theta=lon*Math.PI/180
  const r=Math.cos(phi)
  return [r*Math.cos(theta),Math.sin(phi),-r*Math.sin(theta)]
}

// A great-circle interpolation shared by the globe and the reading room.
export function connection(city,fraction) {
  const a=spherePoint(yiwu), b=spherePoint(city)
  const angle=Math.acos(a.reduce((sum,x,i)=>sum+x*b[i],0))
  if(!angle)return a
  const u=Math.sin((1-fraction)*angle)/Math.sin(angle)
  const v=Math.sin(fraction*angle)/Math.sin(angle)
  return a.map((x,i)=>x*u+b[i]*v)
}

export function coordinates([x,y,z]) {
  return {lon:-Math.atan2(z,x)*180/Math.PI,lat:Math.asin(y)*180/Math.PI}
}
