import * as T from 'three'

// Only the island has a walkable lantern deck. All positions are in the
// tower's local coordinates; a saved deck anchor must still be inside the rail.
export function createLookout(tower, lighthouse) {
  const height = tower.base + 24.54
  const valid = p => Math.hypot(p.x - tower.x, p.z - tower.z + 4) < 3.6
  function move(pos, dx, dz) {
    const lx = pos.x + dx - tower.x,
      lz = pos.z + dz - tower.z + 4
    const radius = Math.hypot(lx, lz)
    if (radius < .001) {
      pos.x = tower.x + 1.61
      pos.z = tower.z - 4
      return
    }
    const scale = T.MathUtils.clamp(radius, 1.61, 3.45) / radius
    pos.x = tower.x + lx * scale
    pos.z = tower.z - 4 + lz * scale
  }
  function cameraLength(pos, s, c, pitch) {
    // Stay in the gap between the lantern shaft and the outside railing.
    let len = 2.6
    const x = pos.x - tower.x,
      z = pos.z - tower.z + 4
    for (let t = 0.1; t <= 2.6; t += 0.1) {
      const r = Math.hypot(x - s * t * Math.cos(pitch), z + c * t * Math.cos(pitch))
      if (r < 1.44 || r > 3.69) {
        len = t - 0.1
        break
      }
    }
    return len
  }

  function bind({ $, notify, hud, endPortrait, clearInput, visit, missions, day }) {
    let vista = null
    const skipVista = $('#skipVista')
    function endVista() {
      vista = null
      hud.classList.remove('vista')
      skipVista.hidden = true
    }
    function showTower() {
      endPortrait()
      clearInput()
      vista = { time: 0, still: matchMedia('(prefers-reduced-motion: reduce)').matches }
      hud.classList.add('vista')
      skipVista.hidden = false
    }
    skipVista.onclick = endVista
    $('#towerView').onclick = showTower
    $('#descend').onclick = () => visit(tower, 'inside')
    function deckAction() {
      if (lighthouse.lit || (missions.beaconActive && !missions.beaconReady)) return '返回塔内'
      return day.isNight ? '点亮灯塔' : '切换夜间'
    }
    function useDeck() {
      const label = deckAction()
      if (label === '返回塔内') return visit(tower, 'inside')
      if (label === '切换夜间') return day.night()
      if (missions.beaconActive) {
        if (!missions.ignite()) return
      } else {
        lighthouse.setBeacon(true)
        notify('启真塔已点亮')
      }
      showTower()
    }
    function showAction(action, deck, label) {
      action.classList.toggle('lightAction', label === '点亮灯塔')
      $('#descend').hidden = !deck || label === '返回塔内'
      $('#towerView').hidden = !deck || label !== '返回塔内'
    }
    function update(dt, camera) {
      if (vista) {
        vista.time += dt
        const t = vista.still ? .65 : T.MathUtils.smoothstep(vista.time, 0, 6)
        lighthouse.view(camera, t)
        if (vista.time > 6) endVista()
      }
      lighthouse.update(dt, camera)
    }
    return {
      get cinematic() { return !!vista },
      get night() { return missions.beaconActive || missions.glowActive || !!vista },
      interrupt(command) {
        if (!vista || command === 'photo') return false
        endVista()
        return true
      },
      enter: () => visit(tower, 'deck'),
      use: useDeck, label: deckAction, showAction, update, end: endVista,
    }
  }
  return { entry: tower, height, valid, move, cameraLength, bind }
}
