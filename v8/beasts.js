// The animals: what they want, how they walk, what they are afraid of. Runs on the host, like all rules.
import * as W from './world.js'
import { add, sub, scale, dot, unit, len, rot, back, dist, aim, wrap, UP } from './vec.js'
import { BEASTS, KIND, DOOR, CALM, ALERT, CHASE, HIT, EAT, FLEE, DOWN, CARRY } from './kinds.js'

const { clamp } = W, rnd = (a, b) => a + Math.random() * (b - a), flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
export function createBeasts({ R, world, van, group, say, people, things, state }) {
  const P = W.PLACE, list = BEASTS.map((d, i) => {
    const s = P[d.road] + d.f, c = W.beside(s, d.a), b = { i, d, type: d.type, s, home: { x: c.x, y: W.height(c.x, c.z), z: c.z }, x: c.x, y: W.height(c.x, c.z), z: c.z, yaw: i * 2.1, state: CALM, t: 0, pace: 0, calm: 0, hits: 0, fear: 0, on: false, goal: null, who: null, wait: rnd(1, 5), blows: 0, trees: [], look: 0, up: 0, v: 0 }
    if (d.type === 'moose') { b.body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(b.x, b.y + 1.25, b.z)); world.createCollider(R.ColliderDesc.cuboid(.42, .55, 1.05).setFriction(.3).setCollisionGroups(group.earth), b.body) } return b
  })
  const packs = {}, packOf = b => packs[b.d.road] ||= { next: 4, howl: 6, all: list.filter(o => o.type === 'wolf' && o.d.road === b.d.road) }, aboard = m => m.seat || van.inside(m.body.translation()), lookout = m => { const p = m.body.translation(), t = W.SITES.tower; return p.y > t.y + 6 && Math.hypot(p.x - t.x, p.z - t.z) < 4 }, prey = m => m.used && !m.out && !m.grab && !aboard(m) && !lookout(m), at = m => m.seat ? m.eye() : m.body.translation()
  const go = (b, st, t = 0) => { b.state = st; b.t = t; b.did = false }, nearest = (b, far, ok = prey) => { let best = null; for (const m of people) if (ok(m)) { const d = flat(b, at(m)); if (d < far) { far = d; best = m } } return best ? { m: best, d: far } : null }
  // The body of the camper from above: how far a point is outside it, and the way out
  const hull = (p, r = 0) => { const l = back(van.body.rotation(), sub({ x: p.x, y: van.body.translation().y + .8, z: p.z }, van.body.translation())), dx = Math.abs(l.x) - 1.15 - r, dz = Math.abs(l.z) - 3.1 - r; return { l, out: Math.max(dx, dz), side: dx > dz ? { x: Math.sign(l.x) || 1, y: 0, z: 0 } : { x: 0, y: 0, z: Math.sign(l.z) || 1 } } }
  function walk(b, to, speed, dt, r = .6, quick = 5) {
    const want = Math.atan2(-(to.x - b.x), -(to.z - b.z)), d = wrap(want - b.yaw); b.yaw += clamp(d, -quick * dt, quick * dt); b.v += (speed * (Math.abs(d) > 1.6 ? .35 : 1) - b.v) * Math.min(1, dt * 5); let x = b.x - Math.sin(b.yaw) * b.v * dt, z = b.z - Math.cos(b.yaw) * b.v * dt
    if ((b.look -= dt) < 0) { b.look = .5; b.trees = W.TREES.filter(t => Math.abs(t.x - b.x) < 7 && Math.abs(t.z - b.z) < 7).concat(W.ROCKS.filter(t => t.r > .7 && !t.over && Math.abs(t.x - b.x) < 8 && Math.abs(t.z - b.z) < 8)) } for (const t of b.trees) { const e = Math.hypot(x - t.x, z - t.z), k = t.r + r; if (e < k && e > .01) { x = t.x + (x - t.x) / e * k; z = t.z + (z - t.z) / e * k } }
    const h = hull({ x, z }, r); if (h.out < 0) { const o = rot(van.body.rotation(), h.side); x += o.x * -h.out; z += o.z * -h.out } const y = W.height(x, z), n = W.normal(x, z, 1).y; if (n < .55 && y > b.y && !b.steep) { b.v *= .5; b.goal = null; x = b.x + (x - b.x) * .1; z = b.z + (z - b.z) * .1 } if (y < W.WATER - 1.1) { b.goal = null; return }
    b.pace += Math.hypot(x - b.x, z - b.z); b.x = x; b.z = z; b.y += (W.height(x, z) - b.y) * Math.min(1, dt * 12); if (b.body) { b.body.setNextKinematicTranslation({ x, y: b.y + 1.25, z }); b.body.setNextKinematicRotation({ x: 0, y: Math.sin(b.yaw / 2), z: 0, w: Math.cos(b.yaw / 2) }) }
  }
  const roam = (b, dt, r, speed) => { if ((b.wait -= dt) < 0 || !b.goal) { b.wait = rnd(4, 9); const a = rnd(0, 6.3), k = rnd(.2, 1) * r; b.goal = Math.random() < .4 ? null : { x: b.home.x + Math.cos(a) * k, z: b.home.z + Math.sin(a) * k } } if (b.goal && flat(b, b.goal) > .8) walk(b, b.goal, speed, dt, .6, 2); else b.v = 0 }
  const away = (b, dt, speed, from) => { const p = from || van.body.translation(), a = Math.atan2(b.x - p.x, b.z - p.z) + Math.sin(b.i * 3 + b.t * .3) * .5; walk(b, { x: b.x + Math.sin(a) * 10, z: b.z + Math.cos(a) * 10 }, speed, dt) }
  // A thing that somebody has thrown at it
  const struck = (b, r, high) => { for (const t of things) if (!t.by && !t.gone && t.thrown && state.time - t.thrown < 2.5) { const p = t.body.translation(), v = t.body.linvel(); if (Math.hypot(p.x - b.x, p.y - b.y - high, p.z - b.z) < r + t.rad && len(v) > 2.2) { t.thrown = 0; t.body.setLinvel(scale(v, -.2), true); return t } } return null }
  const fling = (m, from, k, up = 3) => { const p = m.body.translation(), d = unit({ x: p.x - from.x, y: 0, z: p.z - from.z }); m.body.setLinvel(add({ x: 0, y: up, z: 0 }, d, k), true); m.fall() }
  const horn = b => van.horn && dist(b, van.body.translation()) < 34

  const minds = {
    // Hungry and strong. Takes meat, breaks the camper, runs from the horn and from stones
    bear(b, dt) {
      b.calm -= dt; const hit = struck(b, .95, .9); if (hit) { say('growl', b.i); if (hit.mass > 1.5 && ++b.hits > 1) { b.hits = 0; go(b, FLEE); say('whine', b.i) } else if (b.state === CALM) go(b, ALERT) } if (horn(b) && b.state !== FLEE) { b.fear += dt; if (b.fear > 1.8) { b.fear = 0; go(b, FLEE); say('whine', b.i) } } else b.fear = Math.max(0, b.fear - dt * .3)
      const vp = van.body.translation(), h = hull(b); if (Math.abs(van.speed) > 4.2 && h.out < .7 && b.state !== DOWN && dot(sub(b, vp), van.body.linvel()) > 0) { go(b, DOWN); van.hurt(.05, 1.5); say('whine', b.i) }
      if (b.state === CALM) {
        const meat = b.calm < 25 && things.find(t => t.type === 'meat' && !t.gone && !t.by && flat(b, t.body.translation()) < 15 && !van.inside(t.body.translation())); if (meat) { b.food = meat; return go(b, EAT) } roam(b, dt, 11, 1.1); if (b.calm < 0) { const n = nearest(b, 19); if (n || flat(b, vp) < 13) { go(b, ALERT); say('roar', b.i) } }
      } else if (b.state === ALERT) { b.v = 0; const n = nearest(b, 60), p = n ? at(n.m) : vp; b.yaw += clamp(wrap(Math.atan2(b.x - p.x, b.z - p.z) - b.yaw), -3 * dt, 3 * dt); if (b.t > 1.7) { b.blows = 0; go(b, CHASE) } }
      else if (b.state === CHASE) {
        const meat = things.find(t => t.type === 'meat' && !t.gone && !t.by && flat(b, t.body.translation()) < 13 && !van.inside(t.body.translation())); if (meat) { b.food = meat; return go(b, EAT) }
        const n = nearest(b, 38); if (flat(b, b.home) > 75 || b.t > 60) { b.calm = 30; return go(b, FLEE, 12) } if (n) { b.who = n.m; walk(b, at(n.m), 5.3, dt); if (n.d < 1.9) go(b, HIT) } else if (flat(b, vp) < 40) { b.who = null; const door = van.at({ x: 2, y: 0, z: DOOR.z }), o = hull(b); if (!b.side) b.side = Math.random() < .5 && !van.lost[0] ? door : null; walk(b, b.side || vp, Math.abs(van.speed) > 3 ? 5.3 : 3.8, dt, .55); if (b.side && flat(b, b.side) < 1) b.side = null; else if (o.out < .75) go(b, HIT) } else { b.calm = 15; go(b, CALM) }
      } else if (b.state === HIT) {
        b.v = 0; const m = b.who; if (m) { const p = at(m); b.yaw += clamp(wrap(Math.atan2(b.x - p.x, b.z - p.z) - b.yaw), -4 * dt, 4 * dt) } else b.yaw += clamp(wrap(Math.atan2(b.x - vp.x, b.z - vp.z) - b.yaw), -2 * dt, 2 * dt)
        if (b.t > .45 && !b.did) { b.did = true; if (m) { if (prey(m) && flat(b, at(m)) < 2.5) { m.hurt(.3); if (!m.out) fling(m, b, 5.5); say('swipe', b.i, 1) } else say('swipe', b.i, 0) } else if (hull(b).out < 1.1) { const o = hull(b), n = rot(van.body.rotation(), scale(o.side, -1)); van.body.applyImpulseAtPoint(scale(n, 2300), { x: b.x, y: vp.y + 1.2, z: b.z }, true); van.hurt(.02, 1.4); say('smash', b.i); b.blows++; if (!van.lost[0] && b.blows > 3 && o.l.x > 0 && Math.abs(o.l.z - DOOR.z) < 1.5) van.shed(0); else if (!van.lost[1] && b.blows > 4 && o.l.z > 2.8) van.shed(1) } }
        if (b.t > 1.35) { if (b.blows > 9) { b.calm = 45; go(b, FLEE, 10) } else go(b, CHASE) }
      } else if (b.state === EAT) { const t = b.food; if (!t || t.gone && !b.did || t.by) return go(b, CHASE); const p = t.body.translation(); if (!b.did) { if (flat(b, p) > 1.1) { b.t = 0; walk(b, p, 3.4, dt) } else { b.did = true; b.t = 0; b.v = 0; t.gone = true; t.body.setEnabled(false); say('munch', b.i) } } else if (b.t > 7) { b.calm = 50; go(b, CALM) } }
      else if (b.state === FLEE) { away(b, dt, 5.6); if (b.t > 14) { b.calm = Math.max(b.calm, 25); b.home2 = 1; go(b, CALM) } } else if (b.state === DOWN) { b.v = 0; if (b.t > 4.5) go(b, FLEE) }
    },
    // Stands on the road and does not care. The horn gets on its nerves, slowly
    moose(b, dt) {
      const vp = van.body.translation(), p = nearest(b, 2); if (b.state === CALM) { b.v = 0; if (horn(b)) { b.fear += dt; if (b.fear > .5 && !b.did) { b.did = true; say('snort', b.i) } if (b.fear > 2.4) return go(b, FLEE) } if (struck(b, 1.3, 1.3)) { say('snort', b.i); b.fear += .9; if (b.fear > 2.4) return go(b, FLEE) } b.yaw += Math.sin(state.time * .3) * dt * .05; if (p) { b.who = p.m; return go(b, HIT) } const o = hull(b, .5); if (o.out < .25 && Math.abs(van.speed) > 1.2) { b.who = null; go(b, HIT) } if (!b.body) return }
      else if (b.state === HIT) { b.v = 0; const m = b.who, q = m ? at(m) : vp; b.yaw += clamp(wrap(Math.atan2(b.x - q.x, b.z - q.z) - b.yaw), -5 * dt, 5 * dt); if (b.t > .4 && !b.did) { b.did = true; say('snort', b.i); if (m) { if (prey(m) && flat(b, at(m)) < 2.9) { m.hurt(.32); if (!m.out) fling(m, b, 7.5, 4) } } else { van.hurt(.045, 2); say('smash', b.i); const d = unit({ x: vp.x - b.x, y: 0, z: vp.z - b.z }); van.body.applyImpulse(scale(d, 4200), true); b.fear += .7 } } if (b.t > 1.5) go(b, b.fear > 2.4 ? FLEE : CALM) }
      else if (b.state === FLEE) { const r = W.beside(b.s + 6, 26); walk(b, r, 2.6, dt, .8, 1.6); if (b.t > 14 || flat(b, r) < 3) { b.state = CALM; b.fear = -1e9; b.home = { x: b.x, y: b.y, z: b.z } } }
      if (b.v === 0 && b.body) { b.body.setNextKinematicTranslation({ x: b.x, y: b.y + 1.25, z: b.z }); b.body.setNextKinematicRotation({ x: 0, y: Math.sin(b.yaw / 2), z: 0, w: Math.cos(b.yaw / 2) }) }
    },
    // Circles over the ledge. Who walks alone under the sky gets a free flight
    eagle(b, dt) {
      const c = b.home, a = state.time * .32 + b.i; b.calm -= dt
      const fly = (to, speed, quick = 2.2) => { const d = { x: to.x - b.x, y: to.y - b.y, z: to.z - b.z }, l = len(d) || 1; b.yaw += clamp(wrap(Math.atan2(-d.x, -d.z) - b.yaw), -quick * dt, quick * dt); const k = Math.min(speed * dt, l) / l; b.x += d.x * k; b.y += d.y * k; b.z += d.z * k; b.pace += speed * dt; return l }
      if (b.state === CALM) { fly({ x: c.x + Math.cos(a) * 15, y: c.y + 15 + Math.sin(a * 2.3) * 1.5, z: c.z + Math.sin(a) * 15 }, 7); const n = b.calm < 0 && nearest(b, 32, m => prey(m) && m.down <= 0 && Math.abs(W.along(at(m).x, at(m).z) - b.s) < 34); if (n) { b.who = n.m; b.wait2 = (b.wait2 || 0) + dt; if (b.wait2 > 5) { b.wait2 = 0; go(b, CHASE); say('screech', b.i) } } else b.wait2 = 0 }
      else if (b.state === CHASE) { const m = b.who; if (struck(b, 1, 0)) { say('screech', b.i); b.calm = 30; return go(b, FLEE) } if (!prey(m)) { b.calm = 9; return go(b, FLEE) } const p = at(m); if (b.t < 1.3) fly({ x: p.x + Math.sin(b.yaw) * 9, y: p.y + 11, z: p.z + Math.cos(b.yaw) * 9 }, 8); else { const l = fly({ x: p.x, y: p.y + 1.5, z: p.z }, 13, 6); if (l < .5) { m.up(); m.drop(); if (m.hook) m.letGo(); m.grab = b; m.kick = 0; say('grab', b.i, m.i); go(b, CARRY); b.far = { x: c.x + rnd(-14, 14), y: c.y + 9, z: c.z + rnd(-14, 14) }; b.high = { x: (b.x + b.far.x) / 2, y: b.y + 9, z: (b.z + b.far.z) / 2 } } else if (b.t > 6) { b.calm = 6; go(b, FLEE) } } }
      else if (b.state === CARRY) { const m = b.who; if (!m || m.grab !== b) { b.calm = 40; return go(b, FLEE) } fly(b.t < 2.2 ? b.high : b.far, 5.5); m.body.setTranslation({ x: b.x, y: b.y - 1.55, z: b.z }, true); m.body.setLinvel({ x: 0, y: 0, z: 0 }, true); m.fell = 0; const low = b.y - 1.5 - W.height(b.x, b.z); if (struck(b, 1.3, 0) || m.kick > 5 || b.t > 7 || b.t > 2.4 && flat(b, b.far) < 1) { m.grab = null; m.safe = 0; say('drop', b.i, m.i); m.body.setLinvel({ x: 0, y: -.5, z: 0 }, true); if (low > 4) { m.hurt(.12); if (!m.out) m.fall() } b.calm = 45; go(b, FLEE) } }
      else { fly({ x: c.x + Math.cos(a) * 22, y: c.y + 20, z: c.z + Math.sin(a) * 22 }, 10); if (b.t > 5) go(b, CALM) }
    },
    // Three of them, at night. They wait in a ring and jump one after another. Light, horn and stones keep them off
    wolf(b, dt) {
      const pack = packOf(b), wolves = pack.all
      if (struck(b, .7, .5)) { say('yelp', b.i); return go(b, FLEE) } if (horn(b) && b.state !== FLEE) { b.fear += dt; if (b.fear > .5) { b.fear = 0; say('yelp', b.i); return go(b, FLEE) } }
      const vp = van.body.translation(), n = nearest(b, 42), f = rot(van.body.rotation(), { x: 0, y: 0, z: -1 }), d = sub(b, vp), lit = van.lights && !van.dark && van.on && len(d) < 26 && dot(unit(d), f) > .8; if (Math.abs(van.speed) > 4.5 && hull(b).out < .5) { say('yelp', b.i); return go(b, FLEE) }
      if (b.state === FLEE) { away(b, dt, 6.2); if (b.t > 11) go(b, CALM); return } if (lit) { b.state = CALM; return away(b, dt, 4.6) }
      if (b.state === CALM) { const c = n ? at(n.m) : vp; if (flat(b, c) > 46) return roam(b, dt, 14, 1.6); const r = n ? 7.5 : 14, a = state.time * .16 + b.d.n * 2.094, to = { x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r }; if (flat(b, to) > 1) walk(b, to, n ? 3.9 : 2.6, dt, .45); else { b.v = 0; b.yaw = Math.atan2(b.x - c.x, b.z - c.z) } if (b.d.n === 0) { if ((pack.howl -= dt) < 0) { pack.howl = rnd(12, 24); say('howl', b.i) } if (n && (pack.next -= dt) < 0) { pack.next = rnd(2, 3.8); const w = wolves[Math.floor(Math.random() * 3)]; if (w.state === CALM && w.on) { w.who = n.m; go(w, CHASE); say('growl', w.i) } } } }
      else if (b.state === CHASE) { const m = b.who; if (!prey(m) || b.t > 4) return go(b, CALM); const p = at(m); walk(b, p, 6.6, dt, .4, 7); if (flat(b, p) < 1.25) { m.hurt(.13); say('bite2', b.i, m.i); if (Math.random() < .35 && !m.out) fling(m, b, 3, 2); go(b, HIT) } }
      else { away(b, dt, 4.5, at(b.who)); if (b.t > 1.4) go(b, CALM) }
    },
    // Lies where one likes to step. Rattles first
    snake(b, dt) {
      if (b.state === FLEE) { b.steep = true; walk(b, b.goal2, 1.9, dt, .1, 3); if (b.t > 25) { b.x = b.home.x; b.z = b.home.z; b.y = b.home.y; go(b, CALM) } return } const n = nearest(b, 4.4), h = hull(b); const run = () => { const a = rnd(0, 6.3); b.goal2 = { x: b.x + Math.cos(a) * 40, z: b.z + Math.sin(a) * 40 }; go(b, FLEE) }
      if (struck(b, .8, .1) || h.out < .1 && Math.abs(van.speed) > .3) { say('hiss', b.i); return run() } b.wait -= dt; if (n) b.yaw += clamp(wrap(Math.atan2(b.x - at(n.m).x, b.z - at(n.m).z) - b.yaw), -4 * dt, 4 * dt)
      if (b.state === CALM) { if (n) { go(b, ALERT); say('hiss', b.i) } } else if (b.state === ALERT) { if (!n) { if (b.t > 2) go(b, CALM) } else if (n.d < 1.7 && b.t > .7 && b.wait < 0) { b.who = n.m; go(b, HIT) } else if (b.t > 2.4) { b.t = .7; say('hiss', b.i) } }
      else if (b.state === HIT) { if (b.t > .12 && !b.did) { b.did = true; if (prey(b.who) && flat(b, at(b.who)) < 2) { b.who.hurt(.1); b.who.poison = 22; say('fangs', b.i, b.who.i) } } if (b.t > .5) { b.wait = 2.5; go(b, ALERT) } }
    }
  }
  return { list, step(dt) {
    const p = van.body.translation(); for (const b of list) {
      const near = flat(b.home, p) < 95 || people.some(m => m.used && flat(b.home, at(m)) < 70); if (!near) { if (b.on) { b.on = false; if (b.who?.grab === b) b.who.grab = null; Object.assign(b, { x: b.home.x, z: b.home.z, y: b.home.y + (b.type === 'eagle' ? 15 : 0), state: CALM, t: 0, v: 0, calm: 0, wait2: 0 }) } continue }
      if (b.type === 'wolf' && b.d.road === 'dry' && state.along < P.dry + 40) continue; b.on = true; b.t += dt; minds[b.type](b, dt)
    }
  }, fill(F, o) { for (const b of list) { const k = o + b.i * 8; F[k] = b.on ? KIND.indexOf(b.type) + 1 : 0; F[k + 1] = b.x; F[k + 2] = b.y; F[k + 3] = b.z; F[k + 4] = b.yaw; F[k + 5] = b.state; F[k + 6] = b.pace % 1000; F[k + 7] = b.t } } }
}
