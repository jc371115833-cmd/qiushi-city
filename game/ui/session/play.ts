import { setControlScheme } from '../../engine/controls'
import type { GameLoop } from '../../engine/timing'
import type { Profile } from '../../gameplay/profile'
import type { PlayStats } from '../../platform/analytics'
import type { createAmbience } from '../../platform/ambience'
import type { SaveStatus } from '../../platform/storage'
import type { GameDisplay } from '../../platform/viewport'

export interface PlayHooks {
  profile: Profile
  loop: Pick<GameLoop, 'pause' | 'reset' | 'onActivity'>
  display: Pick<GameDisplay, 'mobile' | 'enter' | 'leave'>
  stats?: Pick<PlayStats, 'enter' | 'exit'>
  resize(): void
  clear(): void
  stage(): void
  checkpoint(): SaveStatus | boolean
  titleCheckpoint?(): SaveStatus
  report(status: SaveStatus): void
  apply(persist: boolean): void
  release(travelling: boolean): void
}

const conflict = '另一页面更新了档案，请刷新后再试。'

/** One play runs from the title to a confirmed exit or departure. Changing a
 * local spawn or applying another outfit continues the same play. */
export function createPlay(hooks: PlayHooks, ambience?: ReturnType<typeof createAmbience>) {
  const {profile, loop, display, stats} = hooks
  setControlScheme(profile.state.keys)
  let entered = false
  let pendingLocal = false
  const playing = () => entered
  if (ambience) loop.onActivity = active => ambience.update(entered && active, profile.state)

  function apply(persist = false) {
    setControlScheme(profile.state.keys)
    hooks.apply(persist)
  }

  function pause(open = true) {
    hooks.clear()
    if (open) loop.pause()
    else loop.reset()
  }

  function stage() {
    if (entered) hooks.stage()
  }

  function refreshFromStorage() {
    // A remote volume or outfit change reapplies the whole profile. Carry
    // the running clock into the merge; explicit time edits still win.
    if (profile.state.autoTime) stage()
    return profile.refresh()
  }

  function enter(landscape = true) {
    const fresh = !entered
    stage()
    entered = true
    hooks.clear()
    loop.reset()
    if (fresh || display.mobile) {
      if (landscape) display.enter(true)
      else display.leave()
      hooks.resize()
    }
    // PlayStats already deduplicates an active play. Toggling analytics off
    // discards its ID, so a later opt-in must be able to start a new one.
    stats?.enter(performance.now())
    const visit = fresh ? profile.visit() : 'ok'
    const sync = profile.refresh()
    if (visit !== 'ok' || sync !== 'ok') hooks.report(visit !== 'ok' ? visit : sync)
    apply()
    // Unlock Web Audio inside the start gesture, before the next frame.
    if (fresh && !globalThis.document?.hidden) ambience?.update(true, profile.state)
    return fresh
  }

  function leave(travelling = false) {
    if (!entered) return
    entered = false
    ambience?.close()
    hooks.clear()
    loop.reset()
    stats?.exit(performance.now())
    display.leave()
    hooks.resize()
    hooks.release(travelling)
  }

  function checkpoint() {
    // Revisit a failed exit even from the title, but never create a journal
    // just for previewing an unplayed campus.
    if (!entered && !pendingLocal) return hooks.titleCheckpoint?.() ?? 'ok'
    stage()
    const local = hooks.checkpoint()
    pendingLocal = local !== 'ok' && local !== true
    return local
  }

  function checkpointTitle(): SaveStatus {
    const local = checkpoint()
    if (local !== 'ok' && local !== true) return local === 'changed' ? 'changed' : 'blocked'
    return profile.retry()
  }

  function confirmExit(): string | undefined {
    if (!entered) return
    const local = checkpoint()
    if (local === 'changed') return conflict
    const shared = profile.save()
    if (shared === 'changed') return conflict
    // Blocked storage is still playable in this page. Cross-campus travel
    // instead uses depart(), which requires both checkpoints to succeed.
    if ((local !== 'ok' && local !== true) || shared === 'blocked') hooks.report('blocked')
    leave()
    return undefined
  }

  function suspend() {
    if (!entered) return
    stage()
    const result = profile.save()
    if (result !== 'ok') hooks.report(result)
  }

  function restore() {
    hooks.clear()
    loop.reset()
    const result = profile.refresh()
    if (result !== 'ok') hooks.report(result)
    apply()
    hooks.resize()
  }

  return {playing, enter, pause, stage, apply, refreshFromStorage, checkpoint, checkpointTitle, confirmExit, leave, suspend, restore}
}
