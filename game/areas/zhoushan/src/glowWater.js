import * as T from 'three'
import { glowRadius } from './glowRun.js'
import { WATER } from './kayak.js'

// Surface ribbons, whirlpools and camera-facing spray in one additive batch.
// No bloom pass or light/shadow maps. Only allocate on the first night run.
const capacity = 768
const surface = WATER + 0.025
const turn = Math.PI * 2
const vertexShader = `
  attribute vec4 site;
  attribute vec4 look;
  varying vec2 p;
  varying vec4 tint;
  void main() {
    p = position.xy;
    tint = look;
    vec4 eye = modelViewMatrix * vec4(site.xyz, 1.);
    if (look.x < .5) eye.xy += p * site.w;
    else eye += modelViewMatrix * vec4(p.x, 0., -p.y, 0.) * site.w;
    gl_Position = projectionMatrix * eye;
  }
`
const fragmentShader = `
  uniform float tick;
  varying vec2 p;
  varying vec4 tint;
  void main() {
    float q = dot(p,p);
    if (q > 1.) discard;
    float glow, core;
    if (tint.x < .5) {
      core = exp(-q*62.);
      glow = .48*exp(-q*6.) + .23*exp(-q*22.);
    } else {
      float r = sqrt(q);
      float t = tick + tint.w;
      float flecks = sin(31.*p.y+2.*t + 4.*cos(21.*p.x-t)) * sin(47.*p.x-t);
      if (tint.x < 1.5) {
        float a = atan(p.y,p.x + .00001);
        float wave = r + .016*sin(7.*a+t) + .01*cos(15.*a-2.*t) + .012*flecks;
        float edge = abs(wave-.74);
        float arcs = max(0.,sin(4.*a + 28.*wave - 2.*t));
        core = exp(-edge*76.) * (.65 + .35*arcs);
        glow = .66*exp(-edge*12.) + (.22 + .18*arcs)*exp(-edge*4.) + .11*(1.-r);
        glow *= 1. - smoothstep(.79, .99, r);
      } else {
        core = pow(max(0.,flecks),4.) * (1.-q);
        glow = (1.-q)*(1.-q) * (.42 + .29*flecks + .16*sin(22.*r-3.*t));
      }
    }
    vec3 color = vec3(.01,tint.z,1.)*glow + vec3(.49,1.,1.)*core;
    gl_FragColor = vec4(color, tint.y);
  }
`

export function createGlowWater(scene, calm = false) {
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0], 3))
  geometry.setIndex([0,1,2, 0,2,3])
  const sites = new T.InstancedBufferAttribute(new Float32Array(4 * capacity), 4).setUsage(T.DynamicDrawUsage)
  const looks = new T.InstancedBufferAttribute(new Float32Array(4 * capacity), 4).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('site', sites)
  geometry.setAttribute('look', looks)
  const tick = { value: 0 }
  const mesh = new T.Mesh(geometry, new T.ShaderMaterial({
    uniforms: { tick }, vertexShader, fragmentShader, transparent: true,
    depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
  }))
  mesh.name = '舟山 · 蓝眼泪'
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.renderOrder = 2
  scene.add(mesh)
  let count = 0

  function put(kind, x, y, z, radius, brightness, green, seed = 0) {
    if (count >= capacity || brightness < .005) return
    sites.setXYZW(count, x, y, z, radius)
    looks.setXYZW(count++, kind, brightness, green, seed)
  }

  function constellation(point, rank, time) {
    const energy = rank === 0 ? 1 : .38 / rank
    put(1, point.x, surface, point.z, glowRadius / .74, energy, .76, rank)
    put(0, point.x, surface + .14, point.z, 1.44, energy * .68, .65)
    const amount = rank === 0 ? 156 : 48
    for (let i = 0; i < amount; i++) {
      const a = i * 2.39996 + time * .13
      const f = (i * .41421 + time * (.28 + i % 5 * .03)) % 1
      const radius = glowRadius * (i % 4 ? .92 + .09 * Math.sin(i * 42 + time) : .72 * f)
      const h = i % 3 || calm ? .032 : f * f * (i % 4 ? .74 : 1.38)
      put(0, point.x + radius * Math.cos(a), surface + h, point.z + radius * Math.sin(a),
        .06 + .05 * (i % 3), energy * Math.sin(f * Math.PI), .82)
    }
  }

  // Follow measured positions, even when reversing or turning against a bank.
  function wake(run, boat, time) {
    const { track } = run
    const power = Math.min(1, Math.abs(boat.speed) * .35)
    put(2, boat.position.x, surface, boat.position.z, 2.36, .37 + .53 * power, .53)
    for (let j = 0; j < Math.min(18, track.length - 1); j++) {
      const i = track.length - 1 - j
      const [x, z] = track[i]
      const dx = track[i - 1][0] - x, dz = track[i - 1][1] - z
      const d = Math.hypot(dx, dz)
      if (d < .02) continue
      const t = j / 18
      const energy = Math.min(1, d * 3.5) * (1 - t)
      for (const side of [-1, 1]) {
        const width = side * (.41 + t * 1.74)
        const u = x + dz / d * width, v = z - dx / d * width
        put(2, u, surface, v, .64 + t, energy * .63, .53, i)
        for (let k = 0; k < 7; k++) {
          const a = i * 23 + k * 2.4 + .32 * time
          const r = .12 + k * .058 + t * .38
          put(0, u + r * Math.sin(a), surface + .025 * (k % 3), v + r * Math.cos(a),
            .054 + .029 * (k % 4), energy * (.57 + .4 * Math.cos(a)), .69)
        }
      }
    }
  }

  return (run, boat, time) => {
    mesh.visible = !!run
    if (!run) return
    count = 0
    tick.value = time * (calm ? .27 : 1)
    wake(run, boat, tick.value)
    if (!run.done) {
      for (let i = 0; i < 4 && run.next + i < run.gates.length; i++)
        constellation(run.gates[run.next + i], i, tick.value)
    }
    const age = run.elapsed - run.last
    if (!calm && age < 1.25 && !run.done) {
      const { x, z } = run.gates[run.next - 1]
      const f = age / 1.25
      put(1, x, surface, z, 4.2 + 2.4 * f, 1 - f, .88)
      for (let i = 0; i < 94; i++) {
        const a = turn * i / 94
        const r = glowRadius + f * (1 + i % 3)
        const h = f * (1 - f) * (2 + i % 5)
        put(0, x + Math.cos(a) * r, surface + h, z + Math.sin(a) * r, .19, 1 - f, .95)
      }
    }
    if (run.done) constellation(boat.position, 0, tick.value)
    geometry.instanceCount = count
    sites.needsUpdate = looks.needsUpdate = true
  }
}
