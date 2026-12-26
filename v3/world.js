// The country the trip goes through: one height map, the same on every device, and what stands on it.
// Metres; x to the east, z to the south. The road: a pine valley, a rockfall, up to a snowy pass above the lake, a broken bridge, down to a ford, through the swamp, over a wooded ridge and down to an old town.
export const X0 = -235, Z0 = -612, NX = 306, NZ = 668, WATER = 7            // the map: 1 m cells, points X0+i, Z0+j; the lake, the river and the swamp share one level
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
export function random(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 }
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b) }
export const fbm = (x, y, n = 4) => { let s = 0, a = .5; for (; n > 0; n--) { s += a * noise(x, y); x = x * 2.03 + 11.7; y = y * 2.03 + 5.3; a *= .5 } return s }

// ---- The road: control points x, z, height
const WAY = [[0, 18, 10.2], [0, 6, 10], [1, -14, 10.2], [-3, -36, 10.4], [3, -58, 11.2], [11, -78, 12], [12, -95, 13.1], [12, -109.5, 23.2], [11, -120, 24], [4, -134, 24], [-12, -147, 24.6], [-34, -155, 25],
  [-62, -158, 25.2], [-88, -157, 24.8], [-110, -156, 24], [-128, -157, 23.8], [-146, -160, 23.4], [-162, -171, 21.6], [-172, -190, 18], [-170, -210, 14], [-163, -228, 10.6], [-160, -243, 8.2], [-159, -256, 5.7], [-158, -266, 5.9],
  [-157, -278, 8.9], [-152, -292, 8.7], [-140, -306, 8.4], [-120, -318, 8.2], [-97, -322, 8.1], [-74, -317, 8.1], [-50, -318, 8.2], [-28, -330, 8.7], [-10, -348, 10.4], [2, -370, 12.8], [2, -394, 14.8], [-12, -414, 16.8], [-36, -424, 18.8], [-62, -424, 20.8], [-86, -430, 23.2],
  [-106, -444, 26], [-116, -464, 28.4], [-112, -484, 29.4], [-96, -496, 28.2], [-78, -493, 24.8], [-61, -482, 20.8], [-44, -479, 17], [-32, -490, 14.4], [-33, -508, 12.7], [-44, -524, 12], [-49, -545, 11.8], [-49, -572, 11.8]]
export const STEP = .5, ROAD = []                                          // ROAD[k]: { x, z, y, s, dx, dz }, one every half metre
{
  const p = i => WAY[clamp(i, 0, WAY.length - 1)], spline = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); let last = null, s = 0, next = 0
  for (let i = 0; i < WAY.length - 1; i++) for (let k = 0; k < 400; k++) {
    const t = k / 400, q = [0, 1, 2].map(n => n < 2 ? spline(p(i - 1)[n], p(i)[n], p(i + 1)[n], p(i + 2)[n], t) : 0), climb = i === 6; q[2] = climb ? mix(p(i)[2], p(i + 1)[2], t) : mix(p(i)[2], p(i + 1)[2], smooth(0, 1, t) * .5 + t * .5)
    if (last) s += Math.hypot(q[0] - last[0], q[1] - last[1]); last = q; if (s >= next) { ROAD.push({ x: q[0], z: q[1], y: q[2], s: next }); next += STEP }
  }
  ROAD.forEach((r, k) => { const a = ROAD[Math.max(0, k - 1)], b = ROAD[Math.min(ROAD.length - 1, k + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; r.dx = (b.x - a.x) / l; r.dz = (b.z - a.z) / l })
}
export const LENGTH = ROAD.at(-1).s, at = s => ROAD[clamp(Math.round(s / STEP), 0, ROAD.length - 1)]
// Where on the road a control point lies, and a place beside the road: s along it, a to the right
const mark = i => ROAD.reduce((m, r) => Math.hypot(r.x - WAY[i][0], r.z - WAY[i][1]) < Math.hypot(m.x - WAY[i][0], m.z - WAY[i][1]) ? r : m, ROAD[0]).s
export const beside = (s, a) => { const r = at(s); return { x: r.x - r.dz * a, z: r.z + r.dx * a } }
export const PLACE = { fall: 74, climb: mark(6), top: mark(7), log: mark(10) + 3, ledge: mark(12), gap: mark(15), bank: mark(21), ford: mark(22), over: mark(24), swamp: mark(26), dry: mark(32), ridge: mark(42), town: mark(48), end: mark(50) - 9 }
export const GAP = { from: PLACE.gap - 2, to: PLACE.gap + 2 }               // the bridge has a hole here
// What is left of the bridge: two short decks over the side canyon. top: the height of the planks
export const BRIDGE = (() => { const r = at(PLACE.gap), top = 24, yaw = Math.atan2(-r.dx, -r.dz), side = (l, a = 0) => ({ x: r.x + r.dx * l - r.dz * a, z: r.z + r.dz * l + r.dx * a }); return { top, yaw, side, half: 2.15, decks: [-1, 1].map(k => ({ ...side(k * 4.35), y: top - .16, hx: 2.15, hy: .16, hz: 2.35, yaw })) } })()
export const STOPS = [{ s: 9, name: 'Табір' }, { s: PLACE.fall + 15, name: 'За завалом' }, { s: PLACE.top + 9, name: 'Засніжений перевал' }, { s: PLACE.gap - 24, name: 'Старий міст' }, { s: PLACE.gap + 26, name: 'За мостом' }, { s: PLACE.bank - 14, name: 'Брід' }, { s: PLACE.over + 10, name: 'Край болота' }, { s: PLACE.dry + 6, name: 'Вечірній ліс' }, { s: PLACE.ridge - 4, name: 'Остання гора' }, { s: PLACE.end, name: 'Містечко' }]

// ---- The height map
export const H = new Float32Array(NX * NZ), FAR = new Float32Array(NX * NZ).fill(99), ALONG = new Float32Array(NX * NZ)       // height, distance to the road, how far along it
const id = (i, j) => j * NX + i
// The country without a road: red canyon walls round the valley of the start, a high shelf, the lake below it, a softer northern shore
export function lake(x, z) { const n = (fbm(x * .03 + 40, z * .03, 3) - .45) * .6, u = Math.abs(x + 72) / 62, v = Math.abs(z + 232) / 70; return (u ** 3 + v ** 3) ** (1 / 3) + n * smooth(-160, -185, z) }
const rough1 = (x, z) => fbm(x * .16, z * .16 + 20, 3)
const river = (x, z) => Math.abs(z + 261 + Math.sin(x * .05) * 4 + (x + 158) * .05) / 9.5
// 0..1: how much snow lies here, how deep one is in the swamp
export const snowy = (x, z, h) => smooth(17.5, 21, h) * smooth(-222, -196, z) * (1 - smooth(-96, -86, z) * smooth(30, 24, h))
export const swampy = (x, z) => smooth(1.12, .8, Math.hypot((x + 84) / 98, (z + 322) / 42) + (fbm(x * .04, z * .04 + 31, 3) - .45) * .5) * smooth(-276, -290, z)
function wild(x, z) {
  const hills = fbm(x * .018 + 3, z * .018 + 9, 4), rough = fbm(x * .11, z * .11 + 70, 3), north = smooth(-262, -300, z), west = smooth(-150, -172, x)
  let h = 25 + hills * 15 + rough * 2.4
  // The ridge above the shelf, higher and higher to the south-west
  h += 17 * smooth(-150, -126, z) * smooth(4, -26, x) * smooth(-62, -96, z) + 9 * smooth(-60, 20, z)
  // The valley of the start, with a narrow gate where the rocks have come down
  { const c = z > -20 ? 0 : 5 - 5 * Math.cos((z + 20) * .045), f = at(PLACE.fall), gate = Math.exp(-(((z - f.z) / 13) ** 2)), d = Math.abs(x - mix(c, f.x, gate)) - mix(19 + 13 * fbm(z * .035 + 5, x > c ? 3 : 60, 3), 4.4 + rough * 1.5, gate), end = smooth(-98, -108, z + (rough - .4) * 7); const wall = Math.max(smooth(0, mix(9, 6, gate), d), end, smooth(30, 44, z)); h = mix(10 + hills * 1.6 + rough * .9 + smooth(-14, 0, d) * 1.8, h, wall) }
  // Lower and gentler land in the west and in the north
  h = mix(h, 11 + hills * 13 + rough * 2 + 9 * smooth(-190, -232, x), west * smooth(-176, -214, z)); h = mix(h, 11 + hills * 11 + rough * 1.8, north)
  // The swamp, the last ridge, the ground of the town
  h = mix(h, 6.15 + fbm(x * .13 + 60, z * .13, 3) * 2.8, swampy(x, z)); { const r = Math.hypot((x + 118) / 66, (z + 478) / 52), t = Math.hypot((x + 49) / 44, (z + 556) / 40); h += 17 * smooth(1.25, .25, r) * north; h = mix(h, 11.7 + rough * .5, smooth(1.35, .85, t)); h += 26 * smooth(-575, -606, z + (hills - .5) * 20) + 16 * smooth(10, 62, x + (hills - .5) * 24) * north + 14 * smooth(-190, -230, x) * smooth(-420, -470, z) }
  // A side canyon below the bridge
  { const d = Math.abs(x + 128 + (fbm(z * .1, 9, 2) - .4) * 3); h = mix(9 + rough * 2, h, Math.max(smooth(1.6, 4.4 + smooth(-157, -172, z) * 9, d), smooth(-140, -128, z), smooth(-190, -215, z))) }
  // Water: steep on the side of the shelf, a beach in the north
  const soft = .05 + .3 * north + .1 * west; h = mix(2.6 + rough * 2, h, smooth(1, 1 + soft, lake(x, z))); { const w = smooth(.7, 1.15 + .8 * smooth(14, 4, Math.abs(x + 158)), river(x, z)); h = Math.min(h, mix(4.6 + rough, h, x < -106 ? w : Math.max(w, smooth(-106, -90, x)))) }
  // Walls of rock come in steps
  const t = h / 5.5, f = t - Math.floor(t), high = smooth(12, 17, h) * (1 - north * .75); return mix(h, (Math.floor(t) + smooth(.12, .5, f)) * 5.5, high * .6)
}
{
  const R = 26
  for (const r of ROAD) for (let j = Math.max(0, Math.floor(r.z - R - Z0)); j <= Math.min(NZ - 1, r.z + R - Z0); j++) for (let i = Math.max(0, Math.floor(r.x - R - X0)); i <= Math.min(NX - 1, r.x + R - X0); i++) { const d = Math.hypot(X0 + i - r.x, Z0 + j - r.z), k = id(i, j); if (d < FAR[k]) { FAR[k] = d; ALONG[k] = r.s } }
  const inside = (s, a, b, e = 6) => smooth(a - e, a, s) * (1 - smooth(b, b + e, s)), P = PLACE
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = X0 + i, z = Z0 + j, k = id(i, j), d = FAR[k]; let h = wild(x, z)
    if (d < R) {
      const s = ALONG[k], r = at(s), side = (x - r.x) * -r.dz + (z - r.z) * r.dx, climb = inside(s, P.climb, P.top, 1.5), ledge = inside(s, P.top + 34, P.gap + 14), ford = inside(s, P.bank + 3, P.over - 4), bog = inside(s, P.swamp - 4, P.dry - 6), end = inside(s, P.town - 4, P.end + 40), start = 1 - smooth(16, 26, s)
      // The surface: two ruts, a hump between them, bumps, and in bad places steps of rock
      let y = r.y + (fbm(x * .42, z * .42 + 30, 3) - .44) * mix(.55, 1.15, Math.max(climb, inside(s, P.top + 24, P.top + 40), inside(s, P.gap + 30, P.gap + 60))) * (1 - .8 * Math.max(end, start)) * (1 + bog * .5) - .1 * Math.exp(-(((Math.abs(side) - 1) / .4) ** 2)) * (1 - climb)
      y += climb * (Math.floor(s / 2.3) * 0 + Math.sin(s * 2.7 + side * .5) * .16) + ledge * side * -.035 + (noise(x * .13 + 8, z * .13) - .5) * 1.1 * (1 - Math.max(climb, end, start, ledge))
      // How wide it is, and how soon the wild country begins. On the shelf the drop is close to the wheels
      const lakeside = ledge * smooth(0, 1, side), w = mix(mix(3.4, 2.7, ledge), end ? 13 : 7, Math.max(end, start * .7)) + climb * .5 - ford * .4, e = mix(5.5, 2.2, Math.max(lakeside, climb * .8)) + 5 * ford + 3 * Math.max(end, start), t = smooth(w, w + e, d)
      y = mix(y, BRIDGE.top - .06, inside(s, P.gap - 9, P.gap + 9, 7)); const off = Math.abs((x - at(P.gap).x) * at(P.gap).dx + (z - at(P.gap).z) * at(P.gap).dz)
      if (ledge > 0 && side > 0) h = mix(h, Math.min(h, y - 1.2 - rough1(x, z) * 2.2), ledge)          // nothing between the wheels and the lake
      h = mix(y, h, t); if (d < 14 && Math.abs(s - P.gap) < 26) { h = mix(Math.min(h, 10.5), h, smooth(3.6, 5.6, off)); if (side > 2 && off < 14) h = Math.min(h, mix(y, 12, smooth(2.6, 5.5, d))) }
    }
    H[k] = h + 40 * smooth(9, 0, Math.min(i, NX - 1 - i, j + 6, NZ - 1 - j))
  }
}
const cell = (a, x, z) => { const u = clamp(x - X0, 0, NX - 1.001), v = clamp(z - Z0, 0, NZ - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, p = a[id(i, j)], q = a[id(i + 1, j)], r = a[id(i, j + 1)], s = a[id(i + 1, j + 1)]; return f + g < 1 ? p + (q - p) * f + (r - p) * g : s + (r - s) * (1 - f) + (q - s) * (1 - g) }
export const height = (x, z) => cell(H, x, z), far = (x, z) => cell(FAR, x, z)          // the same triangles as in the physics
export const along = (x, z) => { const k = id(clamp(Math.round(x - X0), 0, NX - 1), clamp(Math.round(z - Z0), 0, NZ - 1)); return FAR[k] < 98 ? ALONG[k] : -1 }
export function normal(x, z, e = .7) { const a = height(x - e, z) - height(x + e, z), b = height(x, z - e) - height(x, z + e), l = Math.hypot(a, 2 * e, b); return { x: a / l, y: 2 * e / l, z: b / l } }

// ---- What the ground is made of: 0 rock, 1 dirt of the road, 2 grass, 3 mud, 4 shingle, 5 snow
export const GROUND = { rock: 0, dirt: 1, grass: 2, mud: 3, shingle: 4, snow: 5 }, GRIP = [.95, .85, .72, .33, .62, .55]
export const BOGS = [[PLACE.over - 8, PLACE.over + 9], [PLACE.swamp + 22, PLACE.swamp + 33], [PLACE.swamp + 62, PLACE.swamp + 76], [PLACE.swamp + 101, PLACE.swamp + 111]]          // where the wheels sink
export function ground(x, z) {
  const d = far(x, z), s = along(x, z), h = height(x, z), n = normal(x, z)
  if (d < 6) for (const [a, b] of BOGS) if (s > a && s < b) return 3
  if (h < WATER + .55 && n.y > .7) return swampy(x, z) > .4 ? 3 : 4
  if (n.y > .8 && snowy(x, z, h) > .5 && !(s > PLACE.climb && s < PLACE.top && d < 5)) return 5
  if (d < 3.6 && (s < PLACE.climb - 2 || s > PLACE.top + 3)) return 1
  return n.y < .8 || d < 4.5 ? 0 : 2
}

// ---- Things that stand still: trees, boulders, posts
export const TREES = [], ROCKS = [], POSTS = [], HOUSES = [], LAMPS = []     // tree { x, y, z, r, h, kind 0 pine 1 dead }, rock { x, y, z, r, sx, sy, sz, a, kind }, post { x, y, z, h }, house { x, y, z, yaw, w, d, kind }, lamp { x, y, z }
export const KINDS = 5                                                      // so many shapes of boulders
{
  const rnd = random(77), P = PLACE, tree = (x, z, h = 9 + rnd() * 6, kind = 0) => TREES.push({ x, z, y: height(x, z) - .15, r: .15 + h * .014, h, kind, a: rnd() * 6.3 })
  const rock = (x, z, r, sink = .3, flat = 1) => { const k = Math.floor(rnd() * KINDS); ROCKS.push({ x, z, r, y: height(x, z) - r * sink, sx: .85 + rnd() * .5, sy: (.7 + rnd() * .45) * flat, sz: .85 + rnd() * .5, a: rnd() * 6.3, kind: k }) }
  const shop = (x, z) => ALONG[id(Math.round(x - X0), Math.round(z - Z0))] > P.town - 12 && far(x, z) < 21
  const clear = (x, z, r) => TREES.every(t => Math.hypot(t.x - x, t.z - z) > r) && ROCKS.every(t => Math.hypot(t.x - x, t.z - z) > r + t.r)
  // Strong trees where a winch needs them
  for (const [s, a] of [[P.climb - 9, 6.2], [P.top + 5, 4.6], [P.top + 8.5, -4.8], [P.top + 19, 5.2], [P.log - 9, -5.6], [P.log + 11, -5.2], [P.ledge - 14, -4.8], [P.ledge + 6, -4.6], [P.gap - 14, -4.8], [P.gap + 14, -4.8], [P.gap + 21, 5.6], [P.bank - 9, 5.4], [P.over + 9, 5.4], [P.over + 14, -5.6], [P.fall - 13, -4.6], [P.fall + 13, 4.6], [P.ridge - 16, 5.2], [P.ridge - 3, -5.2], [P.ridge + 10, 5.2], [P.ridge + 26, -5.2]]) { const p = beside(s, a); tree(p.x, p.z, 11 + rnd() * 3) }
  // In the swamp only dead ones are left, close to every bad place
  for (const [a, b] of BOGS.slice(1)) for (const [l, k] of [[a - 5, -4.2], [b + 4.5, 4.3], [b + 9, -4.5], [b + 16, 4.6], [b + 23, -4.7]]) { const p = beside(l, k); tree(p.x, p.z, 5.5 + rnd() * 2, 1) }
  for (let n = 0; n < 900 && TREES.length < 75; n++) { const x = -190 + rnd() * 200, z = -372 + rnd() * 84; if (swampy(x, z) > .55 && far(x, z) > 5.5 && height(x, z) > WATER - .5 && TREES.every(t => Math.hypot(t.x - x, t.z - z) > 5)) tree(x, z, 4 + rnd() * 4.5, 1) }
  // Boulders to go round, and small ones to feel in the seat
  for (const [s, a, r, f] of [[44, 4.4, 1.2, 1], [62, -4.6, 1.35, 1], [P.climb - 14, 3.9, 1.5, 1], [P.climb - 3, -4.4, 2.1, 1], [P.climb - 2, 4.6, 2.3, 1], [P.ledge + 16, -2.4, 1.1, 1], [P.gap + 40, 3.5, 1.2, 1], [P.gap + 55, -3.7, 1.4, 1], [P.gap + 72, 2.2, .9, 1]]) { const p = beside(s, a); rock(p.x, p.z, r, .25, f) }
  for (let s = 26; s < P.town - 4; s += 2.4 + rnd() * 5) { if (s > GAP.from - 9 && s < GAP.to + 9 || s > P.bank + 4 && s < P.over - 6 || s > P.swamp && s < P.dry && rnd() < .7 || Math.abs(s - P.fall) < 8) continue; const p = beside(s, (rnd() - .5) * 5); rock(p.x, p.z, .16 + rnd() * rnd() * .34, .35, .8) }
  for (let n = 0; n < 40; n++) { const a = (rnd() - .5) * 24, p = beside(P.bank + 6 + rnd() * (P.over - P.bank - 12), a); rock(p.x, p.z, Math.abs(a) < 3.6 ? .2 + rnd() * .26 : .4 + rnd() * 1.1, .35, .7) }
  // Boulders at the foot of the walls
  for (let n = 0; n < 9000 && ROCKS.length < 560; n++) { const x = X0 + 12 + rnd() * (NX - 24), z = Z0 + 12 + rnd() * (NZ - 24), d = far(x, z), h = height(x, z), up = normal(x, z, 3).y; if (d < 6.4 || d > 46 || shop(x, z) || h < 5 || up > .93 - (d > 30 ? .1 : 0) || up < .5) continue; const r = .8 + rnd() * rnd() * 3.1; if (d < 5.2 + r || !clear(x, z, r * .7)) continue; rock(x, z, r, .3) }
  // The wood
  for (let n = 0; n < 42000 && TREES.length < 1150; n++) {
    const x = X0 + 10 + rnd() * (NX - 20), z = Z0 + 10 + rnd() * (NZ - 20), d = far(x, z), h = height(x, z); if (d < 6.5 || shop(x, z) || h < WATER + .8 || swampy(x, z) > .5 || normal(x, z, 1.5).y < .8) continue
    if (noise(x * .06 + 50, z * .06) < (d > 60 ? .6 : .34) || !clear(x, z, 2.1 + rnd() * 2)) continue; tree(x, z, 6 + rnd() * 9, 0)
  }
  for (const [s, a] of [[P.gap - 7.2, -2.7], [P.gap - 7.2, 2.7], [P.gap + 7.2, -2.7], [P.gap + 7.2, 2.7], [P.bank - 2, -4.6]]) { const p = beside(s, a); POSTS.push({ ...p, y: height(p.x, p.z), h: 1.25 }) }
  // The old town: houses along the street, lamps, the station at its end
  for (const [s, a, w, d, kind] of [[P.town + 3, -11, 7, 6, 0], [P.town + 7, 10.5, 6, 7, 1], [P.town + 14, -11.5, 8, 6.5, 2], [P.town + 19, 11, 7.5, 6, 0], [P.town + 25, -10.8, 6.4, 6, 1], [P.town + 31, 11.4, 8.4, 7, 2]]) { const p = beside(s, a), r = at(s); HOUSES.push({ ...p, y: height(p.x, p.z) - .1, yaw: Math.atan2(-r.dx, -r.dz) + (a < 0 ? Math.PI / 2 : -Math.PI / 2) + (rnd() - .5) * .16, w, d, kind }) }
  for (const [s, a] of [[P.town - 2, 4.6], [P.town + 11, -4.8], [P.town + 23, 4.8], [P.end + 1, -5]]) { const p = beside(s, a); LAMPS.push({ ...p, y: height(p.x, p.z) }) }
}
export const vec0 = { x: 0, y: 0, z: 0 }
// The river runs west; the lake stands still
export const flow = (x, z) => x > -112 ? vec0 : { x: -1.5 * smooth(-112, -135, x), y: 0, z: 0 }
// The points of a boulder: a ball of 42 points, pressed and dented, the same for the eye and for the wheels
const BALL = (() => { const t = (1 + Math.sqrt(5)) / 2, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(p => { const l = Math.hypot(...p); return p.map(n => n / l) }), f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]; return { v, f } })()
export function sphere(n) { let { v, f } = BALL; v = v.map(p => [...p]); while (n-- > 0) { const seen = new Map(), mid = (a, b) => { const k = a < b ? a * 1e5 + b : b * 1e5 + a; if (!seen.has(k)) { const p = v[a].map((x, i) => x + v[b][i]), l = Math.hypot(...p); seen.set(k, v.push(p.map(x => x / l)) - 1) } return seen.get(k) }; f = f.flatMap(([a, b, c]) => { const p = mid(a, b), q = mid(b, c), r = mid(c, a); return [[a, p, r], [b, q, p], [c, r, q], [p, q, r]] }) } return { v, f } }
// Dents and flat faces for a point of the ball, for each kind of boulder
const CUTS = Array.from({ length: KINDS }, (_, k) => { const r = random(500 + k * 13); return Array.from({ length: 11 }, () => { const a = r() * 6.283, y = r() * 1.7 - .7, c = Math.sqrt(Math.max(0, 1 - y * y)); return [Math.cos(a) * c, y, Math.sin(a) * c, .62 + r() * .24] }) })
export function dent(p, k) { let s = 1; for (const [x, y, z, d] of CUTS[k]) { const a = p[0] * x + p[1] * y + p[2] * z; if (a > .05) { const t = d / a; if (t < s) s = s * .05 + t * .95 } } return p.map(v => v * s * 1.12) }
const HULL = sphere(1).v
export const stone = t => { const o = new Float32Array(HULL.length * 3), c = Math.cos(t.a), s = Math.sin(t.a); HULL.forEach((p, i) => { const q = dent(p, t.kind), x = q[0] * t.sx * t.r, y = q[1] * t.sy * t.r, z = q[2] * t.sz * t.r; o[i * 3] = x * c + z * s; o[i * 3 + 1] = y; o[i * 3 + 2] = -x * s + z * c }); return o }
