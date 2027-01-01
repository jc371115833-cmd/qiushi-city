import { searchRows, searchTopics, vehicleTerms } from '../../../ui/map/directory.ts'
import { Guidance } from '../../../gameplay/navigation/guidance.ts'
import { unavailable } from '../../../engine/navigation/network.ts'
import { personalName } from '../../../engine/physics/wheels.ts'
import { metres } from './model.js'
import { localPoint } from './streets.js'
import { lamps } from './light.js'
import { places, number } from './places.js'
import { poses } from './river.js'

// The terrain solver works in survey units. The atlas, chevrons, camera
// and shared direction card all measure the same path in metres.
export const position = ({ x, z }) => ({ x: x * metres, z: z * metres })
export const waypoint = (site) => ({ ...position(site), id: site.id, label: site.short, radius: 1.7 * metres, site })
export const journey = (p) => ({ pos: position(p), yaw: p.yaw, vehicle: p.bike, airborne: p.leap.airborne })
export const photoStops = places.map((p) => [p.short, p.x * metres, p.z * metres, p.yaw])

export function navigation(route, arrived) {
  // There is only one playable level and the surveyed roads are unnamed.
  const roads = { strips: { at: () => [] } }
  const network = {
    roadMap: () => roads, sameFloor: () => true, parkingVersion: 0, changed: () => false,
    clear: (from, to, radius) => route.clear(localPoint(from), localPoint(to), radius > 1),
    itinerary(from, target, body) {
      const steps = route(localPoint(from), target.site, !!body)
      if (!steps.length) return unavailable()
      const at = steps.findIndex((step) => step.dismount)
      const path = steps.map(position)
      return {
        path, complete: true, reason: '',
        ride: at < 0 ? path : path.slice(0, at + 1),
        walk: at < 0 ? [] : path.slice(at),
      }
    },
  }
  return new Guidance(() => network, arrived)
}

const buildings = new Set(['clock', 'college', 'library', 'hall', 'zjui', 'zje', 'student', 'laitong', 'guantong'])
const lake = new Set(['bridge', 'north', 'lakeside', 'south', 'bay'])
const topics = searchTopics(places)
export const groups = ['全部', '灯影', '湖岸', '楼宇', '载具', ...topics.keys()]

export function searchStops(rows, query, group, here) {
  const search = query.trim()
  if (!search && group === '全部') return rows[group]
  if (/^#?\d+$/.test(search)) {
    const n = Number(search.replace('#', ''))
    return rows[group].filter(row => Number(row.number) === n)
  }
  return searchRows(rows[group], query, here)
}

export function directoryRows(book, racks) {
  const row = (site, section) => {
    const lamp = lamps.findIndex((light) => light.place === site.id)
    const entry = section === 'building'
    const kind = site.bike?.kind
    const album = site.id === 'bay' && Object.entries(poses).map(([id, name]) =>
      (book.egrets?.includes(id) ? '✓ ' : '') + name).join(' · ')
    const hint = album ? '观鸟 · ' + album : kind ? (kind === 'board' ? '停放 · 上板后按空格起跳' : '停放 · 到车旁上车') : entry ? '楼前或院落 · 室外参观'
      : lamp >= 0 ? lamps[lamp].name + (book.best[lamp] ? ' · 已点亮' : ' · 待点亮') : site.note
    return {
      site, section, index: site.index, name: site.name, at: position(site), hint,
      number: kind ? undefined : number(site), terms: kind ? vehicleTerms(true, kind) : site.aliases,
      model: kind, status: kind ? personalName(kind) : undefined,
      symbol: kind ? (kind === 'board' ? 'board' : 'bike') : entry ? 'gate' : lamp >= 0 ? 'stars' : 'pin',
      seen: book.visited.includes(site.id),
    }
  }
  const landmark = places.map((s) => row(s, 'landmark'))
  const building = places.filter((s) => buildings.has(s.id)).map((s) => row(s, 'building'))
  const fleet = racks.map((s) => row(s, 'fleet'))
  return {
    landmark, building, fleet,
    ...Object.fromEntries([...topics].map(([tag, sites]) => [tag, sites.map(site => landmark[site.index])])),
    '全部': [...landmark, ...fleet], '楼宇': building, '载具': fleet,
    '湖岸': landmark.filter((r) => lake.has(r.site.id)),
    '灯影': landmark.filter((r) => r.symbol === 'stars' || r.site.id === 'lakeside'),
  }
}
