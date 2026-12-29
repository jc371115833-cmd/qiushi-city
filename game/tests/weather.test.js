import assert from 'node:assert/strict'
import test from 'node:test'
import { FogExp2, PerspectiveCamera, Scene, Texture } from 'three'
import { createWeather } from '../engine/scene/weather.js'

function fixture(mobile = false) {
  const camera = new PerspectiveCamera(), scene = new Scene()
  scene.fog = new FogExp2(0xc3d8e5, .00146)
  scene.background = new Texture()
  scene.backgroundIntensity = 1.13
  const weather = createWeather(scene, mobile)
  const step = (mode, night = false, air = false, inside = false) => {
    weather.update(1 / 60, camera, mode, night, air, inside)
    return scene.children[0]
  }
  return { scene, camera, weather, step }
}

test('晴空和雾天无粒子，昼夜切换使用当前光照和基础雾色，密度不逐帧累乘', () => {
  const { scene, step, weather } = fixture()
  const daylight = scene.fog.density
  const sky = scene.backgroundIntensity
  assert.equal(step('sun'), undefined)
  assert.equal(step('mist'), undefined)
  const mist = scene.fog.density
  assert.ok(mist > daylight * 3)
  assert.ok(scene.backgroundIntensity < sky)
  for (let i = 0; i < 100; i++) step('mist')
  assert.equal(scene.fog.density, mist)
  assert.equal(scene.fog.color.getHex(), 0xc3d8e5)
  step('mist', false, true)
  assert.ok(scene.fog.density < mist)
  scene.fog = new FogExp2(0x425b82, .0021)
  scene.background = new Texture()
  scene.backgroundIntensity = 1.1
  step('rain', true)
  assert.equal(scene.fog.color.getHex(), 0x425b82)
  assert.ok(scene.fog.density > .0021)
  weather.dispose()
  assert.equal(scene.fog.density, .0021)
  assert.equal(scene.backgroundIntensity, 1.1)
  assert.equal(scene.children.length, 0)
})

test('雨丝和花瓣复用固定缓冲，室内和航拍时移走粒子，销毁只执行一次', () => {
  const { scene, camera, step, weather } = fixture()
  const rain = step('rain')
  assert.ok(rain.isLineSegments)
  const { uniforms } = rain.material
  const seed = rain.geometry.attributes.seed
  const original = seed.array.slice()
  camera.position.set(-132, 7.6, 166)
  assert.equal(step('rain', true), rain)
  assert.equal(uniforms.night.value, 1)
  assert.deepEqual(uniforms.observer.value, camera.position)
  assert.equal(rain.geometry.attributes.seed, seed)
  assert.deepEqual(seed.array, original)
  assert.equal(step('rain', true, true), undefined)
  assert.equal(step('rain', false, false, true), undefined)
  assert.equal(scene.fog.density, .00146)
  assert.equal(step('spring', false, true), undefined)
  assert.equal(step('fall', false, false, true), undefined)
  const petals = step('spring')
  assert.ok(petals.isMesh)
  assert.equal(petals.material.uniforms.autumn.value, 0)
  assert.equal(step('fall'), petals)
  assert.equal(petals.material.uniforms.autumn.value, 1)
  assert.equal(scene.children.length, 1)
  assert.equal(step('rain'), rain)
  assert.equal(step('sun'), undefined)
  const count = uniforms.clock.value
  weather.update(500, camera, 'rain', false, false, false)
  assert.ok(uniforms.clock.value - count < .101)
  weather.update(NaN, camera, 'rain', false, false, false)
  assert.ok(Number.isFinite(uniforms.clock.value))
  let released = 0
  for (const obj of [rain, petals]) {
    obj.geometry.addEventListener('dispose', () => released++)
    obj.material.addEventListener('dispose', () => released++)
  }
  weather.dispose()
  weather.dispose()
  assert.equal(released, 4)
  assert.equal(step('rain'), undefined)
})

test('触屏粒子数量较少，三种天气切换时仍然只需要一个实例化网格', () => {
  const phone = fixture(true)
  const desktop = fixture()
  for (const mode of ['rain', 'spring', 'fall']) {
    const light = phone.step(mode).geometry
    const full = desktop.step(mode).geometry
    assert.ok(light.isInstancedBufferGeometry && full.isInstancedBufferGeometry)
    assert.ok(light.instanceCount > 0 && light.instanceCount < full.instanceCount)
    assert.equal(light.attributes.seed.count, light.instanceCount)
    assert.equal(full.attributes.seed.count, full.instanceCount)
    assert.equal(phone.scene.children.length, 1)
    assert.equal(desktop.scene.children.length, 1)
  }
  phone.weather.dispose()
  desktop.weather.dispose()
})
