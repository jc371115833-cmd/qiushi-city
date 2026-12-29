import * as T from 'three'
import { canvasMap } from '../../../engine/scene/kit.js'
import { gateDistance, lakePoint, pad } from './kiteRules.js'

const tau = 2 * Math.PI
export const paint = value => '#' + value.toString(16).padStart(6,'0')

// Hand-drawn fabric art for this festival. The illustrations refer to
// personal stories, not to traditional or national emblems.
export function fabricPattern({id,palette}) {
  const [ink,trim,accent] = palette.map(paint)
  return g => {
    g.translate(192,192)
    g.fillStyle = ink
    g.fillRect(-192,-192,384,384)
    function disc(x,y,r,color) {
      g.beginPath()
      g.arc(x,y,r,0,tau)
      g.fillStyle = color
      g.fill()
    }
    function star(r,inner,color) {
      g.beginPath()
      for (let i=0;i<16;i++) {
        const length = i%2 ? inner : r, a = i*tau/16
        g.lineTo(Math.cos(a)*length,Math.sin(a)*length)
      }
      g.closePath()
      g.fillStyle = color
      g.fill()
    }
    if (id === 0) {
      g.translate(0,8)
      for (let i=0;i<24;i++) {
        g.rotate(tau/24)
        g.fillStyle = i%2 ? trim : accent
        g.beginPath()
        g.moveTo(0,0)
        g.lineTo(-22,-235)
        g.lineTo(22,-235)
        g.fill()
      }
      disc(0,0,64,ink)
      disc(0,0,55,trim)
      disc(0,0,38,'#fff4c3')
    } else if (id === 1) {
      for (let i=-2;i<=2;i++) for (let j=-2;j<=2;j++) {
        g.save()
        g.translate(i*88,j*88)
        star(47,23,trim)
        star(35,20,ink)
        star(16,10,accent)
        g.restore()
      }
      star(106,54,'#fffaea')
      star(90,45,accent)
      star(73,37,ink)
      star(51,28,trim)
      disc(0,0,14,'#fffaea')
    } else {
      for (let i=-3;i<=3;i++) for (let j=-4;j<=4;j++) {
        const x = 78*i + (j%2)*39, y = 45*j
        disc(x,y,37,accent)
        disc(x,y,31,ink)
        disc(x,y,23,trim)
        disc(x,y,13,'#ffd7b1')
      }
      for (const side of [-1,1]) {
        g.save()
        g.scale(side,1)
        g.fillStyle = trim
        g.beginPath()
        g.moveTo(1,-71)
        g.quadraticCurveTo(114,-14,4,83)
        g.quadraticCurveTo(37,6,1,-71)
        g.fill()
        g.restore()
      }
    }
    g.fillStyle = '#fff6cd'
    g.fillRect(-2,-192,4,384)
    g.fillRect(-192,-36,384,3)
  }
}

// A bowed canopy, raised keel and distinct wing and tail outlines. A single
// cloth mesh is shared by the display kite and the pilot's kite.
export function kiteOutline(course) {
  return [
    [[0,1.6],[1.65,0.38],[1.17,-0.49],[0,-1.65],[-1.17,-0.49],[-1.65,0.38]],
    [[0,1.65],[1,1],[1.6,0.1],[1,-1],[0,-1.65],[-1,-1],[-1.6,0.1],[-1,1]],
    [[0,1.5],[1.65,0.85],[1.06,-0.32],[0.28,-0.91],[0.86,-1.65],[0,-1.34],
      [-0.86,-1.65],[-0.28,-0.91],[-1.06,-0.32],[-1.65,0.85]],
  ][course.id]
}

export function makeWing(course) {
  const outline = kiteOutline(course)
  const xyz = [], uv = []
  for (let i=0;i<outline.length;i++) {
    for (const [x,y] of [[0,0],outline[i],outline[(i+1)%outline.length]]) {
      xyz.push(x,y,0.39 - Math.abs(x)*0.33 - Math.abs(y)*0.2)
      uv.push(0.5+x/3.3,0.5+y/3.3)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.computeVertexNormals()
  return new T.Mesh(geometry,new T.MeshBasicMaterial({
    map: canvasMap(384,384,fabricPattern(course)), side:T.DoubleSide, toneMapped:false,
  }))
}

// The trailing ribbons and the sagging line change every step. Reuse the
// same buffers across every launch. Neither is a physics obstacle.
function streamers(group) {
  const sections = 18
  const knot = new T.Vector3()
  const tails = [-1,0,1].map(() => {
    const strip = new T.PlaneGeometry(1,1,1,sections)
    const mesh = new T.Mesh(strip,new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}))
    mesh.frustumCulled = false
    group.add(mesh)
    return mesh
  })
  const strand = new T.BufferGeometry()
  strand.setAttribute('position',new T.BufferAttribute(new Float32Array((sections+1)*3),3))
  const line = new T.Line(strand,new T.LineBasicMaterial({color:0xffefbf,transparent:true,opacity:0.75}))
  line.frustumCulled = false
  group.add(line)
  return {
    paint(course,gold) {
      tails.forEach((tail,i) => tail.material.color.setHex(gold ? [0xffc253,0xfff1a6,0xf79a42][i] : course.palette[i]))
    },
    draw(f,t,wing) {
      // Use the rotating keel as the attachment point even in a hard turn.
      wing.updateMatrix()
      knot.set(0,0,0.39).applyMatrix4(wing.matrix)
      const p = strand.attributes.position
      for (let i=0;i<=sections;i++) {
        const a = i/sections
        p.setXYZ(i, knot.x*a + Math.sin(Math.PI*a)*0.26*f.wind,
          1.6+(knot.y-1.6)*a-1.22*Math.sin(Math.PI*a), knot.z*a)
      }
      p.needsUpdate = true
      tails.forEach((tail,j) => {
        knot.set((j-1)*0.18,-1.04,0.09).applyMatrix4(wing.matrix)
        const attr = tail.geometry.attributes.position
        for (let i=0;i<=sections;i++) {
          const a=i/sections
          const ripple = Math.sin(t*5.8 - 8*a + j*0.83)
          const x = knot.x + (j-1)*0.68*a + a*(f.wind*0.4-f.vx*0.054+0.4*ripple)
          const y = knot.y-a*(j===1 ? 3.4 : 2.47) + a*0.32*ripple
          const z = knot.z + a*(2.4+0.6*Math.sin(t*2.5-7*a))
          const w = (1-0.7*a)*0.089
          attr.setXYZ(2*i,x-w,y,z)
          attr.setXYZ(2*i+1,x+w,y,z+0.03)
        }
        attr.needsUpdate = true
      })
    },
  }
}

export function flightView(scene, festival) {
  const root = new T.Group()
  root.visible = false
  scene.add(root)
  const tails = streamers(root)
  const hoop = new T.TorusGeometry(1,0.052,8,54)
  const arc = new T.TorusGeometry(1.105,0.022,6,18,0.94)
  const ticks = new T.MeshBasicMaterial({color:0xfff7d2,toneMapped:false})
  const rings = []
  let wing
  return {
    open(f, gold) {
      const {course} = f
      root.visible = true
      root.position.set(course.x,0,course.z)
      root.rotation.y = -course.yaw
      if (wing) root.remove(wing)
      wing = festival.wings[course.id].clone()
      root.add(wing)
      tails.paint(course,gold)
      course.gates.forEach(([x,y],i) => {
        let ring = rings[i]
        if (!ring) {
          ring = new T.Mesh(hoop,new T.MeshBasicMaterial({toneMapped:false}))
          rings.push(ring)
          for (let j=0;j<4;j++) {
            const mark = new T.Mesh(arc,ticks)
            mark.rotation.z = j*tau/4
            ring.add(mark)
          }
          root.add(ring)
        }
        ring.position.set(x,y,-gateDistance(i))
        ring.scale.setScalar(course.radius)
      })
    },
    close() { root.visible = false },
    draw(f, camera) {
      const {course,elapsed:t} = f
      const index = f.passes.length
      wing.position.set(f.x,f.y,-f.distance)
      wing.rotation.set(-0.13+0.048*Math.sin(t*4.7),0.12*f.wind,
        0.075*Math.sin(t*3.4)-0.041*f.vx+0.046*f.wind)
      tails.draw(f,t,wing)
      rings.forEach((ring,i) => {
        const behind = f.distance - gateDistance(i)
        ring.visible = i <= index+2 && behind < 3.3
        if (!ring.visible) return
        ring.material.color.setHex(i < index ? (f.passes[i] ? 0x7cfbd0 : 0xf87164)
          : i === index ? 0xffb323 : 0x83c6ce)
        ring.rotation.z = t*0.64
        for (const mark of ring.children) mark.visible = i === index
      })
      // Keep all legal kite positions on screen in portrait and landscape.
      const fov = 2 * Math.atan(Math.max(0.575,0.63/camera.aspect)) * 180 / Math.PI
      if (Math.abs(camera.fov-fov)>0.001) {
        camera.fov = fov
        camera.updateProjectionMatrix()
      }
      const [x,z] = lakePoint(course,f.distance-15,0.19*f.x)
      const [u,v] = lakePoint(course,f.distance+4,0.19*f.x)
      camera.position.set(x,15.15+f.y*0.055,z)
      camera.lookAt(u,pad.center-0.1 + 0.12*(f.y-pad.center),v)
    },
  }
}
