// The rules. Runs on one device (the host); knows nothing about pictures. step() moves everything by 1/60 s, fill(F) writes the picture as numbers (kinds.js).
import * as W from './world.js'
import { add, sub, scale, dot, unit, len, rot, back, mul, yawQ, spin, aim, dist, UP, ONE, ZERO, inv } from './vec.js'
import { V, FLAG, SMALL, WINCH, M, BIT, THINGS, TYPES, SEATS, DOOR, HATCH, STOVE, WHEELS, HOOKS, HEAD, SIZE, manAt, thingAt, beastAt, STOWED, HELD, LOOSE, SET } from './kinds.js'
import { createVan } from './van.js'
import { createWinches } from './winch.js'
import { createFolk } from './folk.js'
import { createBeasts } from './beasts.js'
import { createWorks } from './works.js'

export const DT = 1 / 60
const COOKED = 9                                                           // so many seconds on the fire
const { clamp } = W, G = (is, sees) => is << 16 | sees, EARTH = 1, VAN = 2, ITEM = 4, MAN = 8 | 16 | 32 | 64, LAID = 128, STEP = 256
const group = { earth: G(EARTH, 0xffff), van: G(VAN, EARTH | ITEM | MAN | LAID), item: G(ITEM, 0xffff), man: i => G(8 << i, EARTH | VAN | ITEM | MAN | LAID), held: i => G(ITEM, 0xffff & ~(8 << i)), laid: G(LAID, MAN | ITEM | VAN), wheel: G(VAN, EARTH | ITEM | LAID), foot: G(MAN, EARTH | VAN | ITEM | LAID | STEP), ramp: G(STEP, MAN), raft: G(EARTH, 0xffff & ~EARTH) }

export async function createSim(R, emit = () => {}) {
  await R.init(); const world = new R.World({ x: 0, y: -9.81, z: 0 }); world.timestep = DT; const events = [], say = (n, ...a) => emit(n, a)
  // ---- The land
  { const h = new Float32Array(W.NX * W.NZ); for (let i = 0; i < W.NX; i++) for (let j = 0; j < W.NZ; j++) h[i * W.NZ + j] = W.H[j * W.NX + i]
    world.ground = world.createCollider(R.ColliderDesc.heightfield(W.NZ - 1, W.NX - 1, h, { x: W.NX - 1, y: 1, z: W.NZ - 1 }).setTranslation(W.X0 + (W.NX - 1) / 2, 0, W.Z0 + (W.NZ - 1) / 2).setFriction(.7).setCollisionGroups(group.earth)) }
  for (const t of W.TREES) if (W.far(t.x, t.z) < 60) world.createCollider(R.ColliderDesc.cylinder(2.5, t.r).setTranslation(t.x, t.y + 2.4, t.z).setFriction(.4).setCollisionGroups(group.earth))
  for (const t of W.ROCKS) if (W.far(t.x, t.z) < 60) { const c = R.ColliderDesc.convexHull(W.stone(t)); if (c) world.createCollider(c.setTranslation(t.x, t.y, t.z).setFriction(.7).setCollisionGroups(group.earth)) }
  for (const t of W.CRAGS) if (W.far(t.x, t.z) < 75) { const c = R.ColliderDesc.convexHull(new Float32Array(W.crag(t, false).v.flat())); if (c) world.createCollider(c.setTranslation(t.x, t.y, t.z).setFriction(.7).setCollisionGroups(group.earth)) }
  for (const t of W.POSTS) world.createCollider(R.ColliderDesc.cylinder(t.h / 2, .12).setTranslation(t.x, t.y + t.h / 2, t.z).setCollisionGroups(group.earth))
  for (const h of W.HOUSES) world.createCollider(R.ColliderDesc.cuboid(h.w / 2, 2.2, h.d / 2).setTranslation(h.x, h.y + 1.6, h.z).setRotation(yawQ(h.yaw)).setCollisionGroups(group.earth))
  for (const b of W.BLOCKS) world.createCollider(R.ColliderDesc.cuboid(b.hx, b.hy, b.hz).setTranslation(b.x, b.y, b.z).setRotation(mul(yawQ(b.yaw), { x: Math.sin(b.pitch / 2), y: 0, z: 0, w: Math.cos(b.pitch / 2) })).setFriction(.8).setCollisionGroups(group.earth))
  for (const t of W.LAMPS) world.createCollider(R.ColliderDesc.cylinder(2.3, .1).setTranslation(t.x, t.y + 2.3, t.z).setCollisionGroups(group.earth))
  for (const d of W.BRIDGE.decks) world.createCollider(R.ColliderDesc.cuboid(d.hx, d.hy, d.hz).setTranslation(d.x, d.y, d.z).setRotation(yawQ(d.yaw)).setFriction(.8).setCollisionGroups(group.earth))

  // ---- Things
  const things = THINGS.map((d, i) => {
    const kind = TYPES[d.type], s = kind.size, body = world.createRigidBody(R.RigidBodyDesc.dynamic().setLinearDamping(.05).setAngularDamping(kind.shape === 'ball' ? .4 : .9).setCcdEnabled(kind.mass < 1))
    const c = kind.shape === 'box' ? R.ColliderDesc.cuboid(...s) : kind.shape === 'ball' ? R.ColliderDesc.ball(s[0]).setRestitution(.65) : kind.shape === 'log' ? R.ColliderDesc.cylinder(s[1], s[0]) : kind.shape === 'rock' ? R.ColliderDesc.convexHull(W.stone({ r: s[0], sx: 1.1, sy: .85, sz: 1, a: 0, kind: kind.form })) : R.ColliderDesc.cylinder(s[1], s[0]), shape = world.createCollider(c.setMass(kind.mass).setFriction(kind.shape === 'ball' ? .5 : .8).setCollisionGroups(group.item), body)
    return { i, d, kind, type: d.type, body, shape, mass: kind.mass, half: kind.shape === 'log' ? s[1] : 0, rad: s[0], by: null, hold: ONE, gone: false, laid: null, back: 0 }
  })
  const van = createVan({ R, world, group, say }), { people, step: walk, carry } = createFolk({ R, world, van, group, say, things }), winch = createWinches({ R, world, van, group, say, people, things })
  for (const m of people) m.letGo = v => m.hook && winch.loose(m.hook, v)

  // Two places for planks over the hole in each bridge: right under the wheels
  const LAY = [W.BRIDGE, W.SPAN].flatMap(({ side, top, yaw }) => [-1, 1].map(a => ({ ...side(0, a), y: top + .05, yaw, by: null })))
  things.settle = t => { const p = t.body.translation(); let best = null, far = 1.9; for (const s of LAY) if (!s.by) { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < far && Math.abs(p.y - s.y) < 2) { far = d; best = s } } if (best) lay(t, best) }
  function lay(t, s) { t.laid = s; s.by = t; t.body.setBodyType(R.RigidBodyType.Fixed, true); t.body.setTranslation(s, true); t.body.setRotation(yawQ(s.yaw), true); t.shape.setCollisionGroups(group.laid); say('laid', t.i) }
  function free(t) { if (!t.laid) return; t.laid.by = null; t.laid = null; t.body.setBodyType(R.RigidBodyType.Dynamic, true); t.shape.setCollisionGroups(group.item) }

  const s = { van, people, things, winch, world, LAY, hammer: 0, stop: 0, along: 0, clock: 0, done: 0, tip: 0, lost: 0, time: 0 }
  const beasts = s.beasts = createBeasts({ R, world, van, group, say, people, things, state: s }), works = s.works = createWorks({ R, world, van, group, say, people, things, state: s })
  van.onShed = i => { const t = things.find(t => t.d.part === i), b = t.body, side = i ? { x: 0, y: 1.05, z: 3.5 } : { x: 1.5, y: 1, z: DOOR.z }, q = van.body.rotation(); t.gone = false; b.setEnabled(true); b.setTranslation(van.at(side), true); b.setRotation(i ? q : mul(q, yawQ(Math.PI / 2)), true); b.setLinvel(add(van.drift(van.at(side)), rot(q, i ? { x: 0, y: 1.5, z: 3.5 } : { x: 3.2, y: 1.5, z: 0 })), true); b.setAngvel({ x: 1, y: .6, z: 1.4 }, true) }
  const turnAt = r => yawQ(Math.atan2(-r.dx, -r.dz))
  function vanAt(k) { const r = W.at(W.STOPS[k].s), n = W.normal(r.x, r.z, 2), a = Math.atan2(-r.dx, -r.dz), q = yawQ(a), side = rot(q, { x: 1, y: 0, z: 0 }), f = unit({ x: -r.dx, y: -(n.x * -r.dx + n.z * -r.dz) / n.y, z: -r.dz }), pitch = Math.asin(clamp(-f.y, -1, 1)); return { p: { x: r.x, y: W.height(r.x, r.z) + 1.05, z: r.z }, q: mul(q, spin({ x: 1, y: 0, z: 0 }, pitch)), side } }
  function put(t) {                                                         // to where it belongs at the very beginning
    const d = t.d, b = t.body; free(t); if (t.by) t.by.item = null; t.by = null; t.gone = t.aboard = false; t.cook = 0; b.enableCcd(t.mass < 1); t.shape.setCollisionGroups(group.item); b.setEnabled(true); b.setGravityScale(1, true); b.setLinvel(ZERO, true); b.setAngvel(ZERO, true); if (d.part !== undefined) { t.gone = true; b.setEnabled(false); return } t.held = d.wait !== undefined; if (t.held || b.isFixed()) b.setBodyType(t.held ? R.RigidBodyType.Fixed : R.RigidBodyType.Dynamic, true)
    if (d.in) { b.setTranslation(van.at({ x: d.in[0], y: d.in[1] + .02, z: d.in[2] }), true); b.setRotation(d.turn ? mul(van.body.rotation(), yawQ(d.turn)) : van.body.rotation(), true); return }
    const P = W.PLACE, where = d.loose || d.yaw !== undefined || d.road === 'hole' || d.road === 'span' ? [P[d.road] + d.f, d.a] : d.road === 'fall' ? [P.fall + d.f, d.a] : d.road === 'log' ? [P.log, 0] : d.road === 'pile' ? [P.gap - 17, -2.5 + d.n * .5] : d.road === 'camp' ? [d.f, d.a] : d.road === 'gap' ? [P.gap - 12, d.a] : [P.bank - 7, d.a], c = W.beside(...where), r = W.at(where[0]), a = Math.atan2(-r.dx, -r.dz)
    const h = Math.max(...[-2, 0, 2].map(k => { const q = W.beside(where[0] + (d.type === 'plank' ? k : 0), where[1] + (d.type === 'log' ? k : 0)); return W.height(q.x, q.z) })), top = (t.kind.shape === 'box' ? t.kind.size[1] : t.kind.size[0]) + (d.up || 0)
    b.setTranslation({ x: c.x, y: h + top + .12, z: c.z }, true); b.setRotation(d.yaw !== undefined ? yawQ(a + d.yaw) : d.road === 'fall' || d.loose ? mul(yawQ(t.i * 1.9), spin({ x: 1, y: 0, z: 0 }, t.i * .7 % 1)) : d.type === 'log' ? mul(yawQ(a + .12), spin({ x: 0, y: 0, z: 1 }, Math.PI / 2)) : yawQ(a + (t.i * 1.7 % 1 - .5) * .3), true)
  }
  // The trip goes on where it stopped the last time
  s.resume = (k, clock) => { k = clamp(k | 0, 0, W.STOPS.length - 2); s.stop = k; s.along = W.STOPS[k].s; s.clock = +clock || 0; toStop(k); say('resume', k) }
  function toStop(k) {
    const { p, q } = vanAt(k), old = van.body.rotation(), from = van.body.translation(), kept = things.filter(t => !t.gone && !t.laid && !t.by && van.inside(t.body.translation())).map(t => [t, back(old, sub(t.body.translation(), from)), mul(inv(old), t.body.rotation())])
    for (const w of winch.list) winch.stow(w); works.reset(W.STOPS[k].s); van.place(p, q); van.hand = true; van.on = van.fuel > 0; van.turns = van.on ? 900 : 0; van.gear = 0; van.heat = 0; van.slam(); van.hp = Math.max(van.hp, .4); van.engine = Math.max(van.engine, .5); s.lost = 0; s.tip = 0
    for (const [t, at, r] of kept) { t.body.setTranslation(van.at(at), true); t.body.setRotation(mul(q, r), true); t.body.setLinvel(ZERO, true); t.body.setAngvel(ZERO, true) }
    for (const m of people) if (m.used) home(m)
    // Parts that lie far behind have been picked up by somebody kind
    for (const t of things) if (t.d.part !== undefined && !t.gone && dist(t.body.translation(), p) > 45) { const q2 = van.at({ x: 2.6, y: 1.2, z: 1.5 - t.d.part * 2 }); t.body.setTranslation({ x: q2.x, y: W.height(q2.x, q2.z) + 1.1, z: q2.z }, true); t.body.setLinvel(ZERO, true) }
  }
  function home(m) { if (m.out || m.down > 0) { m.out = 0; m.rise() } m.drop(); if (m.hook) m.letGo(); m.up(); m.hp = Math.max(m.hp, .6); m.wound = Math.min(m.wound, .4); m.poison = 0; m.to(van.at({ x: .05, y: .98, z: -.55 + m.i * .55 })); }
  vanAt(0); { const { p, q } = vanAt(0); van.place(p, q) } things.forEach(put)

  // ---- What the players do. a: a few numbers from the device of player i
  const spare = (m, r = 2.6) => t => !t.gone && !t.by && dist(t.body.translation(), m.eye()) < r + (t.kind.along ? 1.6 : 0)
  const acts = {
    take(m, n) {
      const t = things[n]; if (!t || m.seat && t.mass > 3 || m.out || m.down > 0 || !spare(m)(t)) return; if (t.kind.heavy) return; if (m.hook) m.letGo(); m.drop(); free(t); m.item = t; t.by = m; t.shape.setCollisionGroups(group.held(m.i)); t.far = 0; const p = t.body.translation()
      m.far = clamp(dist(p, m.eye()), .8, t.kind.along ? 1.9 : 1.15); t.hold = t.kind.along ? ONE : t.type === 'wheel' ? spin({ x: 0, y: 0, z: 1 }, Math.PI / 2) : ONE; say('take', m.i, n)
    },
    // A patty goes onto one of the four burners
    fry(m) { const t = m.item; if (!t || t.type !== 'meat' || dist(van.at(STOVE), m.eye()) > 2.6) return; m.drop(); const n = things.filter(o => o !== t && o.type === 'meat' && o.aboard && Math.abs(van.local(o.body.translation()).x - STOVE.x) < .27 && Math.abs(van.local(o.body.translation()).z - STOVE.z) < .29).length; t.body.setTranslation(van.at({ x: STOVE.x + (n & 1 ? .1 : -.1), y: STOVE.y + .06, z: STOVE.z + (n & 2 ? .12 : -.12) }), true); t.body.setRotation(van.body.rotation(), true); t.body.setLinvel(van.drift(t.body.translation()), true); t.body.setAngvel(ZERO, true); if (!van.stove) acts.stove() },
    turn(m) { if (m.item) m.item.hold = mul(yawQ(Math.PI / (m.item.kind.along ? 2 : 4)), m.item.hold) },
    far(m, d) { m.far = clamp(+d || 1.5, .6, 2.8) },
    drop(m) { if (m.item) { say('put', m.i, m.item.i); m.drop() } else if (m.hook) m.letGo() },
    throw(m, k = .6) {
      const d = aim(m.yaw, m.pitch + .12), p = clamp(+k || 0, 0, 1), base = m.body.linvel(); say('throw', m.i, p)
      if (m.hook) { const w = m.hook; w.thrown = m; return m.letGo(add(base, d, 5 + p * 9)) }
      if (m.item) { const t = m.item; t.shape.setCollisionGroups(group.item); t.thrown = s.time; const v = clamp((4 + p * 9) * Math.min(1, 2.6 / Math.sqrt(t.mass)), 1.4, 13); m.item = null; t.by = null; t.body.setGravityScale(1, true); t.body.setLinvel(add(base, d, v), true) }
    },
    hook(m, n) { const w = winch.list[n]; if (!w || m.seat || m.out || m.down > 0 || w.state === HELD && w.who !== m) return; if (dist(winch.place(w), m.eye()) > 3.4) return; if (w.state === HELD) return m.letGo(); winch.hold(w, m) },
    bite(m) { const w = m.hook; if (!w) return; const b = winch.bite(add(m.hand, aim(m.yaw, m.pitch), .6), 1.7, m); if (b) winch.set(w, b.p, b.to) },
    stow(m) { if (m.hook && dist(m.eye(), van.hook(m.hook.i)) < 3) winch.stow(m.hook) },
    winch(m, n, d) { const w = winch.list[n]; if (w) { w.motor = Math.sign(+d || 0); w.keep = 0 } },
    sit(m, n) { if (m.seat === SEATS[n]) return m.up(); m.sit(n) }, stand(m) { m.up() },
    enter(m) { if (m.seat || m.out) return; const p = m.body.translation(); if (van.inside(p)) { const o = van.at({ x: 1.95, y: .4, z: DOOR.z }); m.to({ x: o.x, y: Math.max(o.y, W.height(o.x, o.z) + .95), z: o.z }) } else if (dist(p, van.at({ x: 1.3, y: .4, z: DOOR.z })) < 3) { m.to(van.at({ x: .35, y: .98, z: DOOR.z })); m.body.setLinvel(van.drift(m.body.translation()), true) } },
    door() { van.setDoor(!van.open) }, hatch() { van.setHatch(!van.hatch) }, wipe() { van.wipe = !van.wipe; say('switch') }, lamp() { van.lamp = !van.lamp; say('switch') }, stove() { van.stove = !van.stove; say('stove', van.stove ? 1 : 0) }, lights() { van.lights = !van.lights; say('switch') }, brake() { van.hand = !van.hand; say('lever') },
    // The key: held until the engine catches. A tired engine wants longer
    engine(m, on = 1) { if (!on) { s.crank = 0; return } if (van.on) { van.on = false; return say('off') } if (m.auto) van.gear = 0; s.crank = .55 + Math.random() * .4 + (1 - van.engine) * 1.3; s.starter = m; say('crank') },
    gear(m, n, foot) { if (m.seat !== SEATS[0]) return; if (foot >= .45) van.clutch = m.clutch = 1; van.shift(n) }, tape(m) { s.tape = ((s.tape || 0) + 1) % 4; say('tape', s.tape) },
    horn(m, on) { van.horn = !!on }, haul(m, on) { m.haul = on && !m.item && !m.hook ? works.reach(m) : 0 }, jump(m) { m.haul = 0; if (m.seat) m.up(); else m.jump = .15 }, emote(m, n) { m.emote = clamp(n | 0, 0, 9); m.emoteT = 2.6; say('emote', m.i, m.emote) },
    push(m) { for (const o of people) if (o !== m && o.used && !o.seat && !o.out) { const d = sub(o.body.translation(), m.body.translation()); if (len(d) < 1.7 && dot(unit(d), aim(m.yaw, 0)) > .5) { o.body.applyImpulse(add(scale(aim(m.yaw, 0), 300), UP, 130), true); if (o.down <= 0) o.fall(); say('push', m.i, o.i); return } } say('push', m.i, -1) },
    // What is in the hand does its work: food heals, scrap and the hammer mend the body, oil the engine, a can fills the tank, a wheel replaces a broken one
    use(m, n) {
      const t = m.item; if (!t) return; const near = p => dist(p, m.eye()), eat = t.kind.eat, gone = () => { m.item = null; t.by = null; t.gone = true; t.body.setEnabled(false) }
      if (eat) { const o = people[n]; const who = o && o !== m && o.used && near(o.body.translation()) < 2.6 ? o : m; if (who.out) { if (t.type !== 'kit') return; who.out = 0; who.hp = .5; who.rise(); say('revive', who.i); return gone() } if (t.type !== 'beer' && who.hp >= .995 && !who.poison) return say('full', m.i); const good = eat / 100 * (t.cook > COOKED ? 2 : 1); who.wound = t.type === 'kit' ? 0 : Math.max(0, who.wound - good); who.hp = Math.min(1, who.hp + good); who.poison = t.type === 'kit' ? 0 : Math.max(0, who.poison - 8); if (t.type === 'beer') who.drunk = Math.min(70, who.drunk + 32); say('eat', who.i, t.type); return gone() }
      if (t.kind.smoke) { m.smoke = 14; return say('smoke', m.i) }
      const m2 = back(van.body.rotation(), sub(m.eye(), van.body.translation())), out = Math.max(Math.abs(m2.x) - 1.1, Math.abs(m2.z) - 3, 0); if (out > 2.2) return
      if (t.type === 'scrap' && van.hp < 1) { van.hp = Math.min(1, van.hp + .4); say('mend', m.i); return gone() }
      if (t.type === 'door' && van.lost[0] && dist(m.eye(), van.at({ x: 1.1, y: 1, z: DOOR.z })) < 2.6) { van.restore(0); say('fixed', m.i, 0); return gone() } if (t.type === 'tail' && van.lost[1] && dist(m.eye(), van.at({ x: 0, y: 1, z: 3 })) < 2.8) { van.restore(1); say('fixed', m.i, 1); return gone() }
      if (t.type === 'hammer' && (s.hammer || 0) < s.time) { s.hammer = s.time + .45; if (van.dark && m2.z < -2.2) { van.dark = false; say('fixed', m.i, 2) } if (van.hp < .6) van.hp = Math.min(.6, van.hp + .025); say('knock', m.i, van.hp < .6 ? 1 : 0) }
      if (t.type === 'oil' && van.engine < 1 && m2.z < -.5) { van.engine = Math.min(1, van.engine + .6); say('oil', m.i); return gone() }
      if (t.type === 'fuel' && van.fuel < .98) { van.fuel = 1; say('pour', m.i); return gone() }
      if (t.type === 'wheel') { let k = -1, far = 2.4; WHEELS.forEach(([x, z], j) => { const d = Math.hypot(m2.x - x, m2.z - z); if (d < far && van.tyres[j] < .99) { far = d; k = j } }); if (k >= 0) { van.tyres[k] = 1; say('wheel', m.i); return gone() } }
    },
    revive(m, n) { const o = people[n]; if (o?.out && dist(o.body.translation(), m.eye()) < 2.8) { o.help = (o.help || 0) + 1; if (o.help > 5) { o.help = 0; o.out = 0; o.hp = .35; o.rise(); say('revive', o.i) } else say('pat', m.i) } },
    back() { toStop(s.stop); say('back', s.stop) },
    again() { s.stop = 0; s.along = 0; s.done = 0; s.clock = 0; van.hp = van.engine = van.fuel = 1; van.restore(0); van.restore(1); van.dark = van.wipe = van.lamp = van.stove = false; van.setHatch(false); van.tyres = [1, 1, 1, 1]; works.again(); toStop(0); things.forEach(put); say('again') }
  }
  s.act = (i, name, a = []) => { const m = people[i]; if (m?.used && Object.hasOwn(acts, name)) acts[name](m, ...a) }
  s.join = (i, look = i) => { const m = people[i]; m.used = true; m.look = look; m.hp = 1; m.out = 0; m.body.setEnabled(true); m.up(); if (s.time < 5 && s.stop === 0) { const p = W.beside(7 + i * 1.2, 2.9 + i % 2 * .9); m.to({ x: p.x, y: W.height(p.x, p.z) + 1, z: p.z }); m.yaw = .9 } else home(m); say('join', i) }
  s.leave = i => { const m = people[i]; if (!m.used) return; m.up(); m.drop(); if (m.hook) m.letGo(); m.used = false; m.body.setEnabled(false); say('leave', i) }
  s.input = (i, w) => { const m = people[i]; m.x = clamp(w.x || 0, -1, 1); m.y = clamp(w.y || 0, -1, 1); if (Number.isFinite(w.yaw)) m.yaw = w.yaw; if (Number.isFinite(w.pitch)) m.pitch = clamp(w.pitch, -1.45, 1.45); m.talk = w.talk ? 1 : 0; if (w.far) m.far = clamp(w.far, .6, 2.8); m.clutch = clamp(w.clutch || 0, 0, 1); m.auto = !!w.auto }

  // What lies in the cabin stays in the cabin, however hard the camper is shaken: a thing can leave only by hand, through the open door or where the rear wall is missing
  function keepIn() {
    const p = van.body.translation(), q = van.body.rotation(), lv = van.body.linvel(), av = van.body.angvel()
    for (const m of people) {
      if (!m.used || m.seat || m.grab) continue; const c = m.body.translation(); if (m.down <= 0 && !m.out) { m.cabin = van.inside(c); continue } if (!m.cabin) continue; const l = back(q, sub(c, p)); if (van.open && l.x > .8 && Math.abs(l.z - DOOR.z) < .6 || van.lost[1] && l.z > 2.5) { if (l.x > 1.3 || l.z > 3.2) m.cabin = false; continue }
      const k = { x: clamp(l.x, -.95, .95), y: clamp(l.y, .15, 1.9), z: clamp(l.z, -2.75, 2.8) }; if (len(sub(l, k)) > .1) { const v = m.body.linvel(); m.body.setTranslation(add(p, rot(q, k)), true); m.body.setLinvel(add(lv, scale(sub(v, lv), -.2)), true) }
    }
    for (const t of things) {
      if (t.gone || t.laid || t.kind.heavy || t.kind.along) continue; const b = t.body, l = back(q, sub(b.translation(), p)), x = Math.abs(l.x), z = Math.abs(l.z), was = t.aboard
      if (t.by) { t.aboard = false; if (was) b.enableCcd(t.mass < 1); continue }
      if (!was) { if (x < 1.05 && z < 2.92 && l.y > -.01 && l.y < 1.98) { t.aboard = true; b.enableCcd(false) } else continue }
      const door = van.open && Math.abs(l.z - DOOR.z) < .5 && l.x > .9, rear = van.lost[1] && l.z > 2.8, top = van.hatch && l.y > 1.8 && Math.abs(l.x - HATCH.x) < HATCH.half && Math.abs(l.z - HATCH.z) < HATCH.half, r = Math.min(t.rad, .1); if (door ? l.x > 1.2 : rear ? l.z > 3.15 : top ? l.y > 2.2 : false) { t.aboard = false; b.enableCcd(t.mass < 1); continue }
      const c = { x: clamp(l.x, -1.065 + r, door ? 9 : 1.065 - r), y: clamp(l.y, .012, top ? 9 : 1.985), z: clamp(l.z, -2.935 + r, rear ? 9 : 2.935 - r) }, d = sub(l, c), far = len(d), at = add(p, rot(q, c)), own = van.vel ? van.vel(at) : add(lv, { x: av.y * (at.z - p.z) - av.z * (at.y - p.y), y: av.z * (at.x - p.x) - av.x * (at.z - p.z), z: av.x * (at.y - p.y) - av.y * (at.x - p.x) }), v = sub(b.linvel(), own), speed = len(v)
      if (far > .012) { b.setTranslation(at, true); const k = Math.min(1, 3 / (speed || 1)); b.setLinvel(add(own, scale(v, -.25 * k)), true) } else if (speed > 14) b.setLinvel(add(own, scale(v, 4 / speed)), true); const w = b.angvel(), wl = len(w); if (wl > 24) b.setAngvel(scale(w, 12 / wl), true)
    }
  }

  s.step = () => {
    s.time += DT; if (!s.done) s.clock += DT; const driver = people.find(m => m.used && m.seat === SEATS[0]); if (s.crank > 0) { if (s.starter !== driver) s.crank = 0; else if ((s.crank -= DT) <= 0) { s.crank = 0; if (van.engine > .02 && van.fuel > 0 && van.wet < .5) van.ignite(); else say('nostart') } } const blocked = people.some(m => { if (!m.used || m.seat || van.latch) return false; const c = van.local(m.body.translation()); return c.x > .75 && c.x < 1.5 && Math.abs(c.z - DOOR.z) < .55 && c.y < 1.7 && c.y > -.4 }); van.step(DT, driver ? { steer: driver.x, gas: -driver.y, driver: true, clutch: driver.clutch, auto: driver.auto, blocked } : { steer: 0, gas: 0, blocked }); if (!driver) van.horn = false
    for (const m of people) if (m.used) { walk(m, DT); carry(m, DT) } winch.step(DT); works.step(DT); beasts.step(DT)
    // A patty on the lit stove fries
    if (van.stove) for (const t of things) if (t.type === 'meat' && !t.gone) { const c = van.local(t.body.translation()), was = t.cook; if (Math.abs(c.x - STOVE.x) < .27 && Math.abs(c.z - STOVE.z) < .29 && c.y > .84 && c.y < 1.25) { t.cook += DT; if (was <= COOKED && t.cook > COOKED) say('cooked', t.i) } }
    // The log is wood: it swims. Whatever falls out of the world comes back
    for (const t of things) { if (t.gone || t.laid) continue; const b = t.body, p = b.translation(); if (p.y < W.WATER - .1 && !van.inside(p)) { const v = b.linvel(), f = W.flow(p.x, p.z), k = Math.min(1, DT * 3), light = t.type === 'hammer' || t.type === 'scrap' ? .3 : 1.25; b.applyImpulse({ x: (f.x - v.x) * k * t.mass, y: (9.81 * light * clamp(W.WATER - p.y, 0, .5) / .5 * DT - v.y * k) * t.mass, z: (f.z - v.z) * k * t.mass }, true) } if (t.kind.along && !t.by && p.y < (t.d.road === 'span' ? 40 : 14) && Math.hypot(p.x - (t.d.road === 'span' ? W.SPAN : W.BRIDGE).r.x, p.z - (t.d.road === 'span' ? W.SPAN : W.BRIDGE).r.z) < 60) { t.back += DT; if (t.back > 2.5) { t.back = 0; put(t); say('pile') } } if (p.y < W.height(p.x, p.z) - 1.5) { b.setTranslation({ x: p.x, y: W.height(p.x, p.z) + .5, z: p.z }, true); b.setLinvel(ZERO, true) } }
    world.step(); van.settle(); keepIn()
    // People who are out: a friend helps, or after a while one wakes up in the van
    for (const m of people) if (m.used) { const p = m.body.translation(); if (m.out > (people.filter(o => o.used).length > 1 ? 25 : 5)) { home(m); say('home', m.i) } if (!m.seat && !m.out && !van.inside(p) && W.WATER - p.y > 3) { home(m); say('home', m.i) } if (m.hp < 1 - m.wound && !m.out && !m.poison) m.hp = Math.min(1 - m.wound, m.hp + DT * .012) }
    // How far, and is it over
    const p = van.body.translation(), a = W.along(p.x, p.z), up = rot(van.body.rotation(), UP).y; if (a >= 0 && a > s.along && a < s.along + 25) s.along = a
    const next = W.STOPS[s.stop + 1]; if (next && s.along >= next.s - (s.stop + 1 === W.STOPS.length - 1 ? 3 : 0) && van.floor > 1 && up > .7) { s.stop++; say('stop', s.stop); if (s.stop === W.STOPS.length - 1) { s.done = s.clock; say('done') } }
    s.tip = up < .35 ? s.tip + DT : 0; s.lost = p.y < W.WATER - .9 && van.deep > 2.1 ? s.lost + DT : 0; if (p.y < -20) toStop(s.stop)
  }

  s.fill = F => {
    const b = van.body, p = b.translation(), q = b.rotation(), set = (o, ...a) => { for (let i = 0; i < a.length; i++) F[o + i] = a[i] }
    set(0, s.time * 1000, p.x, p.y, p.z, q.x, q.y, q.z, q.w, van.speed, van.rpm, van.steer, van.gas, (van.on ? FLAG.on : 0) | (van.hand ? FLAG.brake : 0) | (van.lights && !van.dark ? FLAG.lights : 0) | (van.horn ? FLAG.horn : 0) | (van.brake > .1 ? FLAG.braking : 0) | (van.back ? FLAG.back : 0) | (van.open ? FLAG.door : 0) | (s.tip > 2.5 || s.lost > 2 ? FLAG.lost : 0))
    van.wheels.forEach((w, i) => { F[V.drop + i] = w.y; F[V.spin + i] = w.turn % (Math.PI * 200); F[V.slip + i] = w.slip * (w.ground + 1) })
    winch.list.forEach((w, i) => { const h = winch.place(w); set(V.winch + i * WINCH, w.state, h.x, h.y, h.z, w.len, w.pull / 40000, w.motor, w.who ? w.who.i : w.to?.man ? 10 + w.to.man.i : -1) })
    set(V.body, van.hp, van.engine, ...van.tyres, van.fuel, s.stop, s.along); F[V.gear] = van.gear; F[V.clutch] = van.clutch; F[V.heat] = van.heat; F[V.broke] = (van.lost[0] ? 1 : 0) | (van.lost[1] ? 2 : 0) | (van.dark ? 4 : 0); F[V.tape] = s.tape || 0; F[V.crank] = s.crank > 0 ? 1 : 0; F[V.leaf] = van.leaf / 1.9; F[V.lid] = van.lid; F[V.small] = (van.wipe ? SMALL.wipe : 0) | (van.lamp ? SMALL.lamp : 0) | (van.stove ? SMALL.stove : 0); F[V.grime] = van.grime; F[V.done] = s.done; F[V.clock] = s.clock; F[V.wet] = van.deep || 0
    for (const m of people) { const o = manAt(m.i); F[o] = m.used ? 1 : 0; if (!m.used) continue; const c = m.seat ? van.at({ x: m.seat.x, y: .92, z: m.seat.z }) : m.body.translation()
      set(o + 1, c.x, c.y, c.z, m.yaw, m.pitch, (m.ground ? BIT.ground : 0) | (m.down > 0 ? BIT.down : 0) | (m.on === b ? BIT.van : 0) | (m.out ? BIT.out : 0) | (m.wet ? BIT.wet : 0), m.seat ? SEATS.indexOf(m.seat) : -1, m.speed, m.item ? m.item.i : -1, m.hp, m.emote, m.far, m.pace % 1000, m.hook ? m.hook.i : -1, m.look, m.down, m.talk, m.wound, (m.poison > 0 ? 1 : 0) | (m.drunk > 0 ? 2 : 0) | (m.smoke > 0 ? 4 : 0) | (m.grab ? 8 : 0) | (m.haul ? 16 : 0)) }
    for (const t of things) { const o = thingAt(t.i); F[o] = t.gone ? 0 : t.laid ? 2 : t.cook > COOKED ? 3 : 1; const c = t.body.translation(), r = t.body.rotation(); set(o + 1, c.x, c.y, c.z, r.x, r.y, r.z, r.w) }
    works.fill(F); beasts.fill(F, beastAt(0)); return F
  }
  return s
}
