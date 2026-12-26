// How the animals look and move. Each is a few soft pieces on joints; posed from the numbers of the frame.
import * as T from 'three'
import * as W from './world.js'
import { build, geometry, ball, pill, round, tube, limb, lathe, slab, paint, gloss } from './shapes.js'
import { CALM, ALERT, CHASE, HIT, EAT, FLEE, DOWN, CARRY } from './kinds.js'

const c = new T.Color(), { clamp, noise } = W, G = (x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); return g }, add = (to, parts, m = paint) => { const o = build(parts, m); to.add(o); return o }
// Fur: a dark back, a lighter belly, tufts of both
const fur = (dark, light, k = 5) => { const a = new T.Color(dark), b = new T.Color(light); return (x, y, z) => c.copy(a).lerp(b, clamp(.5 - y * 1.1 + (noise(x * k + 7, z * k + y * k * 1.3) - .5) * .9, 0, 1)) }
const el = (w, h, l, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => [ball(1, 18, 13), col, x, y, z, rx, ry, rz, { size: [w, h, l] }]
const eyes = (x, y, z, r = .022) => [-1, 1].map(s => [ball(r, 8, 6), '#17120f', s * x, y, z])

// Legs with a knee: f and b say how long the upper and lower parts are
function leg(body, x, y, z, up, low, r, col, paw, front) { const a = G(x, y, z), b = G(0, -up, 0); add(a, [[limb([[0, .06, 0, r * 1.25], [0, -up * .5, front ? .02 : -.03, r * 1.08], [0, -up, 0, r * .8]], 9), col]]); add(b, [[limb([[0, .02, 0, r * .8], [0, -low * .6, 0, r * .68], [0, -low + .04, 0, r * .72]], 9), col], paw]); a.add(b); body.add(a); return { a, b } }

function bear() {
  const g = G(), body = G(0, .98, 0), hide = fur('#4a3020', '#7d5636'), dark = fur('#3a2519', '#563722'), tan = '#a07a52'; g.add(body)
  add(body, [el(.5, .47, .8, hide, 0, .02, .16), el(.46, .5, .5, hide, 0, .14, -.42), el(.3, .24, .3, hide, 0, .47, -.36), el(.11, .1, .1, dark, 0, .12, .98)])
  const neck = G(0, .2, -.78), head = G(0, .02, -.2); body.add(neck); neck.add(head); add(neck, [el(.32, .32, .34, hide, 0, 0, .02)]); add(head, [el(.27, .25, .27, hide, 0, .03, -.08), el(.13, .11, .2, tan, 0, -.05, -.32), el(.055, .042, .04, '#17120f', 0, 0, -.51), ...[-1, 1].map(s => el(.075, .085, .04, dark, s * .2, .24, -.02)), ...eyes(.115, .07, -.31, .024)]); const jaw = G(0, -.12, -.16); head.add(jaw); add(jaw, [el(.1, .045, .17, '#6b3a34', 0, 0, -.14)])
  const paw = [[round(.23, .1, .3, .045, 2), '#33211a', 0, -.42, -.05]][0], legs = [[-.3, -.42, 1], [.3, -.42, 1], [-.3, .56, 0], [.3, .56, 0]].map(([x, z, f]) => leg(body, x, -.12, z, .42, .44, .16, hide, paw, f)); return { g, body, neck, head, jaw, legs, stride: 2.9, reach: .55, h: .98 }
}
function wolf() {
  const g = G(), body = G(0, .66, 0), hide = fur('#4b4f57', '#b3ada2', 8), pale = '#c9c2b4'; g.add(body); add(body, [el(.17, .2, .46, hide, 0, 0, .08), el(.19, .23, .27, hide, 0, .03, -.27), el(.12, .13, .13, pale, 0, -.08, -.36)])
  const neck = G(0, .1, -.42), head = G(0, .14, -.14); body.add(neck); neck.add(head); add(neck, [el(.14, .19, .19, hide, 0, .04, -.03, .5)]); add(head, [el(.115, .105, .13, hide, 0, 0, 0), [lathe([[0, 0], [.035, 0], [.055, .1], [.075, .2], [0, .2]], 10), hide, 0, -.03, -.27, Math.PI / 2], el(.024, .02, .02, '#17120f', 0, -.02, -.275), ...[-1, 1].map(s => [slab([[-.04, 0], [.04, 0], [0, .12]], .02, .006), hide, s * .065, .08, .03, -.1, 0, -s * .14]), ...[-1, 1].map(s => [ball(.014, 8, 6), '#e0a83a', s * .055, .025, -.115])]); const jaw = G(0, -.07, -.05); head.add(jaw); add(jaw, [el(.04, .02, .1, pale, 0, 0, -.1)])
  const tail = G(0, .06, .5); body.add(tail); add(tail, [el(.065, .07, .26, hide, 0, -.05, .2, -.3)]); const legs = [[-.11, -.28, 1], [.11, -.28, 1], [-.1, .36, 0], [.1, .36, 0]].map(([x, z, f]) => leg(body, x, -.06, z, .29, .31, .048, hide, [round(.075, .045, .11, .02), '#8f897d', 0, -.29, -.02], f)); return { g, body, neck, head, jaw, legs, tail, stride: 4.4, reach: .7, h: .66 }
}
function moose() {
  const g = G(), body = G(0, 1.5, 0), hide = fur('#3d2a20', '#5f4634'), pale = '#8f8172', horn = '#c8ab7d'; g.add(body); add(body, [el(.4, .46, .78, hide, 0, 0, .2), el(.39, .5, .46, hide, 0, .1, -.42), el(.24, .25, .3, hide, 0, .5, -.36)])
  const neck = G(0, .28, -.74), head = G(0, .2, -.36); body.add(neck); neck.add(head); add(neck, [[limb([[0, 0, .2, .27], [0, .1, -.12, .22], [0, .2, -.36, .17]], 10), hide], [limb([[0, -.12, -.24, .05], [0, -.4, -.28, .03]], 7), '#33231b']])
  add(head, [el(.15, .17, .25, hide, 0, 0, -.06), [limb([[0, -.02, -.1, .13], [0, -.12, -.42, .115], [0, -.2, -.62, .125], [0, -.27, -.7, .07]], 10), hide], ...[-1, 1].map(s => el(.028, .03, .03, '#1d1512', s * .075, -.17, -.72)), ...[-1, 1].map(s => el(.05, .12, .035, hide, s * .2, .1, .06, 0, 0, -s * 1)), ...eyes(.13, .05, -.2, .024)])
  const palm = [[0, 0], [.16, .1], [.34, .02], [.52, .16], [.6, .4], [.52, .36], [.5, .56], [.4, .42], [.34, .62], [.26, .42], [.16, .54], [.12, .3], [.02, .16]]; add(head, [-1, 1].map(s => [slab(palm.map(([x, y]) => [x * s * 1.5, y * 1.25]), .045, .012), horn, s * .09, .13, .02, -.35, s * -.25, 0]))
  const jaw = G(0, -.2, -.3); head.add(jaw); const legs = [[-.24, -.46, 1], [.24, -.46, 1], [-.23, .66, 0], [.23, .66, 0]].map(([x, z, f]) => leg(body, x, -.18, z, .62, .7, .085, (a, y) => c.set('#4a3428').lerp(PALE, clamp(-y * 1.6, 0, .8)), [round(.13, .1, .17, .03), '#1f1815', 0, -.66, -.02], f)); return { g, body, neck, head, jaw, legs, stride: 1.9, reach: .42, h: 1.5 }
}
const PALE = new T.Color('#9a8a78')
function eagle() {
  const g = G(), body = G(), dark = fur('#3b2a1f', '#6b4c33', 9), white = '#efe9dc'; g.add(body); add(body, [el(.16, .15, .38, dark, 0, 0, .05), el(.11, .11, .15, white, 0, .07, -.38), [limb([[0, .06, -.5, .04], [0, .04, -.6, .028], [0, -.02, -.63, .008]], 8), '#e9b23c'], ...[-1, 1].map(s => [ball(.014, 6, 5), '#17120f', s * .075, .1, -.46]), [slab([[-.1, 0], [.1, 0], [.22, -.42], [0, -.48], [-.22, -.42]], .02, .005), white, 0, 0, .36, -Math.PI / 2 - .05]])
  const claws = G(0, -.12, .08); body.add(claws); add(claws, [-1, 1].flatMap(s => [[limb([[s * .08, .05, 0, .035], [s * .08, -.14, 0, .02]], 7), '#e9b23c'], ...[-.05, 0, .05].map(o => [limb([[s * .08, -.14, 0, .014], [s * .08 + o, -.2, -.07, .012], [s * .08 + o, -.25, -.07, .004]], 5), '#2a241f'])]))
  const wing = s => { const a = G(s * .12, .06, -.06), b = G(s * .62, 0, 0), quill = (n, x0, x1, l, col) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), x = x0 + (x1 - x0) * t; return [slab([[-.055, 0], [.055, 0], [.04, l * (.8 + t * .3)], [0, l * (.86 + t * .3)], [-.04, l * (.8 + t * .3)]], .014, 0), col, s * x, 0, .02, Math.PI / 2, 0, 0] }); add(a, [el(.34, .035, .16, dark, s * .32, 0, 0), ...quill(7, .06, .6, .42, '#4a3324')]); add(b, [el(.36, .03, .12, dark, s * .32, 0, 0, 0, s * .1), ...quill(8, .04, .68, .5, '#2f2119')]); a.add(b); body.add(a); return { a, b } }; return { g, body, claws, wings: [wing(-1), wing(1)], fly: true }
}
// A snake is a tube that is laid anew in every picture
function snake() {
  const n = 26, S = 7, geo = new T.BufferGeometry(), pos = new Float32Array((n + 1) * S * 3), nor = new Float32Array(pos.length), col = new Float32Array(pos.length), idx = []; for (let i = 0; i <= n; i++) for (let j = 0; j < S; j++) { const band = Math.sin(i * 1.55 + (j % 2) * .6) > .1; c.set(j === 0 || j === S - 1 ? '#c8b27a' : band ? '#5a4326' : '#a98a4e'); if (i < 2) c.set('#6b5230'); if (i > n - 3) c.set('#d8c79a'); col.set([c.r, c.g, c.b], (i * S + j) * 3); if (i < n) { const a = i * S + j, b = i * S + (j + 1) % S; idx.push(a, a + S, b, b, a + S, b + S) } }
  geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.setIndex(idx); const g = G(), m = new T.Mesh(geo, gloss); m.castShadow = true; m.frustumCulled = false; g.add(m); const head = G(); g.add(head); add(head, [el(.05, .032, .075, '#7a5e35', 0, 0, -.03), ...eyes(.034, .018, -.06, .009)], gloss); const tongue = add(head, [[limb([[0, 0, -.1, .004], [0, 0, -.19, .003]], 4), '#c23a3a']]); return { g, m, pos, nor, n, S, head, tongue, snake: true }
}
const MAKE = [bear, moose, eagle, wolf, snake]
export function createBeast(type) { const o = MAKE[type](); o.type = type; o.m2 = { speed: 0, pace: 0, up: 0, low: 0, side: 0, jaw: 0, howl: 0 }; return o }

const ease = (a, b, k, dt) => a + (b - a) * Math.min(1, dt * k)
export function poseBeast(o, p, dt, t) {
  const m = o.m2, st = p.state; let v = (p.pace - m.pace) / Math.max(dt, .004); if (v < 0 || v > 20) v = m.speed; m.pace = p.pace; m.speed = ease(m.speed, v, 8, dt); m.howl = Math.max(0, m.howl - dt); o.g.position.set(p.x, p.y, p.z); o.g.rotation.set(0, p.yaw, 0)
  if (o.fly) {
    const dive = st === CHASE && p.t > 1.3, beat = st === CARRY ? 11 : 5, glide = st === CALM ? clamp(Math.sin(t * .7) * 3, 0, 1) : 0, f = Math.sin(t * beat) * (dive ? .12 : (1 - glide) * .5) + (dive ? .55 : .12); o.wings.forEach(({ a, b }, i) => { const s = i ? 1 : -1; a.rotation.set(0, s * (dive ? -.7 : 0), s * f); b.rotation.set(0, s * (dive ? -.9 : -.12), s * (Math.sin(t * beat - .9) * (dive ? .1 : (1 - glide) * .55) - .1)) }); o.body.rotation.x = ease(o.body.rotation.x, dive ? -.6 : st === CARRY ? .35 : 0, 5, dt); o.body.rotation.z = st === CALM ? .28 : 0; o.claws.rotation.x = dive || st === CARRY ? -.2 : 1.1; o.g.scale.setScalar(1.5); return
  }
  if (o.snake) return coil(o, p, t)
  const w = Math.min(1, m.speed / 1.2), run = clamp((m.speed - 3) / 3, 0, 1), f = p.pace * o.stride, bearUp = o.type === 0 && (st === ALERT ? 1 : st === HIT ? .55 : 0); m.up = ease(m.up, bearUp, 5, dt); m.low = ease(m.low, st === EAT ? 1 : st === HIT && o.type === 1 ? .8 : st === FLEE ? .25 : 0, 5, dt); m.side = ease(m.side, st === DOWN ? 1 : 0, 6, dt); m.jaw = ease(m.jaw, st === ALERT || st === HIT ? 1 : st === EAT ? .5 + Math.sin(t * 9) * .5 : m.howl > 0 ? .8 : 0, 10, dt)
  o.body.position.y = o.h + Math.abs(Math.sin(f)) * .05 * w + run * Math.sin(f * 2) * .06 + m.up * .34 - m.side * o.h * .55; o.body.position.z = m.up * .4; o.body.rotation.set(m.up * 1.02 + Math.sin(f * 2) * .07 * run - (o.type === 3 && st === CHASE ? .06 : 0), 0, m.side * 1.4 + Math.sin(f) * .03 * w)
  o.legs.forEach(({ a, b }, i) => { const front = i < 2, ph = run > .5 ? (front ? 0 : 2.4) + (i % 2) * .5 : (i === 0 || i === 3 ? 0 : Math.PI), s = Math.sin(f + ph), k = o.reach * w * (1 + run * .35); let r = s * k, kn = front ? -Math.max(0, -Math.cos(f + ph)) * k * 1.2 : Math.max(0, -Math.cos(f + ph)) * k * 1.2; if (front && m.up > .05) { r = r * (1 - m.up) + m.up * (.5 + (st === HIT && i === 1 ? Math.sin(clamp(p.t / .6, 0, 1) * Math.PI) * 1.4 : Math.sin(t * 3 + i) * .12)); kn = kn * (1 - m.up) - m.up * .5 } if (!front) r -= m.up * .98; a.rotation.x = r; b.rotation.x = kn })
  const nod = Math.sin(f) * .05 * w + Math.sin(t * 1.1) * .03; o.neck.rotation.x = -m.up * .7 + m.low * -1.05 + nod + (m.howl > 0 ? .75 : 0); o.head.rotation.x = -m.up * .2 + m.low * .25 - nod + (m.howl > 0 ? .35 : 0); o.head.rotation.y = st === CALM && w < .1 ? Math.sin(t * .37 + o.type) * .5 : 0; o.jaw.rotation.x = -m.jaw * .55; if (o.tail) { o.tail.rotation.x = -.5 + run * .4; o.tail.rotation.y = Math.sin(t * 3) * .15 }
}
function coil(o, p, t) {
  const { n, S, pos, nor } = o, still = p.state !== FLEE, strike = p.state === HIT ? Math.sin(clamp(p.t / .35, 0, 1) * Math.PI) : 0, up = p.state === ALERT || p.state === HIT ? 1 : 0, P = []; for (let i = 0; i <= n; i++) { const u = i / n; if (still) { const a = u * 13 + .4, r = .06 + u * .2; if (u < .3) { const k = 1 - u / .3; P.push([Math.sin(t * 2.2) * .02 * k, .05 + (.13 + up * .2) * k * (1 - strike * .45), -.02 - k * (.07 + strike * .85)]) } else P.push([Math.cos(a) * r, .035 + (1 - u) * .05, Math.sin(a) * r]) } else P.push([Math.sin(u * 10 + p.pace * 9) * .09 * Math.min(1, u * 4), .035, u * 1.15 - .2]) }
  const T1 = [0, 0, 0]; for (let i = 0; i <= n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], q = P[i]; for (let k = 0; k < 3; k++) T1[k] = b[k] - a[k]; const l = Math.hypot(...T1) || 1, dx = T1[0] / l, dy = T1[1] / l, dz = T1[2] / l; let sx = dz, sz = -dx, sl = Math.hypot(sx, sz) || 1; sx /= sl; sz /= sl; const ux = -sz * dy, uy = sz * dx - sx * dz, uz = sx * dy, r = .04 * Math.min(1, .7 + i * .1) * (i > n - 9 ? (n - i + .6) / 9.6 : 1); for (let j = 0; j < S; j++) { const f = j / S * 6.283 - 1.57, c1 = Math.cos(f), s1 = Math.sin(f), k = (i * S + j) * 3; for (const [e, s2, u2] of [[0, sx, ux], [1, 0, uy], [2, sz, uz]]) { const d = s2 * c1 - u2 * s1; nor[k + e] = d; pos[k + e] = q[e] + d * r } } }
  o.m.geometry.attributes.position.needsUpdate = o.m.geometry.attributes.normal.needsUpdate = true; o.head.position.set(...P[0]); o.head.rotation.set(up ? -.1 : 0, still ? 0 : Math.sin(p.pace * 9) * .3, 0); o.tongue.visible = Math.sin(t * 7) > .5
}
