// The camper: a heavy box on four soft springs. It climbs what its rear wheels can hold, tips over, wades and wears out.
import * as W from './world.js'
import { add, sub, scale, dot, cross, unit, len, rot, back, UP, ONE } from './vec.js'
import { BIG, WIDE, WHEELS, RADIUS, SPRING, BOXES, DOOR, HATCH, HOOKS } from './kinds.js'

const { clamp, mix } = W, G = 9.81, MASS = 2400, LOAD = MASS / 4, STIFF = 27000, KT = 52000, CT = 2 * .7 * Math.sqrt(KT * LOAD)
// The gearbox: how fast the camper goes in each gear at full revs, and how hard the engine pushes in it. 0 is neutral, -1 reverse
export const GEARS = { '-1': [3.1, 13000], 0: [1, 0], 1: [3.3, 13500], 2: [5.8, 8200], 3: [9, 5400], 4: [12.5, 3900], 5: [17, 2900] }
const IDLE = 850, FULL = 4600, curve = r => clamp(.55 + r / 2600 * .45, 0, 1) * (1 - clamp((r - 3800) / 1300, 0, 1))
const LONG_ = SPRING.long * BIG, TALL = .34                                                          // from where above the axle a wheel is felt downwards

export function createVan({ R, world, group, say }) {
  const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setLinearDamping(.02).setAngularDamping(.25).setCanSleep(false))                                 // no continuous collision: it holds the camper back a moment, and everything inside flies out through the walls
  body.setAdditionalMassProperties(MASS, { x: 0, y: .34 * BIG, z: .05 }, { x: 9200, y: 9700, z: 2500 }, ONE, true)
  const put = b => world.createCollider(R.ColliderDesc.cuboid(b[0] * BIG, b[1] * BIG, b[2] * BIG).setTranslation(b[3] * BIG, b[4] * BIG, b[5] * BIG).setDensity(0).setFriction(.35).setCollisionGroups(group.van), body)
  const boxes = BOXES.map(put), door = put([.04, .95, .4, 1.1, .95, DOOR.z]), lid = put([HATCH.half, .05, HATCH.half, HATCH.x, 2.03, HATCH.z]), ramp = step(), ball = new R.Ball(RADIUS * BIG), at = p => add(body.translation(), rot(body.rotation(), p), BIG)
  // A slope that only feet can feel: from the ground over the step into the open door
  function step() { const a = Math.atan2(1.02, 1.3), c = world.createCollider(R.ColliderDesc.cuboid(.86 * BIG, .03, .42 * BIG).setTranslation((1.06 + Math.cos(a) * .86) * BIG - Math.sin(a) * .03, -Math.sin(a) * .86 * BIG - Math.cos(a) * .03, DOOR.z * BIG).setRotation({ x: 0, y: 0, z: Math.sin(-a / 2), w: Math.cos(a / 2) }).setDensity(0).setCollisionGroups(group.ramp), body); c.setEnabled(false); return c }
  const wheels = WHEELS.map(([x, z], i) => ({ i, x, z, y: SPRING.top - .3, comp: 0, sx: 0, sz: 0, spin: 0, turn: 0, slip: 0, ground: 1, on: false, front: i < 2 }))
  const v = { body, wheels, door, open: false, leaf: 0, leafV: 0, latch: true, pushT: 0, wantLeaf: 0, hold: 0, hatch: false, lid: 0, wipe: false, lamp: false, stove: false, grime: 0, lug: 0, haul: 0, tug: W.vec0,  steer: 0, gas: 0, brake: 0, hand: true, on: false, lights: false, horn: false, rpm: 0, turns: 0, gear: 0, clutch: 0, heat: 0, broke: 0, push: 0, bite: 0, speed: 0, hp: 1, engine: 1, tyres: [1, 1, 1, 1], fuel: 1, wet: 0, idle: 0, back: false, after: null, at, boxes, lost: [false, false], dark: false }

  v.place = (p, q) => { body.setTranslation(p, true); body.setRotation(q, true); body.setLinvel(W.vec0, true); body.setAngvel(W.vec0, true); v.steer = 0; v.after = v.was = null; v.tug = W.vec0; v.grime = 0; v.wet = 0; for (const w of wheels) { w.sx = w.sz = w.spin = 0 } }
  // Parts that come off: 0 the door, 1 the rear wall. shed: off it flies, restore: screwed on again
  const parts = [door, boxes[9]]
  v.shed = i => { if (v.lost[i]) return; v.lost[i] = true; parts[i].setEnabled(false); if (!i) { v.open = true; ramp.setEnabled(true) } say('shed', i); v.onShed?.(i) }
  v.restore = i => { v.lost[i] = false; parts[i].setEnabled(true); if (!i) v.slam() }
  // The door hangs on real hinges, and they are stiff: wherever it was left, there it stays, on any slope and at any speed; it only trembles. A hand or a shoulder turns it, and only a hand shuts it
  const HX = DOOR.x - .02, HZ = DOOR.z - DOOR.half, LONG = DOOR.half * 2, THICK = .03
  v.setDoor = open => { if (v.lost[0] || open === (v.leaf > .4) && !v.pushT) return; if (open && v.latch) { v.latch = false; say('door', 1) } v.wantLeaf = open ? WIDE : 0; v.pushT = 1.4 }
  v.slam = () => { v.leaf = v.leafV = v.pushT = v.hold = 0; v.latch = true; if (!v.lost[0]) { v.open = false; hang() } }
  let hung = 0; const hang = () => { hung = v.leaf; const s = Math.sin(v.leaf), k = Math.cos(v.leaf); door.setTranslationWrtParent({ x: (HX + s * LONG / 2) * BIG, y: .95 * BIG, z: (HZ + k * LONG / 2) * BIG }); door.setRotationWrtParent({ x: 0, y: Math.sin(v.leaf / 2), z: 0, w: Math.cos(v.leaf / 2) }); ramp.setEnabled(v.open) }
  function hinge(dt, q) {
    if (v.lost[0] || v.latch) return; const g = back(q, sub({ x: 0, y: -G, z: 0 }, v.tug)), pull = clamp(g.x * Math.cos(v.leaf) - g.z * Math.sin(v.leaf), -9, 9)
    if (v.pushT > 0) { v.pushT -= dt; v.leafV += (clamp((v.wantLeaf - v.leaf) * 7, -4.4, 4.4) - v.leafV) * Math.min(1, dt * 14); v.hold = v.leaf; if (Math.abs(v.wantLeaf - v.leaf) < .02) v.pushT = 0 } else v.leafV += (pull * .5 - (v.leaf - v.hold) * 90 - v.leafV * 9) * dt
    v.leaf += v.leafV * dt; if (v.leaf > WIDE) { if (v.leafV > 2.5) say('bang', 1); v.leaf = WIDE; v.leafV *= -.25; v.hold = Math.min(v.hold, WIDE) }
    if (v.leaf < .02) { if (v.pushT > 0 && !v.wantLeaf) { v.leaf = v.leafV = v.pushT = v.hold = 0; v.latch = true; say('door', 0) } else { v.leaf = .02; v.leafV = Math.max(0, v.leafV) } }
    const open = v.leaf > .55, turned = open !== v.open; v.open = open; if (turned || Math.abs(v.leaf - hung) > .004 || v.latch) hang()
  }
  // Somebody stands at the door: c, a circle of radius r on the floor of the camper, in its own metres, and how high the head is. The leaf gives way as far as its hinges let it, then it stops them
  v.lean = (c, r, tall, dt) => {
    if (v.lost[0] || c.y > 1.85 || c.y + tall < .02) return null; const s = Math.sin(v.leaf), k = Math.cos(v.leaf), dx = c.x - HX, dz = c.z - HZ, along = clamp(dx * s + dz * k, 0, LONG); let nx = dx - s * along, nz = dz - k * along, d = Math.hypot(nx, nz), deep = r + THICK - d; if (deep <= 0) return null
    const out = dx * k - dz * s < 0 ? -1 : 1; if (d < 1e-4) { nx = k * out; nz = -s * out } else { nx /= d; nz /= d }
    if (!v.latch && along > .12) { const was = v.leaf; v.leaf = clamp(v.leaf + clamp(-out * deep / along, -2.6 * dt, 2.6 * dt), .02, WIDE); v.hold = v.leaf; v.leafV = 0; v.pushT = 0; deep -= Math.abs(v.leaf - was) * along; const open = v.leaf > .55; if (open !== v.open || v.leaf !== was) { v.open = open; hang() } }
    if (deep > 0) { c.x += nx * deep; c.z += nz * deep } return { x: nx, z: nz }
  }
  v.setHatch = open => { if (v.hatch === open) return; v.hatch = open; lid.setEnabled(!open); say('hatch', open ? 1 : 0) }
  // How fast the point p of the world moves with the van
  v.drift = p => { const a = body.angvel(), r = sub(p, body.worldCom()); return add(body.linvel(), cross(a, r)) }
  // The solver splits a step into four and lets gravity in bit by bit, so after a step the body claims to fall by this much even when it stands still.
  // The tyres must not believe it, and all four must feel the same moment: otherwise they pull against each other and the parked camper crawls away
  const REST = { x: 0, y: G * .375 / 60, z: 0 }
  v.inside = p => { const m = v.local(p); return Math.abs(m.x) < 1.1 && Math.abs(m.z) < 2.98 && m.y > -.1 && m.y < 2.05 }; v.local = p => scale(back(body.rotation(), sub(p, body.translation())), 1 / BIG)

  // ---- The key and the gear lever
  v.ignite = () => { if (v.auto) v.gear = 0; v.on = true; v.lug = 0; v.turns = 1300; say('start') }
  v.shift = n => { n = clamp(Math.round(+n || 0), -1, 5); if (n === v.gear) return; if (n && v.clutch < .45 && !v.auto) return say('grind'); v.gear = n; v.held = 0; say('gear', n) }
  // Engine, clutch, wheels. Gives the force on both rear wheels together
  function motor(dt, gas, speed, alive) {
    if (v.auto) {                                                         // somebody who does not want to shift: the camper does it by itself
      v.held = (v.held || 0) + dt; const want = gas < 0 ? -1 : gas > 0 && v.gear < 1 ? 1 : v.gear > 0 && v.held > .8 ? v.turns > 3500 && v.gear < 5 && gas > .2 ? v.gear + 1 : v.turns < 1500 && v.gear > 1 ? v.gear - 1 : v.gear : v.gear; if (want !== v.gear) { v.gear = want; v.held = 0 } gas = Math.abs(gas)
      const [t] = GEARS[v.gear], w = Math.abs(speed) / t * FULL; v.clutch = v.held < .25 && v.gear > 1 ? 1 : !gas && w < 900 ? 1 : w < 1300 ? .45 - .3 * gas : 0
    }
    const [t, force] = GEARS[v.gear], drive = speed * (v.gear < 0 ? -1 : 1) / t * FULL
    // The driver's own foot is a good one: it lets the clutch slip in the low gears and presses it when the camper rolls out. Only pulling away in a high gear is too much
    if (!v.auto && alive && v.gear) { const low = v.gear < 3, need = gas < .05 ? drive < 950 ? 1 : 0 : low && drive < 1300 ? clamp(.5 - .32 * gas, 0, 1) : 0; v.clutch = Math.max(v.clutch, need) } const hold = v.gear ? (1 - v.clutch) ** 1.5 : 0
    if (!alive) { v.turns = Math.max(0, v.turns - 3000 * dt); return v.gear ? clamp(-drive / 300, -1, 1) * hold * force * .32 * Math.sign(v.gear) : 0 }
    const slip = clamp((v.turns - drive) / 380, -1, 1) * hold * 1.35, own = Math.max(0, gas) * curve(v.turns) * (.5 + .5 * smoothstep(v.engine)) + clamp((IDLE + 60 - v.turns) / 260, 0, 1) * .34 - .13 - clamp(v.turns / FULL, 0, 1.2) * .24 * (1 - gas)
    v.turns = clamp(v.turns + (own - slip) * 5200 * dt, 0, 5600); if (v.auto || v.gear < 3) { v.turns = Math.max(v.turns, 650); v.lug = 0 } else if (v.turns < 900 && hold > .3) { if (!v.lug) say('lug'); v.lug += dt; v.turns = Math.max(v.turns, 430); if (v.lug > 2.6) { v.on = false; v.lug = 0; say('stall') } } else v.lug = Math.max(0, v.lug - dt * 2)
    return slip * force * Math.sign(v.gear)
  }

  // steer −1..1 to the right, gas: above 0 the gas pedal, below 0 the brake (with the automatic: also backwards), clutch 0..1
  v.time = 0
  v.step = (dt, want) => {
    v.time += dt
    const q = body.rotation(), p = body.translation(), up = rot(q, UP), ahead = rot(q, { x: 0, y: 0, z: -1 }), vel = body.linvel(), speed = v.speed = dot(vel, ahead), fast = Math.abs(speed)
    const aim = clamp(want.steer, -1, 1) * mix(.58, .2, clamp(fast / 9, 0, 1)); v.steer += clamp(aim - v.steer, -1.7 * dt, 1.7 * dt)
    let gas = clamp(want.gas, -1, 1); v.brake = 0; if (want.driver) v.auto = !!want.auto; else if (v.auto) v.gear = 0; if (want.driver && !v.auto) v.clutch = want.clutch || 0; else if (!want.driver) v.clutch = 0
    if (v.auto) { if (gas < 0 && speed > .5) { v.brake = -gas; gas = 0 } else if (gas > 0 && speed < -.5) { v.brake = gas; gas = 0 } } else if (gas < 0) { v.brake = -gas; gas = 0 }
    if (want.driver && !gas && fast < 1.2) v.brake = Math.max(v.brake, fast < .15 ? 1 : clamp((1.2 - fast) / .5, 0, .45))                          // the foot rests on the brake, softly until the camper stands
    // Whoever steps on the gas wants to go: the handbrake lets go by itself
    v.haul = want.driver && v.hand && v.on && v.gear && gas > .3 || want.driver && v.hand && v.on && v.auto && Math.abs(gas) > .3 ? v.haul + dt : 0; if (v.haul > .45) { v.hand = false; say('lever', 1) }
    const alive = v.on && v.engine > .02 && v.fuel > 0; if (v.on && !alive) { v.on = false; say('stall') } if (!alive) gas = 0
    // Brakes that work too long get hot and then hold nothing; they cool down by themselves
    if (v.heat > .72) v.brake *= mix(1, .07, clamp((v.heat - .72) / .26, 0, 1)); const was = v.heat; v.heat = clamp(v.heat + v.brake * fast * dt * .02 - v.heat * dt / 30, 0, 1.05); if (was < .9 && v.heat >= .9) say('fade')
    v.gas = Math.abs(gas); v.back = v.gear < 0; const pull = motor(dt, gas, speed, alive)
    if (alive) v.fuel = Math.max(0, v.fuel - dt * (.00016 + Math.abs(gas) * .0005))

    let floor = 0, wetness = 0; const lin = add(body.linvel(), REST), ang = body.angvel(), com = body.worldCom()
    for (const w of wheels) {
      const top = at({ x: w.x, y: SPRING.top + (TALL - .06) / BIG, z: w.z }), far = LONG_ + TALL, hit = world.castShape(top, q, scale(up, -1), ball, 0, far, true, undefined, group.wheel, undefined, body)
      const fall = hit ? hit.time_of_impact : far, raw = far - fall, comp = w.on ? Math.min(raw, w.comp + 2.4 * dt) : raw, y = SPRING.top + (comp - .06 - LONG_) / BIG; w.y = Math.min(y, SPRING.top + .1); w.on = !!hit; w.slip *= .9     // a tyre gives way a little before the spring does
      const steer = w.front ? v.steer : 0
      if (!hit) { w.comp = 0; w.sx = w.sz = 0; w.spin += (w.front ? 0 : Math.sign(pull) * v.gas * 22 - w.spin) * dt * 2; w.turn += w.spin * dt; continue }
      const mid = add(top, up, -fall), on = hit.collider.parent(), mover = on && on.isDynamic() ? on : null
      let n = unit(sub(mid, hit.witness1)); if (!(dot(n, up) > .25)) n = up
      const c = sub(mid, scale(n, RADIUS * BIG)), arm = add(c, up, .22), rate = clamp((comp - w.comp) / dt, -4, 4); w.comp = comp; floor++
      let N = STIFF * comp + (rate > 0 ? 2500 : 3300) * rate; if (comp > .55) { N += (comp - .55) * 190000; if (rate > 1.5) { if (rate > 2.4) v.tyres[w.i] = Math.max(0, v.tyres[w.i] - (rate - 2.4) * .008); say('bump', w.i, +clamp(rate / 2.4, .2, 1).toFixed(2)) } } N = clamp(N, 0, 34000)
      const kind = mover || hit.collider !== world.ground && c.y > W.height(c.x, c.z) + .25 ? W.GROUND.dirt : W.ground(c.x, c.z), flat = v.tyres[w.i] <= 0, grip = W.GRIP[kind] * (flat ? .7 : 1); w.ground = kind
      const head = rot(q, { x: Math.sin(steer), y: 0, z: -Math.cos(steer) }), f = unit(sub(head, scale(n, dot(head, n)))), side = cross(f, n)
      const own = add(lin, cross(ang, sub(c, com))), vp = mover ? sub(own, add(mover.velocityAtPoint(c), REST)) : own, vl = dot(vp, f), vs = dot(vp, side), most = grip * N
      // Rubber: it holds like a spring until it slides
      w.sx = (w.sx + vs * dt) * Math.exp(-Math.abs(vl) * dt / .35); let fx = -(KT * w.sx + CT * vs), fl
      const lock = Math.max(v.hand ? 1 : 0, v.brake)
      if (lock > .02) { const wind = most * lock / KT; w.sz = clamp(w.sz + vl * dt, -wind, wind); fl = clamp(-(KT * w.sz + CT * vl), -most * lock, most * lock); w.spin = Math.abs(vl) < .3 || v.hand ? 0 : vl / RADIUS / BIG * .6 }
      else {
        w.sz *= .8; const drag = (kind === 2 ? .05 : .025) * (flat ? 3 : 1) + .012 * Math.abs(vl); fl = -clamp(vl * 900, -drag * N, drag * N); if (!w.front) fl += pull / 2
        const over = Math.abs(fl) - most; if (over > 0 && !w.front) { fl *= .88 * most / Math.abs(fl); w.slip = Math.min(1, w.slip + over / 9000 + .12) } w.spin = vl / RADIUS / BIG + (w.slip > .15 ? Math.sign(pull) * w.slip * 26 : 0)
      }
      const all = Math.hypot(fx, fl); if (all > most) { const k = most / all; fx *= k; fl *= k; w.sx *= k; w.sz *= k } if (kind === 3) fl -= clamp(vl * 1500, -.27 * N, .27 * N)          // mud ploughs up before the wheel, whatever the grip
      body.applyImpulseAtPoint(scale(n, N * dt), c, true); body.applyImpulseAtPoint(add(scale(f, fl * dt), side, fx * dt), arm, true)
      if (mover) mover.applyImpulseAtPoint(add(add(scale(n, -N * dt), f, -fl * dt), side, -fx * dt), c, true); w.turn += w.spin * dt
      // Water lifts, and the river takes along
      const deep = W.WATER - c.y; if (deep > .2) { wetness = Math.max(wetness, deep); const lift = clamp(deep - .45, 0, 1.6) * 5200; body.applyImpulseAtPoint({ x: 0, y: lift * dt, z: 0 }, mid, true); const flow = W.flow(c.x, c.z), k = clamp(deep, 0, 1.2) * 520; const a = v.drift(mid); body.applyImpulseAtPoint({ x: (flow.x - a.x) * k * dt, y: -a.y * k * dt, z: (flow.z - a.z) * k * dt }, mid, true) }
    }
    v.floor = floor
    // The engine drinks water when the river is higher than the bumper
    const nose = at({ x: 0, y: .2, z: -2.9 }); if (W.WATER > nose.y) { v.wet += dt; if (v.on && v.wet > 4) { v.on = false; v.engine = Math.max(.05, v.engine - .06); say('drown') } } else v.wet = Math.max(0, v.wet - dt)
    v.deep = wetness
    v.rpm = alive ? clamp(v.turns / FULL + Math.max(wheels[2].slip, wheels[3].slip) * .25, 0, 1.15) : 0

    // The windscreen: mud and splashes stick to it, the wipers push them aside
    let mud = 0; for (const w of wheels) if (w.on && w.ground === 3) mud += fast * .035; v.grime = clamp(v.grime + (mud + fast * .0011 + (wetness > .3 && fast > 1 ? .12 : 0)) * dt - (v.wipe ? v.grime * 2.2 + .02 : 0) * dt, 0, 1)
    if (v.after) { const k = Math.min(1, dt * 9), n = sub(vel, v.was || vel); v.tug = add(scale(v.tug, 1 - k), n, k / dt) } v.was = { x: vel.x, y: vel.y, z: vel.z }; hinge(dt, q); v.lid += clamp((v.hatch ? 1 : 0) - v.lid, -2.6 * dt, 2.6 * dt)
    v.after = body.linvel()
  }
  // Called after the physics: if the speed has changed more than springs can do, that was a blow
  v.settle = () => { const now = body.linvel(); if (v.after) { const jolt = len(sub(now, v.after)); if (jolt > 1.9) v.hurt((jolt - 1.6) * .026, jolt) } }
  // Wear is slow, and parts come off one at a time, after a really hard blow
  v.hurt = (k, jolt) => {
    v.hp = Math.max(0, v.hp - k); if (jolt > 3.4 || v.hp < .15) v.engine = Math.max(0, v.engine - k * .45); say('crash', +clamp(jolt / 5, .1, 1).toFixed(2)); v.calm = v.calm || 0
    if (jolt > 2.7 && v.time > v.calm) { if (v.hp < .5 && !v.lost[0]) { v.shed(0); v.calm = v.time + 60 } else if (v.hp < .22 && !v.lost[1]) { v.shed(1); v.calm = v.time + 60 } } if (jolt > 3.8 && !v.dark && Math.random() < .3) { v.dark = true; say('dark') }
  }
  v.hook = i => at(HOOKS[i])
  return v
}
const smoothstep = x => { const t = clamp(x / .6, 0, 1); return t * t * (3 - 2 * t) }
