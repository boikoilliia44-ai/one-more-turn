// Draws one moment of the game from its numbers (kinds.js): the camper, the people, the things, the ropes, the own hands, dust and smoke. Sets the camera.
import * as T from 'three'
import * as W from './world.js'
import { BIG, single, V, FLAG, WINCH, M, BIT, SEATS, HOOKS, THINGS, TYPES, N, PEOPLE, NB, beastAt, manAt, thingAt, STOWED, HELD, SET } from './kinds.js'
import { createCamper, RIM } from './camper.js'
import { createPerson, posePerson, createArms, lookOf } from './folkmodels.js'
import { createThing, createHook, createRope, createScenery } from './stuff.js'
import { canvas } from './shapes.js'
import { createTown } from './town.js'
import { createPlaces } from './places.js'
import { createNorth } from './north.js'
import { createBeast, poseBeast } from './beastmodels.js'

const EYE = .6, LEG = .92, { clamp } = W, wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
// Where the rope of the ferry hangs
const ROPE = W.RAFT.x + W.RAFT.rope - .4, ropeY = z => { const a = W.RAFT.near + W.RAFT.hz + 2, b = W.RAFT.far - W.RAFT.hz - 2, u = (z - b) / (a - b); return W.RAFT.top + 1.06 - 4 * u * (1 - u) * .28 }
export function createView(stage, phone) {
  const { scene, eye } = stage, camper = createCamper(), decor = createScenery(scene), town = createTown(scene), places = createPlaces(scene, phone), north = createNorth(scene); scene.add(camper.van); camper.van.scale.setScalar(BIG)
  const things = THINGS.map(d => { const m = d.type === 'tail' ? rear() : createThing(d.type, d.look); m.visible = false; scene.add(m); return m }), hooks = HOOKS.map(() => { const h = createHook(), r = createRope(); scene.add(h, r.m); return { h, r, grip: new T.Vector3() } }), folk = Array(PEOPLE).fill(null), zoo = Array(NB).fill(null), fx = dust(scene, phone)
  // The own arms: before the eye, or on the steering wheel
  let arms = null, look = -1; const own = new T.Group(), sh = [new T.Vector3(), new T.Vector3()], to = new T.Vector3(); scene.add(own)
  // The rear wall that has come off: the same pieces, laid round their middle
  function rear() { const g = new T.Group(), m = camper.back.clone(); m.position.set(0, -BIG, -3.03 * BIG); m.scale.setScalar(BIG); g.add(m); return g }
  const vq = new T.Quaternion(), vp = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), a = new T.Vector3(), b = new T.Vector3(), tip = new T.Vector3(), up = new T.Vector3(0, 1, 0), lean = new T.Quaternion(), flat = new T.Quaternion(); let puff = 0, tipsy = 0, bobY = null, roll = 0, tilt = 0, shake = 0, lastSpeed = 0, out = 0
  const v = { drop: [0, 0, 0, 0], spin: [0, 0, 0, 0], tyre: [1, 1, 1, 1], lean: 0 }, api = { camper, own: () => arms, heading: 0, shake: k => { shake = Math.min(1, shake + k) }, fx, folk, zoo, north }

  // Where hands hold a thing: the spot of it that lies before the body, and how far it reaches from there to the side r
  const spot = new T.Vector3(), iq = new T.Quaternion(), ir = new T.Vector3(), right = new T.Vector3(), side2 = [new T.Vector3(), new T.Vector3()]; let grab = 0; const last = [new T.Vector3(99), new T.Vector3(99)]
  function grip(F, it, near, r) {
    const u = thingAt(it), k = TYPES[THINGS[it].type], [x, y, z] = k.size; spot.set(F[u + 1], F[u + 2], F[u + 3]); iq.set(F[u + 4], F[u + 5], F[u + 6], F[u + 7])
    if (k.along) { ir.set(0, 0, 1).applyQuaternion(iq); spot.addScaledVector(ir, clamp(ir.dot(near) - ir.dot(spot), .15 - z, z - .15)) }
    ir.copy(r).applyQuaternion(iq.invert()); const X = Math.abs(ir.x) + 1e-5, Y = Math.abs(ir.y) + 1e-5, Z = Math.abs(ir.z) + 1e-5
    return Math.min(.44, k.shape === 'box' ? Math.min(x / X, y / Y, k.along ? 9 : z / Z) : k.shape === 'can' ? Math.min(y / Y, x / Math.hypot(X, Z)) : x * .93)
  }

  api.draw = (F, mine, me, dt, t) => {
    vp.set(F[1], F[2], F[3]); vq.set(F[4], F[5], F[6], F[7]).normalize(); camper.van.position.copy(vp); camper.van.quaternion.copy(vq); a.set(0, 0, -1).applyQuaternion(vq); api.heading = Math.atan2(-a.x, -a.z); const fl = F[V.flags]
    for (let i = 0; i < 4; i++) { v.drop[i] = F[V.drop + i]; v.spin[i] = F[V.spin + i]; v.tyre[i] = F[V.wheel + i] } Object.assign(v, { broke: F[V.broke], steer: F[V.steer], speed: F[V.speed], fuel: F[V.fuel], engine: F[V.engine], on: fl & FLAG.on, brake: fl & FLAG.brake, lights: fl & FLAG.lights, braking: fl & FLAG.braking, back: fl & FLAG.back, door: fl & FLAG.door, leaf: F[V.leaf], lid: F[V.lid], small: F[V.small], grime: F[V.grime], rpm: F[V.rpm], heat: F[V.heat], heading: api.heading, gain: (F[V.speed] - lastSpeed) / Math.max(dt, .001), lean: clamp((F[V.speed] - lastSpeed) / Math.max(dt, .001), -6, 6) * .12 + F[V.steer] * F[V.speed] * .1 }); lastSpeed = F[V.speed]
    camper.pose(v, dt); camper.van.updateMatrixWorld(true)
    const o = manAt(Math.max(0, mine)), seat = mine < 0 ? -1 : F[o + M.seat], flags = F[o + M.flags], lost = flags & (BIT.down | BIT.out)
    // ---- The camera
    if (seat >= 0) {
      const s = SEATS[seat]; a.set(s.x, 1.31, s.z - (s.z < -1 ? .06 : 0)).applyMatrix4(camper.van.matrixWorld); eye.position.copy(a); eye.quaternion.copy(vq).multiply(q.setFromEuler(e.set(me.pitch, wrap(me.yaw - api.heading), 0))); bobY = null; tilt = 1
    } else {
      // In the cabin one leans with the camper: the eye stands on the camper's floor, not on the horizon
      const cab = flags & BIT.cab, w = Math.min(1, F[o + M.speed] / 3) * (flags & BIT.ground ? 1 : 0), f = F[o + M.pace] * 4.1, soles = F[o + 2] - LEG; if (bobY === null || Math.abs(bobY - soles) > .8 || flags & BIT.van) bobY = soles; bobY += (soles - bobY) * Math.min(1, dt * 16); out += ((lost ? 1 : 0) - out) * Math.min(1, dt * 6)
      tilt += ((cab ? 1 : 0) - tilt) * Math.min(1, dt * (cab ? 12 : 9)); if (Math.abs(tilt - (cab ? 1 : 0)) < .004) tilt = cab ? 1 : 0; lean.copy(vq).multiply(flat.setFromAxisAngle(up, api.heading).invert()); if (tilt < 1) lean.slerp(q.identity(), 1 - tilt); a.set(0, LEG + EYE + Math.abs(Math.sin(f)) * .035 * w, 0).applyQuaternion(lean)
      eye.position.set(F[o + 1] + a.x, bobY + a.y - out * .9, F[o + 3] + a.z); eye.quaternion.copy(lean).multiply(q.setFromEuler(e.set(me.pitch, me.yaw, out * .9 + Math.sin(f) * .006 * w)))
    }
    // Beer: the head swims
    if (F[o + M.state] & 2) tipsy = Math.min(1, tipsy + dt * .4); else tipsy = Math.max(0, tipsy - dt * .25); if (tipsy > .001) eye.quaternion.multiply(q.setFromEuler(e.set(Math.sin(t * .9) * .035 * tipsy, Math.sin(t * .63 + 1) * .06 * tipsy, Math.sin(t * .77) * .075 * tipsy)))
    if (shake > .001) { shake *= Math.exp(-dt * 7); eye.position.x += (Math.random() - .5) * .05 * shake; eye.position.y += (Math.random() - .5) * .07 * shake; roll = (Math.random() - .5) * .03 * shake; eye.quaternion.multiply(q.setFromEuler(e.set(roll, 0, roll))) } eye.updateMatrixWorld(true)

    // ---- Things and hooks
    for (let i = 0; i < N; i++) { const p = thingAt(i), m = things[i]; m.visible = F[p] > 0; if (m.visible) { m.position.set(F[p + 1], F[p + 2], F[p + 3]); m.quaternion.set(F[p + 4], F[p + 5], F[p + 6], F[p + 7]); m.visible = m.position.distanceToSquared(eye.position) < 90 * 90 } }
    hooks.forEach(({ h, r, grip }, i) => { const p = V.winch + i * WINCH, s = F[p]; a.set(HOOKS[i].x, HOOKS[i].y, HOOKS[i].z).applyMatrix4(camper.van.matrixWorld); h.position.set(F[p + 1], F[p + 2], F[p + 3]); r.m.visible = s !== STOWED; if (s === STOWED) { h.position.copy(a); h.quaternion.copy(vq); h.position.y -= .06 } else { b.subVectors(a, h.position).normalize(); h.quaternion.setFromUnitVectors(up, b); r.set(a, tip.copy(h.position).addScaledVector(b, .115), F[p + 4], F[p + 5], t); grip.copy(h.position).addScaledVector(b, .07) } })

    // ---- People
    for (let i = 0; i < PEOPLE; i++) {
      const p = manAt(i), used = F[p] > 0; let m = folk[i]; if (!used || i === mine) { if (m) m.g.visible = false; continue } if (!m || m.look !== F[p + M.look]) { if (m) scene.remove(m.g); m = folk[i] = createPerson(F[p + M.look]); m.look = F[p + M.look]; scene.add(m.g) } m.g.visible = true
      const st = F[p + M.seat], fg = F[p + M.flags], it = F[p + M.item], hk = F[p + M.hook], lie = fg & (BIT.down | BIT.out)
      if (st >= 0) { const s = SEATS[st]; m.g.position.copy(a.set(s.x, .08, s.z).applyMatrix4(camper.van.matrixWorld)); m.g.quaternion.copy(vq).multiply(q.setFromAxisAngle(up, clamp(wrap(F[p + 4] - api.heading - s.yaw), -.6, .6) + s.yaw)); m.g.scale.setScalar(BIG); m.tilt = 1 }
      else { m.g.scale.setScalar(1); m.g.position.set(F[p + 1], F[p + 2] - LEG, F[p + 3]); m.tilt = (m.tilt || 0) + ((fg & BIT.cab ? 1 : 0) - (m.tilt || 0)) * Math.min(1, dt * 10); m.g.quaternion.identity(); if (m.tilt > .01) m.g.quaternion.copy(vq).multiply(flat.setFromAxisAngle(up, api.heading).invert()).slerp(q.identity(), 1 - m.tilt); m.g.quaternion.multiply(q.setFromAxisAngle(up, F[p + 4])); if (lie) { m.g.position.y += .55; m.g.quaternion.multiply(q.setFromAxisAngle(a.set(1, 0, 0), -1.5)) } }
      m.g.updateMatrixWorld(true); let hold = null, wide = .16; if (it >= 0) { right.set(1, 0, 0).applyQuaternion(m.g.quaternion); a.set(0, .95, -.6).applyMatrix4(m.g.matrixWorld); wide = grip(F, it, a, right) + .04; hold = m.hold || (m.hold = new T.Vector3()); hold.copy(spot); m.g.worldToLocal(hold) } else if (hk >= 0) { hold = m.hold || (m.hold = new T.Vector3()); hold.set(F[V.winch + hk * WINCH + 1], F[V.winch + hk * WINCH + 2], F[V.winch + hk * WINCH + 3]); m.g.worldToLocal(hold); wide = .07 } else if (F[p + M.state] & 16) { hold = m.hold || (m.hold = new T.Vector3()); hold.set(ROPE, W.RAFT.top + .95, F[p + 3] + Math.sin(t * 2.6) * .22); m.g.worldToLocal(hold); if (hold.length() > 1) hold.setLength(1); wide = .08 }
      const lit = F[p + M.state] & 4; if (lit && !m.cig) { m.cig = cigarette(); m.parts.head.add(m.cig) } if (m.cig) m.cig.visible = !!lit; if (hold && hold.distanceTo(a.set(0, .95, 0)) > 1.35) hold = null; posePerson(m, { pitch: clamp(F[p + 5], -.8, .8), speed: F[p + M.speed], pace: F[p + M.pace], seat: st === 0 ? 1 : st > 0 ? 2 : 0, ground: fg & BIT.ground, down: lie, out: lie, emote: F[p + M.emote], hold, wide, one: it >= 0 && single(TYPES[THINGS[it].type]), t }, dt)
    }

    // Smoke: a puff every two seconds from everybody who has a cigarette
    if ((puff -= dt) < 0) { puff = .09; const beat = t % 2.4 < .7; for (let i = 0; i < PEOPLE; i++) { const p = manAt(i); if (!F[p] || !(F[p + M.state] & 4)) continue; if (i === mine) { if (beat) { a.set(.05, -.12, -.45).applyQuaternion(eye.quaternion).add(eye.position); b.set(0, .05, -.7).applyQuaternion(eye.quaternion); fx.put(a.x, a.y, a.z, { u: b.x, v: b.y + .15, w: b.z, size: .06, grow: 5, r: .86, g: .86, b: .88, a: .2, life: 1.6 }) } } else { const y = F[p + 4]; a.set(F[p + 1] - Math.sin(y) * .3, F[p + 2] + .42, F[p + 3] - Math.cos(y) * .3); fx.put(a.x, a.y, a.z, { u: -Math.sin(y) * (beat ? .6 : .05), v: .25, w: -Math.cos(y) * (beat ? .6 : .05), size: beat ? .1 : .04, grow: 4, r: .86, g: .86, b: .88, a: beat ? .3 : .14, life: 1.5 }) } } }
    // ---- Animals
    for (let i = 0; i < NB; i++) { const p = beastAt(i), on = F[p] > 0 && Math.hypot(F[p + 1] - eye.position.x, F[p + 3] - eye.position.z) < 110; let m = zoo[i]; if (!on) { if (m) m.g.visible = false; continue } if (!m) { m = zoo[i] = createBeast(F[p] - 1); scene.add(m.g) } m.g.visible = true; poseBeast(m, { x: F[p + 1], y: F[p + 2], z: F[p + 3], yaw: F[p + 4], state: F[p + 5], pace: F[p + 6], t: F[p + 7] }, dt, t) }

    // ---- The own hands
    if (look !== F[o + M.look]) { look = F[o + M.look]; if (arms) own.clear(); arms = createArms(lookOf(look)); for (const A of arms) own.add(A.root) }
    const it = F[o + M.item], hk = F[o + M.hook], em = F[o + M.emote], busy = it >= 0 || hk >= 0 || em > 0 || F[o + M.state] & 16; let reach = busy ? 1 : 0
    if (it >= 0) { right.set(1, 0, 0).applyQuaternion(eye.quaternion); a.set(0, -.34, -.62).applyQuaternion(eye.quaternion).add(eye.position); const w = grip(F, it, a, right); for (const i of [0, 1]) side2[i].copy(spot).addScaledVector(right, (i ? 1 : -1) * (w + .03)); if (spot.distanceTo(eye.position) > 1.45) reach = 0 }
    // Hands come up to what they take, and go down again when it is gone or has slipped out of reach
    if (seat >= 0 || lost) grab = 0; else grab += (reach - grab) * Math.min(1, dt * (reach ? 16 : 11)); own.visible = mine >= 0 && !lost && (seat === 0 || grab > .03)
    if (own.visible) {
      if (seat === 0) { own.position.copy(camper.van.position); own.quaternion.copy(camper.van.quaternion); own.scale.setScalar(BIG); own.updateMatrixWorld(true); const turn = clamp(-v.steer * 5.2, -1.1, 1.1); arms.forEach((A, i) => { const s = i ? 1 : -1, f = Math.PI / 2 - s * 1.12 + turn; to.set(Math.cos(f) * RIM, Math.sin(f) * RIM, .045).applyAxisAngle(a.set(1, 0, 0), -.62).add(camper.post.position); sh[i].set(-.55 + s * .25, .94, -1.82); A.reach(sh[i], to, .2, -.5) }) }
      else {
        own.position.copy(eye.position); own.quaternion.copy(eye.quaternion); own.scale.setScalar(1); own.updateMatrixWorld(true); arms.forEach((A, i) => { const s = i ? 1 : -1; sh[i].set(s * .27, -.42, .12); A.root.visible = true
          if (!busy) { to.copy(last[i]); if (to.x > 90) { A.root.visible = false; return } }
          else if (it >= 0) { if (!i && single(TYPES[THINGS[it].type])) { A.root.visible = false; last[i].x = 99; return } to.copy(side2[i]); own.worldToLocal(to); to.z += .03 }
          else if (hk >= 0) { if (!i) { A.root.visible = false; last[i].x = 99; return } to.copy(hooks[hk].grip); own.worldToLocal(to); to.y += .03; to.z += .03 }
          else if (F[o + M.state] & 16) { const u = (t * .62 + i * .5) % 1, fz = -Math.cos(2 * Math.atan2(eye.quaternion.y, eye.quaternion.w)) < 0 ? -1 : 1, z = eye.position.z + fz * (.72 + i * .2 + Math.cos(u * 6.283) * .2); to.set(ROPE, ropeY(z) + Math.max(0, Math.sin(u * 6.283)) * .07, z); own.worldToLocal(to); if (to.length() > .78) to.setLength(.78) }
          else if (em === 1) { if (!i) { A.root.visible = false; last[i].x = 99; return } to.set(.34 + Math.sin(t * 11) * .1, .02, -.5) } else if (em === 2 || em === 4) { if (!i) { A.root.visible = false; last[i].x = 99; return } to.set(.14, -.1, -.6 - (em === 4 ? .1 : 0)) } else to.set(s * (.3 + Math.sin(t * 9) * .05), em === 3 ? .08 : -.1 + Math.sin(t * 8) * .1 * s, -.5)
          if (busy && reach) last[i].copy(to); if (grab < .98) { to.lerp(b.set(s * .34, -.95, -.2), 1 - grab) } A.reach(sh[i], to, it >= 0 ? .5 : 0, em === 1 ? .9 : 0) }) }
    }
    decor.step(t); town.step(eye.position, t); places.step(eye, t, stage.r.domElement.height); north.step(F, eye, t); fx.step(F, camper.van, dt, eye)
  }
  api.flash = (p, on) => town.flash(p, on)
  // The own hero beside the camper while the menu is open
  let hero = null; api.hero = (k, at, yaw, dt, t) => { if (k === null) { if (hero) hero.g.visible = false; return } if (!hero || hero.k !== k) { if (hero) { scene.remove(hero.g); hero.g.traverse(m => m.geometry?.dispose()) } hero = createPerson(k); hero.k = k; scene.add(hero.g) } hero.g.visible = true; hero.g.position.copy(at); hero.g.rotation.y = yaw; posePerson(hero, { pitch: 0, speed: 0, pace: 0, seat: 0, ground: 1, down: 0, out: 0, emote: 0, hold: null, wide: 0, t }, dt) }
  return api
}

const cigarette = () => { const g = new T.Group(), a = new T.Mesh(new T.CylinderGeometry(.009, .009, .09, 6), new T.MeshLambertMaterial({ color: '#f7f2e6' })), b = new T.Mesh(new T.SphereGeometry(.011, 6, 5), new T.MeshBasicMaterial({ color: '#ff6a2a' })); a.rotation.x = b.rotation.x = Math.PI / 2; a.position.z = -.045; b.position.z = -.092; g.add(a, b); g.position.set(.045, .075, -.2); g.rotation.set(-.12, -.25, 0); return g }
// ---- Dust, mud, drops and smoke: soft round spots
function dust(scene, phone) {
  const n = phone ? 90 : 180, P = Array.from({ length: n }, () => ({ life: 0, all: 1, x: 0, y: 0, z: 0, u: 0, v: 0, w: 0, size: 1, grow: 1, r: 1, g: 1, b: 1, a: 1, fall: 0 })), g = new T.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 4), size = new Float32Array(n); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('tone', new T.BufferAttribute(col, 4)); g.setAttribute('size', new T.BufferAttribute(size, 1))
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 500 }, map: { value: canvas(64, 64, x => { const q = x.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.5, 'rgba(255,255,255,.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64) }) } }, vertexShader: 'attribute vec4 tone; attribute float size; uniform float k; varying vec4 c; void main() { c = tone; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = min(size * k / max(.3, -p.z), 260.); }', fragmentShader: 'uniform sampler2D map; varying vec4 c; void main() { gl_FragColor = vec4(c.rgb, c.a * texture2D(map, gl_PointCoord).a); if (gl_FragColor.a < .01) discard;\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = 5; scene.add(m)
  let next = 0; const r = k => (Math.random() - .5) * k, put = (x, y, z, o) => { const p = P[next = (next + 1) % n]; Object.assign(p, { x, y, z, u: r(.6), v: .4 + Math.random() * .5, w: r(.6), size: .35, grow: 1.4, r: .85, g: .68, b: .48, a: .42, life: 1, all: 1, fall: 0 }, o); p.all = p.life }, at = new T.Vector3(); let owe = 0
  return { put, burst(x, y, z, k, o) { for (let i = 0; i < k; i++) put(x + r(.3), y + r(.2), z + r(.3), { u: r(3), v: Math.random() * 2.4, w: r(3), ...o }) },
    step(F, van, dt, eye) {
      owe += dt * (phone ? 26 : 50); const speed = Math.abs(F[V.speed])
      while (owe > 1) {
        owe--; const i = Math.floor(Math.random() * 4), drop = F[V.drop + i]; at.set(i % 2 ? .98 : -.98, drop - .38, i < 2 ? -1.95 : 1.8).applyMatrix4(van.matrixWorld); const s = F[V.slip + i], slip = s % 1, wet = at.y < W.WATER, ground = W.height(at.x, at.z); if (at.y > ground + .5 && !wet) continue
        if (wet && speed > .3) put(at.x + r(.5), W.WATER + .05, at.z + r(.5), { u: r(1.6), v: .8 + Math.random() * 1.5 * Math.min(1.5, speed), w: r(1.6), size: .16, grow: .4, r: .9, g: .97, b: .97, a: .6, life: .5, fall: 6 })
        else if (slip > .25 && s >= 4) put(at.x, at.y + .1, at.z, { u: r(2) - van.matrixWorld.elements[8] * -2.4, v: 1.6 + Math.random() * 2, w: r(2) + van.matrixWorld.elements[10] * 2.4, size: .11, grow: .1, r: .3, g: .2, b: .13, a: .95, life: .7, fall: 9 })
        else if (slip > .2 || speed > 1.2 && Math.random() < speed / 9) { const k = Math.min(1, slip + speed / 14); put(at.x, at.y + .1, at.z, { a: .1 + .3 * k, size: .3 + k * .3, life: .9 + k * .7 }) }
        if (F[V.engine] < .45 && F[V.flags] & 1 && Math.random() < .3 * (1 - F[V.engine])) { at.set(r(.8), .5, -3.05).applyMatrix4(van.matrixWorld); const d = F[V.engine] < .2 ? .16 : .6; put(at.x, at.y, at.z, { u: r(.3), v: 1.1, w: r(.3), r: d, g: d, b: d, a: .34, size: .3, grow: 2.4, life: 1.8 }) }
      }
      m.material.uniforms.k.value = innerHeight * .78 * (window.devicePixelRatio > 1 ? 1.3 : 1); for (let i = 0; i < n; i++) { const p = P[i]; if (p.life <= 0) { size[i] = 0; col[i * 4 + 3] = 0; continue } p.life -= dt; p.v -= p.fall * dt; if (!p.fall) { p.u *= 1 - dt; p.w *= 1 - dt; p.v *= 1 - dt * .8 } p.x += p.u * dt; p.y += p.v * dt; p.z += p.w * dt; const t = 1 - p.life / p.all; pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; size[i] = p.size * (1 + t * p.grow); col[i * 4] = p.r; col[i * 4 + 1] = p.g; col[i * 4 + 2] = p.b; col[i * 4 + 3] = p.a * Math.min(1, (1 - t) * 1.6) }
      g.attributes.position.needsUpdate = g.attributes.tone.needsUpdate = g.attributes.size.needsUpdate = true
    } }
}
