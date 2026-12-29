import * as T from 'three'
import { canvasMap, PI } from '../../../engine/scene/kit.js'
import { yiwu, destinations, eventClock, connection, coordinates } from './cities.js'
import { coast } from './earth.js'
import { launches } from './kiteRules.js'
import { fabricPattern, kiteOutline } from './kiteArt.js'
import { yiwu as campus } from './yiwu.js'

// # indicates the college plan, never the order of the game's travel stops.
// Reuse each existing sign plane on both sides of the entrance.
export function buildingPanel(site, color = '#163b48') {
  return (g,w,h) => {
    const chip = Math.min(w*.255,h*1.07), centre = (chip+w)/2
    g.fillStyle = color
    g.fillRect(0,0,w,h)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#f7c576'
    g.fillRect(0,0,chip,h)
    g.fillStyle = '#102d39'
    g.font = 'bold '+h*.49+'px Arial'
    g.fillText('#'+String(site.id).padStart(2,'0'),chip/2,h*.51,chip*.89)
    g.fillStyle = '#fff6e0'
    g.font = 'bold '+h*.485+'px "Microsoft YaHei", sans-serif'
    g.fillText(site.name,centre,h*.35,(w-chip)*.91)
    g.fillStyle = '#ffcf85'
    g.font = 'bold '+h*.218+'px Arial'
    g.fillText(site.en.toUpperCase(),centre,h*.79,(w-chip)*.92)
  }
}

const towns = [...destinations,yiwu]
const paper = '#fff5dc', dark = '#0f3549'
function card(g,city,column,index) {
  const accent = ['#64dac1','#ff9967','#93ceff','#ffd26e'][index]
  const text = (label,y,size,tint) => {
    g.fillStyle = tint
    g.font = 'bold '+size+'px Arial, "Microsoft YaHei", sans-serif'
    g.fillText(label,128,y,230)
  }
  g.fillStyle = column%2 ? dark : paper
  g.fillRect(0,0,256,256)
  g.fillStyle = accent
  g.fillRect(0,0,256,12)
  g.textBaseline = 'middle'
  g.textAlign = 'center'
  text(city.city+' · '+city.cityEn,39,24,column%2 ? paper : dark)
  if (column===0) {
    text(city.greeting,96,47,dark)
    text(city===yiwu ? 'Nǐ hǎo  /  Hello' : '你好  /  Hello',131,17,'#50736c')
    text(city.thanks,177,42,dark)
    text(city===yiwu ? 'Xièxie  /  Thank you' : '谢谢  /  Thank you',216,17,'#50736c')
  } else if (column===1) {
    // A crop of the same equirectangular map and arcs as the welcome globe.
    const x = lon=>128+(lon-78)*1.95, y = lat=>155-lat*1.95
    g.save()
    g.beginPath()
    g.rect(9,61,238,138)
    g.clip()
    coast(g,x(-180),y(90),360*1.95,180*1.95,'#247869','#aadbd63d')
    for (const target of city===yiwu ? destinations : [city]) {
      g.strokeStyle = accent
      g.lineWidth = 2.3
      g.beginPath()
      for (let i=0;i<=24;i++) {
        const {lon,lat} = coordinates(connection(target,i/24))
        g.lineTo(x(lon),y(lat))
      }
      g.stroke()
      for (const pin of [target,yiwu]) {
        g.fillStyle = pin===yiwu ? '#ffd26e' : paper
        g.beginPath()
        g.arc(x(pin.lon),y(pin.lat),5.6,0,2*PI)
        g.fill()
      }
    }
    g.restore()
    text('UTC+'+city.offset+'  /  '+(city.lang ?? 'Chinese'),224,21,accent)
  } else if (column===2) {
    const hour = eventClock(city,17).hour
    g.fillStyle = dark
    g.beginPath()
    g.arc(128,116,56,0,2*PI)
    g.fill()
    g.lineWidth = 6
    g.lineCap = 'round'
    g.strokeStyle = accent
    g.beginPath()
    g.moveTo(128,74)
    g.lineTo(128,116)
    g.lineTo(128+29*Math.sin(PI*hour/6),116-29*Math.cos(PI*hour/6))
    g.stroke()
    text(hour+':00   UTC+'+city.offset,198,26,dark)
    text('义乌  /  Yiwu 17:00',231,19,'#50736c')
  } else {
    const course = launches[index]
    for (const kite of course ? [course] : launches) {
      g.save()
      g.translate(course ? 128 : 58+70*kite.id,121)
      const scale = course ? 35 : 19
      g.scale(scale,scale)
      g.beginPath()
      for (const [x,y] of kiteOutline(kite)) g.lineTo(x,-y)
      g.closePath()
      g.clip()
      g.scale(3.3/384,3.3/384)
      g.translate(-192,-192)
      fabricPattern(kite)(g)
      g.restore()
    }
    if (course) {
      const i = campus.stops.findIndex(s=>s[6]===course.stop)
      text('M '+String(i+1).padStart(2,'0')+'  /  '+campus.stops[i][0],204,22,accent)
      text(campus.stops[i][7],232,22,paper)
    } else {
      text('四城风筝会',202,26,accent)
      text('KITE FEST',231,19,paper)
    }
  }
}

// A single 1024² atlas, shared across the existing frames of all three
// lobbies. Merge the panels into one draw per hall, not one per exhibit.
let gallery
export function galleryPanel(kit,id,side,slot,z) {
  if (id!==16 && id!==1 && id!==19) return
  const column = id===16 ? Number(side>0) : id===1 ? 2 : 3
  const row = id===16 ? slot : slot-1+(side>0 ? 2 : 0)
  gallery ??= new T.MeshBasicMaterial({toneMapped:false,map:canvasMap(1024,1024,g=>{
    towns.forEach((city,i)=>{
      for (let j=0;j<4;j++) {
        g.save()
        g.translate(256*j,256*i)
        card(g,city,j,i)
        g.restore()
      }
    })
  })})
  const plane = new T.PlaneGeometry(1.086,1.298).rotateY(-side*PI/2).translate(side*2.009,1.372,z)
  const uv = plane.attributes.uv
  for (let i=0;i<uv.count;i++)
    uv.setXY(i,(column+.01+.98*uv.getX(i))/4,(3-row+.01+.98*uv.getY(i))/4)
  kit.grouped(plane,gallery,false)
}
