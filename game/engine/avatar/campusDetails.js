import * as T from 'three'
import { PI, cos, sin, lerp, ramp } from './garmentMesh.js'
import { thread } from './illustratedKits.js'
import { knit } from './knit.js'
import { trouserPaint } from './scholarTrousers.js'

// The costume and the skin use the same key light as the portrait. Keep
// broad bands for fabric and a warmer, shallower shadow on the forearms.
function paintedLight(shader, surface) {
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>`)
    .replace(/#include <lights_toon_fragment>[\s\S]+?vec3 outgoingLight = [^;]+;/, `
      vec3 tint = vec3(1.);
      float key = .82;
      float shadow = 1.;
      #if NUM_DIR_LIGHTS > 0
        vec3 sun = directionalLights[0].color;
        float peak = max(sun.r,max(sun.g,sun.b));
        tint = mix(vec3(1.), sun/max(.001,peak),.39)*mix(.58,1.,smoothstep(.02,2.65,peak));
        key = dot(nonPerturbedNormal, directionalLights[0].direction);
        shadow = smoothstep(.43,.89,getShadowMask());
      #endif
      float edge = .016 + .65*fwidth(key);
      float facing = abs(dot(nonPerturbedNormal, normalize(vViewPosition)));
      ${surface}
      vec3 outgoingLight = wash * tint;
    `)
}

const materials = new Map()
const yarn = new T.MeshToonMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false })
knit(yarn)
yarn.onBeforeCompile = shader => {
  // Bind-space coordinates keep painted seams fixed to the bent trouser leg.
  shader.vertexShader = 'attribute float denim; varying vec4 grainLine;\n' + shader.vertexShader.replace(
    '#include <begin_vertex>', '#include <begin_vertex>\n grainLine = vec4(position * 1000., denim);')
    .replace('#include <beginnormal_vertex>', `
      #include <beginnormal_vertex>
      if (denim > .5 && denim < 1.5) {
        float centre = (1.-smoothstep(.012,.056,abs(position.x))) *
          smoothstep(.031,.076,-position.y) * (1.-smoothstep(.27,.41,-position.y));
        vec3 guide = vec3(-.56*sign(position.x),-.23,clamp((position.z+.04)*17.,-1.,1.));
        objectNormal = normalize(mix(objectNormal,guide,.72*centre));
      }
    `)
  shader.fragmentShader = 'varying vec4 grainLine;\n' + shader.fragmentShader
  paintedLight(shader, `
    vec3 albedo = diffuseColor.rgb;
    float lit = smoothstep(.16-edge,.16+edge,key)*shadow;
    float gleam = smoothstep(.665-edge,.665+edge,key)*lit;
    float ivory = smoothstep(.52,.80,albedo.r);
    vec3 cool = mix(vec3(.52,.53,.61),vec3(.845,.787,.76),ivory);
    vec3 band = mix(cool,vec3(.935,.925,.94),lit);
    float grain = texture2D(normalMap,vNormalMapUv).a-.50;
    vec3 wash = albedo * (band + .11*gleam) * (1. + .085*grain);
    ${trouserPaint}
    wash *= .88 + .12*smoothstep(.015,.20,facing);
    wash += .025 * lit * (1.-smoothstep(0.,.22,facing));
  `)
}

export const clothTrim = new T.MeshToonMaterial({ vertexColors:true, side:T.DoubleSide, toneMapped:false })
clothTrim.onBeforeCompile = shader => paintedLight(shader, `
  float lit = smoothstep(.065-edge,.065+edge,key)*shadow;
  vec3 wash = diffuseColor.rgb * mix(vec3(.50,.49,.54),vec3(1.),lit);
`)

export function panelCloth(tone) {
  if (!materials.has(tone)) {
    const color = new T.Color(tone).multiply(new T.Color(1.10,1.23,1.30))
    const skin = new T.MeshToonMaterial({ vertexColors: true, color, side: T.DoubleSide, toneMapped: false })
    skin.onBeforeCompile = shader => {
      // The small triangle inside the blouse sits on the collarbone.
      // Match the portrait's unshadowed throat even under the lapels.
      shader.vertexShader = 'varying float atNeck;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\n atNeck = step(.50,position.y);')
      shader.fragmentShader = 'varying float atNeck;\n' + shader.fragmentShader
      paintedLight(shader, `
        float lit = smoothstep(-.42-edge,-.42+edge,key)*shadow;
        vec3 wash = diffuseColor.rgb * mix(vec3(.90,.716,.72),vec3(1.),lit);
        wash *= mix(vec3(.90,.73,.71),vec3(1.),smoothstep(.02,.18,facing));
        wash = mix(wash, diffuseColor.rgb, atNeck);
      `)
    }
    materials.set(tone, [yarn, skin])
  }
  return materials.get(tone)
}

// Expand after skinning. The bias keeps the back shell out of the front
// surface across the elbow. Limit thickness both on screen and in metres.
export const clothInk = new T.MeshBasicMaterial({side:T.BackSide, toneMapped:false, color:0x352b33})
clothInk.onBeforeCompile = shader => {
  shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
    #include <project_vertex>
    vec3 axis = normal;
    #ifdef USE_SKINNING
      axis = mat3(skinMatrix) * axis;
    #endif
    float width = min(-mvPosition.z*.0034/projectionMatrix[1][1], .00205);
    mvPosition.xyz += normalize(normalMatrix * axis)*width;
    mvPosition.xyz *= 1. + (.72*width + .00085)/max(.001,-mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
  `)
}

export function traceCloth(body, active, ink = clothInk) {
  let line = body.children.find(x => x.name === 'Campus ink')
  if (!active) {
    if (line) line.visible = false
    return
  }
  if (!line) {
    line = body.isSkinnedMesh ? new T.SkinnedMesh(body.geometry, ink) : new T.Mesh(body.geometry, ink)
    line.name = 'Campus ink'
    line.frustumCulled = false
    if (body.isSkinnedMesh) line.bind(body.skeleton, body.bindMatrix)
    body.add(line)
  }
  line.geometry = body.geometry
  line.material = ink
  line.visible = true
}

// Wristbands are weighted like the forearm. Place them behind the point
// where the sleeve and the hand start blending into the hand joint.
export function wristDetail(g, sign, id, scale, tube) {
  if (sign < 0) return
  const gold = 0xdcb486
  if (id === 1) {
    for (const offset of [-4, 3]) g.grid(40, 6, (u, v) => {
      const a = u * PI * 2, b = v * PI * 2
      const t = 571 + offset + 4.2 * cos(a) + 1.7 * sin(b)
      return tube(t, a, scale * 35.8 + 1.7 * cos(b), offset < 0 ? gold : 0xb4865a, 1.24 + .57 * sin(b))
    })
    return
  }
  g.grid(40, 7, (u, v) => {
    const edge = v === 0 || v === 1
    return tube(566 + 24 * v, PI * 2 * u, 36 * scale + (edge ? 0 : 2), edge ? 0x453834 : 0x342d2c, .96)
  })
  // Silver bezel, ink dial and minute marks, on the outside of the wrist.
  g.grid(48, 8, (u, v, i, j) => {
    const a = u * PI * 2
    const r = [21, 21, 20, 19, 18, 17, 16, 14, 0][j]
    const depth = 36 * scale + [0, 7, 9, 9, 9, 7, 7, 7, 8][j]
    const d = r * sin(a)
    const dye = j <= 4 ? 0xb9b7b0 : (i % 4 === 0 && j === 6) ? 0xfffadd : 0x263b52
    return tube(578 + r * cos(a), .9 + Math.atan2(d, depth), Math.hypot(depth, d), dye, .93 + .3 * cos(a))
  })
  for (const [a, length] of [[2.22, 12], [-2.15, 9]]) {
    g.grid(2, 4, (u, v) => {
      const d = v * length * sin(a) + (u - .5) * 2
      const depth = 36 * scale + 8.7
      return tube(578 + v * length * cos(a), .9 + Math.atan2(d, depth), Math.hypot(depth, d), 0xffecd4, 1)
    })
  }
}

export function panelCollar(g, outfit, placket, shirt) {
  const { jacket } = outfit
  const stitch = outfit.natural ? (shirt ? 0x627c76 : 0x1c2a44) : shirt ? 0xc0a794 : 0x435573
  const dye = outfit.natural ? jacket : shirt ? 0xfff6e7 : 0x777e90
  for (const sign of [-1, 1]) {
    const reflect = p => [p[0] * sign, p[1], p[2]]
    // Anchor the lapels directly to the same curved opening as the front
    // seam. A folded facing returns to the shoulder instead of projecting
    // into free space at the sides.
    const lower = placket(1, shirt ? 555 : 594, 1, 7)
    const turn = shirt ? [45, 641, 43] : [59, 675, 40]
    const point = shirt ? [92, 534, 72] : [128, 618, 67]
    const shoulder = shirt ? [79, 662, -49] : [102, 703, -44]
    function flap(u, v) {
      const p = [0, 1, 2].map(i => lerp(lerp(lower[i], point[i], u), lerp(turn[i], shoulder[i], u), v))
      p[0] += 11 * sin(PI * u) * v + (shirt ? 6 : -3) * sin(PI * v)
      p[1] += (shirt ? 33 : 6) * sin(PI * u) * (1 - v)
      p[2] += (shirt ? 14 : 7) * sin(PI * u) + (9 + u * 14) * sin(PI * v)
      const edge = ramp(v, .96, 1)
      const shade = .88 + .14 * sin(PI * u) + .10 * v - .19 * edge
        - .19 * (1 - ramp(u, 0, .09)) * sin(PI * v)
      return [...reflect(p), dye, shade]
    }
    g.grid(16, 14, flap, false, sign < 0)
    // Turn the exposed edge back towards the chest. This lining closes
    // the oblique sight line through the lapel to hair or backpack straps.
    g.grid(6, 16, (u, v) => {
      const p = flap(0, v)
      const fold = u * (1 - .995 * ramp(v, .61, 1))
      return [p[0] + sign * fold * (shirt ? 16 : 27), p[1] - fold * 12,
        p[2] - fold * 78, dye, .78 - .26 * u]
    }, false, sign < 0)
    if (shirt) {
      // The facing follows the open front to the back of the neck. Keep
      // it continuous even when the shoulder joint rotates with a gesture.
      g.grid(13, 5, (u, v) => {
        const p = flap(u, 1)
        const roll = ramp(u, .03, .46)
        return [p[0] * (1 + (.12 - .5 * roll) * v), p[1] - v * 24, p[2] - v * 28, jacket, .78 - .25 * v]
      })
    }
    g.grid(16, 4, (u, v) => {
      const p = flap(u, 0)
      return [p[0], p[1] - 3 * v, p[2] - v * 28, jacket, .52 + .19 * v]
    })
    g.grid(14, 6, (u, v) => {
      const p = flap(1, u)
      const drop = shirt ? 6 + 29 * u : 16 + 36 * u
      return [p[0] - sign * 7 * v, p[1] - drop * v, p[2] - (1 - u) * v * 36, jacket, .72]
    })
    const hem = Array.from({length: 17}, (_, i) => flap(i / 16, 0))
    g.line(hem, shirt ? stitch : thread, shirt ? .92 : 1.65, 22)
    const edge = Array.from({length: 13}, (_, i) => flap(0, i / 12))
    g.line(edge, stitch, .94, 16)
    const piping = Array.from({length: 13}, (_, i) => flap(i / 12, 1))
    g.line(piping, stitch, .78, 16)
    const allowance = Array.from({length: 19}, (_, i) => flap(i / 18, .057))
    g.line(allowance, shirt ? 0xe4c8b2 : 0x424457, .67, 20)
    const facing = Array.from({length: 13}, (_, i) => flap(.075, i / 12))
    g.line(facing, shirt ? 0xe2d0bc : 0x556687, .62, 16)
    // The continuous stand curls from the point of the collar to the
    // nape. Its lower edge is buried inside the upper jacket panel.
    function stand(u, v) {
      const a = lerp(PI / 2, PI, u)
      const origin = flap(1, v)
      const r = ramp(u, 0, .23)
      const y = lerp(shirt ? 620 : 625, shoulder[1], v) - 11 * cos(a)
      const x = (shirt ? 106 : 133) - v * 27
      const d = (shirt ? 101 : 114) - v * 13
      return [lerp(origin[0], sign * x * sin(a), r), lerp(origin[1], y, r),
        lerp(origin[2], -54 + d * cos(a), r), jacket, .55 + .4 * v]
    }
    g.grid(34, 12, stand, false, sign < 0)
    g.line(Array.from({length: 19}, (_, i) => stand(i / 18, 1)), stitch, .79, 24)
  }
}
