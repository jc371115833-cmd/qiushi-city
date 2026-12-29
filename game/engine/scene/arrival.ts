/** Calibrated headings and spawn transforms. The caller owns the floor height
 * query, collision recovery and all side effects of leaving a vehicle or room. */
type Stop = readonly [string, number, number, number, number?, number?, ...unknown[]]
type Side = 'left' | 'right' | 'inside' | 'outside' | 'deck'
type View = { mode: number; yaw: number; pitch: number; distance: number; fov?: number }

export function stopView(stops: readonly Stop[], index: number, aspect: number) {
  const [name, x, z, yaw, y, pitch] = stops[index]
  const narrow = index === 0 && aspect < .85
  return {
    name, x, y, z, yaw, mode: 0, pitch: pitch ?? -.08,
    distance: narrow ? 5.3 : index === 0 ? 6.55 : 6.15, fov: narrow ? 68 : undefined,
  }
}

export function roomView(entry: { rot: number; base: number }, side: Side, current: number) {
  const bay = side === 'left' ? -1 : side === 'right' ? 1 : 0
  const exit = side === 'outside'
  return {
    u: bay * 6.4, z: exit ? 4.62 : bay ? -8.54 : -2.74, y: entry.base,
    mode: bay && current === 1 ? 1 : 0, yaw: -entry.rot,
    pitch: bay ? -.14 : -.09, distance: exit ? 4.72 : 5.3,
  }
}

export function anchorView(p: { yaw: number; deck?: boolean }): View {
  return { mode: p.deck ? 1 : 0, yaw: p.yaw, pitch: p.deck ? -.21 : -.1, distance: 5.5 }
}

export function aerialView(bounds: {
  x: number; z: number; size: number; top: number; bottom: number; left: number; right: number
}) {
  const { x, z, size, top, bottom, left, right } = bounds
  return {
    x, z, top, bottom, left, right, yaw: 0, pitch: -1.33,
    max: Math.min(1600, size * 1.07), shadow: Math.max(530, size / 2),
  }
}
