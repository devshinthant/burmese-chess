/** Camera for the 3D graph: turn by yaw (around the vertical axis) then pitch, then perspective. */
export interface Camera {
  yaw: number
  pitch: number
  /** Screen pixels per layout unit at the centre depth. */
  zoom: number
  /** Camera distance from the centre, in layout units; larger means flatter perspective. */
  focal: number
}

export interface Projected {
  x: number
  y: number
  /** Depth after rotation; smaller is nearer the viewer. */
  depth: number
  /** Perspective scale: > 1 in front of the centre, < 1 behind it. */
  scale: number
}

export function rotate(p: { x: number; y: number; z: number }, yaw: number, pitch: number) {
  const x1 = p.x * Math.cos(yaw) - p.z * Math.sin(yaw)
  const z1 = p.x * Math.sin(yaw) + p.z * Math.cos(yaw)
  const y2 = p.y * Math.cos(pitch) - z1 * Math.sin(pitch)
  const z2 = p.y * Math.sin(pitch) + z1 * Math.cos(pitch)
  return { x: x1, y: y2, z: z2 }
}

/** Projects a layout point to screen coordinates relative to the centre of the view. */
export function project(p: { x: number; y: number; z: number }, cam: Camera): Projected {
  const r = rotate(p, cam.yaw, cam.pitch)
  const scale = cam.focal / Math.max(cam.focal + r.z, cam.focal * 0.1)
  return { x: r.x * scale * cam.zoom, y: r.y * scale * cam.zoom, depth: r.z, scale }
}

/** Yaw and pitch that bring point p to the front, in the middle of the view. */
export function facing(p: { x: number; y: number; z: number }): { yaw: number; pitch: number } {
  const yaw = Math.atan2(p.x, p.z) + Math.PI
  const r = Math.hypot(p.x, p.z)
  return { yaw, pitch: Math.atan2(-p.y, r) }
}

/** The equivalent of angle `to` closest to `from`, so turning takes the short way round. */
export function nearestAngle(from: number, to: number): number {
  const turn = Math.PI * 2
  return to + Math.round((from - to) / turn) * turn
}
