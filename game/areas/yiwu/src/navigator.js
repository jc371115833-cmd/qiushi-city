import { InstancedMesh, Matrix4, MeshBasicMaterial, Shape, ShapeGeometry } from 'three'

// Cache a reverse route field for the current stamp. Each cell represents
// a two-metre square. The same collision boxes, dry land and bridge deck
// are used for walking, pathfinding and the map overlay.
export function campusNavigator(campus, walls, surfaceHeight) {
  const cell = 2
  const ox = Math.floor(campus.frame.left) - 3
  const oz = Math.floor(campus.frame.top) - 3
  const width = Math.ceil((campus.frame.right - ox) / cell) + 3
  const height = Math.ceil((campus.frame.bottom - oz) / cell) + 3
  const size = width * height
  const terrain = new Uint8Array(size)
  const pos = (n) => [ox + n % width * cell, oz + Math.floor(n / width) * cell]
  const key = (x, z) => Math.round((x-ox)/cell) + width * Math.round((z-oz)/cell)
  for (let n = width; n < size-width; n++) {
    const [x,z] = pos(n)
    if (campus.permitted(x,z)) terrain[n] = surfaceHeight(x,z) > 0.006 ? 2 : 4
  }
  for (const b of walls) {
    if (b.toppled || b.vehicle) continue
    const s = Math.sin(b.rot || 0), c = Math.cos(b.rot || 0)
    const w = b.w / 2 + 1.48, d = b.d / 2 + 1.48
    const dx = Math.abs(w*c) + Math.abs(d*s), dz = Math.abs(w*s) + Math.abs(d*c)
    const left = Math.max(0, Math.floor((b.x-dx-ox)/cell))
    const right = Math.min(width-1, Math.ceil((b.x+dx-ox)/cell))
    const top = Math.max(0, Math.floor((b.z-dz-oz)/cell))
    const bottom = Math.min(height-1, Math.ceil((b.z+dz-oz)/cell))
    for (let i = left; i <= right; i++) for (let j = top; j <= bottom; j++) {
      const u = ox + i*cell - b.x, v = oz + j*cell - b.z
      if (Math.abs(u*c - v*s) <= w && Math.abs(u*s + v*c) <= d) terrain[j*width+i] = 0
    }
  }
  // One- to six-unit edge costs let a small bucket queue avoid a heap.
  const next = new Int32Array(size), distance = new Uint16Array(size)
  let destination = null
  function nearest(x,z,allowed) {
    const center = key(x,z)
    let best = -1, cost = Infinity
    for (let radius = 0; radius <= 5; radius++) {
      for (let i = -radius; i <= radius; i++) {
        for (let j = -radius; j <= radius; j++) {
          const n = center + i + j * width
          if (!terrain[n] || !allowed(n)) continue
          const [u,v] = pos(n)
          const d = (u-x)**2 + (v-z)**2
          if (d < cost) {
            best = n
            cost = d
          }
        }
      }
      if (best >= 0) return best
    }
    return -1
  }
  function build(goal) {
    destination = goal
    distance.fill(65535)
    next.fill(-1)
    const start = nearest(goal.x, goal.z, () => true)
    if (start < 0) return
    const queue = [[start]]
    distance[start] = 0
    const steps = [-1,1,-width,width,-1-width,1-width,1+width,-1+width]
    for (let d = 0; d < queue.length; d++) {
      const bucket = queue[d]
      if (!bucket) continue
      for (const n of bucket) {
        if (distance[n] !== d) continue
        for (let i = 0; i < steps.length; i++) {
          const p = n + steps[i]
          if (!terrain[p]) continue
          const diagonal = i >= 4
          if (diagonal && (!terrain[n + (p%width - n%width)] || !terrain[p - (p%width - n%width)])) continue
          const cost = d + (diagonal ? terrain[p] * 1.5 : terrain[p])
          if (cost >= distance[p]) continue
          distance[p] = cost
          next[p] = n
          ;(queue[cost] ??= []).push(p)
        }
      }
    }
  }
  return function trail(x,z,goal) {
    if (goal !== destination) build(goal)
    let n = nearest(x,z, i => distance[i] < 65535)
    const points = []
    while (n >= 0) {
      points.push(pos(n))
      n = next[n]
    }
    if (points.length) points.push([goal.x,goal.z])
    return points
  }
}

export function directionMarkers(scene, campus, walls, surfaceHeight) {
  const chevron = new Shape()
  chevron.moveTo(0,0.59)
  chevron.lineTo(0.59,-0.46)
  chevron.lineTo(0,-0.13)
  chevron.lineTo(-0.59,-0.46)
  chevron.closePath()
  const markers = new InstancedMesh(
    new ShapeGeometry(chevron).rotateX(-Math.PI/2),
    new MeshBasicMaterial({ color: 0xffcc5a, toneMapped: false }), 24,
  )
  markers.frustumCulled = false
  markers.visible = false
  scene.add(markers)
  const matrix = new Matrix4()
  let trail, previous, points = [], length
  return function update(pos,goal) {
    if (!pos || !goal) {
      markers.visible = false
      previous = null
      return
    }
    if (!previous || previous.goal !== goal || Math.hypot(pos.x-previous.x,pos.z-previous.z) > 1.5) {
      trail ??= campusNavigator(campus, walls, surfaceHeight)
      points = trail(pos.x,pos.z,goal)
      goal.trail = points
      previous = {x:pos.x, z:pos.z, goal}
      let count = 0
      length = 0
      for (let i = 0; i + 1 < points.length; i++) {
        const [x,z] = points[i], [a,b] = points[i+1]
        length += Math.hypot(a-x,b-z)
        if (count >= 24 || i % 2 === 0 || i < 1 || i+3 >= points.length) continue
        matrix.makeRotationY(Math.atan2(x-a,z-b)).setPosition(x,surfaceHeight(x,z)+0.09,z)
        markers.setMatrixAt(count++,matrix)
      }
      markers.count = count
      markers.visible = count > 0
      markers.instanceMatrix.needsUpdate = true
    }
    const [x,z] = points[2] ?? [goal.x,goal.z]
    return { x,z,length }
  }
}
