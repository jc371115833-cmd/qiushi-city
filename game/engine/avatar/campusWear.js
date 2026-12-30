import * as T from 'three'
import { Garment, fabric, PI, cos, sin, abs, lerp, ramp, row, bell, seam } from './garmentMesh.js'
import { scholarSleeve, scholarFront } from './scholarJacket.js'
import { naturalCloth } from './naturalClothes.js'
import { summerLook, summerSleeve } from './summerWardrobe.js'
import { trousers } from './trousers.js'

import { outfits, linen, thread } from './illustratedKits.js'
import { panelCloth, panelCollar, wristDetail, traceCloth } from './campusDetails.js'

// Elliptical pattern sections measured from the hips. All front details
// sample this same surface so plackets, pockets and stitches bend with it.
function bodice(g, outfit, frame, id, inner = false) {
  const { jacket, top, bottom, anime } = outfit
  const shirt = id === 1, pullover = id === 4
  const knit = id === 3 || id === 5
  const open = !inner && !shirt && !pullover
  const hem = inner ? (id === 0 ? (anime ? 34 : 48) : id === 4 ? 66 : top - 22) : bottom
  const dye = inner ? (anime ? 0xfff0de : linen) : jacket
  const ease = inner ? -8 : pullover ? 15 : knit ? 6 : anime && shirt ? 4 : 12
  const waist = frame.waist * 172 + ease + (!inner && pullover ? 8 : 0)
  const ribs = 171 * frame.chest + ease
  const edge = frame.shoulder * 1000 + (inner ? -31 : 6)
  const long = !inner && (id === 0 || id === 2)
  const hip = long ? 203 * frame.hip + 11 : id === 0 || pullover ? 195 * frame.hip + 5 : waist
  const rows = [
    [0, hip, long ? 153 : 126, -48], [100, hip - 5, long ? 146 : 122, -49],
    [179, waist + 7, (long ? 120 : 99) + ease, -51], [226, waist + 9, 104 + ease, -54],
    [275, waist + 9, 103 + ease, -56], [344, ribs - 9, 113 + ease, -58],
    [415, ribs, 121 + ease, -59], [493, ribs + 1, 128 + ease, -62],
    [550, ribs + 8, 123 + ease, -61], [578, edge + 2, 116 + ease, -59],
    [602, edge + 6, 109 + ease, -58], [619, edge - 1, 102 + ease, -59],
    [636, edge - 19, 96 + ease, -62], [664, 110, 86 + ease * .48, -62],
    [683, 67, 77, -62],
  ]
  function edgeAngle(y) {
    if (!inner && shirt) return anime
      ? Math.asin(52 * ramp(y, 545, 677) / row(rows, y)[0]) : .40 * ramp(y, 578, 667)
    if (!open) return 0
    const flare = 1 - ramp(y, hem, anime ? hem + 252 : hem + 180)
    return (knit ? .205 : id === 0 ? (anime ? .306 : .25) : .32) + (knit ? .045 : .315) * flare
      + (anime ? .025 : .037) * sin(y * .018 + id) + (knit ? .173 : id === 0 ? .355 : .24) * ramp(y, 530, 680)
      + (anime ? .57 * ramp(y, 602, 683) : 0)
  }
  function point(y, a, lift = 0) {
    const [w, d, z] = row(rows, y)
    const front = ramp(cos(a), .1, .96)
    const down = 1 - ramp(y, hem, hem + 135)
    const collar = ramp(y, 536, 683)
    const drop = (knit ? (inner ? 58 : 47) : inner ? 35 : shirt ? 0 : pullover ? 39 : 24) * front * collar
    const tuck = (sin(a * 7.0 + y * .038) + .73 * sin(4 * a - y * .051)) * down
    const drape = sin(a * 13 + y * .008) * .72 + .31 * sin(a * 24 + y * .011)
    const wrinkle = bell((y - hem - 97) / 75) * front * sin(y * .077 + 5 * sin(a * 2 + 1.06))
    const pull = bell((abs(a - PI) - 2.16) / .64) * bell((y - 351) / 116)
    const crease = pull * sin(.058 * y + 5.4 * sin(a) + .66 * sin(a * 7))
    // Diagonal tension lines toward the tucked waist and pocket. Each
    // crease is paired with a narrower occluded fold on its lower edge.
    const seamHeight = hem + (shirt ? 45 : inner ? 63 : 145)
    const delta = y - seamHeight - sin(a) * 41 - 40 * sin(3 * a + .9)
    const gather = anime ? (bell(delta / 20) - .82 * bell((delta + 21) / 11)
      + .76 * bell((delta - 69 + 45 * sin(2 * a)) / 16)) * front : 0
    let folds = (tuck * 4.2 + drape * (1.55 + 2.1 * down) + 5.7 * wrinkle + 4.8 * crease
      + gather * 8.5) * (1 - collar)
    if (anime && open) {
      // The zipper tape is stiffer than the free cloth at the side seams.
      const tape = abs(Math.atan2(sin(a), cos(a))) - edgeAngle(y)
      folds *= .16 + .78 * ramp(tape, .03, .43)
    }
    const breast = frame.contour * bell((y - 456) / 91) * front * 13
    const tuckIn = shirt || knit ? 1 - ramp(y, top, top + 48) : 0
    if (pullover && !inner) lift += 9 * (1 - ramp(y, hem + 20, hem + 100))
    const x = (w + folds + lift - 14 * tuckIn) * sin(a)
    const binding = knit || (pullover && !inner) ? 13 * ramp(y, 641, 683) : 0
    const depth = (d + folds + lift + breast - 16 * tuckIn + binding) * cos(a)
    const wave = down * (2.5 * sin(a * 3.0 + .5) + 3.7 * sin(a * 2.0 - .43) - (open ? 11 * front : 0))
    const shade = .94 + .085 * tuck + .037 * drape - .12 * collar + .028 * front + .081 * wrinkle + .074 * crease
      + .13 * gather
    const p = [x, y - drop + wave, z + depth, dye, shade]
    if (anime) {
      // A gathered shirt rests on the belt. The open jacket hangs nearly
      // straight from the ribs, instead of tracing each change in the waist.
      const side = sin(a)
      const chest = bell((y - 413) / 130)
      const hip = 1 - ramp(y, 140, 390)
      const shoulder = ramp(y, 570, 635) * (1 - ramp(y, 635, 683))
      const puff = bell((y - 229 + 17 * sin(a * 3)) / 34)
      const blouse = shirt ? puff * 14 + 8 * hip + 4 * chest : 0
      const strap = !inner && !shirt ? bell((y - 272) / 62) * bell((abs(side) - .914) / .16) : 0
      p[0] += side * (shirt ? blouse : (inner ? 3 : 5) * chest + 6 * bell((y - 215) / 125) - 12 * strap)
      p[1] += shoulder * (shirt ? 2 : 7) * ramp(abs(x), 55, 125)
      p[2] += cos(a) * (shirt ? blouse + 5 * chest : (inner ? 4 : 5) * chest - 5 * strap)
      const strain = ramp(y, 41, 167) * (1 - ramp(y, 315, 551))
      const peak = (y - (shirt ? 237 : inner ? 131 : 87)) + 71 * sin(a + .7) - 48 * sin(a * 3)
      const tension = (bell(peak / 25) - .64 * bell((peak - 20) / 15)) * ramp(cos(a), -.61, .54)
        * (open ? ramp(abs(side), .61, .96) : 1)
      const pinch = bell((abs(side) - .61 + .20 * cos(y * .009)) / .12) * strain
      const drag = 6.4 * tension - (inner ? 4 : 6) * pinch + 1.6 * sin(y * .047 + a * 7) * strain
      p[0] += side * drag
      p[2] += cos(a) * drag
      p[4] += .22 * tension - .23 * pinch - .17 * strap
      if (shirt) {
        // Ease the hem inside the leather belt, then let the blouse
        // fall forward above it. Keep the button band flat on the chest.
        const free = ramp(y, top + 6, top + 37)
        p[0] = lerp((166 * frame.waist + 2 + lift) * side, p[0], free)
        p[2] = lerp(-48 + (96 + lift) * cos(a), p[2], free)
        p[2] -= 16 * bell((y - 443) / 98) * front * bell(x / 79)
        p[4] -= .21 * bell((y - 186) / 12)
      }
      p[4] -= .14 * bell((y - 571 - .17 * x) / 45) * front * (1 - ramp(abs(x), 90, 141))
      if (inner) {
        // Long diagonal folds soften the centre of the cream inner layer.
        const fall = (y - 361 + 2.89 * x) / 33
        const fan = (y - 131 + .42 * x) / 16
        const shade = .095 * bell(fall) * bell((y - 373) / 215)
          + .15 * bell(fan) * bell((x + 37) / 49)
        p[4] -= front * (.22 * ramp(abs(x), 23, 71) + shade)
        const neckline = ramp(y, 618, 683)
        p[0] *= 1 - .18 * collar * (1 - front) + .40 * ramp(cos(a), .04, .66) * neckline
        p[1] -= (24 + 8 * front * front) * collar + 9 * bell(x / 53) * front * neckline
        p[2] += 9 * collar * (1 - front) + 24 * neckline * ramp(cos(a), .03, .64)
          + 13 * neckline * bell((cos(a) - .73) / .23)
          + 9 * (1 - ramp(y, 106, 214)) * front
        // Turn the crew neck on a shallow ellipse clear of the collarbone.
        // A constant width at the edge avoids pinched corners as the
        // shoulder profile narrows towards the neck.
        const neck = ramp(y, 572, 659) * ramp(cos(a), .02, .45)
        const strip = (683 - y) / 24
        p[0] = lerp(p[0], (91 + lift + 7 * strip) * side, neck)
        p[1] = lerp(p[1], 619 + 46 * (1 - cos(a)) - 18 * strip, neck)
        p[2] = lerp(p[2], -45 + (108 + lift + 5 * strip) * cos(a), neck)
      } else {
        p[1] -= (shirt ? 26 : 12) * ramp(y, 633, 683)
        p[2] -= 8 * front * ramp(y, 623, 683)
      }
    }
    if (long) {
      // Cut away the front hem over the hip crease for a seated pose.
      const rise = (1 - ramp(y, hem, 176)) * ramp(cos(a), -.06, .58)
      p[2] += 11 * rise
      p[1] += (id === 0 ? (anime ? 47 : 70) : 81) * rise
      if (anime) {
        p[1] += 11 * down * (1 - front) + down * (9 * sin(a + .17) + 4 * sin(a * 5))
        p[2] += down * 6 * cos(a)
      }
    }
    return p
  }
  g.grid(anime ? 72 : 56, anime ? 63 : 44, (u, v) => {
    const y = lerp(hem, 683, v), gap = edgeAngle(y)
    const p = point(y, lerp(gap, PI * 2 - gap, u))
    if (inner && knit) p[4] *= .99 + .07 * sin(p[0] * 1.25)
    if (open) p[4] *= .8 + .2 * ramp(Math.min(u, 1 - u), 0, .045)
    return p
  })
  // Double-layer waistband ribbing and turned-under hems.
  const band = !inner && (knit || pullover) ? 49 : 8
  g.grid(112, 4, (u, v) => {
    const y = hem + band * v, gap = edgeAngle(y)
    const p = point(y, lerp(gap, PI * 2 - gap, u), v === 0 ? -1 : 3)
    p[4] *= .81 + .092 * cos(PI * u * 110)
    return p
  })
  if (!open && !shirt) {
    g.grid(72, 5, (u, v) => {
      const p = point(lerp(659, 683, v), PI * 2 * u, v === 0 ? 0 : 3)
      p[4] *= .84 + .095 * cos(PI * 68 * u)
      return p
    })
    if (anime) {
      // Return the ribbed neckband into the throat. Its inside can be
      // visible through the jacket when looking from across a shoulder.
      g.grid(64, 5, (u, v) => {
        const a = lerp(-1.52, 1.52, u)
        const p = point(683, a, 3 - 19 * v)
        p[1] -= 6 * v
        p[0] *= 1 - .27 * v
        p[2] -= 28 * v
        p[4] *= .93 - .24 * v
        return p
      })
      for (const edge of [661, 676]) {
        const path = Array.from({length: 49}, (_, i) => point(edge, lerp(-1.16, 1.16, i / 48), 4))
        g.line(path, edge === 661 ? 0xcbbcaa : 0xeae2d6, .74, 52)
      }
    }
  }
  if (inner) return
  // Continue the front of the neck underneath the V. The upper edge of
  // this panel turns back into the neck instead of ending on a flat cut.
  if (shirt) g.grid(24, 23, (u, v) => {
    const y = lerp(533, anime ? 644 : 653, v)
    const a = (u * 2 - 1) * (.085 + edgeAngle(y))
    const x = row(rows, y)[0] * sin(a)
    const bone = bell((y - 582 - .35 * abs(x)) / 5.2)
    const hollow = bell(x / 12) * bell((y - 597) / 14)
    const depth = 14.5 + .14 * (y - 620) + .011 * Math.max(0, 606 - y) ** 2 - .0031 * x * x
    const shade = anime ? (1 - .023 * hollow) : .89 + .085 * bone - .08 * hollow - .17 * ramp(abs(2 * u - 1), .58, .96)
    return [x, y, depth + bone * .65 - hollow - (anime ? 22 * ramp(y, 573, 639) : 0), anime ? 0xfffdfd : 0xfffdfc, shade]
  }, true)

  function placket(sign, y, width = 0, lift = 3) {
    const [w] = row(rows, y)
    const a = edgeAngle(y) + width / w
    if (anime) return point(y, sign * a, lift)
    const p = point(y, a, lift)
    p[0] *= sign
    return p
  }
  if (anime) {
    scholarFront(g, outfit, shirt, placket, point)
    panelCollar(g, outfit, placket, shirt)
    return
  }
  for (const sign of [-1, 1]) {
    if (!pullover) {
      const width = knit ? 22 : id === 0 ? 11 : 18
      const stop = knit ? 683 : shirt ? 648 : 624
      g.grid(7, 52, (u, v) => {
        const p = placket(sign, lerp(hem, stop, v), u * width, 3.6 + sin(u * PI) * 1.6)
        p[4] *= .80 + .14 * sin(u * PI) + (knit ? .07 * cos(u * 6 * PI) : 0)
        return p
      })
      const path = Array.from({ length: 31 }, (_, i) => placket(sign, lerp(hem + 4, stop, i / 30), 1, 5))
      g.line(path, id === 0 ? 0xd2c8b1 : jacket, id === 0 ? 2.2 : 1.25, 48)
    }
    if (id === 0) {
      const pocket = Array.from({ length: 10 }, (_, i) => point(115 + i * 16, sign * (.66 + i * .035), 3))
      g.line(pocket, 0x384b70, 5)
      g.line(pocket.map(([x, y, z]) => [x + sign * 5, y, z + 2]), jacket, 3)
    }
  }
  if (id === 2) {
    g.grid(8, 9, (u, v) => {
      const p = point(415 + v * 106 - 13 * (1 - v) * (1 - abs(2 * u - 1)), lerp(.509, 1.13, u), 4)
      p[4] *= u === 0 || u === 1 || v === 0 || v > .86 ? .72 : .99
      return p
    })
  }
  if (shirt || knit || id === 2) {
    const count = shirt ? 5 : knit ? 5 : 6
    for (let i = 0; i < count; ++i) {
      const y = lerp(hem + 37, shirt ? 577 : 589, i / (count - 1))
      g.button(placket(id === 2 ? -1 : 1, y, shirt ? 0 : 10, 8.5), 6.6, linen)
      if (!shirt) {
        const p = placket(id === 2 ? 1 : -1, y, 9, 6)
        g.line([[p[0] - 3.3, p[1], p[2]], [p[0] + 3.3, p[1], p[2]]], 0x756c63, .85, 3)
      }
    }
  }
  if (knit) {
    g.grid(88, 6, (u, v) => {
      const y = lerp(654, 683, v), gap = edgeAngle(y)
      const p = point(y, lerp(gap, PI * 2 - gap, u), 4)
      p[4] *= .91 + .13 * cos(86 * PI * u)
      return p
    })
  } else {
    const standing = id === 0, white = pullover || shirt
    const c = white ? linen : jacket
    const rise = standing ? 60 : pullover ? 55 : 39
    // Collar stand, with a curved opening at the centre front.
    g.grid(48, 5, (u, v) => {
      const gap = pullover ? .11 * v * v : standing ? .51 : .47 + .12 * v
      const a = lerp(gap, 2 * PI - gap, u)
      const radius = pullover ? 81 : 90
      return [(radius - 12 * v) * sin(a), (pullover ? 656 : 649) + rise * v - 26 * cos(a),
        -62 + ((pullover ? 108 : 115) - 18 * v) * cos(a), c, .62 + .32 * v]
    })
    for (const s of [-1, 1]) {
      // Folded triangular lapels lie over the shirt body.
      const a = standing ? [31, 587, 75] : pullover ? [9, 652, 38] : [31, 626, 62]
      const b = standing ? [44, 682, 34] : pullover ? [13, 682, 27] : [41, 664, 29]
      const d = standing ? [122, 605, 58] : pullover ? [61, 648, 21] : [92, 583, 64]
      const e = standing ? [102, 695, -64] : pullover ? [76, 689, -65] : [91, 666, -38]
      g.grid(10, 8, (u, v) => {
        const p = a.map((_, k) => lerp(lerp(a[k], d[k], u), lerp(b[k], e[k], u), v))
        if (!standing && !pullover) p[1] += 6 * sin(u * PI)
        return [p[0] * s, p[1], p[2] + 12 * sin(u * PI) + 16 * sin(v * PI), c, .84 + .23 * sin(PI * u) - .12 * v]
      })
      const mid = a.map((x, i) => (x + d[i]) * .5 + (i === 2 ? 12 : i === 1 && !standing && !pullover ? 6 : 0))
      g.line([a, mid, d].map(([x, y, z]) => [x * s, y, z + 1]), standing ? thread : 0xbab6ad, standing ? 1.9 : 1.1)
    }
    if (pullover) {
      // Draw the ribbed crew neck over the lower edge of the tucked shirt.
      g.grid(96, 8, (u, v) => {
        const a = u * PI * 2
        const curl = ramp(v, .76, 1) + .36 * (1 - ramp(v, 0, .25))
        return [(118 - 21 * v - 11 * curl) * sin(a), 645 + 24 * v - 30 * cos(a),
          -61 + (123 - 17 * curl) * cos(a), jacket, .8 + .115 * cos(a * 44) - .14 * curl]
      })
      g.button([0, 656, 42], 4.8, linen)
    }
  }
}

function sleeve(g, outfit, frame, id, sign, gauze = false) {
  const { jacket, cuff, anime } = outfit
  const upper = sign === 1 ? 10 : 29
  const ribbed = id === 0 || id === 3 || id === 4 || id === 5
  const scale = .55 + frame.sleeve * .5
  const bend = 340
  // The right panel is a mirrored pattern. Reverse its winding too, so
  // the normal offset of the shadow map is outward on both sleeves.
  const reverse = sign > 0
  function tube(t, a, radius, dye, shade) {
    const lower = Math.max(0, t - bend)
    const r = radius * sin(a), f = radius * cos(a)
    const roll = ramp(t, 255, 409)
    const cap = 1 - ramp(t, 8, 172)
    const x = 203 - 21 * cap + Math.min(t, bend) * .707 + lower * .681 + .707 * r - .19 * f * roll
    const y = 608 - 27 * cap - Math.min(t, bend) * .707 - lower * .681 + .707 * r + .19 * f * roll
    const z = -46 + .06 * Math.min(t, bend) + .266 * lower + f
    const joint = t > 565 ? seam(upper + 1, upper + 2, ramp(t, 565, 635))
      : t > 238 ? seam(upper, upper + 1, ramp(t, 276, 402))
      : seam(4, upper, anime ? ramp(t, -32, 120) : ramp(t, -31, 164))
    // Ease the cap into the chest itself. The sleeve stays attached when
    // an elbow turns forward for a book, satchel, or handlebar pose.
    const inset = 1 - ramp(t, -39, anime ? 139 : 89)
    const sx = lerp(x, frame.shoulder * 1000 - (anime ? 39 : 30), inset)
    const sy = lerp(y, anime ? 578 + 1.1 * r : 562 + 1.14 * r, inset)
    return [sign * sx, sy, z, dye, shade, joint]
  }
  if (outfit.natural) return summerSleeve(g, id, sign, scale, tube, gauze)
  if (anime) scholarSleeve(g, outfit, id === 1, sign, scale, tube)
  else {
    const width = (id === 4 ? 69 : id === 1 ? 60 : 64) * scale
    const profile = [
      [-39, width * .9], [-25, width * .97], [7, width * 1.01], [47, width * 1.05],
      [123, width], [211, width * .92], [265, width * .89], [290, width * 1.02],
      [314, width * .93], [350, width], [cuff - 30, width * .91], [cuff, width * .74],
    ]
    g.grid(26, 48, (u, v) => {
      const y = lerp(-39, cuff, v)
      const a = u * PI * 2
      const wrinkle = ramp(y, 104, 302) * sin(.095 * y + 2.2 * sin(a) + .78 * cos(3 * a))
      const taper = ramp(y, cuff - 51, cuff - 22)
      const r = row(profile, y)[0] + 5.3 * wrinkle + 1.1 * sin(7 * a + .019 * y) - 10 * taper
      const shade = .92 + .13 * wrinkle - .16 * Math.max(0, -sin(a))
      return tube(y, a, r, jacket, shade)
    }, false, reverse)
    const length = ribbed ? 41 : 54
    // Fold the cuff fabric back to the forearm. The turned edge is visible
    // when a raised elbow points the open end of the sleeve at the camera.
    g.grid(52, 16, (u, v) => {
      const f = Math.min(1, v * 1.25), fold = ramp(v, .8, 1)
      const a = 2 * PI * u
      const t = cuff - length * (1 - f) - fold * 11 + 2.2 * cos(a * 2 + f)
      const r = width * (ribbed ? .90 - .1 * f : 1.01 + .042 * sin(f * 2 * PI))
      const ridges = ribbed ? 1.2 * cos(25 * a) : 2 * sin(a * 2)
      const shade = ribbed ? .82 + .14 * cos(25 * a) : .91 - .095 * sin(2 * PI * f)
      return tube(t, a, lerp(r + ridges, 36 * scale, fold), jacket, shade - .39 * fold)
    }, false, reverse)
  }
  const arm = [[330, 41], [403, 41], [466, 39], [552, 34], [589, 33], [614, 28], [646, 25]]
  if (anime) wristDetail(g, sign, id, scale, tube)
  g.grid(28, 20, (u, v) => {
    const t = lerp(cuff - 46, 646, v)
    const muscle = 1.65 * bell((t - 439) / 47) - 1.9 * bell((t - 547) / 49)
    const wrist = id === 0 && sign < 0 ? 3.7 * bell((t - 599) / 26) : 0
    const radius = row(arm, t)[0] + (anime ? muscle + wrist : 0)
    const shade = .75 + .24 * ramp(t, cuff, cuff + 36) + (anime ? -.08 : .06) * ramp(t, 530, 596)
    return tube(t, 2 * PI * u, radius * scale, 0xffffff, shade)
  }, true, reverse)
}

const cache = new Map()
export function wearOutfit(body, source, parts, fit, frame, id, tone, campusFit, natural = false) {
  let child = body.children.find(x => x.name === 'Campus wardrobe')
  if (id == null || !frame || !outfits[id]) {
    if (child) child.visible = false
    return
  }
  const panel = campusFit && id < 2
  const key = id + '/' + body.userData.bodyTemplate + (natural ? '/natural' : panel ? '/panel' : '')
  if (!cache.has(key)) {
    const g = new Garment()
    const outfit = natural ? { ...outfits[id], pants: 0x20212c, anime: true, natural: true } : panel ? {
      ...outfits[id], anime: true, jacket: id === 0 ? 0x727888 : 0xfff1df,
      pants: id === 0 ? 0x494449 : 0x778499,
    } : outfits[id]
    if (!natural || id === 0) trousers(g, source, parts, fit, outfit, frame, id)
    const denimCount = g.trouserVertices ?? g.points.length / 3
    const sleeves = gauze => {
      for (const s of [-1, 1]) sleeve(g, outfit, frame, id, s, gauze)
    }
    if (!natural) {
      if (id !== 1) bodice(g, outfit, frame, id, true)
      bodice(g, outfit, frame, id)
      sleeves(false)
    }
    const mesh = natural ? summerLook(g, id, frame, sleeves) : g.finish()
    if (panel) {
      const denim = new Uint8Array(mesh.attributes.position.count)
      denim.fill(id === 1 ? 1 : 2, 0, denimCount)
      mesh.setAttribute('denim', new T.BufferAttribute(denim, 1))
    }
    cache.set(key, mesh)
  }
  const geometry = cache.get(key), material = natural ? naturalCloth(tone) : panel ? panelCloth(tone) : fabric(tone)
  if (!child) {
    child = new T.SkinnedMesh(geometry, material)
    child.name = 'Campus wardrobe'
    child.frustumCulled = false
    child.castShadow = child.receiveShadow = true
    child.bind(body.skeleton, body.bindMatrix)
    body.add(child)
  }
  child.geometry = geometry
  child.material = material
  child.visible = true
  traceCloth(child, panel && !natural)
}
