import { programs, roomName } from '../../engine/scene/rooms.js'
import { setupRoamingMap } from '../map/roaming.js'

export function setupMap(data, jump, entries, visit, vehicles, locateVehicle, campus) {
  return setupRoamingMap({ data, jump, entries, visit, vehicles, locateVehicle }, {
    name: campus.name, stops: campus.stops, frame: campus.frame, programs, roomName,
  })
}
