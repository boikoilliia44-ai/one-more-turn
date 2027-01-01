// Puts everything together: the menu, the game of one's own or of a friend, sixty steps a second, and the settings that are kept.
import * as W from './world.js'
import RAPIER from './lib/rapier.js'
import { createSim, DT } from './sim.js'
import { V, M, BIT, SIZE, N, HEAD, MAN, PEOPLE, NB, manAt, thingAt, beastAt, THINGS, TYPES } from './kinds.js'
import { createStage } from './stage.js'
import { createLand, skins, setTime, hourAt } from './land.js'
import { createView } from './view.js'
import { createTouch } from './touch.js'
import { createCoach } from './coach.js'
import { createSound } from './sound.js'
import { LOOKS, ROWS, TOPLOOK, rowsOf, codeOf } from './folkmodels.js'
import * as Net from './net.js'
import { takePhoto, caption } from './photo.js'

const $ = id => document.getElementById(id), { clamp } = W, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), show = (id, on) => $(id).classList.toggle('hide', !on)
const kept = Object.assign({ speed: 1, steer: 'wheel', auto: false, sound: true, music: .7, gloss: 'auto', name: '', look: 0, known: '' }, (() => { try { return JSON.parse(localStorage.getItem('turn') || '{}') } catch { return {} } })())
const keep = (k, v) => { kept[k] = v; try { localStorage.setItem('turn', JSON.stringify(kept)) } catch {} }, pause = ms => new Promise(r => setTimeout(r, ms))
const phone = matchMedia('(pointer:coarse)').matches, says = t => { $('stage').textContent = t }

let sim, stage, land, view, touch, coach, sound, net = null, mode = 'menu', A = new Float32Array(SIZE), B = new Float32Array(SIZE), acc = 0, last = 0, turned = null, clock = 0, guests = new Map(), box = [], pack = Net.packer(), sentAt = 0, code = ''
const F = new Float32Array(SIZE), me = { yaw: 0, pitch: 0, x: 0, y: 0, far: 1.2, clutch: 0, auto: false }
const cx = { F, mine: 0, me, kept, keep, touch: phone, play: false, names: [], friends: false, act, pause: openPause }

// ---- What a player does goes to the rules: here, or over there
function act(name, ...a) { if (mode === 'guest') net?.send(0, Net.ACT, Net.json([name, a])); else if (mode === 'host') { sim.input(0, me); sim.act(0, name, a) } }
function heard(name, a) { if (mode !== 'guest') box.push([name, a]); if (mode !== 'menu') happen(name, a) }

// ---- What has happened: words, a jolt, dust
const says2 = { stall: 'Двигун заглох', nostart: 'Не заводиться', lug: 'Зависока передача. Перемкни нижче', cooked: 'Котлета засмажилась', drown: 'Двигун наковтався води', fade: 'Гальма перегрілися й не тримають!', pile: 'Дошку принесло назад до моста', grind: 'Вижми зчеплення' }
function happen(n, a) {
  const mine = a[0] === cx.mine, name = i => cx.names[i] || (i === cx.mine ? 'Ти' : 'Друг'); sound?.play(n, a, F, cx.mine); if (says2[n]) touch.say(says2[n])
  if (n === 'crash') { view.shake(.35 + a[0]); view.fx.burst(F[1], F[2], F[3], 6 + a[0] * 14, { r: .8, g: .72, b: .6 }) } if (n === 'bump') view.shake(a[1] * .3); if (n === 'ouch' && mine) { touch.hurt(); view.shake(.5) }
  if (n === 'stop') touch.stop(W.STOPS[a[0]].name, a[0] === W.STOPS.length - 1 ? 'Доїхали!' : 'Чекпоїнт'); if (n === 'back') touch.stop(W.STOPS[a[0]].name, 'Ще одна спроба')
  if (n === 'out') touch.say(mine ? 'Ти знепритомнів' : name(a[0]) + ' лежить непритомно'); if (n === 'revive') touch.say(mine ? 'Тебе підняли' : name(a[0]) + ' знову на ногах'); if (n === 'full' && mine) touch.say('Ти й так цілий')
  if (n === 'eat' && a[1] !== 'beer') touch.say(mine ? 'Полегшало' : name(a[0]) + ' підживився'); if (n === 'mend' && mine) touch.say('Кузов залатано'); if (n === 'oil' && mine) touch.say('Двигун задоволений'); if (n === 'pour' && mine) touch.say('Повний бак'); if (n === 'wheel' && mine) touch.say('Колесо на місці')
  if (n === 'eat' && a[1] === 'beer') touch.say(mine ? 'Добре пішло' : name(a[0]) + ' п’є пиво'); if (n === 'smoke' && mine) touch.say('Перекур')
  if (n === 'shed') { touch.say(a[0] ? 'Задня стінка відпала!' : 'Двері відпали!', 3.5); view.shake(.6) } if (n === 'dark') touch.say('Фари розбились'); if (n === 'fixed' && mine) touch.say(['Двері на місці', 'Стінка на місці', 'Фари знову світять'][a[1]])
  if (n === 'howl' && view.zoo[a[0]]) view.zoo[a[0]].m2.howl = 2; if (n === 'smash') view.shake(.8); if (n === 'swipe' && a[1]) view.shake(.4); const me2 = a[1] === cx.mine; if (n === 'grab') { touch.say(me2 ? 'Орел схопив тебе!' : name(a[1]) + ' полетів з орлом!', 3); if (me2) view.shake(.8) } if (n === 'fangs') touch.say(me2 ? 'Тебе вкусила змія' : name(a[1]) + ' отруєний', 3); if (n === 'bite2' && me2) view.shake(.5); if (n === 'munch') touch.say('Ведмідь їсть котлету')
  if (mode === 'host') { if (n === 'stop') { keep('trip', sim.clock); keep('stop', a[0] === W.STOPS.length - 1 ? 0 : a[0]) } if (n === 'again') keep('stop', 0) } if (n === 'resume') touch.stop(W.STOPS[a[0]].name, 'Їдемо далі')
  if (n === 'rumble') { touch.say('Каменепад!', 3); view.shake(.5) } if (n === 'gate' && !a[0] && F[V.lift] > .9) touch.say('Брама відкрита'); if (n === 'raft') touch.say(a[0] ? 'Пором рушив' : 'Причалили')
  if (n === 'done') setTimeout(picture, 2600)
  if (n === 'names') cx.names = a; if (n === 'bye') { touch.say('Господар закінчив поїздку', 9); setTimeout(() => location.reload(), 2500) } if (n === 'came' && a[0] !== cx.mine) touch.say((a[1] || 'Друг') + ' у кемпері'); if (n === 'gone') touch.say((a[1] || 'Друг') + ' поїхав додому'); if (n === 'tape') touch.say(a[0] ? 'Касета: ' + TAPES[a[0] - 1] : 'Тиша')
  if (n === 'sit' && mine) { me.yaw = view.heading + (a[1] === 2 ? Math.PI : 0); me.pitch = a[1] ? 0 : -.15 }
}
const TAPES = ['«Дорога 66»', '«Неон»', '«Повільний вечір»']

// ---- The photo at the end
let shot = null
function picture() {
  if (mode === 'menu') return; const p = takePhoto({ F, view, stage, land, me, clock }), names = p.who.map(i => cx.names[i] || (i === cx.mine ? 'Я' : 'Друг')).join(', '); shot = caption(p, names, F[V.done] || F[V.clock]); turned = null
  sound?.hit('click', .8, null, .8); $('flash').classList.remove('go'); void $('flash').offsetWidth; $('flash').classList.add('go'); const c = $('shot').getContext('2d'); $('shot').width = 840; $('shot').height = 545; c.drawImage(shot, 0, 0, 840, 545); $('shotSay').textContent = ''; cx.play = false; cx.quiet = true; document.exitPointerLock?.(); show('photo', true)
}
function givePhoto(send) {
  const url = shot.toDataURL('image/jpeg', .92), say = t => { $('shotSay').textContent = t }, name = 'shche-odyn-povorot.jpg'; if (window.App?.photo) return say(App.photo(url.slice(url.indexOf(',') + 1), send) ? send ? '' : 'Збережено в галерею' : 'Не вийшло зберегти')
  shot.toBlob(async b => { const f = new File([b], name, { type: 'image/jpeg' }); if (send && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text: 'Ще один поворот' }) } catch {} return } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say('Збережено') }, 'image/jpeg', .92)
}

// ---- One picture between two moments
function blend(a, b, k, o) {
  const mix = (i, n) => { for (; n--; i++) o[i] = a[i] + (b[i] - a[i]) * k }, near = i => Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) < 6, turn = i => { let d = 0, l = 0; for (let j = 0; j < 4; j++) d += a[i + j] * b[i + j]; const s = d < 0 ? -1 : 1; for (let j = 0; j < 4; j++) { o[i + j] = a[i + j] * (1 - k) + b[i + j] * k * s; l += o[i + j] ** 2 } l = Math.sqrt(l) || 1; for (let j = 0; j < 4; j++) o[i + j] /= l }
  o.set(b); mix(0, 1); if (near(1)) { mix(1, 3); turn(4) } mix(8, 4); mix(V.leaf, 2); mix(V.grime, 1); mix(V.lift, 1); if (Math.abs(a[V.raft] - b[V.raft]) < 2) mix(V.raft, 1); mix(V.drop, 4); mix(V.spin, 4); for (const w of [V.winch, V.winch + 8]) if (a[w] === b[w] && near(w + 1)) { mix(w + 1, 5) }
  for (let i = 0; i < PEOPLE; i++) { const p = manAt(i); if (a[p] && b[p] && near(p + 1)) { mix(p + 1, 3); mix(p + M.pace, 1); mix(p + M.speed, 1); o[p + 4] = a[p + 4] + wrap(b[p + 4] - a[p + 4]) * k; mix(p + 5, 1) } } for (let i = 0; i < N; i++) { const p = thingAt(i); if (a[p] && b[p] && near(p + 1)) { mix(p + 1, 3); turn(p + 4) } }
  for (let i = 0; i < NB; i++) { const p = beastAt(i); if (a[p] && a[p] === b[p] && near(p + 1)) { mix(p + 1, 3); o[p + 4] = a[p + 4] + wrap(b[p + 4] - a[p + 4]) * k; if (b[p + 6] >= a[p + 6]) mix(p + 6, 1); if (a[p + 5] === b[p + 5]) mix(p + 7, 1) } }
}

// ---- The loop
const slowly = { sum: 0, n: 0, fps: 60, t: 0 }
function tick(now) {
  requestAnimationFrame(tick); const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; if (document.hidden) return; clock += dt
  if (mode === 'guest') follow(raw); else {
    const still = !$('pause').classList.contains('hide') && !guests.size; if (mode === 'host' && !still) { acc = Math.min(acc + dt, DT * 4); while (acc >= DT) { A.set(B); sim.input(0, cx.play ? me : { yaw: me.yaw, pitch: me.pitch }); sim.step(); sim.fill(B); acc -= DT } }
    blend(A, B, acc / DT, F); if (guests.size && now - sentAt > 45) { sentAt = now; net.all([...guests.keys()], Net.FRAMES, pack(B)); if (box.length) { for (const id of guests.keys()) net.send(id, Net.EVENTS, Net.json(box)) } box = [] } else if (!guests.size) box = []
  }
  setTime(hourAt(F[V.along])); if (mode === 'menu') scene(clock); else {
    // Who sits in the camper, or stands in it, turns with it
    const o = manAt(cx.mine), head = view.heading, turn = turned === null ? 0 : wrap(head - turned); turned = head; if (F[o + M.seat] >= 0 || F[o + M.flags] & BIT.van) me.yaw += turn
    touch.frame(dt, now); if (now - slowly.t > 400) { slowly.t = now; touch.tip(cx.play ? coach.hint(.4) : '') }
  }
  view.draw(F, mode === 'menu' ? -1 : cx.mine, me, dt, clock); if (mode === 'menu') scene(clock); land.step(stage.eye, clock, stage.scale); stage.draw(); sound.frame(F, cx.mine, stage.eye, dt, mode)
  slowly.sum += raw; slowly.n++; if (slowly.sum > 2) { slowly.fps = slowly.n / slowly.sum; slowly.sum = slowly.n = 0; if (kept.gloss === 'auto' && mode !== 'menu' && slowly.fps < 44 && stage.scale > .5) { stage.scale *= .85; stage.fit() } if (kept.fps) $('fps').textContent = `${slowly.fps.toFixed(0)} к/с · ${(stage.scale * 100).toFixed(0)}%${mode === 'guest' ? net?.direct(0) ? ' · напряму' : ' · через службу' : ''}` }
}
// The camp behind the menu
let close = 0; const heroAt = { x: 0, y: 0, z: 0 }
function scene(t) {
  const e = stage.eye, r = W.at(9), a = Math.atan2(-r.dx, -r.dz) + .34 + Math.sin(t * .05) * .12 * (1 - close), sx = Math.sin(a), cz = Math.cos(a), x = F[1] + sx * 9.5, z = F[3] + cz * 9.5; close += ((!$('dress').classList.contains('hide') ? 1 : 0) - close) * .12
  // The hero stands between the camper and the eye, to the right of the words
  const hx = F[1] + sx * 5.2 + cz * 1.5, hz = F[3] + cz * 5.2 - sx * 1.5; Object.assign(heroAt, { x: hx, y: W.height(hx, hz), z: hz }); const turn = Math.atan2(hx - x, hz - z); view.hero(kept.look, heroAt, turn + .35 + Math.sin(t * .6) * .5 * close, .016, t)
  const y = Math.max(F[2] + .9, W.height(x, z) + 1.1), k = close * close * (3 - 2 * close), nx = hx + sx * 2.5 - cz * .75, nz = hz + cz * 2.5 + sx * .75; e.position.set(x + (nx - x) * k, y + (heroAt.y + 1.15 - y) * k, z + (nz - z) * k); const lx = F[1] - cz * 1.6, lz = F[3] + sx * 1.6; e.lookAt(lx + (hx - cz * .75 - lx) * k, F[2] + .75 + (heroAt.y + .85 - F[2] - .75) * k, lz + (hz + sx * .75 - lz) * k); e.updateMatrixWorld(true)
}

// ---- A guest: pictures arrive twenty times a second and are shown a tenth of a second later
let films = [], play = 0
function follow(dt) {
  if (now2() - sentAt > 33) { sentAt = now2(); net?.send(0, Net.INPUT, Net.packWish(cx.play ? me : { ...me, x: 0, y: 0 }), true) } if (!films.length) return
  const end = films.at(-1)[0], aim = end - 110; play += dt * 1000; if (Math.abs(aim - play) > 500) play = aim; else play += (aim - play) * Math.min(1, dt * 2.5); while (films.length > 2 && films[1][0] <= play) films.shift(); const [a, b] = [films[0], films[1] || films[0]]; blend(a, b, b === a ? 0 : clamp((play - a[0]) / (b[0] - a[0]), 0, 1), F)
}
const now2 = () => performance.now()

// ---- Rooms
function open() {
  code = kept.code && now2() < 0 ? kept.code : Net.newCode(); net?.close(); guests.clear()
  net = Net.connect(code, true, { ready() { room('') }, joined() {}, left: leave, lost() { room('Зв’язок зник, пробую ще…') }, refused() { net = null; open() },
    message(id, type, b) {
      if (type === Net.INPUT) { const w = Net.readWish(b); if (w && guests.has(id)) sim.input(id, w); return } const m = Net.parse(b); if (!m) return
      if (type === Net.HELLO) { if (m.game !== Net.GAME || m.v !== Net.VERSION) return net.send(id, Net.SORRY, Net.json({ v: Net.VERSION })); const name = String(m.name || '').slice(0, 12); if (!guests.has(id)) { guests.set(id, name); sim.join(id, clamp(m.look | 0, 0, TOPLOOK - 1)) } cx.friends = true; cx.names[id] = name; net.send(id, Net.WELCOME, Net.json({ id })); pack = Net.packer(); heard('names', [...cx.names]); heard('came', [id, name]) }
      else if (type === Net.ACT && guests.has(id) && Array.isArray(m) && Array.isArray(m[1])) sim.act(id, m[0], m[1].slice(0, 3))
    } })
}
function leave(id) { if (!guests.has(id)) return; const n = guests.get(id); guests.delete(id); sim.leave(id); cx.friends = guests.size > 0; heard('gone', [id, n]) }
function room(t) { const e = $('roomSay'); if (e) e.textContent = t }
function enter(c) {
  $('why').textContent = 'Шукаю друга…'; const fail = t => { $('why').textContent = t; net?.close(); net = null; if (mode === 'guest') { mode = 'menu'; menu(); show('enter', true); show('menu', false) } }, hello = () => net?.send(0, Net.HELLO, Net.json({ game: Net.GAME, v: Net.VERSION, name: kept.name, look: kept.look })); let film = new Float32Array(SIZE)
  net?.close(); net = Net.connect(c, false, { ready: hello, lost() { if (mode === 'guest') touch.say('Зв’язок зник, пробую ще…') }, left() {}, refused: w => fail(w === 'nohost' ? 'За цим кодом нікого немає. Перевір цифри.' : w === 'full' ? 'Кемпер повний: їде вже четверо.' : 'Не вийшло. Спробуй ще раз.'),
    message(_, type, b) {
      if (type === Net.FRAMES && mode === 'guest') { const t = film[0]; film = Net.unpack(b, film.slice()); if (film[0] > t || t - film[0] > 2000) { if (film[0] < t) films = []; films.push(film) } if (films.length > 40) films.splice(0, 20) }
      else if (type === Net.EVENTS && mode === 'guest') for (const [n, a] of Net.parse(b) || []) happen(n, a)
      else if (type === Net.WELCOME) { cx.mine = Net.parse(b)?.id ?? 1; cx.friends = true; films = []; if (mode !== 'guest') { mode = 'guest'; start() } } else if (type === Net.SORRY) fail('У вас різні версії гри. Оновіть обидві.')
    } })
}

// ---- Menus
function menu() { const k = kept.stop > 0 && W.STOPS[kept.stop] ? kept.stop : 0; $('go').textContent = k ? 'Далі: ' + W.STOPS[k].name : 'Їхати'; show('fresh', !!k); show('menu', true); show('hud', false); cx.play = false; $('name').value = kept.name }
// The hero: every button takes the next thing in its row
function dress() {
  show('menu', false); show('dress', true); const o = rowsOf(kept.look), b = (t, f, on) => { const e = document.createElement('button'); e.innerHTML = t; e.onclick = f; if (on) e.classList.add('on'); return e }, put = c => { keep('look', c); dress() }
  $('heroes').replaceChildren(...LOOKS.map((l, i) => b(l.name, () => put(i), kept.look === i)), b('Навмання', () => put(codeOf(ROWS.map(r => Math.floor(Math.random() * r.list.length))))))
  $('rows').replaceChildren(...ROWS.map((r, i) => b(`<span>${r.name}</span>${r.color ? `<i style="background:${r.list[o[i]]}"></i>` : `<b>${r.list[o[i]]}</b>`}`, () => { const n = [...o]; n[i] = (n[i] + 1) % r.list.length; put(codeOf(n)) })))
}
function start() { view.hero(null); for (const id of ['menu', 'enter', 'pause', 'dress']) show(id, false); show('hud', true); cx.play = true; turned = null; last = now2(); document.activeElement?.blur(); sound.wake(); wide(); awake(); if (mode === 'host') { me.yaw = Math.atan2(-(F[1] - F[manAt(0) + 1]), -(F[3] - F[manAt(0) + 3])); me.pitch = -.05 } }
function host(friends) { keep('name', $('name').value.trim().slice(0, 12)); mode = 'host'; cx.mine = 0; cx.names[0] = kept.name; sim.join(0, kept.look); if (kept.stop > 0) sim.resume(kept.stop, kept.trip); sim.fill(B); A.set(B); F.set(B); start(); if (kept.stop > 0) { const r = W.at(W.STOPS[kept.stop].s); me.yaw = Math.atan2(-r.dx, -r.dz) } if (friends) { open(); openPause() } }
async function wide() { if (!phone || window.App) return; try { await document.documentElement.requestFullscreen?.(); await screen.orientation?.lock?.('landscape') } catch {} }
let lock = null; async function awake() { try { lock = await navigator.wakeLock?.request('screen') } catch {} } document.addEventListener('visibilitychange', () => { if (!document.hidden && cx.play) awake(); last = now2() })
function openPause() {
  if (mode === 'menu') return; cx.play = false; document.exitPointerLock?.(); show('pause', true); const box = $('pauseBox'), el = (t, text, o = {}) => { const e = document.createElement(t); if (text) e.textContent = text; Object.assign(e, o); return e }, row = (...c) => { const r = el('div'); r.className = 'row'; r.append(...c); return r }, btn = (t, f, main) => { const b = el('button', t); if (main) b.className = 'main'; b.onclick = f; return b }
  const pick = (name, k, list) => { const r = el('div'); r.className = 'pick'; r.append(el('span', name)); for (const [v, t] of list) { const b = btn(t, () => { keep(k, v); if (k === 'steer' && v === 'tilt') globalThis.DeviceOrientationEvent?.requestPermission?.().catch(() => {}); if (k === 'gloss') { stage.scale = v === 'fast' ? .6 : 1; stage.fit() } sound.set(kept); show('fps', !!kept.fps); openPause() }); b.classList.toggle('on', kept[k] === v); r.append(b) } return r }
  const back = () => { show('pause', false); cx.play = true; last = now2() }, link = () => `${location.protocol === 'https:' && !/\.invalid$|claude/.test(location.hostname) ? location.origin + location.pathname : 'https://boikoilliia44-ai.github.io/one-more-turn/'}#${code}`; box.replaceChildren(btn('Далі', back, true))
  if (mode === 'host') { if (net) { const c = el('div'); c.className = 'code'; c.append(el('b', code.replace(/(...)(...)/, '$1 $2')), el('span', guests.size ? 'У кемпері: ' + [...guests.values()].map(n => n || 'друг').join(', ') : 'Скажи цей код друзям', { id: 'roomSay' })); box.append(c, row(btn('Надіслати код', () => { const t = `Їдьмо! «Ще один поворот», код ${code}`; if (window.App?.share) App.share(t); else if (navigator.share) navigator.share({ text: t, url: link() }).catch(() => {}); else navigator.clipboard?.writeText(t + ' ' + link()).then(() => room('Скопійовано')) }))) } else box.append(btn('Покликати друзів', () => { open(); openPause() })); box.append(row(btn('На чекпоїнт', () => { back(); act('back') }), btn('Спочатку', e => { if (e.target.sure) { back(); act('again') } else { e.target.sure = 1; e.target.textContent = 'Точно спочатку?' } }))) }
  if (phone) box.append(pick('Кермо', 'steer', [['wheel', 'Кермо'], ['arrows', 'Стрілки'], ['tilt', 'Нахил']])); box.append(pick('Коробка', 'auto', [[false, 'Ручна'], [true, 'Автомат']]), pick('Погляд', 'speed', [[.7, 'Повільно'], [1, 'Середньо'], [1.4, 'Швидко']]), pick('Звук', 'sound', [[true, 'Є'], [false, 'Немає']]), pick('Музика', 'music', [[0, 'Немає'], [.7, 'Тихо'], [1, 'Гучно']]), pick('Картинка', 'gloss', [['auto', 'Сама'], ['fast', 'Швидка'], ['nice', 'Гарна']]), pick('Кадри', 'fps', [[true, 'Показати'], [false, 'Сховати']]), btn('Показати підказки знову', e => { coach.forget(); e.target.textContent = 'Покажу' }), btn('Вийти в меню', () => { net?.bye(Net.EVENTS, Net.json([['bye', []]])); location.hash = ''; location.reload() }))
}
window.onAppBack = () => { if (mode === 'menu') { if (!$('dress').classList.contains('hide')) { $('dressed').click(); return true } if (!$('enter').classList.contains('hide')) { $('back').click(); return true } return false } if (!$('photo').classList.contains('hide')) { $('shotOn').click(); return true } if (cx.play) openPause(); else { show('pause', false); cx.play = true } return true }
addEventListener('keydown', e => { if (e.code === 'Escape' && mode !== 'menu') cx.play ? openPause() : window.onAppBack() })
document.addEventListener('pointerlockchange', () => { if (!phone && !document.pointerLockElement && cx.play && !cx.quiet) openPause() })

// ---- Begin
async function boot() {
  await pause(30); stage = createStage($('view'), { phone }); cx.stage = stage; if (kept.gloss === 'fast') { stage.scale = .6; stage.fit() } says('Саджаю ліс…'); await skins(); land = createLand(stage.scene, phone); says('Мию кемпер…'); await pause(20); view = cx.view = createView(stage, phone); says('Прогріваю двигун…'); await pause(20)
  sound = cx.sound = createSound(); sound.set(kept); sim = await createSim(RAPIER.default || RAPIER, heard); for (let i = 0; i < 90; i++) sim.step(); sim.fill(B); A.set(B); F.set(B); touch = createTouch(cx); coach = createCoach(cx); show('fps', !!kept.fps)
  $('go').onclick = () => host(false); $('fresh').onclick = () => { keep('stop', 0); menu() }; $('host').onclick = () => host(true); $('join').onclick = () => { keep('name', $('name').value.trim().slice(0, 12)); show('menu', false); show('enter', true); $('why').textContent = '' }; $('back').onclick = () => { net?.close(); net = null; show('enter', false); show('menu', true) }
  const go = () => { const c = Net.cleanCode($('code').value); if (c) { sound.wake(); enter(c) } else $('why').textContent = 'Код складається з шести цифр.' }; $('enterGo').onclick = go; $('code').onkeydown = e => { if (e.key === 'Enter') go() }
  $('shotSave').onclick = () => givePhoto(false); $('shotSend').onclick = () => givePhoto(true); $('shotOn').onclick = () => { show('photo', false); cx.play = true; cx.quiet = false; last = now2() }
  $('hero').onclick = dress; $('dressed').onclick = () => { show('dress', false); menu() }
  menu(); const c = Net.cleanCode(location.hash); if (c) { $('code').value = c; $('join').click() } view.draw(F, -1, me, .016, 0); scene(0); stage.r.compile(stage.scene, stage.eye); last = now2(); requestAnimationFrame(tick); await pause(120); $('load').classList.add('off'); window.ready = 1; if (window.gameTest) Object.assign(window, { cx, sim, stage, view, land, W, V, M, host, enter, kept, roomCode: () => code, picture, shotUrl: () => shot.toDataURL('image/jpeg', .9) })
}
boot().catch(e => { says('Не вийшло запустити: ' + (e?.message || e)); console.error(e) })
