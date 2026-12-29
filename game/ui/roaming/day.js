import { Color, FogExp2, MathUtils, Vector3 } from 'three'
import { advanceHour, daylight, displayHour, phaseAt, phaseHour, phaseIcon, placeSun } from '../../engine/daylight.ts'
import { createNight, moon, skyBearing, skyBlend } from '../../engine/scene/night.js'
import { graphics } from '../../platform/graphics.ts'
import { createWeather } from '../../engine/scene/weather.js'
import { updateClock } from '../hud/shell'
import { daytimeName } from '../worldEnglish'
import { $, icon, notify } from './widgets.js'

const next = { day: 'dusk', dusk: 'night', night: 'day' }
const colors = (...values) => values.map(value => new Color(value))
const direct = colors(0xfff0da, 0xffad6a, 0xadcaff)
const diffuse = colors(0xe1efff, 0xffdfd5, 0xabcaff)
const ground = colors(0xaca199, 0x967970, 0x9985b4)
const horizon = colors(0xc3d8e5, 0xe9b594, 0x425b82)
const [warm, rain, mist, clouds, amber, haze] = colors(0xc1b391, 0xa8becb, 0xe8eee8, 0x9eb6c1, 0xffc88c, 0xf8deba)

function mix(color, [day, dusk, night], light) {
  return color.copy(day).lerp(dusk, light.dusk / (light.day + light.dusk || 1)).lerp(night, light.night)
}

/** A scripted night changes the scene only. Save the underlying campus clock. */
export function campusDay({ scene, kit, sky, dusk, sun, ambient, mobile, profile, onNight, language }) {
  const night = createNight(scene, kit)
  const tr = language?.tr ?? (zh => zh)
  const high = graphics() === 'high'
  const weather = createWeather(scene, mobile, high)
  const wet = kit.roadWet ??= { value: 0 }
  const background = skyBlend(scene, sky, dusk)
  const direction = new Vector3(), across = new Vector3(), up = new Vector3()
  const fog = scene.fog = new FogExp2()
  let preview = new URLSearchParams(location.search).get('time')
  let hour = profile.state.clock, automatic = profile.state.autoTime, scripted = false
  let phase, light, density, oldHour = -1, oldWeather
  const time = $('#time'), clock = $('#clock')

  function timeLabels() {
    const name = key => daytimeName(key === 'day' ? oldWeather : key, tr)
    const current = name(phase)
    const to = name(next[phase])
    const symbol = phase === 'day' && (oldWeather === 'rain' || oldWeather === 'mist') ? oldWeather : phaseIcon[phase]
    time.innerHTML = '<i>' + icon(symbol) + '</i><span>' + current + '</span>'
    time.title = tr('切换至' + to + '，按 T 打开天气设置', 'Switch to ' + to + '. Press T for weather settings.')
    time.setAttribute('aria-label', current + tr('，', ', ') + time.title)
  }

  function lighting(t, forecast) {
    const changed = oldWeather !== forecast
    if (changed) {
      document.documentElement.dataset.sky = forecast
      wet.value = forecast === 'rain' ? 1 : 0
    }
    oldHour = t
    oldWeather = forecast
    light = daylight(t, forecast)
    const { day, dusk: evening, night: dark, cover, autumn } = light
    const sunset = evening > day
    scene.background = kit.glass.envMap = sunset ? dusk : sky
    kit.glass.emissive.setHex(0x623411).multiplyScalar(evening)
    scene.backgroundRotation.y = sunset ? skyBearing.dusk : skyBearing.day
    scene.backgroundIntensity = 1.13 * day + 1.12 * evening + 1.1 * dark
    const stars = night.set(dark)
    background.blend(light, stars)

    // The painted panoramas face a different axis to Yuquan's procedural
    // sky. Keep this bearing and align the shadows with the painted moon.
    direction.set(1.45 * light.east, light.elevation, .535).normalize().lerp(moon, dark).normalize()
    sun.intensity = (2.84 * day + 2.5 * evening + .78 * dark) * light.direct
    ambient.intensity = (1.49 * day + 1.28 * evening + 1.02 * dark) * light.diffuse
    mix(sun.color, direct, light).lerp(amber, .37 * autumn)
    mix(ambient.color, diffuse, light)
    mix(ambient.groundColor, ground, light).lerp(clouds, cover * (1 - dark))
    if (high) {
      sun.intensity *= 1 + .065 * (1 - dark)
      ambient.intensity *= 1 - .03 * (1 - dark)
      ambient.groundColor.lerp(warm, .26 * (1 - dark))
    }
    kit.glass.reflectivity = high ? .41 - .09 * dark : .28
    mix(fog.color, horizon, light).lerp(forecast === 'rain' ? rain : mist, light.haze).lerp(haze, .36 * autumn)
    density = fog.density = .00146 * day + .00185 * evening + .0021 * dark
    const current = phaseAt(t)
    if (phase !== current) {
      phase = current
      onNight?.(phase === 'night')
    } else if (!changed) return
    timeLabels()
  }

  function tick(dt, scriptedNight) {
    scripted = !!scriptedNight
    automatic = profile.state.autoTime
    if (automatic) hour = advanceHour(hour, dt)
    const t = displayHour(hour, preview, scripted)
    updateClock(clock, t)
    // The painted sun moves fastest near the horizon. Sample that short
    // interval more often without repainting a stationary sky or a full moon.
    const step = light.day === 1 || light.night === 1 ? .018 : .001
    if (Math.abs(t - oldHour) > step || oldWeather !== profile.state.weather || phaseAt(t) !== phase) {
      lighting(t, profile.state.weather)
    }
  }
  function select(value) {
    if (scripted) return notify(tr('点灯期间暂时入夜，结束后将恢复校园时间', 'Campus time will resume when the lighthouse activity ends.'))
    hour = value
    preview = null
    profile.update({ clock: value, autoTime: false })
    tick(0, false)
  }
  time.onclick = () => select(phaseHour[next[phase]])

  // Night lights require the fully built scene. Defer them until the first simulation tick.
  lighting(phaseHour.day, profile.state.weather)
  language?.watch(timeLabels)
  return {
    tick,
    get light() { return light },
    get evening() { return phase === 'dusk' },
    get isNight() { return phase === 'night' },
    night: () => select(phaseHour.night),
    stage: () => profile.stage({ clock: hour }),
    apply() {
      if (profile.state.clock !== hour || profile.state.autoTime !== automatic) preview = null
      hour = profile.state.clock
      tick(0, scripted)
    },
    placeSun(target, aerial) {
      placeSun(sun, direction, across, up, target.x, 0, target.z, aerial ? 864 : 240)
    },
    draw(dt, camera, aerial, indoors) {
      const fade = aerial ? MathUtils.clamp(300 / Math.max(1, camera.position.y), .36, 1) : 1
      fog.density = density * fade
      night.update()
      weather.update(dt, camera, profile.state.weather, light.night, aerial, indoors)
      background.expose(scene.backgroundIntensity)
    },
  }
}
