import * as THREE from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { dress } from '../../../engine/avatar/appearance.js'
import { updatePortrait } from '../../../engine/avatar/faces.js'
import { createGesture } from '../../../engine/avatar/gestures.js'
import { local, random } from '../../../engine/scene/kit.js'
import { advanceFlight, createFallPose, launch, shortRecoil } from '../../../gameplay/roaming/knockback.js'
import { clearPath } from '../../../gameplay/roaming/encounters.js'
import { moveWithCollisions, strideLength } from '../../../engine/avatar/walker.js'

const { PI } = Math
const { smoothstep, clamp } = THREE.MathUtils
const colors = [
  0x407786, 0xd3954b, 0xbd5662, 0x6382a2, 0x82bfe8, 0x647b54, 0x705f8e, 0xeee5ce, 0x354a75, 0x46a894,
  0x9c5041, 0xe1be83, 0x667578,
]
const nicknames = [
  '阿澜 小夏 听雨 阿禾 小舟 小莫 蓝鲸 清源 纪宁 团子 南星 昕昕 北辰 松子 宁溪 沐阳',
  '桃子 小石 予安 乐乐 阿泽 汐汐 小九 以晴 一帆 星野 阿乔 可可 桐桐 小苏 七喜 阿南',
  '晓岚 小顾 小叶 陈晨 豆包 木木 小鱼 阿满 章鱼 小郑 阿树 一川 橙子 陆陆 白露 若水',
  '嘉禾 小金 之遥 夏至 沈舟 江江 安安 星河 小满 阿宇 小林 十一 予墨 龙井 风铃 小乐',
  '小唐 远航 田田 向阳 阿东 小姚 小柚 小青 子言 青山 巴豆 椰子 冬青 远山 冰糖 佳佳',
  '方方 阿晨 小董 季风 小朵 雨桐 小朱 阿黎 小许 阿杰 林溪 书言 小吴 乔乔 小岑 晓海',
  '晓渔 小苗 阿俊 小谢 亦然 圆圆 小余 阿星 小章 恬恬 鹿鹿 小樱 小宋 小方 小鹿 阿越',
  '小宁 阿哲 小孟 一然 星雨 阿航 晓晴 汪汪 海盐 落日 大白 小柳 秋秋 微澜 小周 小魏',
  '小槿 流星 贝壳 语迟 江舟 阿诺 朵朵 霜降 莉莉 九月 小白 晨曦 邱邱 晴天 米粒 锦鲤',
]
  .join(' ')
  .split(' ')

// Campus visitors volunteer their own greetings. Keep them independent of
// clothing, skin tone and the three named exchange partners.
const greetings = [
  ['Rui', 'Olá!'], ['Emi', 'こんにちは！'], ['Mina', 'Hi!', '一起去图书馆吧！', 'Let’s visit the library!'],
  ['Amir', 'Salom!'], ['Inès', 'Bonjour !'], ['Lina', '¡Hola!'],
  ['Jonas', 'Hallo!'], ['Pim', 'สวัสดี!'], ['Nia', 'Jambo!'],
]
function population(entries, walks) {
  const people = []
  const rand = random(1018)
  function add(points, speed = 0, facing = 0, floor) {
    const index = people.length
    const [x, z] = points[0]
    const segments = []
    let length = 0
    for (let i = 1; i < points.length; i++) {
      const [px, pz] = points[i - 1]
      const [nx, nz] = points[i]
      const size = Math.hypot(nx - px, nz - pz)
      segments.push({
        x: px,
        z: pz,
        dx: (nx - px) / size,
        dz: (nz - pz) / size,
        start: length,
        end: length + size,
      })
      length += size
    }
    const running = speed > 2
    const gear = running || floor !== undefined ? ['', '', 'cap'] : ['bag', 'cap', '', 'both', 'bag']
    const visitor = index % 3 === 1 ? greetings[Math.floor(index / 3) % greetings.length] : null
    const p = {
      index,
      name: visitor?.[0] ?? nicknames[index] ?? '同学' + index,
      greeting: visitor ? visitor[1] + ' ' + (visitor[2] ?? '你好！')
        : ['你好呀！', '嗨，同学！', '一起去湖边吧！', '今天风真舒服！'][index % 4],
      greetingEn: visitor ? visitor[1] + ' ' + (visitor[3] ?? 'Hello!')
        : ['Hi!', 'Hello there!', 'Let’s visit the lake!', 'What a lovely breeze!'][index % 4],
      shirt: new THREE.Color(colors[(index * 5) % colors.length]),
      gear: gear[Math.floor(rand() * gear.length)],
      height: 0.917 + rand() * 0.128,
      width: 0.91 + rand() * 0.135,
      position: new THREE.Vector3(x, floor || 0, z),
      floor,
      yaw: facing,
      heading: facing,
      speed,
      idleTime: rand() * 11,
      distance: rand() * 9,
      motion: 0,
      action: null,
      airborne: false,
      rejoin: [],
      segments,
      length,
      progress: length * rand(),
      direction: index % 2 ? -1 : 1,
      wait: 0,
    }
    if (speed) {
      samplePath(p, p.progress, p.position)
      p.yaw = p.heading
    }
    people.push(p)
  }
  const stand = (x, z, yaw) => add([[x, z]], 0, yaw)
  for (const route of walks.paths) add(route.points, route.speed, route.facing)
  for (const { pose, station, profile } of walks.ambassadors) {
    stand(...pose)
    Object.assign(people.at(-1), {
      station, profile, name: profile.name, gear: station ? 'bag' : 'cap',
      shirt: new THREE.Color(profile.color), height: 0.958 + station * 0.023,
    })
  }
  stand(...walks.host)
  for (const p of people) p.permitted = walks.permitted
  Object.assign(people.at(-1), {
    volunteer: true,
    name: '小义',
    greeting: '欢迎来义乌！',
    greetingEn: 'Welcome to Yiwu!',
    gear: 'cap',
    shirt: new THREE.Color(0xe84132),
    height: 0.966,
  })
  return people
}

function samplePath(person, distance, out) {
  const leg = person.segments.find((s) => distance <= s.end) || person.segments.at(-1)
  const along = distance - leg.start
  person.heading = Math.atan2(leg.dx * person.direction, leg.dz * person.direction)
  out.x = leg.x + leg.dx * along
  out.z = leg.z + leg.dz * along
}

function turnToward(p, target, dt, rate) {
  const diff = target - p.yaw
  p.yaw += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-rate * dt))
}

function walkBack(p, dt, player, vehicles, surfaceHeight, next) {
  const pos = p.position,
    destination = p.rejoin.at(-1)
  const dx = destination.x - pos.x,
    dz = destination.z - pos.z
  const distance = Math.hypot(dx, dz)
  turnToward(p, Math.atan2(dx, dz), dt, 11)
  const step = Math.min(distance, dt * 1.59)
  const fraction = distance ? step / distance : 1
  next.set(pos.x + dx * fraction, pos.y, pos.z + dz * fraction)
  const x = next.x,
    z = next.z
  moveWithCollisions(next, 0, 0, vehicles, 0.38)
  const approaching =
    next.distanceToSquared(player) < 0.68 ** 2 &&
    next.distanceToSquared(player) < pos.distanceToSquared(player)
  if (x !== next.x || z !== next.z || approaching) {
    p.motion = 0
    return
  }
  pos.set(x, p.floor ?? surfaceHeight(x, z) + 0.004, z)
  p.motion = Math.min(1, p.motion + dt * 5)
  p.distance += step
  if (step === distance) {
    p.rejoin.pop()
    p.motion = 0
  }
}

// Routes have disjoint footprints. Only vehicles, the avatar and temporary
// recoil can move into a route. Never advance the stride while yielding.
function advance(p, dt, player, vehicles, surfaceHeight, next) {
  p.idleTime += dt
  const pos = p.position
  if (p.companion) {
    // The active guide has already taken a collision-checked step with the
    // player. Keep the pooled skeleton and its original outfit and gait.
    turnToward(p,p.heading,dt,10)
    return
  }
  const act = p.action
  if (act?.kind === 'fall') {
    turnToward(p, act.yaw, dt, 18)
    advanceFlight(p, dt, surfaceHeight, vehicles)
    return
  }
  if (!act && p.rejoin.length) {
    walkBack(p, dt, player, vehicles, surfaceHeight, next)
    return
  }
  if (act) {
    act.elapsed += dt
    const t = act.elapsed
    turnToward(p, act.yaw, dt, 20)
    p.motion = 0
    const recovery = 1 - smoothstep(t, act.duration * 0.48, act.duration)
    const reach = smoothstep(t, 0, 0.17) * recovery
    pos.copy(act.origin).addScaledVector(act.offset, reach)
    if (t >= act.duration) p.action = null
  } else if (p.speed) {
    if (p.wait > 0) {
      p.wait -= dt
      p.motion = Math.max(0, p.motion - dt * 5)
    } else {
      const end = p.direction === 1 ? p.length - p.progress : p.progress
      const braking = clamp(Math.sqrt(end / (p.speed * 0.32)), 0.12, 1)
      p.motion = Math.min(braking, p.motion + dt * 3.4)
      const step = Math.min(end, p.speed * dt * p.motion)
      const target = p.progress + p.direction * step
      samplePath(p, target, next)
      next.y = pos.y
      const approaching =
        next.distanceToSquared(player) < 0.68 ** 2 &&
        next.distanceToSquared(player) < pos.distanceToSquared(player)
      const x = next.x,
        z = next.z
      if (vehicles.length) moveWithCollisions(next, 0, 0, vehicles, 0.54)
      if (approaching || next.x !== x || next.z !== z) {
        p.motion = 0
      } else {
        p.progress = target
        p.distance += step
        pos.copy(next)
        if (step >= end) {
          p.direction *= -1
          p.wait = 1.36 + 0.41 * (p.index % 4)
          p.heading += PI
        }
      }
    }
  }
  if (!act) turnToward(p, p.heading, dt, p.wait > 0 ? 4.2 : 9.5)
  if (p.floor === undefined && (act || p.speed)) pos.y = surfaceHeight(pos.x, pos.z) + 0.004
}

// Indicate the actual chosen projection. Aim the upper arm and forearm
// independently, preserving the clip's roll and restoring it before reuse.
function pointToward(root) {
  const arm = ['upperarm_R','forearm_R'].map(name=>root.getObjectByName(name))
  const previous = arm.map(()=>new THREE.Quaternion())
  const inverse = new THREE.Quaternion(), turn = new THREE.Quaternion()
  const axis = new THREE.Vector3(), goal = new THREE.Vector3()
  let blend = 0, applied = false
  return {
    reset() {
      if (applied) arm.forEach((bone,i)=>bone.quaternion.copy(previous[i]))
      applied = false
    },
    aim(point,dt) {
      if (!point) { blend = 0; return }
      blend = Math.min(1,blend+dt*4)
      arm.forEach((bone,i)=>{
        previous[i].copy(bone.quaternion)
        bone.parent.getWorldQuaternion(inverse).invert()
        axis.set(0,1,0).applyQuaternion(bone.quaternion)
        goal.set(point.x-root.position.x,0,point.z-root.position.z)
        const lift = point.height ? Math.min(point.height*.23,goal.length()*.72) : 0
        goal.y = lift + (i ? .62 : -.75)
        goal.normalize().applyQuaternion(inverse)
        turn.setFromUnitVectors(axis,goal).multiply(previous[i])
        bone.quaternion.slerp(turn,blend)
      })
      applied = true
    },
  }
}

function makeActor(scene, walker) {
  const root = clone(walker.root)
  root.name = '校园行人'
  // We cull once per character. Individual skinned bounds are unreliable
  // during a gesture, in particular close to the camera.
  root.traverse((child) => {
    if (child.isMesh) child.frustumCulled = false
  })
  scene.add(root)
  const mixer = new THREE.AnimationMixer(root)
  const action = (name) => mixer.clipAction(walker.clips[name]).play()
  const idle = action('idle'),
    glance = action('look_around')
  const walk = action('walk'),
    run = action('run')
  const gesture = createGesture(root)
  const indication = pointToward(root)
  const fall = createFallPose(root)
  function pose(p, dt) {
    if (this.person !== p) {
      this.person = p
      const look = p.volunteer ? 2 : p.index % 3
      const face = p.volunteer ? 2 : (look === 2 ? 2 : 0) + (Math.floor(p.index / 3) % 2)
      dress(root, look, { npc: true, face, shirt: p.shirt, gear: p.gear })
      root.scale.set(p.width, p.height, p.width)
    }
    root.visible = true
    root.position.copy(p.position)
    // A clone of a player facing away may have x and z both represented as π.
    // Author the full rotation to avoid mirroring the NPC's heading.
    root.rotation.set(0, p.yaw, 0)
    const running = p.speed > 2 && !p.rejoin.length
    const look = p.action || p.companion ? 0 : 0.27 * (1 + Math.sin(p.idleTime * 0.68)) * (1 - p.motion)
    idle.time = p.idleTime % idle.getClip().duration
    glance.time = p.idleTime % glance.getClip().duration
    idle.setEffectiveWeight(1 - p.motion - look)
    glance.setEffectiveWeight(look)
    walk.setEffectiveWeight(running ? 0 : p.motion)
    run.setEffectiveWeight(running ? p.motion : 0)
    const cycle = running ? run : walk
    const stride = p.width * strideLength(running ? 1 : 0)
    cycle.time = ((p.distance / stride) % 1) * cycle.getClip().duration
    fall.reset()
    gesture.reset()
    indication.reset()
    mixer.update(0)
    const salute = p.companion?.wave
    updatePortrait(root, dt, !!salute || p.action?.kind === 'wave')
    indication.aim(p.companion?.point, dt)
    if (p.action?.kind === 'fall') fall.apply(p)
    else if (salute) gesture.apply('wave', 1.65-salute)
    else gesture.apply(p.action?.kind ?? null, p.action?.elapsed ?? 0)
  }
  return { root, pose, person: null }
}

export function createPedestrians(scene, walker, colliders, surfaceHeight, entries, walks) {
  const people = population(entries, walks)
  const guides = people.filter(p => p.volunteer || p.profile)
  let greeted = null
  for (const p of people) {
    if (p.floor === undefined) p.position.y = surfaceHeight(p.position.x, p.position.z) + 0.004
    p.carImpact = (car, probe) => !p.companion && launch(p, probe, car, colliders, surfaceHeight)
  }
  const actors = [],
    nearby = [],
    vehicles = []
  const view = new THREE.Frustum(),
    matrix = new THREE.Matrix4(),
    next = new THREE.Vector3()
  const bounds = new THREE.Sphere(new THREE.Vector3(), 1.24)
  const budget = globalThis.matchMedia?.('(pointer:coarse)').matches ? 9 : 13

  function react(p, kind, playerPos) {
    if (!p || p.companion || p.airborne || p.action?.kind === 'fall' || !['wave', 'hit', 'kick'].includes(kind)) return false
    if (Math.abs(p.position.y - playerPos.y) > 0.85 || !clearPath(playerPos, p.position, colliders))
      return false
    if (kind === 'kick' || kind === 'hit') {
      if (launch(p, playerPos, null, colliders, surfaceHeight, kind)) return true
      // No space for a safe landing against a wall. Keep a short recoil.
      kind = 'hit'
    }
    // Repeated gestures always return to the route rather than accumulating
    // displacement into a desk, a wall or the shore.
    const origin = p.action?.origin ?? p.position.clone()
    const yaw = Math.atan2(playerPos.x - origin.x, playerPos.z - origin.z)
    const offset =
      kind === 'hit' ? shortRecoil(p, origin, yaw, colliders, surfaceHeight) : new THREE.Vector3()
    p.action = { kind, yaw, origin, offset, elapsed: 0, duration: kind === 'hit' ? 0.8 : 1.8 }
    return true
  }

  function guide(pos, range = 3.6) {
    return guides.find(p => !p.companion && !p.airborne && !p.rejoin.length && (!p.action || p.action.kind === 'wave') &&
      Math.abs(pos.y - p.position.y) < 0.85 && p.position.distanceToSquared(pos) <= range ** 2 &&
      clearPath(pos, p.position, colliders))
  }
  function update(dt, camera) {
    const playerPos = walker.root.position
    if (greeted && greeted.position.distanceToSquared(playerPos) > 7 ** 2) greeted = null
    const host = guide(playerPos)
    if (host && greeted !== host) {
      greeted = host
      react(host, 'wave', playerPos)
    }
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    nearby.length = vehicles.length = 0
    // A player can park on a route after the pedestrians have been created.
    for (const b of colliders) if (b.vehicle) vehicles.push(b)
    // A person on the ground temporarily occupies more space than a standing
    // walker. Approach, wait and resume the same route once it is clear.
    for (const p of people) {
      if (p.action?.kind === 'fall' && !p.airborne) vehicles.push(p.action.footprint)
    }
    const player = walker.root.position
    for (const p of people) {
      advance(p, dt, player, vehicles, surfaceHeight, next)
      const dist = camera.position.distanceToSquared(p.position)
      if (dist > 105 ** 2) continue
      bounds.center.copy(p.position).y += 0.91
      const close = player.distanceToSquared(p.position) < 6.2 ** 2
      if (!close && !view.intersectsSphere(bounds)) continue
      p.priority = dist - (p.companion ? 1200 : 0) - (close ? 220 : 0) - (p.action ? 440 : 0) - (p.rendered ? 16 : 0)
      nearby.push(p)
    }
    nearby.sort((a, b) => a.priority - b.priority)
    nearby.length = Math.min(nearby.length, budget)
    // Retain current assignments before recycling any off-camera skeleton.
    for (const actor of actors) {
      if (actor.person && !nearby.includes(actor.person)) {
        actor.person.rendered = false
        actor.root.visible = false
        actor.person = null
      }
    }
    for (const p of nearby) {
      let actor = actors.find((a) => a.person === p) ?? actors.find((a) => !a.person)
      if (!actor) {
        actor = makeActor(scene, walker)
        actors.push(actor)
      }
      actor.pose(p, dt)
      p.rendered = true
    }
  }
  return { people, update, react, guide }
}
