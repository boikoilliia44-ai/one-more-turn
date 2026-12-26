// Points { x, y, z } and turns { x, y, z, w }
export const vec = (x = 0, y = 0, z = 0) => ({ x, y, z }), add = (a, b, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k }), sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z })
export const scale = (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k }), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, len = a => Math.hypot(a.x, a.y, a.z), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
export const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x }), unit = a => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l } }
export const rot = (q, v) => { const { x, y, z, w } = q, a = 2 * (y * v.z - z * v.y), b = 2 * (z * v.x - x * v.z), c = 2 * (x * v.y - y * v.x); return { x: v.x + w * a + y * c - z * b, y: v.y + w * b + z * a - x * c, z: v.z + w * c + x * b - y * a } }
export const inv = q => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w }), back = (q, v) => rot(inv(q), v)
export const mul = (a, b) => ({ x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z })
export const spin = (axis, a) => { const s = Math.sin(a / 2); return { x: axis.x * s, y: axis.y * s, z: axis.z * s, w: Math.cos(a / 2) } }, yawQ = a => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) })
export const UP = { x: 0, y: 1, z: 0 }, ONE = { x: 0, y: 0, z: 0, w: 1 }, ZERO = { x: 0, y: 0, z: 0 }
// The way a person looks: yaw 0 is north (−z), positive to the left; pitch up
export const aim = (yaw, pitch) => { const c = Math.cos(pitch); return { x: -Math.sin(yaw) * c, y: Math.sin(pitch), z: -Math.cos(yaw) * c } }
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), yawOf = q => { const f = rot(q, { x: 0, y: 0, z: -1 }); return Math.atan2(-f.x, -f.z) }
