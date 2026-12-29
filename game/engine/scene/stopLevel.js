// Stop tuples may carry an explicit basement height in slot five. A missing
// height is the original 2D format, never a reason to hide a scenic viewpoint.
export function undergroundStop(height) {
  return Number.isFinite(height) && height < -2
}
