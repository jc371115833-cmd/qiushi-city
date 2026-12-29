import { updateClock } from '../hud/shell'
import { FogExp2 } from 'three'
import { createNight } from '../../engine/scene/night.js'
import { createWeather } from '../../engine/scene/weather.js'
import { advanceHour } from '../../engine/daylight.ts'
import { $, icon, notify } from './widgets.js'

/** A scripted night changes the scene only. Save the underlying campus clock. */
export function campusDay({ scene, kit, sky, dusk, sun, ambient, mobile, profile, onNight }) {
  const night = createNight(scene, kit, sun, ambient)
  const weather = createWeather(scene, mobile)
  const params = new URLSearchParams(location.search)
  const preview = params.get('time')
  let hour = profile.state.clock, scripted = false
  let phase = '', override = preview === 'night' ? 21 : preview === 'dusk' ? 18 : null
  const time = $('#time'), clock = $('#clock')
  function lighting(next) {
    phase = next
    const evening = phase === 'dusk', dark = phase === 'night'
    sun.color.set(evening ? 0xffad6a : 0xfff0da)
    sun.intensity = evening ? 2.5 : 2.84
    ambient.color.set(evening ? 0xffdfd5 : 0xe1efff)
    ambient.groundColor.set(evening ? 0x967970 : 0xaca199)
    ambient.intensity = evening ? 1.28 : 1.49
    scene.fog = new FogExp2(evening ? 0xe9b594 : 0xc3d8e5, evening ? 0.00185 : 0.00146)
    scene.background = evening ? dusk : sky
    kit.glass.envMap = scene.background
    kit.glass.emissive.set(evening ? 0x623411 : 0)
    scene.backgroundRotation.y = evening ? 1.75 : 2.78
    scene.backgroundIntensity = evening ? 1.12 : 1.13
    night.set(dark)
    onNight?.(dark)
    const current = dark ? '夜间' : evening ? '黄昏' : '晴昼'
    time.innerHTML = '<i>' + icon(dark ? 'moon' : evening ? 'sunset' : 'sun') + '</i><span>' + current + '</span>'
    time.title = '切换至' + (dark ? '晴昼' : evening ? '夜间' : '黄昏')
    time.setAttribute('aria-label', current + '，' + time.title)
  }
  function tick(dt, scriptedNight) {
    scripted = !!scriptedNight
    if (profile.state.autoTime) hour = advanceHour(hour, dt)
    const t = scriptedNight ? 21 : override ?? hour
    updateClock(clock, t)
    const next = t < 5.5 || t >= 19.5 ? 'night' : t >= 17 || t < 7 ? 'dusk' : 'day'
    if (next !== phase) lighting(next)
  }
  function select(clock) {
    hour = clock
    override = null
    profile.update({ clock, autoTime: false })
    tick(0, false)
  }
  time.onclick = () => scripted ? notify('点灯期间暂时入夜，结束后将恢复校园时间') : select(phase === 'night' ? 10 : phase === 'dusk' ? 21 : 18)
  // Night lights require the fully built scene. Defer them until the first simulation tick.
  lighting('day')
  return {
    tick,
    get evening() { return phase === 'dusk' },
    get isNight() { return phase === 'night' },
    night: () => select(21),
    stage: () => profile.stage({ clock: hour }),
    apply() {
      if (profile.state.clock !== hour || !profile.state.autoTime) override = null
      hour = profile.state.clock
    },
    draw(dt, camera, aerial, indoors) {
      night.update(camera)
      weather.update(dt, camera, profile.state.weather, phase === 'night', aerial, indoors)
    },
  }
}
