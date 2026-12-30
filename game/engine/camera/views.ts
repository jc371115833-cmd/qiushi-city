/** Shared indices. Individual rigs may use a different order internally. */
export type CameraAction = 'perspective' | 'view0' | 'view1' | 'view2'

/** Apply a temporary rear view only to the render camera. Never turn the
 * vehicle, save a different preference or change the steering axes. */
export function rideYaw(yaw: number, rear: boolean) {
  return rear ? yaw + Math.PI : yaw
}

/** Local +Z is the nose. Values include the seated/standing eye offset. */
export const riderEyes = {
  bike: { x: 0, y: 1.564, z: -.272, length: 1.73 },
  scooter: { x: 0, y: 1.459, z: -.212, length: 1.69 },
  board: { x: -.09, y: 1.651, z: .244, length: 1.02 },
}

export function driverFov(kind: string, aspect: number, speed: number, boosting = false) {
  const wide = kind === 'bike' || kind === 'scooter' ? 79 : kind === 'board' ? 77 :
    kind === 'patrol' || kind === 'shuttle' || kind === 'fork' || kind === 'bus' ? 77.5 : 74
  const extra = Math.max(0, Math.min(1, (1.16 - aspect) / .7)) * 16.5
  return wide + extra + Math.min(2.7, Math.abs(speed) * .123) + (boosting ? 3.6 : 0)
}

// Earlier profiles stored both Yuquan's wide follow and free aerial as 2.
// Interpret it at the preference boundary only. A local bookmarked frame can
// still contain an explicit aerial view and must keep its own position/zoom.
export function preferredView(saved: number): 0 | 1 {
  return saved === 1 ? 1 : 0
}

/** The eye button and perspective key never enter a detached view. Pressing
 * either the eye or 3 again leaves a temporary composition without saving it. */
export function chooseView(current: number, saved: number, action: CameraAction): 0 | 1 | 2 {
  if (action === 'view0') return 0
  if (action === 'view1') return 1
  if (current === 2) return preferredView(saved)
  if (action === 'view2') return 2
  return current === 1 ? 0 : 1
}
