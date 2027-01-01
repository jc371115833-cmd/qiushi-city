import * as T from 'three'
import { canvasMap, random } from '../../../engine/scene/kit.js'
import { sceneryImage } from '../../../engine/scene/scenery.js'

export function tile(texture) {
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.anisotropy = 4
  return texture
}

// Use the mean colour and roughness of the corresponding local JPGs. These
// remain valid in sun, rain and moonlight even when the server sends no image.
const surfaces = [
  ['Asphalt015', 113, 114, 115, 134],
  ['PavingStones036', 145, 148, 128, 150],
  ['Concrete031', 99, 96, 91, 177],
]
function baseMap([name, r, g, b]) {
  const rand = random(3259)
  const map = tile(canvasMap(128, 128, (ctx, w, h) => {
    const pixels = ctx.createImageData(w, h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const joint = name === 'PavingStones036' && (y % 16 === 0 || (x + 16 * Math.floor(y / 16)) % 32 === 0)
      const shade = joint ? -33 : (rand() + rand() - 1) * 21
      const i = (y * w + x) * 4
      pixels.data[i] = r + shade
      pixels.data[i + 1] = g + shade
      pixels.data[i + 2] = b + shade
      pixels.data[i + 3] = 255
    }
    ctx.putImageData(pixels, 0, 0)
  }))
  map.colorSpace = T.SRGBColorSpace
  return map
}

function flat(rgb) {
  return tile(canvasMap(2, 2, g => {
    g.fillStyle = 'rgb(' + rgb.join(',') + ')'
    g.fillRect(0, 0, 2, 2)
  }))
}

export function pavements(url, high, connection, load = sceneryImage) {
  const details = []
  async function replace(map, src, retry) {
    if (!src) return false
    const image = await load(src, 12000, retry)
    if (!image) return false
    // Keep texture identity. The hand-painted granite shares concrete's
    // relief maps and no shader variant needs to be compiled on arrival.
    // Release immutable GPU storage before changing texture dimensions.
    map.dispose()
    map.image = image
    map.needsUpdate = true
    return true
  }
  const colours = []
  const [road, paving, concrete] = surfaces.map(surface => {
    const [name,,,, rough] = surface
    const map = baseMap(surface)
    const normalMap = flat([128, 128, 255]), roughnessMap = flat([rough, rough, rough])
    normalMap.colorSpace = roughnessMap.colorSpace = T.NoColorSpace
    colours.push(replace(map, url(name, 'Color'), 6000).then(loaded => {
      if (!loaded) return
      details.push(() => replace(normalMap, url(name, 'NormalDX'), 0),
        () => replace(roughnessMap, url(name, 'Roughness'), 0))
    }))
    return new T.MeshStandardMaterial({
      map, normalMap, roughnessMap, normalScale: new T.Vector2(.82, -.82), side: T.DoubleSide,
    })
  })
  // Detail downloads start after the first rendered frame and the colours.
  // On standard touch screens keep the local surface normals and roughness.
  // The bridge and plaza still share concrete's maps when high quality loads.
  async function refine({ mobile = false } = {}) {
    await Promise.all(colours)
    if (mobile && !high) {
      details.length = 0
      return
    }
    const parallel = high ? 3 : 2
    while (details.length) {
      if (connection?.saveData || ['slow-2g', '2g'].includes(connection?.effectiveType)) return
      await Promise.all(details.splice(0, parallel).map(next => next()))
    }
  }
  return { road, paving, concrete, refine }
}
