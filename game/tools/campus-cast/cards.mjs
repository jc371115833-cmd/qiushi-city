import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { startSession } from '../live.mjs'
import { designs } from './figure.mjs'

const ids = Object.keys(designs).flatMap(key => [key, key + '-mini'])
// Only issue a new public inventory for reproducible source models. The
// renderer below uses a public Vite session even on the artist's machine.
execFileSync(process.execPath, [fileURLToPath(new URL('./build.mjs', import.meta.url)), '--check'], { stdio: 'inherit' })
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const approved = {}
const models = ids.map(id => readFileSync(new URL('../../expansions/' + id + '/' + id + '.glb', import.meta.url)))
const { browser, base, close } = await startSession('yuquan')
try {
  const page = await browser.newPage()
  await page.route('**/cast-preview', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(base + 'cast-preview')
  const cards = await page.evaluate(async ids => {
    const { renderCards } = await import('/tools/campus-cast/portrait.mjs')
    const { guestFiles } = await import('/platform/identity.ts')
    const slots = ids.map(id => guestFiles.indexOf(id))
    if (slots.includes(-1)) throw Error('Register each outfit before rendering its portrait')
    return (await renderCards(ids)).map((encoded, i) => ({ encoded, slot: slots[i] }))
  }, ids)
  cards.forEach(({ encoded, slot }, i) => {
    const data = Buffer.from(encoded, 'base64')
    if (data.toString('ascii', 8, 12) !== 'WEBP') throw Error('WebP encoder required')
    writeFileSync(new URL('../../assets/character/guests/' + slot + '.webp', import.meta.url), data)
    approved[ids[i] + '.glb'] = digest(models[i])
    approved[slot + '.webp'] = digest(data)
    console.log(ids[i], data.length)
  })
  writeFileSync(new URL('./public.json', import.meta.url), JSON.stringify(approved, null, 2) + '\n')
} finally { await close() }
