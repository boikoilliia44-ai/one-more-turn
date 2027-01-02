// On foot inside the camper. Here the floor is the camper's own, however it leans: one walks, stops at the walls, the furniture, the ceiling and the door
// in the camper's own space and metres, and the solver only learns where one has come to stand. Outside, on the ground and on the roof, folk.js takes over.
import * as W from './world.js'
import { add, sub, scale, len, rot, back, mul, yawQ, yawOf, aim, UP, ONE } from './vec.js'
import { BOXES, DOOR, HATCH, LADDERS, BIG } from './kinds.js'

const { clamp } = W, G = 9.81, MASS = 70, LEG = .92, GIRTH = .25 / BIG, TALL = 1.64 / BIG, STEP = .2, HIP = LEG / BIG
// Ribs, lamps and garlands hang under the ceiling: for a head it begins lower
const CROWN = 1.8, box = ([a, b, c, x, y, z]) => ({ x0: x - a, x1: x + a, y0: y - b > 1.95 && y < 2.1 ? CROWN : y - b, y1: y + b, z0: z - c, z1: z + c }), SOLID = BOXES.map(box), FLOOR = SOLID[0], REAR = SOLID[9], LID = box([HATCH.half, .05, HATCH.half, HATCH.x, 2.03, HATCH.z])
// The slope of the steps before the door: how high the foot stands at x
const SILL = 1.08, steps = x => -(x - SILL) * .8, GATE = .42
export const leanOf = q => mul(q, yawQ(-yawOf(q)))                       // how the camper leans, without where it points

export function createCabin({ van, people, group, say }) {
  const mouth = () => van.lost[0] || van.leaf > .25, solids = () => SOLID.filter(b => b !== FLOOR && !(b === REAR && van.lost[1])).concat(van.hatch ? [] : [LID])
  let walls = solids(), known = ''
  const before = (c, r = 0) => c.x > 1 && Math.abs(c.z - DOOR.z) < GATE + r, hit = (b, c, lift) => b.y1 > c.y + lift && b.y0 < c.y + TALL
  // Out of everything solid, sideways. Gives back where it was pushed
  function press(c, dt, lift = STEP) {
    let px = 0, pz = 0
    for (let n = 0; n < 4; n++) {
      let moved = false
      for (const b of walls) {
        if (!hit(b, c, lift)) continue; const nx = clamp(c.x, b.x0, b.x1), nz = clamp(c.z, b.z0, b.z1); let dx = c.x - nx, dz = c.z - nz, d = Math.hypot(dx, dz); if (d >= GIRTH) continue
        if (d > 1e-5) { dx /= d; dz /= d } else { const e = [c.x - b.x0, b.x1 - c.x, c.z - b.z0, b.z1 - c.z], i = e.indexOf(Math.min(...e)); dx = i === 0 ? -1 : i === 1 ? 1 : 0; dz = i === 2 ? -1 : i === 3 ? 1 : 0; d = -e[i] }
        const k = GIRTH - d + 1e-4; c.x += dx * k; c.z += dz * k; px += dx * k; pz += dz * k; moved = true
      }
      const o = van.lean(c, GIRTH, TALL, n ? 0 : dt); if (o) { px += o.x * .01; pz += o.z * .01; moved = true } if (!moved) break
    }
    return Math.hypot(px, pz) > 1e-5 ? { x: px, z: pz } : null
  }
  // What the feet stand on: the floor, the steps, the ground before them. Nobody gets stuck on top of the furniture, one slides off it
  function under(c, q) {
    let top = c.x > FLOOR.x0 - .1 && c.x < FLOOR.x1 + .1 && c.z > FLOOR.z0 - .1 && c.z < FLOOR.z1 + .1 ? 0 : -9
    if (c.x > SILL && Math.abs(c.z - DOOR.z) < GATE + .1) { const p = van.at({ x: c.x, y: c.y, z: c.z }), lean = rot(q, UP).y, ground = c.y - (p.y - W.height(p.x, p.z)) / Math.max(.4, lean) / BIG; top = Math.max(top, ground, steps(c.x)) }
    return top
  }
  const place = (m, q = van.body.rotation()) => { const c = m.cab; return van.at({ x: c.x, y: c.y + HIP, z: c.z }) }

  const s = {
    lean: () => leanOf(van.body.rotation()),
    // Does this one belong in here? feet: where the soles are in the camper's metres
    wants(m) {
      if (m.seat || m.grab || m.out || m.down > 0) return null; const p = m.body.translation(), c = van.local({ x: p.x, y: p.y - LEG, z: p.z }), up = rot(van.body.rotation(), UP).y; if (up < .62) return null
      if (Math.abs(c.x) < 1.04 && Math.abs(c.z) < 2.9 && c.y > -1 && c.y < (m.climb ? 1.5 : 1.1)) return c; return mouth() && c.x > 1 && c.x < 1.5 && Math.abs(c.z - DOOR.z) < GATE && c.y > -1.4 && c.y < .9 ? c : null
    },
    enter(m, c) {
      const b = m.body, q = van.body.rotation(), v = scale(back(q, sub(b.linvel(), van.drift(b.translation()))), 1 / BIG); m.cab = { x: c.x, y: c.y, z: c.z, v: { x: v.x, y: Math.min(0, v.y), z: v.z }, on: false }; m.ride = null; m.jolt = 0
      if (c.x < 1) { m.cab.y = Math.max(0, c.y); press(m.cab, 0); if (walls.some(w => hit(w, m.cab, STEP) && m.cab.x > w.x0 && m.cab.x < w.x1 && m.cab.z > w.z0 && m.cab.z < w.z1) || Math.abs(m.cab.x) > 1 || Math.abs(m.cab.z) > 2.9) { m.cab.x = .1; m.cab.z = clamp(c.z, -2, 1.5); press(m.cab, 0) } }
      m.wall.setCollisionGroups(group.cab(m.i)); b.setGravityScale(0, true); m.tilt = s.lean()
    },
    leave(m, lie) {
      const c = m.cab, b = m.body, q = van.body.rotation(), feet = van.at(c), p = lie ? place(m) : add(feet, UP, LEG); m.cab = null; m.tilt = ONE; m.wall.setCollisionGroups(group.man(m.i)); b.setGravityScale(1, true); b.setTranslation(p, true); b.setRotation(ONE, true); b.setLinvel(add(van.drift(p), rot(q, c.v), BIG), true)
    },
    // After the solver: what has bumped into one gives a push, and then everybody stands where he stands
    settle() {
      for (const m of people) if (m.cab) { const q = van.body.rotation(); if (!m.cab.sent) m.cab.sent = m.body.linvel(); const d = scale(back(q, sub(m.body.linvel(), m.cab.sent)), 1 / BIG), l = Math.hypot(d.x, d.z); if (l > .05) { const k = Math.min(1, 1.6 / l) * .7; m.cab.v.x += d.x * k; m.cab.v.z += d.z * k } m.body.setTranslation(place(m), true); m.body.setRotation(q, true) }
    },
    // One step on foot. Gives false when one has left
    step(m, dt) {
      const now = van.hatch + '|' + van.lost[1]; if (now !== known) { known = now; walls = solids() }
      const c = m.cab, q = van.body.rotation(), up = rot(q, UP).y, p = place(m), drift = van.drift(p), v = c.v; m.tilt = s.lean(); m.on = van.body; m.wet = false; m.fell = 0; m.stuck = 0; if (up < .6) { s.leave(m, true); m.fall(); return true }
      // What the camper does to the body: its jerks and its slope, all as seen from inside
      const a = back(q, m.ride ? sub(m.ride, drift) : { x: 0, y: 0, z: 0 }), g = back(q, { x: 0, y: -G * dt, z: 0 }); if (m.ride) m.jolt = m.jolt * Math.exp(-dt * 9) + len(sub(drift, m.ride)); m.ride = drift
      if (m.jolt > 3.1 && m.safe <= 0) { const k = m.jolt; m.jolt = 0; m.ride = null; if (k > 5) m.hurt((k - 5) * .035); if (m.cab) s.leave(m, true); if (!m.out) m.fall(); return true }
      m.leap -= dt; m.jump -= dt; if (ladder(m, dt)) return true
      const load = m.item ? clamp(m.item.mass / 60, 0, .55) : m.hook ? .12 : 0, l = Math.max(1, Math.hypot(m.x, m.y)), k = 3.9 * (1 - load) / l / BIG, yaw = m.yaw - yawOf(q), sn = Math.sin(yaw), cs = Math.cos(yaw), go = m.x || m.y
      let wx = (m.x * cs + m.y * sn) * k, wz = (-m.x * sn + m.y * cs) * k
      // Whoever walks at the doorway goes through the middle
      if (mouth() && c.x > .45 && Math.abs(c.z - DOOR.z) < .7 && Math.abs(wx) > 1) wz += clamp((DOOR.z - c.z) * 5, -1.9, 1.9)
      const ax = (a.x + g.x) / BIG, az = (a.z + g.z) / BIG, lift = (a.y + g.y) / BIG
      // Feet hold what they can against the slope and the jerks, the rest slides; on the own way one starts and stops at once
      const pull = Math.hypot(ax, az), grip = (c.on ? 6.6 * up : 0) * dt / BIG, slip = pull > grip ? 1 - grip / pull : 0, t = c.on ? .34 : .12, most = (c.on ? slip ? 9 : 34 : 4) * dt / BIG, nx = (wx - v.x) * t, nz = (wz - v.z) * t, n = Math.hypot(nx, nz), f = n > most ? most / n : 1; v.x += ax * slip + nx * f; v.z += az * slip + nz * f
      const fast = Math.hypot(v.x, v.z); if (fast > 8) { v.x *= 8 / fast; v.z *= 8 / fast } if (c.on && fast * BIG > 6.8) { m.hurt((fast * BIG - 5) * .05); if (m.cab) s.leave(m, true); if (!m.out) m.fall(); return true }
      // Up and down
      if (m.jump > 0 && m.leap <= 0 && (c.on || m.sky < .12)) { v.y = 4.1 / BIG; m.jump = 0; m.leap = .25; c.on = false; m.sky = 1; say('jump', m.i) } else if (c.on && lift > .4) { v.y = Math.min(lift, 2); c.on = false }
      if (!c.on) v.y += lift
      for (let i = 0; i < 2; i++) { c.x += v.x * dt / 2; c.z += v.z * dt / 2; const w = press(c, dt / 2, c.on ? STEP : .06); if (w) { const e = Math.hypot(w.x, w.z), x = w.x / e, z = w.z / e, into = v.x * x + v.z * z; if (into < 0) { v.x -= x * into; v.z -= z * into } } }
      // Friends are soft: both make room
      for (const o of people) if (o !== m && o.cab && Math.abs(o.cab.y - c.y) < TALL) { const dx = c.x - o.cab.x, dz = c.z - o.cab.z, d = Math.hypot(dx, dz) || .01, deep = GIRTH * 1.9 - d; if (deep > 0) { const e = Math.min(deep / 2, 1.5 * dt); c.x += dx / d * e; c.z += dz / d * e; o.cab.x -= dx / d * e; o.cab.z -= dz / d * e; press(o.cab, 0); press(c, 0) } }
      const top = under(c, q)
      if (c.on) { if (top < c.y - .3) { c.on = false; v.y = 0 } else c.y += clamp(top - c.y, -5 * dt, 4 * dt) }
      else {
        c.y += v.y * dt; if (v.y > 0) for (const b of walls) if (b.y0 > c.y + TALL * .6 && b.y0 < c.y + TALL && c.x > b.x0 - .12 && c.x < b.x1 + .12 && c.z > b.z0 - .12 && c.z < b.z1 + .12) { c.y = b.y0 - TALL; v.y = 0 }
        if (v.y <= 0 && c.y <= top + .002) { if (v.y * BIG < -2.5) say('land', m.i, +clamp((-v.y * BIG - 1.6) / 8, 0, 1).toFixed(2)); c.y = Math.max(c.y, top - .25); c.on = true; v.y = 0 }
      }
      m.ground = c.on; m.sky = c.on ? 0 : m.sky + dt; m.speed = Math.hypot(v.x, v.z) * BIG; if (c.on) { m.pace += m.speed * dt; van.body.applyImpulseAtPoint({ x: 0, y: -MASS * G * dt, z: 0 }, van.at(c), true) }
      if (c.x > 1.72 || c.x > 1.2 && Math.abs(c.z - DOOR.z) > GATE + .2 || van.lost[1] && c.z > 3.2 || c.y < -1.5 || c.y > 1.6) { s.leave(m); return false }
      carryOn(m, q, p); return true
    }
  }
  function carryOn(m, q) { const p = place(m), b = m.body; m.cab.sent = add(van.drift(p), rot(q, { x: m.cab.v.x, y: 0, z: m.cab.v.z }), BIG); b.setTranslation(p, true); b.setRotation(q, true); b.setAngvel(W.vec0, true); b.setLinvel(m.cab.sent, true) }
  // The ladder under the hatch: walk at it and one climbs, let go and one hangs there, look down or pull back and one goes down, a jump lets go
  function ladder(m, dt) {
    const c = m.cab, q = van.body.rotation(); let L = m.climb; m.off -= dt
    if (!L) {
      if (m.off > 0 || m.y > -.3 || m.hook || m.item?.mass > 8 || !van.hatch) return false; L = LADDERS.find(o => o.hatch && Math.hypot(c.x - o.x, c.z - o.z) < .46 && c.y > o.low - .4 && c.y < o.top - .1); if (!L) return false
      const d = aim(m.yaw - yawOf(q), 0); if (d.x * L.face[0] + d.z * L.face[1] < .6 && m.pitch < .4) return false; m.climb = L; say('climb', m.i)
    }
    const up = m.y < -.25 ? m.pitch < -.75 ? -1.8 : 1.5 : m.y > .25 ? -1.8 : 0; if (m.jump > 0 || !van.hatch || up < 0 && c.y < .03) { m.climb = null; m.off = .5; m.jump = 0; c.v = { x: 0, y: 0, z: 0 }; c.on = false; return false }
    c.x += clamp((L.x - c.x) * 7, -1.5, 1.5) * dt; c.z += clamp((L.z - c.z) * 7, -1.5, 1.5) * dt; c.y = Math.max(0, c.y + up * dt / BIG); c.v = { x: 0, y: 0, z: 0 }; c.on = true; m.ground = true; m.sky = 0; m.speed = Math.abs(up); m.pace += Math.abs(up) * dt
    if (c.y > 1.55) { s.leave(m); m.climb = L; m.body.setLinvel(add(van.drift(m.body.translation()), rot(q, { x: 0, y: up, z: 0 })), true); return true } carryOn(m, q); return true
  }
  return s
}
