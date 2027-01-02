// Shapes and how many of them become one coloured mesh. No outlines, no steps in the light: soft forms in a warm sun.
import * as T from 'three'

export const AIR = { now: { value: 0 }, wind: { value: 1 } }
// Rounded boxes. n: how many bends an edge has
export function round(w, h, d, r = Math.min(w, h, d) * .3, n = 1) {
  const half = [w / 2, h / 2, d / 2], cells = n * 2 + 1; r = Math.min(r, ...half)
  const g = new T.BoxGeometry(1, 1, 1, cells, cells, cells), p = g.attributes.position, q = g.attributes.normal, v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    const core = [], dir = [], at = [p.getX(i), p.getY(i), p.getZ(i)]
    for (let a = 0; a < 3; a++) { const k = Math.round((at[a] + .5) * cells), side = k <= n ? -1 : 1, bent = side < 0 ? 1 - k / n : 1 - (cells - k) / n; core[a] = side * (half[a] - r); dir[a] = side * Math.tan(bent * Math.PI / 4) }
    v.fromArray(dir).normalize(); p.setXYZ(i, core[0] + v.x * r, core[1] + v.y * r, core[2] + v.z * r); q.setXYZ(i, v.x, v.y, v.z)
  }
  return g
}
export const box = (w, h, d) => new T.BoxGeometry(w, h, d), ball = (r, a = 14, b = 10) => new T.SphereGeometry(r, a, b), pill = (r, h, a = 12) => new T.CapsuleGeometry(r, h, 4, a), tube = (top, foot, h, n = 14, open = false) => new T.CylinderGeometry(top, foot, h, n, 1, open), ring = (r, t, n = 22, a = Math.PI * 2, k = 8) => new T.TorusGeometry(r, t, k, n, a), lathe = (pts, n = 16) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n)
export const plate = (w, h) => new T.PlaneGeometry(w, h)
// A flat outline [[x, y]...] pushed through d metres, with soft edges
export function slab(points, d, bevel = 0, holes = []) { const s = new T.Shape(points.map(p => new T.Vector2(...p))); for (const h of holes) s.holes.push(new T.Path(h.map(p => new T.Vector2(...p)))); const g = new T.ExtrudeGeometry(s, { depth: d - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -d / 2 + bevel); return g }
// Outlines with round corners, and the same a little wider
export const soft = (P, r) => P.flatMap((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], l = Math.hypot(...u), m = Math.hypot(...v), A = [p[0] + u[0] / l * r, p[1] + u[1] / l * r], B = [p[0] + v[0] / m * r, p[1] + v[1] / m * r]; return [0, .25, .5, .75, 1].map(t => [(1 - t) ** 2 * A[0] + 2 * t * (1 - t) * p[0] + t * t * B[0], (1 - t) ** 2 * A[1] + 2 * t * (1 - t) * p[1] + t * t * B[1]]) })
export const wider = (P, d) => P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], n = (q, w) => { const x = w[0] - q[0], y = w[1] - q[1], l = Math.hypot(x, y); return [y / l, -x / l] }, u = n(a, p), v = n(p, b), k = 1 + u[0] * v[0] + u[1] * v[1]; return [p[0] + (u[0] + v[0]) / k * d, p[1] + (u[1] + v[1]) / k * d] })
// [left, right, low, high]
export const rect = ([a, b, c, d]) => [[a, c], [b, c], [b, d], [a, d]]
// A bent tube through points [x, y, z, radius]
export function limb(points, sides = 8, fine = 1) {
  const P = [], n = points.length, get = i => points[Math.max(0, Math.min(n - 1, i))]
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < fine; k++) { const t = k / fine, a = get(i - 1), b = get(i), c = get(i + 1), d = get(i + 2); P.push(fine < 2 ? b : [0, 1, 2, 3].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))) }
  P.push(points[n - 1]); const pos = [], nor = [], idx = [], t = new T.Vector3(), u = new T.Vector3(1, 0, 0), w = new T.Vector3(), m = P.length
  P.forEach((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(m - 1, i + 1)]; t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); if (!i && Math.abs(t.x) > .9) u.set(0, 0, 1); u.addScaledVector(t, -u.dot(t)).normalize(); w.crossVectors(t, u)
    for (let k = 0; k <= sides; k++) { const f = k / sides * Math.PI * 2, c = Math.cos(f), s = Math.sin(f), x = u.x * c + w.x * s, y = u.y * c + w.y * s, z = u.z * c + w.z * s; pos.push(p[0] + x * p[3], p[1] + y * p[3], p[2] + z * p[3]); nor.push(x, y, z) }
    if (i) for (let k = 0; k < sides; k++) { const o = (i - 1) * (sides + 1) + k; idx.push(o, o + 1, o + sides + 1, o + 1, o + sides + 2, o + sides + 1) }
  })
  for (const [i, s] of [[0, -1], [m - 1, 1]]) { if (P[i][3] < .004) continue; const p = P[i], a = P[Math.max(0, i - 1)], b = P[Math.min(m - 1, i + 1)], o = pos.length / 3; t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize().multiplyScalar(s); pos.push(p[0], p[1], p[2]); nor.push(t.x, t.y, t.z); for (let k = 0; k <= sides; k++) { const q = (i * (sides + 1) + k) * 3; pos.push(pos[q], pos[q + 1], pos[q + 2]); nor.push(t.x, t.y, t.z); if (k) s > 0 ? idx.push(o, o + k, o + k + 1) : idx.push(o, o + k + 1, o + k) } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g
}
export const lump = (r, detail = 2, rough = .14, seed = 1) => { const g = new T.IcosahedronGeometry(1, detail), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = r * (1 + rough * (Math.sin(x * 3.1 + seed * 1.7) * Math.sin(y * 3.7 + seed * 2.3) + Math.sin(z * 4.3 + seed + x * 2) * .6)); p.setXYZ(i, x * k, y * k, z * k) } return smoothed(g) }
export function smoothed(g) {
  g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); const p = g.attributes.position, q = g.attributes.normal, sum = new Map(), key = i => Math.round(p.getX(i) * 2000) + ',' + Math.round(p.getY(i) * 2000) + ',' + Math.round(p.getZ(i) * 2000)
  for (let i = 0; i < p.count; i++) { const k = key(i); let s = sum.get(k); if (!s) sum.set(k, s = [0, 0, 0]); s[0] += q.getX(i); s[1] += q.getY(i); s[2] += q.getZ(i) }
  for (let i = 0; i < p.count; i++) { const s = sum.get(key(i)), l = Math.hypot(...s) || 1; q.setXYZ(i, s[0] / l, s[1] / l, s[2] / l) } return g
}

// ---- One mesh out of many parts: [shape, colour, x, y, z, rx, ry, rz, { size, dark, flat }]. The colour may be a function (x, y, z, nx, ny, nz) => THREE.Color
// dark: how dark the foot of the part gets
const tint = new T.Color()
export function geometry(parts) {
  const m = new T.Matrix4(), nm = new T.Matrix3(), e = new T.Euler(), q = new T.Quaternion(), a = new T.Vector3(), b = new T.Vector3(); let n = 0
  const list = parts.map(([shape, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, o = {}]) => { let g = shape.index ? shape.toNonIndexed() : shape; if (o.flat) { g = g.clone(); g.computeVertexNormals() } n += g.attributes.position.count; return { g, c, x, y, z, rx, ry, rz, o } })
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let k = 0
  for (const { g, c, x, y, z, rx, ry, rz, o } of list) {
    m.compose(a.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), b.set(...(o.size || [1, 1, 1]))); nm.getNormalMatrix(m); const p = g.attributes.position, w = g.attributes.normal, own = g.attributes.color, flip = m.determinant() < 0; let lo = 1e9, hi = -1e9; if (o.dark) for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < lo) lo = y; if (y > hi) hi = y }
    const live = typeof c === 'function'; if (!live) tint.set(c)
    for (let i = 0; i < p.count; i++) {
      const s = flip ? i - i % 3 + 2 - i % 3 : i, j = (k + i) * 3; a.fromBufferAttribute(p, s).applyMatrix4(m); b.fromBufferAttribute(w, s).applyMatrix3(nm).normalize(); pos[j] = a.x; pos[j + 1] = a.y; pos[j + 2] = a.z; nor[j] = b.x; nor[j + 1] = b.y; nor[j + 2] = b.z
      const t = live ? c(a.x, a.y, a.z, b.x, b.y, b.z) : tint, f = o.dark ? o.dark + (1 - o.dark) * Math.min(1, (p.getY(s) - lo) / (hi - lo || 1) * 1.3) : 1; col[j] = t.r * f * (own ? own.getX(s) : 1); col[j + 1] = t.g * f * (own ? own.getY(s) : 1); col[j + 2] = t.b * f * (own ? own.getZ(s) : 1)
    }
    k += p.count
  }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(pos, 3)); G.setAttribute('normal', new T.BufferAttribute(nor, 3)); G.setAttribute('color', new T.BufferAttribute(col, 3)); return G
}
// The lamp in the camper shines on things and people too: its place in the world and its strength
export const INDOOR = { value: new T.Vector4() }
const indoor = m => { m.onBeforeCompile = s => { s.uniforms.uIndoor = INDOOR; s.fragmentShader = 'uniform vec4 uIndoor;\n' + s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  if (uIndoor.w > .01) { vec3 d = (viewMatrix * vec4(uIndoor.xyz, 1.)).xyz + vViewPosition; float q = dot(d, d); totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .74, .42) * uIndoor.w * max(0., dot(normal, normalize(d)) * .85 + .12) / (.5 + q) * smoothstep(10., 5., q); }`) }; return m }
export const paint = indoor(new T.MeshLambertMaterial({ vertexColors: true })), gloss = indoor(new T.MeshPhongMaterial({ vertexColors: true, shininess: 45, specular: 0x554c40 })), glow = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
export function build(parts, material = paint, shadow = true) { const m = new T.Mesh(geometry(parts), material); m.castShadow = shadow; m.receiveShadow = true; return m }
export function canvas(w, h, draw, repeat) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; return t }
