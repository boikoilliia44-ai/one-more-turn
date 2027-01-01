// Small things that make the camper a home: tiles, an oven, mugs on hooks, books, a guitar, plants, a string of lamps, a compass that knows the way.
// furnish() only adds parts to the lists of salon.js: W wood and cloth, M paint and metal, B whatever goes with the rear wall, art flat pictures
import * as T from 'three'
import { geometry, build, box, round, tube, ball, ring, limb, slab, soft, lathe, canvas } from './shapes.js'
import { DOOR, STOVE, HATCH } from './kinds.js'

const CELL = 256, GRID = 4
// Everything flat and printed, sixteen pictures in one: 0 our road on a map, 1 the pass, 2 a shopping list, 3 a calendar, 4-6 photographs, 7 a runner, 8 a doormat, 9 a towel, 10 a road atlas, 11 a clock, 12 a pennant, 13 a cassette list, 14 a tin label, 15 a warning sign
export const paper = () => canvas(CELL * GRID, CELL * GRID, g => {
  const at = (i, d) => { g.save(); g.translate(i % GRID * CELL, (i / GRID | 0) * CELL); g.beginPath(); g.rect(0, 0, CELL, CELL); g.clip(); d(); g.restore() }, S = (w, c, p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => i ? g.quadraticCurveTo(p[i - 1][0] + 18, p[i - 1][1] - 8, x, y) : g.moveTo(x, y)); g.stroke() }, fill = (c, x = 0, y = 0, w = CELL, h = CELL) => { g.fillStyle = c; g.fillRect(x, y, w, h) }, disc = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }, poly = (c, p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill() }, text = (t, x, y, size, c, align = 'center') => { g.fillStyle = c; g.font = `700 ${size}px sans-serif`; g.textAlign = align; g.fillText(t, x, y) }
  const rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(11), hills = (a, b, list) => { const s = g.createLinearGradient(0, 0, 0, 200); s.addColorStop(0, a); s.addColorStop(1, b); g.fillStyle = s; g.fillRect(0, 0, 256, 256); for (const [c, y, h, k] of list) { g.fillStyle = c; g.beginPath(); g.moveTo(0, 256); for (let x = 0; x <= 256; x += 8) g.lineTo(x, y - Math.abs(Math.sin(x * k + h)) * h); g.lineTo(256, 256); g.fill() } }
  at(0, () => { fill('#e8ddb8'); for (const [x, y, r] of [[40, 200, 60], [90, 60, 46], [215, 180, 50]]) disc('#b9c78c', x, y, r); S(18, '#8ec3cf', [[-10, 150], [70, 140], [130, 175], [270, 150]]); S(9, '#fff', [[20, 235], [50, 185], [95, 165], [85, 115], [130, 80], [165, 110], [200, 70], [236, 30]]); S(5, '#c2452b', [[20, 235], [50, 185], [95, 165], [85, 115], [130, 80], [165, 110], [200, 70], [236, 30]]); for (const [x, y] of [[120, 62], [140, 52], [160, 66]]) poly('#8c7a62', [[x - 14, y + 14], [x, y - 12], [x + 14, y + 14]]); g.strokeStyle = 'rgba(90,60,30,.25)'; g.lineWidth = 2; for (const k of [64, 128, 192]) { g.strokeRect(k, 0, .1, 256); g.strokeRect(0, k, 256, .1) } })
  at(1, () => { hills('#5c93b8', '#f1c98c', [['#8a93a6', 150, 90, .021], ['#b26a3c', 180, 50, .03], ['#2f5a3a', 212, 26, .05]]); disc('#fff4c8', 196, 62, 20) })
  at(2, () => { fill('#f4efdd'); ['олива', 'котлети', 'мотузка', 'касети'].forEach((t, i) => { text(t, 52, 62 + i * 50, 34, '#4a3a2c', 'left'); g.strokeStyle = '#a8432a'; g.lineWidth = 5; g.strokeRect(18, 40 + i * 50, 20, 20) }) })
  at(3, () => { fill('#f7f0dc'); fill('#a8432a', 0, 0, 256, 60); text('ГРУДЕНЬ', 128, 44, 38, '#fff'); for (let i = 0; i < 31; i++) text(i + 1, 22 + i % 7 * 35, 92 + (i / 7 | 0) * 36, 20, '#4a3a2c') })
  // Photographs with a white edge
  const photo = (i, d) => at(i, () => { fill('#f3efe4'); g.save(); g.beginPath(); g.rect(14, 14, 228, 182); g.clip(); d(); g.restore() })
  photo(4, () => { hills('#7fb4d4', '#dcecee', [['#6c8a9c', 120, 60, .024], ['#3d6b48', 140, 24, .06]]); fill('#5fa9b8', 0, 140, 256, 80); fill('rgba(255,255,255,.35)', 40, 160, 90, 3); fill('rgba(255,255,255,.3)', 120, 176, 70, 3) })
  photo(5, () => { hills('#f3b56e', '#f8dba0', [['#a8674a', 130, 70, .02], ['#c98a4c', 176, 20, .03]]); fill('#efe3c0', 74, 128, 104, 44); fill('#a8432a', 74, 152, 104, 6); fill('#4a5b66', 82, 134, 24, 14); fill('#4a5b66', 116, 134, 24, 14); disc('#26231f', 96, 174, 11); disc('#26231f', 156, 174, 11) })
  photo(6, () => { hills('#2c3d5c', '#c9826a', [['#26324a', 130, 60, .03], ['#1b2536', 160, 30, .05]]); poly('#e8a13a', [[112, 180], [128, 130], [146, 180]]); poly('#ffe08a', [[120, 180], [129, 150], [138, 180]]); for (let i = 0; i < 26; i++) disc('#fff', 14 + rnd() * 228, 14 + rnd() * 70, 1.2) })
  // A woven runner: stripes across, a frayed edge
  at(7, () => { const C = ['#8f3f26', '#d9a24a', '#ece0c2', '#3f6f6c', '#ece0c2', '#d9a24a']; for (let y = 0; y < 256;) for (const [k, h] of [[0, 26], [1, 6], [2, 12], [3, 14], [4, 12], [5, 6]]) { fill(C[k], 0, y, 256, h); if (k === 3) for (let x = 8; x < 256; x += 24) poly('#ece0c2', [[x, y + 7], [x + 8, y + 2], [x + 16, y + 7], [x + 8, y + 12]]); if (!k) for (let x = 6; x < 256; x += 22) poly('#d9a24a', [[x, y + 20], [x + 8, y + 7], [x + 16, y + 20]]); y += h } g.globalAlpha = .16; for (let i = 0; i < 256; i += 3) { fill(i % 2 ? '#fff' : '#3a2010', 0, i, 256, 1); fill(i % 2 ? '#fff' : '#3a2010', i, 0, 1, 256) } g.globalAlpha = 1; fill('#7a3420', 0, 0, 8, 256); fill('#7a3420', 248, 0, 8, 256) })
  at(8, () => { fill('#5a4a38'); for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '30,22,14' : '150,120,84'},.4)`; g.fillRect(rnd() * 256, rnd() * 256, 2, 5) } g.strokeStyle = '#2c231a'; g.lineWidth = 12; g.strokeRect(14, 14, 228, 228) })
  at(9, () => { fill('#efe6d2'); for (const y of [30, 44, 200, 214]) fill('#3f7f86', 0, y, 256, 8); fill('#c2562c', 0, 60, 256, 5); fill('#c2562c', 0, 190, 256, 5); g.globalAlpha = .1; for (let i = 0; i < 256; i += 4) { fill('#5a4030', 0, i, 256, 1); fill('#5a4030', i, 0, 1, 256) } })
  at(10, () => { fill('#2f5f94'); fill('#f0c24a', 0, 176, 256, 80); text('АТЛАС', 128, 78, 54, '#fff'); text('ДОРІГ', 128, 132, 54, '#fff'); S(8, '#fff', [[20, 236], [80, 206], [140, 226], [236, 190]]) })
  at(11, () => { fill('#3a2a1c'); disc('#f4ecd8', 128, 128, 120); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.strokeStyle = '#3a2a1c'; g.lineWidth = i % 3 ? 6 : 12; g.beginPath(); g.moveTo(128 + Math.sin(a) * 108, 128 - Math.cos(a) * 108); g.lineTo(128 + Math.sin(a) * 90, 128 - Math.cos(a) * 90); g.stroke() } g.lineCap = 'round'; g.lineWidth = 13; g.beginPath(); g.moveTo(128, 128); g.lineTo(84, 98); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(128, 128); g.lineTo(168, 62); g.stroke(); disc('#a8432a', 128, 128, 10) })
  at(12, () => { fill('#a8432a'); poly('#e8c06a', [[128, 40], [196, 176], [60, 176]]); poly('#f6efdc', [[128, 40], [150, 84], [128, 98], [106, 84]]); text('ПЕРЕВАЛ', 128, 226, 40, '#f6efdc') })
  at(13, () => { fill('#efe3c0'); fill('#3f7f86', 0, 0, 256, 50); text('КАСЕТИ', 128, 37, 32, '#fff'); for (let i = 0; i < 6; i++) { fill('#4a3a2c', 24, 84 + i * 28, 110 + i * 37 % 90, 7) } })
  at(14, () => { fill('#d8b04a'); fill('#7a2f1c', 0, 70, 256, 116); text('КАВА', 128, 150, 64, '#f6efdc') })
  at(15, () => { fill('#f3efe4'); poly('#d23a22', [[128, 20], [236, 210], [20, 210]]); poly('#f8e08a', [[128, 62], [202, 192], [54, 192]]); fill('#2a211a', 120, 100, 16, 54); disc('#2a211a', 128, 172, 9) })
})
// A flat piece w × h of picture n, turned by the angles rx, ry, rz; part: which part of the picture [u0, u1, v0, v1]; cells: cut so that shade can lie on it
export function print(n, w, h, x, y, z, rx = 0, ry = 0, rz = 0, part = [0, 1, 0, 1], cells = [1, 1]) {
  const g = new T.PlaneGeometry(w, h, ...cells), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (n % GRID + .006 + .988 * (part[0] + (part[1] - part[0]) * uv.getX(i))) / GRID, (GRID - 1 - (n / GRID | 0) + .006 + .988 * (part[2] + (part[3] - part[2]) * uv.getY(i))) / GRID)
  g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))); g.translate(x, y, z); return g
}
const wood = (g, o = {}) => ({ k: 'wood', g, ...o }), cloth = { k: 'cloth', g: 'x' }, Q = Math.PI / 2

export function furnish({ W, M, B, art, own, H, I, REAR, vault, lean }) {
  // ---- The shell: a skirting board, a moulding under the ceiling, thin battens along it
  const runs = { '-1': [[-2.5, 1.66]], 1: [[-2.5, -1.03], [-.21, 1.66]] }
  for (const s of [-1, 1]) {
    for (const [a, b] of runs[s]) W.push([round(.02, .075, b - a, .006), H.dark, s * (I - .006), .04, (a + b) / 2, 0, 0, 0, wood('z')])
    W.push([round(.045, .06, 5.6, .018, 2), H.panel, s * (I - .02), 1.855, .1, 0, 0, 0, wood('z')], [round(.035, .014, 4.35, .005), H.panel, s * .64, vault(.64) - .004, .8, 0, 0, s * -.14, wood('z')])
  }
  // The step at the door: an aluminium edge, a mat. A woven runner along the aisle
  M.push([round(.05, .014, .8, .005), H.steel, 1.035, .01, DOOR.z]); for (let k = 0; k < 3; k++) M.push([round(.006, .006, .78, .002), '#5d5a54', 1.02 + k * .014, .019, DOOR.z])
  art.push(print(8, .36, .62, .8, .011, DOOR.z, -Q), print(7, .6, 1.12, -.02, .0095, .82, -Q, 0, 0, [0, 1, 0, 1], [3, 5]), print(7, .6, .62, -.02, .0095, -.052, -Q, 0, 0, [0, 1, 0, .553], [3, 3]))
  M.push([round(.62, .009, .02, .003), '#7a3420', -.02, .006, 1.385], [round(.62, .009, .02, .003), '#7a3420', -.02, .006, -.365]); for (let k = 0; k < 20; k++) for (const z of [1.405, -.385]) M.push([box(.008, .004, .035), '#e6d9b8', -.3 + k * .0295, .006, z])

  // ---- The kitchen: tiles, an oven with a towel on its handle, mugs, a roll of paper, a shelf for spices
  for (let r = 0; r < 2; r++) for (let k = 0; k < 15; k++) M.push([round(.012, .0755, .0755, .004), (k * 7 + r * 4) % 11 === 0 ? '#c8683a' : (k + r) % 5 === 3 ? '#e3c58d' : ['#efe7d3', '#e9dfc8', '#f2ecdc'][(k * 5 + r * 3) % 3], 1.047, .925 + r * .0785, -.1 + k * .0785])
  M.push([round(.03, .66, .47, .02, 2), '#2a2725', .533, .37, STOVE.z], [round(.034, .11, .47, .012, 2), H.steel, .53, .765, STOVE.z], [round(.012, .3, .36, .03, 2), '#0f0d0c', .514, .4, STOVE.z], [limb([[.52, .625, STOVE.z - .19, .008], [.487, .625, STOVE.z - .17, .009], [.487, .625, STOVE.z + .17, .009], [.52, .625, STOVE.z + .19, .008]], 8, 2), H.steel])
  for (let k = 0; k < 5; k++) M.push([tube(.019, .021, .022, 14), k === 2 ? '#b5452a' : '#26231f', .505, .77, STOVE.z - .17 + k * .085, 0, 0, Q], [box(.006, .028, .005), '#efe7d4', .492, .77, STOVE.z - .17 + k * .085, .3 + k * .8])
  { const a = print(9, .2, .34, .474, .455, STOVE.z - .06, 0, -Q, 0, [0, 1, 0, 1], [5, 6]), p = a.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) - Math.sin((p.getZ(i) - STOVE.z) * 38) * .008 * (1 - (p.getY(i) - .285) / .4)); a.computeVertexNormals(); art.push(a); M.push([round(.014, .012, .2, .005), '#efe6d2', .485, .633, STOVE.z - .06]) }
  M.push([round(.012, .012, .8, .004), H.bronze, .8, 1.637, .62])
  M.push([tube(.048, .048, .2, 20), '#f6f1e4', .96, 1.575, .05, Q], [tube(.018, .018, .24, 10), H.dark, .96, 1.575, .05, Q], [round(.012, .09, .012, .003), H.steel, .96, 1.61, -.075], [round(.012, .09, .012, .003), H.steel, .96, 1.61, .175])
  // Bottles and a brush by the sink, a tin with spoons, a board with bread on it
  M.push([lathe([[0, 0], [.026, 0], [.028, .01], [.028, .09], [.012, .115], [.012, .13], [0, .13]], 14), '#5f9a5a', .99, .884, .225], [tube(.014, .014, .02, 10), '#f0ead8', .99, 1.02, .225], [round(.05, .03, .08, .01), '#e6c14a', .62, .9, -.06], [round(.05, .012, .08, .005), '#4f8a4a', .62, .92, -.06])
  M.push([tube(.04, .036, .1, 16), '#d9b04a', .985, .935, .955], [ring(.04, .003, 16), H.steel, .985, .985, .955, Q]); for (const [a, b, h, c] of [[.1, .2, .19, '#b98a52'], [-.16, .1, .2, H.steel], [.05, -.2, .21, '#8a5a34']]) M.push([tube(.004, .005, h, 6), c, .985 + b * .06, .94 + h / 2, .955 + a * .1, a, 0, -b], [ball(.017, 8, 6), c, .985 + b * .24, .945 + h, .955 + a * .55, a, 0, -b, { size: [.5, 1.3, 1] }])
  art.push(print(14, .085, .065, .9465, .935, .955, 0, -Q))
  W.push([round(.02, .22, .15, .008), '#c99658', 1.02, 1.0, .82, 0, 0, .12, wood('y')])
  // The fridge: a freezer above, a chrome grip, magnets, a photograph
  M.push([round(.01, .008, .46, .002), '#a89c78', .512, .9, 1.32], [round(.016, .07, .018, .006), H.steel, .505, 1.0, 1.13]); for (const [y, z, c] of [[1.055, 1.3, '#3f7f86'], [1.03, 1.2, '#d9a24a'], [.72, 1.45, '#c23a26'], [.62, 1.28, '#4f8a4a']]) M.push([tube(.011, .011, .008, 12), c, .508, y, z, 0, 0, Q])
  art.push(print(4, .1, .1, .5085, .62, 1.5, 0, -Q, .06), print(12, .07, .07, .5085, .98, 1.26, 0, -Q, -.05))

  // ---- Round the table: a steel edge, wooden backs of the benches, a sill with plants
  M.push([slab(soft([[-.366, -.346], [.366, -.346], [.366, .346], [-.366, .346]], .03), .022, .004), H.steel, -.73, .757, -.38, Q])
  for (const [z, s] of [[-1.06, -1], [.28, 1]]) for (const x of [-.885, -.535]) W.push([round(.345, .5, .03, .012), H.panel, x, .73, z + s * .272, s * .1, 0, 0, wood('x')])
  W.push([round(.075, .022, 1.02, .008), H.panel, -1.02, .945, -.42, 0, 0, 0, wood('z')])
  const pot = (x, y, z, r, c) => M.push([lathe([[0, 0], [r * .72, 0], [r * .98, r * 1.35], [r * 1.12, r * 1.4], [r * 1.12, r * 1.7], [r * .94, r * 1.7], [r * .9, r * 1.45], [0, r * 1.45]], 18), c, x, y, z], [tube(r * .9, r * .9, .004, 14), '#3a281c', x, y + r * 1.5, z])
  pot(-1.02, .956, -.82, .034, '#c56a3c'); M.push([ball(.03, 12, 10), '#5f8f4a', -1.02, 1.045, -.82, 0, 0, 0, { size: [1, 1.5, 1] }], [ball(.014, 8, 6), '#e0703a', -1.02, 1.095, -.82]); for (let k = 0; k < 8; k++) M.push([limb([[-1.02 + Math.cos(k * .785) * .03, 1.01, -.82 + Math.sin(k * .785) * .03, .003], [-1.02 + Math.cos(k * .785) * .033, 1.05, -.82 + Math.sin(k * .785) * .033, .0035], [-1.02 + Math.cos(k * .785) * .016, 1.085, -.82 + Math.sin(k * .785) * .016, .002]], 4), '#7fae62'])
  pot(-1.02, .956, .0, .034, '#3f7f86'); for (let k = 0; k < 13; k++) { const a = k * 2.4, l = .035 + k % 4 * .009; M.push([ball(.02, 7, 5), k % 3 ? '#6f9f5c' : '#8fbf72', -1.02 + Math.cos(a) * l * .8, 1.012 + (13 - k) * .0035, Math.sin(a) * l, 0, -a, .7, { size: [1.2, .3, .7] }]) }

  // ---- The bedroom: cushions, a shelf with books over the rear window, a guitar, a clock
  W.push([round(.3, .28, .1, .05, 3), '#3f7f7a', -.86, .6, 2.6, -.35, .5, .1, cloth], [round(.3, .28, .1, .05, 3), '#cf9a3a', .88, .6, 2.62, -.35, -.5, -.08, cloth])
  B.push([round(1.5, .022, .15, .008), H.panel, 0, 1.712, REAR - .085, 0, 0, 0, wood('x')]); for (const x of [-.6, .6]) B.push([slab([[0, 0], [.1, 0], [0, -.09]], .02, .004), H.dark, x, 1.7, REAR - .005, 0, Q])
  let x = -.7; for (const [w, h, c, t] of [[.032, .15, '#8f3f26'], [.024, .135, '#d9a24a'], [.036, .16, '#33566b'], [.022, .14, '#ece0c2'], [.03, .15, '#4c6b44'], [.028, .125, '#a8432a', -.16], [.034, .155, '#6b4a6e', -.16]]) { B.push([round(w, h, .11, .004), c, x + w / 2, 1.724 + h / 2, REAR - .08, 0, 0, t || 0], [box(w * .7, .008, .112), '#e8d9a8', x + w / 2 + (t ? .012 : 0), 1.724 + h * .78, REAR - .08, 0, 0, t || 0]); x += w + (t ? .012 : .002) }
  B.push([round(.16, .035, .11, .004), '#33566b', .62, 1.742, REAR - .08, 0, .2], [round(.14, .03, .1, .004), '#d9a24a', .62, 1.775, REAR - .08, 0, -.1], [tube(.045, .05, .12, 14), '#b5452a', .1, 1.784, REAR - .08], [tube(.03, .045, .02, 14), '#2a2725', .1, 1.853, REAR - .08], [lathe([[0, 0], [.03, 0], [.045, .03], [.045, .07], [.03, .1], [0, .1]], 14), '#ece0c2', .32, 1.724, REAR - .08])
  { // The guitar hangs on the left wall: u along the wall, v up, d out of it
    const P = [[0, -.2], [.09, -.185], [.14, -.13], [.145, -.06], [.115, 0], [.1, .05], [.108, .1], [.09, .155], [.03, .175], [-.03, .175], [-.09, .155], [-.108, .1], [-.1, .05], [-.115, 0], [-.145, -.06], [-.14, -.13], [-.09, -.185]], X = -I + .05, Y = .98, Z = 2.68
    const put = (g, c, u, v, d, o, to = W) => to.push([g, c, X + d, Y + v, Z - u, 0, Q, 0, o]), veneer = wood('y'), disc = tube(.042, .042, .004, 20); disc.rotateX(Q)
    put(slab(soft(P, .025), .066, .008), '#c98a42', 0, 0, 0, veneer); put(slab(soft(P.map(([a, b]) => [a * 1.03, b * 1.03]), .025), .05, .006), '#6a3a20', 0, 0, -.004); put(disc, '#24170e', 0, .035, .034); put(round(.1, .02, .012, .004), '#4a2a18', 0, -.09, .038)
    put(round(.042, .42, .024, .008), '#5a3620', 0, .36, .022, veneer); put(round(.062, .12, .02, .01), '#4a2a18', 0, .62, .014, veneer); for (let k = 0; k < 9; k++) put(box(.04, .003, .004), '#cfc7b2', 0, .2 + k * .042, .036)
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) put(ball(.009, 8, 6), H.steel, s * .04, .585 + k * .035, .014, {}, M); for (let k = -2; k < 3; k++) put(box(.0015, .66, .0015), '#e8e2d0', k * .007, .24, .043, {}, M); put(round(.05, .02, .05, .006), H.dark, 0, .7, -.01, {}, M)
  }
  // ---- By the door: a picture, a rail with a hat and a torch, a fire extinguisher
  const zz = -1.31; M.push([round(.012, .25, .33, .004), H.dark, I - .003, 1.18, zz]); art.push(print(1, .3, .22, I - .0105, 1.18, zz, 0, -Q)); W.push([round(.02, .05, .36, .008), H.panel, I - .008, 1.62, zz, 0, 0, 0, wood('z')]); for (const k of [-.13, 0, .13]) M.push([limb([[I - .015, 1.62, zz + k, .006], [I - .05, 1.61, zz + k, .006], [I - .06, 1.635, zz + k, .007]], 6), H.steel])
  { const hat = lathe([[.06, .0], [.165, -.012], [.17, -.006], [.1, .008], [.092, .02], [.084, .078], [.055, .094], [.02, .088], [0, .086]], 26); W.push([hat, '#c9a262', I - .06, 1.52, zz - .06, 0, 0, Q * .92, { k: 'cloth', g: 'x' }], [lathe([[.095, .014], [.0935, .04]], 26), '#8f3f26', I - .06, 1.52, zz - .06, 0, 0, Q * .92]) }
  M.push([tube(.018, .018, .12, 12), '#d23a22', I - .055, 1.53, zz + .13], [tube(.027, .018, .035, 14), '#26231f', I - .055, 1.455, zz + .13], [ring(.012, .003, 10), H.steel, I - .055, 1.6, zz + .13, 0, Q])
  M.push([lathe([[0, 0], [.052, 0], [.056, .012], [.056, .27], [.03, .315], [.02, .33], [0, .33]], 18), '#c92f1c', I - .07, .26, zz], [round(.03, .05, .03, .008), '#26231f', I - .07, .61, zz], [round(.02, .016, .1, .006), '#26231f', I - .07, .645, zz + .025, .2], [limb([[I - .07, .61, zz - .015, .009], [I - .08, .6, zz - .07, .01], [I - .08, .46, zz - .075, .01]], 7, 3), '#26231f'], [round(.012, .1, .075, .004), '#f3efe4', I - .124, .42, zz], [ring(.058, .005, 18), H.steel, I - .07, .5, zz, Q])

  // ---- The cab: sun visors, a clock, a two-way radio, arm rests, rubber mats, an atlas
  for (const s of [-1, 1]) { W.push([round(.66, .17, .022, .011, 2), '#c7ab84', s * .52, 1.735, -2.625, 1.12, 0, 0, cloth], [round(.07, .06, .5, .025, 2), H.leather, s * (I - .025), .86, -1.98], [round(.05, .2, .54, .015), H.panel, s * (I - .02), .46, -1.98, 0, 0, 0, wood('z')], [round(.02, .035, .56, .008), H.dark, s * (I - .046), .55, -1.98, 0, 0, 0, wood('z')]); M.push([limb([[s * .22, 1.79, -2.7, .006], [s * .22, 1.765, -2.68, .006], [s * .82, 1.765, -2.68, .006], [s * .82, 1.79, -2.7, .006]], 6), H.steel], [round(.5, .012, .46, .006), '#2b2826', s * .56, .01, -2.27]); for (let k = 0; k < 9; k++) M.push([box(.44, .006, .012), '#3b3835', s * .56, .018, -2.45 + k * .045]) }
  M.push([round(.24, .07, .17, .012, 2), '#25231f', .5, 1.86, -2.56], [round(.1, .03, .006, .003), '#e8a13a', .47, 1.868, -2.474], [tube(.013, .015, .016, 12), H.steel, .575, 1.86, -2.47, Q], [tube(.01, .012, .014, 12), H.steel, .4, 1.868, -2.47, Q], [round(.2, .012, .012, .004), H.steel, .5, 1.829, -2.476], [round(.055, .075, .03, .012, 2), '#2f2c28', .64, 1.735, -2.5, -.2], [round(.04, .035, .004, .002), '#6b6760', .64, 1.742, -2.483, -.2])
  { const c = []; for (let k = 0; k <= 60; k++) { const t = k / 60, a = k * 1.6; c.push([.6 + .035 * t + Math.cos(a) * .009, 1.825 - Math.sin(Math.min(1, t * 1.25) * Math.PI) * .13 - t * .12, -2.49 + Math.sin(a) * .009, .0028]) } M.push([limb(c, 5), '#1c1a18']) }
  M.push([tube(.062, .062, .02, 24), H.dark, -.42, 1.868, -2.63, Q]); art.push(dialPlate(.056, -.42, 1.868, -2.6185)); art.push(print(10, .16, .2, .86, .897, -2.74, -Q, 0, .35))
  M.push([round(.15, .012, .19, .003), '#f3efe4', .86, .889, -2.74, 0, .35]); art.push(print(15, .07, .07, 1.053, .74, -1.62, 0, -Q))
  // The line of coloured lamps: under the ceiling along both sides, a little slack between the hooks
  const lamps = [], hue = ['#ffb347', '#ff7a4a', '#ffd98a', '#7fd0b0', '#ff9a5a', '#8fb8ff']; let n = 0
  for (const s of [-1, 1]) for (let k = 0; k < 13; k++) { const z0 = -2.52 + k * .32, z1 = z0 + .32, X = s * .7, Y = vault(.7) - .03, wire = []; for (let j = 0; j <= 4; j++) wire.push([X, Y - Math.sin(j / 4 * Math.PI) * .035, z0 + (z1 - z0) * j / 4, .0028]); M.push([limb(wire, 4), '#2f2a24']); for (const j of [1, 3]) { const p = wire[j]; M.push([tube(.007, .008, .016, 7), '#2f2a24', p[0], p[1] - .009, p[2]]); lamps.push([p[0], p[1] - .034, p[2], hue[n++ % hue.length]]) } }
  return lamps
}
// The face of the clock is round
function dialPlate(r, x, y, z) { const g = new T.CircleGeometry(r, 28), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (11 % GRID + .03 + .94 * uv.getX(i)) / GRID, (GRID - 1 - (11 / GRID | 0) + .03 + .94 * uv.getY(i)) / GRID); g.translate(x, y, z); return g }

// ---- What moves. Hung things swing with the camper: their shapes are given where they hang at rest, in the camper's metres, the light needs that. The compass turns against the camper
export function lively(body, H, { shiny, lamps, HUNG, watched }) {
  const hung = [], hang = ([x, y, z], speed, wide, ...meshes) => { const g = new T.Group(); g.position.set(x, y, z); for (const m of meshes) { m.position.set(-x, -y, -z); g.add(m) } body.add(g); hung.push({ g, speed, wide, a: 0, b: 0, u: 0, v: 0 }) }
  const solid = parts => { const m = watched(new T.Mesh(geometry(parts), shiny)); m.castShadow = m.receiveShadow = true; return m }
  // Three mugs under the cupboard
  const mug = (z, c) => [[lathe([[0, 0], [.03, 0], [.036, .008], [.038, .08], [.034, .08], [.032, .012], [0, .01]], 18), c, .8, 1.535, z], [ring(.021, .0052, 14), c, .8, 1.578, z + .053, 0, Q], [limb([[.8, 1.634, z + .06, .003], [.8, 1.612, z + .062, .003], [.8, 1.603, z + .056, .003]], 5), H.steel]]
  hang([.8, 1.634, .3], 7.2, 1, solid([...mug(.27, '#c2562c'), ...mug(.4, '#ece0c2'), ...mug(.8, '#3f7f86'), ...mug(.93, '#d9a24a')]))
  // A plant in a net of string, behind the driver
  { const [x, y, z] = [-.86, 1.9, -1.4], L = [[lathe([[0, 0], [.05, 0], [.075, .05], [.08, .1], [.074, .1], [.068, .055], [0, .05]], 20), '#d8c7a0', x, y - .43, z], [tube(.072, .072, .004, 16), '#3a281c', x, y - .345, z], [ball(.012, 8, 6), H.steel, x, y, z]]
    for (let k = 0; k < 4; k++) { const a = k * Q + .4; L.push([limb([[x, y, z, .0028], [x + Math.cos(a) * .082, y - .32, z + Math.sin(a) * .082, .003], [x + Math.cos(a) * .07, y - .41, z + Math.sin(a) * .07, .003], [x, y - .455, z, .003]], 5), '#efe2c2']) } L.push([limb([[x, y - .45, z, .006], [x, y - .53, z, .011]], 6), '#efe2c2'])
    for (let k = 0; k < 15; k++) { const a = k * 2.4, l = .1 + k % 4 * .035, c = Math.cos(a), s = Math.sin(a), low = .05 + k % 5 * .055, P = [[0, 0], [.35, .05], [.8, .01], [1, -low]].map(([f, h]) => [x + c * (.015 + l * f), y - .34 + h, z + s * (.015 + l * f), .0035]); L.push([limb(P, 5, 2), '#5d8a4c']); for (const [f, h] of [[.45, .045], [.8, .012], [1, -low]]) L.push([ball(.026, 7, 5), k % 3 ? '#6fa257' : '#8dbb6a', x + c * (.015 + l * f), y - .34 + h, z + s * (.015 + l * f), 0, -a, f > .9 ? -1.1 : -.35, { size: [1.25, .22, .8] }]) }
    hang([x, y, z], 4.6, .7, solid(L)) }
  // A lamp of amber glass over the table, and the bulbs on the line
  const glass = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), [hx, hy, hz] = HUNG, top = 1.93
  hang([hx, top, hz], 4, .55, solid([[limb([[hx, top, hz, .004], [hx, hy + .12, hz, .004]], 6), '#2a2521'], [tube(.018, .03, .03, 14), H.steel, hx, hy + .11, hz], [tube(.045, .045, .014, 18), H.steel, hx, top - .005, hz], [ring(.118, .004, 30), H.steel, hx, hy - .01, hz, Q]]), new T.Mesh(geometry([[lathe([[.118, 0], [.108, .045], [.075, .085], [.03, .1]], 30), '#e8953c', hx, hy - .01, hz], [ball(.032, 14, 10), '#ffe9b0', hx, hy + .03, hz]]), glass))
  body.add(new T.Mesh(geometry(lamps.map(([x, y, z, c]) => [ball(.015, 8, 6), c, x, y, z, 0, 0, 0, { size: [1, 1.35, 1] }])), glass))
  // Their shine: soft spots that face the eye
  const P = new T.BufferGeometry(); P.setAttribute('position', new T.Float32BufferAttribute(lamps.flatMap(l => [l[0], l[1], l[2]]), 3)); P.setAttribute('color', new T.Float32BufferAttribute(lamps.flatMap(l => new T.Color(l[3]).toArray()), 3))
  const halo = new T.Points(P, new T.PointsMaterial({ size: .24, vertexColors: true, map: canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(.25, 'rgba(255,255,255,.22)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64) }), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 })); halo.renderOrder = 5; body.add(halo)
  // The compass on the dashboard floats in its bowl
  const C = [-.085, .955, -2.6], bowl = solid([[tube(.03, .042, .03, 20), '#26231f', C[0], C[1] - .048, C[2]], [ring(.041, .0045, 26), H.steel, C[0], C[1] - .012, C[2], Q]]), art = canvas(256, 64, g => { g.fillStyle = '#2c4a52'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#f3e7c6'; g.font = '700 34px sans-serif'; g.textAlign = 'center'; for (let i = 0; i < 32; i++) g.fillRect(i * 8, 44, 2, i % 4 ? 6 : 12); ['Пн', 'Сх', 'Пд', 'Зх'].forEach((t, i) => { g.fillStyle = i ? '#f3e7c6' : '#ff6a3c'; g.fillText(t, i * 64 + 32, 36) }) })
  const card = new T.Mesh(new T.SphereGeometry(.037, 24, 14), new T.MeshPhongMaterial({ map: art, shininess: 120, specular: 0x999999 })); card.position.set(...C); body.add(bowl, card)
  // side and fore: how far a thing that hangs still would stand aside, in radians; lit: 0 to 1, the lamp
  return (dt, side, fore, heading, lit) => {
    dt = Math.min(dt, .04)
    for (const h of hung) { const k = h.speed * h.speed; h.u += ((side * h.wide - h.a) * k - h.u * 1.1) * dt; h.v += ((fore * h.wide - h.b) * k - h.v * 1.1) * dt; h.a = Math.max(-.7, Math.min(.7, h.a + h.u * dt)); h.b = Math.max(-.5, Math.min(.5, h.b + h.v * dt)); h.g.rotation.set(h.b, 0, h.a) }
    card.rotation.y = -heading; glass.color.setScalar(.42 + lit * .75); halo.material.opacity = lit; halo.visible = lit > .02
  }
}
