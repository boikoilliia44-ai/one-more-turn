// The country the trip goes through: one height map, the same on every device, and what stands on it.
// Metres; x to the east, z to the south. The road: a wide pine valley, a rockfall, up to a snowy pass with a frozen lake, along a shelf above the big lake, a broken bridge, down to a beach and a ford, through the swamp, over a golden meadow, a wooded ridge and down to an old town.
// Then through the night: the wall of the old depot, a rocky cut full of wrecks, a wood with a brook, a railway tunnel, a lake with a ferry; at dawn up the bends of a mountain, over a trestle and down to a lighthouse by the sea.
export const X0 = -365, Z0 = -2035, NX = 490, NZ = 2130, WATER = 7            // the map: 1 m cells, points X0+i, Z0+j; the lake, the river and the swamp share one level
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
export function random(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 }
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b) }
export const fbm = (x, y, n = 4) => { let s = 0, a = .5; for (; n > 0; n--) { s += a * noise(x, y); x = x * 2.03 + 11.7; y = y * 2.03 + 5.3; a *= .5 } return s }

// Rock stands in blocks, like broken bread: how far the block at this point steps forward, -1..1, with a narrow seam to the next one
export function blocks(x, z, size, seed = 0) {
  const u = x / size, v = z / size, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9, p = 0, q = 0
  for (let m = -1; m < 2; m++) for (let n = -1; n < 2; n++) { const k = hash(i + n + seed * 57, j + m - seed * 31), d = Math.hypot(i + n + .15 + k * .7 - u, j + m + .15 + (k * 57.31 % 1) * .7 - v), w = (k * 113.7 % 1) * 2 - 1; if (d < a) { b = a; q = p; a = d; p = w } else if (d < b) { b = d; q = w } }
  return mix((p + q) / 2, p, smooth(0, .22, b - a))
}

// ---- The road: control points x, z, height
const WAY = [[0, 18, 10.2], [0, -1, 10], [1.5, -33, 10.2], [-5, -68.5, 10.4], [4.5, -102.5, 11.2], [17, -133.5, 12], [18.5, -157.5, 13.1], [18.5, -172, 23.2], [17, -185.5, 24], [4, -211.5, 24], [-25.5, -235.5, 24.6], [-66, -250, 25],
  [-111, -255, 25.2], [-152.5, -253.5, 24.8], [-181, -252, 24], [-202, -253.5, 23.8], [-222.5, -256.5, 23.4], [-246.5, -273, 21.6], [-261.5, -301.5, 18], [-258.5, -331.5, 14], [-248, -358.5, 10.6], [-244, -379.5, 8.2], [-242.5, -396, 6], [-241.5, -408.5, 6.1],
  [-240, -423.5, 8.9], [-232, -446, 8.7], [-213, -468, 8.4], [-181, -487.5, 8.2], [-144, -494, 8.1], [-107.5, -486, 8.1], [-69, -487.5, 8.2], [-34, -506.5, 8.7], [-5, -535.5, 10.4], [15.5, -573, 12.8], [15.5, -613.5, 14.8], [-8.5, -647.5, 16.8], [-49, -664.5, 18.8], [-91, -664.5, 20.8], [-129, -674, 23.2],
  [-161, -696.5, 26], [-177, -728.5, 28.4], [-171, -760.5, 29.4], [-145, -780, 28.2], [-116.5, -775, 24.8], [-89, -757.5, 20.8], [-62, -752.5, 17], [-43, -770, 14.4], [-44.5, -799, 12.7], [-61, -823, 12], [-68.5, -854.5, 11.8], [-68.5, -895, 11.8],
  [-66.5, -925, 12], [-62, -955, 12.3], [-54, -985, 13], [-43, -1012, 13.6], [-22, -1036, 14.4], [6, -1056, 15], [28, -1080, 15.4], [30, -1108, 15.2], [8, -1132, 15], [-22, -1143, 15], [-50, -1150, 15.2], [-82, -1158, 16.8], [-112, -1172, 19.2], [-132, -1183.3, 19.2], [-152, -1194.6, 19.2], [-172, -1205.9, 19.2], [-192, -1217.2, 19.2],
  [-224, -1236, 15.6], [-246, -1264, 11], [-250, -1294, 7.9], [-250, -1318, 7.6], [-250, -1346, 7.6], [-250, -1374, 7.6], [-250, -1398, 8.4], [-236, -1424, 11], [-204, -1434, 14.6], [-168, -1436, 18.6], [-142, -1444, 21.8], [-137, -1462, 24], [-156, -1476, 26], [-196, -1480, 30], [-240, -1480, 34], [-276, -1486, 37.6], [-290, -1503, 39.6], [-276, -1521, 41.6], [-236, -1528, 45], [-192, -1532, 48.4],
  [-152, -1535, 50.4], [-118, -1537.6, 50.4], [-84, -1540.2, 50.4], [-50, -1542.8, 50.4], [-16, -1546, 50.2], [18, -1556, 50], [46, -1576, 49.4], [60, -1604, 47.4], [50, -1632, 44], [22, -1648, 40.4], [-6, -1660, 37], [-14, -1680, 34], [8, -1696, 31], [40, -1706, 27], [58, -1726, 23.6], [44, -1748, 20.6], [10, -1762, 17.4], [-20, -1782, 15], [-38, -1810, 13.4], [-48, -1842, 12.6], [-54, -1872, 12.6], [-56, -1884, 12.6]]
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
export const PLACE = { fall: mark(4) - 2, climb: mark(6), top: mark(7), log: mark(10) + 3, ledge: mark(12), gap: mark(15), bank: mark(21), ford: mark(22), over: mark(24), swamp: mark(26), dry: mark(32), ridge: mark(42), town: mark(48), end: mark(50) - 9,
  gate: mark(52), jam: mark(54), night: mark(57), beam: (mark(60) + mark(61)) / 2, hole: mark(63) + 6, out: mark(67) - 6, pier: mark(71), lake: mark(72), land: mark(73), bend: mark(77), slide: mark(81), bend2: mark(84), up: mark(86), span: mark(90), brow: mark(93), down: mark(97), bend3: mark(99), foot: mark(104), sea: mark(107), finish: mark(108) - 6 }
export const GAP = { from: PLACE.gap - 2, to: PLACE.gap + 2 }               // the bridge has a hole here
// What is left of the bridge: two short decks over the side canyon. top: the height of the planks
const across = (s, top) => { const r = at(s), yaw = Math.atan2(-r.dx, -r.dz), side = (l, a = 0) => ({ x: r.x + r.dx * l - r.dz * a, z: r.z + r.dz * l + r.dx * a }); return { s, r, top, yaw, side } }
export const BRIDGE = (() => { const b = across(PLACE.gap, 24); return { ...b, half: 2.15, decks: [-1, 1].map(k => ({ ...b.side(k * 4.35), y: 24 - .16, hx: 2.15, hy: .16, hz: 2.35, yaw: b.yaw })) } })()
// The northern half. The trestle over the gorge: 84 m long, with a hole in the middle; two logs over a brook; a tunnel of the old railway; the gate of the depot and its basket; the ferry between its two landings
export const SPAN = { ...across(PLACE.span, 50.4), long: 42, half: 2.2 }, BEAM = { ...across(PLACE.beam, 15.1), long: 6.6 }
export const HOLE = { ...across((PLACE.hole + PLACE.out) / 2, 19.2), long: (PLACE.out - PLACE.hole) / 2, wide: 3.4 }
export const GATE = { ...across(PLACE.gate, 12.35), half: 2.45, high: 3.95, need: 90, basket: { a: -4.9, f: -2.1, half: .85, low: .12, high: .72 } }
// An old carriage behind the wall of the depot
export const WAGON = { ...beside(PLACE.gate + 27, 13.5), y: at(PLACE.gate + 27).y, yaw: GATE.yaw + .32 }
export const RAFT = { x: -250, near: -1323.6, far: -1368.4, top: WATER + .62, hx: 1.95, hz: 4.4, rope: -1.7 }
export const STOPS = [{ s: 9, name: 'Табір' }, { s: PLACE.fall + 15, name: 'За завалом' }, { s: PLACE.top + 9, name: 'Засніжений перевал' }, { s: PLACE.gap - 24, name: 'Старий міст' }, { s: PLACE.gap + 26, name: 'За мостом' }, { s: PLACE.bank - 14, name: 'Брід' }, { s: PLACE.over + 10, name: 'Край болота' }, { s: PLACE.dry + 6, name: 'Золоте поле' }, { s: PLACE.ridge - 4, name: 'Остання гора' }, { s: PLACE.end, name: 'Містечко' }, { s: PLACE.gate + 12, name: 'За депо' }, { s: PLACE.night, name: 'Нічний ліс' }, { s: PLACE.hole - 14, name: 'Старий тунель' }, { s: PLACE.pier - 20, name: 'Пором' }, { s: PLACE.land + 22, name: 'Той берег' }, { s: PLACE.bend2 + 16, name: 'Серпантин' }, { s: PLACE.span - 54, name: 'Віадук' }, { s: PLACE.brow, name: 'Перевал над морем' }, { s: PLACE.foot, name: 'Остання миля' }, { s: PLACE.finish, name: 'Маяк' }]

// What people have built: a hut on the ice, a pier in a bay of the lake, a lookout above it, a sawmill, a barn in the meadow. The ground is levelled for them: r metres round, at height y
const spot = (s, a, r, y, turn = 0) => { const p = beside(s, a), q = at(s); return { ...p, s, r, y, yaw: Math.atan2(-q.dx, -q.dz) + turn } }
export const SITES = { hut: spot(PLACE.top + 46, 17, 3.2, 24, -Math.PI / 2 - .35), pier: { x: -230, z: -367, s: PLACE.bank - 8, r: 6.5, y: WATER + .6, yaw: -Math.PI / 2 }, tower: spot(PLACE.gap + 34, 17, 13.5, 22.9), mill: spot(PLACE.ridge - 118, 20, 11, at(PLACE.ridge - 118).y + .2), tank: spot(PLACE.town + 20, -21, 4, 12.6), barn: spot(PLACE.dry + 92, -31, 12, at(PLACE.dry + 92).y + .3, -Math.PI / 2 + .35), light: { x: -66, z: -1899, s: PLACE.finish, r: 9, y: 13.2, yaw: -.5 } }

// ---- The height map
export const H = new Float32Array(NX * NZ), FAR = new Float32Array(NX * NZ), ALONG = new Float32Array(NX * NZ).fill(-1)       // height, distance to the road, how far along it (within 44 m)
const id = (i, j) => j * NX + i, GAPX = at(PLACE.gap).x, GAPZ = at(PLACE.gap).z
// The shape of the valley along the road: [s, to the foot of the slope on the left, its height, the same on the right]. A wide floor, then a wall of rock
const SHAPE = (P => [[0, 50, 32, 44, 28], [P.fall - 40, 60, 38, 52, 34], [P.fall, 44, 34, 44, 34], [P.fall + 24, 34, 34, 36, 34], [P.climb - 4, 28, 34, 28, 34], [P.top + 4, 26, 24, 26, 22], [P.top + 42, 60, 28, 56, 26], [P.log - 12, 40, 26, 40, 22], [P.log + 14, 14, 30, 20, 4], [P.ledge, 7.5, 34, 12, 0], [P.gap - 14, 10, 30, 8, 0], [P.gap + 14, 18, 28, 26, 6], [P.gap + 50, 24, 28, 34, 10], [P.bank - 50, 22, 24, 40, 6], [P.bank - 14, 34, 22, 60, 2],
  [P.over, 60, 12, 80, 2], [P.swamp, 80, 14, 90, 4], [P.dry, 80, 18, 80, 14], [P.dry + 50, 86, 30, 72, 32], [P.dry + 130, 84, 34, 66, 34], [P.dry + 180, 44, 28, 44, 26], [P.ridge - 80, 24, 18, 34, 14], [P.ridge, 40, 20, 18, 16], [P.ridge + 60, 22, 22, 34, 10], [P.town - 30, 40, 30, 40, 26], [P.town, 54, 40, 54, 36], [P.end + 30, 54, 42, 54, 40], [P.gate, 40, 36, 40, 36], [P.gate + 22, 26, 34, 26, 34], [P.jam, 18, 34, 18, 34], [P.jam + 26, 34, 28, 34, 28], [P.night, 46, 24, 38, 26], [P.beam, 40, 22, 44, 24], [P.beam + 36, 22, 34, 22, 34], [P.hole, 3, 44, 3, 44], [P.out, 3, 44, 3, 44], [P.out + 26, 20, 26, 34, 24], [P.pier - 30, 60, 22, 60, 22], [P.pier, 80, 20, 90, 16], [P.land, 80, 20, 90, 18],
  [P.bend, 60, 8, 60, 6], [P.slide, 60, 8, 60, 8], [P.bend2, 24, 22, 60, 8], [P.up, 15, 26, 60, 6], [P.span - 46, 20, 24, 50, 6], [P.span, 70, 8, 70, 6], [P.span + 46, 44, 10, 40, 16], [P.brow, 50, 6, 38, 18], [P.brow + 60, 60, 6, 40, 16], [P.down, 60, 8, 60, 6], [P.bend3, 50, 8, 60, 6], [P.foot, 60, 8, 60, 6], [P.finish, 80, 6, 80, 6]])(PLACE)
// The same for every point of the country, on a coarse grid: how high the floor lies, how wide it is, how high the walls are, snow, swamp, golden grass. Each piece of the road speaks for its neighbourhood
const Q = 5, GX = Math.ceil(NX / Q) + 1, GZ = Math.ceil(NZ / Q) + 1, FIELD = ['y', 'w', 'h', 'snow', 'bog', 'gold', 'd'], G = new Float32Array(GX * GZ * 7)
{
  const inside = (s, a, b, e) => smooth(a - e, a, s) * (1 - smooth(b, b + e, s)), P = PLACE, list = []; for (let s = 0; s <= LENGTH; s += 6) { const r = at(s); let k = 1; while (k < SHAPE.length - 1 && SHAPE[k][0] < s) k++; const a = SHAPE[k - 1], b = SHAPE[k], t = clamp((s - a[0]) / (b[0] - a[0]), 0, 1); list.push([r.x, r.z, r.dx, r.dz, r.y, ...[1, 2, 3, 4].map(n => mix(a[n], b[n], t)), inside(s, P.climb + 4, P.gap + 46, 14), inside(s, P.over + 16, P.dry - 6, 16), inside(s, P.dry + 14, P.dry + 150, 18)]) }
  for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) {
    const x = X0 + i * Q, z = Z0 + j * Q; let sum = 0, near = 1e9; const o = (j * GX + i) * 7, v = [0, 0, 0, 0, 0, 0]
    for (const r of list) { const dx = x - r[0], dz = z - r[1]; if (dz > 420 || dz < -420) continue; const d2 = dx * dx + dz * dz, w = 1 / (d2 + 30) ** 2, side = (dx * -r[3] + dz * r[2]) / Math.sqrt(d2 + 1), t = smooth(-.35, .35, side); if (d2 < near) near = d2; sum += w; v[0] += r[4] * w; v[1] += mix(r[5], r[7], t) * w; v[2] += mix(r[6], r[8], t) * w; for (let n = 3; n < 6; n++) v[n] += r[n + 6] * w }
    for (let n = 0; n < 6; n++) G[o + n] = v[n] / sum; G[o + 6] = Math.sqrt(near)
  }
}
const field = (x, z, n) => { const u = clamp((x - X0) / Q, 0, GX - 1.001), v = clamp((z - Z0) / Q, 0, GZ - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, o = (j * GX + i) * 7 + n; return (G[o] * (1 - f) + G[o + 7] * f) * (1 - g) + (G[o + GX * 7] * (1 - f) + G[o + GX * 7 + 7] * f) * g }
// The big lake with a bay at the beach. Less than one inside
export function lake(x, z) { const n = (fbm(x * .02 + 40, z * .02, 3) - .45) * .8, u = Math.abs(x + 97) / 84, v = Math.abs(z + 351) / 89, a = (u ** 3 + v ** 3) ** (1 / 3) + n * 1.3 * smooth(-268, -310, z), b = Math.hypot((x + 193) / 34, (z + 362) / 36) + n * .7; return Math.min(a, b) }
const river = (x, z) => Math.abs(z + 402 + Math.sin(x * .045) * 5 + (x + 242) * .04) / 11.5
// The lake with the ferry. Less than one inside
export function mere(x, z) { const u = Math.abs(x + 236) / 98, v = Math.abs(z + 1346) / 30.5; return (u ** 2.6 + v ** 2.6) ** (1 / 2.6) + (fbm(x * .03 + 11, z * .03, 3) - .45) * .8 * smooth(9, 34, Math.abs(x + 250)) }
// The sea in the north: how far a point is from the shore, below zero in the water. The gorge under the trestle: the way of its bottom
const COAST = [[-365, -1700], [-262, -1728], [-196, -1752], [-132, -1806], [-96, -1872], [-78, -1916], [-46, -1922], [-22, -1890], [40, -1868], [125, -1846]], CLEFT = [[-82, -1462], [-84, -1540], [-94, -1606], [-132, -1676], [-178, -1744], [-196, -1810]]
export const shoreOf = (x, z) => { if (z > -1640) return 99; let k = 1; while (k < COAST.length - 1 && COAST[k][0] < x) k++; const [a, b] = [COAST[k - 1], COAST[k]]; return z - mix(a[1], b[1], smooth(0, 1, (x - a[0]) / (b[0] - a[0]))) + (fbm(x * .05 + 5, z * .05, 3) - .45) * 22 }
export function cleft(x, z) { let d = 1e9, t = 0; for (let i = 1; i < CLEFT.length; i++) { const [a, b] = [CLEFT[i - 1], CLEFT[i]], dx = b[0] - a[0], dz = b[1] - a[1], k = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), e = Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k); if (e < d) { d = e; t = (i - 1 + k) / (CLEFT.length - 1) } } return [d, t] }
// A frozen lake on the pass, across the road. Less than one inside
export const ICE = 24.05, POND = { x: 3, z: -212, a: 37, b: 22.5, turn: -.64 }
export function pond(x, z) { const u = x - POND.x, v = z - POND.z, c = Math.cos(POND.turn), s = Math.sin(POND.turn), p = u * c + v * s, q = v * c - u * s; return Math.hypot(p / POND.a, q / POND.b) + (noise(x * .07 + 3, z * .07) - .5) * .3 }
// 0..1: how much snow lies here, how deep one is in the swamp, in the golden grass
export const snowy = (x, z, h) => smooth(17, 20.5, h) * smooth(.3, .6, field(x, z, 3) + (noise(x * .05 + 7, z * .05) - .5) * .3) + smooth(62, 74, h + (noise(x * .05, z * .05) - .5) * 16) * (1 - smooth(.3, .6, field(x, z, 3)))
export const swampy = (x, z) => smooth(.35, .7, field(x, z, 4) + (fbm(x * .035, z * .035 + 31, 3) - .45) * .5) * smooth(104, 78, field(x, z, 6)) * smooth(-426, -446, z)
export const golden = (x, z) => smooth(.4, .7, field(x, z, 5) + (fbm(x * .03, z * .03 + 61, 3) - .45) * .5) * smooth(112, 88, field(x, z, 6))
// A wall of rock across the valley with a gate for the road: over the rockfall and at the fallen log
const GATES = [{ s: PLACE.fall, half: 4.4, long: 11, top: 27 }, { s: PLACE.log, half: 4.6, long: 9, top: 13 }, { s: PLACE.jam, half: 4.5, long: 12, top: 17 }].map(g => ({ ...g, r: at(g.s) })), RAMP = { r: at(PLACE.climb), dx: 0, dz: -1 }
const coast = (x, z) => fbm(x * .13, z * .13 + 20, 3)
function wild(x, z, d) {
  const y = field(x, z, 0), wide = field(x, z, 1), high = field(x, z, 2), big = fbm(x * .011 + 3, z * .011 + 9, 3) - .44, mid = fbm(x * .034 + 30, z * .034, 3) - .44, rough = fbm(x * .13, z * .13 + 70, 3) - .44, foot = (noise(x * .045 + 11, z * .045) - .5) * 2, bog = swampy(x, z), town = smooth(-795, -815, z) * smooth(-940, -915, z)
  const floor = y + mid * 6 * smooth(6, 30, d) * (1 - town * .8) + rough * 1.2, out = d - wide * (1 + foot * .22), run = mix(30, 8.5, smooth(8, 24, high))
  // The floor of the valley, its walls, and the country behind them that climbs on
  let h = floor + smooth(0, run, out + rough * 3) * high * (.85 + big * .9) + smooth(6, 95, out) * (24 + big * 95) * smooth(0, 14, high)
  // Two mountains one sees from everywhere
  for (const [mx, mz, r, up] of [[-128, -112, 105, 74], [88, -395, 95, 58], [92, -1270, 105, 66], [-300, -1620, 92, 58]]) { const k = Math.hypot(x - mx, z - mz) / r; if (k < 1) h += up * (1 - k) ** 1.35 * (.8 + big + mid * .7) * smooth(24, 60, d) }
  for (const g of GATES) { const dx = x - g.r.x, dz = z - g.r.z, u = dx * g.r.dx + dz * g.r.dz, v = Math.abs(dx * -g.r.dz + dz * g.r.dx); if (Math.abs(u) < g.long * 1.6 && v < 84) h = mix(h, Math.max(h, y + g.top * (.9 + mid) + foot * 2), smooth(g.long * 1.25, g.long * .6, Math.abs(u) + foot * 2.5) * smooth(g.half, g.half + 4.5, v + rough * 2)) }
  // The step up to the pass, with a cut for the road
  { const u = RAMP.r.z - z, v = Math.abs(x - RAMP.r.x); if (u > 0 && u < 44 && v < 92) h = mix(h, Math.max(h, 25.6 + mid * 9 + rough * 2), smooth(1, 9, u + foot * 3) * smooth(3.5, 7, v + rough) * smooth(40, 18, u) * smooth(90, 70, v)) }
  h = mix(h, 6.15 + fbm(x * .11 + 60, z * .11, 3) * 2.8, bog)
  // The side canyon below the bridge; it opens to the lake
  { const w = smooth(GAPZ - 18, GAPZ - 74, z) * 24, c = Math.abs(x - GAPX + (fbm(z * .1, 9, 2) - .4) * 3), pool = smooth(6.5, 4.6, Math.hypot(x - GAPX, z - GAPZ - 14)); h = mix(mix(6.4 + rough * 1.5 - w * .12, 5.7, pool), h, Math.max(smooth(1.7 + pool * 4 + w * .85, 4.4 + pool * 3.4 + w * 1.1, c + rough), smooth(17.5, 20, z - GAPZ + rough), smooth(-100, -120, z - GAPZ))) }
  // The beach at the bay
  { const c = smooth(36, 22, Math.hypot(x + 236, (z + 368) * .95) + mid * 14); h = mix(h, 7.35 + smooth(-226, -250, x) * 1.5 + rough * .5 + mid * .8, c) }
  const north = smooth(-380, -425, z), bay = smooth(46, 30, Math.hypot(x + 230, z + 368)), soft = .07 + .22 * north + .16 * bay; h = mix(2.4 + rough * 1.5, h, smooth(1, 1 + soft, lake(x, z)))
  { const w = smooth(.62, 1.15 + .9 * smooth(26, 8, Math.abs(x + 242)), river(x, z)); h = Math.min(h, mix(4.6 + rough, h, x < -196 ? w : Math.max(w, smooth(-196, -180, x)))) }
  if (z < -1440) {
    // The gorge, narrow at its head, wide where the sea comes in
    { const [d, t] = cleft(x, z), w = mix(6, 30, smooth(.2, 1, t)); h = mix(h, mix(3.6 + rough * 1.5, h, smooth(w, w + mix(25, 34, t), d + foot * 2 + rough * 3)), smooth(-1462, -1492, z)) }
    { const e = shoreOf(x, z); if (e < 40) h = mix(mix(5.2, .5, smooth(0, -40, e)) + rough, h, smooth(-1, 15 + 9 * smooth(-.2, .5, foot), e)) }
  }
  for (const t of [SITES.tower, SITES.mill, SITES.tank, SITES.barn, SITES.light, { ...WAGON, r: 6 }]) h = mix(t.y + rough * .4, h, smooth(t.r, t.r + 7, Math.hypot(x - t.x, z - t.z) + rough * 2.5)); return h
}
{
  const R = 44, S = 26; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) FAR[id(i, j)] = Math.max(R, field(X0 + i, Z0 + j, 6))
  for (let n = 0; n < ROAD.length; n++) { const r = ROAD[n], K = n % 2 ? 8 : R; for (let j = Math.max(0, Math.floor(r.z - K - Z0)); j <= Math.min(NZ - 1, r.z + K - Z0); j++) for (let i = Math.max(0, Math.floor(r.x - K - X0)); i <= Math.min(NX - 1, r.x + K - X0); i++) { const x = X0 + i - r.x, z = Z0 + j - r.z, d = x * x + z * z, k = id(i, j); if (d < R * R && d < FAR[k] * FAR[k]) { FAR[k] = Math.sqrt(d); ALONG[k] = r.s } } }
  const inside = (s, a, b, e = 6) => smooth(a - e, a, s) * (1 - smooth(b, b + e, s)), P = PLACE
  // Far from the road every second point is enough
  for (const fine of [false, true]) for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = id(i, j), d = FAR[k], even = !(i & 1) && !(j & 1); if (!fine && !even) continue; const x = X0 + i, z = Z0 + j; let h
    if (fine) { if (even) continue; if (d > 62) { const a = i & 1 && i < NX - 1, b = j & 1 && j < NZ - 1; H[k] = a && b ? (H[k - NX + 1] + H[k + NX - 1]) / 2 : a ? (H[k - 1] + H[k + 1]) / 2 : b ? (H[k - NX] + H[k + NX]) / 2 : H[k - (i & 1) - (j & 1) * NX]; continue } } h = wild(x, z, d)
    if (d < S) {
      const s = ALONG[k], r = at(s), side = (x - r.x) * -r.dz + (z - r.z) * r.dx, climb = inside(s, P.climb, P.top, 1.5), ledge = inside(s, P.log + 26, P.gap + 14, 12), ford = inside(s, P.bank + 3, P.over - 4), bog = inside(s, P.swamp - 4, P.dry - 6), end = inside(s, P.town - 4, P.end + 30), tun = inside(s, P.hole - 1, P.out + 1, 1.6), deck = s > P.span - SPAN.long && s < P.span + SPAN.long, flat = Math.max(inside(s, P.gate - 7, P.gate + 5, 5), inside(s, P.beam - 9, P.beam + 9, 6), inside(s, P.span - 52, P.span - 40, 5), inside(s, P.span + 40, P.span + 52, 5), tun), start = 1 - smooth(16, 26, s)
      // The surface: two ruts, a hump between them, bumps, and in bad places steps of rock
      let y = r.y + (fbm(x * .42, z * .42 + 30, 3) - .44) * mix(.55, 1.15, Math.max(climb, inside(s, P.log + 12, P.log + 30), inside(s, P.gap + 34, P.gap + 80))) * (1 - .8 * Math.max(end, start)) * (1 + bog * .5) - .1 * Math.exp(-(((Math.abs(side) - 1) / .4) ** 2)) * (1 - climb)
      y += climb * Math.sin(s * 2.7 + side * .5) * .16 + ledge * side * -.035 + (noise(x * .13 + 8, z * .13) - .5) * 1.1 * (1 - Math.max(climb, end, start, ledge, ford))
      y = mix(y, mix(r.y, s > P.hole - 9 && s < P.out + 9 ? 19.2 : s < P.beam - 30 ? GATE.top : s < P.beam + 30 ? BEAM.top - .04 : SPAN.top - .05, .94), flat)
      // How wide it is, and how soon the wild country begins. On the shelf the drop is close to the wheels
      const lakeside = ledge * smooth(0, 1, side), w = mix(mix(mix(3.4, 2.7, ledge), end ? 13 : 7, Math.max(end, start * .7)) + climb * .5 - ford * .4 + (noise(x * .16, z * .16) * 1.6 - .2) * (1 - ledge) * (1 - end) * (1 - climb), 3.8, tun), e = mix(mix(8, 2.2, Math.max(lakeside, climb * .8)) + 5 * ford + 3 * Math.max(end, start), 1.4, tun), t = deck ? 1 : smooth(w, w + e, d)
      y = mix(y, BRIDGE.top - .06, inside(s, P.gap - 9, P.gap + 9, 7)); const off = Math.abs((x - at(P.gap).x) * at(P.gap).dx + (z - at(P.gap).z) * at(P.gap).dz)
      if (ledge > 0 && side > 0) h = mix(h, Math.min(h, y - 1.2 - coast(x, z) * 2.2), ledge * smooth(25, 15, d))          // nothing between the wheels and the lake
      h = mix(y, h, t); if (d < 14 && Math.abs(s - P.gap) < 26) { h = mix(Math.min(h, 6.9 + coast(x, z) * .8), h, smooth(3.4, 5.6, off)); if (side > 2 && off < 14) h = Math.min(h, mix(y, 12, smooth(2.6, 5.5, d))) }
    }
    // The brook under the two logs, the lake with the ferry, both cut through the road
    if (z < -1090 && z > -1210 && d < 62) { const u = Math.abs((x - BEAM.r.x) * BEAM.r.dx + (z - BEAM.r.z) * BEAM.r.dz + Math.sin(((x - BEAM.r.x) * -BEAM.r.dz + (z - BEAM.r.z) * BEAM.r.dx) * .12) * 2 * smooth(6, 20, d)), v = Math.abs((x - BEAM.r.x) * -BEAM.r.dz + (z - BEAM.r.z) * BEAM.r.dx); h = mix(Math.min(h, mix(12.35 + coast(x, z) * .5, h, smooth(1.9, 5.3, u))), h, smooth(34, 52, v)) }
    if (z < -1290 && z > -1400) { const m = mere(x, z); if (m < 1.6) h = mix(2.6 + coast(x, z) * 1.6, h, smooth(1, 1.16 + .25 * smooth(8, 30, Math.abs(x + 250)), m)) }
    // The bed of the frozen lake and its even bank
    if (d < 62) { const k = pond(x, z); if (k < 1.5) h = mix(ICE - .03, mix(ICE + .7, h, smooth(1.12, 1.42, k)), clamp((k - 1) / .11, 0, 1)) }
    H[k] = h + 34 * smooth(26, 0, Math.min(i, NX - 1 - i, j, NZ - 1 - j)) * (z < -1600 ? smooth(-4, 14, shoreOf(x, z)) * smooth(8, 40, cleft(x, z)[0]) : 1)
  }
}
const cell = (a, x, z) => { const u = clamp(x - X0, 0, NX - 1.001), v = clamp(z - Z0, 0, NZ - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, p = a[id(i, j)], q = a[id(i + 1, j)], r = a[id(i, j + 1)], s = a[id(i + 1, j + 1)]; return f + g < 1 ? p + (q - p) * f + (r - p) * g : s + (r - s) * (1 - f) + (q - s) * (1 - g) }
export const height = (x, z) => cell(H, x, z), far = (x, z) => cell(FAR, x, z)          // the same triangles as in the physics
export const along = (x, z) => { const k = id(clamp(Math.round(x - X0), 0, NX - 1), clamp(Math.round(z - Z0), 0, NZ - 1)); return FAR[k] < 98 ? ALONG[k] : -1 }
export function normal(x, z, e = .7) { const a = height(x - e, z) - height(x + e, z), b = height(x, z - e) - height(x, z + e), l = Math.hypot(a, 2 * e, b); return { x: a / l, y: 2 * e / l, z: b / l } }

// Which tree likes this place: 0 a full fir, 1 a slim one, 2 a tall pine with a bare trunk
export const woods = (x, z) => { const n = noise(x * .05 + 80, z * .05 + 4) + (hash(Math.round(x * 9), Math.round(z * 9)) - .5) * .55; return n < .5 ? 0 : n < .68 ? 1 : 2 }

// ---- What the ground is made of: 0 rock, 1 dirt of the road, 2 grass, 3 mud, 4 shingle, 5 snow, 6 ice
export const GROUND = { rock: 0, dirt: 1, grass: 2, mud: 3, shingle: 4, snow: 5, ice: 6 }, GRIP = [.95, .85, .72, .33, .62, .55, .2]
export const BOGS = [[PLACE.over - 8, PLACE.over + 9], [PLACE.swamp + 30, PLACE.swamp + 42], [PLACE.swamp + 92, PLACE.swamp + 107], [PLACE.swamp + 164, PLACE.swamp + 175]]          // where the wheels sink
export function ground(x, z) {
  const d = far(x, z), s = along(x, z), h = height(x, z), n = normal(x, z)
  if (d < 6) for (const [a, b] of BOGS) if (s > a && s < b) return 3
  if (d < 30 && h < ICE + .02 && pond(x, z) < 1.02) return 6
  if (h < WATER + .55 && n.y > .7) return swampy(x, z) > .4 ? 3 : 4
  if (n.y > .8 && snowy(x, z, h) > .5 && !(s > PLACE.climb && s < PLACE.top && d < 5)) return 5
  if (d < 3.6 && (s < PLACE.climb - 2 || s > PLACE.top + 3)) return 1
  return n.y < .8 || d < 4.5 ? 0 : 2
}

// ---- Things that stand still: trees, boulders, posts
export const TREES = [], ROCKS = [], CRAGS = [], POSTS = [], HOUSES = [], LAMPS = [], BLOCKS = []     // tree { x, y, z, r, h, kind 0 pine 1 dead }, rock { x, y, z, r, sx, sy, sz, a, kind }, crag { x, y, z, r, h, a, seed } a tall block of a cliff, y is its foot, post { x, y, z, h }, house { x, y, z, yaw, w, d, kind }, lamp { x, y, z }, block { x, y, z, hx, hy, hz, yaw, pitch } solid boxes of what people have built
export const KINDS = 9                                                      // so many shapes of boulders
{
  const rnd = random(77), P = PLACE, cells = new Map(), key = (x, z) => Math.floor(x / 12) * 4096 + Math.floor(z / 12), note = t => { const k = key(t.x, t.z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); return t }
  // Is there room of r metres round this point
  const clear = (x, z, r) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const t of cells.get(key(x + i * 12, z + j * 12)) || []) if (Math.hypot(t.x - x, t.z - z) < r + (t.look === undefined ? t.r : 0)) return false; return true }
  const tree = (x, z, h = 9 + rnd() * 6, kind = 0, look = woods(x, z)) => TREES.push(note({ x, z, y: height(x, z) - .15, r: .15 + h * .014, h, kind, look, a: rnd() * 6.3 }))
  const rock = (x, z, r, sink = .3, flat = 1) => { const k = Math.floor(rnd() * 5); ROCKS.push(note({ x, z, r, y: height(x, z) - r * sink, sx: .85 + rnd() * .5, sy: (.7 + rnd() * .45) * flat, sz: .85 + rnd() * .5, a: rnd() * 6.3, kind: k })) }
  const shop = (x, z) => { const s = along(x, z); return s > P.town - 12 && s < P.end + 34 && far(x, z) < 22 }
  // The country is filled in two halves, the south and the north
  const PARTS = [{ z: -985, n: 1080 }, { z: Z0, n: 1060 }], spotIn = (part, e) => [X0 + e + rnd() * (NX - e * 2), part.z + e + rnd() * (part.n - e * 2)]
  // u along the road and v across it, seen from a bridge, a gate or a tunnel
  const seen = (b, x, z) => [(x - b.r.x) * b.r.dx + (z - b.r.z) * b.r.dz, (x - b.r.x) * -b.r.dz + (z - b.r.z) * b.r.dx]
  const north = (x, z, more) => { if (z > -920) return false; let [u, v] = seen(GATE, x, z); if (Math.abs(u) < 2.5 + more && Math.abs(v) < 62 || Math.abs(u) < 9 && Math.abs(v) < 10 || Math.hypot(x - WAGON.x, z - WAGON.z) < 7 + more) return true; [u, v] = seen(BEAM, x, z); if (Math.abs(u) < 5.5 + more && Math.abs(v) < 44) return true; if (Math.abs(x + 250) < 7 + more && z < -1298 && z > -1394) return true; [u, v] = seen(HOLE, x, z); return Math.abs(u) < HOLE.long + 2 && Math.abs(v) < 4.4 + more }
  // Nothing grows where people have built, in the water and on the ice
  const camp = at(9), taken = (x, z, more = 0) => north(x, z, more) || pond(x, z) < 1.12 || Math.hypot(x - camp.x, z - camp.z) < 13 || Math.hypot(x - GAPX, z - GAPZ - 12) < 9 + more || Math.hypot(x + 240, z + 367) < 17 + more || Object.values(SITES).some(t => Math.hypot(t.x - x, t.z - z) < t.r + (t === SITES.mill ? 4 : 0) + more)
  // The gate of stone over the rockfall: big slabs from wall to wall, high above the roof
  for (const [a, up, r, w, k] of [[-8.6, 4.4, 3.6, 1, 5], [-6.6, 7.9, 3, 1.1, 6], [-3.6, 10.2, 2.6, 1.25, 7], [-.2, 11, 2.5, 1.3, 8], [3.4, 10.3, 2.7, 1.25, 5], [6.4, 7.8, 3.1, 1.1, 7], [8.8, 4.2, 3.7, 1, 6]]) { const p = beside(P.fall + 1.5, a), r0 = at(P.fall); ROCKS.push({ ...p, r, y: r0.y + up, sx: w, sy: .86, sz: 1.15, a: Math.atan2(-r0.dx, -r0.dz) + a * .02, kind: k, over: up > 6 }) }
  // The cliffs: tall blocks, shoulder to shoulder, wherever the ground is steep
  for (const part of PARTS) for (let n = 0, most = CRAGS.length + 1000; n < 90000 && CRAGS.length < most; n++) {
    const [x, z] = spotIn(part, 8), d = far(x, z); if (d > (n < 60000 ? 78 : 150) || Math.min(x - X0, X0 + NX - x, z - Z0, Z0 + NZ - z) < 24) continue; const u = normal(x, z, 5); if (u.y > .7) continue
    const l = Math.hypot(u.x, u.z), gx = u.x / l, gz = u.z / l, lo = Math.min(height(x + gx * 8, z + gz * 8), height(x + gx * 5, z + gz * 5)), hi = Math.max(height(x - gx * 8, z - gz * 8), height(x - gx * 5, z - gz * 5)), rise = hi - lo; if (rise < 6.5) continue
    const r = clamp(rise * (.21 + rnd() * rnd() * .32), 2.4, 3.6 + clamp((d - 8) * .32, 0, 9)), s = along(x, z), shelf = s > P.log + 20 && s < P.gap + 20, high = s > P.span - 50 && s < P.span + 50; if (d < r * 1.12 + (shelf ? 3.3 : 4.4) || taken(x, z, r + 1) || shop(x, z)) continue
    if (Math.abs(x - GAPX) < 8 + r && z > GAPZ - 24 && z < GAPZ + 34 || !clear(x, z, r * (d < 90 ? .16 : .4))) continue
    const foot = Math.min(lo, height(x, z)) - 2; let h = (hi - foot) * (rnd() < .3 ? .5 + rnd() * .4 : .92 + rnd() * .2) + .6; if (shelf && lake(x, z) < 1.3 || high && d < 34) h = Math.min(h, at(s).y - 1.1 - rnd() * 2 - foot); h = Math.min(h, r * (4.6 + rnd() * 1.6)); if (h < 4) continue
    CRAGS.push(note({ x, z, r, y: foot, h, a: Math.atan2(gx, gz) + (rnd() - .5) * .9, seed: Math.floor(rnd() * 1e6) }))
  }
  // Domes on the meadows and at the foot of the cliffs
  for (const part of PARTS) for (let n = 0, m = 0; n < 9000 && m < 90; n++) { const [x, z] = spotIn(part, 14), d = far(x, z), r = 1.4 + rnd() * rnd() * 3.4; if (d < r * 1.3 + 6 || d > 62 || shop(x, z) || height(x, z) < WATER + .3 || taken(x, z, r + 1) || normal(x, z, 3).y < .86 || swampy(x, z) > .3 || !clear(x, z, r * 1.2)) continue; m++; ROCKS.push(note({ x, z, r, y: height(x, z) - r * .34, sx: .9 + rnd() * .5, sy: .65 + rnd() * .45, sz: .9 + rnd() * .5, a: rnd() * 6.3, kind: 5 + Math.floor(rnd() * 4) })) }
  // Islands in the lake, stacks in the sea
  for (const [x, z, r] of [[-152, -1858, 8], [-166, -1868, 5], [-112, -1946, 9], [-18, -1942, 8], [-6, -1936, 5], [28, -1968, 7], [-214, -1900, 10], [72, -1926, 6], [-128, -318, 7], [-133, -326, 5], [-70, -372, 8.5], [-61, -366, 6], [-40, -322, 5.5]]) CRAGS.push(note({ x, z, r, y: height(x, z) - 1, h: WATER - height(x, z) + 1 + r * (.7 + rnd() * .5), a: rnd() * 6.3, seed: Math.floor(rnd() * 1e6) }))
  // Strong trees where a winch needs them: tall pines, their trunks bare. Over the steep climb they stand straight ahead, where the road turns away to the left: the rope pulls up the middle, and the way on is free
  for (const [s, a] of [[P.climb - 9, 6.2], [P.top + 18, 4.3], [P.top + 24, 6.8], [P.top + 31, -5.8], [P.log - 11, -5.6], [P.log + 11, -5.2], [P.ledge - 14, -4.8], [P.ledge + 6, -4.6], [P.gap - 14, -4.8], [P.gap + 14, -4.8], [P.gap + 21, 5.6], [P.bank - 9, 5.4], [P.over + 9, 5.4], [P.over + 14, -5.6], [P.fall - 13, -4.6], [P.fall + 13, 4.6], [P.ridge - 16, 5.2], [P.ridge - 3, -5.2], [P.ridge + 10, 5.2], [P.ridge + 26, -5.2], [P.jam - 17, -5.6], [P.jam + 17, 5.4], [P.beam - 12, 5], [P.beam + 12, -4.8], [P.beam + 17, 5.2], [P.hole - 12, -5.4], [P.out + 12, 5], [P.slide - 22, 5.4], [P.slide + 18, -5.2], [P.span - 50, -5], [P.span + 52, 5], [P.bend + 20, 5.6], [P.bend2 - 24, 5.4]]) { const p = beside(s, a); tree(p.x, p.z, 12 + rnd() * 3, 0, 2) }
  // In the swamp only dead ones are left, close to every bad place
  for (const [a, b] of BOGS.slice(1)) for (const [l, k] of [[a - 5, -4.2], [b + 4.5, 4.3], [b + 9, -4.5], [b + 16, 4.6], [b + 23, -4.7]]) { const p = beside(l, k); tree(p.x, p.z, 5.5 + rnd() * 2, 1) }
  for (let n = 0; n < 4000 && TREES.length < 130; n++) { const x = -270 + rnd() * 290, z = -575 + rnd() * 140; if (swampy(x, z) > .55 && far(x, z) > 5.5 && height(x, z) > WATER - .5 && clear(x, z, 6)) tree(x, z, 4 + rnd() * 5, 1) }
  // Boulders to go round, and small ones to feel in the seat
  for (const [s, a, r, f] of [[44, 4.6, 1.2, 1], [84, -4.8, 1.35, 1], [P.climb - 14, 3.9, 1.5, 1], [P.climb - 3, -4.4, 2.1, 1], [P.climb - 2, 4.6, 2.3, 1], [P.ledge + 16, -2.4, 1.1, 1], [P.gap + 44, 3.5, 1.2, 1], [P.gap + 70, -3.7, 1.4, 1], [P.gap + 98, 2.2, .9, 1], [P.night - 22, 4.2, 1.3, 1], [P.night + 34, -4, 1.2, 1], [P.out + 46, 3.8, 1.4, 1], [P.bend - 30, -4, 1.3, 1], [P.up + 40, 4.2, 1.4, 1], [P.down - 30, -4, 1.2, 1], [P.foot - 50, 3.9, 1.3, 1]]) { const p = beside(s, a); rock(p.x, p.z, r, .25, f) }
  for (let s = 26; s < P.finish - 14; s += 2.4 + rnd() * 6) { if (s > P.town - 4 && s < P.gate + 10 || Math.abs(s - P.beam) < 11 || s > P.hole - 4 && s < P.out + 4 || s > P.pier - 14 && s < P.land + 14 || Math.abs(s - P.span) < 55 || s > GAP.from - 9 && s < GAP.to + 9 || s > P.bank + 4 && s < P.over - 6 || s > P.swamp && s < P.dry && rnd() < .7 || Math.abs(s - P.fall) < 8) continue; const p = beside(s, (rnd() - .5) * 5); if (pond(p.x, p.z) > 1.05) rock(p.x, p.z, .16 + rnd() * rnd() * .34, .35, .8) }
  for (let n = 0; n < 46; n++) { const a = (rnd() - .5) * 34, p = beside(P.bank + 6 + rnd() * (P.over - P.bank - 12), a); rock(p.x, p.z, Math.abs(a) < 3.6 ? .2 + rnd() * .26 : .4 + rnd() * 1.1, .35, .7) }
  // Rubble at the foot of the cliffs
  for (const part of PARTS) for (let n = 0, most = ROCKS.length + 560; n < 24000 && ROCKS.length < most; n++) { const [x, z] = spotIn(part, 12), d = far(x, z), h = height(x, z); if (d < 6.4 || d > 62 || shop(x, z) || h < 5) continue; const up = normal(x, z, 6).y; if (up > .94 || up < .62 || normal(x, z, 1).y < .72 || taken(x, z, 1.5)) continue; const r = .6 + rnd() * rnd() * 2.2; if (d < 5.2 + r || !clear(x, z, r * .75)) continue; rock(x, z, r, .3) }
  // The wood stands in groups, with open grass between them
  // From the pass one sees the sea and the lighthouse below, and the headland itself lies open
  const pass = at(P.brow + 10), vista = (x, z, top) => { if (z > pass.z) return false; if (z < -1775 && fbm(x * .045 + 9, z * .045, 2) < .6) return true; const dx = x - pass.x, dz = z - pass.z, l = Math.hypot(dx, dz), a = Math.atan2(dx, -dz); return l < 420 && a > -1.05 && a < .12 && top > pass.y + 2 - l * .062 }
  for (const part of PARTS) for (let n = 0, most = TREES.length + 2000; n < 130000 && TREES.length < most; n++) {
    const [x, z] = spotIn(part, 10), d = far(x, z); if (d < 7.5 || d > 62 || taken(x, z, 1.5) || shop(x, z)) continue; const h = height(x, z); if (h < WATER + 1 || Math.abs(x - GAPX) < 9 && Math.abs(z - GAPZ) < 60 || normal(x, z, 1.5).y < .8 || swampy(x, z) > .5) continue
    const open = golden(x, z) * smooth(70, 40, d) * .5 + smooth(26, 9, d) * .13 + smooth(70, 30, along(x, z) < 0 ? 99 : along(x, z)) * .2 + snowy(x, z, h) * .06; if (fbm(x * .03 + 50, z * .03, 3) < .43 + open || !clear(x, z, 1.9 + rnd() * 2)) continue; const tall = 6.5 + rnd() * 9.5; if (!vista(x, z, h + tall)) tree(x, z, tall, 0)
  }
  // Poles of the old line into the town
  for (let i = 0; i < 8; i++) { const p = beside(P.town - 92 + i * 13, -7.4); BLOCKS.push({ ...p, y: height(p.x, p.z) + 3.4, hx: .11, hy: 3.6, hz: .11, yaw: rnd() * .4, pitch: (rnd() - .5) * .08, pole: 1 }) }
  // Round bales of hay in the golden meadow
  for (const [s, a, t] of [[34, 21, .4], [47, -24, 1.3], [66, 29, 2], [74, 42, .8], [112, 25, 2.6], [121, -20, .2], [131, 37, 1.1], [26, -40, 2.2]]) { const p = beside(P.dry + s, a); BLOCKS.push({ ...p, y: height(p.x, p.z) + .66, hx: .62, hy: .66, hz: .6, yaw: t, pitch: 0, bale: 1 }) }
  // What is left of the fence above the lake, and one along the meadow; on the mountain one along the edge, and a last one above the sea
  for (const [a, b, side] of [[P.bend + 30, P.slide - 24, -3.4], [P.up + 10, P.span - 56, 3.4], [P.brow + 26, P.down - 10, -3.6], [P.foot + 20, P.finish - 24, -3.8]]) for (let s = a; s < b; s += 4) if ((s * 7 | 0) % 5) POSTS.push((p => ({ ...p, y: height(p.x, p.z) - .1, h: 1, fence: 1 }))(beside(s, side)))
  for (let s = P.dry + 38; s < P.dry + 142; s += 4) if ((s < P.dry + 80 || s > P.dry + 102) && (s * 3 | 0) % 7) POSTS.push((p => ({ ...p, y: height(p.x, p.z) - .1, h: 1.05, fence: 1 }))(beside(s, -7.6)))
  for (let s = P.log + 34; s < P.gap - 26; s += 4) if ((s * 7 | 0) % 5) POSTS.push((p => ({ ...p, y: height(p.x, p.z) - .1, h: 1, fence: 1 }))(beside(s, 2.9)))
  for (const [s, a] of [[P.gap - 7.2, -2.7], [P.gap - 7.2, 2.7], [P.gap + 7.2, -2.7], [P.gap + 7.2, 2.7], [P.bank - 2, -4.6], [P.over - 9, 4.8], [P.pier - 9.5, 3], [P.pier - 9.5, -3.2], [P.land + 9.5, 3], [P.land + 9.5, -3.2], [P.span - 44, -2.9], [P.span - 44, 2.9], [P.span + 44, -2.9], [P.span + 44, 2.9], [P.beam - 8, -2.6], [P.beam - 8, 2.6], [P.beam + 8, -2.6], [P.beam + 8, 2.6]]) { const p = beside(s, a); POSTS.push({ ...p, y: height(p.x, p.z), h: 1.25 }) }
  // The old town: houses along the street, lamps, the station at its end
  for (const [s, a, w, d, kind] of [[P.town + 3, -11, 7, 6, 0], [P.town + 7, 10.5, 6, 7, 1], [P.town + 14, -11.5, 8, 6.5, 2], [P.town + 19, 11, 7.5, 6, 0], [P.town + 25, -10.8, 6.4, 6, 1], [P.town + 31, 11.4, 8.4, 7, 2]]) { const p = beside(s, a), r = at(s); HOUSES.push({ ...p, y: height(p.x, p.z) - .1, yaw: Math.atan2(-r.dx, -r.dz) + (a < 0 ? Math.PI / 2 : -Math.PI / 2) + (rnd() - .5) * .16, w, d, kind }) }
  for (const [s, a] of [[P.town - 2, 4.6], [P.town + 11, -4.8], [P.town + 23, 4.8], [P.end + 1, -5], [SITES.mill.s - 8, 9.5], [SITES.mill.s + 12, 10.5], [P.gate - 6, 5.4], [P.gate - 9, -8.4], [P.pier - 12, 5], [P.land + 12, -5]]) { const p = beside(s, a); LAMPS.push({ ...p, y: height(p.x, p.z) }) }
}
// The solid parts of what people have built: [x, y, z, half sizes, turn, tilt] seen from the middle of the place, -z ahead
const STAIR = 2.55, RISE = 2.2, LEAN = Math.atan2(RISE, STAIR * 2 - 1), SLOPE = Math.hypot(RISE, STAIR * 2 - 1) / 2
export const TOWER = { stair: STAIR, rise: RISE, lean: LEAN, slope: SLOPE, top: RISE * 4, half: 2 }
for (const [name, list] of Object.entries({
  hut: [[0, .05, 0, 1.3, .05, 1.3], [0, 1.1, 1.25, 1.3, 1.05, .05], [-1.25, 1.1, 0, .05, 1.05, 1.3], [1.25, 1.1, 0, .05, 1.05, 1.3], [-.87, 1.1, -1.25, .43, 1.05, .05], [.87, 1.1, -1.25, .43, 1.05, .05], [0, 2.3, 0, 1.4, .12, 1.4]],
  pier: [[0, -.08, 0, 1, .08, 6.2], [0, -.08, -7.4, 2.3, .08, 1.3], [2.1, -.5, -2.6, .6, .3, 1.6]],
  tower: [0, 1, 2, 3].flatMap(i => { const a = -i * Math.PI / 2, turn = (x, z) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)], [mx, mz] = turn(0, -STAIR), [cx, cz] = turn(STAIR, -STAIR); return [[mx, RISE * (i + .5) - .06, mz, .5, .06, SLOPE + .04, a - Math.PI / 2, LEAN], [cx, RISE * (i + 1) - .06, cz, .5, .06, .5, 0, 0]] }).concat([[0, RISE * 4 - .06, 0, 2, .06, 2], [-1.55, RISE * 4 - .06, -STAIR, .55, .06, .5], [2, RISE * 4 + .5, 0, .05, .5, 2], [-2, RISE * 4 + .5, 0, .05, .5, 2], [0, RISE * 4 + .5, 2, 2, .5, .05], [.5, RISE * 4 + .5, -2, 1.5, .5, .05]], [-1, 1].flatMap(a => [-1, 1].map(b => [a * 1.9, RISE * 2 + 1, b * 1.9, .1, RISE * 2 + 2, .1]))),
  mill: [...[-3.2, 1.2, 5.6].flatMap(x => [-3, 3].map(z => [x, 1.9, z, .12, 1.9, .12])), [1.2, .45, 0, 1.9, .45, .55], [-4.6, .75, -7, 1.8, .75, 2.6], [-4.4, .4, 5.6, .55, .4, 1.9], [-2.8, .55, 5.6, .55, .55, 1.9], [4.4, 3.6, -7.6, .16, 3.6, .16], [7.4, 1.4, 6.4, 1.7, 1.4, 1.7]],
  barn: [[0, 1.8, 6, 4.5, 1.8, .08], [-4.5, 1.8, 0, .08, 1.8, 6], [4.5, 1.8, 0, .08, 1.8, 6], [-3.15, 1.8, -6, 1.35, 1.8, .08], [3.15, 1.8, -6, 1.35, 1.8, .08], [0, 2.35, 4, 4.4, .07, 2], [-2.32, 4.72, 0, 6.5, .07, 2.75, Math.PI / 2, -.5], [2.32, 4.72, 0, 6.5, .07, 2.75, Math.PI / 2, .5], [-3.1, .62, 3.4, .62, .62, .6], [-1.7, .62, 4.6, .62, .62, .6, .5], [3.4, .5, -1, .7, .5, 1.6], ...[-1, 1].flatMap(a => [-1, 1].map(b => [8.6 + a * .85, 1.6, -3.4 + b * .85, .09, 1.7, .09]))],
  tank: [-1, 1].flatMap(a => [-1, 1].map(b => [a * 1.5, 3, b * 1.5, .12, 3.2, .12])),
  light: [[0, 7, 0, 1.9, 7.4, 1.9], [0, 7, 0, 1.9, 7.4, 1.9, Math.PI / 4], [6.2, 1.5, 1.2, 2.9, 1.7, 2.2], [0, .1, 0, 2.7, .25, 2.7]],
})) { const t = SITES[name], c = Math.cos(t.yaw), s = Math.sin(t.yaw); t.solid = list.map(([x, y, z, hx, hy, hz, yaw = 0, pitch = 0]) => { const b = { x: t.x + x * c + z * s, y: t.y + y, z: t.z - x * s + z * c, hx, hy, hz, yaw: t.yaw + yaw, pitch }; BLOCKS.push(b); return { ...b, at: [x, y, z], turn: yaw } }) }
// The same for the northern half: the wall of the depot, the vault of the tunnel, the logs, the landings of the ferry, the trestle
{
  const solid = (b, u, v, y, hx, hy, hz, o) => BLOCKS.push({ ...b.side(u, v), y, hx, hy, hz, yaw: b.yaw, pitch: 0, ...o })
  for (const way of [-1, 1]) for (let k = 0, v = way * (GATE.half + .35); k < 15; k++, v += way * 4) { const m = v + way * 2, p = GATE.side(0, m), h = Math.max(height(p.x, p.z), ...[-2, 2].map(e => { const q = GATE.side(0, m + e); return height(q.x, q.z) })); if (h > GATE.top + 13) break; solid(GATE, 0, m, Math.min(height(p.x, p.z), h) + 1.1, 2, 2.3, .14, { wall: 1 + k }) }
  for (const a of [-1, 1]) { solid(GATE, 0, a * (GATE.half + .25), GATE.top + 2.9, .28, 3.6, .3); solid(HOLE, 0, a * (HOLE.wide + .35), HOLE.top + 2.2, .35, 2.6, HOLE.long); solid(BEAM, 0, a * 1.1, BEAM.top - .3, .36, .3, BEAM.long); solid(SPAN, 0, a * (SPAN.half - .1), SPAN.top + .12, .1, .14, SPAN.long + .6); for (const k of [-1, 1]) solid(SPAN, k * (SPAN.long / 2 + 1.2), 0, SPAN.top - .2, a * SPAN.half < 0 ? .01 : SPAN.half, .2, SPAN.long / 2 - .8) }
  BLOCKS.push({ x: WAGON.x, y: WAGON.y + 1.9, z: WAGON.z, hx: 1.25, hy: 1.9, hz: 5, yaw: WAGON.yaw, pitch: 0 }, { ...GATE.side(GATE.basket.f - .2, GATE.basket.a + 1.35), y: GATE.top + .25, hx: .45, hy: .25, hz: .35, yaw: GATE.yaw, pitch: 0 })
  solid(GATE, 0, 0, GATE.top + 6.7, 3.1, .25, .3); solid(HOLE, 0, 0, HOLE.top + 5.3, 4.1, .3, HOLE.long)
  for (const z of [RAFT.near + RAFT.hz + .15 + 5, RAFT.far - RAFT.hz - .15 - 5]) BLOCKS.push({ x: RAFT.x, y: RAFT.top - .3, z, hx: 2.3, hy: .3, hz: 5, yaw: 0, pitch: 0 })
}
// The brook falls off the shelf into the canyon under the bridge: the way of the water, [z, height]
export const FALLS = { x: GAPX, z: GAPZ + 16, way: [[23.6, 48], [21.4, 47.7], [19.6, 46.2], [18.4, 42], [17.7, 34], [17, 24], [16.3, 14], [15.7, 7.4], [15.5, 6.9]].map(([z, y]) => [GAPZ + z, y]) }
export const vec0 = { x: 0, y: 0, z: 0 }
// The river runs west; the lake stands still
export const flow = (x, z) => x > -216 ? vec0 : { x: -1.5 * smooth(-216, -236, x), y: 0, z: 0 }
// The points of a boulder: a ball of 42 points, pressed and dented, the same for the eye and for the wheels
const BALL = (() => { const t = (1 + Math.sqrt(5)) / 2, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(p => { const l = Math.hypot(...p); return p.map(n => n / l) }), f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]; return { v, f } })()
export function sphere(n) { let { v, f } = BALL; v = v.map(p => [...p]); while (n-- > 0) { const seen = new Map(), mid = (a, b) => { const k = a < b ? a * 1e5 + b : b * 1e5 + a; if (!seen.has(k)) { const p = v[a].map((x, i) => x + v[b][i]), l = Math.hypot(...p); seen.set(k, v.push(p.map(x => x / l)) - 1) } return seen.get(k) }; f = f.flatMap(([a, b, c]) => { const p = mid(a, b), q = mid(b, c), r = mid(c, a); return [[a, p, r], [b, q, p], [c, r, q], [p, q, r]] }) } return { v, f } }
// Dents and flat faces for a point of the ball, for each kind of boulder
const CUTS = Array.from({ length: KINDS }, (_, k) => { const r = random(500 + k * 13); return Array.from({ length: k < 5 ? 11 : 9 }, () => { const a = r() * 6.283, y = r() * 1.7 - .7, c = Math.sqrt(Math.max(0, 1 - y * y)); return [Math.cos(a) * c, y, Math.sin(a) * c, (k < 5 ? .62 : .52) + r() * .26] }) })
export function dent(p, k) { let s = 1; for (const [x, y, z, d] of CUTS[k]) { const a = p[0] * x + p[1] * y + p[2] * z; if (a > .05) { const t = d / a; if (t < s) s = s * .05 + t * .95 } } return p.map(v => v * s * 1.12) }
// A block of a cliff: a post of four to seven sides with worn edges, wider at the foot, with steps on some sides. n points round, the rings one above another, the same for the eye and for the wheels
export function crag(t, fine = true) {
  const r = random(t.seed), n = 4 + Math.floor(r() * 3.4), far = t.away ? 1 : 0, lean = (r() - .5) * .14, flat = .62 + r() * .3, turn = r() * 6, foot = far ? 1.7 + r() * .5 : 1.12 + r() * .22, corners = Array.from({ length: n }, (_, i) => { const a = turn + (i + (r() - .5) * .7) / n * 6.2832, l = t.r * (.9 + r() * .42); return [Math.cos(a) * l * 1.14, Math.sin(a) * l * flat] }), tilt = [(r() - .5) * .6, (r() - .5) * .6]
  // On these sides the block steps back, from this height up
  const steps = corners.map(() => r() < .5 ? [.22 + r() * .6, .7 + r() * .18] : [2, 1]), round = [], soft = far ? .2 : .15
  corners.forEach((p, i) => { const a = corners[(i + n - 1) % n], b = corners[(i + 1) % n], m = (q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], u = m(a, soft), v = m(b, soft), w = [(u[0] + v[0]) / 4 + p[0] / 2, (u[1] + v[1]) / 4 + p[1] / 2, i]; if (fine) round.push([...u, i], w, [...v, i], [(p[0] + b[0]) / 2 * 1.03, (p[1] + b[1]) / 2 * 1.03, i]); else round.push(w) })
  const c = Math.cos(t.a), s = Math.sin(t.a), bevel = Math.min(.24 * t.r, 1.5), top = 1 - bevel * 1.3 / t.h, heights = [0, .16, .3, .44, .58, .72, .86].map(f => f * top).concat(top, 1 - bevel * .45 / t.h, 1 - bevel * .08 / t.h, 1), v = [], N = heights.length, shut = far ? .5 : .86
  heights.forEach((f, j) => { const k = mix(foot, shut, (f / top > 1 ? 1 : f / top) ** .7) * (j < N - 3 ? 1 : [.95, .8, .4][j - N + 3]); for (const [x, z, i] of round) { const [sf, sk] = steps[i]; let q = k * (f > sf ? sk : 1); q *= 1 + (noise(x * .3 + t.seed % 97, f * t.h * .2 + z * .3) - .5) * (j < N - 1 ? .2 : 0); const X = x * q + lean * f * t.h, Z = z * q, y = f * t.h + (x * tilt[0] + z * tilt[1]) * q * f * f * f; v.push([X * c + Z * s, y, -X * s + Z * c]) } })
  v.push([lean * t.h * c, t.h * 1.0 + bevel * .1, -lean * t.h * s]); return { v, n: round.length, rings: N }
}
const HULL = sphere(1).v, HULL2 = sphere(2).v
export const stone = t => { const ball = t.r > 1.9 ? HULL2 : HULL, o = new Float32Array(ball.length * 3), c = Math.cos(t.a), s = Math.sin(t.a); ball.forEach((p, i) => { const q = dent(p, t.kind), x = q[0] * t.sx * t.r, y = q[1] * t.sy * t.r, z = q[2] * t.sz * t.r; o[i * 3] = x * c + z * s; o[i * 3 + 1] = y; o[i * 3 + 2] = -x * s + z * c }); return o }
