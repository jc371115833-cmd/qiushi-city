import { destinations } from './cities.js'
import { tr } from './language.js'

const notes = {
  sw: ['书页里有内罗毕的阳光。', 'Nairobi sunshine!'],
  uz: ['塔什干也翻到这一页了。', 'Tashkent reads on.'],
  th: ['从曼谷飞来，赶上晚自习。', 'Love from Bangkok!'],
}

const rows = [1.76, -.34, -2.44, -4.54]
export const shelfZ = row => rows[row]
export const bookmarkName = '纸飞机书签', boardName = '每日寻书线索'

// The first pair sits behind the room shortcut. Choose one of the six stacks
// visible ahead. Count local calendar dates, even on a daylight-saving change.
export function dailyClue(date) {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
  const row = 1 + day % 3, side = day % 2 ? 1 : -1
  const city = destinations[Math.floor(day / 2) % destinations.length]
  const number = '0' + (row * 2 + (side === 1 ? 2 : 1))
  return {
    day, row, side, city, number, x: side * 1.69, z: shelfZ(row) + .25,
    clue: [`从门口数第 ${row + 1} 排 · ${side < 0 ? '左' : '右'}侧`,
      `Row ${row + 1} from the door · ${side < 0 ? 'left' : 'right'}`],
  }
}

function writeClue(map, daily) {
  const { width, height } = map.image
  const g = map.image.getContext('2d')
  g.fillStyle = '#133c49'
  g.fillRect(0, 0, width, height)
  g.fillStyle = '#ffda84'
  g.textAlign = 'center'
  g.font = 'bold 40px sans-serif'
  g.fillText('寻纸飞机书签  /  PAPER PLANE HUNT', width / 2, height * .25)
  g.fillStyle = '#fffbef'
  g.font = 'bold 57px sans-serif'
  g.fillText(daily.clue[0], width / 2, height * .58)
  g.font = 'bold 43px Arial'
  g.fillText(daily.clue[1], width / 2, height * .86)
  map.needsUpdate = true
}

export function createBookHunt(scene, notify, now = () => new Date()) {
  // Both reading rooms clone the same geometry and sign texture; only the
  // Object3D transforms are separate. Do not track the player or persist finds.
  const pins = scene.getObjectsByProperty('name', bookmarkName)
  const map = scene.getObjectByName(boardName)?.material.map
  if (!map || !pins.length) return () => {}
  let daily, entered, found, tick = 0, flutter = 0
  function sync() {
    tick = 2
    const next = dailyClue(now())
    if (daily?.day === next.day) return
    daily = next
    found = entered = false
    flutter = 0
    for (const pin of pins) {
      pin.position.set(daily.x, 1.526, daily.z)
      pin.rotation.z = 0
    }
    writeClue(map, daily)
  }
  sync()
  return (dt, room) => {
    if (flutter > 0) {
      flutter = Math.max(0, flutter - dt * .66)
      for (const pin of pins) {
        pin.position.z = daily.z + .14 * Math.sin(Math.PI * flutter)
        pin.rotation.z = .19 * Math.sin(Math.PI * 4 * flutter)
      }
    }
    if (room?.e.kind !== 'reading' || room.x <= 2.4 || room.z > -5.13) {
      entered = false
      return
    }
    tick -= dt
    if (!entered || tick <= 0) sync()
    if (!entered) {
      entered = true
      if (!found) notify(tr('找纸飞机书签 · ', 'Plane · ') + tr(...daily.clue))
    }
    // Use the indoor frame so both buildings work even when rotated. Crossing
    // the centre aisle or touching the back of a shelf cannot find its book.
    const dx = room.x - 6.4 - daily.x
    const dz = room.z + 10.125 - daily.z
    if (!found && Math.abs(dx) < .72 && dz > .22 && dz < 1.29) {
      found = true
      flutter = 1
      const { city, number } = daily
      notify(tr(number + ' 架', '#' + number) + ' · ' + city.greeting + ' ' + tr(...notes[city.code]))
    }
  }
}
