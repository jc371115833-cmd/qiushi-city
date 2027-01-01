import { drawingContext } from '../../../platform/drawing.ts'

// A local keepsake. The glowing line is the actual path of this boat, not
// a generic medal or a screenshot of the player's name and game HUD.
function drawCard(c, run) {
  const ink = '#eafcff', ice = '#68ffeb', muted = '#9ac7dc'
  const text = (value, x, y, size, color, width = 900) => {
    c.fillStyle = color
    c.font = 'bold ' + size + 'px "Microsoft YaHei","PingFang SC",system-ui,sans-serif'
    c.fillText(value, x, y, width)
  }
  const dot = (x,y,r,color) => {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }
  const sky = c.createLinearGradient(0, 0, 350, 1350)
  sky.addColorStop(0, '#061734')
  sky.addColorStop(.54, '#113764')
  sky.addColorStop(1, '#03162f')
  c.fillStyle = sky
  c.fillRect(0, 0, 1080, 1350)
  for (let i=1; i<410; i++)
    dot((Math.sin(i*635) + 1)*540, (i*.618034%1)*1200, i%4*.53, i%5 ? '#cdfaff72' : ice)
  const moon = c.createRadialGradient(864, 178, 43, 864, 178, 248)
  moon.addColorStop(0, '#51f2ff77')
  moon.addColorStop(1, '#34b2ff00')
  dot(864,178,248,moon)
  dot(864,178,62,'#fff8db')
  // Wave crests move apart toward the bottom of the print.
  c.lineCap = c.lineJoin = 'round'
  for (let i = 0; i < 35; i++) {
    c.beginPath()
    for (let x = 0; x <= 1080; x += 6)
      c.lineTo(x, 794 + i*i*.4 - .07*x + (10 + i*.65) * Math.sin(x*.008 + i*.34))
    c.strokeStyle = i%7 === 0 ? '#68ffee53' : '#41bafb31'
    c.lineWidth = i%7 === 0 ? 3 : 1.5
    c.stroke()
  }
  text('GTA：求是之城    /    舟山校区', 74, 99, 30, muted)
  text('蓝眼泪', 68, 256, 124, ink)
  text('追光 30 秒     ·     皮划艇夜航', 76, 330, 36, ice)
  text(String(run.score), 66, 570, 182, '#ffdf69', 388)
  text('本局得分', 80, 632, 36, ink)
  text('穿过光圈', 80, 926, 30, muted)
  text(run.next + ' / ' + run.gates.length, 80, 1002, 56, ink)
  text('最高连击', 332, 926, 30, muted)
  text('× ' + run.peak, 332, 1002, 56, ink)

  const points = run.track.concat(run.gates.map(g => [g.x, g.z]))
  const xs = points.map(([x]) => x), zs = points.map(([,z]) => z)
  const left = Math.min(...xs), top = Math.min(...zs)
  const dx = Math.max(...xs) - left, dz = Math.max(...zs) - top
  const scale = Math.min(390 / dx, 662 / dz)
  const X = x => 775 + (x - left - dx/2) * scale
  const Y = z => 706 + (z - top - dz/2) * scale
  c.setLineDash([4,10])
  c.strokeStyle = '#b4effc99'
  c.lineWidth = 3
  c.beginPath()
  for (const g of run.gates) c.lineTo(X(g.x), Y(g.z))
  c.stroke()
  c.setLineDash([])
  c.beginPath()
  for (const [x,z] of run.track) c.lineTo(X(x), Y(z))
  c.shadowBlur = 24
  c.shadowColor = '#00bfff'
  for (const [width,color] of [[19,'#007cff80'],[9,'#15e6fe'],[3,'#f3ffff']]) {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  run.gates.forEach((g,i) => {
    dot(X(g.x),Y(g.z),12,i < run.next ? ice : '#6998bb')
    dot(X(g.x),Y(g.z),6,'#133865')
  })
  const [x,z] = run.track.at(-1)
  dot(X(x),Y(z),12,'#ffdd62')
  c.shadowBlur = 0
  text('本局航迹  /  ' + run.elapsed.toFixed(1) + ' 秒', 639, 1110, 27, ice, 340)
  c.fillStyle = '#71cce04f'
  c.fillRect(76,1167,928,2)
  text('你能在 30 秒内点亮整条航线吗？', 76, 1242, 39, ink)
  text('进入舟山校区，打开「舟山委托」选择「蓝眼泪」', 76, 1301, 30, muted)
}

export function saveGlowCard(run) {
  const c = drawingContext(1080, 1350)
  try {
    drawCard(c, run)
    const link = document.createElement('a')
    link.href = c.canvas.toDataURL('image/png')
    if (!link.href.startsWith('data:image/png;')) throw new Error('Card export unavailable')
    link.download = '求是之城-舟山追光-' + run.score + '分.png'
    link.click()
  } finally {
    c.canvas.width = c.canvas.height = 0
  }
}
