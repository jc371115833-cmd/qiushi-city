import * as T from 'three'
import { egretFlock } from '../../../engine/scene/egret.js'
import { canvasMap } from '../../../engine/scene/kit.js'
import { metres } from './model.js'
import { byId, distance } from './places.js'
import { bend, poses, riverside } from './river.js'

const { sin, cos, PI } = Math
const { smoothstep } = T.MathUtils
const watch = byId('bay')
const species = '小白鹭'

// A closed circuit over the water, tangent to the bank at both ends. The
// bird takes off without being chased. The camera can stay on the shore.
export function egretAt(second, index = 0) {
  const period = 14.8 + index * 3.6
  const t = (second + 1.1 + index * 9.7) % period
  const dip = smoothstep(t, 2.7, 3.4) * (1 - smoothstep(t, 4.16, 4.89))
  const flight = T.MathUtils.clamp((t - 6.6 - index * 2) / 6.7, 0, 1)
  const spread = smoothstep(flight, 0, .076) * (1 - smoothstep(flight, .91, 1))
  const turn = 2 * PI * (flight - sin(2 * PI * flight) * .61 / (2 * PI))
  const along = 13 + 5.24 * index + (4.45 + index) * sin(turn)
  const across = -4.92 + .31 * index + 3.85 * (1 - cos(turn))
  const { x, z } = riverside(along, across)
  const height = (1.45 + .7 * index) * sin(PI * flight) + .12 * spread + .021 * sin(second * 16.5) * spread
  const heading = .979 - Math.atan2(3.85 * sin(turn), (4.45 + index) * cos(turn)) +
    (.29 + .08 * sin(second * .83)) * (1 - spread)
  const pose = spread > .55 ? 'fly' : dip > .62 ? 'dip' : 'still'
  return { x, z, height, heading, spread, dip, pose, untilLift: 6.6 + index * 2 - t }
}

// A single shared texture and two batches for all of the contact shadows
// and wakes. Do not add a mirror render pass just for the two birds.
function wakes(root) {
  const ink = canvasMap(64, 64, g => {
    const shade = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    shade.addColorStop(0, '#15272687')
    shade.addColorStop(1, '#10262500')
    g.fillStyle = shade
    g.fillRect(0, 0, 64, 64)
  })
  const plane = new T.PlaneGeometry().rotateX(-PI / 2)
  const shadow = new T.InstancedMesh(plane, new T.MeshBasicMaterial({
    map: ink, depthWrite: false, transparent: true,
  }), 2)
  const wave = new T.InstancedMesh(new T.RingGeometry(.972, 1, 44).rotateX(-PI / 2), new T.MeshBasicMaterial({
    color: 0xc1ede5, transparent: true, depthWrite: false, opacity: .46,
  }), 4)
  const mat = new T.Matrix4()
  wave.frustumCulled = shadow.frustumCulled = false
  root.add(shadow, wave)
  return (i, x, z, t, dip, spread) => {
    const size = .51 - .47 * spread
    shadow.setMatrixAt(i, mat.makeScale(size, 1, size).setPosition(x, .016, z))
    for (let j = 0; j < 2; j++) {
      const phase = (t * .61 + j * .5) % 1, r = .07 + .39 * phase
      const fade = Math.max(.001, 1 - spread) * (.08 + .04 * dip) * sin(phase * PI)
      wave.setMatrixAt(2 * i + j, mat.makeScale(r, 1, r).setPosition(x, .018, z))
      // Break the rings briefly at the end of each expansion.
      if (fade < .014) wave.setMatrixAt(2 * i + j, mat.makeScale(0, 1, 0))
    }
    wave.instanceMatrix.needsUpdate = shadow.instanceMatrix.needsUpdate = true
  }
}

// Project the articulated silhouette onto the channel using the same
// virtual sightline as the lantern reflections. The bones are shared,
// and ripples break up the silhouette as it approaches the bank.
function reflectionMaterial(clock) {
  const origin = new T.Vector2(bend[0], bend[1]).multiplyScalar(metres)
  const perpendicular = new T.Vector2(bend[1] - bend[3], bend[2] - bend[0]).normalize()
  const material = new T.MeshBasicMaterial({
    vertexColors: true, color: 0x99c2c2, transparent: true, opacity: .36, side: T.DoubleSide,
  })
  material.forceSinglePass = true
  material.onBeforeCompile = shader => {
    shader.uniforms.bank = { value: new T.Vector4(perpendicular.x, perpendicular.y, origin.dot(perpendicular), 6 * metres) }
    shader.uniforms.waves = clock
    shader.vertexShader = 'uniform vec4 bank; varying vec3 mirror;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      `
        vec3 world = (modelMatrix * vec4(transformed, 1.)).xyz;
        float eye = max(.03, cameraPosition.y);
        vec2 point = mix(cameraPosition.xz, world.xz, eye / (eye + max(world.y, .001)));
        mirror = vec3(point, bank.w - abs(dot(point, bank.xy) - bank.z));
        vec4 mvPosition = viewMatrix * vec4(point.x, .012 + world.y * .0002, point.y, 1.);
        gl_Position = projectionMatrix * mvPosition;
      `,
    )
    shader.fragmentShader = 'uniform float waves; varying vec3 mirror;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
        float phase = dot(mirror.xy, vec2(36.,28.)) + waves * 4.;
        float crest = sin(phase + .8 * sin(phase * .63 - waves * 2.));
        diffuseColor.a *= smoothstep(.05, .5, mirror.z) * (.68 + .32 * crest);
        if (diffuseColor.a < .14) discard;
        #include <opaque_fragment>
      `,
    )
  }
  return material
}

function family(root) {
  const make = egretFlock(), wake = wakes(root)
  const clock = { value: 0 }, ink = reflectionMaterial(clock)
  return [0, 1].map(index => {
    const { bird, pose } = make()
    const mirror = new T.SkinnedMesh(bird.geometry, ink)
    mirror.bind(bird.skeleton, bird.bindMatrix)
    mirror.frustumCulled = false
    root.add(bird, mirror)
    const focus = new T.Vector3()
    let offset = 0, alarmed = false
    return {
      focus, id: 'still',
      update(time, player) {
        let state = egretAt(time + offset, index)
        // A sprint into the shallows can flush a waiting bird. Never
        // interrupt a hunting strike, teleport it or reward pursuing it.
        if (player) {
          const range = distance(state, player) * metres
          if (range > 10) alarmed = false
          else if (!alarmed && range < 6.5 && Math.abs(player.speed) > 3.7 && state.untilLift > 0 && state.dip < .01) {
            alarmed = true
            offset += state.untilLift
            state = egretAt(time + offset, index)
          }
        }
        const { height, heading, spread, dip } = state
        const x = state.x * metres, z = state.z * metres
        this.id = state.pose
        mirror.visible = height < .16
        clock.value = time
        bird.position.set(x, height + .011, z)
        bird.rotation.set(spread * .19, heading, 0, 'YXZ')
        pose(time + index * .81, dip, spread, spread)
        focus.set(x + .045 * cos(heading), height + .28 - dip * .087, z - .045 * sin(heading))
        wake(index, x, z, time + index * .4, dip, spread)
      },
    }
  })
}

export function framedEgret(points, camera) {
  camera.updateMatrixWorld()
  const aim = new T.Vector3()
  let best = .65, selected
  for (const point of points) {
    // Reject objects behind the lens, outside the framing guides or too
    // small to distinguish a feeding bird from a standing one.
    aim.copy(point.focus).applyMatrix4(camera.matrixWorldInverse)
    const span = -2 * aim.z * Math.tan(camera.fov * PI / 360)
    if (aim.z > -camera.near || span > 7.5) continue
    aim.applyMatrix4(camera.projectionMatrix)
    const d = aim.x * aim.x + aim.y * aim.y
    if (d > best || Math.abs(aim.x) > .76 || Math.abs(aim.y) > .69) continue
    selected = point
    best = d
  }
  return selected
}

export function birdwatch(scene, camera, actor, journal, save) {
  const group = new T.Group()
  group.visible = false
  scene.add(group)
  let flock, time = 0, watched = 0
  const advance = (dt, player) => {
    time += Math.min(.1, dt)
    for (const bird of flock) bird.update(time, player)
    return flock[0].focus
  }
  return {
    get watched() { return watched },
    update(dt, player) {
      group.visible = Math.hypot(camera.position.x - watch.x * metres, camera.position.z - watch.z * metres,
        camera.position.y) < 74
      if (!group.visible) return
      flock ??= family(group)
      advance(dt, dt > 0 ? player : null)
    },
    available(player) {
      return group.visible && !player.bike && !player.portrait && !player.leap.airborne &&
        !player.patrol.active && player.view !== 2 && !player.attacking && distance(watch, player) < 3.45
    },
    shot() {
      // Keep the full wingspan in a vertical frame or at the bank's edge.
      const d = flock[0].focus.distanceTo(camera.position)
      const mm = Math.min(200, Math.max(70, Math.round(16 * d * Math.min(1, camera.aspect))))
      return { mm, target(dt) { watched += dt; return advance(dt) } }
    },
    subject() {
      if (!group.visible || actor.visible || !flock ||
        Math.hypot(watch.x * metres - actor.position.x, watch.z * metres - actor.position.z) > 9) return
      const point = framedEgret(flock, camera)
      if (!point) return
      const { id } = point, name = species + ' · ' + poses[id]
      const seen = journal.book.egrets ?? [], count = seen.length + Number(!seen.includes(id))
      const badge = count === 3 ? '河湾观鸟员' : '河湾观鸟 ' + count + ' / 3'
      return {
        name, caption: badge + ' · ' + name,
        series: 'LITTLE EGRET   /   ' + count + ' OF 3',
        capture() { if (journal.observe(id)) save() },
      }
    },
  }
}
