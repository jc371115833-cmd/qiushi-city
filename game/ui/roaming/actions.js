import { roamingControls } from '../../engine/controls/roaming'
import { bindToolbar } from '../hud/toolbar'
import { $, notify } from './widgets.js'

/** Dialog campuses resolve touch and keyboard actions through one command table.
 * Scene-specific controls (e.g. the kayak race) opt in without replacing common keys. */
export function bindRoamingActions({
  active, keys, shortcuts, clear, mountTarget, intercept, restoreView,
  basketball, takeOff, perform, visitSide, interact, mount, recover,
  boost, spawn, photo, display, challenge, driving, horn, english = () => false,
}) {
  const hud = $('#hud')
  const apply = roamingControls({
    active, keys, shortcuts, clear, mountTarget, driving, horn,
    intercept: command => {
      if (intercept?.(command)) return true
      if (command !== 'escape') return false
      const restored = restoreView()
      const hidden = hud.classList.contains('off')
      if (hidden) hud.classList.remove('off')
      return restored || hidden
    },
    release: () => basketball.release(),
    commands: {
      jump: () => basketball.playing ? basketball.press() : takeOff(),
      boost: () => boost.activate(),
      item: () => boost.launch(),
      challenge,
      pin: () => spawn.pin(),
      recall: () => spawn.recall(),
      wave: () => perform('wave'),
      kick: () => perform('kick'),
      punch: () => perform('punch'),
      leftRoom: () => visitSide(0),
      rightRoom: () => visitSide(1),
      selfie: () => $('#selfie').click(),
      interact, mount, reset: recover,
      missions: () => $('#missionHub').click(),
      map: () => $('#map').click(),
      buildings: () => $('#buildings').click(),
      photo: () => photo.open(),
      async full() {
        try { await display.toggleFullscreen() }
        catch { notify(english() ? 'Full screen is unavailable in this browser.' : '当前浏览器不支持全屏') }
      },
      hideHud: () => hud.classList.toggle('off'),
      how: () => $('#help').click(),
    },
  })
  for (const id of ['wave', 'kick', 'punch', 'leftRoom', 'rightRoom', 'full', 'jump']) {
    $('#' + id).onclick = () => apply(id)
  }
  $('#life-tracker').onclick = () => apply('life')
  bindToolbar(hud)
  for (const action of ['perspective', 'garage', 'reset', 'character', 'weather']) {
    hud.querySelector(`[data-hud-action="${action}"]`).onclick = () => apply(action)
  }
  if (challenge) $('#challenge').onclick = () => apply('challenge')
  $('#shot').onclick = () => apply('photo')
  return apply
}
