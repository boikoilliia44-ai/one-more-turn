// The travellers: round people with big hands, a hat and dark glasses. And their two arms, which reach for whatever they hold.
import * as T from 'three'
import { build, geometry, round, ball, pill, tube, limb, lathe, ring, slab, gloss, paint, lump } from './shapes.js'

// How somebody looks is one number: what is chosen in every row, one after another. 0 to 3 are the four ready heroes
const HATCAP = ['#d98a2b', '#e9e1c6', '#c23b2a', '#8a2f5a', '#3f7f78', '#4a6b3a', '#3b4a6b', '#4a3428'], CLOTH = ['#a94a34', '#e7c04f', '#4f86a8', '#7fa24b', '#d9773a', '#f0e6d0', '#7a5a8a', '#3c3a40'], VEST = ['#6b4a33', '#3f7f78', '#2f4a63', '#8a4a2c', '#5f6b3a', '#7a2f2a', '#c79a4a', '#3a3a40']
export const ROWS = [
  { name: 'Обличчя', list: ['Борода', 'Вуса', 'Бакенбарди', 'Хвостик', 'Гладке'] }, { name: 'Шкіра', list: ['#f0c19c', '#eab08a', '#d99a72', '#a86f4a', '#7a4c34'], color: 1 }, { name: 'Волосся', list: ['#6b3a1e', '#d6a355', '#2a1c16', '#a8482a', '#b9b4aa', '#5a7a86'], color: 1 },
  { name: 'На голові', list: ['Шапка', 'Панама', 'Кепка', 'Бандана', 'Капелюх', 'Шолом', 'Нічого'] }, { name: 'Колір', list: HATCAP, color: 1 }, { name: 'Сорочка', list: CLOTH, color: 1 }, { name: 'Жилет', list: VEST, color: 1 }, { name: 'Штани', list: ['#3f5674', '#8b6a45', '#5b5548', '#4a4350', '#4f6248', '#7a3f34'], color: 1 }, { name: 'Окуляри', list: ['Темні', 'Золоті', 'Лижні'] }]
const READY = [[0, 1, 0, 0, 0, 0, 0, 0, 0], [1, 0, 1, 1, 1, 1, 1, 1, 0], [2, 3, 2, 2, 2, 2, 2, 2, 0], [3, 2, 2, 3, 3, 3, 3, 3, 0]], HATS = ['beanie', 'bucket', 'cap', 'band', 'cowboy', 'helmet', 'none']
export const LOOKS = [{ name: 'Борода' }, { name: 'Панама' }, { name: 'Кепка' }, { name: 'Бандана' }], TOPLOOK = 4 + ROWS.reduce((n, r) => n * r.list.length, 1)
export const rowsOf = k => { if (k < 4) return [...READY[k | 0]]; k = Math.min(k, TOPLOOK - 1) - 4; const o = []; for (let i = ROWS.length; i--;) { const n = ROWS[i].list.length; o[i] = k % n; k = Math.floor(k / n) } return o }
export const codeOf = o => ROWS.reduce((k, r, i) => k * r.list.length + o[i], 0) + 4
export const lookOf = k => { const o = rowsOf(k || 0), at = i => ROWS[i].list[o[i]]; return { o, skin: at(1), hair: at(2), hat: HATS[o[3]], cap: at(4), shirt: at(5), vest: at(6), pants: at(7), glasses: o[8], beard: o[0] === 0, tash: o[0] === 1, chops: o[0] === 2, tail: o[0] === 3 } }
// A coat around the body, open in front: rings [radius, height], and how far it is open at every height, in radians to each side
function shell(rings, open, n = 22) { const p = [], ix = [], m = n + 1; for (const [r, y] of rings) { const w = open(y); for (let i = 0; i <= n; i++) { const a = w + (Math.PI * 2 - w * 2) * i / n; p.push(Math.sin(a) * r, y, -Math.cos(a) * r) } } for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * m + i, b = a + m; ix.push(a, b, a + 1, a + 1, b, b + 1) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g }
export function createPerson(k = 0) {
  const L = lookOf(k), g = new T.Group(), parts = {}, S = L.skin, boot = '#5a3b28'
  // Zero is on the ground between the feet; 1.56 m tall. The face looks to −z
  const trunk = [[lathe([[0, .4], [.2, .41], [.3, .5], [.335, .64], [.31, .8], [.25, .95], [.15, 1.05], [0, 1.08]], 18), L.shirt], [shell([[.31, .5], [.337, .56], [.347, .62], [.342, .71], [.327, .8], [.299, .88], [.266, .95], [.18, 1.035]], y => .27 + (y - .5) * .5), L.vest], [ring(.312, .026, 22), '#3a2a20', 0, .5, 0, Math.PI / 2], [round(.09, .07, .03, .01), '#d9b04a', 0, .5, -.33],
    [round(.4, .46, .24, .1, 2), '#7c6a3f', 0, .78, .31], [round(.3, .16, .08, .04, 2), '#93804e', 0, .68, .44], [pill(.075, .34, 10), '#c2703c', 0, 1.04, .33, 0, 0, Math.PI / 2], [lathe([[0, .4], [.21, .4], [.305, .5], [.26, .55]], 18), L.pants]]
  for (const s of [-1, 1]) trunk.push([limb([[s * .17, .98, .2, .022], [s * .2, 1.02, .02, .022], [s * .235, .84, -.225, .022], [s * .32, .64, -.14, .02]], 6, 3), '#5b4a2c'])
  parts.trunk = build(trunk, paint); g.add(parts.trunk)
  const H = [[ball(.2, 20, 16), S, 0, .17, 0, 0, 0, 0, { size: [1, 1.06, .96] }], [ball(.058, 12, 10), S, 0, .15, -.205, 0, 0, 0, { size: [1.15, 1, 1] }], [ball(.045, 10, 8), S, -.2, .17, .01, 0, 0, 0, { size: [.5, 1, .9] }], [ball(.045, 10, 8), S, .2, .17, .01, 0, 0, 0, { size: [.5, 1, .9] }], [tube(.1, .13, .1, 14), S, 0, -.02, .01]]
  // Glasses: dark, golden, or goggles for the snow
  if (L.glasses === 2) H.push([lathe([[.204, .165], [.218, .175], [.22, .25], [.206, .262]], 22), '#2b2a2e'], [round(.3, .115, .06, .045, 3), '#e8e2d2', 0, .215, -.17], [round(.26, .085, .066, .035, 3), '#d8702a', 0, .215, -.175])
  else { const rim = L.glasses ? '#d9b04a' : '#1d1a1e'; for (const e of [-1, 1]) { H.push([round(.15, .095, .03, .025, 2), L.glasses ? '#7a4a1e' : rim, e * .088, .215, -.178, 0, -e * .16], [round(.012, .018, .2, .005), rim, e * .19, .225, -.07]); if (L.glasses) H.push([ring(.052, .008, 16), rim, e * .088, .215, -.194, 0, -e * .16, 0, { size: [1.35, .92, 1] }]) } H.push([round(.06, .02, .02, .008), rim, 0, .225, -.2]) }
  if (L.beard) H.push([lump(.17, 2, .1, 3), L.hair, 0, .045, -.075, 0, 0, 0, { size: [1.06, .95, .82] }], [pill(.032, .1, 8), L.hair, 0, .105, -.2, 0, 0, Math.PI / 2])
  if (L.tash) for (const s of [-1, 1]) H.push([pill(.03, .07, 8), L.hair, s * .055, .1, -.195, 0, 0, Math.PI / 2 - s * .35]); if (L.chops) for (const s of [-1, 1]) H.push([round(.05, .15, .1, .025, 2), L.hair, s * .175, .12, -.07]); if (!L.beard) H.push([limb([[-.05, .065, -.178, .008], [0, .052, -.19, .009], [.055, .07, -.176, .008]], 5, 2), '#8a4a3a'])
  if (L.hat === 'beanie') H.push([lathe([[.212, .24], [.215, .3], [.17, .4], [.08, .45], [0, .46]], 20), L.cap], [lathe([[.2, .22], [.226, .225], [.23, .29], [.21, .3]], 20), '#b56a1c'], [ball(.05, 10, 8), '#f2e4c4', 0, .475, 0]); if (L.hat === 'bucket') H.push([lathe([[.2, .27], [.19, .38], [.16, .41], [0, .42]], 20), L.cap], [lathe([[.2, .28], [.31, .235], [.315, .225], [.2, .262]], 22), '#d8cfae'], [lathe([[.206, .275], [.2, .315]], 20), L.vest])
  if (L.hat === 'cap') H.push([lathe([[.208, .25], [.2, .33], [.14, .39], [0, .41]], 20), L.cap], [slab([[-.15, 0], [-.13, .1], [0, .15], [.13, .1], [.15, 0]], .02, .006), '#8f2418', 0, .27, -.16, -Math.PI / 2 - .12], [round(.13, .09, .02, .01), '#f2e8d0', 0, .32, -.187, .25]); if (L.hat === 'band') H.push([lathe([[.208, .24], [.205, .31], [.15, .375], [0, .395]], 20), (x, y) => c.set(Math.sin(x * 60) * Math.sin(y * 60) > .5 ? '#f2dbe4' : L.cap)], [limb([[0, .27, .19, .03], [.03, .2, .25, .022], [.05, .1, .26, .008]], 6, 2), L.cap])
  if (L.hat === 'cowboy') H.push([lathe([[.2, .25], [.196, .36], [.165, .43], [.1, .425], [0, .4]], 22), L.cap], [lathe([[.198, .265], [.3, .25], [.37, .3], [.372, .312], [.3, .268], [.198, .285]], 26), L.cap], [lathe([[.2, .27], [.206, .275], [.203, .31], [.196, .312]], 22), '#2b211b'])
  if (L.hat === 'helmet') H.push([lathe([[.235, .275], [.232, .32], [.18, .42], [.09, .465], [0, .475]], 24), L.cap], [shell([[.224, .14], [.236, .2], [.235, .28]], () => 1.02), L.cap], [limb([[0, .28, -.236, .012], [0, .425, -.172, .012], [0, .478, 0, .012], [0, .425, .172, .012], [0, .2, .238, .012]], 6, 4), '#f4ead2'], [slab([[-.17, 0], [-.14, .08], [0, .12], [.14, .08], [.17, 0]], .018, .005), '#2b2a2e', 0, .285, -.17, -Math.PI / 2 - .05]); if (L.hat === 'none') H.push([lathe([[.208, .262], [.216, .3], [.185, .375], [.1, .42], [0, .428]], 20), L.hair], [lump(.1, 2, .2, 7), L.hair, .02, .385, -.07, 0, 0, 0, { size: [1.35, .6, 1] }])
  if (!L.beard) H.push([lathe([[.205, .13], [.213, .22], [.21, .27]], 16), (x, y, z) => c.set(z > -.02 ? L.hair : S)]); if (L.tail) H.push([limb([[0, .16, .19, .05], [.02, .04, .24, .04], [0, -.08, .22, .01]], 7, 2), L.hair])
  parts.head = build(H, gloss); parts.head.position.set(0, 1.07, -.02); g.add(parts.head)
  const leg = geometry([[pill(.115, .22, 10), L.pants, 0, -.17, 0], [round(.18, .15, .29, .06, 2), boot, 0, -.395, -.035], [round(.19, .04, .3, .015), '#2d211b', 0, -.455, -.035]]); parts.legs = [-1, 1].map(s => { const m = new T.Mesh(leg, paint); m.castShadow = true; m.position.set(s * .15, .47, 0); g.add(m); return m })
  parts.arms = createArms(L); for (const a of parts.arms) g.add(a.root)
  return { g, parts, L }
}
const c = new T.Color(), a = new T.Vector3(), b = new T.Vector3(), up = new T.Vector3(), Q = new T.Quaternion(), M = new T.Matrix4()
// An arm: a sleeve that is stretched from the shoulder to the hand, and the hand. reach(from, to, twist) in the metres of its parent
export function createArms(L, big = 1) {
  return [-1, 1].map(s => {
    const root = new T.Group(), sleeve = build([[tube(.06, .088, 1, 20), L.shirt, 0, .5, 0]], paint), f = []; f.push([round(.13, .075, .14, .035, 2), L.skin, 0, 0, -.02]); for (let i = 0; i < 4; i++) f.push([limb([[-.048 + i * .032, .006, -.08, .021], [-.05 + i * .034, .004, -.135 + Math.abs(i - 1.4) * .012, .021], [-.048 + i * .032, -.045, -.15 + Math.abs(i - 1.4) * .012, .019]], 7, 2), L.skin]); f.push([limb([[-s * .055, 0, -.01, .024], [-s * .1, -.008, -.06, .022], [-s * .085, -.022, -.105, .019]], 7, 2), L.skin], [ball(.045, 14, 10), L.skin, 0, 0, .03])
    const hand = build(f, gloss), cuff = build([[ring(.057, .014, 24), L.vest, 0, 0, 0, Math.PI / 2]], paint); cuff.scale.setScalar(big); root.add(sleeve, hand, cuff); hand.scale.setScalar(1.12 * big); sleeve.scale.set(big, 1, big)
    return { root, sleeve, hand, s, reach(from, to, roll = 0, bend = 0) { a.copy(to).sub(from); const l = a.length() || 1; a.divideScalar(l); sleeve.position.copy(from); sleeve.scale.y = Math.max(.05, l - .055 * big); sleeve.quaternion.setFromUnitVectors(b.set(0, 1, 0), a); cuff.quaternion.copy(sleeve.quaternion); cuff.position.copy(from).addScaledVector(a, Math.max(.05, l - .06 * big)); hand.position.copy(to); up.set(0, 1, 0); if (Math.abs(a.y) > .95) up.set(0, 0, 1); M.lookAt(b.set(0, 0, 0), a, up); hand.quaternion.setFromRotationMatrix(M); if (roll || bend) hand.quaternion.multiply(Q.setFromEuler(new T.Euler(bend, 0, roll * s))) } }
  })
}
const v1 = new T.Vector3(), v2 = new T.Vector3()
// p: { yaw, pitch, speed, pace, seat, ground, down, out, emote, hold (a point in the metres of the person or null), t }
export function posePerson(o, p, dt) {
  const { parts } = o, w = Math.min(1, p.speed / 2.4) * (p.ground ? 1 : .2), f = p.pace * 4.1, sit = p.seat, t = p.t, m = o.m || (o.m = { sit: 0 }); m.sit += ((sit ? 1 : 0) - m.sit) * Math.min(1, dt * 12); const bob = Math.abs(Math.sin(f)) * .045 * w, sag = -.13 * m.sit + Math.sin(t * 1.7 + o.L.o[5]) * .006
  parts.trunk.position.y = bob + sag; parts.trunk.rotation.set(-.07 * w, 0, Math.sin(f) * .05 * w); parts.head.position.y = 1.07 + bob + sag; parts.head.rotation.set(p.pitch * .75, 0, Math.sin(f) * .03 * w)
  parts.legs.forEach((l, i) => { const s = i ? 1 : -1; l.position.y = .47 + bob * .5 + (sit ? -.06 : 0); l.rotation.x = Math.sin(f) * s * .75 * w + 1.35 * m.sit + (p.ground || sit ? 0 : s * .4) })
  const air = p.down || p.out ? 1 : 0; parts.arms.forEach((A, i) => {
    const s = i ? 1 : -1; v1.set(s * .27, .95 + bob + sag, -.02)
    if (p.hold && (!p.one || s > 0)) v2.copy(p.hold).add(a.set(s * p.wide, -.02, .06)); else if (p.emote === 1 && s > 0) v2.set(.5 + Math.sin(t * 11) * .14, 1.5, -.1); else if (p.emote === 2 && s > 0) v2.set(.12, 1.18, -.62); else if (p.emote === 3) v2.set(s * .45, 1.5 + Math.sin(t * 9) * .12, -.05); else if (p.emote === 4 && s > 0) v2.set(.2, 1.12, -.5); else if (p.emote === 5) v2.set(s * (.34 + Math.sin(t * 8 + s) * .12), .95 + Math.sin(t * 8) * .25 * s, -.3)
    else if (sit === 1) v2.set(s * .19, .93, -.42); else if (sit) v2.set(s * .22, .62, -.3); else v2.set(s * (.4 + .05 * air), .56 + (air || !p.ground ? .45 : 0) + bob, -.04 - Math.sin(f) * s * .3 * w); A.reach(v1, v2, 0, p.hold && (!p.one || s > 0) ? 0 : -.3)
  })
}
