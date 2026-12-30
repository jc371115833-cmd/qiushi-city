import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { advanceHour, daylight, displayHour, phaseAt, phaseHour, phaseIcon, placeSun } from '../engine/daylight.ts'
import { createNight, skyBlend } from '../engine/scene/night.js'
import { lightCampus } from '../engine/scene/lighting.ts'
import { createWeather } from '../engine/scene/weather.js'

test('时段键、图标和校园时钟共用分界，点灯与预览不改写校园时间', () => {
  for (const [hour, phase] of [[0, 'night'], [5.49, 'night'], [5.5, 'dusk'], [7, 'day'],
    [16.99, 'day'], [17, 'dusk'], [19.49, 'dusk'], [19.5, 'night']]) {
    assert.equal(phaseAt(hour), phase)
    assert.equal(phaseAt(phaseHour[phase]), phase)
  }
  assert.equal(phaseIcon[phaseAt(10)], 'sun')
  assert.equal(phaseIcon[phaseAt(18)], 'sunset')
  assert.equal(phaseIcon[phaseAt(21)], 'moon')
  const hour = advanceHour(23.5, 72)
  assert.equal(hour, .5)
  assert.equal(advanceHour(hour, 0), hour)
  assert.equal(advanceHour(hour, 1728), hour)
  assert.equal(displayHour(hour, 'night', false), 21)
  assert.equal(displayHour(hour, 'dusk', true), 21)
  assert.equal(displayHour(hour, 'dusk', false), 18)
  assert.equal(displayHour(hour, 'invalid', false), hour)
  assert.equal(displayHour(hour, null, false), hour)
})

test('逐分钟走完一天，晴昼、黄昏和夜空叠加始终连续，雨雾只调光不改变太阳方位', () => {
  let previous = daylight(0)
  for (let minute = 1; minute <= 1440; minute++) {
    const hour = minute / 60
    const value = daylight(hour)
    for (const key of ['day', 'dusk', 'night']) {
      assert.ok(value[key] >= 0 && value[key] <= 1)
      assert.ok(Math.abs(previous[key] - value[key]) < .017)
    }
    assert.ok(Math.abs(value.day + value.dusk + value.night - 1) < 1e-9)
    assert.ok(value.elevation >= .18 && value.elevation <= 1)
    const overcast = daylight(hour, 'rain')
    assert.equal(overcast.east, value.east)
    assert.equal(overcast.night, value.night)
    assert.ok(overcast.direct < value.direct)
    assert.ok(overcast.diffuse > value.diffuse)
    previous = value
  }
  assert.equal(daylight(12).day, 1)
  assert.equal(daylight(21).night, 1)
  assert.equal(daylight(21, 'fall').autumn, 0)
  assert.ok(daylight(12, 'mist').cover > 0)
  assert.ok(daylight(18).dusk > .6 && daylight(18).night > .2)
  for (const hour of [5.5, 7, 17, 19.5]) {
    const before = daylight(hour - .001), after = daylight(hour + .001)
    assert.ok(Math.abs(before.dusk - after.dusk) < .003)
    assert.ok(Math.abs(before.night - after.night) < .003)
  }
})

test('斜向阴影按真实贴图像素移动，不改变光源角度或距离', () => {
  const sun = new T.DirectionalLight()
  sun.shadow.mapSize.set(1536, 1536)
  sun.shadow.camera.left = -81
  sun.shadow.camera.right = 81
  const pitch = 162 / 1536
  const across = new T.Vector3(), up = new T.Vector3()
  const direction = new T.Vector3(-.5, .83, -.44).normalize()
  for (const distance of [117, 240, 864]) {
    placeSun(sun, direction, across, up, 128.7, 15.8, -431.4, distance)
    for (const axis of [across, up]) {
      const offset = sun.target.position.dot(axis) / pitch
      assert.ok(Math.abs(offset - Math.round(offset)) < 1e-9)
    }
    const beam = sun.position.clone().sub(sun.target.position)
    assert.ok(Math.abs(beam.length() - distance) < 1e-8)
    assert.ok(beam.normalize().distanceTo(direction) < 1e-9)
  }
})

test('早晚复用原有天空，窗灯、路灯、步道和水面同步渐亮，切回晴昼无额外绘制', t => {
  const old = globalThis.document
  const brush = new Proxy({}, { get: () => () => brush })
  globalThis.document = { createElement: () => ({ getContext: () => brush }) }
  t.after(() => {
    if (old === undefined) delete globalThis.document
    else globalThis.document = old
  })
  const scene = new T.Scene()
  const sky = new T.Texture(), dusk = new T.Texture()
  const kit = {
    colliders: [{ x: 12, z: 6, rot: 0, roadside: { kind: 'lamp' } }],
    glass: new T.MeshPhongMaterial({ envMap: sky }),
    waterNight: { value: 0 }, trailNight: { value: 0 },
  }
  scene.background = sky
  const night = createNight(scene, kit), layer = skyBlend(scene, sky, dusk)
  const draw = hour => {
    const light = daylight(hour)
    layer.blend(light, night.set(light.night))
    layer.expose(1.1)
    return light
  }
  draw(10)
  assert.equal(scene.children.length, 0)
  const light = draw(18)
  const lamps = scene.getObjectByName('night/lamps')
  const backdrop = scene.getObjectByName('sky/twilight')
  assert.equal(backdrop.visible, true)
  assert.equal(kit.waterNight.value, light.night)
  assert.equal(kit.trailNight.value, light.night)
  const shader = { ...T.ShaderLib.phong, uniforms: {} }
  kit.glass.onBeforeCompile(shader)
  assert.equal(shader.uniforms.isNight.value, light.night)
  assert.equal(lamps.children[0].material.uniforms.level.value, light.night)
  assert.equal(lamps.children[1].material.opacity, light.night * .24)
  const { uniforms } = backdrop.material
  assert.equal(uniforms.daylight.value, sky)
  assert.equal(uniforms.sunset.value, dusk)
  assert.equal(uniforms.intensity.value, 1.1)
  const stars = uniforms.stars.value
  draw(21)
  assert.equal(backdrop.visible, false)
  assert.equal(kit.glass.envMap, stars)
  assert.equal(shader.uniforms.isNight.value, 1)
  draw(6)
  assert.equal(backdrop.visible, true)
  draw(10)
  assert.equal(lamps.visible, false)
  assert.equal(backdrop.visible, false)
  assert.equal(scene.children.length, 2)
  assert.equal(kit.waterNight.value, 0)
  assert.equal(scene.background, sky)
  assert.equal(kit.glass.envMap, sky)
})

test('雨滴和花瓣跟随夜色，能见度随高度变化，室内恢复基础雾', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  scene.fog = new T.FogExp2(0xc3d8e5, .0015)
  const weather = createWeather(scene, true)
  for (const amount of [0, .25, .5, .75, 1, .5, 0]) {
    weather.update(1 / 60, camera, 'rain', amount, false, false)
    assert.equal(scene.children[0].material.uniforms.night.value, amount)
    assert.equal(scene.fog.density, .0031)
    weather.update(1 / 60, camera, 'mist', amount, false, false)
    assert.equal(scene.fog.density, .0074)
    camera.position.y = 600
    weather.update(1 / 60, camera, 'mist', amount, true, false)
    assert.equal(scene.fog.density, .0015 + (.0037 - .0015) * .18)
    camera.position.y = 0
  }
  weather.update(1 / 60, camera, 'fall', .45, false, false)
  assert.equal(scene.children[0].material.uniforms.night.value, .45)
  weather.update(1 / 60, camera, 'mist', .6, false, true)
  assert.equal(scene.children.length, 0)
  assert.equal(scene.fog.density, .0015)
  weather.dispose()
})

test('七校室外日照与天光同调，切换雨雾和季节不累积色偏', () => {
  const sun = new T.DirectionalLight(), ambient = new T.HemisphereLight(), fog = new T.Color()
  const read = (hour, weather, high) => {
    lightCampus(sun, ambient, fog, daylight(hour, weather), weather, high)
    return [sun.intensity, ambient.intensity, sun.color.getHex(), ambient.color.getHex(),
      ambient.groundColor.getHex(), fog.getHex()]
  }
  for (const high of [true, false]) {
    const noon = read(12, 'sun', high)
    const rain = read(12, 'rain', high)
    assert.ok(rain[0] < noon[0] && rain[1] > noon[1])
    assert.notEqual(rain[5], read(12, 'mist', high)[5])
    assert.notEqual(read(12, 'fall', high)[2], noon[2])
    assert.deepEqual(read(21, 'fall', high), read(21, 'sun', high))
    for (let i=0; i<96; i++) assert.ok(read(i/4, 'spring', high).every(Number.isFinite))
    assert.deepEqual(read(12, 'sun', high), noon)
  }
})
