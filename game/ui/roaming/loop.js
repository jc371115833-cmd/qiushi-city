import { createJumpFrame } from './jumpFrame.js'
import { $ } from './widgets.js'

// The common loop owns RAF, the fixed step, visibility changes and playtime.
// An open dialog can still need a map, a title redraw or an animated preview.
export function runScene({
  loop, session, hud, canvas, loading, stats, spawn, pos, sample, render: draw, clearInput,
  flight, leap, walker, camera, update: advance, drawMap, nearbyStop, cinematic, photo, ready,
}) {
  const jumpFrame = createJumpFrame(walker, leap, camera)
  const start = $('#start')
  const atlas = $('#atlas')
  let redraw = false, covering = false, tick = 0
  window.addEventListener('resize', () => { redraw = true })
  loop.start({
    stats,
    clear: clearInput,
    playing: () => !photo.active && !document.querySelector('dialog[open]'),
    active: playing => playing && session.playing(),
    suspend: session.suspend,
    restore: session.restore,
    resume() { redraw = true },
    failure() {
      photo.close()
      session.suspend()
    },
    before({ playing, stamp, delta }) {
      if (playing && !hud.inert) sample(stamp, delta)
    },
    update(step, elapsed) {
      jumpFrame.capture()
      advance(step, elapsed, !hud.inert && !cinematic())
    },
    render({ playing, dt }, steps) {
      if (!playing) {
        jumpFrame.reset()
        const title = start.open && start.hasAttribute('data-cover')
        if (photo.active) photo.frame(draw, redraw, dt)
        else if (redraw || (title && !covering)) draw()
        redraw = false
        covering = title
        if (start.open && !title) spawn.draw(dt)
        if (atlas.open) drawMap()
        return
      }
      covering = false
      const armor = flight.current
      if (armor?.renderingAir) armor.renderAir(loop, dt, draw)
      else if (jumpFrame.active) jumpFrame.draw(loop.alpha, draw)
      else if (steps || redraw) draw()
      else return
      redraw = false
      if (!steps) return
      if (session.playing() && stats && tick % 10 === 0) {
        const stop = nearbyStop(pos.x, pos.z, pos.y)
        if (stop !== -1) stats.place(stop)
      }
      if (++tick !== 2) return
      if (document.documentElement.classList.contains('failed')) return loop.stop()
      window.dispatchEvent(new Event('campus-ready'))
      loading.querySelector('b').style.width = '100%'
      loading.classList.add('done')
      canvas.inert = hud.inert = false
      ready()
    },
  })
}
