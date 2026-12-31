// The roaming walker jumps by lifting its skeleton above the terrain.
// Move its visual root and camera together, keeping the shadow on the floor.
export function createJumpFrame({ root, contact }, leap, camera) {
  const pos = root.position, eye = camera.position
  const start = pos.clone(), end = pos.clone()
  const startEye = eye.clone(), endEye = eye.clone()
  let lift, captured = false
  return {
    get active() { return captured && leap.airborne },
    reset() { captured = false },
    capture() {
      captured = leap.airborne
      if (!captured) return
      start.copy(pos)
      startEye.copy(eye)
      lift = leap.lift
    },
    draw(alpha, render) {
      // A viewpoint switch or collision can retract the camera immediately.
      if (eye.distanceToSquared(startEye) > 1 || pos.distanceToSquared(start) > 1) return render()
      end.copy(pos)
      endEye.copy(eye)
      const offset = (lift - leap.lift) * (1 - alpha)
      const shadow = contact.position.y
      pos.lerpVectors(start, end, alpha)
      pos.y += offset
      contact.position.y -= offset
      eye.lerpVectors(startEye, endEye, alpha)
      try {
        render()
      } finally {
        pos.copy(end)
        eye.copy(endEye)
        contact.position.y = shadow
      }
    },
  }
}
