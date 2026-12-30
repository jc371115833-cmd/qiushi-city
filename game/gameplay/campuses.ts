import catalog from '../areas.json' with { type: 'json' }

/** Pure metadata, checked by tools/areas.mjs before a build. Only the scene
 * converts its own stable numeric stop to a position, pitch and heading. */
export interface CampusInfo {
  readonly id: string
  readonly name: string
  readonly city: string
  readonly shortName?: string
  readonly anchors: readonly {id: string; name: string; index: number}[]
  readonly dispatch: boolean
  readonly vehicles: readonly string[]
  readonly unlocks?: readonly {id: string; job: string}[]
}

export const campuses: readonly CampusInfo[] = catalog.published
const byId = new Map(campuses.map(area => [area.id, area]))

/** A local preview can exist before publication. It cannot grant vehicles
 * or invent a foreign destination from a URL or the user's saved profile. */
export function campusInfo(id: string): CampusInfo {
  return byId.get(id) ?? {
    id, name: id, city: '', anchors: [{id: 'gate', name: '校门', index: 0}],
    dispatch: false, vehicles: [],
  }
}

export function campusName(id: string) {
  const campus = campusInfo(id)
  return campus.shortName ?? campus.name.replace(/校区$/, '')
}

export function landingIndex(id: string, anchor: string) {
  const {anchors} = campusInfo(id)
  return anchors.find(point => point.id === anchor)?.index ?? anchors[0].index
}
