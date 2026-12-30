import { indoorPlayer } from './render'

export function floorPlan(canvas, { e, x, z }, heading, deck, programs, exit = '出口') {
  const g = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height
  const width = e.half,
    depth = e.hall || e.passage || width < 10 ? e.d : 15.25
  const scale = Math.min((w - 86) / (width * 2), (h - 86) / depth, (w - 50) / Math.hypot(width * 2, depth))
  const roomPrograms = programs[e.kind]
  // Inscribe the room in the circular radar, including the exit label.
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.fillStyle = '#163148'
  g.fillRect(0, 0, w, h)
  g.save()
  g.translate(w / 2, h / 2 + (depth * scale) / 2)
  g.scale(scale, scale)
  g.fillStyle = '#d4e6e2'
  g.fillRect(-width, -depth, 2 * width, depth)
  g.fillStyle = '#43d0ac'
  g.fillRect(-1.24, -0.22, 2.48, 0.46)
  g.font = 'bold ' + 18 / scale + 'px Microsoft YaHei'
  g.textAlign = 'center'
  if (e.hall) {
    g.fillStyle = '#4598b3'
    if (e.kind === 'round') {
      g.beginPath()
      g.arc(0, -depth / 2, 22.5, 0, 2 * Math.PI)
      g.fill()
    } else if (e.kind === 'coastal') {
      g.fillRect(-37.5, -19, 75, 2)
      g.fillRect(-28.5, -8.5, 25, 1)
      for (const a of [15, 23]) {
        g.beginPath()
        g.arc(a, -8.7, 1.85, 0, 2 * Math.PI)
        g.fill()
      }
    } else g.fillRect(-25, -depth / 2 - 7.5, 50, 15)
    g.fillStyle = e.kind === 'coastal' ? '#244864' : 'white'
    g.font = 'bold ' + 26 / scale + 'px Microsoft YaHei'
    g.fillText(roomPrograms[0], 0, -depth / 2 + 1, 2 * width - 6)
  } else if (width > 10) {
    for (const s of [-1, 1]) {
      g.fillStyle = '#72acb4'
      g.fillRect(s * 6.4 - 4, -15, 8, 10)
      g.fillStyle = '#e2f0eb'
      g.fillRect(s * 6.4 - 1.18, -5.25, 2.36, 0.47)
      if (depth > 15.25) {
        g.fillStyle = '#284457'
        g.fillRect(s * 6.4 - 4.19, -depth, 8.38, depth - 15)
      }
      g.fillStyle = '#102f41'
      const code = roomPrograms.codes?.[+(s > 0)]
      if (code) {
        // Numbered doors can be read even on the smallest circular radar.
        // Centre each code until the player is close, then give the arrow
        // room on the opposite side without moving the other room's code.
        const center = -10, gap = 3.35
        let y = center
        if (s * x > 1 && Math.abs(z - center) < gap) y = z < center ? z + gap : z - gap
        g.save()
        g.font = 'bold ' + 58 / scale + 'px Arial, sans-serif'
        g.textBaseline = 'middle'
        g.fillText(code, s * 6.4, y, 7.1)
        g.restore()
      } else g.fillText(roomPrograms[+(s > 0)], s * 6.4, -9.5, 7.55)
    }
  } else {
    g.fillStyle = '#184459'
    g.fillText(roomPrograms[deck ? 1 : 0], 0, -depth + 0.94)
  }
  g.fillStyle = '#fff'
  if (roomPrograms.codes) {
    g.font = 'bold ' + 49 / scale + 'px Arial, Microsoft YaHei, sans-serif'
    g.textBaseline = 'middle'
    g.fillText(exit, 0, 48 / scale, 8.5)
  } else g.fillText(exit, 0, 21 / scale)
  g.translate(x, z)
  g.scale(w / (190 * scale), h / (190 * scale))
  // pointAt rotates local coordinates by -rot. Transform camera heading
  // back into the fixed floor plan without flipping the entrance axis.
  indoorPlayer(g, 0, 0, heading + e.rot)
  g.restore()
}
