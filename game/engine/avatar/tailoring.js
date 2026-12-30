import { BufferGeometry, MathUtils } from 'three'

const { smoothstep: step, lerp } = MathUtils
const bell = x => Math.exp(-x * x)

// Keep the articulated finger bones and the contact poses for books,
// handlebars and tools. Round only the distal phalanges and knuckles,
// welding their UV duplicates for this pass to avoid splitting a seam.
function roundFingers(source, hands, p, shade) {
  const { labels, index, attributes } = source
  const nodes = new Map(), vertex = []
  for (let i = 0; i < labels.length; ++i) {
    if (!hands.includes(labels[i])) continue
    const xyz = [p.getX(i), p.getY(i), p.getZ(i)]
    const key = xyz.join(',')
    const bone = attributes.skinIndex.getX(i)
    const digit = (bone >= 32 ? bone - 32 : bone - 13)
    const joint = digit >= 0 && digit < 15 ? digit % 3 : -1
    const amount = joint === 2 ? .56 : joint >= 0 ? .29 : .09
    if (!nodes.has(key)) nodes.set(key, { xyz, amount, near: new Set() })
    vertex[i] = nodes.get(key)
    const back = step(Math.sign(xyz[0]) * attributes.normal.getX(i), .12, .76)
    shade[i] = joint === 2 ? 1 + .075 * back : .98 + .02 * back
  }
  const faces = index.array
  for (let i = 0; i < faces.length; i += 3) {
    if (!vertex[faces[i]]) continue
    for (let k = 0; k < 3; k++) {
      const a = vertex[faces[i+k]], b = vertex[faces[i+(k+1)%3]]
      a.near.add(b)
      b.near.add(a)
    }
  }
  for (let pass = 0; pass < 2; pass++) {
    for (const node of nodes.values()) {
      node.next = node.xyz.map((x,k) => {
        let sum = 0
        for (const v of node.near) sum += v.xyz[k]
        return node.near.size ? lerp(x, sum / node.near.size, node.amount) : x
      })
    }
    for (const node of nodes.values()) node.xyz = node.next
  }
  vertex.forEach(({ xyz }, i) => p.setXYZ(i, ...xyz))
}

// The jacket's bind pose is diagonal. Shape the cloth perpendicular to
// each sleeve and the trouser legs about their own axes, never about the
// body's origin. The vertex indices, skin weights, cuffs and UVs stay put.
export function tailorFit(source, cut, parts, frame, anime = false) {
  const { labels, attributes, index } = source
  const position = cut.clone()
  const rest = attributes.position
  const shade = new Float32Array(labels.length).fill(1)
  for (let i = 0; i < labels.length; ++i) {
    const piece = labels[i]
    const x = cut.getX(i), y = cut.getY(i), z = cut.getZ(i)
    const a = Math.abs(x), sign = Math.sign(x)
    if (piece === parts.sweater || parts.cords.includes(piece)) {
      const u = Math.abs(rest.getX(i)), v = rest.getY(i)
      const arm = step(u, .174, .285) * step(u + v, .39, .56)
      const t = (u - v + .812) * .5
      const centre = -.034 + .092 * step(t, .25, .62)
      const sleeve = (.054 + .42 * (1 - frame.sleeve) + .205 * step(t, .31, .439))
        * arm * step(t, .115, .29) * (1 - .69 * step(t, .52, .625))
      const elbowEase = .004 * bell((t - .302) / .076) - .006 * bell((t - .48) / .072)
      const side = (u + v - .81) * .5 * sleeve - elbowEase * arm
      const deltoid = step(u, .068, .228) * step(v, .451, .677)
      const slope = deltoid * (.046 + .092 * (1 - frame.sleeve))
      const inset = .014 + .055 * (1 - frame.sleeve)
      const hem = (1 - step(v, -.058, .218)) * (1 - arm)
      const chest = step(v, .19, .38)
      const radius = lerp(frame.waist, frame.chest, chest)
      const waist = bell((v - .159) / .109)
      const width = lerp(lerp(radius, frame.hip - .096, hem), 1, step(v, .334, .565))
      const depth = lerp(lerp(radius, frame.hip - .086, hem), 1, step(v, .37, .5))
      const pinch = (1 - width) * (1 - arm)
      const drape = (1 - arm) * bell((v - .275) / .126)
      const rib = step(z, .002, .084) * drape
      const upperBack = (1 - step(z, -.125, -.063)) * drape
      // Keep the body of the sweatshirt loose above the waistband, with
      // a small compression fold under the chest and a shaped back seam.
      const fold = Math.sin(91 * v + 22 * x) * bell((v - .13) / .082) * (1 - arm)
      const elbow = Math.sin(118 * t + 18 * z) * bell((t - .398) / .064) * arm
      const crease = .0038 * fold + .0027 * elbow
      const webbing = bell((u - .115) / .043) * step(z, .012, .082) * step(v, .235, .345)
      const collar = step(v, .608, .688) * (1 - step(u, .049, .112))
      const trapezius = step(v, .497, .701) * step(u, .041, .125) * (1 - step(u, .134, .212))
      // Drape over the ribcage, tuck in at the lumbar curve, then let the
      // side seam rest over the hips. Keep the drawstrings on the fabric.
      const front = step(z, -.03, .072) * (1 - arm)
      const ribcage = bell((v - .42) / .125) * bell((u - .072) / .078)
      const shaping = frame.contour * (.015 * ribcage * front + .009 * waist * (1 - 1.65 * front) * (1 - arm))
      shade[i] = .955 - .15 * webbing + .077 * fold + .09 * elbow
      position.setXYZ(i,
        sign * (u * (1 - pinch) - side - inset * deltoid),
        v - side + frame.hem * .72 * hem - slope + .013 * hem * bell(x / .097) + .007 * collar - .019 * trapezius,
        rest.getZ(i) - (rest.getZ(i) - centre) * sleeve - (z + .039) * (1 - depth) * (1 - arm) + .011 * rib + .005 * upperBack + shaping + crease,
      )
    } else if (piece === parts.hood) {
      const collar = step(y, .46, .71)
      position.setXYZ(i, x * (.54 + .08 * frame.chest), y - (.039 + .042 * step(a, .043, .162)) * collar, z)
    } else if (piece === parts.trousers) {
      const split = step(-y, .076, .271)
      const knee = step(-y, .275, .483)
      const cuff = step(-y, .632, .856)
      // The medial knee overlaps the opposite half of the A pose. Use
      // the dominant joint, including the blended inseam weights.
      let legSide = sign
      if (split && a < .06) {
        let balance = 0
        for (let k = 0; k < 4; ++k) {
          const joint = attributes.skinIndex.getComponent(i, k)
          if (joint >= 47) balance += (joint >= 51 ? -1 : 1) * attributes.skinWeight.getComponent(i, k)
        }
        legSide = balance
      }
      const kneecap = bell((y + .436) / .114)
      const axis = legSide * (.097 + .009 * knee - .009 * frame.contour * kneecap) * split
      const hip = lerp(frame.hip, frame.thigh, split)
      const volume = lerp(hip, frame.calf, knee)
      const leg = lerp(volume * (1 - .122 * cuff + .046 * kneecap - .047 * bell((y + .604) / .092)), .74, step(-y, .8, .925))
      const taper = step(a, .009, .078)
      const fold = Math.sin(96 * y + 22 * a + 8 * z) * (bell((y + .425) / .051) + bell((y + .75) / .06))
      const seat = bell((y + .098) / .116) * (1 - step(z, -.13, -.02))
      shade[i] = 1.12 + .17 * fold - .22 * (1 - step(a, .008, .086))
      // Anchor the crotch on the centreline. Cuffs reach the ankle even
      // when the lower-leg segment changes length.
      position.setXYZ(i,
        x + (axis - x) * (1 - leg) * lerp(taper, 1, split),
        y - .01 * cuff,
        z - (z + .046) * (1 - leg) * .88 + .0025 * fold - .014 * frame.contour * seat,
      )
    } else if (parts.hands.includes(piece)) {
      // Ease the palm towards the fingers while leaving the wrist bound
      // at the sleeve opening. Props use the unscaled hand joint.
      const taper = anime ? .062 * step(a - y, .42, .65) : 0
      const scale = .57 + .48 * frame.sleeve - taper
      position.setXYZ(i, sign * .631 + (x - sign * .631) * scale, .173 + (y - .173) * scale, .059 + (z - .059) * scale)
    } else if (parts.ankles.includes(piece)) {
      position.setXYZ(i, sign * .106 + (x - sign * .106) * .74, y, -.046 + (z + .046) * .74)
    } else if (parts.shoes.includes(piece)) {
      const scale = .72 + .27 * frame.thigh
      // Heel vertices have blended calf/foot weights. Remove the residual
      // shin translation to keep the outsole on the contact plane.
      let calf = 0
      for (let k = 0; k < 4; ++k) {
        const joint = attributes.skinIndex.getComponent(i, k)
        if (joint === 48 || joint === 52) calf += attributes.skinWeight.getComponent(i, k)
      }
      // The source sneakers are 34 cm long in bind space. Grade about
      // the ankle so the heel and toe move inward, keeping sole height.
      const length = anime ? .88 - .045 * frame.contour : 1
      const width = anime ? .96 - .036 * frame.contour : 1
      position.setXYZ(i, sign * .103 + (x - sign * .103) * scale * width,
        y - (frame.shinDelta ?? .5 * frame.legs) * calf, (z + .046) * scale * length - .046 * scale)
    }
  }
  if (anime) roundFingers(source, parts.hands, position, shade)
  const shell = new BufferGeometry()
  shell.setAttribute('position', position)
  shell.setIndex(index)
  shell.computeVertexNormals()
  const normal = shell.attributes.normal
  // Keep the GLB's original split normals at UV seams. The surface turns
  // slightly at the new waistline and trouser taper.
  for (let i = 0; i < labels.length; ++i) {
    const p = labels[i]
    const weight = p === parts.trousers || p === parts.sweater ? .48 : anime && parts.hands.includes(p) ? .25 : 0
    for (let k = 0; k < 3; ++k) {
      normal.setComponent(i, k, lerp(attributes.normal.getComponent(i, k), normal.getComponent(i, k), weight))
    }
  }
  shell.normalizeNormals()
  shell.dispose()
  return { position, normal, shade }
}
