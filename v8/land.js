// The country as one sees it: red rock, grass, pines, the lake, the sky. Built from the same numbers as the physics (world.js).
import * as T from 'three'
import * as W from './world.js'
import { createWood } from './wood.js'
import { AIR, geometry, limb, build, paint, box, round, tube, lump, canvas, ring, ball, glow, slab } from './shapes.js'

const { clamp, mix, smooth, fbm, noise } = W, C = (h, s = 1) => new T.Color(h).multiplyScalar(s)
export const SUN = new T.Vector3(-.52, .8, .42).normalize()
// ---- The time of the day, as pictures one after another: day, golden evening, dusk, night, first light, sunrise over the sea, morning. setTime(k) mixes them, k 0..6
const DAY = [
  { sun: [-.6, .68, .42], light: '#ffdba4', power: 4.5, sky: '#b9d4f4', ground: '#b48d5e', soft: 1.65, haze: '#c5d6e2', thick: .0019, top: '#2767bd', mid: '#7db6e4', low: '#dfe6e2', glow: .25, lit: '#fffaf0', dim: '#a9b9d0', stars: 0, expose: 1.02 },
  { sun: [-.86, .34, .2], light: '#ffbd72', power: 3.7, sky: '#c9c6dc', ground: '#a07a54', soft: 1.6, haze: '#e6c9a2', thick: .0026, top: '#4a7ab8', mid: '#d8b99a', low: '#ffd59a', glow: .6, lit: '#ffe2b8', dim: '#b48f8c', stars: 0, expose: 1.05 },
  { sun: [-.93, .13, .06], light: '#ff8a5c', power: 1.5, sky: '#8f93c4', ground: '#5d5068', soft: 1.35, haze: '#8f7f98', thick: .0042, top: '#2a3a72', mid: '#9a6a86', low: '#f0906a', glow: .75, lit: '#e89a86', dim: '#4c4468', stars: .25, expose: 1.1 },
  { sun: [.45, .72, -.35], light: '#9db8ff', power: 1.15, sky: '#6f8bcc', ground: '#38415c', soft: 1.4, haze: '#1d2947', thick: .0070, top: '#070d22', mid: '#111d3c', low: '#22315a', glow: .05, lit: '#3a4a74', dim: '#141c34', stars: 1, expose: 1.2 },
  { sun: [.66, .11, -.74], light: '#ff9f86', power: 1.1, sky: '#8a9dce', ground: '#565a70', soft: 1.55, haze: '#8690b4', thick: .0044, top: '#26437f', mid: '#8084b4', low: '#f2ac92', glow: .75, lit: '#e0a2a0', dim: '#5c6290', stars: .2, expose: 1.14 },
  { sun: [.64, .21, -.74], light: '#ffb97c', power: 3.3, sky: '#b4c2e6', ground: '#8f7a68', soft: 1.7, haze: '#dcbfae', thick: .0025, top: '#3b73bd', mid: '#c9b0b0', low: '#ffd3a0', glow: .7, lit: '#ffdcb8', dim: '#a8909e', stars: 0, expose: 1.08 },
  { sun: [.6, .42, -.68], light: '#ffe0ae', power: 4.2, sky: '#bcd6f4', ground: '#a68e68', soft: 1.75, haze: '#c9dbe6', thick: .0017, top: '#2c70c2', mid: '#86bce6', low: '#eee6d6', glow: .35, lit: '#fff6e8', dim: '#a9bace', stars: 0, expose: 1.04 }].map(d => ({ ...d, sun: new T.Vector3(...d.sun).normalize(), ...Object.fromEntries(['light', 'sky', 'ground', 'haze', 'top', 'mid', 'low', 'lit', 'dim'].map(k => [k, new T.Color(d[k])])) }))
export const NOW = { k: 0, sun: SUN, light: new T.Color(), sky: new T.Color(), ground: new T.Color(), haze: new T.Color(), top: new T.Color(), mid: new T.Color(), low: new T.Color(), lit: new T.Color(), dim: new T.Color(), power: 0, soft: 0, thick: 0, glow: 0, stars: 0, expose: 1, dark: 0, cave: 0, fog: 0, mist: new T.Color() }
export function setTime(k) {
  k = clamp(k, 0, DAY.length - 1); NOW.k = k; const i = Math.min(DAY.length - 2, Math.floor(k)), t = k - i, a = DAY[i], b = DAY[i + 1]; for (const n of ['light', 'sky', 'ground', 'haze', 'top', 'mid', 'low', 'lit', 'dim']) NOW[n].copy(a[n]).lerp(b[n], t); for (const n of ['power', 'soft', 'thick', 'glow', 'stars', 'expose']) NOW[n] = mix(a[n], b[n], t)
  // dark: the lamps are on. The sun goes down, then the moon stands where it stands; at the end of the night it is the other way round
  NOW.dark = clamp((k - 1.3) / .7, 0, 1) * clamp(5 - k, 0, 1); if (i === 2 || i === 3) { SUN.copy(t < .5 ? a.sun : b.sun); NOW.power *= Math.abs(t - .5) * 2; NOW.light.copy(t < .5 ? a.light : b.light) } else SUN.copy(a.sun).lerp(b.sun, t).normalize()
}
setTime(0)
// The hour belongs to the place: how far the camper has come
export const hourAt = s => { const P = W.PLACE, keys = [[P.bank, 0], [P.swamp + 40, .75], [P.dry, 1], [P.dry + 120, 1.3], [P.dry + 200, 2], [P.ridge - 90, 3], [P.out, 3], [P.pier - 16, 3.72], [P.land, 4], [P.slide, 4.45], [P.span - 60, 5], [P.brow + 40, 5.25], [P.finish - 40, 6]]; if (s <= keys[0][0]) return 0; for (let i = 1; i < keys.length; i++) if (s < keys[i][0]) return mix(keys[i - 1][1], keys[i][1], (s - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])); return 6 }
// Rough specks for the ground, the rock and the water: four kinds of tileable noise in one picture
function specks() {
  const n = 256, d = new Uint8Array(n * n * 4), rnd = W.random(9), layer = (cells, oct) => { const out = new Float32Array(n * n); let amp = .5, c = cells; for (let o = 0; o < oct; o++, amp *= .5, c *= 2) { const g = Float32Array.from({ length: c * c }, rnd); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * c, v = y / n * c, i = Math.floor(u), j = Math.floor(v), a = smooth(0, 1, u - i), b = smooth(0, 1, v - j), at = (p, q) => g[(q % c) * c + p % c]; out[y * n + x] += amp * mix(mix(at(i, j), at(i + 1, j), a), mix(at(i, j + 1), at(i + 1, j + 1), a), b) } } return out }
  const a = layer(4, 5), b = layer(16, 4), e = layer(8, 4), f = layer(48, 2); for (let i = 0; i < n * n; i++) { d[i * 4] = a[i] * 262; d[i * 4 + 1] = b[i] * 268; d[i * 4 + 2] = e[i] * 268; d[i * 4 + 3] = f[i] * 330 }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t
}
export const GRAIN = { value: null }, FOGGY = { value: 0 }
// Ground and boulders: the colour of the point, grass where the attribute says so, both broken up by the specks
const LAWN = [C('#8aa545'), C('#587d30')], uniforms = { uGrain: GRAIN, uLawnA: { value: LAWN[0] }, uLawnB: { value: LAWN[1] } }
// Photographed stone and gravel (lib/LICENSE-textures.txt): red and green lean the light, blue is light and dark. The colours stay ours
const plain = new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); plain.needsUpdate = true
export const SKIN = Object.fromEntries(['rock', 'trail', 'salon', 'ice'].map(n => [n, { value: plain }]))
export const skins = () => Promise.all(Object.keys(SKIN).map(n => new T.TextureLoader().loadAsync('tex/' + n + '.jpg').then(t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; SKIN[n].value = t }, () => {})))
// The three sides of a point p, by the weights w of its normal. The lean comes out along the axes of p
const SIDES = `vec3 sides(sampler2D flat_, sampler2D side_, vec3 p, vec3 w, float a, float b, out vec3 lean) {
  vec3 t = texture2D(flat_, p.xz * a).rgb, u = texture2D(side_, p.zy * b).rgb, v = texture2D(side_, p.xy * b).rgb; vec2 i = t.rg * 2. - 1., j = u.rg * 2. - 1., k = v.rg * 2. - 1.;
  lean = vec3(i.x, 0., i.y) * w.y + vec3(0., j.y, j.x) * w.x + vec3(k.x, k.y, 0.) * w.z; return vec3(t.b * w.y + u.b * w.x + v.b * w.z, t.b, w.y); }\n`
// The ground (0), boulders (1), the tall blocks of the cliffs (2), broad and calm
const ground = stone => { const m = new T.MeshLambertMaterial({ vertexColors: true }); m.customProgramCacheKey = () => 'ground' + stone; m.onBeforeCompile = s => {
  Object.assign(s.uniforms, uniforms, { uFlat: stone ? SKIN.rock : SKIN.trail, uSide: SKIN.rock })
  s.vertexShader = 'attribute vec3 lawn; varying vec3 vLawn; varying vec3 vAt, vUpN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLawn = lawn; vAt = (modelMatrix * vec4(position, 1.)).xyz; vUpN = normal;')
  s.fragmentShader = 'uniform sampler2D uGrain, uFlat, uSide; uniform vec3 uLawnA, uLawnB; varying vec3 vLawn; varying vec3 vAt, vUpN; vec3 gLean;\n' + SIDES + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { vec3 w = abs(vUpN); w = w * w * w; w /= w.x + w.y + w.z;
      vec4 g = texture2D(uGrain, vAt.xz * .11), side = texture2D(uGrain, vAt.zy * vec2(.07, .16)) * w.x + texture2D(uGrain, vAt.xy * vec2(.07, .16)) * w.z, wide = texture2D(uGrain, vAt.xz * .013);
      vec4 s = g * w.y + side; float near = 1. - smoothstep(20., 70., length(vViewPosition));
      vec3 lean, k = sides(uFlat, uSide, vAt, w, ${['.3, .13', '.36, .36', '.15, .15'][stone]}, lean);
      vec3 rock = diffuseColor.rgb * (.8 + .3 * s.r + .2 * (s.g - .5)) * (${['mix(.68 + .62 * k.x, .6 + .8 * k.x, w.y)', '.58 + .8 * k.x', '.7 + .58 * k.x'][stone]}); { float big = texture2D(uSide, vAt.zy * vec2(.045, .02)).b * w.x + texture2D(uSide, vAt.xy * vec2(.045, .02)).b * w.z + .5 * w.y; rock *= .78 + .46 * big; rock = mix(rock, rock * vec3(1.12, 1., .86), smoothstep(.45, .75, wide.g)); }
      float tuft = smoothstep(.3, .7, wide.r * .6 + g.b * .5); vec3 lawn = mix(mix(uLawnA, uLawnB, tuft), mix(vec3(1., .6, .15), vec3(.72, .38, .08), tuft), vLawn.z) * (.72 + .55 * g.g) * (1. - .16 * near + .32 * near * texture2D(uGrain, vAt.xz * 1.3).a);
      float edge = smoothstep(.42, .6, vLawn.x + (g.g - .5) * .55 + (g.a - .45) * .3 + (k.x - .5) * .3); diffuseColor.rgb = mix(rock, lawn, edge);
      float snow = smoothstep(.4, .62, vLawn.y * (.55 + .6 * smoothstep(.35, .8, vUpN.y)) + (g.r - .5) * .7 + (g.a - .45) * .25 - (k.x - .5) * .4 * near); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, .95) * (.9 + .16 * g.g), snow);
      gLean = lean * mix(${['mix(.8, .75, w.y)', '.95', '.8'][stone]}, .25, max(edge, snow)); }`)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(normalize(vUpN) + gLean, 0.)).xyz);') }; return m }
export const earth = ground(0), stony = ground(1), cliffs = ground(2)
// The same stone for things that move: the pattern goes with the thing
export const boulder = (() => { const m = new T.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = s => {
  s.uniforms.uFlat = SKIN.rock; s.vertexShader = 'varying vec3 vAt, vUpN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vUpN = normal;')
  s.fragmentShader = 'uniform sampler2D uFlat; uniform mat3 normalMatrix; varying vec3 vAt, vUpN; vec3 gLean;\n' + SIDES + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 w = abs(vUpN); w = w * w * w; w /= w.x + w.y + w.z; vec3 k = sides(uFlat, uFlat, vAt + 3.3, w, .62, .62, gLean); diffuseColor.rgb *= .42 + 1.12 * k.x; }')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normalMatrix * (normalize(vUpN) + gLean * 1.1));') }; return m })()
const TONE = { rock: C('#bd8f63'), light: C('#e9c595'), deep: C('#7a573d'), cold: C('#94817a'), pale: C('#c2b1a6'), moss: C('#7d8840'), road: C('#d8ab76'), rut: C('#a87f55'), brown: C('#9c7a58'), damp: C('#6b6452'), mud: C('#554631'), shingle: C('#d9c59a'), bed: C('#8a8668'), peat: C('#4d4a2c') }, c = new T.Color(), cover = [0, 0, 0]
// The colour of the ground at a grid point, how much grass grows there and how much snow lies on it. edge: how far it sticks out of its surroundings
const stoneA = new T.Color(), stoneB = new T.Color()
function tone(x, z, h, ny, shade, edge) {
  const d = W.far(x, z), s = W.along(x, z), n = fbm(x * .09, z * .09, 3), band = clamp((fbm(x * .05 + 9, z * .05 + h * .06, 3) - .2) * 1.8, 0, 1), bog = W.swampy(x, z), P = W.PLACE, high = W.snowy(x, z, Math.max(h, 21)) * .75
  stoneA.copy(TONE.rock).lerp(TONE.cold, high); stoneB.copy(TONE.light).lerp(TONE.pale, high); c.copy(stoneA).lerp(TONE.deep, clamp(smooth(.5, .1, ny) * .22 + band * .16 + smooth(-.2, -1.3, edge) * .5, 0, 1)).lerp(stoneB, clamp(smooth(.55, .95, ny) * .4 + (1 - band) * .16 + smooth(.15, 1.1, edge) * .75, 0, 1)).lerp(TONE.moss, smooth(.5, .8, ny) * smooth(.4, .6, n) * .5 * (1 - high))
  let lawn = smooth(.66, .82, ny) * smooth(2.7, 5.2, d + (n - .45) * 6) * smooth(W.WATER + .3, W.WATER + 1.3, h) * (.7 + n * .7), snow = W.snowy(x, z, h) * smooth(.45, .75, ny)
  lawn *= 1 - W.snowy(x, z, h) * .85; if (bog > .1) { c.lerp(TONE.peat, bog * .8); lawn *= 1 - bog * .45 }
  if (d < 8 && !(s > P.climb && s < P.top - 1)) c.lerp(TONE.road, smooth(7.4, 3.4, d + (n - .45) * 2) * smooth(.6, .85, ny) * (.92 - bog * .35)); if (d < 1.6) c.lerp(TONE.rut, smooth(.35, .1, Math.abs(d - 1)) * .55); if (bog > .2 && d < 8) c.lerp(TONE.damp, bog * .62)
  if (d < 5 && snow > 0) { const bare = Math.max(smooth(.85, .2, Math.abs(d - 1.05)) * .75, smooth(.44, .62, fbm(x * .19 + 5, z * .19, 3)) * .85) * smooth(4.6, 2.6, d); c.lerp(TONE.brown, .55 * bare); snow *= 1 - bare * .82 }
  if (d < 7) for (const [a, b] of W.BOGS) if (s > a - 4 && s < b + 4) { const k = smooth(7, 4.2, d) * smooth(b + 3, b - 1, s) * smooth(a - 3, a + 1, s); c.lerp(TONE.mud, k); lawn *= 1 - k }
  const wet = smooth(W.WATER + 1.1, W.WATER + .1, h) * smooth(.6, .8, ny) * (1 - bog); c.lerp(h < W.WATER - .4 ? TONE.bed : TONE.shingle, wet * (d < 7 && s > P.over - 9 ? .3 : .9)); if (h < W.WATER + .22) { c.multiplyScalar(.74); snow = 0 }
  if (s > P.hole - 3 && s < P.out + 3 && d < 5) { c.lerp(TONE.mud, .35); lawn = 0 } if (d < 9 && s > P.town - 6 && s < P.end + 30) lawn *= .55; if (z < -1100 && h < 13.5 && z > -1200) { const k = smooth(13.5, 12.6, h); c.lerp(TONE.bed, k); lawn *= 1 - k } { const k = W.pond(x, z); if (k < 1.1 && h < W.ICE + .4) snow = Math.min(snow, smooth(.98, 1.1, k)) } c.multiplyScalar(shade); cover[0] = clamp(lawn, 0, 1); cover[1] = clamp(snow, 0, 1); cover[2] = W.golden(x, z)
}
export function createLand(scene, phone) {
  GRAIN.value = specks(); const { NX, NZ, X0, Z0, H, FAR } = W, at = (i, j) => H[clamp(j, 0, NZ - 1) * NX + clamp(i, 0, NX - 1)], land = new T.Group(); scene.add(land)
  // Hollows get less light: the height is compared with that of the neighbourhood
  const soft = new Float32Array(NX * NZ); { const R = 4, t = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let s = 0; for (let k = -R; k <= R; k++) s += at(i + k, j); t[j * NX + i] = s / (R * 2 + 1) } for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let s = 0; for (let k = -R; k <= R; k++) s += t[clamp(j + k, 0, NZ - 1) * NX + i]; soft[j * NX + i] = s / (R * 2 + 1) } }
  // The ground is darker under a tree
  const shady = new Float32Array(NX * NZ); for (const t of W.TREES) if (!t.kind) { const R = t.h * (t.look === 0 ? .26 : .18); for (let j = Math.ceil(t.z - R - Z0); j <= t.z + R - Z0; j++) for (let i = Math.ceil(t.x - R - X0); i <= t.x + R - X0; i++) { const k = j * NX + i, d = Math.hypot(X0 + i - t.x, Z0 + j - t.z) / R; if (d < 1 && k >= 0 && k < shady.length) shady[k] = Math.max(shady[k], 1 - d * d) } } const under = (x, z) => shady[Math.round(z - Z0) * NX + Math.round(x - X0)] || 0
  // Grass and snow flow over the edges of the grid: each point looks at its neighbours too
  const laid = new Float32Array(NX * NZ * 3).fill(-1), lay = (i, j) => { i = clamp(i, 0, NX - 1); j = clamp(j, 0, NZ - 1); const k = (j * NX + i) * 3; if (laid[k] < 0) { const h = at(i, j), nx = at(i - 1, j) - at(i + 1, j), nz = at(i, j - 1) - at(i, j + 1); tone(X0 + i, Z0 + j, h, 2 / Math.hypot(nx, 2, nz), 1, 0); laid[k] = cover[0]; laid[k + 1] = cover[1]; laid[k + 2] = cover[2] } return k }
  // Inside the tunnel the rock keeps behind the bricks
  const bored = (x, z, h) => { const H = W.HOLE; if (Math.abs(x - H.r.x) + Math.abs(z - H.r.z) > 80 || h < H.top) return h; const u = (x - H.r.x) * H.r.dx + (z - H.r.z) * H.r.dz, v = Math.abs((x - H.r.x) * -H.r.dz + (z - H.r.z) * H.r.dx); return Math.abs(u) < H.long - 1 && v < 5.4 ? Math.min(h, H.top + .03) : h }
  // Large pieces far from the road, small ones by its side
  const pieces = [], nearest = (ci, cj, S) => { let near = 999; for (let j = cj; j <= Math.min(cj + S, NZ - 1); j += 3) for (let i = ci; i <= Math.min(ci + S, NX - 1); i += 3) near = Math.min(near, FAR[j * NX + i]); return near }
  for (let cj = 0; cj < NZ - 1; cj += 108) for (let ci = 0; ci < NX - 1; ci += 108) if (nearest(ci, cj, 108) > 40) pieces.push([ci, cj, 108]); else for (let j = cj; j < Math.min(cj + 108, NZ - 1); j += 36) for (let i = ci; i < Math.min(ci + 108, NX - 1); i += 36) pieces.push([i, j, 36])
  // And everything once more in large coarse pieces, for the distance
  const blocks = new Map(); for (let cj = 0; cj < NZ - 1; cj += 108) for (let ci = 0; ci < NX - 1; ci += 108) { pieces.push([ci, cj, 108, 4]); blocks.set((cj / 108) * 100 + ci / 108, { x: X0 + ci + Math.min(108, NX - 1 - ci) / 2, z: Z0 + cj + Math.min(108, NZ - 1 - cj) / 2, near: [], off: false }) }
  for (const [ci, cj, S, rough] of pieces) {
    const wi = Math.min(S, NX - 1 - ci), wj = Math.min(S, NZ - 1 - cj), near = nearest(ci, cj, S)
    const step = rough ? rough : near < 24 ? 1 : near < (phone ? 60 : 110) ? 2 : phone ? 4 : 3, ni = Math.ceil(wi / step), nj = Math.ceil(wj / step), pos = [], nor = [], col = [], lawn = [], idx = [], row = ni + 3
    for (let b = -1; b <= nj + 1; b++) for (let a = -1; a <= ni + 1; a++) {
      const i = ci + clamp(a, 0, ni) * step, j = cj + clamp(b, 0, nj) * step, ii = Math.min(i, ci + wi), jj = Math.min(j, cj + wj), skirt = a < 0 || b < 0 || a > ni || b > nj, x = X0 + ii, z = Z0 + jj, h = at(ii, jj), nx = at(ii - 1, jj) - at(ii + 1, jj), nz = at(ii, jj - 1) - at(ii, jj + 1), l = Math.hypot(nx, 2, nz)
      pos.push(x, bored(x, z, h) - (skirt ? 1.6 : 0), z); nor.push(nx / l, 2 / l, nz / l); tone(x, z, h, 2 / l, clamp(1.03 + (h - soft[jj * NX + ii]) * .085, .6, 1.13) * (1 - under(x, z) * .3), h - (at(ii - 1, jj) + at(ii + 1, jj) + at(ii, jj - 1) + at(ii, jj + 1) + at(ii - 1, jj - 1) + at(ii + 1, jj + 1) + at(ii + 1, jj - 1) + at(ii - 1, jj + 1)) / 8); if (step < 2) { const own = [lay(ii, jj), lay(ii - 1, jj), lay(ii + 1, jj), lay(ii, jj - 1), lay(ii, jj + 1)]; for (const e of [0, 1, 2]) lawn.push(laid[own[0] + e] * .36 + (laid[own[1] + e] + laid[own[2] + e] + laid[own[3] + e] + laid[own[4] + e]) * .16) } else lawn.push(...cover); col.push(c.r, c.g, c.b)
    }
    for (let b = 0; b < nj + 2; b++) for (let a = 0; a < ni + 2; a++) { const o = b * row + a; idx.push(o, o + row, o + 1, o + 1, o + row, o + row + 1) }     // the same diagonal as in the physics
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('lawn', new T.Float32BufferAttribute(lawn, 3)); g.setIndex(idx)
    const m = new T.Mesh(g, earth); m.receiveShadow = true; m.castShadow = near < 30 && !rough; land.add(m); const home = blocks.get(Math.floor(cj / 108) * 100 + Math.floor(ci / 108)); if (rough) home.coarse = m; else home.near.push(m)
  }
  lid(land); boulders(land); cliffsides(land, phone); for (const m of land.children) m.geometry.computeBoundingSphere()
  // What the haze hides is not drawn
  const sift = eye => { const far = Math.min(1300, 2.2 / (NOW.thick + NOW.fog * .021)); for (const m of land.children) { const b = m.geometry.boundingSphere, d = b.center.distanceTo(eye) - b.radius; m.visible = d < (m.userData.reach ? Math.min(far, m.userData.reach) : far) }
    for (const b of blocks.values()) { const d = Math.hypot(b.x - eye.x, b.z - eye.z); b.off = d > (b.off ? 235 : 250); if (b.off) for (const m of b.near) m.visible = false; else b.coarse.visible = false } }; let beat = 0
  const wood = createWood(scene, phone, { uGrain: GRAIN, uLawnA: uniforms.uLawnA, uLawnB: uniforms.uLawnB }), water = lake(scene), sky = heaven(scene)
  return { land, step(eye, t, scale = 1) { AIR.now.value = t; if (beat++ % 8 === 0) sift(eye.position); wood(eye, NOW, scale < .75); sky(eye.position) }, water }
}

// The mountain over the tunnel: the cut in the height map is closed with a roof of the same ground
function lid(land) {
  const H = W.HOLE, S = 1.6, n = Math.round(H.long * 2 / S), m = 11, pos = [], col = [], lawn = [], idx = []
  for (let i = 0; i <= n; i++) for (let j = -m; j <= m; j++) { const u = -H.long + i / n * H.long * 2, v = j * S, e = Math.min(H.long + u, H.long - u), p = H.side(u, v), y = H.top + 5.9 + smooth(0, 15, e) * 15 + smooth(0, 4, e) * 2 + Math.abs(v) ** 1.5 * .16 + (fbm(p.x * .14, p.z * .14, 3) - .45) * 5 * smooth(0, 5, e), k = fbm(p.x * .09, p.z * .09, 3); pos.push(p.x, y, p.z); c.copy(TONE.rock).lerp(TONE.deep, .25 * k).multiplyScalar(.9); col.push(c.r, c.g, c.b); lawn.push(smooth(1, 5, e) * (.4 + k), 0, 0) }
  const w = m * 2 + 1; for (let i = 0; i < n; i++) for (let j = 0; j < m * 2; j++) { const o = i * w + j; idx.push(o, o + 1, o + w, o + 1, o + w + 1, o + w) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('lawn', new T.Float32BufferAttribute(lawn, 3)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(w * 5 + m) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t } g.setIndex(idx); g.computeVertexNormals() } const q = new T.Mesh(g, earth); q.receiveShadow = true; land.add(q)
}

function boulders(land) {
  const balls = [1, 2, 3].map(W.sphere), cells = new Map(); for (const r of W.ROCKS) { const L = W.far(r.x, r.z) < 26 ? 60 : 120, k = L + ',' + Math.floor(r.x / L) + ',' + Math.floor(r.z / L); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(r) }
  for (const list of cells.values()) {
    const pos = [], nor = [], col = [], lawn = [], idx = []
    for (const r of list) {
      const { v, f } = balls[r.r < .7 ? 0 : r.over || r.r > 1.9 && W.far(r.x, r.z) - r.r < 9 ? 2 : r.r > 1.9 || W.far(r.x, r.z) < 17 ? 1 : 0], o = pos.length / 3, cs = Math.cos(r.a), sn = Math.sin(r.a), P = v.map(p => { const q = W.dent(p, r.kind), x = q[0] * r.sx * r.r, y = q[1] * r.sy * r.r, z = q[2] * r.sz * r.r; return [x * cs + z * sn, y, -x * sn + z * cs] }), N = P.map(() => [0, 0, 0])
      for (const [a, b, d] of f) { const [A, B, D] = [P[a], P[b], P[d]], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const i of [a, b, d]) for (let k = 0; k < 3; k++) N[i][k] += n[k]; idx.push(o + a, o + b, o + d) }
      const own = W.noise(r.x * 3.1, r.z * 2.7), wet = r.y < W.WATER + .5 ? .72 : 1
      P.forEach((p, i) => { const n = N[i], l = Math.hypot(...n) || 1, ny = n[1] / l, y = r.y + p[1], g = W.height(r.x + p[0], r.z + p[2]); pos.push(r.x + p[0], y, r.z + p[2]); nor.push(n[0] / l, ny, n[2] / l); { const high = W.snowy(r.x, r.z, Math.max(21, r.y)) * .75, out = r.r > 1.8 ? smooth(.8, 1.02, Math.hypot(...v[i].map((q, k) => W.dent(v[i], r.kind)[k]))) : .4; c.copy(TONE.rock).lerp(TONE.cold, high).lerp(stoneB.copy(TONE.light).lerp(TONE.pale, high), clamp(smooth(.1, .9, ny) * .4 + own * .15 + out * .35, 0, 1)).lerp(TONE.deep, smooth(.1, -.5, ny) * .5 + (1 - own) * .15) } c.multiplyScalar((.55 + .47 * smooth(-.05, r.r * .7, y - g)) * wet); c.lerp(TONE.moss, smooth(.3, .8, ny) * smooth(.35, .7, own) * .45); col.push(c.r, c.g, c.b); lawn.push(0, W.snowy(r.x, r.z, r.y + 1.5) * smooth(.15, .6, ny), 0) })
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('lawn', new T.Float32BufferAttribute(lawn, 3)); g.setIndex(idx); const m = new T.Mesh(g, stony); m.castShadow = m.receiveShadow = true; if (W.far(list[0].x, list[0].z) < 26) m.userData.reach = 330; land.add(m)
  }
}

// The cliffs block by block, and rows of great rocks beyond the edge of the map
function cliffsides(land, phone) {
  const far = [], r = W.random(31), X = W.X0 + W.NX / 2, Z = W.Z0 + W.NZ / 2
  // Round the map, but not where the sea is
  const ring = W.NX + W.NZ * 2 - 400; for (let i = 0, M = 24; i < M; i++) { const q = (i + r() * .5) / M * ring, half = (ring - W.NX) / 2, cx = q < half ? W.X0 - 95 - r() * 90 : q < half + W.NX ? W.X0 + q - half : W.X0 + W.NX + 95 + r() * 90, cz = q < half ? W.Z0 + W.NZ - half + q : q < half + W.NX ? W.Z0 + W.NZ + 80 + r() * 90 : W.Z0 + W.NZ - (q - half - W.NX), up = 70 + r() * 62; for (let n = 0; n < 15; n++) { const b = r() * 6.283, l = Math.sqrt(n / 15) * (95 + r() * 40), R = 26 + r() * 22; let x = cx + Math.cos(b) * l, z = cz + Math.sin(b) * l
    // None may reach into the map: there it would stand in the middle of the road without anybody bumping into it
    const dx = W.NX / 2 + R * 1.5 - Math.abs(x - X), dz = W.NZ / 2 + R * 1.5 - Math.abs(z - Z); if (dx > 0 && dz > 0) { if (dx < dz) x += Math.sign(x - X) * dx; else z += Math.sign(z - Z) * dz }
    far.push({ x, z, y: 6, r: R, h: up * (1.08 - l / 170) * (.7 + r() * .4), a: r() * 6.3, seed: Math.floor(r() * 1e6), away: 1 }) } }
  const cells = new Map(); for (const t of [...W.CRAGS, ...far]) { const L = W.far(t.x, t.z) < 50 ? 72 : 180, k = L + ',' + Math.floor(t.x / L) + ',' + Math.floor(t.z / L); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t) }
  land.userData.far = far
  for (const list of cells.values()) {
    const pos = [], nor = [], col = [], lawn = [], idx = []; let near = false
    for (const t of list) {
      const close = !t.away && W.far(t.x, t.z) < (phone ? 55 : 90), { v, n, rings } = W.crag(t, close || !!t.away), o = pos.length / 3, N = v.map(() => [0, 0, 0]), high = t.away ? 0 : W.snowy(t.x, t.z, Math.max(t.y + t.h, 21)), round = close || t.away ? 4 : 1, by = t.away ? [] : list.filter(q => q !== t && !q.away && Math.hypot(q.x - t.x, q.z - t.z) < q.r + t.r + 1), f = [], own = noise(t.x * .7, t.z * .7), green = !t.away && high < .5 && own > .3 ? 1 : t.away ? .35 : 0; near ||= close
      for (let j = 0; j < rings - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; f.push([a, a + n, b], [b, a + n, b + n]) } for (let i = 0; i < n; i++) f.push([(rings - 1) * n + i, rings * n, (rings - 1) * n + (i + 1) % n])
      for (const [a, b, d] of f) { const A = v[a], B = v[b], D = v[d], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const i of [a, b, d]) for (let k = 0; k < 3; k++) N[i][k] += m[k]; idx.push(o + a, o + b, o + d) }
      v.forEach((p, i) => {
        const m = N[i], l = Math.hypot(...m) || 1, ny = m[1] / l, k = p[1] / t.h, ring = Math.floor(i / n), edge = round > 1 && ring < rings && i % n % 4 === 1 ? 1 : 0, rim = ring >= rings - 4 && ring < rings - 1 ? 1 : 0
        pos.push(t.x + p[0], t.y + p[1], t.z + p[2]); nor.push(m[0] / l, ny, m[2] / l)
        c.copy(TONE.rock).lerp(TONE.cold, high * .85).lerp(stoneB.copy(TONE.light).lerp(TONE.pale, high * .85), clamp(edge * .34 + rim * .3 + smooth(.2, .9, ny) * .35 + (own - .5) * .3, 0, 1)).lerp(TONE.deep, clamp((1 - edge) * .16 + (1 - k) ** 2 * .42 + (.5 - own) * .25, 0, 1)); let shut = 0; for (const q of by) { const e = Math.hypot(t.x + p[0] - q.x, t.z + p[2] - q.z) / q.r; if (t.y + p[1] < q.y + q.h) shut = Math.max(shut, smooth(1.35, .85, e)) } c.multiplyScalar(mix(.66, 1.04, smooth(0, .4, k)) * (1 - shut * .4)); col.push(c.r, c.g, c.b)
        const flat = smooth(.42, .8, ny); lawn.push(flat * green * (1 - high), high * flat, 0)
      })
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('lawn', new T.Float32BufferAttribute(lawn, 3)); g.setIndex(idx); const m = new T.Mesh(g, cliffs); m.castShadow = near; m.receiveShadow = true; land.add(m)
  }
}

// ---- The lake and the river
const DAYLIGHT = { value: 1 }
function lake(scene) {
  const pos = [], deep = [], run = [], idx = []
  // The big lake and the river; the lake with the ferry; the sea and its arm under the trestle
  for (const [x0, z0, wide, long, S] of [[W.X0 + 1, -586, 425, 352, 4], [-340, -1392, 212, 92, 4], [W.X0 + 1, W.Z0 + 1, W.NX - 2, 590, 6]]) { const nx = Math.floor(wide / S), nz = Math.floor(long / S), o0 = pos.length / 3
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * S, z = z0 + j * S; pos.push(x, W.WATER, z); let d = -9; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) d = Math.max(d, W.WATER - W.height(x + a, z + b)); deep.push(W.WATER - W.height(x, z)); run.push(W.flow(x, z).x) }
  const wet = (i, j) => { for (let b = -1; b <= 2; b++) for (let a = -1; a <= 2; a++) { const u = clamp(i + a, 0, nx), v = clamp(j + b, 0, nz); if (deep[o0 + v * (nx + 1) + u] > -.2) return true } return false }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (wet(i, j)) { const o = o0 + j * (nx + 1) + i; idx.push(o, o + nx + 1, o + 1, o + 1, o + nx + 1, o + nx + 2) } }
  // Beyond the map the sea goes on to the sky
  for (const [x, z, w, d] of [[W.X0 - 1100, W.Z0 - 1100, W.NX + 2200, 1101], [W.X0 - 1100, W.Z0, 1101, 400], [W.X0 + W.NX - 2, W.Z0, 1100, 260]]) { const o = pos.length / 3; for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 1]]) { pos.push(x + a * w, W.WATER, z + b * d); deep.push(5); run.push(0) } idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('deep', new T.Float32BufferAttribute(deep, 1)); g.setAttribute('run', new T.Float32BufferAttribute(run, 1)); g.setIndex(idx)
  // How deep it is, exactly, for the edge
  const { NX, NZ, H } = W, d = new Uint8Array(NX * NZ * 4); for (let i = 0; i < NX * NZ; i++) { d[i * 4] = clamp((W.WATER - H[i]) / 4 * 128 + 100, 0, 255); d[i * 4 + 3] = 255 } const bed = new T.DataTexture(d, NX, NZ); bed.magFilter = bed.minFilter = T.LinearFilter; bed.needsUpdate = true
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, fog: true, depthWrite: false, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uNow: AIR.now, uGrain: GRAIN, uBed: { value: bed }, uSun: { value: SUN }, uLight: { value: NOW.light }, uLow: { value: NOW.low }, uTop: { value: NOW.top }, uDay: DAYLIGHT, uFog: FOGGY, uMist: { value: NOW.mist }, uMap: { value: new T.Vector4(W.X0 - .5, W.Z0 - .5, 1 / NX, 1 / NZ) } },
    vertexShader: `attribute float run; varying vec3 vAt; varying float vRun;\n#include <fog_pars_vertex>\nvoid main() { vAt = position; vRun = run; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `uniform sampler2D uGrain, uBed; uniform float uNow; uniform vec3 uSun, uLight, uLow, uTop, uMist; uniform float uDay, uFog; uniform vec4 uMap; varying vec3 vAt; varying float vRun;\n#include <common>\n#include <fog_pars_fragment>
      void main() { vec2 p = vAt.xz; float t = uNow, deep = (texture2D(uBed, (p - uMap.xy) * uMap.zw).r * 255. - 100.) / 32.; if (deep < -.12) discard;
        vec2 f = vec2(vRun * t, 0.); vec4 a = texture2D(uGrain, (p - f) * .06 + vec2(t * .008, t * .011)), b = texture2D(uGrain, (p - f) * .17 - vec2(t * .017, t * .009)), e = texture2D(uGrain, (p - f * 1.15) * vec2(.3, .5));
        vec3 eye = normalize(cameraPosition - vAt); float far = length(cameraPosition - vAt), flat_ = 1. / (1. + far * .03); vec3 n = normalize(vec3((a.r + b.g - .95) * .5 * flat_ + (e.g - .5) * .12 * flat_, 1., (a.b + b.b - .95) * .5 * flat_));
        float look = pow(1. - max(0., dot(n, eye)), 5.) * .5 + .04; vec3 deepC = mix(vec3(.13, .5, .46), vec3(.015, .22, .27), smoothstep(.2, 3.2, deep)), sky = mix(uLow, uTop, sqrt(max(0., reflect(-eye, n).y))); float bog = max(uFog * .8, smoothstep(-452., -470., p.y) * smoothstep(-985., -960., p.y)); sky = mix(sky, uMist * .9, uFog); deepC = mix(deepC, vec3(.13, .13, .06), bog * .92) * uDay;
        vec3 col = mix(deepC, sky, look); float s = pow(max(0., dot(reflect(-uSun, n), eye)), 160.); col += uLight * s * (.3 + uDay);
        float foam = smoothstep(.62, .75, e.g + vRun * -.05 + smoothstep(.35, .0, deep) * .5) * (smoothstep(.55, .05, deep) + smoothstep(.5, 1.4, -vRun) * .22); foam *= 1. - bog; col = mix(col, vec3(.93, .97, .95) * uDay, clamp(foam, 0., .85));
        gl_FragColor = vec4(col, clamp(.42 + deep * .5 + look * .5 + foam, 0., .97) * smoothstep(-.12, .06, deep));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` })); m.renderOrder = 2; scene.add(m); return m
}

// ---- The sky with slow clouds and stars, and mountains far away
function heaven(scene) {
  const u = { uNow: AIR.now, uGrain: GRAIN, uSun: { value: SUN }, uLight: { value: NOW.light }, uTop: { value: NOW.top }, uMid: { value: NOW.mid }, uLow: { value: NOW.low }, uLit: { value: NOW.lit }, uDim: { value: NOW.dim }, uGlow: { value: 0 }, uStars: { value: 0 }, uFog: FOGGY, uMist: { value: NOW.mist } }
  const dome = new T.Mesh(new T.SphereGeometry(1100, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D uGrain; uniform float uNow, uGlow, uStars, uFog; uniform vec3 uMist, uSun, uTop, uMid, uLow, uLit, uDim, uLight; varying vec3 vD;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float puff(vec2 p) { return texture2D(uGrain, p).r * .56 + texture2D(uGrain, p * 2.3 + .31).b * .27 + texture2D(uGrain, p * 5.7 + .13).g * .17; }
      void main() { vec3 d = normalize(vD); float h = max(0., d.y), s = max(0., dot(d, uSun)), near = pow(max(0., dot(normalize(d.xz), normalize(uSun.xz))), 3.);
      vec3 c = mix(uLow, uMid, smoothstep(0., .22, h)); c = mix(c, uTop, smoothstep(.12, .8, h)); c += uLight * (pow(s, 5.) * .2 + pow(s, 50.) * .4 + near * smoothstep(.35, 0., h) * .45) * uGlow;
      float disc = mix(smoothstep(.9993, .9997, s) * 3., smoothstep(.99955, .9998, s) * 1.2, uStars); c += mix(vec3(1., .93, .8), vec3(.85, .9, 1.), uStars) * disc;
      if (uStars > .02) { vec2 q = d.xz / (h + .3) * 60.; vec2 i = floor(q); float r = hash(i); vec2 o = fract(q) - .5 - (vec2(hash(i + 7.), hash(i + 13.)) - .5) * .6; c += vec3(.9, .95, 1.) * smoothstep(.12, .0, length(o)) * step(.86, r) * (.4 + .6 * hash(i + 3.)) * uStars * smoothstep(.04, .3, h) * (.75 + .25 * sin(uNow * 2. + r * 90.)); }
      vec2 p = d.xz / (h + .2) * .062 + uNow * .0004; float q = puff(p), k = smoothstep(.465, .57, q) * smoothstep(.015, .13, h), lit = clamp(.62 + (q - puff(p + normalize(uSun.xz) * .011)) * 6.5 - smoothstep(.57, .76, q) * .3, 0., 1.);
      c = mix(c, mix(uDim, uLit, lit), k * .94 * (1. - uStars * .55)); c = mix(c, uMist, uFog * smoothstep(1., .3, h)); gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }` })); dome.frustumCulled = false; dome.renderOrder = -2; scene.add(dome)
  // Three rows of mountains: forest hills close by, snow on the farthest. They take the colour of the haze with them
  const rows = [], pos = [], col = [], idx = []; for (const [k, R, high, seed] of [[.7, 880, 210, 3], [.48, 780, 130, 21], [.3, 690, 70, 45]]) { const n = 260, m = 7, o = pos.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = i / n * 6.2832, x = Math.cos(a) * 4 + seed, z = Math.sin(a) * 4 + seed, ridge = 1 - Math.abs(noise(x * 1.1, z * 1.1) * 2 - 1), h = high * (.28 + ridge * .5 + fbm(x * 3, z * 3, 4) * .5), f = j / m, y = -26 + (h + 26) * f, e = noise(i * .7, j * 1.9 + seed), snow = smooth(high * .62, high * .82, y + (e - .5) * high * .3) * (k > .4 ? 1 : 0); c.copy(k < .4 ? C('#56704a') : C('#7e8488')).multiplyScalar(.86 + e * .28).lerp(C('#f3f6fa'), snow * .9); pos.push(Math.cos(a) * (R + (1 - f) * -60), y, Math.sin(a) * (R + (1 - f) * -60)); col.push(c.r, c.g, c.b); rows.push(k); if (i && j) { const q = o + i * (m + 1) + j; idx.push(q - m - 2, q - 1, q - m - 1, q - m - 1, q - 1, q) } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('away', new T.Float32BufferAttribute(rows, 1)); g.setIndex(idx); g.computeVertexNormals()
  const ring = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, fog: false, depthWrite: true, uniforms: { uSun: u.uSun, uLight: u.uLight, uHaze: { value: NOW.haze }, uLow: u.uLow, uDay: DAYLIGHT, uFog: u.uFog, uMist: u.uMist, uSea: { value: 0 } }, vertexShader: 'uniform float uSea; attribute vec3 color; attribute float away; varying vec3 vC, vN; varying float vA, vY; void main() { vec3 at = position; at.y -= uSea * 260. * smoothstep(.25, -.15, normalize(position.xz).y); vC = color; vN = normal; vA = away; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.); }', fragmentShader: 'uniform vec3 uSun, uLight, uHaze, uLow, uMist; uniform float uDay, uFog; varying vec3 vC, vN; varying float vA, vY; void main() { vec3 n = normalize(vN); if (n.y < 0.) n = -n; float l = .45 + .6 * max(0., dot(n, uSun)); vec3 c = vC * l * mix(vec3(1.), uLight, .35) * (uDay * .95 + .05); c = mix(c, mix(uHaze, uLow, .4), clamp(vA + smoothstep(40., -20., vY) * .35, 0., .96)); c = mix(c, uMist, uFog * .97); gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}' })); ring.frustumCulled = false; ring.renderOrder = -1; scene.add(ring)
  return eye => { dome.position.copy(eye); ring.position.set(eye.x * .86, 0, eye.z * .86); ring.material.uniforms.uSea.value = smooth(-1180, -1420, eye.z); u.uGlow.value = NOW.glow; u.uStars.value = NOW.stars; u.uFog.value = NOW.fog; DAYLIGHT.value = clamp(NOW.power / 3.4, .1, 1) }
}
