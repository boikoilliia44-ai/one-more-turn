// The camera, the light and the haze
import * as T from 'three'
import { SUN, NOW } from './land.js'
import { swampy, HOLE, smooth } from './world.js'
const MARSH = new T.Color('#b4b69a')
export function createStage(view, { phone }) {
  let fogged = 0
  // How deep in the tunnel the eye is
  const cave = p => { const x = p.x - HOLE.r.x, z = p.z - HOLE.r.z, u = Math.abs(x * HOLE.r.dx + z * HOLE.r.dz), v = Math.abs(x * -HOLE.r.dz + z * HOLE.r.dx); return v < HOLE.wide + .5 ? smooth(HOLE.long + 2, HOLE.long - 12, u) : 0 }
  const r = new T.WebGLRenderer({ canvas: view, antialias: true, powerPreference: 'high-performance' }), scene = new T.Scene(), eye = new T.PerspectiveCamera(72, 1, .06, 1400)
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.02; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; scene.fog = new T.FogExp2('#cfdbdc', .003)
  const sun = new T.DirectionalLight('#ffdfae', 3.9), sky = new T.HemisphereLight('#b4d2f0', '#c08a66', 1.95), size = phone ? 26 : 36; sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 190 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; scene.add(sun, sun.target, sky)
  const s = { r, scene, eye, sun, sky, scale: 1, fit() { const w = innerWidth, h = innerHeight; r.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 2) * s.scale); r.setSize(w, h, false); view.style.width = w + 'px'; view.style.height = h + 'px'; eye.aspect = w / h; eye.fov = w > h ? 68 : 80; eye.updateProjectionMatrix() },
    // The shadow map looks at the ground before the eye, in whole texels so that edges do not crawl
    light(at) { const f = new T.Vector3(0, 0, -1).applyQuaternion(eye.quaternion); f.y = 0; f.normalize(); const c = at.clone().addScaledVector(f, size * .55), k = size * 2 / sun.shadow.mapSize.x; const inv = new T.Matrix4().lookAt(SUN, new T.Vector3(), new T.Vector3(0, 1, 0)), q = c.clone().applyMatrix4(inv.clone().invert()); q.x = Math.round(q.x / k) * k; q.y = Math.round(q.y / k) * k; c.copy(q.applyMatrix4(inv)); sun.target.position.copy(c); sun.position.copy(c).addScaledVector(SUN, 95); sun.target.updateMatrixWorld() },
    // The hour: colours of the light and the haze. In the swamp the fog is thick
    hour() { sun.color.copy(NOW.light); sun.intensity = NOW.power; sky.color.copy(NOW.sky); sky.groundColor.copy(NOW.ground); sky.intensity = NOW.soft; const b = swampy(eye.position.x, eye.position.z); fogged += (b - fogged) * .02; if (Math.abs(b - fogged) > .6) fogged = b; NOW.fog = fogged; NOW.mist.copy(NOW.haze).lerp(MARSH, fogged * .5 * Math.min(1, NOW.power / 2)); scene.fog.color.copy(NOW.mist); scene.fog.density = NOW.thick + fogged * .021; r.toneMappingExposure = NOW.expose; const k = NOW.cave = cave(eye.position); if (k) { sun.intensity *= 1 - k; sky.intensity *= 1 - k * .66 } },
    draw() { s.hour(); s.light(eye.position); r.render(scene, eye) } }
  s.fit(); addEventListener('resize', s.fit); return s
}
