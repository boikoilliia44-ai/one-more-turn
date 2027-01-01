// Everything that grows: firs, pines, dead trees of the swamp, shrubs, ferns, flowers, reeds and the grass round the eye.
import * as T from 'three'
import * as W from './world.js'
import { AIR, geometry, limb } from './shapes.js'
import { CELL, spot, createLeaves } from './leaves.js'

const { clamp, mix, smooth, fbm, noise } = W, C = h => new T.Color(h), UP = new T.Vector3(0, 1, 0)

// ---- Cards with a painted leaf on them, and plain things, in one shape
class Cards {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.sway = []; this.lay = []; this.idx = [] }
  // p: where, n: which way it catches the light, sway: how much the wind moves it, lay: how much snow stays on it
  v(p, n, uv, c, sway = 0, lay = 0) { const l = Math.hypot(...n) || 1; this.pos.push(...p); this.nor.push(n[0] / l, n[1] / l, n[2] / l); this.uv.push(...uv); typeof c === 'number' ? this.col.push(c, c, c) : this.col.push(c.r, c.g, c.b); this.sway.push(sway); this.lay.push(lay); return this.pos.length / 3 - 1 }
  quad(a, b, c, d) { this.idx.push(a, b, c, c, b, d) }
  // A bough: a strip along the points [x, y, z] of its rib, folded like a roof. half: how wide, drop: how much the edges hang
  bough(rib, half, drop, cell, side, up, shade, sway, u0 = 0, u1 = 1) {
    const n = rib.length - 1, row = rib.map((p, i) => { const f = i / n, w = half * (typeof drop === 'function' ? drop(f) : 1), d = typeof drop === 'function' ? 0 : drop * half, k = shade(f); return [-1, 0, 1].map(s => this.v([p[0] + side[0] * s * w, p[1] - Math.abs(s) * d, p[2] + side[2] * s * w], [up[0] + side[0] * s * .4, up[1], up[2] + side[2] * s * .4], spot(cell, (s + 1) / 2, mix(u0, u1, f)), k * (s ? 1 : .9), sway * f, .35 + .5 * f + (s ? 0 : .25))) })
    for (let i = 0; i < n; i++) for (const s of [0, 1]) this.quad(row[i][s], row[i][s + 1], row[i + 1][s], row[i + 1][s + 1])
  }
  // A flat card round a middle: a and b are half its sides
  card(m, a, b, cell, n, dark, light, sway = 0, lay = .5) { const q = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([s, t]) => this.v([0, 1, 2].map(k => m[k] + a[k] * s + b[k] * t), [n[0] + a[0] * s * .8, n[1] + b[1] * t * .5, n[2] + a[2] * s * .8], spot(cell, (s + 1) / 2, (t + 1) / 2), t < 0 ? dark : light, sway * (t + 1) / 2, lay)); this.quad(...q) }
  // A plain part made of shapes.js
  // bark: how many sides the trunk has, its plates are painted on, there and back so that no seam shows
  solid(g, tone, sway = 0, lay = 0, bark = 0) { g = g.index ? g : g.clone(); const p = g.attributes.position, q = g.attributes.normal, o = this.pos.length / 3, own = g.attributes.color; for (let i = 0; i < p.count; i++) this.v([p.getX(i), p.getY(i), p.getZ(i)], [q.getX(i), q.getY(i), q.getZ(i)], bark ? spot(CELL.bark, 1 - Math.abs(i % (bark + 1) / bark * 2 - 1), Math.floor(i / (bark + 1)) % 2) : spot(CELL.plain, .5, .5), own ? new T.Color(own.getX(i), own.getY(i), own.getZ(i)) : typeof tone === 'function' ? tone(p.getX(i), p.getY(i), p.getZ(i), q.getY(i)).clone() : C(tone), sway, lay * Math.max(0, q.getY(i))); if (g.index) for (const i of g.index.array) this.idx.push(o + i); else for (let i = 0; i < p.count; i++) this.idx.push(o + i) }
  done() { const g = new T.BufferGeometry(); for (const [n, k] of [['pos', 3], ['nor', 3], ['uv', 2], ['col', 3], ['sway', 1], ['lay', 1]]) g.setAttribute({ pos: 'position', nor: 'normal', col: 'color' }[n] || n, new T.Float32BufferAttribute(this[n], k)); g.setIndex(this.idx); return g }
}

// A phone that cannot keep up gets less grass and fewer fine trees
let weak = false

// ---- What leaves are made of: they let the sun through, move in the wind and carry snow
const LIGHT = { uSun: { value: new T.Vector3() }, uShine: { value: new T.Color() } }
const leafy = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, alphaTest: .42, alphaToCoverage: true })
leafy.onBeforeCompile = s => {
  Object.assign(s.uniforms, LIGHT, { uNow: AIR.now })
  s.vertexShader = 'uniform float uNow; uniform vec3 uSun; attribute float sway, lay, frost; varying float vLay, vThrough;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vLay = frost * (lay + .25 * max(0., normal.y));
    { vec4 o = instanceMatrix[3]; float f = uNow * 1.3 + o.x * .21 + o.z * .17; transformed.x += (sin(f) + .4 * sin(f * 2.7 + position.y * 9.)) * .006 * position.y * position.y + sin(f * 2.3 + position.x * 40.) * .0028 * sway; transformed.y += sin(f * 1.9 + position.z * 34. + position.x * 21.) * .005 * sway;
      vec3 wp = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz; float b = max(0., dot(normalize(wp - cameraPosition), uSun)); vThrough = b * b * b * (.25 + sway); }`)
  s.fragmentShader = 'uniform vec3 uShine; varying float vLay, vThrough;\n' + s.fragmentShader
    .replace('#include <color_fragment>', '#include <color_fragment>\n{ float l = dot(diffuseColor.rgb, vec3(.3, .6, .1)); float w = smoothstep(.52, .74, vLay + (l - .14) * 1.1); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.84, .89, .96), w * .93); }')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uShine * vThrough * .34;')
    .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
}
function core(q, y0, y1, r, k = 1, sides = 6, lay = .44) { for (let i = 0; i < sides; i++) { const a = i / sides * 6.283, b = (i + 1) / sides * 6.283, m = (a + b) / 2, n = [Math.cos(m), .35, Math.sin(m)], u = i % 2 * .5, o = q.v([Math.cos(a) * r, y0, Math.sin(a) * r], n, spot(CELL.skirt, u, .3), k, 0, lay); q.v([Math.cos(b) * r, y0, Math.sin(b) * r], n, spot(CELL.skirt, u + .5, .3), k, 0, lay); q.v([0, y1, 0], n, spot(CELL.skirt, u + .25, .96), k * 1.5, 0, lay); q.idx.push(o, o + 2, o + 1) } }
const bark = C('#8a5a3c'), low = C('#5b4030'), warm = C('#b3693f'), t0 = new T.Color()
// A fir. wide: how far the lowest boughs reach, for a tree one metre high
function fir(seed, { wide, whorls, each, droop, foot }) {
  const r = W.random(seed), q = new Cards(); core(q, foot + .03, .92, wide * .34, 1.15)
  for (let w = 0; w < whorls; w++) {
    const t = w / (whorls - 1), y = mix(foot + .07, .955, t ** .9), R = mix(wide, .035, t ** .82) * (.9 + r() * .2), n = Math.round(mix(each, 4, t)), turn = r() * 6.3, d = droop * mix(1, .7, t)
    for (let k = 0; k < n; k++) { const f = turn + (k + r() * .4) / n * 6.283, l = R * (.8 + r() * .38), cs = Math.cos(f), sn = Math.sin(f), dy = d * (.8 + r() * .4), rib = [0, .5, 1].map(u => [cs * l * u, y + l * (.16 * u - dy * u * u), sn * l * u]), tone = .8 + r() * .28 - (1 - t) * .12; q.bough(rib, l * mix(.44, .6, t), .42, CELL.bough, [-sn, 0, cs], [cs * .75, .72, sn * .75], u => tone * mix(.5, 1.12, u), 1) }
  }
  for (const a of [0, 1.57]) q.card([0, .955, 0], [Math.cos(a) * .028, 0, Math.sin(a) * .028], [0, .05, 0], CELL.bough, [0, .8, 0], .8, 1.1, .3)
  q.solid(limb([[0, -.03, 0, .021], [0, .03, 0, .0145], [.002, .3, 0, .011], [0, .8, .001, .003]], 6), (x, y) => t0.copy(low).lerp(bark, smooth(0, .15, y)).multiplyScalar(1.25), 0, 0, 6); return q.done()
}
// A tall pine: a bare trunk, a few dead stubs, the crown of cushions high above
function pine(seed) {
  const r = W.random(seed), q = new Cards(), lean = (r() - .5) * .05, axis = y => [lean * Math.sin(y * 3), y, lean * .7 * Math.sin(y * 2.2)]
  q.solid(limb([[0, -.03, 0, .024], [0, .02, 0, .0165], ...[.2, .45, .7, .88].map((y, i) => { const p = axis(y); return [...p, .0145 - i * .0034] })], 7, 2), (x, y) => t0.copy(low).lerp(bark, smooth(0, .1, y)).lerp(warm, smooth(.3, .7, y) * .8).multiplyScalar(1.6), 0, 0, 7)
  for (let i = 0; i < 4; i++) { const y = .24 + i * .07 + r() * .03, a = r() * 6.3, p = axis(y); q.solid(limb([[...p, .004], [p[0] + Math.cos(a) * .05, y + .008, p[2] + Math.sin(a) * .05, .0014]], 4), '#6b5140') }
  const cushion = (m, s) => { for (let k = 0; k < 2; k++) { const a = r() * 3.1 + k * 1.5; q.card(m, [Math.cos(a) * s, 0, Math.sin(a) * s], [0, s * .82, 0], CELL.tuft, [m[0] * 2.2, .75, m[2] * 2.2], .62, 1.12, .8, .5) } const a = r() * 6; q.card([m[0], m[1] + s * .1, m[2]], [Math.cos(a) * s, s * .12, Math.sin(a) * s], [-Math.sin(a) * s, -s * .1, Math.cos(a) * s], CELL.tuft, [m[0] * 2, .9, m[2] * 2], .95, 1.1, .8, .7) }
  const N = 15; for (let i = 0; i < N; i++) { const t = i / (N - 1), y = mix(.52, .93, t), a = i * 2.4 + r() * .6, l = (.07 + .13 * Math.sin(Math.PI * (.22 + t * .68))) * (.8 + r() * .4), p = axis(y), e = [p[0] + Math.cos(a) * l, y + l * (.12 + t * .5), p[2] + Math.sin(a) * l]; q.solid(limb([[...p, .0052 * (1.2 - t)], [mix(p[0], e[0], .55), y + l * .05, mix(p[2], e[2], .55), .0035], [...e, .0015]], 4), '#8f5d3e'); cushion(e, .082 + r() * .02); if (l > .12) cushion([mix(p[0], e[0], .55) + (r() - .5) * .05, y + l * .12, mix(p[2], e[2], .55) + (r() - .5) * .05], .068) }
  const p = axis(.95); cushion([p[0], .945, p[2]], .075); return q.done()
}
// The same from afar
function farFir({ wide, foot }) {
  const q = new Cards(); core(q, foot, .93, wide * .52, 1, 5); for (let w = 0; w < 5; w++) { const t = w / 5, y1 = mix(foot + .24, 1.0, t ** .9), y0 = y1 - mix(.27, .17, t), R = mix(wide * .95, .06, t ** .85), n = 6, a0 = w * .5; for (let i = 0; i < n; i++) { const c = [0, 1].map(k => { const a = a0 + (i + k) / n * 6.283; return [Math.cos(a), Math.sin(a)] }), m = [(c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2], u = [i % 2 * .5, i % 2 * .5 + .5], ids = []; for (const top of [0, 1]) for (const k of [0, 1]) ids.push(q.v([c[k][0] * R * (top ? .16 : 1), top ? y1 : y0, c[k][1] * R * (top ? .16 : 1)], [m[0], .7, m[1]], spot(CELL.skirt, u[k], top ? .8 : 0), top ? .75 : 1.25, top ? 0 : .6, top ? .2 : .62)); q.quad(...ids) } } q.solid(limb([[0, -.03, 0, .017], [0, foot + .1, 0, .012]], 4), '#5b4030'); return q.done()
}
function farPine() { const q = new Cards(), r = W.random(5); q.solid(limb([[0, -.03, 0, .017], [0, .6, 0, .011], [0, .9, 0, .004]], 4), (x, y) => t0.copy(low).lerp(warm, smooth(.1, .6, y) * .8)); for (const [x, y, z, s] of [[.09, .6, .02, .13], [-.08, .68, .05, .14], [.02, .74, -.09, .14], [.05, .84, .05, .12], [-.01, .92, 0, .1]]) for (let k = 0; k < 2; k++) { const a = r() * 3 + k * 1.57; q.card([x, y, z], [Math.cos(a) * s, 0, Math.sin(a) * s], [0, s * .72, 0], CELL.tuft, [x * 3, .8, z * 3], .7, 1.1, .5, .55) } return q.done() }
// A dead tree of the swamp: a crooked trunk, a few bare arms, beards of moss
function snag(seed) {
  const rnd = W.random(seed), P = [], q = new Cards(), old = C('#857a6b'), wet = C('#4a4537'), tips = []
  const arm = (x, y, z, a, l, r, deep) => { const n = 4, L = [[x, y, z, r]]; let b = a, up = .35 + rnd() * .5; for (let i = 1; i <= n; i++) { b += (rnd() - .5) * .9; up += (rnd() - .4) * .4; const k = l / n; x += Math.cos(b) * k; z += Math.sin(b) * k; y += up * k; L.push([x, y, z, r * (1 - i / n * .85)]) } P.push(limb(L, 5)); tips.push([L[2], b], [L[3], b + .5]); if (deep) for (let i = 0; i < 2; i++) { const o = L[2 + i]; arm(o[0], o[1], o[2], b + (rnd() - .5) * 2.4, l * .45, r * .45, 0) } }
  P.push(limb([[0, -.06, 0, .05], [.012, .1, 0, .032], [-.015, .4, .02, .025], [.03, .7, .005, .016], [.01, .98, .03, .005]], 7, 2)); for (let i = 0; i < 5; i++) P.push(limb([[0, .05, 0, .02], [Math.cos(i * 1.3) * .07, .01, Math.sin(i * 1.3) * .07, .012], [Math.cos(i * 1.3) * .12, -.05, Math.sin(i * 1.3) * .12, .006]], 4)); for (let i = 0; i < 6; i++) arm(0, .32 + i * .1, 0, i * 2.4 + rnd(), .28 - i * .025, .012, i < 4 ? 1 : 0)
  for (const g of P) q.solid(g, (x, y) => t0.copy(wet).lerp(old, smooth(0, .35, y)).multiplyScalar(1.15), 0, 0, g === P[0] ? 7 : 0); for (const [p, a] of tips) if (rnd() < .6) { const s = .035 + rnd() * .03, h = .05 + rnd() * .06; q.card([p[0], p[1] - h, p[2]], [Math.cos(a) * s, 0, Math.sin(a) * s], [0, h, 0], CELL.moss, [0, 1, 0], .8, 1, 0, 0); } return q.done()
}

// ---- Which things are drawn is looked up again when the eye has moved or turned. What is behind the back is left out
const watcher = (go, turn = .2) => { const at = new T.Vector3(1e9, 0, 0), way = new T.Vector3(), f = new T.Vector3(); return (eye, move) => { f.set(0, 0, -1).applyQuaternion(eye.quaternion); f.y = 0; if (f.lengthSq() < .02) f.set(0, 0, -1); f.normalize(); if (at.distanceToSquared(eye.position) < move * move && way.dot(f) > Math.cos(turn)) return; at.copy(eye.position); way.copy(f); go(eye.position, f) } }
const instanced = (scene, g, mat, n, shadow) => { g.setAttribute('frost', new T.InstancedBufferAttribute(new Float32Array(n), 1)); const m = new T.InstancedMesh(g, mat, n); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; m.renderOrder = 1; m.count = 0; m.setColorAt(0, new T.Color()); m.most = n; scene.add(m); return m }
const flush = m => { for (const b of [m.instanceMatrix, m.instanceColor, m.geometry.attributes.frost]) { b.clearUpdateRanges(); b.addUpdateRange(0, m.count * b.itemSize); b.needsUpdate = true } }

function trees(scene, phone) {
  // A wider wood behind the one that one can touch
  const back = [], rnd = W.random(411); for (let n = 0; n < 120000 && back.length < (phone ? 5000 : 7400); n++) { const x = W.X0 + 6 + rnd() * (W.NX - 12), z = W.Z0 + 6 + rnd() * (W.NZ - 12); { const f = W.far(x, z); if (f < 61 || f > 210) continue } const h = W.height(x, z); if (h < W.WATER + .8 || W.normal(x, z, 1.5).y < .74 || W.swampy(x, z) > .5 || fbm(x * .03 + 50, z * .03, 3) < .4 || h > 78) continue; back.push({ x, z, y: h - .15, h: 7 + rnd() * 9, kind: 0, look: W.woods(x, z), a: rnd() * 6.3 }) }
  const ALL = [...W.TREES, ...back], NEAR = phone ? 40 : 60, q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3(), mats = ALL.map(t => { const m = new T.Matrix4(), fat = t.kind || t.look === 2 ? 1 : .85 + noise(t.x, t.z) * .45; return m.compose(p.set(t.x, t.y, t.z), q.setFromAxisAngle(UP, t.a), s.set(t.h * fat, t.h, t.h * fat)) })
  const FULL = { wide: .25, whorls: 13, each: 8, droop: .62, foot: .06 }, SLIM = { wide: .15, whorls: 14, each: 7, droop: .8, foot: .05 }, most = phone ? 90 : 170
  const make = (g, n, shadow) => instanced(scene, g, leafy, n, shadow), near = [[1, 2].map(i => make(fir(i * 31, FULL), most, true)), [make(fir(77, SLIM), most, true)], [1, 2].map(i => make(pine(i * 13), most, true))], dead = [1, 2].map(i => make(snag(i * 17), 60, true)), away = [make(farFir(FULL), 2200, false), make(farFir(SLIM), 1300, false), make(farPine(), 1600, false)], all = [...near.flat(), ...dead, ...away]
  const tints = ALL.map(t => { const n = noise(t.x * .3, t.z * .3), k = noise(t.x * .03 + 9, t.z * .03); return t.kind ? new T.Color(1, 1, 1) : new T.Color(.78 + n * .34 + k * .14, .86 + n * .2 + k * .06, .8 + n * .1) }), frost = ALL.map(t => t.kind ? 0 : smooth(.2, .75, W.snowy(t.x, t.z, t.y + 1)) * (t.look === 2 ? .52 + noise(t.x, t.z) * .22 : .72 + noise(t.x, t.z) * .3))
  const seen = new Uint32Array(ALL.length), put = (m, i) => { if (m.count >= m.most) return; const n = m.count++; m.setMatrixAt(n, mats[i]); m.setColorAt(n, tints[i]); m.geometry.attributes.frost.array[n] = frost[i] }
  return watcher((eye, f) => {
    for (const m of all) m.count = 0; let n = 0; for (let i = 0; i < ALL.length; i++) { const t = ALL[i], x = t.x - eye.x, z = t.z - eye.z, d = Math.hypot(x, z); if (d > 420 || d > 34 && x * f.x + z * f.z < d * .3) continue; seen[n++] = Math.round(d * 32) * 16384 + i }
    // The nearest first: what stands behind them need not be painted
    seen.subarray(0, n).sort(); for (let k = 0; k < n; k++) { const i = seen[k] % 16384, t = ALL[i], d = Math.floor(seen[k] / 16384) / 32; if (t.kind) { if (d < 120) put(dead[i & 1], i) } else if (d < (weak ? 28 : NEAR)) { const l = near[t.look]; put(l[i % l.length], i) } else put(away[t.look], i) }
    all.forEach(flush)
  })
}

// ---- Under the trees: shrubs, ferns, flowers, reeds, lily pads, stumps and logs, each in its fixed place
const cross = (cell, w, h, n = 2, sink = .04) => { const q = new Cards(); for (let i = 0; i < n; i++) { const a = i / n * 3.14; q.card([0, h / 2 - sink, 0], [Math.cos(a) * w / 2, 0, Math.sin(a) * w / 2], [0, h / 2, 0], cell, [0, 1, 0], .72, 1.08, .6, .3) } return q.done() }
const KIND = {
  bush: { far: 75, most: 260, shadow: true, make() {
    // Four heads of leaves of different size, leaning apart
    const q = new Cards(), r = W.random(3); for (const [x, z, k, h] of [[0, 0, .72, .1], [.46, .2, .5, 0], [-.4, .3, .56, .02], [.02, -.46, .48, .04]]) {
      core(q, h - .1, h + k * .8, k * .4, .85); for (let i = 0; i < 4; i++) { const a = i * 1.57 + r() * .9, u = Math.cos(a), v = Math.sin(a), l = k * .36, w = k * (.62 + r() * .2); q.card([x + u * l, h + k * (.46 + r() * .16), z + v * l], [-v * w, (r() - .5) * .2 * k, u * w], [u * k * .3, k * .56, v * k * .3], CELL.bush, [u * 2 + x, .9, v * 2 + z], .5, 1.1, .5) }
      const a = r() * 3; q.card([x, h + k * .84, z], [Math.cos(a) * k * .6, .06, Math.sin(a) * k * .6], [Math.sin(a) * k * .2, k * .5, -Math.cos(a) * k * .2], CELL.bush, [0, 1, 0], .7, 1.18, .6, .8) } return q.done() } },
  fern: { far: 40, most: 260, make() { const q = new Cards(); for (let i = 0; i < 8; i++) { const a = i * .785 + (i % 3) * .14, l = .62 + (i % 3) * .1, cs = Math.cos(a), sn = Math.sin(a); q.bough([[cs * .03, -.03, sn * .03], [cs * l * .45, l * .55, sn * l * .45], [cs * l, l * .42, sn * l]], .2, .15, CELL.fern, [-sn, 0, cs], [cs * .3, .9, sn * .3], u => mix(.55, 1.08, u), .8) } return q.done() } },
  reed: { far: 80, most: 260, make: () => cross(CELL.reed, 1.2, 1.9, 3) }, twigs: { far: 80, most: 160, shadow: true, make: () => cross(CELL.twigs, 1.5, 1.25, 3, .08) }, weed: { far: 45, most: 240, make: () => cross(CELL.weed, .95, .95, 2) },
  daisy: { far: 38, most: 220, make: () => cross(CELL.daisy, .55, .46) }, bell: { far: 45, most: 200, make: () => cross(CELL.bell, .6, .72) }, heath: { far: 45, most: 220, make: () => cross(CELL.heath, .8, .55, 3) },
  pad: { far: 60, most: 160, make() { const q = new Cards(); q.card([0, 0, 0], [.8, 0, 0], [0, 0, -.8], CELL.pad, [0, 1, 0], 1, 1, 0, 0); return q.done() } },
  stump: { far: 60, most: 60, shadow: true, make() { const q = new Cards(); q.solid(limb([[0, -.1, 0, .42], [0, .05, 0, .3], [.01, .42, 0, .25]], 11), (x, y, z) => t0.copy(low).lerp(bark, smooth(0, .4, y) * (.6 + .4 * Math.sin(Math.atan2(x, z) * 9) ** 2)).multiplyScalar(1.3), 0, .9, 11); q.solid(limb([[.01, .41, 0, .235], [.01, .43, 0, .23]], 11), '#d3a56c'); q.solid(limb([[.01, .43, 0, .14], [.01, .436, 0, .135]], 9), '#b98450'); for (let i = 0; i < 4; i++) { const a = i * 1.7; q.solid(limb([[Math.cos(a) * .2, .08, Math.sin(a) * .2, .1], [Math.cos(a) * .55, -.06, Math.sin(a) * .55, .05]], 5), '#5f4634') } q.card([.24, .3, .14], [.12, 0, -.1], [0, .1, 0], CELL.bush, [0, 1, 0], .8, 1); return q.done() } },
  log: { far: 70, most: 40, shadow: true, make() { const q = new Cards(); q.solid(limb([[0, .2, -2.3, .27], [.05, .2, -.6, .25], [-.04, .22, 1, .22], [.05, .2, 2.4, .17]], 10, 2), (x, y, z, n) => t0.copy(low).lerp(bark, .35 + .4 * noise(x * 9 + 4, z * 3)).lerp(C('#6f8440'), smooth(.3, .8, n) * smooth(.35, .6, noise(z * 1.2, x * 3 + 7)) * .85).multiplyScalar(1.25), 0, .95, 10); q.solid(limb([[0, .2, -2.31, .22], [0, .2, -2.33, .21]], 10), '#c99a62'); for (const [z, a, l] of [[-1.2, .7, .5], [.4, 2.4, .7], [1.5, .3, .45]]) q.solid(limb([[0, .28, z, .05], [Math.cos(a) * l, .3 + Math.sin(a) * l, z + .2, .02]], 5), '#6b4b36'); for (const z of [-1.7, -.2, 1.1]) q.card([.2, .16, z], [0, 0, .3], [.05, .2, 0], CELL.fern, [.6, .8, 0], .6, 1, .3); return q.done() } },
  cap: { far: 26, most: 60, make() { const q = new Cards(), ball = new T.SphereGeometry(1, 9, 5, 0, 6.3, 0, 1.6); for (const [x, z, s] of [[0, 0, 1], [.13, .06, .7], [-.07, .13, .55]]) { q.solid(limb([[x, -.03, z, .022 * s], [x, .11 * s, z, .018 * s]], 6), '#efe4cd'); q.solid(ball.clone().scale(.075 * s, .055 * s, .075 * s).translate(x, .1 * s, z), '#b5502c') } return q.done() } },
}
const near = (list, x, z, r) => list.some(t => Math.abs(t.x - x) < r && Math.abs(t.z - z) < r)
// What grows at a point: [kind, size]
function growth(x, z, r) {
  const f = W.far(x, z); if (f < 4.3) return; const h = W.height(x, z), bog = W.swampy(x, z); if (h < W.WATER - .02) return bog > .3 && h > W.WATER - 1.3 ? r() < .34 ? ['pad', .7 + r() * .7] : r() < .1 ? ['reed', .8 + r() * .4] : 0 : 0
  if (W.pond(x, z) < 1.25) return W.pond(x, z) > 1.06 && r() < .3 ? ['twigs', .6 + r() * .4] : 0; const S = Object.values(W.SITES); for (const t of S) if (Math.hypot(t.x - x, t.z - z) < t.r * .8 && t !== W.SITES.barn) return r() < .05 ? ['weed', .5 + r() * .4] : 0; if (Math.hypot(W.SITES.barn.x - x, W.SITES.barn.z - z) < 7.9) return 0; for (const t of S) if (Math.hypot(t.x - x, t.z - z) < t.r * .8) return r() < .05 ? ['weed', .5 + r() * .4] : 0
  { const c = W.at(9); if (Math.hypot(x - c.x, z - c.z) < 13) return r() < .07 ? ['daisy', .8 + r() * .4] : 0 }
  const ny = W.normal(x, z, .8).y; if (ny < .74) return; if (W.HOUSES.some(t => Math.hypot(t.x - x, t.z - z) < 5.4)) return; const a = noise(x * .09 + 3, z * .09), b = noise(x * .12 + 70, z * .12 + 9), wood = noise(x * .06 + 50, z * .06), k = r(), town = W.along(x, z) > W.PLACE.town - 8 && W.along(x, z) < W.PLACE.gate && f < 24
  if (W.snowy(x, z, h) > .42) return a > .56 && k < .3 ? ['twigs', .6 + r() * .7] : k < .012 ? ['log', .7 + r() * .5] : k < .03 ? ['stump', .8 + r() * .4] : 0
  if (h < W.WATER + .75) return bog > .15 || b > .45 ? k < .42 ? ['reed', .75 + r() * .5] : 0 : 0
  if (bog > .25) return k < .13 ? ['reed', .6 + r() * .4] : k < .26 ? ['fern', .9 + r() * .7] : k < .32 && a > .45 ? ['bush', .6 + r() * .6] : k < .42 && b > .5 ? ['heath', .9 + r() * .5] : k < .445 ? ['log', .8 + r() * .4] : k < .47 ? ['stump', 1] : 0
  if (town) return k < .16 ? ['weed', .8 + r() * .5] : k < .19 ? ['bush', .7 + r() * .5] : 0
  if (W.golden(x, z) > .5) return a > .66 && k < .2 ? ['bush', .6 + r() * .8] : b > .68 && k < .3 ? ['heath', .9 + r() * .5] : k < .1 ? ['weed', 1 + r() * .6] : 0
  if (a > .62 && k < .2) return ['bush', .5 + r() * r() * 1.3]; if (a > .56 && k < .3) return ['fern', .9 + r() * .8]; if (b > .66 && f < 30) return k < .5 ? ['daisy', .8 + r() * .5] : 0; if (b < .27) return k < .5 ? ['bell', .8 + r() * .5] : 0; if (a < .27) return k < .4 ? ['weed', .8 + r() * .5] : 0
  if (wood > .42) return k < .15 ? ['fern', .8 + r() * .7] : k < .185 ? ['bush', .5 + r() * .5] : k < .2 ? ['stump', .7 + r() * .5] : k < .209 ? ['log', .7 + r() * .5] : k < .225 ? ['cap', .8 + r()] : 0
  return k < .05 ? ['heath', .8 + r() * .5] : k < .1 ? ['weed', .6 + r() * .5] : k < .115 ? ['bush', .5 + r() * .5] : 0
}
function undergrowth(scene) {
  const M = Object.fromEntries(Object.entries(KIND).map(([k, d]) => [k, instanced(scene, d.make(), leafy, d.most, !!d.shadow)])), B = 16, cells = new Map(), m = new T.Matrix4(), q = new T.Quaternion(), lean = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3(), n = new T.Vector3()
  const grow = (I, J) => { const r = W.random(I * 7919 + J * 104729 + 17), out = [], step = 1.45, X = I * B, Z = J * B; if (W.FAR[0] === undefined || X < W.X0 - B || Z < W.Z0 - B || X > W.X0 + W.NX || Z > W.Z0 + W.NZ) return out; for (let u = 0; u < B; u += step) for (let v = 0; v < B; v += step) { const x = X + u + r() * step, z = Z + v + r() * step, g = growth(x, z, r); if (!g) continue; const [kind, size] = g, y = kind === 'pad' ? W.WATER + .025 : W.height(x, z), w = W.normal(x, z); q.setFromAxisAngle(UP, r() * 6.283); if (kind !== 'pad') q.premultiply(lean.setFromUnitVectors(UP, n.set(w.x, w.y, w.z).lerp(UP, kind === 'log' ? 0 : .5).normalize())); m.compose(p.set(x, y, z), q, s.set(size * (.9 + r() * .2), size, size)); const t = .84 + r() * .3; out.push({ kind, x, z, mat: m.toArray(), r: t * (.9 + r() * .2), g: t, b: t * .92, frost: smooth(.3, .7, W.snowy(x, z, y)) }) } return out }
  const get = (I, J) => { const k = I * 4096 + J; let c = cells.get(k); if (!c) cells.set(k, c = grow(I, J)); return c }, order = [...Array(121)].map((_, i) => [i % 11 - 5, Math.floor(i / 11) - 5]).sort((a, b) => Math.hypot(...a) - Math.hypot(...b))
  return watcher((eye, f) => {
    const I = Math.floor(eye.x / B), J = Math.floor(eye.z / B); for (const k in M) M[k].count = 0
    for (const [i, j] of order) { const cx = (I + i + .5) * B - eye.x, cz = (J + j + .5) * B - eye.z; if (Math.hypot(cx, cz) > 24 && cx * f.x + cz * f.z < -6) continue; for (const o of get(I + i, J + j)) { const x = o.x - eye.x, z = o.z - eye.z, d = Math.hypot(x, z), g = M[o.kind]; if (d > KIND[o.kind].far * (weak ? .6 : 1) || g.count >= g.most || d > 14 && x * f.x + z * f.z < d * .25) continue; const c = g.count++; g.instanceMatrix.array.set(o.mat, c * 16); g.instanceColor.array.set([o.r, o.g, o.b], c * 3); g.geometry.attributes.frost.array[c] = o.frost } }
    for (const k in M) flush(M[k])
  }, .24)
}

// ---- Grass: tufts round the eye. At the foot they have the colour of the ground below them, so that the two flow into one another
const reach0 = { value: 0 }
function meadow(scene, phone, lawn) {
  const pos = [], tip = [], idx = [], r = W.random(4), blades = phone ? 9 : 13; for (let k = 0; k < blades; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * .3, x = Math.cos(a) * d, z = Math.sin(a) * d, h = .2 + r() * .24, f = r() * 6.283, w = .02 + r() * .016, lx = Math.cos(a) * h * (.3 + r() * .5), lz = Math.sin(a) * h * (.3 + r() * .5), dx = Math.cos(f) * w, dz = Math.sin(f) * w, o = pos.length / 3; pos.push(x - dx, -.04, z - dz, x + dx, -.04, z + dz, x + lx * .4 - dx * .75, h * .62, z + lz * .4 - dz * .75, x + lx * .4 + dx * .75, h * .62, z + lz * .4 + dz * .75, x + lx, h, z + lz); tip.push(0, 0, .55, .55, 1); idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4) }
  const B = 6, R = phone ? 32 : 42, most = phone ? 6000 : 12000, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('tip', new T.Float32BufferAttribute(tip, 1)); g.setIndex(idx); const spot = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4), kin = new T.InstancedBufferAttribute(new Float32Array(most * 3), 3); g.setAttribute('spot', spot); g.setAttribute('kin', kin); g.instanceCount = 0
  const mat = new T.MeshLambertMaterial({ side: T.DoubleSide }); mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, LIGHT, lawn, { uNow: AIR.now, uReach: reach0 })
    s.vertexShader = 'uniform float uNow, uReach; uniform vec3 uSun, uLawnA, uLawnB; uniform sampler2D uGrain; attribute float tip; attribute vec4 spot; attribute vec3 kin; varying vec3 vGrass; varying float vThrough;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed; { float cs = cos(spot.w), sn = sin(spot.w), d = distance(cameraPosition.xz, spot.xz), k = kin.x * smoothstep(uReach, uReach * .72, d); vec3 p = position * vec3(k * 1.15, k, k * 1.15); transformed = spot.xyz + vec3(p.x * cs - p.z * sn, p.y, p.x * sn + p.z * cs);
      float f = uNow * 1.8 + spot.x * .5 + spot.z * .4; transformed.x += (sin(f) + .5 * sin(f * 2.3)) * .05 * tip * tip * k; transformed.z += cos(f * .8) * .04 * tip * tip * k;
      vec4 g = textureLod(uGrain, spot.xz * .11, 1.), wide = textureLod(uGrain, spot.xz * .013, 0.); vGrass = mix(uLawnA, uLawnB, smoothstep(.3, .7, wide.r * .6 + g.b * .5)) * (.72 + .55 * g.g); vGrass = mix(vGrass, vec3(.34, .27, .1), kin.y); vGrass = mix(vGrass, mix(vec3(.8, .47, .1), vec3(.5, .25, .05), smoothstep(.3, .7, wide.r * .6 + g.b * .5)) * (.75 + .5 * g.g), kin.z); vGrass *= mix(.72, 1.42, tip); vGrass += vec3(.05, .045, 0.) * tip;
      float b = max(0., dot(normalize(transformed - cameraPosition), uSun)); vThrough = b * b * tip; }`)
    s.fragmentShader = 'uniform vec3 uShine; varying vec3 vGrass; varying float vThrough;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = vGrass;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vGrass * uShine * vThrough * .3;').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
  }
  const m = new T.Mesh(g, mat); reach0.value = R; m.frustumCulled = false; m.renderOrder = 1; m.receiveShadow = true; scene.add(m); const cells = new Map(), step = .47
  const grow = (I, J) => { const r = W.random(I * 6151 + J * 24593 + 3), A = [], K = [], cx = (I + .5) * B, cz = (J + .5) * B; if (W.far(cx, cz) > 90) return { n: 0 }; for (let u = 0; u < B; u += step) for (let v = 0; v < B; v += step) {
    const x = I * B + u + r() * step, z = J * B + v + r() * step, a = r(), b = r(), f = W.far(x, z); if (f < 2.7 + b * 1.9) continue; const h = W.height(x, z); if (h < W.WATER + .55) continue; const gold = W.golden(x, z), patch = fbm(x * .14 + 9, z * .14, 2) + gold * .3; if (patch < .3 + (f < 5 ? .12 : 0) || a > .35 + patch) continue; if (W.normal(x, z).y < .8) continue
    const s = W.along(x, z), P = W.PLACE; if (s > P.hole - 3 && s < P.out + 3 && f < 6 || s > P.span - 44 && s < P.span + 44 && f < 4 || s > P.climb - 1 && s < P.top && f < 8 || W.snowy(x, z, h) > .3 || W.pond(x, z) < 1.2) continue; const bog = W.swampy(x, z), town = s > P.town - 8 && s < P.gate && f < 22; let bare = 0; if (Math.hypot(W.SITES.barn.x - x, W.SITES.barn.z - z) < 7.9) continue; for (const k in W.SITES) if (Math.hypot(W.SITES[k].x - x, W.SITES[k].z - z) < W.SITES[k].r * .75) bare = 1; if (bare && b < .8) continue
    A.push(x, h, z, b * 6.283); K.push((.7 + b * .55) * (.62 + patch * .9) * (1 + bog * .6 + gold * .75 * smooth(3.5, 7.5, f)) * (f < 6 ? .72 : 1), clamp((noise(x * .09, z * .09 + 40) - .62) * 1.6, 0, .5) + bog * .3 + (town ? .3 : 0), gold) } return { n: A.length / 4, A: new Float32Array(A), K: new Float32Array(K) } }
  const reach = Math.ceil(R / B), order = []; for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) order.push([i, j]); order.sort((a, b) => Math.hypot(...a) - Math.hypot(...b))
  return watcher((eye, f) => {
    let n = 0; const I = Math.floor(eye.x / B), J = Math.floor(eye.z / B), far = reach0.value = weak ? R * .55 : R; if (cells.size > 900) cells.clear()
    for (const [i, j] of order) { const x = (I + i + .5) * B - eye.x, z = (J + j + .5) * B - eye.z, d = Math.hypot(x, z); if (d > far + 4 || d > 9 && x * f.x + z * f.z < d * .3 - 3) continue; const k = (I + i) * 4096 + J + j; let c = cells.get(k); if (!c) cells.set(k, c = grow(I + i, J + j)); if (!c.n) continue; const t = Math.min(c.n, most - n); spot.array.set(t < c.n ? c.A.subarray(0, t * 4) : c.A, n * 4); kin.array.set(t < c.n ? c.K.subarray(0, t * 3) : c.K, n * 3); n += t; if (n >= most) break }
    g.instanceCount = n; for (const a of [spot, kin]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true }
  })
}
export function createWood(scene, phone, lawn) {
  leafy.map = createLeaves(); const a = trees(scene, phone), b = undergrowth(scene), c = meadow(scene, phone, lawn); let n = 0
  return (eye, now, slow) => { weak = slow; LIGHT.uSun.value.copy(now.sun); LIGHT.uShine.value.copy(now.light).multiplyScalar(now.power / 3); n++; if (n < 4 || n % 3 === 0) a(eye, 3); if (n < 4 || n % 3 === 1) b(eye, 3); if (n < 4 || n % 3 === 2) c(eye, 2) }
}
