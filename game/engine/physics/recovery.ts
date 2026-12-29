interface Position {
  x: number
  y: number
  z: number
}

/** Remember a nearby point actually traversed on this floor. Never skip a mission checkpoint. */
export class RecoveryTrail {
  private previous?: Position
  private latest?: Position

  clear() {
    this.previous = this.latest = undefined
  }

  record({ x, y, z }: Position) {
    if (this.latest) {
      const distance = Math.hypot(x - this.latest.x, z - this.latest.z)
      if (distance > 1 || Math.abs(y - this.latest.y) > 0.6) this.clear()
      else if (distance < 0.37) return
    }
    this.previous = this.latest
    this.latest = { x, y, z }
  }

  target(current: Position) {
    const point = this.previous
    if (!point || Math.hypot(current.x - point.x, current.z - point.z) > 1 ||
        Math.abs(current.y - point.y) > 0.6) return
    return point
  }
}
