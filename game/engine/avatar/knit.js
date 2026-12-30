import { BufferAttribute, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, Vector2 } from 'three'

// Stable cutting coordinates in metres: print, folds and knit all deform
// together. Leave non-fabric parts of the shared mesh on a neutral texel.
export function weaveUV(position, labels, parts) {
  const uv = new BufferAttribute(new Float32Array(position.count * 2), 2)
  for (let i = 0; i < position.count; i++) {
    const piece = labels[i]
    if (piece !== parts.sweater && piece !== parts.trousers && piece !== parts.hood) continue
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    uv.setXY(i, (x + .58 * z) * 8, (y + .23 * z) * 8)
  }
  return uv
}

// Periodic cotton jersey with shallow vertical ribs and alternating loops.
// Lower mip levels blend the fine weave into a uniform surface at a distance.
function jersey() {
  const size = 128, data = new Uint8Array(size * size * 4)
  let seed = 1822
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x * Math.PI / 2, v = y * Math.PI / 2
    const i = (y * size + x) * 4
    const groove = Math.sin(u + .7 * Math.cos(v))
    const loop = Math.cos(v + .8 * Math.sin(u))
    data[i] = 128 + 32 * groove + 19 * random()
    data[i + 1] = 128 + 19 * loop + 20 * random()
    data[i + 2] = 251
    data[i + 3] = 128 + 41 * groove + 37 * loop + 84 * random()
  }
  for (const x of [0, 127]) for (const y of [0, 127]) data.set([128, 128, 255, 128], (y * size + x) * 4)
  const tile = new DataTexture(data, size, size)
  tile.wrapS = tile.wrapT = RepeatWrapping
  tile.channel = 1
  tile.magFilter = LinearFilter
  tile.minFilter = LinearMipmapLinearFilter
  tile.generateMipmaps = true
  tile.needsUpdate = true
  return tile
}

let yarn
export function knit(material) {
  material.normalMap = yarn ??= jersey()
  material.normalScale = new Vector2(.43, .43)
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float stitch = texture2D(normalMap,vNormalMapUv).a-.502;
      diffuseColor.rgb *= 1.+.31*stitch;
    `)
  }
}
