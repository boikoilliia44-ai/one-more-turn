// People: they hover over the ground on a soft spring, as if on legs, so no step or stone stops a foot, and they ride along with whatever they stand on.
import * as W from './world.js'
import { add, sub, scale, dot, unit, len, rot, back, mul, yawQ, aim, dist, UP, ONE, ZERO } from './vec.js'
import { SEATS, DOOR, LADDERS, BIG, single } from './kinds.js'
import { createCabin } from './cabin.js'

const { clamp } = W, G = 9.81, LEG = .92, MASS = 70, EYE = .6, DOWN = { x: 0, y: -1, z: 0 }
export const TALL = LEG + EYE                                              // the eyes over the soles
export function createFolk({ R, world, van, group, say, things }) {
  const foot = new R.Ball(.16)
  const people = [0, 1, 2, 3].map(i => {
    const body = world.createRigidBody(R.RigidBodyDesc.dynamic().lockRotations().setCanSleep(false).setLinearDamping(0).setEnabled(false).setCcdEnabled(true)), wall = world.createCollider(R.ColliderDesc.capsule(.35, .24).setTranslation(0, .11, 0).setMass(MASS).setFriction(0).setFrictionCombineRule(R.CoefficientCombineRule.Min).setCollisionGroups(group.man(i)), body)
    const m = { i, body, wall, used: false, x: 0, y: 0, yaw: 0, pitch: 0, far: 1.5, seat: null, item: null, hook: null, hp: 1, down: 0, out: 0, on: null, ground: false, leap: 0, jump: 0, sky: 0, fell: 0, pace: 0, speed: 0, emote: 0, emoteT: 0, talk: 0, lost: 0, using: 0, look: i, hand: ZERO, stuck: 0, safe: 0, wound: 0, poison: 0, drunk: 0, smoke: 0, grab: null, kick: 0, ride: null, jolt: 0, climb: null, off: 0, over: 0, way: null, haul: false, cab: null, tilt: ONE }
    m.loose = () => { if (m.cab) cabin.leave(m, true) }; m.aim = (more = 0) => rot(m.tilt, aim(m.yaw, m.pitch + more))
    m.drop = v => { const t = m.item; if (!t) return; m.item = null; t.by = null; t.shape.setCollisionGroups(group.item); t.body.setGravityScale(1, true); if (v) t.body.setLinvel(v, true); if (t.kind.along) things.settle?.(t) }
    m.fall = () => { if (m.down > 0 || m.safe > 0) return; m.up(); m.loose(); m.haul = 0; m.down = 1.5; m.drop(); if (m.hook) m.letGo(); body.lockRotations(false, true); wall.setFriction(.5); const v = body.linvel(); body.applyTorqueImpulse({ x: v.z * 5 + 4, y: 0, z: -v.x * 5 + 3 }, true); say('fall', i) }
    m.rise = () => { m.down = 0; m.safe = .8; body.setRotation(ONE, true); body.setAngvel(ZERO, true); body.lockRotations(true, true); wall.setFriction(0); const p = body.translation(); body.setTranslation({ x: p.x, y: Math.max(p.y + .4, van.inside(p) ? -99 : W.height(p.x, p.z) + .7), z: p.z }, true) }
    m.hurt = k => { if (m.safe > 0 || m.out) return; m.hp = Math.max(0, m.hp - k); m.wound = Math.min(.8, m.wound + k * .55); say('ouch', i, +k.toFixed(2)); if (m.hp <= 0) { m.up(); m.loose(); m.drop(); if (m.hook) m.letGo(); m.out = 1e-3; body.lockRotations(false, true); wall.setFriction(.5); say('out', i) } }
    m.to = p => { m.loose(); body.setTranslation(p, true); body.setLinvel(ZERO, true); m.fell = 0; m.lost = 0; m.safe = 1; m.grab = m.climb = null; m.over = 0 }
    m.up = () => { if (!m.seat) return; const s = m.seat, c = { x: .05, y: 0, z: clamp(s.z + (s.z < -1.5 ? .75 : s.z > 1.5 ? -.6 : 0), -1.2, 1.5) }, p = add(van.at(c), UP, LEG); m.seat = null; body.setEnabled(true); m.to(p); body.setLinvel(van.drift(p), true); if (cabin.wants(m)) cabin.enter(m, c) }
    m.sit = n => { const s = SEATS[n]; if (!s || people.some(o => o.seat === s) || m.down > 0 || m.out) return; m.up(); m.loose(); m.drop(); if (m.hook) m.letGo(); m.seat = s; m.climb = null; body.setEnabled(false); say('sit', i, n) }
    m.eye = () => m.seat ? van.at({ x: m.seat.x, y: 1.3, z: m.seat.z - (m.seat.z < -1 ? .06 : 0) }) : add(body.translation(), rot(m.tilt, UP), EYE)
    return m
  })

  const cabin = createCabin({ van, people, group, say })

  function step(m, dt) {
    const b = m.body; m.safe -= dt; m.poison = Math.max(0, m.poison - dt); m.drunk = Math.max(0, m.drunk - dt); m.smoke = Math.max(0, m.smoke - dt); if (m.poison > 0 && !m.out) m.hp = Math.max(.06, m.hp - dt * .017)
    if (m.grab) { m.loose(); m.on = null; m.ground = false; m.speed = 0; if (m.jump > 0) { m.kick++; m.jump = 0 } return }
    if (m.emoteT > 0 && (m.emoteT -= dt) <= 0) m.emote = 0
    if (m.seat) { m.haul = 0; m.on = van.body; m.ground = true; m.speed = 0; m.tilt = cabin.lean(); m.hand = van.at({ x: m.seat.x, y: 1, z: m.seat.z - .4 }); m.fell = 0; return }
    if (!m.cab) { m.tilt = ONE; const c = cabin.wants(m); if (c) cabin.enter(m, c) }
    const p = b.translation(), v = b.linvel(), look = m.aim(); m.hand = add(add(p, look, .6), rot(m.tilt, UP), .36); if (m.cab) return cabin.step(m, dt); if (!m.out && m.down <= 0) shoulder(m, p, dt)
    if (m.out) { m.out += dt; m.on = null; return }
    if (m.down > 0) { m.on = null; if ((m.down -= dt) <= 0) m.rise(); return }
    const aboard = van.inside(p), hit = world.castShape(p, ONE, DOWN, foot, 0, LEG - .16 + (m.ground && m.leap <= 0 ? aboard ? .12 : .4 : .05), true, undefined, group.foot, m.wall, b, m.item ? c => c !== m.item.shape : undefined)
    const on = hit ? hit.collider.parent() : null, low = hit ? hit.time_of_impact + .16 : 9, was = m.ground, van2 = on === van.body
    m.leap -= dt; m.jump -= dt; m.ground = !!hit && m.leap <= 0; m.sky = m.ground ? 0 : m.sky + dt
    const mover = on && on !== van.body && on.isDynamic() && on.mass() > 25 ? on : null, under = van2 || aboard ? van.drift(p) : mover ? mover.velocityAtPoint(p) : ZERO; m.on = van2 || !hit && aboard ? van.body : mover
    // In the cabin one stands on one's own feet: a hard stop slides everybody forward, a crash throws them about
    if (van2 || aboard) { if (m.ride) m.jolt = m.jolt * Math.exp(-dt * 9) + len(sub(under, m.ride)); m.ride = under; if (m.jolt > 3.1 && m.safe <= 0) { const k = m.jolt; m.jolt = 0; m.ride = null; if (k > 5) m.hurt((k - 5) * .035); if (!m.out) m.fall(); return } } else { m.ride = null; m.jolt = 0 }
    const deep = W.WATER - (p.y - LEG), wet = m.wet = deep > .9 && !aboard; if (climb(m, p, v, dt)) return

    // Steps. With something heavy in the hands they are slow, in water slower
    const load = m.item ? clamp(m.item.mass / 60, 0, .55) : m.hook ? .12 : 0, l = Math.max(1, Math.hypot(m.x, m.y)), k = 3.9 * (1 - load) * (deep > .3 && !aboard ? .55 : 1) / l, sn = Math.sin(m.yaw), cs = Math.cos(m.yaw)
    let wx = (m.x * cs + m.y * sn) * k, wz = (-m.x * sn + m.y * cs) * k; if (wet || deep > .5) { const f = W.flow(p.x, p.z); wx += f.x * .7; wz += f.z * .7 }
    // The door frame helps the feet: whoever walks at it goes through the middle
    if (van.open && (m.x || m.y)) { const c = van.local(p), q = van.body.rotation(), side = rot(q, { x: 0, y: 0, z: 1 }), right = rot(q, { x: 1, y: 0, z: 0 }); if (c.x > 1.2 && c.x < 2.2 && Math.abs(c.z - DOOR.z) < .75 && c.y > -.6 && c.y < 1.6 && Math.abs(wx * right.x + wz * right.z) > 1.2) { const s = clamp((DOOR.z - c.z) * 5, -2, 2); wx += side.x * s; wz += side.z * s } }
    // Too steep to stand on
    let steep = 0; const own = m.ground && !on && p.y - LEG < W.height(p.x, p.z) + .35, icy = own && p.y - LEG < W.ICE + .3 && W.pond(p.x, p.z) < 1; if (own) { const n = W.normal(p.x, p.z, .5); if (n.y < .62) { steep = 1; wx = wx * .3 + n.x * 4; wz = wz * .3 + n.z * 4 } }
    const rx = v.x - under.x, rz = v.z - under.z, dx = wx - rx, dz = wz - rz, gap = Math.hypot(dx, dz), slide = m.speed = Math.hypot(rx, rz); if (m.ground && slide > 6.8 && !steep) { m.hurt((slide - 5) * .05); return m.fall() }
    const most = (m.ground ? van2 ? m.x || m.y ? 9 : 5.4 : icy ? 4.2 : 60 : wet ? 12 : 11) * dt, f = gap > 1e-4 ? Math.min(m.ground ? .34 : 1, most / gap) : 0; let iy = 0
    if (m.ground) {
      const fell = under.y - v.y; if (!was) { if (fell > 2.5) say('land', m.i, +clamp((fell - 1.6) / 8, 0, 1).toFixed(2)); if (fell > 9) { m.hurt((fell - 8) * .09); if (!m.out) m.fall(); return } }
      iy = clamp(under.y + clamp((LEG - low) * 14, -5, 5) - v.y, (van2 && v.y - under.y < .5 ? -1 : -14) * dt, 100 * dt) + G * dt; if (mover) mover.applyImpulseAtPoint({ x: 0, y: -Math.min(MASS, mover.mass()) * G * dt, z: 0 }, p, true); else if (van2) van.body.applyImpulseAtPoint({ x: 0, y: -MASS * G * dt, z: 0 }, p, true)
    } else if (wet) { m.fell = 0; iy = (clamp((deep - 1.25) * 3, -1.5, 2) - v.y) * Math.min(1, dt * 4) + G * dt }
    if (m.jump > 0 && m.leap <= 0 && (m.ground || m.sky < .12 || wet)) { iy = under.y + 4.7 - v.y; m.jump = 0; m.leap = .25; m.sky = 1; m.ground = false; say('jump', m.i) }
    b.applyImpulse({ x: dx * f * MASS, y: iy * MASS, z: dz * f * MASS }, true); if (m.ground) m.pace += slide * dt
    if (p.y < W.height(p.x, p.z) - 2.5) m.to({ x: p.x, y: W.height(p.x, p.z) + 1.2, z: p.z })
  }

  // The open door is a thing in the way: it turns as far as it can, then it stops one
  function shoulder(m, p, dt) {
    const c = van.local({ x: p.x, y: p.y - LEG, z: p.z }); if (c.x < 1 || c.x > 2.3 || Math.abs(c.z - DOOR.z) > 1.6) return; const x = c.x, z = c.z, o = van.lean(c, .27 / BIG, 1.5, dt); if (!o || x === c.x && z === c.z) return
    const q = van.body.rotation(), n = rot(q, { x: o.x, y: 0, z: o.z }), d = rot(q, { x: (c.x - x) * BIG, y: 0, z: (c.z - z) * BIG }), v = m.body.linvel(), u = van.drift(p), into = dot(sub(v, u), n); m.body.setTranslation(add(p, d), true); if (into < 0) m.body.setLinvel(sub(v, scale(n, into)), true)
  }

  // ---- Ladders: walk at one and one climbs, let go of the stick and one hangs there, look down or pull back and one goes down, a jump lets go
  function climb(m, p, v, dt) {
    m.off -= dt; if (m.over > 0) { m.over -= dt; const u = van.drift(p), g = rot(van.body.rotation(), { x: m.way[0] * 2.4, y: 0, z: m.way[1] * 2.4 }), k = m.over > 0 ? 1 : 0; m.body.setLinvel({ x: u.x + g.x * k, y: Math.max(v.y, u.y - 1), z: u.z + g.z * k }, true); m.on = van.body; return true }
    const c = van.local(p), feet = c.y - LEG / BIG, q = van.body.rotation(); let L = m.climb
    if (!L) {
      if (m.off > 0 || m.y > -.3 || m.hook || m.item?.mass > 8) return false; L = LADDERS.find(o => (!o.hatch || van.hatch) && Math.hypot(c.x - o.x, c.z - o.z) < .42 && feet > o.low - .4 && feet < o.top - .1 && (!o.hatch || m.pitch < -.5)); if (!L) return false
      const look = back(q, aim(m.yaw, 0)); if (look.x * L.face[0] + look.z * L.face[1] < .6 && m.pitch < .4) return false; m.climb = L; say('climb', m.i)
    }
    const up = m.y < -.25 ? m.pitch < -.75 ? -1.8 : 1.5 : m.y > .25 ? -1.8 : 0, under = van.drift(p); m.on = van.body; m.ground = true; m.fell = 0; m.sky = 0; m.speed = Math.abs(up); m.pace += Math.abs(up) * dt
    if (m.jump > 0 || Math.hypot(c.x - L.x, c.z - L.z) > .7 || L.hatch && !van.hatch || up < 0 && (feet < L.low + .03 || !L.hatch && p.y - LEG < W.height(p.x, p.z) + .06)) { m.climb = null; m.off = .5; if (m.jump > 0 && !L.hatch) { const o = rot(q, { x: -L.face[0] * 2, y: 1.5, z: -L.face[1] * 2 }); m.body.setLinvel(add(under, o), true); m.jump = 0; m.leap = .2 } return false }
    if (up) m.hang = null; else m.hang ??= Math.min(feet, L.top)                      // no creeping while one hangs there
    // At the top one steps off onto the roof
    const over = up > 0 && feet > L.top + .06, go = rot(q, over ? { x: L.out[0] * 2.4, y: .3, z: L.out[1] * 2.4 } : { x: clamp((L.x - c.x) * 7, -1.5, 1.5), y: up || clamp((m.hang - feet) * 6, -1, 1), z: clamp((L.z - c.z) * 7, -1.5, 1.5) }); if (over) { m.climb = null; m.off = .8; m.over = .34; m.way = L.out }
    m.body.setLinvel(add(add(under, go), { x: 0, y: G * dt, z: 0 }), true); return true
  }

  // ---- A thing in the hands hangs in the air before the eyes and is pulled to its place; it bumps into walls and friends
  function carry(m, dt) {
    const t = m.item; if (!t) return; const b = t.body, eye = m.eye(), look = rot(m.tilt, aim(m.yaw, clamp(m.pitch, -1.1, .9))), one = single(t.kind), far = one ? .68 : clamp(m.far, .6, t.kind.along ? 2.8 : 2.2), want = add(add(add(eye, look, far), rot(m.tilt, UP), one ? -.2 : -.22), rot(m.tilt, aim(m.yaw - Math.PI / 2, 0)), one ? .17 : 0), p = b.translation(), d = sub(want, p), l = len(d)
    // Caught on something and out of reach of the arms: it slips out of the hands
    if (l > (t.kind.along ? 2.4 : 1.35)) { t.far = (t.far || 0) + dt; if (t.far > .5) return m.drop() } else t.far = 0
    const under = m.on ? (m.on === van.body ? van.drift(p) : m.on.velocityAtPoint(p)) : ZERO, own = m.body.linvel(), base = m.on ? under : { x: own.x * .8, y: 0, z: own.z * .8 }, go = clamp(l * 11, 0, 7), v = b.linvel(), aimV = add(base, d, l > .01 ? go / l : 0), dv = sub(aimV, v), most = (30 + 260 / Math.sqrt(t.mass)) * dt * 3, k = Math.min(1, most / (len(dv) || 1))
    b.setGravityScale(0, false); b.applyImpulse(scale(dv, t.mass * k), true)
    // It keeps the turn it has to its carrier
    const q = mul(mul(m.tilt, yawQ(m.yaw)), t.hold), c = mul(q, { x: -b.rotation().x, y: -b.rotation().y, z: -b.rotation().z, w: b.rotation().w }), s = c.w < 0 ? -2 : 2, w = b.angvel(), rate = t.kind.along ? 7 : 11
    b.setAngvel({ x: w.x + (c.x * s * rate - w.x) * .4, y: w.y + (c.y * s * rate - w.y) * .4, z: w.z + (c.z * s * rate - w.z) * .4 }, true)
  }
  return { people, step, carry, settle: cabin.settle }
}
