export const BOOST_THRUST = 1.64
export const gripFactor = (wet, sliding = false) => wet ? sliding ? .76 : .82 : 1

/** Same sprint budget for a cycle and a car. Braking takes priority over Shift.
 * @param {{boost?:number, boosting?:boolean}} state */
export function driveAssist(state, fast, gas, braking, sliding, dt) {
  const charge = state.boost ?? 100
  state.boosting = fast && charge > .4 && gas > .15 && !braking
  state.boost = Math.min(100, Math.max(0, charge + (state.boosting ? -22.5 : sliding ? 26 : 9.4) * dt))
  return state.boosting
}

// Original campus vehicles retain their own mass, wheelbase and top speed.
export const campusCars = {
  shuttle: { top: 15.4, power: 7.8, reverse: 5.1, turn: 1.46, grip: 5.9, mass: 2.4, axle: 1.63 },
  coupe:   { top: 27.8, power: 13, reverse: 7.8, turn: 1.82, grip: 7.5, mass: 2.85, axle: 1.31 },
  patrol:  { top: 19.3, power: 9, reverse: 6, turn: 1.9, grip: 7.1, mass: 1.84, axle: 1.01 },
  van:     { top: 21.2, power: 9.4, reverse: 5.2, turn: 1.6, grip: 6.4, mass: 3.12, axle: 1.29 },
}
// Arcade tuning for the compressed campus. Speeds are km/h, acceleration m/s².
const profiles = {
  bus:     { limit: 72,  thrust: 4.5, brake: 12, gears: 5 },
  suv:     { limit: 99,  thrust: 6.4, brake: 15, gears: 6 },
  sedan:   { limit: 108, thrust: 7.4, brake: 16, gears: 6 },
  m4:      { limit: 162, thrust: 11,  brake: 21, gears: 7 },
  veloce:  { limit: 198, thrust: 13,  brake: 24, gears: 7 },
  fulmine: { limit: 216, thrust: 14,  brake: 26, gears: 8 },
  brezza:  { limit: 204, thrust: 13.6, brake: 25, gears: 7 },
  ombra:   { limit: 234, thrust: 16,   brake: 31, gears: 8 },
  lunga:   { limit: 225, thrust: 14.8, brake: 29, gears: 8 },
}
for (const [name, spec] of Object.entries(campusCars)) {
  profiles[name] = { limit: spec.top * 3.6, thrust: spec.power, reverse: spec.reverse, brake: spec.power + 9, gears: 6 }
}
export const grandTourers = {
  m4: { label: '郭少的 M4', eye: [0.37, 1.116, -0.245] },
  veloce: { label: 'Veloce GT', eye: [0.365, 0.997, -0.27] },
  fulmine: { label: 'Fulmine R', eye: [0.365, 0.997, -0.27] },
  brezza: { label: 'Brezza S', eye: [0.365, 0.997, -0.27] },
  ombra: { label: 'Ombra X', eye: [0.365, 0.997, -0.27] },
  lunga: { label: 'Lunga LT', eye: [0.365, 0.997, -0.27] },
}

export function tune(type) {
  return profiles[type] ?? profiles.sedan
}

export function gearFor(car) {
  if (!car.body.driven) return 'P'
  if (car.speed < -0.02) return 'R'
  const { limit, gears } = tune(car.type)
  return 'D' + Math.min(gears, 1 + Math.floor(Math.max(0, car.speed) * 3.6 * gears / limit))
}

export function accelerate(car, dt, input, brake, ramp, material = 1) {
  const v = car.speed, speed = Math.abs(v)
  const { limit, thrust, brake: stopping, reverse = 5.5 } = tune(car.type)
  const max = ramp ? 12 : limit / 3.6 * material
  const target = brake ? 0 : Math.max(-1, Math.min(1, input)) * (input < 0 ? reverse : max)
  const decel = brake || v * target < 0 || (input !== 0 && speed > Math.abs(target))
  car.sliding = brake && speed > 4.3
  const boosting = driveAssist(car, !!car.sprint && !ramp && speed < max, input, decel, car.sliding, dt)
  const power = decel ? (stopping + 0.14 * speed) * gripFactor(!!car.wet, car.sliding)
    : target === 0 ? 2.5 + 0.08 * speed
    : target < 0 ? 5
    : thrust * (boosting ? BOOST_THRUST : 1) * (1 - 0.34 * (v / (limit / 3.6)) ** 2)
  car.speed = v + Math.max(-power * dt, Math.min(power * dt, target - v))
  car.brake = decel
}

// At parking speeds longer shuttles need more lock to negotiate the same
// campus corners. Cap the nominal radius at 4 m, subject to a 45° steering
// stop. At speed the same 24 m/s² lateral acceleration bound applies.
export function steeringLimit(speed, axle) {
  const radius = Math.max(2 * axle, Math.min(3 * axle, 4))
  return Math.atan(2 * axle / (radius + speed * speed / 24))
}
