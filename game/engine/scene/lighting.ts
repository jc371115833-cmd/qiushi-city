import { Color, type DirectionalLight, type HemisphereLight } from 'three'
import type { daylight, Weather } from '../daylight'

type Sunlight = ReturnType<typeof daylight>
const palette = (...hex: number[]) => hex.map(value => new Color(value))
const direct = palette(0xffefd4, 0xffaa62, 0x99c2ff)
const diffuse = palette(0xe1efff, 0xd8daf8, 0x94aeeb)
const ground = palette(0xc1b6a9, 0xbb8a78, 0x82789d)
const horizon = palette(0xc5dfee, 0xf1bb95, 0x304467)
const [warm, rain, mist, clouds, amber, haze] = palette(0xd3ae81, 0xa8becb, 0xe8eee8, 0x9eb6c1, 0xffc88c, 0xf8deba)

export function mixSky(color: Color, [day, dusk, night]: Color[], light: Sunlight) {
  return color.copy(day).lerp(dusk, light.dusk / (light.day + light.dusk || 1)).lerp(night, light.night)
}

// One outdoor exposure and colour response. Map bearings, indoor lighting,
// fog density and shadow extents still depend on the local terrain and art.
export function lightCampus(sun: DirectionalLight, ambient: HemisphereLight, fog: Color,
  light: Sunlight, weather: Weather, high: boolean) {
  const { day, dusk, night, cover, autumn } = light
  const clear = high ? (1 - night) * (1 - cover) : 0
  sun.intensity = (2.61 * day + 2.32 * dusk + .82 * night) * light.direct * (1 + .073 * clear)
  ambient.intensity = (1.58 * day + 1.34 * dusk + 1.03 * night) * light.diffuse * (1 - .04 * clear)
  mixSky(sun.color, direct, light).lerp(amber, .37 * autumn)
  mixSky(ambient.color, diffuse, light)
  mixSky(ambient.groundColor, ground, light).lerp(clouds, cover * (1 - night)).lerp(warm, .23 * clear)
  mixSky(fog, horizon, light).lerp(weather === 'rain' ? rain : mist, light.haze).lerp(haze, .36 * autumn)
}
