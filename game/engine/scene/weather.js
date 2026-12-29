import {
  DoubleSide, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry,
  LineSegments, Mesh, ShaderMaterial, Vector3,
} from 'three'

// An immutable field of seeds moves through a box around the main camera.
// Wrapping happens in world space. Panning and reflections do not drag the
// rain with the view, and fading the edges hides the recycled particles.
const field = `
  uniform float clock;
  uniform float night;
  uniform vec3 observer;
  attribute vec4 seed;
  varying vec4 tint;

  vec3 wrapField(vec3 drift, vec3 span) {
    return mod(seed.xyz * span + drift - observer + .5 * span, span) - .5 * span;
  }
  float fade(vec3 offset, float reach) {
    float radius = length(offset.xz);
    return smoothstep(.85, 2.5, length(offset))
      * (1. - smoothstep(reach * .63, reach, radius))
      * (1. - smoothstep(5., 7.95, abs(offset.y)));
  }
`

const rain = field + `
  void main() {
    float speed = seed.w;
    vec3 velocity = vec3(1.9, -13. - 10. * speed, .8);
    vec3 drift = velocity * clock;
    drift.x += .63 * sin(clock * .89 + seed.y * 2.);
    vec3 offset = wrapField(drift, vec3(36., 16., 36.));
    float tail = position.y;
    float alpha = fade(offset, 17.8) * (.15 + .17 * speed) * mix(1., .68, night);
    tint = vec4(mix(vec3(.72, .87, 1.), vec3(.52, .71, 1.), night), alpha * (1. - .83 * tail));
    vec3 p = observer + offset - velocity * tail * (.009 + .013 * speed);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }
`

const leaves = field + `
  uniform float autumn;
  attribute vec3 fan;
  void main() {
    float phase = seed.x * 31. + seed.y * 17.;
    float turn = clock * (.8 + 1.4 * seed.w) + phase;
    float gust = sin(clock * .81 + phase * .17);
    float sway = sin(turn * 1.47);
    // A common breeze carries the field while individual pieces tumble.
    vec3 drift = vec3(clock * .86 + gust * .72 + .34 * cos(turn),
      -clock * (.58 + seed.w * .42 + .22 * autumn) + .15 * sway, clock * .32 + .44 * sin(turn));
    vec3 offset = wrapField(drift, vec3(26., 16., 26.));
    float spin = turn + .9 * sway;
    float tilt = .36 + .89 * sin(1.82 * turn);
    vec3 across = vec3(cos(spin), 0., sin(spin));
    vec3 along = vec3(-sin(spin) * cos(tilt), sin(tilt), cos(spin) * cos(tilt));
    vec3 normal = cross(across, along);
    vec3 local = mix(position, fan, autumn);
    float size = (.052 + seed.z * .046) * mix(1., 1.45, autumn);
    vec3 p = observer + offset + size * (across * local.x + along * local.y + normal * local.z);
    vec3 pink = mix(vec3(1., .42, .57), vec3(1., .86, .82), seed.w);
    vec3 amber = mix(vec3(.83, .15, .028), vec3(1., .72, .08), seed.w);
    float light = (.74 + .26 * abs(normal.y)) * (.9 + .3 * local.y);
    vec3 color = mix(pink, amber, autumn) * light * mix(1., .47, night);
    tint = vec4(color, .94 * fade(offset, 12.9));
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }
`

function makeField(raining, mobile, high) {
  const rainCount = high ? (mobile ? 1536 : 3100) : (mobile ? 1152 : 2432)
  const count = raining ? rainCount : (mobile ? 284 : 576)
  const geometry = new InstancedBufferGeometry()
  const seeds = new Float32Array(count * 4)
  let state = 18437
  for (let i = 0; i < seeds.length; i++) {
    state = state * 16807 % 2147483647
    seeds[i] = state / 2147483647
  }
  geometry.setAttribute('seed', new InstancedBufferAttribute(seeds, 4))
  geometry.instanceCount = count
  if (raining) {
    geometry.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 0, 1, 0], 3))
  } else {
    // A cupped, notched blossom and a folded fan-shaped leaf share topology.
    geometry.setAttribute('position', new Float32BufferAttribute([
      0, 0, -.06, 0, -.55, .02, -.24, -.23, .07, -.34, .08, .14, -.28, .36, .13,
      -.13, .47, .11, 0, .36, .09, .13, .47, .11, .28, .36, .13, .34, .08, .14, .24, -.23, .07,
    ], 3))
    geometry.setAttribute('fan', new Float32BufferAttribute([
      0, -.18, -.06, 0, -.57, .05, -.04, -.23, .02, -.52, .06, .15, -.42, .32, .15,
      -.19, .49, .09, 0, .27, -.02, .19, .49, .09, .42, .32, .15, .52, .06, .15, .04, -.23, .02,
    ], 3))
    const triangles = []
    for (let i = 1; i <= 10; i++) triangles.push(0, i, i % 10 + 1)
    geometry.setIndex(triangles)
  }
  const material = new ShaderMaterial({
    uniforms: { clock: { value: 0 }, night: { value: 0 }, autumn: { value: 0 }, observer: { value: new Vector3() } },
    vertexShader: raining ? rain : leaves,
    fragmentShader: `
      varying vec4 tint;
      void main() {
        gl_FragColor = tint;
        #include <colorspace_fragment>
      }
    `,
    transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true, toneMapped: false,
  })
  const object = raining ? new LineSegments(geometry, material) : new Mesh(geometry, material)
  object.name = raining ? 'weather/rain' : 'weather/leaves'
  object.frustumCulled = false
  object.renderOrder = 36
  return object
}

// The camera rises through the low layer of mist when entering aerial view.
// Seasonal leaves and blossoms keep the current daylight or night preset.
export function weatherFog(fog, weather, height) {
  if (weather !== 'rain' && weather !== 'mist') return
  const falloff = Math.max(.36, Math.min(1, 300 / Math.max(1, height)))
  fog.density = (weather === 'rain' ? .0031 : .0074) * falloff
}

/** Apply after the area sets the current time of day's base fog density. */
export function createWeather(scene, mobile, high = false) {
  let drops, petals, active, disposed = false
  let fog, baseDensity, adjustedDensity, sky, baseIntensity, adjustedIntensity

  function restore() {
    // Do not undo a new daylight/night preset or a replacement sky.
    if (fog && fog.density === adjustedDensity) fog.density = baseDensity
    if (sky && scene.background === sky && scene.backgroundIntensity === adjustedIntensity) {
      scene.backgroundIntensity = baseIntensity
    }
    fog = sky = undefined
  }

  function update(dt, camera, weather, night, aerial, indoors) {
    if (disposed) return
    restore()
    const darkness = Math.min(1, Math.max(0, Number(night) || 0))
    const raining = weather === 'rain'
    const mist = weather === 'mist'
    if (!indoors && (raining || mist)) {
      if (scene.fog?.isFogExp2) {
        fog = scene.fog
        baseDensity = fog.density
        weatherFog(fog, weather, camera.position.y)
        adjustedDensity = aerial ? baseDensity + (fog.density - baseDensity) * .18 : fog.density
        fog.density = adjustedDensity
      }
      if (scene.background) {
        sky = scene.background
        baseIntensity = scene.backgroundIntensity
        adjustedIntensity = baseIntensity * (raining ? .57 : .81)
        scene.backgroundIntensity = adjustedIntensity
      }
    }
    let next
    if (!aerial && !indoors && (raining || weather === 'spring' || weather === 'fall')) {
      if (raining) next = drops ??= makeField(true, mobile, high)
      else next = petals ??= makeField(false, mobile, high)
    }
    if (next !== active) {
      active?.removeFromParent()
      active = next
      if (active) scene.add(active)
    }
    if (!active) return
    const uniforms = active.material.uniforms
    uniforms.observer.value.copy(camera.position)
    uniforms.clock.value += Number.isFinite(dt) ? Math.max(0, Math.min(dt, .1)) : 0
    uniforms.night.value = darkness
    uniforms.autumn.value = weather === 'fall' ? 1 : 0
  }

  function dispose() {
    if (disposed) return
    disposed = true
    restore()
    active?.removeFromParent()
    for (const object of [drops, petals]) {
      object?.geometry.dispose()
      object?.material.dispose()
    }
    active = drops = petals = undefined
  }

  return { update, dispose }
}
