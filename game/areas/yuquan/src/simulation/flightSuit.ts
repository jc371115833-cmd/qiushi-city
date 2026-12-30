import type {FlightHost} from '../../../../engine/flight/flightSuit'
import type {Game} from '../game'
import {groundY} from '../world/relief'

export type {FlightSuit} from '../../../../engine/flight/flightSuit'

export function flightHost(game:Game):FlightHost{
  return {
    // Rescue and fast travel replace the player.
    get p(){return game.p},
    get world(){return game.world},
    get park(){return game.park},
    groundY,
    unavailableHint:'请结束活动，在玉泉步行漫游时穿甲',
    available(){
      const p=game.p
      return !p.ride&&p.grounded&&!p.gliding&&!game.lockedIn&&!game.active&&!game.heatLevel&&!game.stopRemaining&&!game.park.charge&&
        !game.hike.running&&!game.seminar.seated&&!game.books.reading&&p.action!=='bench'&&!game.canteen.place
    },
    blocked:()=>game.lockedIn||!!game.active||!!game.p.ride,
    sfx:(name,vol)=>game.sfx(name,vol),
    toast:(title,comment)=>game.toast(title,comment),
    send:event=>game.send(event)
  }
}
