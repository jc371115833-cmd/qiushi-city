import { archCentres } from './bridge.js'

// Order matches the existing best scores, while arch indices run north
// to south. The lamp hangs on one face only. Looking west reverses the dial.
export const verses = [
  { place: '启尔桥', clue: '西岸，桥心正中一孔', center: 7, bank: -1, color: 0xffb143 },
  { place: '钟楼', clue: '东岸，从北端数第三孔', center: 2, bank: 1, color: 0xff7968 },
  { place: '惟学书院', clue: '西岸，从南端数第三孔', center: 12, bank: -1, color: 0x54e4cb },
]
export const owner = archCentres.map((_, i) => verses.findIndex((v) => Math.abs(i - v.center) <= 2))
export const archCount = archCentres.length
export const duration = 12
export const rippleTime = 1.85
const clip = (value, max) => Math.max(0, Math.min(max, value))
const smooth = (t) => t * t * (3 - 2 * t)
const reverse = (bank, i) => bank === 1 ? archCount - 1 - i : i

// A rehearsal is independent of the saved game. Leaving early never
// extinguishes a solved lamp, awards points or moves the actual visitor.
export class Festival {
  constructor(still = false) {
    this.still = still
    this.phase = 'off'
    this.step = 0
    this.bank = -1
    this.cursor = 4
    this.time = 0
    this.paused = false
    this.aim = this.cursor
  }
  get active() { return this.phase !== 'off' }
  get cue() { return verses[this.step] }
  get aligned() { return this.phase === 'aim' && this.bank === this.cue.bank && this.cursor === this.cue.center }
  get slot() { return reverse(this.bank, this.cursor) }
  get progress() { return this.phase === 'pan' ? this.time / duration : this.step / verses.length }

  begin(best) {
    if (!Array.isArray(best) || best.length !== verses.length || !verses.every((_, i) => best[i] > 0)) return false
    this.phase = 'aim'
    this.step = this.time = 0
    this.bank = -1
    this.cursor = this.aim = 4
    this.paused = false
    return true
  }
  end() { this.phase = 'off' }

  switchBank() {
    if (this.phase === 'aim' || this.phase === 'pan') this.bank *= -1
  }

  select(value) {
    if (!Number.isFinite(value)) return
    if (this.phase === 'pan') {
      this.time = clip(value, duration)
      this.paused = true
    } else if (this.phase === 'aim') {
      this.cursor = reverse(this.bank, clip(Math.round(value), archCount - 1))
      if (this.still) this.aim = this.cursor
    }
  }
  shift(direction) {
    this.select(this.phase === 'pan' ? this.time + direction * 0.5 : this.slot + direction)
  }

  hint() {
    if (this.phase !== 'aim') return ''
    if (this.bank !== this.cue.bank) return '灯在另一面，先换到' + (this.cue.bank < 0 ? '西岸' : '东岸')
    if (this.aligned) return '荷灯已对准拱顶的倒影，放灯吧'
    const delta = reverse(this.bank, this.cue.center) - this.slot
    return '向' + (delta > 0 ? '右' : '左') + '移 ' + Math.abs(delta) + ' 孔，对准亮弧'
  }

  panorama() {
    if (!this.active) return
    this.phase = 'pan'
    this.step = verses.length
    this.bank = -1
    this.time = this.still ? duration * 0.75 : 0
    this.paused = this.still
  }
  action() {
    if (this.phase === 'pan') {
      if (this.time >= duration) { this.time = 0; this.paused = false }
      else this.paused = !this.paused
    } else if (this.phase === 'wave') {
      if (++this.step === verses.length) this.panorama()
      else { this.phase = 'aim'; this.time = 0 }
    } else if (this.aligned) {
      // A quick key sequence may finish before the panning eye catches up.
      this.aim = this.cursor
      this.phase = 'wave'
      this.time = 0
      if (this.still) this.action()
    }
  }

  advance(dt) {
    if (!this.active || !Number.isFinite(dt) || dt <= 0) return
    if (this.phase !== 'pan') this.aim += (this.cursor - this.aim) * (1 - Math.exp(-dt * 8.5))
    if (this.phase === 'wave') {
      this.time += dt
      if (this.time >= rippleTime) this.action()
    } else if (this.phase === 'pan' && !this.paused) {
      this.time = Math.min(duration, this.time + dt)
      if (this.time >= duration) this.paused = true
    }
  }
}

// The camera never flies through the deck. Changing bank is a cut, sliding
// between spans keeps the eye above water on the same side of the bridge.
export function viewOf(show, aspect) {
  if (show.phase === 'pan') {
    const t = smooth(show.time / duration)
    const x = show.bank < 0 ? 251 - 2 * t : 361 + 4 * t
    // In portrait follow the river of light along the bridge, keeping the
    // near arch in view instead of cropping both end groups for all 12 s.
    const narrow = aspect < 1.32
    const z = narrow ? 321 + 17 * t : 341 - 20 * t
    const target = narrow ? 278 + 90 * t : show.bank < 0 ? 313 + 10 * t : 322
    return { eye: [x, 12.8 - 3.8 * t, z], target: [307 - show.bank * 33, 5, target] }
  }
  const z = archCentres[0] + show.aim * (archCentres[1] - archCentres[0])
  const retreat = show.phase === 'wave' && !show.still ? 6 * Math.sin(Math.PI * show.time / rippleTime) : 0
  const distance = show.bank < 0 ? Math.min(31 + retreat, 22 + (z - archCentres[0]) * 0.75) : 31 + retreat
  return { eye: [307 + show.bank * distance, 3.45 + retreat * 0.24, z], target: [307, 0.1, z] }
}

export function strength(show, arch, bank, best, night) {
  const section = owner[arch], cue = verses[section]
  if (!best[section]) return 0
  if (!show.active) return night ? 0.85 : 0.2
  if (show.phase === 'pan' || section < show.step) return 1
  if (section !== show.step) return 0
  if (show.phase === 'wave') {
    if (arch === cue.center) return 1
    const progress = (show.time - 0.22 * Math.abs(arch - cue.center)) * 3.2
    return smooth(clip(progress, 1))
  }
  return arch === cue.center && bank === cue.bank ? 1 : 0
}
