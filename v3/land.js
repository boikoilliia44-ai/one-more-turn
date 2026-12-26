// The country as one sees it: red rock, grass, pines, the lake, the sky. Built from the same numbers as the physics (world.js).
import * as T from 'three'
import * as W from './world.js'
import { AIR, geometry, limb, build, paint, box, round, tube, lump, canvas, ring, ball, glow, slab } from './shapes.js'

const { clamp, mix, smooth, fbm, noise } = W, C = (h, s = 1) => new T.Color(h).multiplyScalar(s)
export const SUN = new T.Vector3(-.52, .8, .42).normalize()
// ---- The time of the day, as four pictures one after another: day, golden evening, dusk, night. set(k) mixes them, k 0..3
const DAY = [
  { sun: [-.52, .8, .42], light: '#ffe6bd', power: 3.7, sky: '#bcd8f2', ground: '#9c8a66', soft: 1.9, haze: '#cfdbdc', thick: .0030, top: '#2c70c4', mid: '#8cc0e6', low: '#e9e6d6', glow: .22, lit: '#fff8ee', dim: '#c3cbd8', stars: 0, expose: 1.02 },
  { sun: [-.86, .34, .2], light: '#ffbd72', power: 3.7, sky: '#c9c6dc', ground: '#a07a54', soft: 1.6, haze: '#e6c9a2', thick: .0044, top: '#4a7ab8', mid: '#d8b99a', low: '#ffd59a', glow: .6, lit: '#ffe2b8', dim: '#b48f8c', stars: 0, expose: 1.05 },
  { sun: [-.93, .13, .06], light: '#ff8a5c', power: 1.5, sky: '#8f93c4', ground: '#5d5068', soft: 1.35, haze: '#8f7f98', thick: .0060, top: '#2a3a72', mid: '#9a6a86', low: '#f0906a', glow: .75, lit: '#e89a86', dim: '#4c4468', stars: .25, expose: 1.1 },
  { sun: [.45, .72, -.35], light: '#9db8ff', power: 1.15, sky: '#6f8bcc', ground: '#38415c', soft: 1.4, haze: '#1d2947', thick: .0070, top: '#070d22', mid: '#111d3c', low: '#22315a', glow: .05, lit: '#3a4a74', dim: '#141c34', stars: 1, expose: 1.2 }].map(d => ({ ...d, sun: new T.Vector3(...d.sun).normalize(), ...Object.fromEntries(['light', 'sky', 'ground', 'haze', 'top', 'mid', 'low', 'lit', 'dim'].map(k => [k, new T.Color(d[k])])) }))
export const NOW = { k: 0, sun: SUN, light: new T.Color(), sky: new T.Color(), ground: new T.Color(), haze: new T.Color(), top: new T.Color(), mid: new T.Color(), low: new T.Color(), lit: new T.Color(), dim: new T.Color(), power: 0, soft: 0, thick: 0, glow: 0, stars: 0, expose: 1, fog: 0, mist: new T.Color() }
export function setTime(k) {
  k = clamp(k, 0, DAY.length - 1); NOW.k = k; const i = Math.min(DAY.length - 2, Math.floor(k)), t = k - i, a = DAY[i], b = DAY[i + 1]; for (const n of ['light', 'sky', 'ground', 'haze', 'top', 'mid', 'low', 'lit', 'dim']) NOW[n].copy(a[n]).lerp(b[n], t); for (const n of ['power', 'soft', 'thick', 'glow', 'stars', 'expose']) NOW[n] = mix(a[n], b[n], t)
  // The sun goes down, then the moon stands where it stands
  if (i === 2) { SUN.copy(t < .5 ? a.sun : b.sun); NOW.power *= Math.abs(t - .5) * 2; NOW.light.copy(t < .5 ? a.light : b.light) } else SUN.copy(a.sun).lerp(b.sun, t).normalize()
}
setTime(0)
// The hour belongs to the place: how far the camper has come
export const hourAt = s => { const P = W.PLACE, keys = [[P.bank, 0], [P.swamp + 20, .9], [P.dry - 10, 1.35], [P.dry + 60, 2], [P.dry + 150, 3]]; if (s <= keys[0][0]) return 0; for (let i = 1; i < keys.length; i++) if (s < keys[i][0]) return mix(keys[i - 1][1], keys[i][1], (s - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])); return 3 }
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
export const SKIN = Object.fromEntries(['rock', 'cliff', 'trail'].map(n => [n, { value: plain }]))
export const skins = () => Promise.all(Object.keys(SKIN).map(n => new T.TextureLoader().loadAsync('tex/' + n + '.jpg').then(t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; SKIN[n].value = t }, () => {})))
// The three sides of a point p, by the weights w of its normal. The lean comes out along the axes of p
const SIDES = `vec3 sides(sampler2D flat_, sampler2D side_, vec3 p, vec3 w, float a, float b, out vec3 lean) {
  vec3 t = texture2D(flat_, p.xz * a).rgb, u = texture2D(side_, p.zy * b).rgb, v = texture2D(side_, p.xy * b).rgb; vec2 i = t.rg * 2. - 1., j = u.rg * 2. - 1., k = v.rg * 2. - 1.;
  lean = vec3(i.x, 0., i.y) * w.y + vec3(0., j.y, j.x) * w.x + vec3(k.x, k.y, 0.) * w.z; return vec3(t.b * w.y + u.b * w.x + v.b * w.z, t.b, w.y); }\n`
// The ground, and the same with bare boulders on it
const ground = stone => { const m = new T.MeshLambertMaterial({ vertexColors: true }); m.customProgramCacheKey = () => 'ground' + stone; m.onBeforeCompile = s => {
  Object.assign(s.uniforms, uniforms, { uFlat: stone ? SKIN.rock : SKIN.trail, uSide: stone ? SKIN.rock : SKIN.cliff })
  s.vertexShader = 'attribute vec2 lawn; varying vec2 vLawn; varying vec3 vAt, vUpN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLawn = lawn; vAt = (modelMatrix * vec4(position, 1.)).xyz; vUpN = normal;')
  s.fragmentShader = 'uniform sampler2D uGrain, uFlat, uSide; uniform vec3 uLawnA, uLawnB; varying vec2 vLawn; varying vec3 vAt, vUpN; vec3 gLean;\n' + SIDES + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { vec3 w = abs(vUpN); w = w * w * w; w /= w.x + w.y + w.z;
      vec4 g = texture2D(uGrain, vAt.xz * .11), side = texture2D(uGrain, vAt.zy * vec2(.07, .16)) * w.x + texture2D(uGrain, vAt.xy * vec2(.07, .16)) * w.z, wide = texture2D(uGrain, vAt.xz * .013);
      vec4 s = g * w.y + side; float near = 1. - smoothstep(20., 70., length(vViewPosition));
      vec3 lean, k = sides(uFlat, uSide, vAt, w, ${stone ? '.36, .36' : '.3, .15'}, lean);
      vec3 rock = diffuseColor.rgb * (.8 + .3 * s.r + .2 * (s.g - .5)) * (${stone ? '.42 + 1.12 * k.x' : 'mix(.36 + 1.24 * k.x, .56 + .88 * k.x, w.y)'});
      ${stone ? '' : 'float lay = vAt.y * .21 + wide.r * 2.4 + s.r * .5; rock *= mix(1., .86 + .2 * smoothstep(.3, .75, fract(lay)) + .1 * smoothstep(.55, .5, fract(lay * 2.7)), (1. - w.y) * .75);'}
      vec3 lawn = mix(uLawnA, uLawnB, smoothstep(.3, .7, wide.r * .6 + g.b * .5)) * (.72 + .55 * g.g) * (1. - .16 * near + .32 * near * texture2D(uGrain, vAt.xz * 1.3).a);
      float edge = smoothstep(.42, .6, vLawn.x + (g.g - .5) * .55 + (g.a - .45) * .3 + (k.x - .5) * .3); diffuseColor.rgb = mix(rock, lawn, edge);
      float snow = smoothstep(.4, .62, vLawn.y * (.55 + .6 * smoothstep(.35, .8, vUpN.y)) + (g.r - .5) * .7 + (g.a - .45) * .25 - (k.x - .5) * .4 * near); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, .95) * (.9 + .16 * g.g), snow);
      gLean = lean * mix(${stone ? '1.15' : 'mix(1.3, .75, w.y)'}, .25, max(edge, snow)); }`)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(normalize(vUpN) + gLean, 0.)).xyz);') }; return m }
export const earth = ground(false), stony = ground(true)
// The same stone for things that move: the pattern goes with the thing
export const boulder = (() => { const m = new T.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = s => {
  s.uniforms.uFlat = SKIN.rock; s.vertexShader = 'varying vec3 vAt, vUpN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vUpN = normal;')
  s.fragmentShader = 'uniform sampler2D uFlat; uniform mat3 normalMatrix; varying vec3 vAt, vUpN; vec3 gLean;\n' + SIDES + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 w = abs(vUpN); w = w * w * w; w /= w.x + w.y + w.z; vec3 k = sides(uFlat, uFlat, vAt + 3.3, w, .62, .62, gLean); diffuseColor.rgb *= .42 + 1.12 * k.x; }')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normalMatrix * (normalize(vUpN) + gLean * 1.1));') }; return m })()
const TONE = { rock: C('#93897b'), light: C('#bdb29e'), deep: C('#5f5850'), moss: C('#6f7f43'), road: C('#d3a878'), rut: C('#a9825c'), mud: C('#41372a'), shingle: C('#c2b79f'), bed: C('#8a8668'), peat: C('#4d4a2c') }, c = new T.Color(), cover = [0, 0]
// The colour of the ground at a grid point, how much grass grows there and how much snow lies on it
function tone(x, z, h, ny, shade) {
  const d = W.far(x, z), s = W.along(x, z), n = fbm(x * .09, z * .09, 3), band = Math.sin(h * .9 + n * 6) * .5 + .5, bog = W.swampy(x, z), P = W.PLACE; c.copy(TONE.rock).lerp(TONE.deep, smooth(.5, .1, ny) * .4 + band * .22).lerp(TONE.light, smooth(.55, .95, ny) * .4 + (1 - band) * .18).lerp(TONE.moss, smooth(.5, .8, ny) * smooth(.4, .6, n) * .5)
  let lawn = smooth(.68, .85, ny) * smooth(3.1, 6.2, d + (n - .45) * 6) * smooth(W.WATER + .3, W.WATER + 1.3, h) * (.66 + n * .7), snow = W.snowy(x, z, h) * smooth(.45, .75, ny)
  if (bog > .1) { c.lerp(TONE.peat, bog * .8); lawn *= 1 - bog * .45 }
  if (d < 6 && !(s > P.climb && s < P.top - 1)) c.lerp(TONE.road, smooth(4.6, 2.6, d + (n - .45) * 2) * (.9 - bog * .35)); if (d < 1.6) c.lerp(TONE.rut, smooth(.35, .1, Math.abs(d - 1)) * .55); if (d < 3.4) snow *= .5 + .4 * smooth(.3, .6, Math.abs(d - 1))
  if (d < 7) for (const [a, b] of W.BOGS) if (s > a - 4 && s < b + 4) { const k = smooth(7, 4.2, d) * smooth(b + 3, b - 1, s) * smooth(a - 3, a + 1, s); c.lerp(TONE.mud, k); lawn *= 1 - k }
  const wet = smooth(W.WATER + 1.1, W.WATER + .1, h) * smooth(.6, .8, ny) * (1 - bog); c.lerp(h < W.WATER - .4 ? TONE.bed : TONE.shingle, wet * (d < 7 && s > P.over - 9 ? .3 : .9)); if (h < W.WATER + .22) { c.multiplyScalar(.74); snow = 0 }
  if (d < 9 && s > P.town - 6) lawn *= .55; c.multiplyScalar(shade); cover[0] = clamp(lawn, 0, 1); cover[1] = clamp(snow, 0, 1)
}
export function createLand(scene, phone) {
  GRAIN.value = specks(); const { NX, NZ, X0, Z0, H, FAR } = W, at = (i, j) => H[clamp(j, 0, NZ - 1) * NX + clamp(i, 0, NX - 1)], land = new T.Group(); scene.add(land)
  // Hollows get less light: the height is compared with that of the neighbourhood
  const soft = new Float32Array(NX * NZ); { const R = 4, t = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let s = 0; for (let k = -R; k <= R; k++) s += at(i + k, j); t[j * NX + i] = s / (R * 2 + 1) } for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let s = 0; for (let k = -R; k <= R; k++) s += t[clamp(j + k, 0, NZ - 1) * NX + i]; soft[j * NX + i] = s / (R * 2 + 1) } }
  const S = 36
  for (let cj = 0; cj < NZ - 1; cj += S) for (let ci = 0; ci < NX - 1; ci += S) {
    const wi = Math.min(S, NX - 1 - ci), wj = Math.min(S, NZ - 1 - cj); let near = 99; for (let j = cj; j <= cj + wj; j += 3) for (let i = ci; i <= ci + wi; i += 3) near = Math.min(near, FAR[j * NX + i])
    const step = near < 20 ? 1 : near < 90 && !phone ? 2 : near < 26 ? 2 : 3, ni = Math.ceil(wi / step), nj = Math.ceil(wj / step), pos = [], nor = [], col = [], lawn = [], idx = [], row = ni + 3
    for (let b = -1; b <= nj + 1; b++) for (let a = -1; a <= ni + 1; a++) {
      const i = ci + clamp(a, 0, ni) * step, j = cj + clamp(b, 0, nj) * step, ii = Math.min(i, ci + wi), jj = Math.min(j, cj + wj), skirt = a < 0 || b < 0 || a > ni || b > nj, x = X0 + ii, z = Z0 + jj, h = at(ii, jj), nx = at(ii - 1, jj) - at(ii + 1, jj), nz = at(ii, jj - 1) - at(ii, jj + 1), l = Math.hypot(nx, 2, nz)
      pos.push(x, h - (skirt ? 1.6 : 0), z); nor.push(nx / l, 2 / l, nz / l); tone(x, z, h, 2 / l, clamp(1.03 + (h - soft[jj * NX + ii]) * .085, .62, 1.13)); lawn.push(...cover); col.push(c.r, c.g, c.b)
    }
    for (let b = 0; b < nj + 2; b++) for (let a = 0; a < ni + 2; a++) { const o = b * row + a; idx.push(o, o + row, o + 1, o + 1, o + row, o + row + 1) }     // the same diagonal as in the physics
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('lawn', new T.Float32BufferAttribute(lawn, 2)); g.setIndex(idx)
    const m = new T.Mesh(g, earth); m.receiveShadow = true; m.castShadow = near < 40; land.add(m)
  }
  boulders(land); const wood = trees(scene, phone), grass = meadow(scene, phone), water = lake(scene), sky = heaven(scene)
  return { land, step(eye, t) { AIR.now.value = t; wood(eye); grass(eye); sky(eye) }, water }
}

function boulders(land) {
  const balls = [1, 2, 3].map(W.sphere), cells = new Map(); for (const r of W.ROCKS) { const k = Math.floor(r.x / 40) + ',' + Math.floor(r.z / 40); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(r) }
  for (const list of cells.values()) {
    const pos = [], nor = [], col = [], lawn = [], idx = []
    for (const r of list) {
      const { v, f } = balls[r.r < .7 ? 0 : W.far(r.x, r.z) < 17 ? 2 : 1], o = pos.length / 3, cs = Math.cos(r.a), sn = Math.sin(r.a), P = v.map(p => { const q = W.dent(p, r.kind), x = q[0] * r.sx * r.r, y = q[1] * r.sy * r.r, z = q[2] * r.sz * r.r; return [x * cs + z * sn, y, -x * sn + z * cs] }), N = P.map(() => [0, 0, 0])
      for (const [a, b, d] of f) { const [A, B, D] = [P[a], P[b], P[d]], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const i of [a, b, d]) for (let k = 0; k < 3; k++) N[i][k] += n[k]; idx.push(o + a, o + b, o + d) }
      const own = W.noise(r.x * 3.1, r.z * 2.7), wet = r.y < W.WATER + .5 ? .72 : 1
      P.forEach((p, i) => { const n = N[i], l = Math.hypot(...n) || 1, ny = n[1] / l, y = r.y + p[1], g = W.height(r.x + p[0], r.z + p[2]); pos.push(r.x + p[0], y, r.z + p[2]); nor.push(n[0] / l, ny, n[2] / l); c.copy(TONE.rock).lerp(TONE.light, smooth(.1, .9, ny) * .55 + own * .2).lerp(TONE.deep, smooth(.1, -.5, ny) * .5 + (1 - own) * .15); c.multiplyScalar((.55 + .47 * smooth(-.05, r.r * .7, y - g)) * wet); c.lerp(TONE.moss, smooth(.3, .8, ny) * smooth(.35, .7, own) * .45); col.push(c.r, c.g, c.b); lawn.push(0, W.snowy(r.x, r.z, r.y + 1.5) * smooth(.15, .6, ny)) })
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('lawn', new T.Float32BufferAttribute(lawn, 2)); g.setIndex(idx); const m = new T.Mesh(g, stony); m.castShadow = m.receiveShadow = true; land.add(m)
  }
}

// ---- Pines. A trunk with whorls of drooping fronds, each frond with a zigzag edge. Height 1, made bigger for each tree
const leafy = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
leafy.onBeforeCompile = s => {
  s.uniforms.uNow = AIR.now
  s.vertexShader = 'uniform float uNow; attribute float sway, frost;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vColor.rgb = mix(vColor.rgb, vec3(.9, .94, 1.), frost * smoothstep(.25, .8, sway + (normal.y - .6) * .8) * .92);
    { vec4 o = instanceMatrix[3]; float f = uNow * 1.3 + o.x * .21 + o.z * .17; transformed.x += (sin(f) + .4 * sin(f * 2.7 + position.y * 9.)) * .006 * position.y * position.y + sin(f * 2.3 + position.x * 40.) * .0022 * sway; transformed.y += sin(f * 1.9 + position.z * 34. + position.x * 21.) * .004 * sway; }`)
  // Leaves let the light through: the far side is lit too
  s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = gl_FrontFacing ? 1. : -1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
}
function pine(fine, seed) {
  const rnd = W.random(seed), pos = [], nor = [], col = [], sway = [], a = new T.Color(), dark = C('#1f4a24'), mid = C('#35692b'), tip = C('#86a840'), v = (p, n, k, s) => { pos.push(...p); const l = Math.hypot(...n) || 1; nor.push(n[0] / l, n[1] / l, n[2] / l); col.push(k.r, k.g, k.b); sway.push(s) }
  const whorls = fine ? 11 : 6, each = fine ? 7 : 5
  for (let w = 0; w < whorls; w++) {
    const t = w / (whorls - 1), y = mix(.25, .93, t ** .92), R = mix(.27, .05, t ** .85) * (.9 + rnd() * .2), droop = mix(.5, .28, t), turn = rnd() * 6.3
    for (let k = 0; k < each; k++) {
      const f = turn + (k + rnd() * .45) / each * 6.283, l = R * (.82 + rnd() * .36), cs = Math.cos(f), sn = Math.sin(f), half = l * (fine ? .42 : .62), N = fine ? 4 : 2, P = (u, s) => { const r = u * l, dy = -droop * r * (.35 + .65 * u) + Math.abs(s) * -.24 * l; return [cs * r - sn * s, y + dy + .02 * (1 - t), sn * r + cs * s] }, n0 = [cs * .62, .78, sn * .62]
      const shade = (u, e) => a.copy(dark).lerp(mid, smooth(.1, .6, u)).lerp(tip, smooth(.45, 1.1, u) * (.55 + e * .35)).clone()
      for (let i = 0; i < N; i++) for (const s of [-1, 1]) {                                          // a leaf on each side of the rib: from the rib outwards and forwards
        const u0 = i / N * .92, u1 = (i + 1) / N * .92 + .08, wide = half * Math.sin(Math.PI * clamp(.24 + u0 * .8, 0, 1)) * (.8 + rnd() * .4), base = P(u0, 0), end = P(u1, 0), out = P(Math.min(1.02, u0 + .34 + .1 * rnd()), s * wide), n = [n0[0] - sn * s * .35, n0[1], n0[2] + cs * s * .35]
        const tri = s > 0 ? [[base, u0, 0], [out, u0 + .45, 1], [end, u1, 0]] : [[base, u0, 0], [end, u1, 0], [out, u0 + .45, 1]]; for (const [p, u, e] of tri) v(p, n, shade(u, e), u)
      }
    }
  }
  // The top
  for (let k = 0; k < 4; k++) { const f = k * 1.57, q = f + 1.57, r = .035; for (const [p, h] of [[[Math.cos(f) * r, .9, Math.sin(f) * r], 0], [[0, 1, 0], 1], [[Math.cos(q) * r, .9, Math.sin(q) * r], 0]]) v(p, [p[0], .03, p[2]], h ? tip : mid, .4) }
  const trunk = limb([[0, -.03, 0, .021], [0, .03, 0, .0145], [.002, .3, 0, .0115], [0, .75, .001, .006], [0, .93, 0, .002]], fine ? 7 : 4).toNonIndexed(), p = trunk.attributes.position, q = trunk.attributes.normal, bark = C('#8a5636'), low = C('#6d4029')
  for (let i = 0; i < p.count; i++) v([p.getX(i), p.getY(i), p.getZ(i)], [q.getX(i), q.getY(i), q.getZ(i)], a.copy(bark).lerp(low, smooth(.12, 0, p.getY(i)) + (i % 5) * .05).clone(), 0)
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('sway', new T.Float32BufferAttribute(sway, 1)); return g
}
// A dead tree of the swamp: a crooked trunk with a few bare arms
function snag(seed) {
  const rnd = W.random(seed), P = [], bark = C('#7d7263'), low = C('#4f4a3a'), arm = (x, y, z, a, l, r, deep) => { const n = 4, L = [[x, y, z, r]]; let b = a, up = .35 + rnd() * .5; for (let i = 1; i <= n; i++) { b += (rnd() - .5) * .9; up += (rnd() - .4) * .4; const k = l / n; x += Math.cos(b) * k; z += Math.sin(b) * k; y += up * k; L.push([x, y, z, r * (1 - i / n * .85)]) } P.push([limb(L, 5), '#fff']); if (deep) for (let i = 0; i < 2; i++) { const q = L[2 + i]; arm(q[0], q[1], q[2], b + (rnd() - .5) * 2.4, l * .45, r * .45, 0) } }
  P.push([limb([[0, -.06, 0, .05], [.012, .1, 0, .032], [-.015, .4, .02, .025], [.03, .7, .005, .016], [.01, .98, .03, .005]], 7, 2), '#fff']); for (let i = 0; i < 6; i++) arm(0, .32 + i * .1, 0, i * 2.4 + rnd(), .28 - i * .025, .012, i < 4 ? 1 : 0)
  const g = geometry(P), p = g.attributes.position, col = g.attributes.color, t = new T.Color(); for (let i = 0; i < p.count; i++) { t.copy(low).lerp(bark, smooth(0, .35, p.getY(i))); col.setXYZ(i, t.r, t.g, t.b) } g.setAttribute('sway', new T.BufferAttribute(new Float32Array(p.count), 1)); return g
}
// Close trees are fine, the others simple. Which is which is looked up again when the eye has moved
function trees(scene, phone) {
  const NEAR = phone ? 40 : 62, most = phone ? 80 : 170, mats = W.TREES.map(t => { const m = new T.Matrix4(), fat = t.kind ? 1 : .88 + W.noise(t.x, t.z) * .5; return m.compose(new T.Vector3(t.x, t.y, t.z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), t.a), new T.Vector3(t.h * fat, t.h, t.h * fat)) })
  const make = (g, n, shadow) => { g.setAttribute('frost', new T.InstancedBufferAttribute(new Float32Array(n), 1)); const m = new T.InstancedMesh(g, leafy, n); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.setColorAt(0, new T.Color()); scene.add(m); return m }, fine = [1, 2].map(s => make(pine(true, s * 31), most, true)), dead = [1, 2].map(s => make(snag(s * 17), 60, true)), distant = make(pine(false, 7), W.TREES.length, false), last = new T.Vector3(1e9, 0, 0)
  const tints = W.TREES.map(t => { const n = W.noise(t.x * .3, t.z * .3); return t.kind ? new T.Color(1, 1, 1) : new T.Color(.84 + n * .3, .9 + n * .16, .85) }), frost = W.TREES.map(t => t.kind ? 0 : smooth(.25, .75, W.snowy(t.x, t.z, t.y + 1)) * (.65 + W.noise(t.x, t.z) * .5)), all = [...fine, ...dead, distant]
  return eye => {
    if (last.distanceToSquared(eye) < 9) return; last.copy(eye); for (const m of all) m.count = 0; const put = (m, i) => { const n = m.count++; m.setMatrixAt(n, mats[i]); m.setColorAt(n, tints[i]); m.geometry.attributes.frost.setX(n, frost[i]) }
    W.TREES.forEach((t, i) => { const d = Math.hypot(t.x - eye.x, t.z - eye.z), k = i & 1; if (t.kind) { if (d < 110 && dead[k].count < 60) put(dead[k], i) } else if (d < NEAR && fine[k].count < most) put(fine[k], i); else if (d < 270) put(distant, i) })
    for (const m of all) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.geometry.attributes.frost.needsUpdate = true
  }
}

// ---- Grass: tufts round the eye, in fixed places
function meadow(scene, phone) {
  const pos = [], nor = [], col = [], sway = [], rnd = W.random(4), foot = C('#5f7d2c'), top = C('#c3cc62')
  for (let k = 0; k < (phone ? 6 : 9); k++) { const a = rnd() * 6.283, r = rnd() * .16, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .24 + rnd() * .3, f = rnd() * 6.283, w = .022 + rnd() * .014, lx = Math.cos(a) * h * .5, lz = Math.sin(a) * h * .5, dx = Math.cos(f) * w, dz = Math.sin(f) * w; for (const [p, t] of [[[x - dx, -.03, z - dz], 0], [[x + dx, -.03, z + dz], 0], [[x + lx, h, z + lz], 1]]) { pos.push(...p); nor.push(0, 1, 0); const c = foot.clone().lerp(top, t); col.push(c.r, c.g, c.b); sway.push(t) } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('sway', new T.Float32BufferAttribute(sway, 1))
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); mat.onBeforeCompile = s => { s.uniforms.uNow = AIR.now; s.vertexShader = 'uniform float uNow; attribute float sway;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec4 o = instanceMatrix[3]; float f = uNow * 1.8 + o.x * .5 + o.z * .4; transformed.x += (sin(f) + .5 * sin(f * 2.3)) * .05 * sway; transformed.z += cos(f * .8) * .04 * sway; }'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;') }
  const R = phone ? 17 : 26, cell = .62, most = phone ? 900 : 2600, m = new T.InstancedMesh(g, mat, most), last = new T.Vector3(1e9, 0, 0), M = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), p = new T.Vector3(), s = new T.Vector3(), tint = new T.Color(); m.frustumCulled = false; m.receiveShadow = true; m.count = 0; m.setColorAt(0, tint); scene.add(m)
  return eye => {
    if (Math.hypot(last.x - eye.x, last.z - eye.z) < 1.6) return; last.copy(eye); let n = 0; const I = Math.floor(eye.x / cell), J = Math.floor(eye.z / cell), k = Math.ceil(R / cell)
    for (let j = -k; j <= k && n < most; j++) for (let i = -k; i <= k && n < most; i++) {
      const u = I + i, v = J + j, a = W.noise(u * 7.31 + .5, v * 5.17 + .5), b = W.noise(u * 3.7 + 90.5, v * 9.1 + .5), x = (u + a) * cell, z = (v + b) * cell, d = Math.hypot(x - eye.x, z - eye.z); if (d > R || d > R * (.45 + .55 * a) ) continue
      const h = W.height(x, z), f = W.far(x, z); if (h < W.WATER + .7 || f < 2.4 + b * 2.4) continue; const patch = fbm(x * .14 + 9, z * .14, 2); if (patch < .37 + (f < 5 ? .1 : 0)) continue; const ny = W.normal(x, z).y; if (ny < .82) continue; if (W.along(x, z) > W.PLACE.climb - 1 && W.along(x, z) < W.PLACE.top && f < 8) continue
      if (W.snowy(x, z, h) > .35) continue; const bog = W.swampy(x, z), size = (.6 + a * .8) * smooth(R, R * .7, d) * (.7 + patch) * (1 + bog * 1.3 * b); m.setMatrixAt(n, M.compose(p.set(x, h, z), q.setFromAxisAngle(up, b * 6.3), s.set(size * 1.25, size, size * 1.25))); m.setColorAt(n++, tint.setRGB(.8 + b * .3 + bog * .2, .84 + a * .2 - bog * .1, .8 - bog * .3))
    }
    m.count = n; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true
  }
}

// ---- The lake and the river
const DAYLIGHT = { value: 1 }
function lake(scene) {
  const pos = [], deep = [], run = [], idx = [], S = 3, x0 = W.X0 + 1, z0 = -376, nx = Math.floor(230 / S), nz = Math.floor(224 / S)
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * S, z = z0 + j * S; pos.push(x, W.WATER, z); let d = -9; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) d = Math.max(d, W.WATER - W.height(x + a, z + b)); deep.push(W.WATER - W.height(x, z)); run.push(W.flow(x, z).x) }
  const wet = (i, j) => { for (let b = -1; b <= 2; b++) for (let a = -1; a <= 2; a++) { const u = clamp(i + a, 0, nx), v = clamp(j + b, 0, nz); if (deep[v * (nx + 1) + u] > -.2) return true } return false }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (wet(i, j)) { const o = j * (nx + 1) + i; idx.push(o, o + nx + 1, o + 1, o + 1, o + nx + 1, o + nx + 2) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('deep', new T.Float32BufferAttribute(deep, 1)); g.setAttribute('run', new T.Float32BufferAttribute(run, 1)); g.setIndex(idx)
  // How deep it is, exactly, for the edge
  const { NX, NZ, H } = W, d = new Uint8Array(NX * NZ * 4); for (let i = 0; i < NX * NZ; i++) { d[i * 4] = clamp((W.WATER - H[i]) / 4 * 128 + 100, 0, 255); d[i * 4 + 3] = 255 } const bed = new T.DataTexture(d, NX, NZ); bed.magFilter = bed.minFilter = T.LinearFilter; bed.needsUpdate = true
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, fog: true, depthWrite: false, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uNow: AIR.now, uGrain: GRAIN, uBed: { value: bed }, uSun: { value: SUN }, uLight: { value: NOW.light }, uLow: { value: NOW.low }, uTop: { value: NOW.top }, uDay: DAYLIGHT, uFog: FOGGY, uMist: { value: NOW.mist }, uMap: { value: new T.Vector4(W.X0 - .5, W.Z0 - .5, 1 / NX, 1 / NZ) } },
    vertexShader: `attribute float run; varying vec3 vAt; varying float vRun;\n#include <fog_pars_vertex>\nvoid main() { vAt = position; vRun = run; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `uniform sampler2D uGrain, uBed; uniform float uNow; uniform vec3 uSun, uLight, uLow, uTop, uMist; uniform float uDay, uFog; uniform vec4 uMap; varying vec3 vAt; varying float vRun;\n#include <common>\n#include <fog_pars_fragment>
      void main() { vec2 p = vAt.xz; float t = uNow, deep = (texture2D(uBed, (p - uMap.xy) * uMap.zw).r * 255. - 100.) / 32.; if (deep < -.12) discard;
        vec2 f = vec2(vRun * t, 0.); vec4 a = texture2D(uGrain, (p - f) * .06 + vec2(t * .008, t * .011)), b = texture2D(uGrain, (p - f) * .17 - vec2(t * .017, t * .009)), e = texture2D(uGrain, (p - f * 1.15) * vec2(.3, .5));
        vec3 eye = normalize(cameraPosition - vAt); float far = length(cameraPosition - vAt), flat_ = 1. / (1. + far * .03); vec3 n = normalize(vec3((a.r + b.g - .95) * .5 * flat_ + (e.g - .5) * .12 * flat_, 1., (a.b + b.b - .95) * .5 * flat_));
        float look = pow(1. - max(0., dot(n, eye)), 5.) * .5 + .04; vec3 deepC = mix(vec3(.1, .55, .52), vec3(.01, .24, .32), smoothstep(.2, 3.2, deep)), sky = mix(uLow, uTop, sqrt(max(0., reflect(-eye, n).y))); float bog = max(uFog * .8, smoothstep(-296., -306., p.y)); sky = mix(sky, uMist * .9, uFog); deepC = mix(deepC, vec3(.13, .13, .06), bog * .92) * uDay;
        vec3 col = mix(deepC, sky, look); float s = pow(max(0., dot(reflect(-uSun, n), eye)), 160.); col += uLight * s * (.3 + uDay);
        float foam = smoothstep(.62, .75, e.g + vRun * -.05 + smoothstep(.35, .0, deep) * .5) * (smoothstep(.55, .05, deep) + smoothstep(.5, 1.4, -vRun) * .5); foam *= 1. - bog; col = mix(col, vec3(.93, .97, .95) * uDay, clamp(foam, 0., .85));
        gl_FragColor = vec4(col, clamp(.42 + deep * .5 + look * .5 + foam, 0., .97) * smoothstep(-.12, .06, deep));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` })); m.renderOrder = 2; scene.add(m); return m
}

// ---- The sky with slow clouds and stars, and mountains far away
function heaven(scene) {
  const u = { uNow: AIR.now, uGrain: GRAIN, uSun: { value: SUN }, uLight: { value: NOW.light }, uTop: { value: NOW.top }, uMid: { value: NOW.mid }, uLow: { value: NOW.low }, uLit: { value: NOW.lit }, uDim: { value: NOW.dim }, uGlow: { value: 0 }, uStars: { value: 0 }, uFog: FOGGY, uMist: { value: NOW.mist } }
  const dome = new T.Mesh(new T.SphereGeometry(900, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D uGrain; uniform float uNow, uGlow, uStars, uFog; uniform vec3 uMist, uSun, uTop, uMid, uLow, uLit, uDim, uLight; varying vec3 vD;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      void main() { vec3 d = normalize(vD); float h = max(0., d.y), s = max(0., dot(d, uSun)), near = pow(max(0., dot(normalize(d.xz), normalize(uSun.xz))), 3.);
      vec3 c = mix(uLow, uMid, smoothstep(0., .22, h)); c = mix(c, uTop, smoothstep(.12, .8, h)); c += uLight * (pow(s, 5.) * .2 + pow(s, 50.) * .4 + near * smoothstep(.35, 0., h) * .45) * uGlow;
      float disc = mix(smoothstep(.9993, .9997, s) * 3., smoothstep(.99955, .9998, s) * 1.2, uStars); c += mix(vec3(1., .93, .8), vec3(.85, .9, 1.), uStars) * disc;
      if (uStars > .02) { vec2 q = d.xz / (h + .3) * 60.; vec2 i = floor(q); float r = hash(i); vec2 o = fract(q) - .5 - (vec2(hash(i + 7.), hash(i + 13.)) - .5) * .6; c += vec3(.9, .95, 1.) * smoothstep(.12, .0, length(o)) * step(.86, r) * (.4 + .6 * hash(i + 3.)) * uStars * smoothstep(.04, .3, h) * (.75 + .25 * sin(uNow * 2. + r * 90.)); }
      vec2 p = d.xz / (h + .16) * .055 + uNow * .0004; float q = texture2D(uGrain, p).r * .65 + texture2D(uGrain, p * 2.7 + .3).b * .35, k = smoothstep(.49, .67, q) * smoothstep(.03, .2, h); float lit = smoothstep(.72, .42, texture2D(uGrain, p + uSun.xz * .012).r);
      c = mix(c, mix(uDim, uLit, lit), k * .85 * (1. - uStars * .5)); c = mix(c, uMist, uFog * smoothstep(1., .3, h)); gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }` })); dome.frustumCulled = false; dome.renderOrder = -2; scene.add(dome)
  // Three rows of mountains: forest hills close by, snow on the farthest. They take the colour of the haze with them
  const rows = [], pos = [], col = [], idx = []; for (const [k, R, high, seed] of [[.74, 760, 150, 3], [.5, 600, 92, 21], [.24, 450, 46, 45]]) { const n = 260, m = 7, o = pos.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = i / n * 6.2832, x = Math.cos(a) * 4 + seed, z = Math.sin(a) * 4 + seed, ridge = 1 - Math.abs(noise(x * 1.1, z * 1.1) * 2 - 1), h = high * (.28 + ridge * .5 + fbm(x * 3, z * 3, 4) * .5), f = j / m, y = -26 + (h + 26) * f, e = noise(i * .7, j * 1.9 + seed), snow = smooth(high * .62, high * .82, y + (e - .5) * high * .3) * (k > .4 ? 1 : 0); c.copy(k < .4 ? C('#56704a') : C('#7e8488')).multiplyScalar(.86 + e * .28).lerp(C('#f3f6fa'), snow * .9); pos.push(Math.cos(a) * (R + (1 - f) * -60), y, Math.sin(a) * (R + (1 - f) * -60)); col.push(c.r, c.g, c.b); rows.push(k); if (i && j) { const q = o + i * (m + 1) + j; idx.push(q - m - 2, q - 1, q - m - 1, q - m - 1, q - 1, q) } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('away', new T.Float32BufferAttribute(rows, 1)); g.setIndex(idx); g.computeVertexNormals()
  const ring = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, fog: false, depthWrite: true, uniforms: { uSun: u.uSun, uLight: u.uLight, uHaze: { value: NOW.haze }, uLow: u.uLow, uDay: DAYLIGHT, uFog: u.uFog, uMist: u.uMist }, vertexShader: 'attribute vec3 color; attribute float away; varying vec3 vC, vN; varying float vA, vY; void main() { vC = color; vN = normal; vA = away; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 uSun, uLight, uHaze, uLow, uMist; uniform float uDay, uFog; varying vec3 vC, vN; varying float vA, vY; void main() { vec3 n = normalize(vN); if (n.y < 0.) n = -n; float l = .45 + .6 * max(0., dot(n, uSun)); vec3 c = vC * l * mix(vec3(1.), uLight, .35) * (uDay * .95 + .05); c = mix(c, mix(uHaze, uLow, .4), clamp(vA + smoothstep(40., -20., vY) * .35, 0., .96)); c = mix(c, uMist, uFog * .97); gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}' })); ring.frustumCulled = false; ring.renderOrder = -1; scene.add(ring)
  return eye => { dome.position.copy(eye); ring.position.set(eye.x * .86, 0, eye.z * .86); u.uGlow.value = NOW.glow; u.uStars.value = NOW.stars; u.uFog.value = NOW.fog; DAYLIGHT.value = clamp(NOW.power / 3.4, .1, 1) }
}
