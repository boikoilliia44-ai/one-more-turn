// One picture with everything that grows, painted at the start: boughs, needles, leaves, ferns, reeds, flowers. 4 x 4 cells.
import * as T from 'three'
import { random } from './world.js'

export const CELL = { bough: 0, tuft: 1, bush: 2, fern: 3, reed: 4, twigs: 5, daisy: 6, bell: 7, skirt: 8, crown: 9, heath: 10, pad: 11, moss: 12, weed: 13, plain: 14, bark: 15 }
const N = 4, S = 256
// Where the cell is: u, v from 0 to 1 -> the picture. v grows upwards
export const spot = (cell, u, v) => [(cell % N + .02 + u * .96) / N, 1 - (Math.floor(cell / N) + .02 + (1 - v) * .96) / N]
const PAINT = {
  // A bough of a fir seen from above: a rib and side twigs full of needles. The foot is below, the tip above
  bough(x, r) {
    const leaf = (px, py, a, l, w, t) => { const n = Math.ceil(l / 5); for (let i = 0; i <= n; i++) { const f = i / n, u = px + Math.cos(a) * l * f, v = py + Math.sin(a) * l * f, k = w * (1 - f * .72) * (.8 + r() * .4); for (const s of [-1, 1]) { const b = a + s * (.75 + r() * .3), tone = .24 + f * .4 + t * .22 + r() * .16; x.strokeStyle = green(tone); x.lineWidth = 6.5 - f * 1.5; x.beginPath(); x.moveTo(u, v); x.lineTo(u + Math.cos(b) * k, v + Math.sin(b) * k); x.stroke() } } }
    for (let i = 0; i < 17; i++) { const t = i / 16, y = 250 - t * 205, l = (30 + 92 * Math.sin(Math.PI * (.2 + t * .72)) ** .8) * (.82 + r() * .3); for (const s of [-1, 1]) leaf(128, y + r() * 6, -Math.PI / 2 + s * (1.12 - t * .5 + (r() - .5) * .22), l * 1.02, 17, t) }
    leaf(128, 60, -Math.PI / 2, 52, 15, 1); x.strokeStyle = '#4a3a22'; x.lineWidth = 5; x.beginPath(); x.moveTo(128, 256); x.lineTo(128, 120); x.stroke()
  },
  // Long needles of a pine, a round cushion
  tuft(x, r) { for (let i = 0; i < 620; i++) { const f = i / 620, a = r() * 6.283, d = Math.sqrt(r()) * 72 * (1 - f * .2), px = 128 + Math.cos(a) * d * 1.1, py = 142 + Math.sin(a) * d * .8, b = a * .5 + (-Math.PI / 2) * .5 + (r() - .5) * 1.7, l = 24 + r() * 22; x.strokeStyle = green(.16 + f * .52 + (150 - py) * .0022 + r() * .12, 1); x.lineWidth = 4.6; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(b) * l * .6, py + Math.sin(b) * l * .6, px + Math.cos(b + .2) * l, py + Math.sin(b + .2) * l); x.stroke() } },
  // Round leaves of a shrub
  bush(x, r) { for (let i = 0; i < 330; i++) { const f = i / 330, a = r() * 6.283, d = Math.sqrt(r()) * (70 + 24 * Math.sin(a * 5 + 1) + 16 * Math.sin(a * 11)), px = 128 + Math.cos(a) * d, py = 140 + Math.sin(a) * d * .92; if (py > 246) continue; oval(x, px, py, 12 + r() * 7, 5.5 + r() * 3, a + (r() - .5) * 1.4, green(.14 + f * .5 + (170 - py) * .0024 + r() * .1, .55)) } },
  fern(x, r) { for (let i = 0; i < 26; i++) { const t = i / 25, y = 250 - t * 236, l = 78 * Math.sin(Math.PI * (.1 + t * .86)) ** .7 * (.9 + r() * .15); for (const s of [-1, 1]) { x.strokeStyle = green(.36 + t * .4 + r() * .1, .8); x.lineWidth = 8.5 - t * 4.5; x.beginPath(); x.moveTo(128, y); x.quadraticCurveTo(128 + s * l * .6, y - l * .22, 128 + s * l, y - l * .2 + 6); x.stroke() } } x.strokeStyle = '#6f7a34'; x.lineWidth = 4; x.beginPath(); x.moveTo(128, 256); x.lineTo(128, 12); x.stroke() },
  // Reeds and their brown heads
  reed(x, r) { for (let i = 0; i < 34; i++) { const a = (r() - .5) * 150, b = a * (1.25 + r() * .5), h = 120 + r() * 120, t = r(); x.fillStyle = mixed('#66702f', '#b7a75a', t); blade(x, 128 + a * .55, 254, 128 + b * .8, 254 - h, 4.6) } for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 30 + r() * 12, h = 190 + r() * 46; x.strokeStyle = '#8f8a45'; x.lineWidth = 3; x.beginPath(); x.moveTo(128 + a * .5, 254); x.lineTo(128 + a, 254 - h); x.stroke(); x.strokeStyle = '#6b4327'; x.lineWidth = 10; x.lineCap = 'round'; x.beginPath(); x.moveTo(128 + a, 254 - h); x.lineTo(128 + a * .95, 254 - h + 34); x.stroke(); x.lineCap = 'butt' } },
  // A dry red shrub of the pass
  twigs(x, r) { const go = (px, py, a, l, w, n) => { const u = px + Math.cos(a) * l, v = py + Math.sin(a) * l; x.strokeStyle = mixed('#5b2d1c', '#b9653a', 1 - n / 5 + r() * .2); x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.lineTo(u, v); x.stroke(); if (n > 0) for (let i = 0; i < 3; i++) go(u, v, a + (r() - .5) * 1.3, l * .74, w * .72, n - 1); else oval(x, u, v, 6, 4, r() * 3, mixed('#a5482a', '#d98a4a', r())) }; for (let i = 0; i < 7; i++) go(128 + (i - 3) * 6, 254, -Math.PI / 2 + (i - 3) * .2, 50, 6.5, 4) },
  daisy(x, r) { stems(x, r, 11, (px, py) => { for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; oval(x, px + Math.cos(a) * 9, py + Math.sin(a) * 8, 8, 4, a, '#f7f3e6') } oval(x, px, py, 6, 5.5, 0, '#e8b429') }) },
  bell(x, r) { stems(x, r, 9, (px, py) => { for (let k = 0; k < 13; k++) oval(x, px + (r() - .5) * 15 * (1 - k / 16), py + 44 - k * 6, 6.5 - k * .22, 5, r() * 3, mixed('#6d4fa8', '#b58ad8', k / 13 + r() * .2)) }) },
  // The hem of a far fir: dark and full above, ragged boughs below
  skirt(x, r) { x.fillStyle = green(.2); x.fillRect(0, 0, 256, 96); for (let i = 0; i < 520; i++) { const f = i / 520, px = r() * 256, tip = 150 + 95 * Math.abs(Math.sin(px / 256 * Math.PI * 5 + .6)) ** .7, y = 20 + (1 - f) * (tip - 60), l = 34 + r() * 22; if (y + l > 252) continue; x.strokeStyle = green(.2 + (y / 256) * .5 + r() * .14); x.lineWidth = 7; for (const o of [-256, 0, 256]) { x.beginPath(); x.moveTo(px + o, y); x.lineTo(px + o + (r() - .5) * 26, y + l); x.stroke() } } },
  crown(x, r) { for (let k = 0; k < 9; k++) { const cx = 60 + r() * 136, cy = 60 + r() * 130; for (let i = 0; i < 120; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 46; const px = cx + Math.cos(a) * d * 1.15, py = cy + Math.sin(a) * d * .62; oval(x, px, py, 11, 6, r() * 3, green(.18 + i / 330 + (cy - py) * .006 + r() * .12, 1)) } } },
  heath(x, r) { for (let i = 0; i < 90; i++) { const a = (r() - .5) * 190, h = 60 + r() * 120, px = 128 + a * .45, u = 128 + a, v = 254 - h * (1 - Math.abs(a) / 230); x.strokeStyle = mixed('#5a5a2c', '#7d7a3c', r()); x.lineWidth = 3.4; x.beginPath(); x.moveTo(px, 254); x.quadraticCurveTo(px + a * .2, 200, u, v); x.stroke(); for (let k = 0; k < 6; k++) oval(x, u + (px - u) * k * .05 + (r() - .5) * 7, v + k * 6, 5, 4, r() * 3, mixed('#a04a78', '#d98ab0', r())) } },
  pad(x, r) { for (const [px, py, s] of [[92, 100, 74], [186, 178, 56], [70, 206, 40]]) { x.fillStyle = '#4f6d2e'; x.beginPath(); x.moveTo(px, py); x.arc(px, py, s, .5, 6.1); x.fill(); x.fillStyle = '#6f8f3c'; x.beginPath(); x.moveTo(px, py); x.arc(px, py - 2, s * .93, .56, 6.04); x.fill(); x.strokeStyle = '#8aa652'; x.lineWidth = 2.5; for (let a = .9; a < 6; a += .6) { x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * s * .8, py + Math.sin(a) * s * .8); x.stroke() } } for (let k = 0; k < 14; k++) { const a = k * .9; oval(x, 196 + Math.cos(a) * (17 - k * .7), 74 + Math.sin(a) * (14 - k * .6), 13, 6, a, k % 3 ? '#fbeef0' : '#f3c9d6') } oval(x, 196, 74, 7, 6, 0, '#eebf45') },
  // Beard moss that hangs from dead arms: the top is above
  moss(x, r) { for (let i = 0; i < 170; i++) { const px = 14 + r() * 228, h = 60 + 170 * Math.abs(Math.sin(px * .031 + 1)) * (.5 + r() * .5); x.fillStyle = mixed('#54603a', '#98a26c', r()); blade(x, px, 2, px + (r() - .5) * 24, 2 + h, 5.5) } },
  plain(x) { x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256) },
  // Bark: long plates with dark cracks between them
  bark(x, r) { x.fillStyle = '#93806f'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 420; i++) { const px = r() * 262 - 4, w = 7 + r() * 11, h = 50 + r() * 100, py = r() * 330 - 60, t = .7 + r() * .3, b = (r() - .5) * 9; x.fillStyle = `rgba(${255 * t | 0},${243 * t | 0},${230 * t | 0},.8)`; x.beginPath(); x.moveTo(px, py + h * .12); x.lineTo(px + w * .5 + b * .3, py); x.lineTo(px + w + b, py + h * .2); x.lineTo(px + w * .9 + b, py + h * .8); x.lineTo(px + w * .4, py + h); x.lineTo(px - w * .1, py + h * .75); x.closePath(); x.fill() } for (let i = 0; i < 46; i++) { x.fillStyle = 'rgba(70,50,38,.55)'; const px = r() * 256, py = r() * 256; blade(x, px, py, px + (r() - .5) * 8, py + 26 + r() * 50, 1.8) } },
  // Tall grass gone to seed
  weed(x, r) { for (let i = 0; i < 60; i++) { const a = (r() - .5) * 190, h = 110 + r() * 130, t = r(); x.fillStyle = mixed('#7d8a3a', '#d8c67a', t); blade(x, 128 + a * .4, 254, 128 + a, 254 - h * (1 - Math.abs(a) / 300), 4); if (t > .5) for (let k = 0; k < 4; k++) oval(x, 128 + a, 254 - h * (1 - Math.abs(a) / 300) + k * 8, 3.4, 6, a * .004, '#d9c47c') } },
}
function stems(x, r, n, head) { for (let i = 0; i < 26; i++) { const a = (r() - .5) * 170; x.fillStyle = green(.4 + r() * .3, .7); blade(x, 128 + a * .4, 254, 128 + a, 254 - 50 - r() * 70, 5) } for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 190 + (r() - .5) * 14, y = 40 + r() * 90 + Math.abs(a) * .35; x.strokeStyle = green(.45, .7); x.lineWidth = 3.4; x.beginPath(); x.moveTo(128 + a * .3, 254); x.quadraticCurveTo(128 + a * .5, y + 80, 128 + a, y); x.stroke(); head(128 + a, y) } }
const blade = (x, a, b, c, d, w) => { x.beginPath(); x.moveTo(a - w, b); x.quadraticCurveTo(a - w * .4 + (c - a) * .25, (b + d) / 2, c, d); x.quadraticCurveTo(a + w * .8 + (c - a) * .25, (b + d) / 2, a + w, b); x.fill() }
const oval = (x, a, b, w, h, t, c) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, w, h, t, 0, 7); x.fill() }
const A = new T.Color(), B = new T.Color(), mixed = (a, b, t) => '#' + A.set(a).lerp(B.set(b), Math.max(0, Math.min(1, t))).getHexString()
// From the dark inside of a tree to a leaf in the sun. warm: more yellow in it
const green = (t, warm = 0) => t < .5 ? mixed(warm > .7 ? '#1f3d22' : '#173a22', warm ? '#4d7a30' : '#3a6d33', t * 2) : mixed(warm ? '#4d7a30' : '#3a6d33', warm > .6 ? '#a9b657' : '#8db24e', t * 2 - 1)

export function createLeaves() {
  const c = document.createElement('canvas'); c.width = c.height = N * S; const x = c.getContext('2d', { willReadFrequently: true })
  for (const [name, i] of Object.entries(CELL)) { x.save(); x.beginPath(); x.rect(i % N * S + 3, Math.floor(i / N) * S + 3, S - 6, S - 6); x.clip(); x.translate(i % N * S, Math.floor(i / N) * S); PAINT[name](x, random(i * 71 + 5)); x.restore() }
  // Smaller and smaller copies: the colour spreads into the empty places, and leaves stay as dense as in the first
  const levels = [], first = x.getImageData(0, 0, N * S, N * S).data; let n = N * S, d = new Float32Array(n * n * 4), whole = 0; const LIN = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2)
  for (let i = 0; i < n * n; i++) { const a = first[i * 4 + 3] / 255; for (let k = 0; k < 3; k++) d[i * 4 + k] = LIN[first[i * 4 + k]] * a; d[i * 4 + 3] = a; if (a > .45) whole++ } whole /= n * n
  for (; ;) {
    levels.push({ n, d }); if (n <= 4) break; const m = n / 2, e = new Float32Array(m * m * 4); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) for (let k = 0; k < 4; k++) { const o = (j * 2 * n + i * 2) * 4 + k; e[(j * m + i) * 4 + k] = (d[o] + d[o + 4] + d[o + n * 4] + d[o + n * 4 + 4]) / 4 } n = m; d = e
  }
  const last = levels.at(-1), fill = last.d.map(v => v); let under = fill, un = last.n; const out = []
  for (let l = levels.length - 1; l >= 0; l--) {                                      // from the smallest up: where nothing is, the colour of the smaller copy
    const { n, d } = levels[l], b = new Uint8Array(n * n * 4), full = new Float32Array(n * n * 4); let lo = .02, hi = 1; for (let s = 0; s < 9; s++) { const t = (lo + hi) / 2; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > t) k++; if (k / (n * n) > whole) lo = t; else hi = t } const gain = l ? .45 / Math.max(.05, (lo + hi) / 2) : 1
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 4, a = d[o + 3], q = (Math.min(un - 1, j >> (un < n ? 1 : 0)) * un + Math.min(un - 1, i >> (un < n ? 1 : 0))) * 4, w = Math.max(1e-4, under[q + 3]); for (let k = 0; k < 3; k++) { const v = un < n ? d[o + k] + under[q + k] / w * (1 - a) : d[o + k] / Math.max(1e-4, a); full[o + k] = v; b[((n - 1 - j) * n + i) * 4 + k] = Math.min(255, Math.pow(v, 1 / 2.2) * 255) } full[o + 3] = 1; b[((n - 1 - j) * n + i) * 4 + 3] = Math.min(255, a * gain * 255) }
    out.unshift({ data: b, width: n, height: n }); under = full; un = n
  }
  const t = new T.DataTexture(out[0].data, N * S, N * S); t.mipmaps = out; t.generateMipmaps = false; t.colorSpace = T.SRGBColorSpace; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; t.picture = c; return t
}
