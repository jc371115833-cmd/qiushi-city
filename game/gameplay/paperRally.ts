import type { PaperPartner, Point } from './interaction'

export type RallyStage = 'idle' | 'invite' | 'out' | 'turn' | 'back' | 'caught' | 'result'
export type RallyResult = 'early' | 'late' | 'reward' | 'full'
const returns = [1.38, 1.18, 1.02]

/** A short game after a mutual wave. The clock advances only on simulation
 * ticks. Jumping, driving, fighting or leaving the partner releases Q. */
export class PaperRally {
  stage: RallyStage = 'idle'
  score = 0
  catchAt = 1
  result?: RallyResult
  partner?: PaperPartner
  private previous?: PaperPartner
  private elapsed = 0
  private duration = 1
  private checkIn = 0
  private launch?: Point

  constructor(private readonly reward: () => boolean) {}

  get progress() { return Math.min(1, this.elapsed / this.duration) }
  get ready() { return this.stage === 'back' && this.duration - this.elapsed <= .42 }
  get playing() { return this.stage !== 'idle' && this.stage !== 'invite' && this.stage !== 'result' }

  private enter(stage: RallyStage, seconds = 1) {
    this.stage = stage
    this.elapsed = 0
    this.duration = seconds
  }
  private reset() {
    this.partner?.release()
    this.partner = this.launch = undefined
    this.score = this.checkIn = 0
    this.result = undefined
    this.enter('idle')
  }
  private finish(result: RallyResult) {
    this.partner?.release()
    this.result = result
    this.partner = undefined
    this.enter('result', 2.1)
  }
  private send(pos: Point) {
    if (!this.partner?.pass()) {
      this.reset()
      return false
    }
    const end = this.partner.position
    this.launch = { x: pos.x, y: pos.y, z: pos.z }
    this.enter('out', .36 + Math.hypot(pos.x - end.x, pos.z - end.z) * .042)
    return true
  }

  /** Return false to preserve the ordinary paper throw when no rally owns Q. */
  tap(pos: Point) {
    if (this.stage === 'invite') return this.send(pos)
    if (!this.playing) return false
    if (this.stage === 'back') {
      if (!this.partner?.reachable() || this.away(pos)) this.reset()
      else if (!this.ready) this.finish('early')
      else {
        this.catchAt = this.progress
        this.score++
        this.enter('caught', .18)
      }
    }
    return true
  }
  private away(pos: Point) {
    const start = this.launch
    return !!start && Math.hypot(pos.x - start.x, pos.z - start.z) > 1.65
  }
  update(dt: number, pos: Point, enabled: boolean, invite?: PaperPartner) {
    const fresh = invite && this.previous !== invite
    this.previous = invite
    if (!enabled) {
      if (this.stage !== 'idle') this.reset()
      return
    }
    if (fresh && !this.playing) {
      this.reset()
      this.partner = invite
      this.enter('invite', 5)
    }
    if (this.stage === 'idle') return
    if (this.partner) {
      this.checkIn -= dt
      if (this.away(pos) || (this.checkIn <= 0 && !this.partner.reachable())) return this.reset()
      if (this.checkIn <= 0) this.checkIn = .12
    }
    this.elapsed += dt
    // A small late allowance covers the interval between a frame being
    // displayed and a touch reaching the next input tick.
    if (this.elapsed < this.duration + (this.stage === 'back' ? .14 : 0)) return
    switch (this.stage) {
      case 'out': this.enter('turn', .24); break
      case 'turn': this.enter('back', returns[this.score]); break
      case 'back': this.finish('late'); break
      case 'caught':
        if (this.score < returns.length) this.send(pos)
        else this.finish(this.reward() ? 'reward' : 'full')
        break
      default: this.reset()
    }
  }
}
