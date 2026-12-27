// Inside the camper: panelled walls, a vaulted white ceiling, a shag carpet, the dinette, the kitchen, the bed and the cab.
// Everything of wood, wool and cloth is one mesh. Its shade in the corners is worked out once, at the start
import * as T from 'three'
import { geometry, box, round, tube, ball, ring, limb, slab, soft, lathe, canvas, smoothed } from './shapes.js'
import { BOXES, DOOR, HATCH, STOVE } from './kinds.js'
import { SKIN } from './land.js'
import { furnish, lively, print, paper } from './fittings.js'

export const HUE = { wall: '#c39a68', panel: '#93683f', dark: '#5f4129', table: '#e3ac5c', rug: '#b3673a', ceil: '#f7f0df', leather: '#8f6d55', seat: '#b8632f', top: '#dccba6', steel: '#aca89d', black: '#24201e', bronze: '#665a4e', cream: '#ead9ad', rust: '#90482a' }
const I = 1.06, REAR = 2.98, FRONT = -2.94, HIGH = 1.995
export const vault = x => HIGH - .15 * Math.pow(Math.abs(x) / I, 2.6)                                 // how high the ceiling is x metres from the middle
export const lean = y => -2.985 + .2 * (y - .83) / .94 + .055                                          // the inner side of the slanted windscreen

// ---- A flat sheet cut into small cells, so that light and shade can differ over it. holes: [u0, u1, v0, v1]; at(u, v): the place in the camper
export function sheet(u0, u1, v0, v1, step, holes, at, flip) {
  const cuts = (a, b, k) => { const o = [a, b]; for (const h of holes) for (const x of [h[k], h[k + 1]]) if (x > a && x < b) o.push(x); o.sort((x, y) => x - y); const r = [a]; for (let i = 1; i < o.length; i++) { const g = o[i] - o[i - 1], n = Math.ceil(g / step - .01); if (g > 1e-6) for (let j = 1; j <= n; j++) r.push(o[i - 1] + g * j / n) } return r }
  const U = cuts(u0, u1, 0), V = cuts(v0, v1, 2), pos = [], idx = [], w = V.length; for (const u of U) for (const v of V) pos.push(...at(u, v))
  for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < w - 1; j++) { const u = (U[i] + U[i + 1]) / 2, v = (V[j] + V[j + 1]) / 2; if (holes.some(h => u > h[0] && u < h[1] && v > h[2] && v < h[3])) continue; const a = i * w + j, b = a + w; flip ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g
}

// ---- Shade: how much of the room a point sees. Rays against the boxes one also bumps into
const SOLID = [...BOXES.slice(10), [.17, .14, .8, .9, 1.79, .33], [.17, .14, .88, -.9, 1.79, -.4]].map(([a, b, c, x, y, z]) => [x - a, x + a, y - b, y + b, z - c, z + c]).filter(b => b[2] < 1.95)
const RAYS = [...Array(18)].map((_, i) => { const r = Math.sqrt((i + .5) / 18), a = i * 2.39996; return [Math.cos(a) * r, Math.sin(a) * r, Math.sqrt(1 - r * r)] })
const seen = new Map()
function shade(p, n) {
  const key = Math.round(p.x * 40) + ',' + Math.round(p.y * 40) + ',' + Math.round(p.z * 40) + ',' + Math.round(n.x * 2) + ',' + Math.round(n.y * 2) + ',' + Math.round(n.z * 2), old = seen.get(key); if (old !== undefined) return old
  const ox = p.x + n.x * .02, oy = p.y + n.y * .02, oz = p.z + n.z * .02, t = Math.abs(n.y) > .9 ? [1, 0, 0] : [0, 1, 0]; let ax = t[1] * n.z - t[2] * n.y, ay = t[2] * n.x - t[0] * n.z, az = t[0] * n.y - t[1] * n.x; const l = Math.hypot(ax, ay, az); ax /= l; ay /= l; az /= l; const bx = n.y * az - n.z * ay, by = n.z * ax - n.x * az, bz = n.x * ay - n.y * ax; let sum = 0
  for (const [a, b, c] of RAYS) {
    const dx = ax * a + bx * b + n.x * c, dy = ay * a + by * b + n.y * c, dz = az * a + bz * b + n.z * c; let near = .9
    const wall = (o, d, lo, hi) => { const k = d > 0 ? (hi - o) / d : d < 0 ? (lo - o) / d : 9; if (k > 0 && k < near) near = k }; wall(ox, dx, -I, I); wall(oy, dy, 0, 1.95); wall(oz, dz, FRONT, REAR)
    for (const s of SOLID) { if (ox > s[0] && ox < s[1] && oy > s[2] && oy < s[3] && oz > s[4] && oz < s[5]) continue; const x1 = (s[0] - ox) / dx, x2 = (s[1] - ox) / dx, y1 = (s[2] - oy) / dy, y2 = (s[3] - oy) / dy, z1 = (s[4] - oz) / dz, z2 = (s[5] - oz) / dz, lo = Math.max(Math.min(x1, x2), Math.min(y1, y2), Math.min(z1, z2)), hi = Math.min(Math.max(x1, x2), Math.max(y1, y2), Math.max(z1, z2)); if (hi > Math.max(lo, 0) && lo < near) near = Math.max(0, lo) }
    sum += near / .9
  }
  const v = .3 + .7 * Math.pow(sum / RAYS.length, .8); seen.set(key, v); return v
}
// Large flat faces are cut until no edge is longer than most: shade sits in the corners of triangles
function fine(g, most = .36) {
  const P = g.attributes.position.array, Q = g.attributes.normal.array, D = g.attributes.color.array, pos = [], nor = [], col = [], n = P.length / 3, at = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2], Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2], D[i * 3], D[i * 3 + 1], D[i * 3 + 2]], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  const thin = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / Math.max(far(a, b), far(b, c), far(c, a)) }     // the edges of boxes are long and narrow: they stay whole
  const cut = (a, b, c) => { const x = far(a, b), y = far(b, c), z = far(c, a), m = Math.max(x, y, z); if (m < most || thin(a, b, c) < .03) { for (const v of [a, b, c]) { pos.push(v[0], v[1], v[2]); nor.push(v[3], v[4], v[5]); col.push(v[6], v[7], v[8]) } return } if (m > x) return m === y ? cut(b, c, a) : cut(c, a, b); const h = a.map((v, i) => (v + b[i]) / 2); cut(a, h, c); cut(h, b, c) }
  let big = false; for (let i = 0; i < n && !big; i += 3) { const [a, b, c] = [at(i), at(i + 1), at(i + 2)]; big = Math.max(far(a, b), far(b, c), far(c, a)) >= most } if (!big) return g
  for (let i = 0; i < n; i += 3) cut(at(i), at(i + 1), at(i + 2)); const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); o.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return o
}
// ---- Parts as in shapes.js, with more in the last field: k what it is made of (wood, rug, cloth), g along which axis the grain runs, planks: how wide the boards are, lit: no shade
const KIND = { wood: [1, 0, 0], rug: [0, 1, 0], cloth: [0, 0, 1] }, SCALE = { wood: .95, rug: .62, cloth: .34 }
export function dress(parts) {
  const G = parts.map(p => fine(geometry([p]))), n = G.reduce((s, g) => s + g.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2), kind = new Float32Array(n * 4), p = new T.Vector3(), q = new T.Vector3(), f = new T.Vector3(), e = new T.Vector3(); let k = 0
  parts.forEach((part, i) => {
    const g = G[i], P = g.attributes.position.array, Q = g.attributes.normal.array, D = g.attributes.color.array, o = part[8] || {}, c = g.attributes.position.count, is = KIND[o.k] || [0, 0, 0], size = SCALE[o.k] || 1, grain = 'xyz'.indexOf(o.g || 'y')
    g.computeBoundingSphere(); const small = g.boundingSphere.radius < .09, all = small ? shade(g.boundingSphere.center, e.set(0, 1, 0)) : 1
    for (let j = 0; j < c; j++) {
      const a = j * 3, b = (k + j) * 3; if (j % 3 === 0) { p.fromArray(P, a); q.fromArray(P, a + 3).sub(p); e.fromArray(P, a + 6).sub(p); f.crossVectors(q, e) } const w = [Math.abs(f.x), Math.abs(f.y), Math.abs(f.z)], d = w[0] >= w[1] && w[0] >= w[2] ? 0 : w[1] >= w[2] ? 1 : 2, along = grain !== d ? grain : d === 2 ? 0 : 2, across = 3 - d - along
      p.fromArray(P, a); q.fromArray(Q, a); const s = o.lit ? 1 : small ? all : shade(p, q); for (let m = 0; m < 3; m++) { pos[b + m] = P[a + m]; nor[b + m] = Q[a + m]; col[b + m] = D[a + m] * s }
      uv[(k + j) * 2] = P[a + across] / size; uv[(k + j) * 2 + 1] = P[a + along] / size + i * .37; kind.set([...is, o.planks ? o.planks / size : 0], (k + j) * 4)
    }
    k += c
  })
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('kind', new T.BufferAttribute(kind, 4)); return g
}
// Wood, wool, cloth under one lamp. The sky comes in through the windows only: PANES holds the middle of each, the way it looks into the room, its square metres
export const LAMP = { value: 0 }, LAMPS = [[0, 1.9, -1.15], [0, 1.9, .42]], HUNG = [-.5, 1.6, -.38]
const PANES = [[-1.06, 1.3, -.42, 1, 0, 0, 1.05], [-1.06, 1.31, 1.9, 1, 0, 0, .56], [-1.06, 1.3, -2.2, 1, 0, 0, .8], [1.06, 1.34, .49, -1, 0, 0, .53], [1.06, 1.31, 2.19, -1, 0, 0, .52], [1.06, 1.3, -2.2, -1, 0, 0, .8], [1.06, 1.32, -.62, -1, 0, 0, .32], [0, 1.3, -2.9, 0, -.2, .98, 1.6], [0, 1.32, 2.98, 0, 0, -1, .8], [0, 2, -.52, 0, -1, 0, .46]]
const vec = a => 'vec3(' + a.map(x => (+x).toFixed(3)).join(', ') + ')', LOOK = { value: new T.Vector3() }
// Whoever draws a mesh of the interior first tells where the eye is, in the camper's metres
export const watched = m => { m.onBeforeRender = (r, s, camera) => m.worldToLocal(LOOK.value.setFromMatrixPosition(camera.matrixWorld)); return m }
export function lampLit(m, grain, metal) {
  m.customProgramCacheKey = () => 'cosy' + !!grain + !!metal + !!m.map + m.type; m.onBeforeCompile = s => {
    s.uniforms.uSalon = SKIN.salon; s.uniforms.uLamp = LAMP; s.uniforms.uLook = LOOK
    s.vertexShader = `varying vec3 vIn, vInN; varying float vSky; ${grain ? 'attribute vec4 kind; varying vec4 vKind; varying vec2 vGrain;' : ''}
      float pane(vec3 c, vec3 d, float s, vec3 p, vec3 n) { vec3 v = c - p; float q = dot(v, v), l = sqrt(q); return s * max(0., dot(n, v) / l * .88 + .12) * max(0., -dot(d, v) / l) / (3.1416 * q + s); }\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvIn = position; vInN = normal; vSky = ${PANES.map(p => `pane(${vec(p.slice(0, 3))}, ${vec(p.slice(3, 6))}, ${p[6].toFixed(2)}, position, normal)`).join(' + ')}; ${grain ? 'vKind = kind; vGrain = uv;' : ''}`)
    s.fragmentShader = `uniform sampler2D uSalon; uniform float uLamp; uniform vec3 uLook; varying vec3 vIn, vInN; varying float vSky; ${grain ? 'varying vec4 vKind; varying vec2 vGrain;' : ''}
      // What something smooth mirrors: the bright windows, the pale ceiling, the floor
      vec4 mirror_(vec3 p, vec3 r) {
        vec3 k = vec3(r.x > 0. ? 1.07 : -1.07, r.y > 0. ? 1.98 : 0., r.z > 0. ? 3. : -2.95), t3 = (k - p) / (r + vec3(lessThan(abs(r), vec3(1e-4))) * 1e-3); float t = min(t3.x, min(t3.y, t3.z)); vec3 h = p + r * t;
        if (t3.y <= t) return r.y > 0. ? vec4(.62, .57, .47, step(abs(h.x), .36) * step(abs(h.z + .52), .32)) : vec4(.24, .13, .07, 0.);
        float high = smoothstep(.92, 1.02, h.y) * smoothstep(1.67, 1.57, h.y), w = t3.x <= t ? step(-2.7, h.z) * step(h.z, -1.6) + step(-1.2, h.z) * step(h.z, .5) * step(.03, abs(h.z + .42)) + step(1.5, h.z) * step(h.z, 2.5) : step(abs(h.x), h.z > 0. ? .72 : .98) * step(.03, abs(h.x)); return vec4(vec3(.3, .2, .12) * (.5 + .5 * smoothstep(0., 1.2, h.y)), high * w); }\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n${grain ? `{
      vec2 g = vGrain; float dim = 1.;
      if (vKind.w > 0.) { float b = g.x / vKind.w, n = floor(b), f = fract(b), e = min(f, 1. - f) * vKind.w, soft = fwidth(g.x), r = fract(sin(n * 78.23) * 437.5); dim = mix(.42, 1., smoothstep(.0, .008 + soft, e)); dim = mix(dim, .93, smoothstep(vKind.w * .12, vKind.w * .5, soft)) * (.86 + .26 * r); g.y += r * 7.; g.x += r * 3.; }
      vec3 t = texture2D(uSalon, g.yx).rgb; float k = vKind.x + vKind.y + vKind.z, l = dot(t, vKind.xyz); diffuseColor.rgb *= dim * mix(1., .52 + .96 * l, k); if (vKind.x > .5) diffuseColor.rgb = pow(diffuseColor.rgb, mix(vec3(1.), vec3(.94, 1.03, 1.12), clamp(1.2 - l * 1.6, 0., 1.))); }` : ''}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n{ vec3 day = (hemisphereLights[0].skyColor + hemisphereLights[0].groundColor) * .5; float grey = dot(day, vec3(.3, .55, .15)); vec3 a = mix(day, vec3(grey), .75), n = normalize(vInN) * faceDirection;
        reflectedLight.indirectDiffuse = diffuseColor.rgb * RECIPROCAL_PI * ${metal ? '.35 *' : ''} (a * vec3(1.02, .9, .74) * (1. + .16 * n.y) + mix(day, vec3(grey), .35) * vec3(1.06, 1.02, .95) * vSky * 3.6);
        vec3 eye = normalize(uLook - vIn), r = reflect(-eye, n); vec4 m = mix(mirror_(vIn, r), vec4(.4, .33, .25, .22), clamp(length(fwidth(r)) * 2.6 - .1, 0., 1.)); vec3 lit = m.rgb * grey * (.34 + .0 * vSky) + mix(day, vec3(grey), .5) * m.w * 1.25 + m.rgb * vec3(1., .74, .42) * uLamp * 1.6; float edge = pow(1. - max(0., dot(n, eye)), 5.);
        reflectedLight.indirectSpecular += lit * ${metal ? '(diffuseColor.rgb * .95 + .4 * edge)' : grain ? '(.022 + .3 * edge) * vKind.x' : m.map ? '0.' : '(.035 + .4 * edge)'}; }
      { vec3 n = normalize(vInN) * faceDirection, a = ${vec(LAMPS[0])} - vIn, b = ${vec(LAMPS[1])} - vIn, c = ${vec(HUNG)} - vIn; float l = max(0., dot(n, normalize(a)) * .8 + .2) / (.35 + dot(a, a)) + max(0., dot(n, normalize(b)) * .8 + .2) / (.35 + dot(b, b)); totalEmissiveRadiance += diffuseColor.rgb * ${metal ? '.4 *' : ''} uLamp * (vec3(1., .74, .42) * l * .8 + vec3(1., .58, .26) * max(0., dot(n, normalize(c)) * .85 + .15) / (.3 + dot(c, c)) * .55); }`)
  }; return m
}
const shiny = lampLit(new T.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x4a4438 })), chrome = lampLit(new T.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x8a8478 }), false, true)
export const cosy = lampLit(new T.MeshLambertMaterial({ vertexColors: true }), true)
const PLAID = () => canvas(128, 128, g => { g.fillStyle = '#efe0bb'; g.fillRect(0, 0, 128, 128); const band = (x, w, c) => { g.fillStyle = c; g.fillRect(x, 0, w, 128); g.fillRect(0, x, 128, w) }; band(6, 22, 'rgba(206,112,48,.42)'); band(32, 4, 'rgba(150,72,34,.5)'); band(70, 22, 'rgba(206,112,48,.42)'); band(96, 4, 'rgba(150,72,34,.5)'); g.globalAlpha = .12; for (let i = 0; i < 128; i += 2) { g.fillStyle = i % 4 ? '#fff' : '#7a5230'; g.fillRect(i, 0, 1, 128); g.fillRect(0, i, 128, 1) } }, true)
const merge = list => { const g = new T.BufferGeometry(), a = { position: [], normal: [], uv: [] }; for (const s of list) { const q = s.index ? s.toNonIndexed() : s; for (const k in a) a[k].push(...q.attributes[k].array) } for (const k in a) g.setAttribute(k, new T.Float32BufferAttribute(a[k], k === 'uv' ? 2 : 3)); return g }

// ---- The room. LEFT, RIGHT: the windows [z0, z1, y0, y1]; body: fixed parts, back: what goes with the rear wall
export function createSalon(body, back, { LEFT, RIGHT, WINDOW, CAB, SKY }) {
  const H = HUE, R = Math.PI / 2, W = [], M = [], B = [], wood = (g, o = {}) => ({ k: 'wood', g, ...o }), front = (z, y) => Math.max(z, lean(y)), rough = [...LEFT, CAB], other = [...RIGHT, CAB, [DOOR.z - .4, DOOR.z + .4, -.1, 1.88]]
  // Walls, the ceiling with its two openings, the carpet
  const wide = [HATCH.x - HATCH.half, HATCH.x + HATCH.half, HATCH.z - HATCH.half, HATCH.z + HATCH.half]
  W.push([sheet(FRONT, REAR, 0, 1.9, .17, rough, (z, y) => [-I, y, front(z, y)], true), H.wall, 0, 0, 0, 0, 0, 0, wood('y', { planks: .135 })], [sheet(FRONT, REAR, 0, 1.9, .17, other, (z, y) => [I, y, front(z, y)], false), H.wall, 0, 0, 0, 0, 0, 0, wood('y', { planks: .135 })],
    [sheet(-I, I, -2.78, REAR, .15, [wide, SKY], (x, z) => [x, vault(x), z], false), H.ceil], [sheet(-I, I, FRONT, REAR, .15, [], (x, z) => [x, .003, z], true), H.rug, 0, 0, 0, 0, 0, 0, { k: 'rug', g: 'z' }],
    [sheet(-I, I, 1.7, HIGH, .15, [], (x, y) => [x, Math.min(y, vault(x)), lean(1.77) + .02], false), H.wall, 0, 0, 0, 0, 0, 0, wood('x', { planks: .14 })])
  B.push([sheet(-I, I, 0, HIGH, .17, [WINDOW], (x, y) => [x, Math.min(y, vault(x) + .02), REAR], true), H.wall, 0, 0, 0, 0, 0, 0, wood('y', { planks: .135 })])
  // Ribs under the ceiling and the arch before the bedroom
  const arc = (y, r) => { const o = []; for (let i = 0; i <= 28; i++) { const x = I - i / 28 * I * 2; o.push([x, (r || vault)(x) + y]) } return o }
  for (const z of [-1.42, .55]) W.push([slab([...arc(.02), ...arc(-.05).reverse()], .07, .008), H.panel, 0, 0, z, 0, 0, 0, wood('x')])
  { const gate = []; for (let i = 0; i <= 32; i++) { const a = Math.PI * i / 32; gate.push([Math.cos(a) * .6 * (1 + .16 * Math.abs(Math.sin(2 * a))), 1.42 + Math.sin(a) * .42 * (1 + .1 * Math.abs(Math.sin(2 * a)))]) } W.push([slab([...arc(.02), [-I, 0], ...gate.reverse().map(([x, y], i, a) => [x, y]).reduce((o, p, i, a) => { if (!i) o.push([-.6, 0]); o.push(p); if (i === a.length - 1) o.push([.6, 0]); return o }, []), [I, 0]], .05, .008), H.panel, 0, 0, 1.68, 0, 0, 0, wood('y')]) }
  // Frames of the openings above
  const hoop = ([a, b, c, d], t, h, y, m) => { for (const [x, z, w, l] of [[(a + b) / 2, c - t / 2, b - a + t * 2, t], [(a + b) / 2, d + t / 2, b - a + t * 2, t], [a - t / 2, (c + d) / 2, t, d - c], [b + t / 2, (c + d) / 2, t, d - c]]) W.push([round(w, h, l, .01), m, x, y, z, 0, 0, 0, wood(w > l ? 'x' : 'z')]) }; hoop(SKY, .055, .17, 2.05, H.panel); hoop(wide, .05, .17, 2.05, H.panel)

  // ---- Cupboards. face −1: the doors look to the left (they stand on the right side), 1: to the right
  const door = (x, y, z, w, h, s, bar = true) => { W.push([round(.022, h, w, .012), H.panel, x, y, z, 0, 0, 0, wood('y')]); W.push([round(.012, h - .09, w - .09, .008), H.wall, x + s * .011, y, z, 0, 0, 0, wood('y')]); if (bar) M.push([round(.016, .11, .014, .006), H.black, x + s * .028, y + (h > .5 ? h * .18 : 0), z + w * .36]) }
  const shelf = (s, z0, z1, n) => { const l = z1 - z0, x = s * .9, m = (z0 + z1) / 2; W.push([round(.33, .28, l, .03, 2), H.panel, x, 1.79, m, 0, 0, 0, wood('z')], [round(.35, .03, l + .02, .012), H.dark, x, 1.655, m, 0, 0, 0, wood('z')]); for (let i = 0; i < n; i++) { const w = l / n, z = z0 + w * (i + .5); W.push([round(.02, .21, w - .035, .012), H.wall, s * .733, 1.785, z, 0, 0, 0, wood('z')]); M.push([round(.016, .014, .1, .006), H.black, s * .718, 1.705, z]) } }
  shelf(-1, -1.28, .48, 4); shelf(1, -.14, 1.05, 3)
  // The kitchen: counter, sink and tap, the stove, a red kettle
  W.push([round(.54, .78, 1.2, .02), H.panel, .81, .44, .46, 0, 0, 0, wood('y')], [round(.5, .08, 1.18, .01), H.black, .83, .04, .46]); door(.538, .36, -.012, .235, .54, -1); door(.538, .36, .252, .235, .54, -1, false); M.push([round(.016, .11, .014, .006), H.black, .51, .457, .175]); door(.538, .74, .12, .5, .16, -1, false); M.push([round(.014, .014, .14, .006), H.black, .515, .74, .12]); door(.538, .42, .985, .13, .66, -1)
  W.push([round(.6, .045, 1.24, .02, 2), H.top, .785, .862, .46], [round(.02, .165, 1.2, .004), H.cream, 1.057, .965, .46], [round(.58, .82, .03, .01), H.wall, .8, .43, -.155, 0, 0, 0, wood('y')])
  M.push([round(.4, .02, .4, .012), H.steel, .79, .884, .08], [round(.31, .02, .31, .02), '#6e706f', .775, .888, .08], [tube(.022, .022, .012, 10), H.black, .775, .9, .08], [limb([[1, .88, .08, .016], [1, 1.09, .08, .014], [.95, 1.14, .08, .013], [.87, 1.11, .08, .012]], 8, 3), H.steel], [ball(.018, 8, 6), H.rust, 1, .93, 0], [ball(.018, 8, 6), '#4d7a8c', 1, .93, .16])
  M.push([round(.48, .028, .5, .015), '#2a2829', STOVE.x, .886, STOVE.z]); for (const a of [-.1, .1]) for (const b of [-.12, .12]) M.push([ring(.058, .011, 16), '#5d5c5e', STOVE.x + a, .905, STOVE.z + b, Math.PI / 2], [tube(.028, .03, .012, 12), '#3c3a3b', STOVE.x + a, .9, STOVE.z + b]);
  M.push([lathe([[0, 0], [.075, 0], [.088, .02], [.082, .085], [.05, .12], [0, .128]], 18), '#c4321f', .985, .884, .33], [ball(.014, 8, 6), H.black, .985, 1.02, .33], [limb([[.92, .97, .33, .008], [.93, 1.07, .33, .008], [1.04, 1.07, .33, .008], [1.05, .97, .33, .008]], 6, 3), H.black], [limb([[.985, .93, .4, .018], [.985, .98, .45, .01]], 7), '#c4321f'])
  // A shelf with jars over the window sill, a towel
  for (const [z, c, h] of [[-.06, '#caa24a', .11], [.2, '#7c8f5a', .09]]) M.push([tube(.035, .035, h, 12), c, 1, .885 + h / 2, z], [tube(.037, .037, .02, 12), H.dark, 1, .89 + h, z])
  // The fridge with a cupboard on it
  W.push([round(.54, 1.9, .5, .02), H.panel, .81, .95, 1.32, 0, 0, 0, wood('y')]); M.push([round(.035, 1.02, .46, .03, 3), '#e6d9b4', .53, .62, 1.32], [round(.02, .3, .02, .008), H.steel, .5, .86, 1.13], [round(.012, .03, .12, .005), H.rust, .51, 1.06, 1.42]); door(.535, 1.42, 1.32, .44, .46, -1); door(.535, 1.78, 1.32, .44, .2, -1, false)
  // The cupboard behind the table; tools hang on the board that faces the table
  W.push([round(.54, 1.9, .86, .02), H.panel, -.81, .95, .94, 0, 0, 0, wood('y')]); door(-.535, 1.32, .73, .38, 1.0, 1); door(-.535, .42, .73, .38, .66, 1); W.push([round(.46, .72, .02, .015), '#cfb586', -.8, 1.24, .5, 0, 0, 0, wood('x')])
  const Z = .47; M.push([limb([[-.97, 1.42, Z, .013], [-.97, 1.12, Z, .015]], 8), '#b5522c'], [round(.13, .045, .04, .012), '#6b6e70', -.965, 1.44, Z], [round(.15, .05, .035, .015), '#3f86b0', -.77, 1.46, Z], [round(.045, .13, .035, .015), '#3f86b0', -.73, 1.39, Z, 0, 0, .15], [tube(.007, .01, .07, 8), H.steel, -.875, 1.465, Z, 0, 0, Math.PI / 2], [round(.06, .035, .045, .01), H.black, -.722, 1.32, Z],
    [ring(.04, .01, 14, Math.PI * 1.5), H.steel, -.62, 1.46, Z, 0, 0, -.8], [limb([[-.62, 1.42, Z, .01], [-.62, 1.22, Z, .012]], 6), H.steel], [slab([[0, 0], [.26, .03], [.26, .07], [0, .085]], .006), '#a9adae', -.86, 1.0, Z], [round(.09, .1, .025, .02), H.panel, -.89, 1.045, Z], [limb([[-.86, 1.28, Z, .008], [-.86, 1.17, Z, .008]], 6), H.steel], [tube(.014, .014, .08, 8), '#d0932c', -.86, 1.31, Z])
  // The table on one leg, two benches with cushions of brown cord
  W.push([round(.72, .045, .68, .02, 2), H.table, -.73, .757, -.38, 0, 0, 0, wood('x')], [round(.7, .02, .66, .008), H.panel, -.73, .73, -.38, 0, 0, 0, wood('x')]); M.push([tube(.028, .028, .72, 14), H.steel, -.62, .37, -.38], [tube(.045, .13, .04, 18), H.steel, -.62, .02, -.38]); for (const [x, z] of [[-.55, -.36], [-.83, -.42]]) M.push([tube(.05, .05, .004, 18), H.rust, x, .782, z], [tube(.036, .036, .006, 16), '#e8c67a', x, .782, z])
  const bench = (z, s) => { W.push([round(.74, .33, .4, .02), H.panel, -.71, .17, z, 0, 0, 0, wood('x')], [round(.7, .06, .41, .01), H.dark, -.7, .03, z]); for (const x of [-.885, -.535]) W.push([round(.345, .13, .43, .045, 3), H.seat, x, .405, z, 0, 0, 0, { k: 'cloth', g: 'x' }], [round(.345, .5, .12, .05, 3), H.seat, x, .73, z + s * .2, s * .1, 0, 0, { k: 'cloth', g: 'x' }]) }; bench(-1.06, -1); bench(.28, 1)
  // The bed across the back: a chest with drawers, a mattress; the plaid lies on it
  W.push([round(2.08, .28, 1.2, .02), H.panel, 0, .14, 2.39, 0, 0, 0, wood('x')], [round(2.06, .19, 1.16, .07, 3), '#efe6d2', 0, .37, 2.39]); for (const x of [-.52, .52]) { W.push([round(.9, .19, .02, .01), H.wall, x, .15, 1.785, 0, 0, 0, wood('x')]); M.push([round(.12, .014, .016, .006), H.black, x, .19, 1.768]) } for (const [x, a] of [[-.52, .06], [.5, -.05]]) W.push([round(.66, .15, .34, .072, 4), '#f6eeda', x, .52, 2.77, .16, a])
  // The ladder to the hatch, on the side of the cupboard
  for (const e of [-.2, .2]) M.push([limb([[-.47, 0, HATCH.z + e, .018], [-.47, 2.06, HATCH.z + e, .018]], 8), H.bronze]); for (let y = .24; y < 2; y += .27) M.push([limb([[-.47, y, HATCH.z - .2, .015], [-.47, y, HATCH.z + .2, .015]], 8), H.steel])

  // ---- The cab: a wooden dashboard with a hood over the dials, the cassette deck in the middle, a glove box
  const E = -2.62
  W.push([round(2.1, .5, .3, .02), H.panel, 0, .62, -2.79, 0, 0, 0, wood('x')], [round(2.12, .05, .5, .02, 2), H.wall, 0, .868, -2.79, 0, 0, 0, wood('x')], [round(2.1, .05, .06, .025, 3), H.dark, 0, .858, -2.535], [round(2.1, .4, .26, .02), H.black, 0, .2, -2.86], [round(2.08, .03, .05, .012), H.dark, 0, .4, E - .01, 0, 0, 0, wood('x')])
  W.push([slab([[-.4, 0], [.4, 0], [.4, .3], [.345, .37], [-.345, .37], [-.4, .3]], .15, .025), H.wall, -.55, .605, -2.585, -.16, 0, 0, wood('x')], [slab([[-.36, 0], [.36, 0], [.36, .245], [.32, .3], [-.32, .3], [-.36, .245]], .02, .006), H.panel, -.55, .642, -2.508, -.16, 0, 0, wood('x')])
  // The hood stands on a slant; put() places something on its face, u right and v up from its middle
  const put = (g, c, u, v, d = 0, rx = 0, rz = 0) => M.push([g, c, -.55 + u, .79 + v * .987 + d * .16, -2.482 - v * .16 + d * .987 - .012, rx - .16, 0, rz])
  for (const v of [.06, -.02, -.1]) { put(ring(.024, .005, 16), H.steel, -.29, v, .006); put(tube(.017, .021, .03, 14), H.black, -.29, v, .016, Math.PI / 2) } for (const u of [-.2, -.13]) { put(ring(.022, .004, 16), H.steel, u, -.11, .006); put(tube(.015, .019, .028, 14), H.black, u, -.11, .015, Math.PI / 2) }
  put(round(.05, .19, .012, .006), H.steel, .27, .02, .003); put(round(.036, .17, .014, .005), H.black, .27, .02, .005); put(round(.012, .13, .016, .003), '#6b6358', .27, .02, .006); put(round(.034, .022, .024, .006), '#d8cba8', .27, .05, .012); for (let k = 0; k < 3; k++) put(round(.03, .02, .012, .004), k ? '#3a3533' : '#c9882c', .06 + k * .045, -.11, .006); put(round(.052, .02, .02, .006), H.steel, -.02, -.11, .006)
  // The deck
  W.push([round(.42, .22, .26, .02, 2), H.panel, .12, .7, -2.56, -.05, 0, 0, wood('x')]); const D = -2.424; M.push([round(.36, .15, .02, .012), '#1b1a1c', .12, .695, D, -.05], [round(.2, .045, .012, .006), '#4b4e50', .12, .715, D + .008, -.05], [round(.13, .012, .014, .003), '#0c0c0e', .12, .725, D + .011, -.05]); for (const s of [-1, 1]) { M.push([tube(.018, .02, .024, 14), H.steel, .12 + s * .14, .72, D + .014, Math.PI / 2 - .05]); for (const k of [-1, 1]) M.push([slab([[-.008, 0], [.008, 0], [0, .012]], .008), '#d8d2c0', .12 + s * .14, .672 + (k > 0 ? 0 : -.006), D + .008, 0, 0, k > 0 ? 0 : Math.PI]) } for (let k = 0; k < 5; k++) M.push([round(.03, .016, .014, .004), k === 1 ? '#c9502c' : '#cfc7b2', .06 + k * .036, .652, D + .01, -.05])
  // The glove box, vents
  W.push([round(.52, .23, .025, .012), H.dark, .72, .655, E + .005, 0, 0, 0, wood('x')], [round(.49, .2, .03, .012, 2), H.wall, .72, .655, E + .01, 0, 0, 0, wood('x')]); M.push([tube(.016, .016, .02, 12), H.steel, .72, .72, E + .03, Math.PI / 2], [round(.05, .012, .016, .005), H.steel, .72, .695, E + .028]); for (const x of [.42, 1]) for (let k = -2; k < 3; k++) M.push([round(.07, .008, .02, .003), H.black, x - .02, .66 + k * .022, E + .008, .4])
  // The cup holder between the seats
  W.push([round(.3, .42, .36, .03, 2), '#a5845c', .08, .21, -2.36], [round(.32, .03, .38, .012, 2), '#c3a379', .08, .415, -2.36]); for (const z of [-.085, .085]) M.push([ring(.056, .007, 20), '#8a6b48', .08, .431, -2.36 + z, Math.PI / 2], [tube(.053, .053, .006, 20), '#4a3a2c', .08, .43, -2.36 + z]); M.push([lathe([[0, 0], [.036, 0], [.042, .01], [.044, .09], [.038, .09], [.036, .02], [0, .02]], 16), '#efe5cd', .08, .432, -2.445], [lathe([[.04, .075], [0, .076]], 14), '#3a2114', .08, .432, -2.445], [ring(.024, .006, 12), '#efe5cd', .13, .48, -2.445])
  // Seats: padded leather on turning feet. wide(v): how wide the pad is at the height v, -1 to 1; deep: how far its middle swells
  const pad = (w, h, d, wide, deep) => { const g = round(w, h, d, d * .48, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w * 2, v = p.getY(i) / h * 2; p.setXYZ(i, p.getX(i) * wide(v), p.getY(i), p.getZ(i) + Math.sign(p.getZ(i)) * deep * (1 - u * u) * (1 - v * v)) } return smoothed(g) }, back7 = v => 1 - .16 * Math.max(0, v) ** 2.4 - .1 * Math.max(0, -v) ** 2, hem = (w, h, d, wide, deep, s) => { const r = d * .48, o = []; for (let i = 0; i <= 48; i++) { const a = (i + .5) / 48 * 6.2832, c = Math.cos(a), e = Math.sin(a), x = Math.sign(c) * (w / 2 - r) + c * r * .74, y = Math.sign(e) * (h / 2 - r) + e * r * .74, u = x / w * 2, v = y / h * 2; o.push([x * wide(v), y, s * (d / 2 - r + r * .74 + deep * (1 - u * u) * (1 - v * v)), .006]) } return limb(o, 5) }
  for (const x of [-.55, .55]) {
    W.push([pad(.54, .76, .13, back7, .022), H.leather, x, .82, -1.57, .13, 0, 0, { k: 'rug', g: 'y' }], [pad(.38, .5, .05, back7, .012), '#a98a70', x, .845, -1.64, .13, 0, 0, { k: 'cloth', g: 'x' }], ...[-1, 1].map(s => [hem(.54, .76, .13, back7, .022, s), '#5f4534', x, .82, -1.57, .13]), [pad(.3, .15, .07, () => 1, .01), '#a98a70', x, 1.13, -1.6, .13, 0, 0, { k: 'cloth', g: 'x' }], [round(.34, .2, .02, .01, 2), '#6f543f', x, .66, -1.525, .13], [round(.36, .022, .024, .01, 2), '#5f4534', x, .762, -1.508, .13],
      [round(.52, .15, .5, .065, 4), H.leather, x, .39, -1.85, 0, 0, 0, { k: 'rug', g: 'z' }], [round(.4, .06, .4, .03, 3), '#a98a70', x, .455, -1.86, 0, 0, 0, { k: 'cloth', g: 'x' }]); for (const k of [-.08, .08]) W.push([round(.4, .008, .012, .004), '#7d614b', x, .4865, -1.86 + k])
    M.push([tube(.05, .06, .2, 14), H.black, x, .22, -1.82], [tube(.19, .21, .05, 20), H.black, x, .03, -1.82], [round(.36, .04, .36, .012), H.bronze, x, .305, -1.82], [round(.075, .055, .3, .026, 3), '#7d5f49', x + Math.sign(x) * -.29, .64, -1.74], [limb([[x - Math.sign(x) * .27, .64, -1.62, .012], [x - Math.sign(x) * .25, .6, -1.58, .014]], 8), H.steel])
  }
  // Pedals, the column, the light switch, lamps, the mirror
  for (const [x, w] of [[-.72, .075], [-.57, .09], [-.42, .06]]) { M.push([round(w, .11, .02, .008), H.black, x, .19, -2.62, -.5], [limb([[x, .2, -2.64, .008], [x, .34, -2.72, .008]], 6), H.steel]); for (let k = -1; k < 2; k++) M.push([box(w * .8, .006, .024), H.steel, x, .19 + k * .026, -2.62 - k * .014, -.5]) }
  M.push([limb([[-.55, .8, -2.38, .03], [-.55, .55, -2.6, .034], [-.55, .3, -2.75, .036]], 12), H.steel], [tube(.046, .052, .13, 16), H.black, -.55, .8, -2.385, .95], [round(.05, .08, .018, .006), '#efe7d4', 1.045, 1.25, -.1], [round(.02, .03, .03, .006), '#c9bfa8', 1.038, 1.255, -.1], [round(.22, .075, .03, .03, 2), H.black, .05, 1.67, -2.735], [round(.2, .056, .01, .02), '#9fb4bd', .05, 1.67, -2.718], [tube(.008, .008, .08, 6), H.black, .05, 1.73, -2.75])
  M.push([round(.52, .022, .03, .01), H.panel, -1.045, 1.62, 1.97], [round(.012, .36, .28, .004), H.dark, -.523, 1.5, .73])

  // Rods for the curtains
  for (const [w, x] of [...LEFT.map(w => [w, -I + .085]), ...RIGHT.map(w => [w, I - .085])]) M.push([limb([[x, w[3] + .045, w[0] - .07, .007], [x, w[3] + .045, w[1] + .07, .007]], 7), H.bronze], ...[w[0] - .07, w[1] + .07].map(z => [ball(.013, 8, 6), H.bronze, x, w[3] + .045, z]))
  const art = [print(0, .24, .32, -.5165, 1.5, .73, 0, R), print(3, .16, .2, .5, 1.42, 1.32, 0, -R), print(2, .12, .16, .511, .78, 1.38, 0, -R)], lamps = furnish({ W, M, B, art, H, I, REAR, vault, lean })
  const steel = M.filter(p => p[1] === H.steel), room = new T.Mesh(dress(W), cosy), metal = new T.Mesh(geometry(M.filter(p => p[1] !== H.steel)), shiny), bright = new T.Mesh(geometry(steel), chrome), rear = new T.Mesh(dress(B), cosy); room.castShadow = true; for (const m of [room, metal, bright, rear]) { m.receiveShadow = true; watched(m) } body.add(room, metal, bright); back.add(rear); seen.clear()
  // Curtains and the plaid on the bed
  const wave = (w, h, n = 10) => { const g = new T.PlaneGeometry(w, h, n, 3), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const k = p.getX(i) / w * 21; p.setZ(i, Math.sin(k) * .026 + Math.sin(k * .43) * .012 * (.5 - p.getY(i) / h)); uv.setXY(i, uv.getX(i) * w * 5.4, uv.getY(i) * h * 4) } g.computeVertexNormals(); return g }
  const hang = (w, h, x, y, z, r) => { const g = wave(w, h); g.rotateY(r); g.translate(x, y, z); return g }, fixed = [], own = []
  for (const [w, x] of [...LEFT.map(w => [w, -I + .085]), ...RIGHT.map(w => [w, I - .085])]) { const big = w[1] - w[0] > 1.2, kitchen = w === RIGHT[0]; if (kitchen) { fixed.push(hang(w[1] - w[0], .2, x, w[3] - .06, (w[0] + w[1]) / 2, R)); continue } for (const e of [0, 1]) fixed.push(hang(big ? .34 : .2, w[3] - w[2] + .2, x, (w[2] + w[3]) / 2 - .03, e ? w[1] - (big ? .1 : .04) : w[0] + (big ? .1 : .04), R)) }
  for (const e of [-1, 1]) own.push(hang(.3, .76, e * (WINDOW[1] - .1), (WINDOW[2] + WINDOW[3]) / 2, REAR - .06, 0))
  const plaid = round(2.02, .07, .76, .035, 2), pp = plaid.attributes.position, pu = plaid.attributes.uv; for (let i = 0; i < pp.count; i++) pu.setXY(i, pp.getX(i) * 4.4, (pp.getZ(i) + pp.getY(i)) * 4.4); plaid.translate(0, .455, 2.2); fixed.push(plaid)
  const cloth = lampLit(new T.MeshLambertMaterial({ map: PLAID(), side: T.DoubleSide })), add = (to, list, m) => { const o = watched(new T.Mesh(merge(list), m)); o.receiveShadow = true; to.add(o) }; add(body, fixed, cloth); add(back, own, cloth)
  add(body, art, lampLit(new T.MeshLambertMaterial({ map: paper() })))
  return lively(body, H, { shiny, lamps, HUNG, watched })
}
