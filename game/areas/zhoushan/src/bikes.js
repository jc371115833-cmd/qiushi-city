import { cycleShelters } from './campusDetails.js'
import { local } from '../../../engine/scene/kit.js'
import { driving } from './traffic.js'
import { createBikes as createFleet } from '../../../gameplay/roaming/bikes.js'

export function createBikes(scene, kit, data, surfaceHeight) {
  function height(x, z, altitude) {
    let h = surfaceHeight(x, z, altitude)
    for (const [cx, cz] of cycleShelters)
      if (Math.abs(x - cx) < 4.22 && Math.abs(z - cz) < 1.66) h = Math.max(h, 0.073)
    return h
  }
  const bays = [['南门 · 明黄单车', 4.05, 315, Math.PI, 0xf3b21a]]
  for (const [x, z, rot, name] of cycleShelters) {
    const [px, pz] = local(x, z, rot, 2.94, 0.04)
    bays.push([name + ' · 青蓝单车', px, pz, rot, 0x13acba])
  }
  return createFleet(scene, kit, data, height, bays, driving)
}
