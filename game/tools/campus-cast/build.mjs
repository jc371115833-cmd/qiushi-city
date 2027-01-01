// Run from game/ with Node. Rebuilds the optional outfits only. No source
// texture, third-party rig, Blender installation or network is required.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { designs, figure } from './figure.mjs'
import { surface } from './geometry.mjs'
import { sculptFace } from './face.mjs'
import { hairstyle } from './hair.mjs'
import { limbs } from './limbs.mjs'
import { outfit } from './outfits.mjs'
import { encodeModel } from './glb.mjs'

const check = process.argv.includes('--check')
const preview = process.argv.includes('--preview')
assert.ok(!(check && preview), 'Choose either --check or --preview')
for (const key of Object.keys(designs)) for (const mini of [false, true]) {
  const id = key + (mini ? '-mini' : '')
  const f = figure(key, mini), body = surface(), eyes = surface()
  sculptFace(body, eyes, f)
  hairstyle(body, f)
  outfit(body, f)
  limbs(body, f)
  const parts = { body: body.finish(), eyes: eyes.finish() }
  const model = encodeModel(id, f.rig, parts)
  const folder = new URL(preview ? '../../artifacts/campus-cast/' : '../../expansions/' + id + '/', import.meta.url)
  const file = new URL(id + '.glb', folder)
  if (check) assert.ok(readFileSync(file).equals(model), 'Rebuild ' + id)
  else {
    mkdirSync(folder, { recursive: true })
    writeFileSync(file, model)
  }
  const triangles = Object.values(parts).reduce((sum, part) => sum + part.geo.index.count / 3, 0)
  console.log(id, triangles, 'triangles,', model.length, 'bytes')
}
