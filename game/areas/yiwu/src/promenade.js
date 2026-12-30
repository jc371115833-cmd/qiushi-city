import * as T from 'three'
import { local, random } from '../../../engine/scene/kit.js'
import { diningPaving } from './diningHall.js'
import { hushanStone } from './hushan.js'

// Miter the corners of the existing polylines. Positive offsets are on the
// landward side of the jogging loop. Both ends of a joint share vertices.
function sections(ring) {
  const direction = ring.map(([x,z],i)=>{
    const [u,v] = ring[(i+1)%ring.length]
    const length = Math.hypot(u-x,v-z)
    return [(v-z)/length,(x-u)/length]
  })
  return ring.map(([x,z],i)=>{
    const [a,b] = direction[(i+ring.length-1)%ring.length]
    const [u,v] = direction[i]
    const scale = 1/(1+a*u+b*v)
    return (offset,y)=>[x+(u+a)*scale*offset,y,z+(v+b)*scale*offset]
  })
}

// Add flat game markings and a shallow stone lip in one textured batch
// using the same paving map. No change to the shoreline polygons, navigation or road widths.
export function promenade(data) {
  const xyz = [], colors = []
  const tint = new T.Color()
  function quad(p, q, r, s, color) {
    xyz.push(...p,...r,...q, ...r,...s,...q)
    tint.setHex(color).multiplyScalar(1.8)
    for (let k = 0; k < 6; k++) colors.push(tint.r, tint.g, tint.b)
  }
  function paving(x, z, angle) {
    const point = (u, v, y) => {
      const [a, b] = local(x, z, angle, u, v)
      return [a, y, b]
    }
    return (left, right, from, to, color, y = .032) => {
      quad(point(left,from,y), point(right,from,y), point(left,to,y), point(right,to,y), color)
    }
  }
  function ribbon(ring,profile) {
    const points = sections(ring)
    for (let i=0;i<points.length;i++) {
      const a = points[i], b = points[(i+1)%points.length]
      for (let j=1;j<profile.length;j++) {
        const [left,low] = profile[j-1], [right,high,color] = profile[j]
        const p = a(left,low), q = a(right,high), r = b(left,low), s = b(right,high)
        quad(p, q, r, s, color)
      }
    }
  }
  const path = data.roads.find(r=>r.id==='lakeside')
  const loop = path.points.slice(0,-1)
  const edge = path.width/2
  ribbon(loop,[[.41,.032],[.5,.032,0xfff1cd],[edge-.42,.032,0xe37d54],[edge-.32,.032,0xfff1cd]])
  ribbon(loop,[[-edge+.26,.032],[-edge+.45,.032,0x4eb9ae]])
  for (const {points} of data.water) {
    const area = points.reduce((sum,[x,z],i)=>{
      const [u,v] = points[(i+1)%points.length]
      return sum+x*v-u*z
    },0)
    ribbon(area<0 ? [...points].reverse() : points,[
      [-.025,.007],[.03,.085,0x9a795d],[.17,.085,0xffedca],[.54,.077,0xd1c0a2],[.67,-.008,0xab976c],
    ])
  }
  // Flush paving only. Preserve the vehicle lanes, pedestrian routes and
  // planting seed. The same triangles are used for foot and tyre height.
  diningPaving(data.buildings.find(b => b.type === 'dining'), paving)
  const apron = paving(hushanStone.x, hushanStone.z, -Math.PI / 2)
  apron(-9.62, 6.48, -6.85, 2.8, 0xf6f4e8)
  for (let i = -3; i <= 2; i++) {
    const u = i * 2.94
    apron(u - .05, u + .05, -6.85, 2.8, 0x897469, .036)
  }
  apron(-9.62, 6.48, -1.55, -1.32, 0xc6b393, .039)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setAttribute('uv',new T.BufferAttribute(new Float32Array(xyz.length/3*2),2))
  geometry.computeVertexNormals()
  return geometry
}

// These are flush, emissive inlays. Use the same merged lamp geometry
// and night switch as the crown, without shadow lights or collision boxes.
export function trailStuds(kit,data,lamps) {
  for (const {x,z,w,d,angle} of data.approaches) {
    for (const side of [-1,1]) {
      for (let s=4;s<d-1;s+=6) {
        const [a,b] = local(x,z,angle,side*(w/2-.34),s-d/2)
        const plane = new T.PlaneGeometry(.18,.62).rotateX(-Math.PI/2).rotateY(angle)
        kit.grouped(plane.translate(a,.022,b),lamps,false)
      }
    }
  }
  const {points,width} = data.roads.find(r=>r.id==='lakeside')
  for (let i=1;i<points.length;i++) {
    const [x,z] = points[i-1], [u,v] = points[i]
    const length = Math.hypot(u-x,v-z)
    const angle = Math.atan2(u-x,v-z)
    const count = Math.ceil(length/10)
    for (let j=0;j<count;j++) {
      const [a,b] = local(x,z,angle,-width/2+.355,length*(j+.5)/count)
      const plane = new T.PlaneGeometry(.155,.54).rotateX(-Math.PI/2).rotateY(angle)
      kit.grouped(plane.translate(a,.036,b),lamps,false)
    }
  }
}

// Reuse the festival's coloured triangle batch for small patches of low
// planting. The lake's two outer rings run counterclockwise in X/Z.
export function reeds(shores,art) {
  const rng = random(391)
  for (const {points} of shores.slice(0,2)) points.forEach(([x,z],index)=>{
    const [u,v] = points[(index+1)%points.length]
    const length = Math.hypot(u-x,v-z)
    if (length<15 || Math.abs(z)<=6 && Math.abs(v)<=6) return
    const dx = (u-x)/length, dz = (v-z)/length
    const start = length*(.25+.4*rng())
    for (let n=0;n<19;n++) {
      const along = start+(rng()-.5)*7
      const depth = .55+1.13*rng()
      const a = x+dx*along-dz*depth, b = z+dz*along+dx*depth
      const h = .27+.51*rng()
      for (let i=0;i<5;i++) {
        const c = rng()-.5, d = rng()-.5
        art.tri([a,.018,b],[a+.16,.018,b+.11],[a+c,h*(.7+rng()*.45),b+d],i%2 ? 0x698652 : 0x9fad5b)
      }
      if (n%4) continue
      const center = [a,h,b]
      for (let k=0;k<5;k++) {
        const corner = i=>[a+.117*Math.cos(i*1.257),h+.09,b+.117*Math.sin(i*1.257)]
        art.tri(center,corner(k),corner(k+1),n%8 ? 0xffdc88 : 0xffeee0)
      }
    }
  })
}
