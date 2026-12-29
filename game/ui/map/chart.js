// Only offset the controls. The surveyed arrival remains unchanged.
export function separatePins(layer) {
  new ResizeObserver(() => {
    const size = layer.clientWidth
    if (!size || layer.hidden) return
    const pins = Array.from(layer.querySelectorAll('button:not([hidden])'), (el) => ({
      el,
      x: (parseFloat(el.style.left) * size) / 100,
      z: (parseFloat(el.style.top) * size) / 100,
      r: el.offsetWidth / 2,
      dx: 0,
      dz: 0,
    }))
    for (let pass = 0; pass < 12; pass++) {
      for (let i = 0; i < pins.length; i++) {
        const a = pins[i]
        for (const b of pins.slice(i + 1)) {
          const u = a.x + a.dx - b.x - b.dx,
            v = a.z + a.dz - b.z - b.dz
          const length = Math.hypot(u, v)
          const overlap = a.r + b.r + 1 - length
          if (overlap <= 0) continue
          const x = ((length ? u / length : 1) * overlap) / 2
          const z = ((length ? v / length : 0) * overlap) / 2
          a.dx += x
          a.dz += z
          b.dx -= x
          b.dz -= z
        }
        a.dx = Math.min(size - a.r - a.x, Math.max(a.r - a.x, a.dx))
        a.dz = Math.min(size - a.r - a.z, Math.max(a.r - a.z, a.dz))
      }
    }
    for (const { el, dx, dz } of pins) el.style.translate = dx + 'px ' + dz + 'px'
  }).observe(layer)
}
