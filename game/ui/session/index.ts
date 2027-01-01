import { landingIndex } from '../../gameplay/campuses'
import { consumeArrival } from '../../gameplay/travel'
import { createAmbience } from '../../platform/ambience'
import { guardHomeTravel, rememberArea } from '../menu/home'
import { createWorldMenu, type WorldHooks, type WorldRoute } from '../world'
import { createPlay, type PlayHooks } from './play'
import { installWorkshop } from '../workshop/index'

interface CampusHooks extends PlayHooks {
  area: string
  /** Supplying a local audio bus also takes ownership of the weather mix. */
  silence?(paused: boolean): void
  world: Pick<WorldHooks, 'blocked' | 'abandon' | 'map' | 'garage' | 'borrow' | 'story' | 'spot' | 'tasks' | 'settings' | 'help' | 'recallKey' | 'anchor' | 'explore' | 'english' | 'applyPortrait'>
}

/** Bind the world's shared actions once. Only the destination scene can place
 * the player, interpret a local activity or release its own vehicles. */
export function createSession(hooks: CampusHooks) {
  const {area, profile} = hooks
  const play = createPlay(hooks, hooks.silence ? undefined : createAmbience())
  const menu = createWorldMenu({
    ...hooks.world, area, profile, playing: play.playing, resize: hooks.resize,
    apply: () => play.apply(true),
    refreshFromStorage: play.refreshFromStorage,
    pause(open) {
      play.pause(open)
      hooks.silence?.(open)
    },
    save: play.checkpoint,
    leave: () => play.leave(true),
  })

  if (import.meta.env.MODE !== 'portable') installWorkshop(open => {
    // A nested download prompt must not resume the world sheet behind it.
    if (open || !menu.active) {
      play.pause(open)
      hooks.silence?.(open)
    }
  })

  guardHomeTravel(() => {
    const local = play.checkpointTitle()
    return local === 'ok' ? menu.checkpoint() : local
  })

  function open(tab: WorldRoute, returnTo?: () => void) {
    play.stage()
    menu.open(tab,returnTo)
  }

  function enter(landscape = true) {
    if (!play.enter(landscape)) return false
    rememberArea(area)
    // Let direct links finish mounting a vehicle before opening the legacy
    // outfit picker. A dialog would otherwise veto that first mount.
    queueMicrotask(() => { if (play.playing()) menu.prompt() })
    return true
  }

  // An embedded browser can refuse replaceState. Consume the URL only once
  // so the next game still honours the spawn chosen on the title screen.
  let checkedArrival = false
  function arrival(fallback?: string) {
    const anchor = (checkedArrival ? null : consumeArrival(area)) ?? fallback
    checkedArrival = true
    return anchor ? landingIndex(area, anchor) : null
  }

  function restore() {
    // Never show an old departure confirmation after navigating back.
    play.restore()
    menu.restore()
  }

  return {
    menu, open, enter, arrival, restore, playing: play.playing, apply: play.apply,
    pause: play.pause, confirmExit: play.confirmExit, leave: play.leave, suspend: play.suspend,
  }
}
