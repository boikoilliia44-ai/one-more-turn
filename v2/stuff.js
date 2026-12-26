// Things to carry, the hook and its rope, the remains of the bridge, the camp and the petrol station.
import * as T from 'three'
import * as W from './world.js'
import { build, geometry, box, round, ball, pill, tube, ring, limb, slab, lathe, plate, canvas, paint, gloss, lump, AIR } from './shapes.js'
import { TYPES, THINGS } from './kinds.js'
import { doorLeaf } from './camper.js'

const C = { wood: '#a9743f', pale: '#cf9d62', dark: '#6b4528', steel: '#b4b7b4', black: '#29282b', red: '#c23a26', cream: '#efe3c6' }, c = new T.Color(), R = Math.PI / 2
const label = (w, h, draw) => new T.MeshLambertMaterial({ map: canvas(w, h, draw) })
export function createThing(type) {
  const k = TYPES[type], s = k.size, P = []
  if (type === 'plank') { for (const x of [-.166, .166]) P.push([round(.318, .09, 5.6, .018), (X, y, z) => c.set(C.wood).lerp(TINT, W.fbm(X * 9 + 3, z * 1.3 + x * 40, 3)), x, 0, 0]); for (const z of [-2.2, 0, 2.2]) P.push([round(.6, .035, .13, .01), C.dark, 0, -.055, z]) }
  if (type === 'log') { P.push([tube(.29, .31, 6.2, 16), (x, y, z) => c.set('#7c5234').lerp(TINT2, W.noise(Math.atan2(x, z) * 5 + 9, y * 1.4)), 0, 0, 0], [tube(.27, .27, 6.22, 16), '#d9aa70', 0, 0, 0], [tube(.15, .15, 6.23, 14), '#c08c52', 0, 0, 0]); for (const [y, a, l] of [[-2, 1, .5], [-.4, 3.6, .7], [1.1, .2, .45], [2.2, 2.4, .55]]) P.push([limb([[0, y, 0, .08], [Math.sin(a) * l, y + .15, Math.cos(a) * l, .05]], 7), '#73492d']) }
  if (type === 'hammer') P.push([tube(.016, .02, .3, 8), '#c4803f', 0, 0, .02, R], [round(.12, .05, .05, .012), '#565a5e', 0, 0, -.13], [tube(.026, .026, .03, 10), '#3f4347', -.065, 0, -.13, 0, 0, R])
  if (type === 'scrap') P.push([round(.34, .012, .48, .005), (x, y, z) => c.set('#8d9296').lerp(RUST, W.fbm(x * 9, z * 9, 3)), 0, 0, 0], [round(.02, .03, .46, .004), '#6f7478', -.1, .014, 0], [round(.02, .03, .46, .004), '#6f7478', .1, .014, 0])
  if (type === 'oil') P.push([tube(.085, .085, .22, 18), '#2f6f8f', 0, -.01, 0], [tube(.087, .087, .1, 18), '#f0d060', 0, 0, 0], [tube(.03, .085, .03, 14), C.steel, 0, .11, 0], [tube(.02, .02, .03, 10), C.red, 0, .135, 0])
  if (type === 'fuel') P.push([round(.18, .3, .26, .035, 2), C.red, 0, -.02, 0], [round(.184, .02, .2, .008), '#8f2318', 0, .03, 0], [round(.184, .02, .2, .008), '#8f2318', 0, -.07, 0], [limb([[0, .13, -.07, .014], [0, .165, -.04, .014], [0, .165, .04, .014], [0, .13, .07, .014]], 6, 2), '#8f2318'], [tube(.025, .03, .05, 10), C.black, 0, .14, -.1, -.4])
  if (type === 'wheel') P.push([lathe([[.2, -.11], [.3, -.12], [.37, -.115], [.4, -.07], [.4, .07], [.37, .115], [.3, .12], [.2, .11]], 26), '#29282d'], [tube(.23, .23, .14, 20), C.cream], [tube(.08, .08, .2, 12), C.steel])
  if (type === 'meat') P.push([lathe([[0, -.012], [.07, -.012], [.076, 0], [.07, .012], [0, .014]], 16), '#8a4a28', 0, -.004, 0], [lathe([[0, -.025], [.066, -.025], [.075, -.014], [0, -.012]], 16), '#e0a95c'], [lathe([[.076, .008], [.07, .024], [.04, .05], [0, .058]], 16), '#dc9c4a'], [lathe([[.08, .004], [.086, .008], [.07, .014]], 9), '#7fae3f'])
  if (type === 'soda') P.push([tube(.033, .033, .1, 14), '#e2632c', 0, 0, 0], [tube(.034, .034, .03, 14), '#fff1cf', 0, .004, 0], [tube(.026, .033, .01, 14), C.steel, 0, .055, 0], [tube(.033, .026, .01, 14), C.steel, 0, -.055, 0])
  if (type === 'kit') P.push([round(.3, .2, .16, .03, 2), '#f4efe2'], [round(.05, .11, .165, .004), C.red], [round(.12, .04, .166, .004), C.red], [limb([[-.06, .1, 0, .011], [-.05, .13, 0, .011], [.05, .13, 0, .011], [.06, .1, 0, .011]], 6), C.black])
  if (type === 'ball') P.push([ball(.12, 20, 14), (x, y, z) => c.set(Math.floor(Math.atan2(x, z) / 1.0472 + 9) % 2 ? '#e8692d' : '#fff3da')])
  if (type === 'box') P.push([round(.52, .24, .34, .035, 2), '#3c86a0', 0, -.05, 0], [round(.54, .09, .36, .03, 2), '#f4efe2', 0, .12, 0], [limb([[-.24, .06, .18, .012], [-.24, .19, .18, .012], [.24, .19, .18, .012], [.24, .06, .18, .012]], 6), C.steel])
  if (type === 'chair') { for (const x of [-.2, .2]) P.push([limb([[x, -.3, -.2, .013], [x, .02, .16, .013]], 6), C.steel], [limb([[x, -.3, .18, .013], [x, .0, -.2, .013]], 6), C.steel], [limb([[x, -.06, .1, .013], [x, .36, .22, .013]], 6), C.steel], [round(.04, .025, .34, .01), C.wood, x * 1.12, .14, .02]); P.push([round(.4, .02, .38, .008), (x, y, z) => c.set(Math.floor((x + .2) * 12) % 2 ? '#e07a2f' : '#fff0d2'), 0, -.02, -.02, .06], [round(.4, .34, .02, .008), (x) => c.set(Math.floor((x + .2) * 12) % 2 ? '#e07a2f' : '#fff0d2'), 0, .2, .19, .28]) }
  if (type === 'radio') P.push([round(.3, .18, .11, .02, 2), '#8a4b2a'], [round(.13, .13, .02, .01), '#e7d8b4', -.07, 0, -.052], [round(.11, .035, .02, .005), '#ffd98a', .075, .035, -.052], [tube(.018, .018, .02, 10), C.steel, .05, -.035, -.058, R], [tube(.018, .018, .02, 10), C.steel, .1, -.035, -.058, R], [limb([[.12, .08, .03, .004], [.2, .3, .04, .003]], 4), C.steel])
  if (type === 'door') { const m = doorLeaf([0, 0, 0, 0, 0, 0]), g = new T.Group(); m.position.set(-.4, -.885, 0); g.add(m); return g }
  if (type === 'beer') P.push([tube(.036, .036, .1, 14), '#8a4a1c', 0, -.015, 0], [lathe([[.036, .035], [.034, .05], [.016, .07], [.014, .1], [0, .1]], 14), '#7a3f16'], [tube(.0365, .0365, .05, 14), '#f3e6c2', 0, -.015, 0], [tube(.037, .037, .012, 14), '#c23a26', 0, -.015, 0], [tube(.016, .016, .012, 10), '#d9b04a', 0, .104, 0])
  if (type === 'smokes') P.push([round(.09, .115, .036, .005), '#f2ead6', 0, 0, 0], [round(.091, .04, .037, .004), '#b8392b', 0, .022, 0], [tube(.006, .006, .03, 6), '#fff8ea', -.02, .066, 0], [tube(.006, .006, .024, 6), '#e0a458', .004, .066, 0])
  if (k.shape === 'rock') return rock(k)
  const m = build(P, ['plank', 'log', 'chair'].includes(type) ? paint : gloss); return m
}
const TINT = new T.Color('#dcae74'), TINT2 = new T.Color('#4f3322'), RUST = new T.Color('#a5552c')

// The same dented ball as in the physics (sim.js), only finer
function rock(k) {
  const { v, f } = W.sphere(k.heavy ? 3 : 2), g = new T.BufferGeometry(), col = [], r = k.size[0]; g.setAttribute('position', new T.Float32BufferAttribute(v.flatMap(p => { const q = W.dent(p, k.form); const n = W.fbm(p[0] * 3 + 9, p[1] * 3 + p[2] * 4, 3), t = c.set('#8b8a83').lerp(MOSS, Math.max(0, p[1] - .35) * .9 * n * 1.6).multiplyScalar(.72 + n * .5); col.push(t.r, t.g, t.b); return [q[0] * 1.1 * r, q[1] * .85 * r, q[2] * r] }), 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(f.flat()); g.computeVertexNormals()
  const m = new T.Mesh(g, paint); m.castShadow = m.receiveShadow = true; return m
}
const MOSS = new T.Color('#6f7d43')

export function createHook() { const m = build([[ring(.045, .016, 14), C.red, 0, .1, 0], [limb([[0, .06, 0, .024], [0, 0, 0, .026], [.05, -.06, 0, .026], [.02, -.13, 0, .025], [-.05, -.1, 0, .018], [-.055, -.055, 0, .008]], 8, 3), '#e4b23c'], [round(.02, .08, .02, .005), C.steel, -.02, -.02, 0, 0, 0, .5]], gloss); return m }
// A steel rope: sags when it is loose, lies on the ground where the ground is in the way
export function createRope(color = '#3a3a3e') {
  const N = 26, S = 5, g = new T.BufferGeometry(), pos = new Float32Array((N + 1) * S * 3), nor = new Float32Array(pos.length), idx = []; for (let i = 0; i < N; i++) for (let k = 0; k < S; k++) { const a = i * S + k, b = i * S + (k + 1) % S; idx.push(a, b, a + S, b, b + S, a + S) } g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setIndex(idx)
  const m = new T.Mesh(g, new T.MeshPhongMaterial({ color, shininess: 60, specular: 0x777777 })); m.frustumCulled = false; m.castShadow = true; const d = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), P = Array.from({ length: N + 1 }, () => new T.Vector3())
  return { m, set(a, b, len, tense, t) {
    const l = a.distanceTo(b), slack = Math.max(0, len - l), sag = Math.sqrt(slack * Math.max(l, .3) * .37) * .9 + .02 * l, hum = tense > .3 ? Math.sin(t * 70) * .006 * tense : 0
    for (let i = 0; i <= N; i++) { const f = i / N; P[i].lerpVectors(a, b, f); P[i].y -= 4 * f * (1 - f) * sag - hum * Math.sin(f * 3.14); if (i > 0 && i < N) { const h = W.height(P[i].x, P[i].z) + .035; if (P[i].y < h) P[i].y = h } }
    for (let i = 0; i <= N; i++) { d.subVectors(P[Math.min(N, i + 1)], P[Math.max(0, i - 1)]).normalize(); u.set(0, 1, 0).addScaledVector(d, -d.y).normalize(); if (u.lengthSq() < .1) u.set(1, 0, 0); v.crossVectors(d, u); for (let k = 0; k < S; k++) { const q = k / S * 6.283, x = Math.cos(q), y = Math.sin(q), o = (i * S + k) * 3; for (const [j, e] of ['x', 'y', 'z'].entries()) { nor[o + j] = u[e] * x + v[e] * y; pos[o + j] = P[i][e] + nor[o + j] * .017 } } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true
  } }
}

// ---- What stands along the road
export function createScenery(scene) {
  const P = W.PLACE, B = W.BRIDGE, list = [], put = (o, s, a, lift = 0, turn = 0) => { const p = W.beside(s, a), r = W.at(s); o.position.set(p.x, W.height(p.x, p.z) + lift, p.z); o.rotation.y = Math.atan2(-r.dx, -r.dz) + turn; scene.add(o); return o }
  // The bridge: two decks with broken ends, posts and slack ropes
  { const g = [], rnd = W.random(5); for (const k of [-1, 1]) { for (let i = 0; i < 12; i++) { const z = -k * (2 + i * .4) - k * .2, end = i < 2 ? rnd() * .5 : 0; g.push([round(4.3 - end * 2, .09, .36, .015), c2(C.wood, C.pale, rnd()), (rnd() - .5) * .1 + end * (rnd() < .5 ? 1 : -1), -.045, z, 0, (rnd() - .5) * (i < 2 ? .12 : .02), 0]) } for (const x of [-1.5, 1.5]) g.push([tube(.13, .15, 5.6, 10), C.dark, x, -.24, -k * 4.7, R]); for (const x of [-1.6, 1.6]) g.push([limb([[x, -.4, -k * 3.2, .1], [x * .9, -5, -k * 6.6, .13]], 8), C.dark]); g.push([limb([[-1.6, -.5, -k * 2.7, .06], [1.2, -3, -k * 5, .06]], 6), C.dark])
      for (const x of [-2.05, 2.05]) for (const z of [2.3, 4.4, 6.5]) g.push([limb([[x, -.2, -k * z, .06], [x + (rnd() - .5) * .16, 1, -k * z + (rnd() - .5) * .14, .055]], 7), C.wood]); for (const x of [-2.05, 2.05]) g.push([limb([[x, .85, -k * 6.5, .022], [x, .62, -k * 5.4, .022], [x, .86, -k * 4.4, .022], [x, .55, -k * 3.3, .022], [x, .84, -k * 2.3, .022], [x * 1.02, .2, -k * 1.9, .02], [x * 1.03, -1.2, -k * 1.8, .016]], 6, 3), '#b89a6a']) }
    const m = build(g); m.position.set(B.side(0).x, B.top, B.side(0).z); m.rotation.y = B.yaw; scene.add(m) }
  { const g = []; for (const t of W.POSTS) g.push([tube(.11, .13, t.h + .3, 10), C.dark, t.x, t.y + t.h / 2 - .15, t.z], [tube(.125, .125, .06, 10), C.red, t.x, t.y + t.h - .16, t.z], [ring(.07, .016, 14), C.steel, t.x, t.y + .8, t.z + .13]); scene.add(build(g)) }
  // Signs: a yellow square on its corner with a picture
  const sign = (draw, s, a, turn = Math.PI) => { const g = new T.Group(); g.add(build([[tube(.035, .04, 1.9, 8), C.steel, 0, .85, 0], [slab([[0, .5], [.5, 0], [0, -.5], [-.5, 0]], .03, .01), '#3a3430', 0, 1.75, .02]], gloss)); const f = new T.Mesh(new T.CircleGeometry(.66, 4), label(128, 128, x => { x.fillStyle = '#f2b632'; x.fillRect(0, 0, 128, 128); x.strokeStyle = x.fillStyle = '#231d18'; x.lineWidth = 7; x.lineCap = x.lineJoin = 'round'; x.strokeRect(-10, -10, 0, 0); draw(x) })); f.position.set(0, 1.75, -.0); f.rotation.y = 0; f.scale.setScalar(.7); f.position.z = .045; g.add(f); return put(g, s, a, 0, turn) }
  sign(x => { x.beginPath(); x.moveTo(34, 34); x.lineTo(34, 92); x.lineTo(76, 92); x.closePath(); x.fill(); for (const [a, b, r] of [[72, 52, 8], [86, 72, 6], [60, 38, 5]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill() } }, P.fall - 26, 3.9, 0); sign(x => { x.beginPath(); x.moveTo(30, 88); x.lineTo(98, 48); x.lineTo(98, 88); x.closePath(); x.fill(); x.fillRect(48, 48, 22, 13) }, P.climb - 24, 4.3, 0); sign(x => { x.fillRect(22, 66, 30, 8); x.fillRect(78, 66, 30, 8); x.beginPath(); x.moveTo(64, 56); x.lineTo(64, 90); x.stroke(); x.beginPath(); x.arc(64, 42, 6, 0, 7); x.fill() }, P.gap - 27, -3.5, 0); sign(x => { for (const y of [62, 78]) { x.beginPath(); for (let i = 0; i < 9; i++) x.lineTo(30 + i * 8.5, y + (i % 2) * 7); x.stroke() } x.fillRect(48, 40, 32, 13) }, P.bank - 17, 3.9, 0)
  // Little flags where one comes back to
  for (const s of W.STOPS.slice(1, -1)) put(build([[tube(.03, .035, 1.5, 8), C.pale, 0, .65, 0], [slab([[0, 0], [.52, -.13], [.42, -.2], [.5, -.3], [0, -.34]], .02), C.red, .02, 1.38, 0]]), s.s, -3.3)
  camp(put); list.push(station(put)); return { step(t) { fire.step(t) } }
}
const c2 = (a, b, k) => '#' + new T.Color(a).lerp(new T.Color(b), k).getHexString()
const fire = { step() {} }
function camp(put) {
  const tent = build([[slab([[-1.15, 0], [0, 1.35], [1.15, 0]], 2.2, 0), (x, y, z) => c.set(Math.abs(z) > 1.05 ? '#d9b36a' : '#e08a3c')], [slab([[-.3, 0], [0, .95], [.3, 0]], .02), '#5a3b24', 0, 0, -1.11], [limb([[0, 1.33, -1.1, .02], [0, 1.5, -1.12, .02], [0, .05, -2.1, .012]], 5), '#efe3c6'], [limb([[-1.1, .06, -1.1, .012], [-1.7, 0, -1.4, .012]], 4), '#efe3c6'], [limb([[1.1, .06, -1.1, .012], [1.7, 0, -1.4, .012]], 4), '#efe3c6']]); put(tent, 3, 7.2, 0, 1.25)
  const pit = [], rnd = W.random(3); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; pit.push([lump(.13 + rnd() * .05, 1, .2, i), '#8f8378', Math.cos(a) * .46, .04, Math.sin(a) * .46]) } for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .4; pit.push([limb([[Math.cos(a) * .3, .03, Math.sin(a) * .3, .05], [0, .3, 0, .035]], 6), i % 2 ? '#4a2f20' : '#2b211c']) } pit.push([limb([[-.6, 0, .1, .025], [0, 1.05, 0, .025]], 6), C.dark], [limb([[.6, 0, .1, .025], [0, 1.05, 0, .025]], 6), C.dark], [limb([[0, 0, -.7, .025], [0, 1.05, 0, .025]], 6), C.dark], [tube(.004, .004, .45, 4), C.steel, 0, .82, 0], [lathe([[0, .46], [.13, .46], [.16, .52], [.15, .62], [.14, .62]], 14), '#33343a']); put(build(pit), 4.4, 4.8)
  const flameM = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .92, toneMapped: false, depthWrite: false }), flames = [0, 1, 2].map(i => { const m = new T.Mesh(geometry([[lathe([[0, 0], [.12, .06], [.1, .2], [.04, .36], [0, .44]], 8), (x, y) => c.set('#ff7a1c').lerp(YEL, Math.max(0, 1 - y * 3))]]), flameM); put(m, 4.4, 4.8, .06); m.position.x += Math.cos(i * 2.1) * .09; m.position.z += Math.sin(i * 2.1) * .09; return m }); fire.step = t => flames.forEach((m, i) => { m.scale.set(1 + Math.sin(t * 9 + i) * .15, .8 + Math.sin(t * 13 + i * 2) * .25, 1); m.rotation.y = t * 2 + i })
  put(build([[pill(.2, 1.5, 12), '#7a5236', 0, .17, 0, 0, 0, R], [tube(.19, .19, 1.86, 12), '#dcae74', 0, .17, 0, 0, 0, R]]), 6.2, 5.9, 0, .5)
}
const YEL = new T.Color('#ffe27a')
function station(put) {
  const s = W.PLACE.end + 6, G = [], glass = '#8fc0c8'
  // A small shop with a flat roof and a canopy over two old pumps
  G.push([round(9, 3, 5, .08), '#f0e2c0', 0, 1.5, 0], [round(9.6, .34, 5.6, .06), '#2f7d74', 0, 3.1, 0], [round(9.05, .5, 5.05, .04), '#dd7a32', 0, .25, 0], [round(3.4, 1.5, .08, .05), glass, -2.2, 1.55, 2.5], [round(1.1, 2.2, .08, .04), '#7a4a2c', .6, 1.1, 2.52], [round(.8, 1, .1, .03), glass, .6, 1.5, 2.53], [round(1.9, 1.2, .08, .05), glass, 2.9, 1.6, 2.5], [round(8.4, .26, 6, .06), '#f4ead0', 0, 3.7, 7], [round(8.6, .14, 6.2, .05), '#dd7a32', 0, 3.86, 7]); for (const x of [-3.4, 3.4]) G.push([tube(.11, .13, 3.7, 10), C.cream, x, 1.8, 7])
  for (const x of [-1.2, 1.2]) G.push([round(.62, 1.5, .5, .06, 2), '#c9402c', x, .85, 7], [round(.5, .4, .52, .03), '#fff4d8', x, 1.25, 7], [ball(.2, 14, 10), '#fff1c8', x, 1.86, 7], [round(.9, .16, .9, .04), '#b7ab96', x, .08, 7], [limb([[x + .32, 1.1, 7, .025], [x + .5, .6, 7.05, .025], [x + .4, .3, 7.1, .025], [x + .34, .9, 7.12, .025]], 6, 4), C.black]); G.push([round(2.4, .06, .5, .02), C.wood, 2.8, .5, 3.1], [round(.1, .5, .4, .02), C.dark, 1.9, .25, 3.1], [round(.1, .5, .4, .02), C.dark, 3.7, .25, 3.1], [tube(.3, .27, .8, 14), '#5d7f7a', -4, .4, 3.1])
  const m = build(G), g = new T.Group(); g.add(m); const board = new T.Mesh(new T.PlaneGeometry(4.6, 1.15), new T.MeshBasicMaterial({ toneMapped: false, map: canvas(512, 128, (x, w, h) => { x.fillStyle = '#1f3d3a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffcf6b'; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16); x.font = '700 78px "Fira Sans Extra Condensed",sans-serif'; x.textAlign = 'center'; x.fillStyle = '#ffe9b0'; x.fillText('ЗАПРАВКА', w / 2, 92) }) })); board.position.set(0, 4.55, 9.6); g.add(board, build([[round(4.8, 1.3, .08, .04), '#4a3a2c', 0, 4.55, 9.54], [tube(.05, .05, .7, 8), C.steel, -1.8, 3.95, 9.4], [tube(.05, .05, .7, 8), C.steel, 1.8, 3.95, 9.4]])); put(g, s, -14.5, 0, -R); g.rotation.y += Math.PI; return g
}
