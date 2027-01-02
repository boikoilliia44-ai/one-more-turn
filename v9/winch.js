// Two winches: one on the front bumper, one on the rear. The hook is carried or thrown to a tree, a boulder, a post, the log or a friend; then the motor pulls.
import * as W from './world.js'
import { add, sub, scale, dot, unit, len, rot, back, dist } from './vec.js'
import { STOWED, HELD, LOOSE, SET, ROPE } from './kinds.js'

const { clamp } = W, STIFF = 90000, DAMP = 9000, MAX = 46000, STALL = 40000
export function createWinches({ R, world, van, group, say, people, things }) {
  const list = [0, 1].map(i => {
    const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setCcdEnabled(true).setLinearDamping(.1).setAngularDamping(2).setEnabled(false)), ball = world.createCollider(R.ColliderDesc.ball(.1).setMass(3).setFriction(.9).setCollisionGroups(group.item), body)
    return { i, body, ball, state: STOWED, len: 0, pull: 0, motor: 0, who: null, to: null, spot: null, free: 0, moan: 0 }
  })
  const place = w => w.state === STOWED ? van.hook(w.i) : w.state === HELD ? w.who.hand : w.state === LOOSE ? w.body.translation() : w.to.body ? add(w.to.body.translation(), rot(w.to.body.rotation(), w.spot)) : w.spot
  const free = w => { if (w.who) { w.who.hook = null; w.who = null } if (w.state === LOOSE) w.body.setEnabled(false); w.to = null; w.pull = 0 }
  const stow = w => { free(w); w.state = STOWED; w.len = 0; w.motor = 0; say('stow', w.i) }
  function hold(w, man) { if (w.state === HELD && w.who === man) return; const old = place(w); free(w); if (man.item) man.drop(); if (man.hook) loose(man.hook); w.state = HELD; w.who = man; man.hook = w; w.len = Math.max(w.len, dist(van.hook(w.i), old)); w.motor = 0; say('hook', w.i) }
  function loose(w, v) { const p = place(w); free(w); w.state = LOOSE; w.body.setEnabled(true); w.body.setTranslation(p, true); w.body.setLinvel(v || W.vec0, true); w.free = 0 }
  // to: { body } for something that moves, {} for a tree, a boulder or a post
  function set(w, p, to) { free(w); w.state = SET; w.to = to; w.spot = to.body ? back(to.body.rotation(), sub(p, to.body.translation())) : p; w.len = Math.max(.6, dist(van.hook(w.i), p) + .05); say('set', w.i, to.kind || '') }
  // The nearest thing a hook can bite into
  function bite(p, reach, skip) {
    let best = null, far = reach; const see = (q, d, to) => { if (d < far) { far = d; best = { p: q, to } } }
    for (const t of W.TREES) { const dx = p.x - t.x, dz = p.z - t.z, l = Math.hypot(dx, dz); if (l < reach + 1 && p.y > t.y - .5 && p.y < t.y + t.h * .5) see({ x: t.x + dx / (l || 1) * t.r, y: clamp(p.y, t.y + .5, t.y + 1.6), z: t.z + dz / (l || 1) * t.r }, l - t.r, { kind: 'tree' }) }
    for (const t of W.POSTS) { const l = Math.hypot(p.x - t.x, p.z - t.z); if (Math.abs(p.y - t.y) < 2.5) see({ x: t.x, y: t.y + .8, z: t.z }, l, { kind: 'post' }) }
    for (const t of W.ROCKS) if (t.r > .75) { const l = dist(p, t); if (l < reach + t.r) see(add(t, unit(sub(p, t)), t.r * .82), l - t.r, { kind: 'rock' }) }
    for (const t of things) if (t.kind.shape === 'box' && t.kind.heavy && !t.gone) { const s = t.kind.size, m = back(t.body.rotation(), sub(p, t.body.translation())), q = add(t.body.translation(), rot(t.body.rotation(), { x: clamp(m.x, -s[0], s[0]), y: clamp(m.y, -s[1], s[1]), z: clamp(m.z, -s[2], s[2]) })); see(q, dist(p, q), { kind: 'car', body: t.body, thing: t }) }
      else if (t.kind.heavy && !t.gone) { const m = back(t.body.rotation(), sub(p, t.body.translation())), y = clamp(m.y, -t.half, t.half), q = add(t.body.translation(), rot(t.body.rotation(), { x: 0, y, z: 0 })); see(q, dist(p, q) - t.rad, { kind: t.type === 'log' ? 'log' : 'rock', body: t.body, thing: t }) }
    for (const m of people) if (m.used && m !== skip && !m.seat) { const q = m.body.translation(); see(q, dist(p, q) - .1, { kind: 'man', body: m.body, man: m }) }
    return best
  }

  function step(dt) {
    for (const w of list) {
      const a = van.hook(w.i), p = place(w), d = sub(p, a), l = len(d), n = l > .01 ? scale(d, 1 / l) : { x: 0, y: 0, z: 1 }; w.pull = 0; w.free += dt
      if (w.state === STOWED) continue
      if (w.motor > 0) w.len = Math.min(ROPE, w.len + 1.2 * dt)
      if (w.state === HELD) {
        // It runs off the drum by itself, and back when the motor wants it
        if (w.motor < 0) { w.len = Math.max(.5, w.len - .9 * dt); if (l < 1.1) { stow(w); continue } } else w.len = clamp(l + .3, w.len, ROPE)
        const over = l - w.len; if (over > 0) { const f = clamp(over * 5000, 0, 1500); w.pull = f; w.who.body.applyImpulse(scale(n, -f * dt), true); if (over > 1.4) loose(w) }
      } else if (w.state === LOOSE) {
        if (w.motor < 0) { w.len = Math.max(.3, Math.min(w.len, l + .1) - 1.6 * dt); if (l < .8) { stow(w); continue } } else if (w.free < 2) w.len = clamp(l + .3, w.len, ROPE)
        const over = l - w.len; if (over > 0) { const v = w.body.linvel(), out = dot(sub(v, van.drift(a)), n); w.body.setLinvel(add(v, n, -Math.max(0, out) - Math.min(3, over * 6)), true); w.pull = 60 }
        if (p.y < W.height(p.x, p.z) - 2) { w.body.setTranslation({ x: p.x, y: W.height(p.x, p.z) + .3, z: p.z }, true); w.body.setLinvel(W.vec0, true) }
        // A thrown hook bites where it hits
        if (w.free > .12 && w.free < 1.6) { const b = bite(p, .34, w.thrown); if (b) { const by = w.thrown; set(w, b.p, b.to); say('bite', w.i, by ? by.i : 0) } }
      } else {
        const other = w.to.body, av = van.drift(a), bv = other ? other.velocityAtPoint(p) : W.vec0, apart = dot(sub(bv, av), n), over = l - w.len
        let f = over > 0 ? clamp(STIFF * over + DAMP * apart, 0, MAX) : 0; const light = other && other.mass() < 200; if (light) f = Math.min(f, w.to.man ? 1700 : 4000)
        if (w.motor < 0 && f < STALL) w.len = Math.max(.7, w.len - .85 * (1 - f / STALL * .55) * dt); if (light && over > .8) w.len = l - .8
        w.moan -= dt; if (f > STALL * .9 && w.moan < 0) { w.moan = 1.2; say('strain', w.i) }
        if (f > 0) { van.body.applyImpulseAtPoint(scale(n, f * dt), a, true); if (other) other.applyImpulseAtPoint(scale(n, -f * dt), p, true) } w.pull = f
        if (w.to.man && !w.to.man.used) stow(w); else if (w.to.man && w.motor < 0 && l < 1.3) { w.to.man.fall?.(); stow(w) }
      }
    }
  }
  return { list, place, hold, loose, set, bite, stow, step }
}
