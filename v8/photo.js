// The picture at the end of the road: everybody in a row before the camper, with the lighthouse behind. Every phone takes its own.
import * as W from './world.js'
import { V, M, BIT, PEOPLE, manAt, SIZE } from './kinds.js'

const POSE = [1, 3, 0, 1], WIDE = 1600, HIGH = 900, two = n => String(Math.floor(n)).padStart(2, '0')
export const span = s => s >= 3600 ? `${Math.floor(s / 3600)} год ${Math.floor(s / 60) % 60} хв` : `${Math.floor(s / 60)} хв ${two(s % 60)} с`
export function takePhoto({ F, view, stage, land, me, clock }) {
  const P = new Float32Array(SIZE); P.set(F); const s = 2 * (F[4] * F[6] + F[7] * F[5]), c = 1 - 2 * (F[4] * F[4] + F[5] * F[5]), l = Math.hypot(s, c) || 1, bx = s / l, bz = c / l, at = (x, z) => ({ x: F[1] + bz * x + bx * z, z: F[3] - bx * x + bz * z }), who = []; for (let i = 0; i < PEOPLE; i++) if (F[manAt(i)]) who.push(i)
  // Where to stand: the first corner with nothing in the way
  const clear = (cam, mid) => { for (let k = 0; k <= 10; k++) { const x = cam.x + (mid.x - cam.x) * k / 10, z = cam.z + (mid.z - cam.z) * k / 10; if (W.TREES.some(t => Math.hypot(t.x - x, t.z - z) < t.r + (t.look < 2 && !t.kind ? t.h * .22 : 1.1))) return false } return Math.abs(W.height(cam.x, cam.z) - W.height(mid.x, mid.z)) < 1.6 }
  const ways = [[3.4, -1, 7.1, -4], [3.4, .8, 7.1, 3.8], [-3.4, -1, -7.1, -4], [-3.4, .8, -7.1, 3.8], [.6, -5.4, 2.3, -9.4]].map(([a, b, c, d]) => ({ mid: at(a, b), cam: at(c, d) })), L = W.SITES.light
  // Best of all with the lighthouse over their shoulders, if the camper does not stand in between
  const sights = [-1, 1].map(k => { const mid = at(k * 3, 1.2), a = Math.atan2(L.x - mid.x, L.z - mid.z) + k * .24, cam = { x: mid.x - Math.sin(a) * 7, z: mid.z - Math.cos(a) * 7 }, side = ((cam.x - F[1]) * bz - (cam.z - F[3]) * bx) * k; return { mid, cam, ok: side > 2, sea: 1 } }).filter(w => w.ok && Math.hypot(L.x - F[1], L.z - F[3]) < 70), way = [...sights, ...ways].find(w => clear(w.cam, w.mid)) || ways[0], { mid, cam } = way
  const dx = mid.x - cam.x, dz = mid.z - cam.z, d = Math.hypot(dx, dz), rx = -dz / d, rz = dx / d, yaw = Math.atan2(dx, dz)
  who.forEach((i, k) => { const o = manAt(i), a = (k - (who.length - 1) / 2) * 1.02, x = mid.x + rx * a, z = mid.z + rz * a; Object.assign(P, { [o + 1]: x, [o + 2]: W.height(x, z) + .92, [o + 3]: z, [o + 4]: yaw + (a > 0 ? .12 : -.12), [o + 5]: 0, [o + M.flags]: BIT.ground, [o + M.seat]: -1, [o + M.speed]: 0, [o + M.item]: -1, [o + M.hook]: -1, [o + M.emote]: POSE[k], [o + M.state]: 0 }) })
  for (let k = 0; k < 6; k++) view.draw(P, -1, me, .12, clock + k * .1)
  const e = stage.eye, y = Math.max(W.height(cam.x, cam.z) + 1.25, W.height(mid.x, mid.z) + 1.05), wide = who.length > 2 ? 1.12 : 1; stage.r.setPixelRatio(1); stage.r.setSize(WIDE, HIGH, false); e.fov = 46 * wide; e.aspect = WIDE / HIGH; e.updateProjectionMatrix(); e.position.set(cam.x, y, cam.z); e.lookAt(mid.x - bz * .2, W.height(mid.x, mid.z) + (way.sea ? 1.95 : 1.42), mid.z + bx * .2); e.updateMatrixWorld(true)
  for (let k = 0; k < 3; k++) land.step(e, clock); view.flash(e.position, 1); stage.draw(); const out = document.createElement('canvas'); out.width = WIDE + 80; out.height = HIGH + 190; const g = out.getContext('2d'); g.fillStyle = '#f7f1e3'; g.fillRect(0, 0, out.width, out.height); g.drawImage(stage.r.domElement, 40, 40, WIDE, HIGH); view.flash(e.position, 0); stage.fit()
  return { out, g, who }
}
export function caption({ out, g }, names, sec) {
  const y = HIGH + 40, d = new Date(); g.fillStyle = '#2b1d13'; g.textBaseline = 'alphabetic'; g.font = '700 76px Fira, "Fira Sans Extra Condensed", sans-serif'; g.textAlign = 'left'; g.fillText('Ще один поворот', 46, y + 82); g.font = '500 40px Fira, "Fira Sans Extra Condensed", sans-serif'; g.fillStyle = '#6b5642'; g.fillText(names, 48, y + 130)
  g.textAlign = 'right'; g.fillText(`${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}`, out.width - 46, y + 130); g.fillStyle = '#c25a2a'; g.font = '700 60px Fira, "Fira Sans Extra Condensed", sans-serif'; g.fillText('Дорога за ' + span(sec), out.width - 46, y + 78); return out
}
