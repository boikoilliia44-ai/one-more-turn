// The machines of the northern half: the gate of the depot that hangs on a basket full of stones, the ferry that is pulled along a rope, the stones that come down the mountain. Runs on the host.
import * as W from './world.js'
import { add, aim, len, yawQ, ZERO } from './vec.js'
import { V } from './kinds.js'

const { clamp, GATE, RAFT, PLACE: P } = W
export function createWorks({ R, world, van, group, say, people, things, state }) {
  // ---- The gate goes up as the basket goes down
  const B = GATE.basket, q = yawQ(GATE.yaw), still = (p, parts) => { const b = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, p.y, p.z).setRotation(q)); for (const [x, y, z, hx, hy, hz] of parts) world.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(.9).setCollisionGroups(group.earth), b); return b }
  const leafAt = k => ({ ...GATE.side(0), y: GATE.top + 1.64 + k * GATE.high }), pan = GATE.side(B.f, B.a), panAt = k => ({ ...pan, y: GATE.top + W.mix(B.high, B.low, k) }), h = B.half
  const leaf = still(leafAt(0), [[0, 0, 0, GATE.half, 1.6, .08]]), basket = still(panAt(0), [[0, 0, 0, h, .05, h], [h, .15, 0, .04, .14, h], [-h, .15, 0, .04, .14, h], [0, .15, h, h, .14, .04], [0, .15, -h, h, .14, .04]])
  const s = { lift: 0, load: 0, leaf, basket, moving: 0, moored: true, slid: 0, speed: 0 }
  const local = (p, o) => { const dx = p.x - o.x, dz = p.z - o.z; return [dx * GATE.r.dx + dz * GATE.r.dz, dx * -GATE.r.dz + dz * GATE.r.dx] }
  function gate(dt) {
    const vp = van.body.translation(); if (Math.abs(vp.x - pan.x) + Math.abs(vp.z - pan.z) > 90) return
    const low = panAt(s.lift).y, inside = (p, up) => { const [u, v] = local(p, pan); return Math.abs(u) < h + .12 && Math.abs(v) < h + .12 && p.y > low - .3 && p.y < low + up }
    let load = 0; for (const m of people) if (m.used && !m.seat && inside(m.body.translation(), 2.4)) load += 70 + (m.item ? m.item.mass : 0); for (const t of things) if (!t.gone && !t.by && inside(t.body.translation(), 1.8)) load += t.mass
    s.load = load; const want = clamp((load - 30) / (GATE.need - 30), 0, 1), under = [vp, ...people.filter(m => m.used && !m.seat).map(m => m.body.translation())].some((p, i) => { const [u, v] = local(p, GATE.r); return Math.abs(u) < (i ? .7 : 4.1) && Math.abs(v) < (i ? GATE.half + .3 : 3.6) && p.y < GATE.top + 4 })
    let d = clamp(want - s.lift, -.45 * dt, .3 * dt); if (d < 0 && under) d = 0; const go = Math.abs(d) > 1e-5 ? Math.sign(d) : 0; if (go !== s.moving) { if (go) say('gate', go); else if (s.lift > .99 || s.lift < .01) say('gate', 0) } s.moving = go
    if (d) { s.lift += d; leaf.setNextKinematicTranslation(leafAt(s.lift)); basket.setNextKinematicTranslation(panAt(s.lift)) }
  }

  // ---- The ferry: it only knows forth and back. Hands on the rope pull it to where they look, from the shore they pull it home; a winch does it too
  const raft = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(RAFT.x, RAFT.top, RAFT.near).lockRotations().enabledTranslations(false, false, false).setAdditionalMass(5000).setCanSleep(false)), G = group.raft
  for (const [x, y, z, hx, hy, hz] of [[0, -.16, 0, RAFT.hx, .16, RAFT.hz], [RAFT.hx - .08, .1, 0, .08, .13, RAFT.hz - .3], [.08 - RAFT.hx, .1, 0, .08, .13, RAFT.hz - .3]]) world.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setDensity(0).setFriction(.9).setCollisionGroups(G), raft)
  s.raft = raft; s.onRaft = p => Math.abs(p.x - RAFT.x) < RAFT.hx + .2 && Math.abs(p.z - raft.translation().z) < RAFT.hz + .2 && p.y > RAFT.top - .4 && p.y < RAFT.top + 4
  // Who stands where the rope can be reached: 1 pulls it south, -1 north, 0 nobody. At a landing it goes to the other shore, in the middle to where one looks
  s.reach = m => { const p = m.body.translation(); if (!m.used || m.seat || m.out || m.down > 0 || Math.abs(p.x - RAFT.x) > 3.4) return 0; if (s.onRaft(p)) return s.moored ? raft.translation().z > (RAFT.near + RAFT.far) / 2 ? -1 : 1 : aim(m.yaw, 0).z > 0 ? 1 : -1; return p.z > RAFT.near + RAFT.hz && p.z < RAFT.near + RAFT.hz + 8 ? 1 : p.z < RAFT.far - RAFT.hz && p.z > RAFT.far - RAFT.hz - 8 ? -1 : 0 }
  const moor = (on, z) => { s.moored = on; raft.setEnabledTranslations(false, false, !on, true); if (on) { raft.setLinvel(ZERO, true); raft.setTranslation({ x: RAFT.x, y: RAFT.top, z }, true) } }
  const home = z => { moor(true, z); say('raft', 0); for (const m of people) m.haul = 0 }
  function ferry(dt) {
    const z = raft.translation().z, v = raft.linvel().z, load = s.onRaft(van.body.translation()); let sum = 0; for (const m of people) if (m.haul) { if (s.reach(m) && !m.item && !m.hook && Math.hypot(m.x, m.y) < .5) sum += m.haul; else m.haul = 0 }
    const way = Math.sign(sum), pulled = load && state.winch.list.some(w => w.state === 3 && w.motor < 0 && w.pull > 1500), end = z > RAFT.near - .05 ? 1 : z < RAFT.far + .05 ? -1 : 0
    if (s.moored) { s.speed = 0; if (way && way !== end || pulled) { moor(false); s.off = 1.5; say('raft', 1) } else return } s.off -= dt
    const want = way * [0, 1.25, 1.7, 2, 2.2][Math.abs(sum)], dv = way ? clamp(want - v, -.7 * dt, .7 * dt) : -v * Math.min(1, dt * .3); raft.applyImpulse({ x: 0, y: 0, z: dv * (5000 + (load ? 2600 : 0)) }, true); s.speed = v
    if (z > RAFT.near + .03 || z > RAFT.near - .01 && v > -.02 && s.off < 0) { home(RAFT.near) } else if (z < RAFT.far - .03 || z < RAFT.far + .01 && v < .02 && s.off < 0) { home(RAFT.far) }
  }

  // ---- The mountain lets go of a few stones when the camper comes by
  const rocks = things.filter(t => t.d.road === 'slide')
  function slide(dt) {
    const p = van.body.translation(), a = W.along(p.x, p.z); if (!s.slid) { if (a > P.slide - 19 && a < P.slide + 12 && p.y > 20) { s.slid = state.time; say('rumble') } return } if (state.time - s.slid > 14) return
    for (const t of rocks) {
      if (t.held) { if (state.time - s.slid > .5 + t.d.wait) { t.held = false; const r = W.at(P.slide), b = t.body; b.setBodyType(R.RigidBodyType.Dynamic, true); b.setLinvel({ x: r.dz * 4.5, y: 1, z: -r.dx * 4.5 }, true); b.setAngvel({ x: -r.dx * 6, y: 0, z: -r.dz * 6 }, true) } continue }
      const v = t.body.linvel(), c = t.body.translation(), r = W.at(W.along(c.x, c.z)), side = (c.x - r.x) * -r.dz + (c.z - r.z) * r.dx, down = v.x * r.dz - v.z * r.dx
      // The slope carries them down to the road; there each comes to rest in its own place
      if (side > t.d.rest && down < 6.5 && state.time - s.slid < 8) { const k = Math.min(6.5 - down, 16 * dt) * t.mass; t.body.applyImpulseAtPoint({ x: r.dz * k, y: 0, z: -r.dx * k }, { x: c.x, y: c.y + .3, z: c.z }, true) }
      if (len(v) > 2.6) for (const m of people) if (m.used && !m.seat && !m.out && m.down <= 0 && !van.inside(m.body.translation())) { const o = m.body.translation(); if (Math.hypot(o.x - c.x, o.y - c.y, o.z - c.z) < t.rad + .75) { m.hurt(.22); if (!m.out) m.fall(); m.body.setLinvel(add({ x: 0, y: 2, z: 0 }, v, .6), true) } }
    }
  }

  s.step = dt => { gate(dt); ferry(dt); slide(dt) }
  // Back to a checkpoint: the ferry waits on the side where the camper is
  s.reset = at => { for (const m of people) m.haul = 0; moor(true, at < P.lake ? RAFT.near : RAFT.far) }
  s.again = () => { s.slid = 0; s.lift = 0; leaf.setTranslation(leafAt(0), true); basket.setTranslation(panAt(0), true); s.reset(0) }
  s.fill = F => { F[V.lift] = s.lift; F[V.load] = s.load; F[V.raft] = raft.translation().z; F[V.haul] = s.speed }
  return s
}
