import { partners } from './gameRules.js'

// Fictional designs contributed by the three partners. The station, the
// physical pier, the course and the flight controls use the same coordinates.
export const launches = [
  {
    stop: 'bridge', x: 95, z: 11, yaw: 2.65, radius: 2.65, speed: 4.9, gust: 0.93,
    deck: { center: [96,10.95], w: 22, d: 10.1, y: 0.215, angle: 0 },
    name: '晨光翼台', en: 'Sunrise Pier', kite: '朝阳', kiteEn: 'First Light',
    story: '我把义乌桥上的第一缕晨光画在风筝上，想让内罗毕的家人也看见。先从缓风里试飞吧。',
    storyEn: 'I painted the first light on the bridge for my family in Nairobi. Start here in the gentle breeze.',
    palette: [0x087977,0xff8a42,0xffd067],
    gates: [[-2.8,12],[2.4,14.5],[4.6,10.2],[-2,9.3],[-4,14]],
  },
  {
    stop: 'shore', x: 148, z: -157, yaw: 3.01, radius: 2.45, speed: 5.2, gust: 1.23,
    deck: { center: [148,-157.5], w: 20, d: 15, y: 0.135, angle: 0 },
    name: '星窗风廊', en: 'Starlight Arcade', kite: '星窗', kiteEn: 'Star Window',
    story: '我和塔什干的朋友约好，各画一扇夜里的窗。我的星光在湖上，拐弯时当心阵风。',
    storyEn: 'A friend in Tashkent and I each drew a window at night. Mine looks onto the lake. Watch for gusts on the turns.',
    palette: [0x353783,0x14b7bb,0xf9bd58],
    gates: [[3.7,14.2],[-3.8,10.5],[2.8,8.8],[-2.8,15.4],[4.3,12.3]],
  },
  {
    stop: 'tower', x: 194, z: 56, yaw: -1.14, radius: 2.35, speed: 5.5, gust: 1.51,
    deck: { center: [193,55.5], w: 22, d: 13, y: 0.135, angle: 0 },
    name: '听雨草阶', en: 'Rain Garden', kite: '雨鳍', kiteEn: 'Rainfin',
    story: '湖上的雨点让我想起曼谷的家。我和妹妹把涟漪画成一对鱼鳍。横风转得快，提前收线！',
    storyEn: 'Raindrops on the lake remind me of Bangkok. My sister and I drew the ripples as fins. Turn early in the crosswind!',
    palette: [0x185085,0xe85867,0x6ee7de],
    gates: [[-3.6,9.5],[4.4,15.1],[3,9],[-4.4,14.1],[2.5,12]],
  },
].map((course, id) => ({ ...course, id, partner: partners[id] }))

export const pad = { halfWidth: 7, halfHeight: 5.5, center: 12 }
export const gateDistance = index => 28 + index * 13
export const decorated = score => score >= 48
export function launchNear(pos, range = 4.2) {
  return launches.find(c => (pos.x - c.x) ** 2 + (pos.z - c.z) ** 2 <= range * range)
}

// Positive lateral values are to camera right, regardless of the shore.
export function lakePoint(course, forward, lateral = 0) {
  const s = Math.sin(course.yaw), c = Math.cos(course.yaw)
  return [course.x + forward * s + lateral * c, course.z - forward * c + lateral * s]
}

const clamp = (n, low, high) => Math.max(low, Math.min(high,n))
function windAt({id, gust}, t) {
  const phase = id * 2.16
  return gust * (Math.sin(t * (0.89 + id * 0.23) + phase) + 0.25 * Math.sin(t * 2.79 - phase))
}

// The course pays out line at a steady rate. The moving bridle and the
// crosswind pull the kite toward a damped equilibrium, not a snapped target.
// dt is the same fixed 1/60 step as the rest of roaming.
export function createFlight(course) {
  const f = {
    course, phase: 'ready', elapsed: 0, distance: 16, wind: windAt(course,0),
    x: 0, y: pad.center, vx: 0, vy: 0, aimX: 0, aimY: pad.center,
    passes: [], points: 0,
  }
  function aim(x,y) {
    if (f.phase !== 'flying' || !Number.isFinite(x) || !Number.isFinite(y)) return
    f.aimX = clamp(x,-pad.halfWidth,pad.halfWidth)
    f.aimY = clamp(y,pad.center-pad.halfHeight,pad.center+pad.halfHeight)
  }
  return {
    state: f,
    begin() {
      if (f.phase === 'ready' || f.phase === 'paused') f.phase = 'flying'
    },
    pause() {
      if (f.phase === 'flying') f.phase = 'paused'
    },
    aim,
    step(dt, horizontal = 0, vertical = 0) {
      if (f.phase !== 'flying') return
      aim(f.aimX + horizontal * 6.6 * dt, f.aimY + vertical * 5.9 * dt)
      f.elapsed += dt
      f.wind = windAt(course,f.elapsed)
      const lift = 0.36 * Math.sin(f.elapsed * 1.5 + course.id)
      f.vx += ((f.aimX + f.wind - f.x) * 16 - f.vx * 6.6) * dt
      f.vy += ((f.aimY + lift - f.y) * 16 - f.vy * 6.6) * dt
      f.x += f.vx * dt
      f.y += f.vy * dt
      f.distance += course.speed * dt

      const index = f.passes.length
      if (f.distance < gateDistance(index)) return
      const [x, y] = course.gates[index]
      const error = Math.hypot(f.x - x, f.y - y) / course.radius
      const points = error <= 1 ? 20 - Math.round(error * 4) : 0
      f.passes.push(points)
      f.points += points
      if (f.passes.length === course.gates.length) f.phase = 'finished'
    },
  }
}

// 0 for a miss, 16–20 per hit. Two hits cannot reach the three-hit reward.
// Partial and paused attempts never touch this independent storage slot.
export function kiteRecords(slot) {
  let raw, settled
  try { raw = JSON.parse(slot.initial) } catch { /* start fresh */ }
  const best = launches.map(({stop}) => {
    const score = raw?.[stop]
    return Number.isInteger(score) && score >= 0 && score <= 100 && score >= 16 * Math.ceil(score / 20) ? score : 0
  })
  const scores = () => Object.fromEntries(launches.map(({stop,id}) => [stop,best[id]]))
  return {
    best,
    checkpoint: () => slot.retry(scores()),
    get gold() { return best.every(decorated) },
    finish(f) {
      if (f.phase !== 'finished' || f===settled) return
      settled = f
      const id = f.course.id
      best[id] = Math.max(best[id],f.points)
      return slot.save(scores())
    },
  }
}
