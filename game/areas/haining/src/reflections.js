import * as T from 'three'
import { archCentres, archProfile } from './bridge.js'
import { owner, verses, strength, rippleTime } from './festival.js'
import { paperLotus } from './lotus.js'
import { metres } from './model.js'

const colors = verses.map(({ color }) => new T.Color(color))
const count = archCentres.length

// Keep the light ribbons on the existing masonry. The two banks own
// separate halves of the barrel, so a clue illuminates just one face.
function outlines() {
  const points = [], indices = [], rows = [], gains = []
  for (const bank of [-1, 1]) {
    for (const [index, z] of archCentres.entries()) {
      const { radius, spring, half } = archProfile(z)
      const start = points.length / 3
      // Distance from the pier centre, radius offset and light intensity.
      // A bright rim fades both into the archway and across the keystones.
      const path = [
        [0, -0.016, 0.25], [half - 0.38, -0.016, 0.69], [half, -0.016, 0.96],
        [half + 0.03, 0.012, 1], [half + 0.03, 0.13, 1], [half + 0.03, 0.26, 0],
      ]
      for (let i = -1; i <= 19; i++) {
        const angle = Math.max(0, Math.min(18, i)) * Math.PI / 18
        for (const [n, [d, w, gain]] of path.entries()) {
          const k = points.length / 3, prev = k - path.length, r = radius + w
          const y = i < 0 || i > 18 ? 0.018 : spring + r * Math.sin(angle)
          points.push(307 + bank * d, y, z + r * Math.cos(angle))
          gains.push(gain)
          if (i >= 0 && n) indices.push(prev - 1, prev, k - 1, k - 1, prev, k)
        }
      }
      rows.push({ bank, index, start, end: points.length / 3 })
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setIndex(indices)
  geometry.computeBoundingSphere()
  const shade = new T.BufferAttribute(new Float32Array(gains.length * 4), 4).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('color', shade)
  const material = new T.MeshBasicMaterial({
    side: T.DoubleSide, transparent: true, vertexColors: true, depthWrite: false, toneMapped: false,
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.renderOrder = 1
  return { mesh, rows, shade, gains }
}

// Intersect the sightline to a virtual point below the water with y = 0.
// The paper lotus stays on the crown of the selected arch at any distance.
export function waterPoint(eye, x, y, z, result) {
  const t = eye.y / (eye.y + y)
  result.x = eye.x + (x - eye.x) * t
  result.z = eye.z + (z - eye.z) * t
  return result
}

// On touch devices and in standard quality, shade the existing lake
// triangle mesh. Reverse the same sightline in the fragment shader to
// find the entrance and back of each barrel. No second scene pass.
function reflectedArches(parent, water, eye) {
  const arches = archCentres.map(z => {
    const { radius, spring } = archProfile(z)
    return new T.Vector3(z, radius, spring)
  })
  const lamps = owner.map(i => new T.Vector4(...colors[i].toArray(), 0))
  const half = archProfile(archCentres[0]).half
  const material = new T.ShaderMaterial({
    uniforms: {
      eye: { value: eye }, arches: { value: arches }, lamps: { value: lamps },
      halfWidth: { value: half }, pitch: { value: archCentres[1] - archCentres[0] },
      time: { value: 0 },
    },
    defines: { SPANS: count },
    transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: `
      varying vec2 lake;
      void main() {
        lake = vec2(position.x, -position.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 lake;
      uniform vec3 eye;
      uniform vec3 arches[SPANS];
      uniform vec4 lamps[SPANS];
      uniform float halfWidth, pitch, time;

      // Signed distance to the two vertical piers and their semicircle.
      float rim(vec2 zy, vec3 arch) {
        return length(vec2(zy.x - arch.x, max(0.0, zy.y - arch.z))) - arch.y;
      }
      void main() {
        float dx = (eye.x - lake.x) * sign(eye.x - 307.0);
        float face = abs(eye.x - 307.0) - halfWidth;
        if (dx <= 0.0 || dx > face) discard;
        vec2 slope = vec2(lake.y - eye.z, eye.y) / dx;
        vec2 front = vec2(lake.y, 0.0) + slope * (face - dx);
        if (front.y > 6.2) discard;
        float wave = sin(lake.x * 9.3 + lake.y * 1.8 + time * 1.4);
        float crest = sin(lake.x * 16.7 - lake.y * 1.3 + wave * 1.8 - time * 1.6);
        front += vec2(wave + 0.75 * crest, crest - 0.4 * wave) * (0.03 + 0.018 * front.y);
        int i = int(floor((front.x - arches[0].x) / pitch + 0.5));
        if (i < 0 || i >= SPANS) discard;
        float d = rim(front, arches[i]);
        float back = rim(front + slope * (2.0 * halfWidth), arches[i]);
        float glow = 1.0 - smoothstep(0.0, 0.52, abs(d));
        float vault = smoothstep(-0.18, 0.2, back) * (1.0 - smoothstep(-0.2, 0.04, d));
        float light = max(0.82 * glow, vault * (0.67 + 0.13 * crest));
        float fade = 1.0 - 0.072 * front.y;
        gl_FragColor = vec4(lamps[i].rgb, lamps[i].a * light * fade * (0.85 + 0.15 * wave));
        #include <colorspace_fragment>
      }`,
  })
  const image = new T.Mesh(water.geometry, material)
  image.rotation.copy(water.rotation)
  image.position.y = 0.013
  image.renderOrder = 1
  parent.add(image)
  return (active, levels, time) => {
    const offset = eye.x < 307 ? 0 : count
    image.visible = active && eye.y > 0.1 && eye.y < 55 && Math.abs(eye.x - 307) > 2.5 &&
      Math.abs(eye.x - 307) < 105 && Math.abs(eye.z - 322) < 96 && lamps.some((_, i) => levels[i + offset] > 0)
    if (!image.visible) return
    for (let i = 0; i < count; i++) lamps[i].w = levels[i + offset]
    material.uniforms.time.value = time ?? 0
  }
}

// A small radial light on the paper and a wider pool on the lake share
// a single texture. Neither needs a shadow map or an extra point light.
function halo(paper) {
  const n = 48, data = new Uint8Array(n * n * 4).fill(255)
  for (let i = 0; i < n * n; i++) {
    const d = Math.hypot(i % n + 0.5 - n / 2, Math.floor(i / n) + 0.5 - n / 2) * 2 / n
    data[i * 4 + 3] = 255 * Math.max(0, 1 - d) ** 2.5
  }
  const map = new T.DataTexture(data, n, n)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  const light = { map, blending: T.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }
  const glow = new T.Sprite(new T.SpriteMaterial(light))
  glow.position.y = 0.59
  glow.scale.setScalar(2.32)
  const pool = new T.Mesh(new T.PlaneGeometry(3.5, 3.5), new T.MeshBasicMaterial(light))
  pool.rotation.x = -Math.PI / 2
  for (const part of [glow, pool]) {
    part.material.color = paper.color
    part.renderOrder = 2
  }
  return { glow, pool }
}

function waterLamp(parent) {
  const paper = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true, toneMapped: false })
  const flower = new T.Mesh(paperLotus(), paper)
  const wick = new T.Mesh(new T.SphereGeometry(0.11, 10, 8), new T.MeshBasicMaterial({ color: 0xfff2ab, toneMapped: false }))
  wick.position.y = 0.61
  wick.scale.y = 2.17
  const { glow, pool } = halo(paper)
  flower.add(wick, glow, pool)
  const ripple = new T.Mesh(new T.RingGeometry(0.97, 1, 48), new T.MeshBasicMaterial({
    color: 0xfff6c6, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false,
  }))
  ripple.rotation.x = -Math.PI / 2
  const marker = new T.Mesh(new T.OctahedronGeometry(0.285), new T.MeshBasicMaterial({ toneMapped: false }))
  marker.scale.y = 1.29
  parent.add(flower, ripple, marker)
  const hit = { x: 0, z: 0 }
  return (show, eye, t) => {
    flower.visible = ripple.visible = show.phase === 'aim' || show.phase === 'wave'
    marker.visible = flower.visible && show.bank === show.cue.bank
    if (!flower.visible) return
    const phase = show.phase === 'wave' ? show.time / rippleTime : 0
    const z = eye.z, target = archCentres[show.cue.center]
    // Sit on the *projected* crown, not a fixed row of floats. Different
    // arch heights and the retreat on release change its distance to shore.
    const frame = archProfile(z)
    waterPoint(eye, 307 + show.bank * frame.half, frame.spring + frame.radius, z, hit)
    const { spring, radius, half } = archProfile(target)
    const tint = colors[show.step]
    marker.position.set(307 + show.bank * (half + 0.38), spring + radius - 0.35, target)
    marker.material.color.copy(tint)
    paper.color.copy(tint).lerp(wick.material.color, 0.22)
    const x = hit.x + (307 + show.bank * 3.4 - hit.x) * phase
    flower.position.set(x, 0.067 + 0.036 * Math.sin(t * 1.86), z)
    pool.position.y = 0.022 - flower.position.y
    glow.material.opacity = 0.85 + 0.15 * Math.sin(t * 3.2)
    flower.rotation.y = 0.19 * t
    ripple.position.set(flower.position.x, 0.027, z)
    ripple.scale.setScalar(0.92 + 0.14 * Math.sin(t * 3) + 2.7 * phase)
    ripple.material.opacity = (show.aligned ? 0.95 : 0.62) * (1 - phase)
  }
}

export function illuminateLake(parent, water) {
  const source = outlines(), eye = new T.Vector3()
  parent.add(source.mesh)
  const echo = water.isWater ? null : reflectedArches(parent, water, eye)
  const flower = waterLamp(parent)
  const levels = new Float32Array(2 * count).fill(-1)
  return (show, camera, best, night, time) => {
    const { mesh, rows, shade, gains } = source
    const t = show.still && show.active ? null : time
    eye.copy(camera.position).divideScalar(metres)
    flower(show, eye, t ?? 0)
    mesh.visible = best.some(Boolean)
    if (mesh.visible) {
      for (const [i, { index, start, end, bank }] of rows.entries()) {
        const value = Math.fround(strength(show, index, bank, best, night))
        if (levels[i] === value) continue
        levels[i] = value
        const tint = colors[owner[index]]
        for (let j = start; j < end; j++) shade.setXYZW(j, tint.r, tint.g, tint.b, value * gains[j])
        shade.needsUpdate = true
      }
    }
    echo?.(mesh.visible, levels, t)
  }
}
