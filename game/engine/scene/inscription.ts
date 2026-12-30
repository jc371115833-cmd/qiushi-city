import letters from '../../assets/fonts/inscription.json' with { type: 'json' }

// The stone relief and painted inscriptions share a centre and scale
// per glyph. Expose the paths without touching canvas or DOM on import.
export const inscription = letters.map(({ d, bounds: [x0, y0, x1, y1] }) => ({
  d, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, span: Math.max(x1 - x0, y1 - y0),
}))

// The four Ma Shan Zheng outlines are in font coordinates. Paint with the
// current fill and shadow so each building can choose its own finish.
export function drawInscription(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, step: number) {
  inscription.forEach(({ d, cx, cy, span }, index) => {
    const scale = size / span
    ctx.save()
    ctx.translate(x + index * step, y)
    ctx.scale(scale, -scale)
    ctx.translate(-cx, -cy)
    ctx.fill(new Path2D(d))
    ctx.restore()
  })
}
