// Dynamics extracted from Yuquan. All velocities are in m/s and headings use +X, −Z.
import {jumpRise, WALK} from './walking'
import {accelerate, BOOST_THRUST, driveAssist, gripFactor, steeringLimit} from '../vehicles/drivetrain.js'

const {abs, min, sin, cos} = Math
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
const ease = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt))

export const BICYCLE = { top: 10.7, power: 6.8, reverse: 3, turn: 2.74, grip: 11, mass: 0.72 } as const

export const SCOOTER = { top: 16.1, power: 9.5, reverse: 4.6, turn: 2.26, grip: 8.4, mass: 1 } as const
export const BOARD = { top: 12.4, power: 7.6, reverse: 3.8, turn: 2.98, grip: 7.4, mass: .61 } as const
export const PERSONAL_RANGE = 3.8
export const BOARD_IMPULSE = 5.65
const fleet = ['bike', 'scooter', 'board'] as const
export type PersonalKind = typeof fleet[number]
export const personalKind = (index: number): PersonalKind => fleet[index % fleet.length]
const specs = { bike: BICYCLE, scooter: SCOOTER, board: BOARD }
const names = { bike: '单车', scooter: '小电驴', board: '长板' }
export const personalName = (kind: PersonalKind) => names[kind]
export const personalSpec = (kind: PersonalKind) => specs[kind]

interface Deck { lift?: number, vertical?: number, heldJump?: boolean }
export type PersonalState = WheelState & Deck

// The player and the deck share one arc above the local road surface.
// A held brake is a single takeoff, including across low-frame-rate landings.
export function boardLift(state: Deck, brake: boolean, dt: number) {
  let v = state.vertical ?? 0
  if (!state.lift && brake && !state.heldJump) v = BOARD_IMPULSE
  state.heldJump = brake
  state.lift = Math.max(0, (state.lift ?? 0) + jumpRise(v, dt))
  state.vertical = state.lift ? v - WALK.gravity * dt : 0
  return state.lift
}

interface Model { top: number, power: number, reverse: number, turn: number, grip: number }
export interface WheelState {
  vx: number, vz: number, speed: number, yaw: number, steer: number, lean: number, boost: number,
  grounded: boolean, braking: boolean, boosting: boolean, sliding: boolean
  /** Bicycle crank speed in rad/s. Runtime animation only, independent of tyre rotation. */
  cadence?: number
}
interface Controls { forward: number, x: number, fast: boolean, brake: boolean }

export function stopWheels(p: WheelState) {
  p.vx = p.vz = p.speed = p.steer = p.lean = 0
  if (p.cadence !== undefined) p.cadence = 0
  p.braking = p.boosting = p.sliding = false
}

// The freewheel lets the last fraction of a stroke settle in at most .15 s.
// Limit sprint cadence to ~100 rpm. Braking or reversing holds the pedals.
export function pedalCadence(previous: number, speed: number, gas: number, braking: boolean, dt: number) {
  if (braking || speed <= 0 || gas < -.04) return 0
  const target = gas > .04 ? min(10.5, speed * 1.28) : 0
  return clamp(target, previous - 70 * dt, previous + 46 * dt)
}

// Map adapters supply the ground probe. Yuquan also has ramps, launch pads
// and ceilings, so its full 3D solver applies the same impulse independently.
export function ridePersonal(state: PersonalState, controls: Controls, dt: number, kind: PersonalKind,
  slope: (yaw: number) => number, wet: boolean) {
  // The landing tick still carries the velocity from the airborne arc.
  // Yuquan resolves its terrain contacts after driveWheels in the same order.
  const airborne = !!state.lift
  const landing = kind === 'board' && boardLift(state, controls.brake, dt) === 0
  state.grounded = kind !== 'board' || !airborne && landing
  driveWheels(state, controls, dt, personalSpec(kind), kind, true, slope, 1, wet)
  if (landing) state.grounded = true
}

export function parkPersonal(state: PersonalState) {
  stopWheels(state)
  state.vertical = state.lift = 0
  state.heldJump = false
  state.grounded = true
}

export function forwardSpeed(p: WheelState) {
  return p.vx * sin(p.yaw) - p.vz * cos(p.yaw)
}

/** Resist gravity at a standstill and stop coasting at the top of a hill.
 * The rider must request reverse before the wheels can change direction. */
export function gradeSpeed(speed: number, gas: number, hill: number, dt: number) {
  if (!hill || !speed || (abs(speed) <= .16 && abs(gas) <= .04)) return speed
  const next = speed - 9.81 * hill * dt
  return speed * next < 0 ? 0 : next
}

export const vehicleSteps = (metres: number) => Math.max(1, Math.ceil(abs(metres) / .16))

interface RoadCar {
  type: string, speed: number, steer: number, sprint: boolean, wet: boolean, brake: boolean,
  boost?: number, boosting?: boolean, sliding?: boolean,
}

/** Front axle steering is signed in the vehicle's +Z model space.
 * Both collision adapters sweep the same arc in at most 16 cm increments. */
export function driveRoad(car: RoadCar, dt: number, gas: number, steer: number, brake: boolean,
  axle: number, hill: number, limited: boolean, material = 1) {
  accelerate(car, dt, gas, brake, limited, material)
  if (!car.brake) {
    car.speed = gradeSpeed(car.speed, gas, hill, dt)
    if (limited) car.speed = min(car.speed, 12)
  }
  const limit = steeringLimit(car.speed, axle)
  const rate = (abs(steer) > .02 ? 8.7 : 11) * gripFactor(car.wet, car.sliding)
  car.steer = ease(car.steer, -clamp(steer, -1, 1) * limit, rate, dt)
  return car.speed * dt * Math.tan(car.steer) / (2 * axle)
}

/** The free-roaming player stores velocities in world coordinates, while
 * traffic cars store signed speed and local rotation. Keep one integrator. */
export function driveChassis(p: WheelState, c: Controls, dt: number, type: string, axle: number,
  hill: number, wet: boolean, material = 1) {
  if (!p.grounded) return 0
  const car = {
    type, speed: forwardSpeed(p), steer: -p.steer * .4, sprint: c.fast, wet,
    boost: p.boost, boosting: false, sliding: false, brake: false,
  }
  const turn = -driveRoad(car, dt, c.forward, c.x, c.brake, axle, hill, false, material)
  p.yaw += turn
  p.speed = car.speed
  p.vx = sin(p.yaw) * p.speed
  p.vz = -cos(p.yaw) * p.speed
  p.steer = -car.steer / .4
  p.braking = car.brake
  p.sliding = car.sliding
  p.boosting = car.boosting
  p.boost = car.boost
  p.lean = ease(p.lean, p.steer * clamp(p.speed * .071, -.6, 1) * -.049, 9, dt)
  return turn
}

export function driveWheels(
  p: WheelState, c: Controls, dt: number, model: Model,
  kind: string, slim: boolean, slope: (yaw: number) => number, material = 1, wet = false,
) {
  const board=kind==='board',fork=kind==='fork'
  let v=forwardSpeed(p)
  // Brake wins over an unreleased throttle. On a longboard the same
  // button launches a jump, so keep the board's separate response.
  const brake=c.brake&&!board
  const gas=brake?0:clamp(c.forward,-1,1)
  const backwards=v<0||v===0&&gas<0
  p.braking=brake||v*gas<-.5
  const drift=brake&&abs(v)>4.3&&p.grounded
  driveAssist(p,c.fast&&p.grounded,gas,p.braking,drift,dt)
  p.sliding=drift
  p.steer=ease(p.steer,clamp(c.x,-1,1),abs(c.x)>.02?8.7:11,dt)
  const steerStrength=model.turn*clamp(abs(v)*.28+(abs(gas)>.01?.24:0),0,1)*clamp(1.26-abs(v)*.022,.55,1)
  // A rear-steered chassis pivots near its fixed front axle. At a
  // crawl the yaw rate follows wheelbase and steering angle. Limit
  // the high-speed rate so the truck cannot spin in place on boost.
  const yawRate=fork?clamp(v*Math.tan(p.steer*.978/(1+abs(v)*.059))/1.352,-2.06,2.06)
    :p.steer*steerStrength*(backwards?-1:1)*(drift?1.41:1)
  p.yaw+=dt*yawRate*(p.grounded?1:.52)
  const fx=sin(p.yaw),fz=-cos(p.yaw),rx=-fz,rz=fx
  v=p.vx*fx+p.vz*fz
  let lateral=p.vx*rx+p.vz*rz
  const grip=(drift?2.1:model.grip)*gripFactor(wet,drift)
  // The drive model is longitudinal in metres and seconds. Resolve
  // gravity along the wheelbase and leave enough rolling resistance to
  // stop without a brake on a level path. A stopped vehicle stays parked.
  const hill=p.grounded?slope(p.yaw):0
  const traction=board?2.96:kind==='bike'?2.62:slim?1.71:1.23
  const limit=model.top*(p.boosting?1.48:1)*material*clamp(1-hill*traction,.49,1.32)
  if(p.grounded){
    if(abs(gas)>.04){
      if(v*gas<-.42)v+=Math.sign(gas)*min(abs(v),dt*model.power*2.27*gripFactor(wet))
      else if((gas>0&&v<limit)||(gas<0&&v>-model.reverse)){
        const factor=gas<0?.73:p.boosting?BOOST_THRUST:1
        v+=gas*model.power*factor*dt*clamp(1.21-.72*abs(v)/limit,.45,1)
      }
    }else{
      // Freewheels roll under gravity on a real descent. Use rolling
      // resistance plus air drag, with a gentle foot stop at a crawl.
      // Powered vehicles keep their stronger engine braking.
      const free=board||kind==='bike'
      const idle=clamp((1.74-abs(v))/1.38)
      const resistance=free
        ?(board?.104:.13)+(board?.00392:.00472)*v*v+idle*idle*.96+(material<1?.67:0)
        :fork?1.266*abs(v)+2.384:(slim?.659:.61)*abs(v)+(slim?.35:.58)
      v-=Math.sign(v)*min(abs(v),resistance*(wet?1.12:1)*dt)
    }
    if(!brake)v=gradeSpeed(v,gas,hill,dt)
    if(v>limit)v=ease(v,limit,1.62,dt)
    if(v<-model.reverse)v=kind==='bike'?-model.reverse:ease(v,-model.reverse,3,dt)
    if(brake){
      v=ease(v,0,(drift?1.04:4.8)*gripFactor(wet,drift),dt)
      if(abs(v)<.24&&abs(gas)<.04)v=0
    }
    if(!drift)v-=min(abs(v),abs(lateral)*.074*dt)*Math.sign(v)
    lateral=fork?-.129*yawRate:lateral*Math.exp(-dt*grip*material)
    p.vx=fx*v+rx*lateral;p.vz=fz*v+rz*lateral
  }
  p.speed=v
  if(kind==='bike')p.cadence=pedalCadence(p.cadence??0,v,gas,p.braking||!p.grounded,dt)
  p.lean=ease(p.lean,p.steer*clamp(v*.071,-.6,1)*(slim?.31:board?.23:-.049),9,dt)
}
