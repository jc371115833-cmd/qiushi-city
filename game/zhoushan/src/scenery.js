import * as T from 'three'
import { asset } from './assets.js'

// Keep optional surfaces out of the required character model load. Multiple
// materials can tile the same image at different scales.
const colours = {
  sky: '#8bc4e9', dusk: '#dc916b', red_brick: '#994d37', concrete_wall_007: '#88847d',
  leafy_grass: '#669145', pavement_01: '#999794', asphalt_04: '#807d79',
}
const images = new Map()
const textures = []

function attempt(url, ms) {
  return new Promise((resolve) => {
    const image = new Image()
    const finish = (result) => {
      clearTimeout(timer)
      image.onload = image.onerror = null
      if (!result) image.removeAttribute('src')
      resolve(result)
    }
    const timer = setTimeout(() => finish(null), ms)
    image.onload = () => finish(image)
    image.onerror = () => finish(null)
    image.src = url
  })
}

async function surface(name) {
  const url = asset('textures/' + name + '.jpg')
  const image = (await attempt(url, 12000)) || (await attempt(url, 6000))
  if (image) return image
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 32
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('无法为校园画面分配内存')
  ctx.fillStyle = colours[name]
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  return canvas
}

export function sceneryTexture(name) {
  if (!images.has(name)) images.set(name, surface(name))
  const map = new T.Texture()
  map.colorSpace = T.SRGBColorSpace
  textures.push(images.get(name).then((image) => {
    map.image = image
    map.needsUpdate = true
  }))
  return map
}

export const sceneryReady = () => Promise.all(textures)
