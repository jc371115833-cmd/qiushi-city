import * as T from 'three'

const { sin, cos, PI, floor } = Math
const { lerp, smoothstep } = T.MathUtils
const cache = new WeakMap()
let texture

// One repeatable, linear texture. Channels hold pigment, shift along the
// fibre, specular strength and coverage. Filter thin detail out at distance.
function fibres() {
  if (texture) return texture
  const w = 512, h = 128
  const data = new Uint8ClampedArray(w * h * 4)
  let seed = 4321
  const noise = Float32Array.from({length:w}, () => (seed = seed * 16807 % 2147483647) / 2147483647)
  function at(x, period = w) {
    const i = floor(x), mask = period - 1
    return lerp(noise[i & mask], noise[(i + 1) & mask], x - i)
  }
  for (let y = 0; y < h; y++) {
    const t = y / (h - 1)
    for (let x = 0; x < w; x++) {
      const u = 2 * PI * x / w
      const p = x + 3.4 * sin(4*u + 5*t) + 1.3 * sin(11*u - 8*t)
      const tuft = at(p / 16, 32), group = at(p / 4 + 7, 128), strand = at(p)
      const glint = at(p * .5 + 41, 256)
      const end = .82 + .105 * group + .088 * strand
      data.set([
        6 + 49 * tuft + 128 * group + 84 * strand,
        22 + 89 * group + 86 * glint + 56 * at(p + 29),
        14 + 77 * strand + 57 * glint + 107 * at(p / 4 - 36, 128),
        255 * (1 - smoothstep(t, end - .026, end + .03)),
      ], (y * w + x) * 4)
    }
  }
  texture = new T.DataTexture(new Uint8Array(data.buffer), w, h)
  texture.wrapS = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

// Diffuse response across cylindrical fibres and two Kajiya-Kay lobes along
// them. Use Three's visible incident light (including shadow attenuation).
function surface(tone, veil, natural) {
  const mat = new T.MeshStandardMaterial({
    map: fibres(), color: tone, vertexColors: true, roughness: .82, side: T.DoubleSide,
    transparent: veil, alphaTest: veil ? .025 : .23, depthWrite: !veil, forceSinglePass: true,
  })
  mat.onBeforeCompile = shader => {
    shader.uniforms.silk = { value: natural ? 1 : 0 }
    shader.vertexShader = `
      #ifndef USE_TANGENT
        attribute vec4 tangent;
      #endif
      varying vec3 vFibre;
    ` + shader.vertexShader.replace('#include <normal_vertex>', `
      #include <normal_vertex>
      vFibre = normalMatrix * (cross(normal, tangent.xyz) * tangent.w);
    `)
    shader.fragmentShader = `
      #define CAMPUS_HAIR
      uniform float silk;
      varying vec3 vFibre;
      vec3 axis;
      vec4 fibre;
      float sheen;
    ` + shader.fragmentShader.replace('#include <lights_physical_pars_fragment>', `
      #include <lights_physical_pars_fragment>
      void hairLight(const in IncidentLight light, const in vec3 pos, const in vec3 n, const in vec3 v,
                     const in vec3 coat, const in PhysicalMaterial surface, inout ReflectedLight result) {
        float nl = dot(n, light.direction);
        float cone = dot(axis, light.direction);
        float wrap = .17 + .83 * smoothstep(-.45, .94, nl);
        vec3 energy = light.color * wrap * sqrt(max(0., 1. - cone*cone));
        result.directDiffuse += energy * BRDF_Lambert(surface.diffuseColor);
        vec3 h = normalize(v + light.direction);
        float d = dot(axis, h) + (.5 - fibre.g) * .28;
        float primary = d - .055;
        float secondary = d + .14;
        vec3 shine = vec3(.025,.025,.026) * exp(-43. * primary * primary)
                   + vec3(.014,.010,.008) * exp(-17. * secondary * secondary);
        if (silk > .5) {
          float rim = pow(clamp(1. - abs(dot(n,v)),0.,1.),2.);
          float glint = .41 + .67*fibre.g + 1.12*rim;
          shine = vec3(.024,.025,.033)*exp(-70.*primary*primary)*glint
                + vec3(.010,.009,.013)*exp(-19.*secondary*secondary);
        }
        result.directSpecular += energy * shine * sheen;
      }
      #undef RE_Direct
      #define RE_Direct hairLight
    `).replace('#include <map_fragment>', `
      axis = vFibre * inversesqrt(max(dot(vFibre, vFibre), 1.e-5));
      fibre = texture2D(map, vMapUv);
      float brightness = dot(diffuse, vec3(.3,.6,.1));
      float dark = 1. - smoothstep(.015,.055,brightness);
      vec3 hue = mix(diffuse, vec3(brightness), .31) * mix(vec3(1.), vec3(1.29,1.,.78), dark);
      if (silk > .5) hue = mix(diffuse, vec3(.73,.86,1.)*brightness,dark);
      diffuseColor.rgb = hue * vColor.r * (.18 + 1.47*fibre.r);
      sheen = (.25 + 2.5 * fibre.b*fibre.b) * vColor.r;
      #ifndef OPAQUE
        float edge = 1. - smoothstep(.39,1.,abs(vColor.g));
        diffuseColor.a *= vColor.b * (.11 + 1.05 * fibre.b) * fibre.a * edge;
      #else
        diffuseColor.a *= fibre.a;
        sheen *= .68 + .46*vColor.g;
      #endif
    `).replace('#include <color_fragment>', '')
  }
  return mat
}

// Fold the short ends into the nape. Fine guide strands in the drawing
// carry an ink line, so reduce their diameter for the close-up material.
function trim(shape, cut) {
  const source = shape.geometry
  const geometry = new T.BufferGeometry()
  geometry.setIndex(source.index)
  for (const [key, attr] of Object.entries(source.attributes)) geometry.setAttribute(key, attr)
  const p = source.attributes.position.clone()
  geometry.setAttribute('position', p)
  const centre = new T.Vector3(), a = new T.Vector3()
  for (const {start, cols, steps, width} of shape.locks) {
    if (width > 6) continue
    for (let row = 0; row <= steps; row++) {
      const i = start + row * (cols + 1)
      centre.set(0,0,0)
      for (let j = 0; j < cols; j++) centre.add(a.fromBufferAttribute(p, i+j))
      centre.divideScalar(cols)
      const scale = (.26 + .74 * smoothstep(width,.42,6)) * (1 - .32 * smoothstep(row / steps,.53,.98))
      for (let j = i; j <= i + cols; j++) {
        a.fromBufferAttribute(p,j).lerp(centre, 1-scale)
        p.setXYZ(j, a.x, a.y, a.z)
      }
    }
  }
  const crop = cut !== 2 && cut !== 3 && cut !== 5
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const crown = smoothstep(y, 96, 150) * (1-smoothstep(Math.abs(z - 6), 0, 65))
    y += crown * (crop ? 10 : 6) - 4 * smoothstep(y,142,169) * smoothstep(z,23,65)
    if (cut === 0) y -= 7 * smoothstep(y,150,166) * (1-smoothstep(z,25,80))
    // Separate the back curtain from the lock over the left shoulder.
    // Leave clearance for the neckline when the head tilts in the studio.
    if (cut === 3) {
      const back = (1 - smoothstep(z, 37, 63)) * smoothstep(z, -112, -25)
      z -= 52 * back * smoothstep(-y, 0, 103)
    }
    if (crop || cut === 2) {
      if (i < shape.locks[0].start) {
        const temple = smoothstep(z, 7, 30) * (1 - smoothstep(y, 61, 92))
        x *= 1 - .06 * temple
        y += 12 * temple
        const nape = (1 - smoothstep(y, -6, 58)) * smoothstep(-z, 2, 22)
        x *= 1 + .047 * nape
        if (cut === 2) z += 11 * nape * smoothstep(-z, 27, 61)
      } else if (!shape.natural) {
        const tuck = (1-smoothstep(y, -28, 55)) * smoothstep(-z, 23, 65) * (1-smoothstep(-z, 108, 135))
        x *= 1 - .045 * tuck
        z += (crop ? 17 : 21) * tuck
        y += 4 * tuck
        const temple = smoothstep(Math.abs(x), 61, 70)*smoothstep(z, 12, 29)*(1-smoothstep(z,38,62))
        y += temple * (1 - smoothstep(y, 22, 55)) * 8
      }
    }
    if(shape.natural) {
      // The fitted eye plane is higher than on the original scalp. Keep
      // the dark tips above the pupil and retain long wisps at the temples.
      const brow = smoothstep(z, 59, 92) * (1-smoothstep(y, 51, 108))
      const slit = 1-smoothstep(Math.abs(Math.abs(x)-31), 6, 29)
      y += brow * (cut === 2 ? 7+7*slit : 6+12*slit)
      x *= 1+.046*brow
    }
    p.setXYZ(i, x, y, z)
  }
  return geometry
}

// Reconstruct points on each lock from its cross-sections. Add thin groups
// which lift clear of the silhouette, feather the forehead and split near
// the tips. All groups share one transparent draw, independent of dye.
function veilGeometry(shape, hair, cut) {
  let seed = 437 + cut
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const p = shape.geometry.attributes.position
  const a = new T.Vector3(), b = new T.Vector3()
  for (const {start, cols, steps, width, interior} of shape.locks) {
    const count = interior ? 2 : width > 6 ? 5 : width > 2 ? 3 : 2
    const rows = Math.min(steps, interior ? 12 : 21)
    for (let k = 0; k < count; ++k) {
      const phase = random() * 2 * PI, bias = random(), side = k % 2 ? -1 : 1
      const angle = side * (.16 + 1.5 * bias)
      const radius = (.43 + random() * 1.08) * Math.min(1.65, .58 + width * .096)
      const rise = .45 + 3.6 * random()
      const finish = 1 - .22 * random()
      const offset = random(), value = .64 + .57 * random()
      const sample = row => {
        const t = row / steps
        const i = start + row * (cols + 1)
        const theta = angle + .38 * sin(5 * t + phase)
        const j = (.5 + theta / (2 * PI)) * cols
        const at = i + floor(j)
        const q = new T.Vector3().fromBufferAttribute(p, at).lerp(a.fromBufferAttribute(p, at + 1), j - floor(j))
        a.fromBufferAttribute(p, i)
        b.fromBufferAttribute(p, i + (cols >> 1))
        a.lerp(b, .5)
        const lift = sin(t * PI) * (rise + 1.1 * sin(7*t + phase)) + 3*t*t*bias
        return q.addScaledVector(a.sub(q).normalize(), -lift)
      }
      const path = []
      for (let r = 0; r <= rows; r++) {
        const z = finish * r / rows * steps
        const i = floor(z)
        path.push(sample(i).lerp(sample(i + 1), z - i))
      }
      hair.grid(1, rows, (u,t) => {
        const row = Math.round(rows * t), q = path[row].clone()
        const tangent = a.subVectors(path[Math.min(rows,row+1)], path[Math.max(0,row-1)])
        const normal = b.set(sin(angle), .41 * sin(phase), cos(angle))
        const spread = sin(PI*t) ** .54
        q.addScaledVector(normal.cross(tangent).normalize(), (2*u-1)*radius*spread)
        return [q, new T.Color(value, 2*u-1, .95*spread), offset + u*.028*radius, t]
      })
    }
  }
  if(shape.natural){
    // Wisps trace a loose, separate arc over the dark temple masses. Wind
    // turns the final centimetres away from the cheek and the main lock.
    for(const s of [-1,1])for(let i=0;i<32;i++){
      const low=cut===2, r=random(), k=random(), wave=random(), tint=random()
      const curve=new T.CatmullRomCurve3([
        new T.Vector3(s*(13+23*r),122+21*k,70),
        new T.Vector3(s*(31+21*r),111+11*k,94+10*k-7*r),
        new T.Vector3(s*(48+10*r),78+22*k,103-13*r),
        new T.Vector3(s*(57+13*r),52+13*k,88-21*r+7*wave),
        new T.Vector3(s*(65+10*wave),33+11*k,low?58+23*k:64-33*r),
        new T.Vector3(s*(low?58+14*r:71+8*r),low?-6-44*r:17+23*k,low?46+22*wave:35-16*r),
      ])
      const path=curve.getPoints(22)
      hair.grid(1,22,(u,t)=>{
        const q=path[Math.round(22*t)].clone(), f=sin(PI*t)**.5
        q.z+=f*(4*sin(t*7+7*k)+(u-.5)*(1.8+1.9*wave))
        q.x+=s*f*(5*sin(t*8+6*wave)+(u-.5)*2.1)
        q.y+=f*4.5*sin(5*t+k*5)
        return [q,new T.Color(.55+.31*wave,2*u-1,.76*f),tint+u*.042,t]
      })
    }
  }
  // Carry the fringe over the angular edge of the underlayer. A few
  // lighter, finer hairs fall in front of the ears on the short cuts.
  if (cut !== 3 && cut !== 5) for (const s of [-1, 1]) {
    for (let i = 0; i < 21; i++) {
      const f = i / 20, bias = sin(13*i), end = 30 + 23*f + 7*bias
      const curve = new T.CatmullRomCurve3([
        new T.Vector3(s*64, 109, 58),
        new T.Vector3(s*77, 82, 49 - 27*f),
        new T.Vector3(s*78, 64, 46 - 28*f),
        new T.Vector3(s*(72 + 5*f), end, 39 - 22*f + 2*bias),
      ])
      const radius = 2 + 2*random(), offset = random()
      const path = curve.getPoints(16)
      hair.grid(1, 16, (u,t) => {
        const q = path[Math.round(16*t)].clone()
        const taper = sin(PI*t) ** .62
        q.z += (2*u-1)*radius*taper
        q.x += s*bias
        return [q,new T.Color(.53 + .23*f, 2*u-1, .95*taper), offset + u*.075, t]
      })
    }
    for (let i = 0; i < 24; ++i) {
      const a = .18 + 1.19 * i / 23, offset = random(), bend = 2*random()-1
      const hem = (cut === 2 ? -7 : -18) + 35 * sin(a) ** 4 + 18 * sin(a) ** 18
      hair.grid(1, 10, (u,t) => {
        const taper = sin(PI*t) ** .55
        const y = lerp(54, hem - 8 + 5*bend, t)
        const angle = a + .05 * ((2*u-1) * taper + bend * sin(5*t))
        const width = 52 + 32 * smoothstep(y, -45, 53)
        const depth = 50 + 55 * smoothstep(y, -42, 60)
        const tuck = cut === 2 ? 11 * (1-smoothstep(y,-6,58)) : 0
        const q = new T.Vector3(s * width * sin(angle), y, -(depth-tuck) * cos(angle) - 10)
        return [q,new T.Color(.65,2*u-1,.94*taper),offset + .082*u,t]
      })
    }
  }
  const geometry = hair.geometry()
  geometry.computeTangents()
  return geometry
}

export function realisticHair(shape, hair, cut, tone) {
  if (!cache.has(shape)) {
    const geometry = trim(shape, cut)
    cache.set(shape, {
      geometry, fringe: veilGeometry({geometry, locks:shape.locks,natural:shape.natural}, hair, cut),
      material: surface(tone, false, shape.natural), fringeMaterial: surface(tone, true, shape.natural),
    })
  }
  return cache.get(shape)
}
