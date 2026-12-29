import { Vector3 } from 'three'
import { moveWithCollisions } from '../../../engine/avatar/walker.js'
import { clearPath } from '../../../gameplay/roaming/encounters.js'
import { beginWalk, walkJournal, walkLens, walkRoutes } from './walkRules.js'
import { exhibit } from './cities.js'
import { walkGallery } from './walkSigns.js'
import { stationName, tr } from './language.js'

const pair = labels => tr(...labels)
const two = n => String(n).padStart(2,'0')
const title = () => tr('伙伴同行','Campus walks')

export function createWalks({ scene, campus, slot, people, surfaceHeight, walls, player, meet, notify, changed }) {
  const { stops, data } = campus
  const routes = walkRoutes(stops)
  const landmarks = routes.map(r => data.buildings.find(b => b.id === r.building))
  const journal = walkJournal(slot)
  const artwork = walkGallery(scene, routes, journal, surfaceHeight)
  const partners = routes.map(({station}) => {
    const person = people.find(p => p.station === station)
    return { person, home: person.position.clone(), heading: person.heading }
  })
  const probe = new Vector3()
  let trip, person, lastView, time = 0
  const state = () => trip?.state
  function clear(p, obstacles = walls) {
    probe.set(p.x, surfaceHeight(p.x,p.z), p.z)
    moveWithCollisions(probe,0,0,obstacles,.41)
    return Math.hypot(probe.x-p.x,probe.z-p.z) < .001
  }
  function canMove(p) {
    const dist = Math.hypot(player.x-p.x,player.z-p.z)
    return (dist > .74 || dist >= player.distanceTo(person.position)) && clear(p)
  }
  function leave(travel = false) {
    if (travel) lastView = null
    // Travelling to a partner's regular passport station immediately after a
    // walk must find them there. Don't interrupt an unrelated fall or recoil.
    if (travel) for (const { person:p, home, heading } of partners) {
      if (p.action || p.rejoin.length !== 1 || p.rejoin[0] !== home) continue
      p.rejoin.pop()
      p.position.copy(home)
      p.yaw = heading
      p.motion = 0
    }
    if (!trip) return
    const { home, heading } = partners[state().route.station]
    person.companion = null
    person.heading = heading
    person.motion = 0
    if (travel) {
      person.position.copy(home)
      person.yaw = heading
    } else person.rejoin.push(home)
    trip = person = null
    changed()
  }
  function start(index, restart) {
    const route = routes[index]
    const sim = beginWalk(route,journal,restart)
    const { front, reached } = sim.state
    const origin = route.point(reached)
    const guide = route.guide(front)
    const friend = partners[index].person
    // A borrowed car can be parked on the usual path. Never put either
    // walker inside one, even for a resume from the first conversation.
    if (friend.airborne || friend.action?.kind === 'fall' || !clear(origin) || !clear(guide))
      return notify(tr('会合处暂时被挡住了，请稍后再试。','The meeting place is blocked. Try again shortly.'))
    const vehicles = walls.filter(b=>b.vehicle)
    if (vehicles.length) for (let d=reached; d<route.stops[1]+1.8; d+=.3) {
      if (!clear(route.point(d),vehicles) || !clear(route.guide(d),vehicles))
        return notify(tr('车挡住了步道，移车后再来会合。','Move the parked vehicle off the path first.'))
    }
    if (!meet(route, origin)) return
    trip = sim
    person = friend
    person.action = null
    person.rejoin.length = 0
    person.motion = 0
    person.position.set(guide.x, surfaceHeight(guide.x,guide.z)+.004, guide.z)
    person.heading = person.yaw = Math.PI-route.yaw
    person.companion = { caption:'', wave:0, point:null }
    changed()
    notify(route.partner.name+' · '+route.partner.greeting)
  }
  function action() {
    const s = state()
    if (!s?.ready) return ''
    return s.stage ? pair(s.route.gesture) : tr('选 ','Pick ')+pair(s.route.options[s.choice])
  }
  function respond() {
    if (!trip?.reply()) return false
    const s = state()
    if (s.stage === 2) lastView = { x: player.x, z: player.z }
    person.companion.wave = 1.65
    if (!s.saved) notify(tr('作品仅在本页保留','Saved for this visit only'))
    return true
  }
  function speech(s) {
    const r = s.route
    if (s.stage === 2) return pair(r.response)
    if (s.retrace) return tr('这段得一起走，往回走几步吧。','Let’s walk this part together. Come back a few steps.')
    if (s.blocked) return tr('让条路，我来带你走。','Leave me a little space.')
    if (s.waiting) return pair(r.wait)
    if (s.ready) return s.stage ? pair(r.gesture)+'!' : pair(r.question)
    if (s.response) return pair(r.options[s.choice])+' · '+tr('就选它！','Good choice!')
    return pair(s.stage ? r.onward : r.approach)
  }
  function update(dt, {playing, away, paused}) {
    if (!playing) return
    time += dt
    const s = state()
    if (s) {
      const r = s.route, pose = person.companion
      if (away) leave()
      else if (!paused) {
        trip.step(dt, player, canMove)
        if (s.away || (s.stage === 2 && !s.response)) {
          leave()
          if (s.away) notify(tr('已离开同行路线','You left the walk.'))
        } else {
          const p = r.guide(s.front)
          person.position.set(p.x,surfaceHeight(p.x,p.z)+.004,p.z)
          person.distance += s.travel
          person.motion = Math.max(0, Math.min(1, person.motion + (s.travel ? 5 : -6)*dt))
          pose.wave = Math.max(0, pose.wave-dt)
          const point = s.stage ? r.stand : r.point(r.stops[0]+3.7,s.choice ? 1.37 : -1.37)
          const leg = s.front - (s.stage ? r.stops[0] : 0)
          const indicating = s.travel && leg > 4.4 && leg < 8.2
          const landmark = !r.station && !s.stage ? exhibit : landmarks[r.station]
          pose.point = pose.wave ? null : s.ready ? point : indicating ? landmark : null
          const face = pose.point ?? (s.waiting || s.blocked || s.response ? player : r.guide(s.front+2))
          person.heading = Math.atan2(face.x-p.x,face.z-p.z)
          pose.caption = speech(s)
        }
      } else {
        person.motion = 0
        pose.point = null
      }
    }
    artwork(state(),player,time)
  }
  function pin() {
    const s = state()
    if (!s || !clearPath(player,person.position,walls)) return null
    return person
  }
  function hint() {
    const s = state()
    if (!s) return ''
    if (s.stage === 2) return tr('已点亮','Lit')+' · '+journal.count+'/3'
    if (s.retrace) return tr('回到路线','Return to path')
    if (s.blocked) return tr('稍微让一让','Step aside')
    if (s.ready) return s.stage ? pair(s.route.gesture) : tr('左右移动选择','Step left or right')
    if (s.waiting) return tr('等你会合','Waiting for you')
    return tr('跟上我','Follow me')+' · '+Math.ceil(s.distance)+' m'
  }
  function render() {
    const s = state()
    const intro = s ? speech(s)
      : tr('选一位伙伴去会合。走到投影前，左右移动选择，按 E 或点动作回应。再陪伙伴走到终点。',
        'Choose a friend to meet. Walk to the lights and step left or right. Press E or tap the action, then walk to the final stop.')
    const footer = s ? tr('离开后可从已选好的图案继续。','You can return to a design you have chosen.')
      : tr('每次同行只改变沿途作品，不影响护照印章。','Your choices change the displays. Your passport stamps stay the same.')
    return `<div class="companionPage">
      <p>${intro}</p>
      ${routes.filter(r => !s || s.route === r).map(r=>{
        const friend = r.partner
        const saved = journal.pending[r.id], finished = journal.finished[r.id]
        const work = pair(r.work)
        const place = stationName(stops[r.index])
        const label = saved !== undefined ? tr('从中途继续','Resume') : tr('去会合','Meet')
        const line = saved !== undefined ? tr('已选 ','Chosen · ')+pair(r.options[saved])
          : finished !== undefined ? tr('已点亮 ','On display · ')+pair(r.options[finished]) : pair(r.invite)
        return `<button class="walkCard" data-act="walk" data-route="${r.id}" style="--city:#${friend.color.toString(16).padStart(6,'0')}">
          <span><small>${friend.name} · ${tr(friend.city,friend.cityEn)}</small>
          <b>${work}</b>${line}</span>
          <strong>${s ? tr('继续同行','Continue') : label}
          <small>${s ? hint() : 'M'+two(r.index+1)+' · '+place}</small></strong>
        </button>`
      }).join('')}
      <small>${footer}</small>
    </div>`
  }
  // Keep both clocks in view when the guide leaves. Restore the regular
  // lens gradually as the visitor moves away from the finished artwork.
  function framing() {
    if (trip) return 1
    if (!lastView) return 0
    const d = Math.hypot(player.x-lastView.x,player.z-lastView.z)
    if (d >= 5) lastView = null
    return Math.max(0,Math.min(1,(5-d)/3))
  }
  return {
    pace: 2.6,
    departure: () => tr('将结束本次同行，已选的图案会保留。', 'This walk will end. Your design will be kept.'),
    viewFov(normal, aspect) {
      const weight = framing()
      return weight ? normal + (walkLens(aspect) - normal) * weight : normal
    },
    checkpoint: journal.checkpoint,
    get active() { return !!trip },
    get state() { return state() },
    get goal() { return trip?.goal() },
    get count() { return journal.count },
    get label() { return title() },
    start(id, restart = false) {
      const index = routes.findIndex(r => r.id === id)
      if (index !== -1) start(index,restart)
    },
    leave, action, respond, update, pin, render, hint,
  }
}
