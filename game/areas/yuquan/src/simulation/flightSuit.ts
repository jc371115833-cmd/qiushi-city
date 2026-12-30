import {FlightSuit as SharedFlightSuit} from '../../../../engine/flight/flightSuit'
import type {Game} from '../game'
import {groundY} from '../world/relief'

export {chestCooldownSeconds,type Beacon,type Impact} from '../../../../engine/flight/flightSuit'

export class FlightSuit extends SharedFlightSuit{
  constructor(game:Game){
    super({
      // The suit is created before the player and park. Rescue can replace the player.
      get p(){return game.p},
      get world(){return game.world},
      get park(){return game.park},
      groundY,
      unavailableHint:'请结束活动，在玉泉步行漫游时穿甲',
      available(){
        const p=game.p
        return !p.ride&&p.grounded&&!p.gliding&&!game.lockedIn&&!game.active&&!game.heatLevel&&
          !game.hike.running&&!game.seminar.seated&&!game.books.reading&&p.action!=='bench'&&!game.canteen.place
      },
      blocked:()=>game.lockedIn||!!game.active||!!game.p.ride,
      sfx:(name,vol)=>game.sfx(name,vol),
      toast:(title,comment)=>game.toast(title,comment),
      send:event=>game.send(event)
    })
  }
}
