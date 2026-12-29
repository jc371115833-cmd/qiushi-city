import { $, notify } from './widgets.js'

// One simulation clock for island and notebook maps. Do not advance physics,
// challenges or analytics behind a native dialog or on a suspended page.
export function runScene({
  name, clock, hud, canvas, loading, stats, spawn, pos, sample, render, clearInput,
  update, drawMap, nearbyStop, stopped, entered, cinematic, shutter, ready, english = () => false,
}) {
  const clamp = (dt, min, max) => Math.min(max, Math.max(min, dt))
  let previous = performance.now(),
    tick = 0,
    elapsed = 0
  document.addEventListener('visibilitychange', () => {
    previous = performance.now()
    clock.reset()
    if (document.hidden) stats?.update(previous, false)
    clearInput()
  })
  // Resizing clears a WebGL canvas. Repaint the scene under a paused menu
  // without advancing the player, tasks, world clock or playtime.
  const start = $('#start')
  let redraw = false, covering = false
  window.addEventListener('resize', () => { redraw = true })
  function frame(now) {
    if (stopped()) return
    const delta = (now - previous) / 1000
    const dt = clamp(delta, 0.001, 0.1)
    previous = now
    const paused = document.hidden || !!document.querySelector('dialog[open]')
    if (entered() && stats) {
      stats.update(now, !paused)
      if (!paused && tick % 10 === 0) {
        const stop = nearbyStop(pos.x, pos.z)
        if (stop !== -1) stats.place(stop)
      }
    }
    if (paused) {
      clock.reset()
      clearInput()
      const title = start.open && start.hasAttribute('data-cover')
      if (!document.hidden && start.open && (redraw || title && !covering)) {
        render()
        redraw = false
      }
      covering = title
      if (!document.hidden && start.open && !title) spawn.draw(dt)
      if (!document.hidden && $('#atlas').open) drawMap()
      requestAnimationFrame(frame)
      return
    }
    covering = false
    if (!hud.inert) sample(now, delta)
    const steps = clock.advance(delta, (step) => {
      elapsed += step
      update(step, elapsed, !hud.inert && !cinematic())
      return !document.querySelector('dialog[open]')
    })
    const photo = shutter()
    if (!steps && !photo) {
      requestAnimationFrame(frame)
      return
    }
    render()
    redraw = false
    if (photo) {
      const a = document.createElement('a')
      a.download = (english?.() ? 'ZJU-' : '浙大' + name + '-') + $('#place').textContent + '.png'
      a.href = canvas.toDataURL('image/png')
      a.click()
      notify(english?.() ? 'Campus photo saved' : '已保存校园照片')
    }
    if (++tick === 2) {
      if (document.documentElement.classList.contains('failed')) return
      window.dispatchEvent(new Event('campus-ready'))
      loading.querySelector('b').style.width = '100%'
      loading.classList.add('done')
      canvas.inert = hud.inert = false
      ready()
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
