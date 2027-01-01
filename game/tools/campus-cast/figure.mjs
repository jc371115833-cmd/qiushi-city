import { V, lerp, mix } from './geometry.mjs'

// Silhouettes are paired, not uniform scales. The small editions retain
// broad shoes and finger lengths, plus larger eyes and shorter limbs.
export const designs = {
  deepseek: {
    name: '沧澜', height: 1.016, eyes: [0x081b48, 0x176ad9, 0x4df6ff], lashes: 0x111735,
    hair: [0x111431, 0x193577, 0x265db4, 0x65b8f9], tip: 0x4dcfea,
    dark: 0x12234a, coat: 0xf6f9ff, accent: 0x2459ce, light: 0x53dbf8, trim: 0xffc459,
    skin: 0xffdfcf, paper: 0xf7faff, sock: 0x173055, shoe: 0xe1f1ff,
  },
  chatgpt: {
    name: '青梧', height: 1, eyes: [0x073037, 0x048478, 0x8fffc8], lashes: 0x1b3031,
    hair: [0x477376, 0x9fcec6, 0xd3eee5, 0xf7fff8], tip: 0x3db79d,
    dark: 0x13373b, coat: 0x166157, accent: 0x149c81, light: 0x72ffcb, trim: 0xffd777,
    skin: 0xffe2d4, paper: 0xfffae9, sock: 0xf9f6e9, shoe: 0x243e42,
  },
  claude: {
    name: '栖霞', height: .985, eyes: [0x552231, 0xcc5127, 0xffc656], lashes: 0x4b242b,
    hair: [0x6c2a29, 0xb0432b, 0xe97540, 0xffb360], tip: 0xffac5f,
    dark: 0x58312f, coat: 0xe16a34, accent: 0x913b24, light: 0xffdb82, trim: 0xf6b247,
    skin: 0xffd8bf, paper: 0xffefce, sock: 0xffebcb, shoe: 0x613633,
  },
}

export function figure(key, mini) {
  const palette = designs[key]
  const length = mini ? .572 : 1
  const scale = palette.height
  const girth = mini ? .84 : scale
  const hip = (.865 * length) * scale
  const torso = (mini ? .602 : 1) * scale
  const shoulder = hip + .455 * torso, ankle = mini ? .069 : .078
  const head = V(0, shoulder + (mini ? .224 : .21) * scale, -.002)
  const size = mini ? .166 : .117
  const width = size * (mini ? 1.08 : .98)
  const eyeX = mini ? .408 : .393, eyeY = mini ? -.159 : -.122
  const face = (x, y, z) => V(width * x, head.y + y * size, head.z + z * size)
  const suit = (x, y, z) => V(x * girth, hip + (y - .865) * torso, z * girth)
  const rig = [], bones = {}
  function add(name, parent, position, extras) {
    rig.push({ name, parent, position, extras })
    bones[name] = position
    return position
  }
  const skinShadow = mix(palette.skin, 0xae4d4e, .47)
  add('pelvis', null, V(0, hip, 0), { qiushiAvatar: mini ? 'mini' : 'anime' })
  add('spine_01', 'pelvis', suit(0, .957, -.012))
  add('spine_02', 'spine_01', suit(0, 1.047, -.018))
  add('spine_03', 'spine_02', suit(0, 1.158, -.011))
  add('neck_01', 'spine_03', suit(0, 1.36, -.012))
  add('head', 'neck_01', head)
  if (key !== 'claude') add('ribbon', 'head', face(key === 'deepseek' ? .81 : 0, .62, -.73))
  const clip = key === 'deepseek' ? -.164 : key === 'chatgpt' ? .104 : .166
  add('charm', 'spine_02', suit(clip, key === 'chatgpt' ? 1.131 : 1.083, -.201))
  const sides = []
  for (const sign of [1, -1]) {
    const side = sign > 0 ? '_l' : '_r'
    const armScale = (mini ? .624 : .918) * scale
    const palmScale = (mini ? .78 : .93) * scale
    const arm = part => part + side
    const joint = (name, parent, p) => add(arm(name), parent, p)
    const rel = (ref, x, y, z, factor) => V(x * sign, y, z).multiplyScalar(factor).add(ref)
    joint('eye', 'head', face(sign * eyeX, eyeY, .846))
    joint('clavicle', 'spine_03', suit(sign * .044, 1.309, .01))
    const a = joint('upperarm', arm('clavicle'), suit(sign * .162, 1.32, -.006))
    const b = joint('lowerarm', arm('upperarm'), rel(a, .214, -.214, .018, armScale))
    const c = joint('hand', arm('lowerarm'), rel(b, .176, -.176, .069, armScale))
    const fingers = []
    for (const [i, digit] of ['index', 'middle', 'ring', 'pinky', 'thumb'].entries()) {
      const thumb = i === 4, reach = [1, 1.09, .985, .8][i]
      const base = thumb ? rel(c, .008, -.013, .023, palmScale)
        : rel(c, .057 + .003 * i, -.057 - .003 * i, .055 - i * .019, palmScale)
      const direction = thumb ? V(-.005 * sign, -.046, .054)
        : V(.039 * sign, -.057, .023 - i * .007).multiplyScalar(reach)
      const points = [base]
      for (const t of [.42, .73, 1]) {
        const p = base.clone().addScaledVector(direction, t * palmScale)
        p.x -= sign * t * t * .012 * palmScale
        points.push(p)
      }
      const links = [1, 2, 3].map(n => arm(digit + '_0' + n))
      links.forEach((name, j) => add(name, links[j - 1] ?? arm('hand'), points[j]))
      fingers.push({ points, links, thumb })
    }
    const leg = hip - ankle, dx = (mini ? .076 : .084) * sign
    joint('thigh', 'pelvis', V(dx, hip - leg * .041, -.004))
    joint('pleat_front', 'pelvis', V(dx, hip - leg * .041, -.004))
    joint('pleat_back', 'pelvis', V(dx, hip - leg * .041, -.004))
    joint('calf', arm('thigh'), V(dx * 1.04, lerp(ankle, hip, .496), .011))
    joint('foot', arm('calf'), V(dx * 1.1, ankle, -.012))
    joint('ball', arm('foot'), V(dx * 1.235, ankle * .29, mini ? .097 : .116))
    sides.push({ sign, arm, a, b, c, armScale, palmScale, fingers })
  }
  return { key, mini, palette, rig, bones, hip, shoulder, ankle, girth, torso, head, size, width, eyeX, eyeY,
    face, suit, sides, skinShadow }
}
