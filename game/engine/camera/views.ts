/** Shared indices. Individual rigs may use a different order internally. */
export type CameraAction = 'perspective' | 'view0' | 'view1' | 'view2'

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
