import * as T from 'three'
import { drawingContext } from '../../platform/drawing.ts'
import { asset } from '../../assets/catalog.js'

// Keep optional surfaces out of the required character model load. Multiple
// materials can tile the same image at different scales.
const colours = {
  sky: ['#2266b0', '#dfedf6'], dusk: ['#504a75', '#ffbf88'], red_brick: '#994d37', concrete_wall_007: '#88847d',
  leafy_grass: '#669145', pavement_01: '#999794', asphalt_04: '#807d79',
}

function attempt(url, ms) {
  return new Promise((resolve) => {
    let image
    try { image = new Image() } catch { resolve(null); return }
    const finish = (result) => {
      clearTimeout(timer)
      image.onload = image.onerror = null
      if (!result) {
        try { image.removeAttribute('src') } catch { /* restricted image access */ }
      }
      resolve(result)
    }
    const timer = setTimeout(() => finish(null), ms)
    image.onload = () => finish(image)
    image.onerror = () => finish(null)
    try {
      if (/^https?:/i.test(url)) image.crossOrigin = 'anonymous'
      image.src = url
    } catch { finish(null) }
  })
}

// Optional campus maps use their own image lifetime. Never leave an image
// pending on the shared loading manager after switching to a local fallback.
export async function sceneryImage(url, first = 12000, retry = 6000) {
  const image = await attempt(url, first)
  if (image || !retry) return image
  return attempt(url, retry)
}

function preview(colour) {
  const ctx = drawingContext(64, 32)
  if (Array.isArray(colour)) {
    const gradient = ctx.createLinearGradient(0, 0, 0, 16)
    gradient.addColorStop(0, colour[0])
    gradient.addColorStop(1, colour[1])
    ctx.fillStyle = gradient
  } else ctx.fillStyle = colour
  ctx.fillRect(0, 0, 64, 32)
  return ctx.canvas
}

// Start one request per image while the scene is being assembled. Leave the
// caller a short grace period at the first frame, never a network deadline.
// Only unfinished images require a local canvas. Tiling stays per material.
export function sceneryBatch(load = sceneryImage) {
  const images = new Map(), pending = new Map()
  async function request(url, first, retry) {
    try { return await load(url, first, url.startsWith('data:') ? 0 : retry) }
    catch { return null }
  }
  function texture(url, colour, first = 12000, retry = 6000) {
    if (!images.has(url)) {
      const image = request(url, first, retry)
      images.set(url, { image, colour })
    }
    const source = images.get(url)
    const map = new T.Texture()
    map.colorSpace = T.SRGBColorSpace
    const task = source.image.then(image => {
      if (!image) return
      // WebGL2 immutable storage and Three's environment cube maps both
      // depend on image dimensions. Release the preview before replacing it.
      if (map.image) map.dispose()
      map.image = image
      map.needsUpdate = true
      pending.delete(map)
    })
    pending.set(map, { source, task })
    return map
  }
  async function ready(grace = 240) {
    if (!pending.size) return
    let timer
    try {
      await Promise.race([
        Promise.all(Array.from(pending.values(), row => row.task)),
        new Promise(resolve => { timer = setTimeout(resolve, grace) }),
      ])
    } finally {
      clearTimeout(timer)
    }
    for (const [map, { source }] of pending) {
      map.image = source.preview ??= preview(source.colour)
      map.needsUpdate = true
    }
    pending.clear()
  }
  return { texture, ready }
}

const campus = sceneryBatch()
export function sceneryTexture(name) {
  return campus.texture(asset('textures/' + name + '.jpg'), colours[name])
}
export const sceneryReady = campus.ready
