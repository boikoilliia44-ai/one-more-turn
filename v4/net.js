// Several devices in one game. The host runs the rules, guests send what they press and receive the picture as numbers.
// Devices meet at a small service, then try to talk directly (WebRTC). Until that works, or if it never does, messages go through the service.
import { HEAD, MAN, THING, PEOPLE, N, NB, BEAST, beastAt } from './kinds.js'

export const RELAY = globalThis.RELAY_URL || 'wss://para-link.green-horizon.workers.dev', VERSION = 4, GAME = 'turn'
export const FRAMES = 1, EVENTS = 2, INPUT = 3, ACT = 4, SIGNAL = 5, HELLO = 6, WELCOME = 7, SORRY = 8
const enc = new TextEncoder(), dec = new TextDecoder()
export const newCode = () => { let s = ''; while (s.length < 6) { const v = crypto.getRandomValues(new Uint8Array(1))[0]; if (v < 250) s += v % 10 } return s }
export const cleanCode = t => { t = String(t || '').trim(); const m = t.match(/#([^#]+)$/); t = (m ? m[1] : t).replace(/[^0-9]/g, ''); return t.length === 6 ? t : '' }
export const json = v => enc.encode(JSON.stringify(v)), parse = b => { try { return JSON.parse(dec.decode(b)) } catch { return null } }

// on: ready(id), joined(id), left(id), message(id, type, bytes), refused(why), lost()
export function connect(code, host, on, direct = !globalThis.NO_DIRECT) {
  const key = Array.from(crypto.getRandomValues(new Uint8Array(12)), v => v.toString(16).padStart(2, '0')).join(''), peers = new Map()
  let ws = null, dead = false, wait = 600, beat = 0, heard = 0, met = false
  const relay = (id, type, data) => { if (ws?.readyState !== 1 || type === FRAMES && ws.bufferedAmount > 60000) return; const b = new Uint8Array(2 + data.length); b[0] = id; b[1] = type; b.set(data, 2); ws.send(b) }
  function peer(id) { let p = peers.get(id); if (!p) peers.set(id, p = { id, pc: null, fast: null, sure: null, ice: [], tries: 0, turn: Promise.resolve() }); return p }
  function drop(p) { const pc = p.pc; p.pc = p.fast = p.sure = null; p.ice = []; try { pc?.close() } catch {} }
  function gone(id) { const p = peers.get(id); if (p) { drop(p); peers.delete(id) } on.left?.(id) }
  function wire(p) {
    drop(p); const pc = p.pc = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] })
    const channel = c => { c.binaryType = 'arraybuffer'; c.onopen = () => { if (p.pc === pc) p[c.label] = c }; c.onclose = () => { if (p[c.label] === c) p[c.label] = null }; c.onmessage = e => { const b = new Uint8Array(e.data); on.message(p.id, b[0], b.subarray(1)) } }
    pc.onicecandidate = e => { if (e.candidate && p.pc === pc) relay(p.id, SIGNAL, json({ c: e.candidate })) }
    // A lost way (the phone goes from Wi-Fi to the mobile network) is given up after a moment, not when the browser says so half a minute later
    pc.onconnectionstatechange = () => { const is = () => p.pc === pc && pc.connectionState; if (is() === 'failed') again(p); else if (is() === 'disconnected') setTimeout(() => is() === 'disconnected' && again(p), 1500) }
    pc.ondatachannel = e => channel(e.channel); return { pc, channel }
  }
  // Back to the service for now. The host tries the direct way again a little later
  function again(p) { drop(p); if (!host) return relay(p.id, SIGNAL, json({ again: 1 })); if (peers.get(p.id) === p && p.tries++ < 3) setTimeout(() => peers.get(p.id) === p && !p.pc && offer(p), 1500 * p.tries) }
  async function offer(p) { if (!direct || typeof RTCPeerConnection === 'undefined') return; try { const { pc, channel } = wire(p); channel(pc.createDataChannel('fast', { ordered: false, maxRetransmits: 0 })); channel(pc.createDataChannel('sure')); await pc.setLocalDescription(await pc.createOffer()); relay(p.id, SIGNAL, json({ d: pc.localDescription })) } catch (e) { if (peers.get(p.id) === p) console.info('direct', e) } }
  // One after another: a new offer never meets a half finished answer
  const signal = (p, m) => { p.turn = p.turn.then(() => answer(p, m)) }
  async function answer(p, m) {
    if (!m || dead || typeof RTCPeerConnection === 'undefined') return; if (m.again) return host ? again(p) : undefined
    try {
      if (m.d?.type === 'offer') { const { pc } = wire(p); await pc.setRemoteDescription(m.d); await pc.setLocalDescription(await pc.createAnswer()); relay(p.id, SIGNAL, json({ d: pc.localDescription })) }
      else if (m.d) await p.pc?.setRemoteDescription(m.d)
      if (m.c) { if (p.pc?.remoteDescription) await p.pc.addIceCandidate(m.c); else p.ice.push(m.c) } else for (const c of p.ice.splice(0)) await p.pc?.addIceCandidate(c)
    } catch (e) { if (!dead && peers.get(p.id) === p) { console.info('direct', e); again(p) } }
  }
  function open() {
    if (dead) return; const s = ws = new WebSocket(`${RELAY}/room/${code}?as=${host ? 'host' : 'guest'}&key=${key}`); s.binaryType = 'arraybuffer'
    const over = () => { if (ws !== s) return; ws = null; clearInterval(beat); if (dead) return; on.lost?.(); setTimeout(open, wait); wait = Math.min(8000, wait * 1.8) }
    s.onopen = () => { heard = performance.now(); beat = setInterval(() => { if (performance.now() - heard > 30000) { s.close(); return over() } s.send('i') }, 10000) }
    s.onclose = s.onerror = over
    s.onmessage = e => {
      if (ws !== s) return; heard = performance.now()
      if (typeof e.data !== 'string') { const b = new Uint8Array(e.data), id = host ? b[0] : 0; if (b[1] === SIGNAL) return signal(peer(id), parse(b.subarray(2))); return on.message(id, b[1], b.subarray(2)) }
      if (e.data === 'o') return; const m = parse(enc.encode(e.data)); if (!m) return
      if (m.t === 'you') { wait = 600; if (met && host) { for (const p of peers.values()) p.seen = false; setTimeout(() => { for (const p of [...peers.values()]) if (!p.seen) gone(p.id) }, 1500) } met = true; on.ready?.(m.id) }
      else if (m.t === 'in') { const p = peer(m.id); p.tries = 0; p.seen = true; on.joined?.(m.id); offer(p) }
      else if (m.t === 'out') gone(m.id)
      else if (m.t === 'host') on.ready?.(-1); else if (m.t === 'hostgone') on.lost?.()
      else if (m.t === 'nohost' && met) { /* the host is on the way back: try again */ } else if (m.t === 'full' || m.t === 'nohost' || m.t === 'taken') { dead = true; on.refused?.(m.t) }
    }
  }
  open()
  return {
    send(id, type, data, fast = false) { const p = peers.get(id), c = p && (fast ? p.fast : p.sure); if (c?.readyState === 'open') { if (fast && c.bufferedAmount > 60000) return; const b = new Uint8Array(1 + data.length); b[0] = type; b.set(data, 1); try { c.send(b); return } catch {} } relay(id, type, data) },
    // The same picture for everyone: one message through the service is enough for all who are not connected directly
    all(ids, type, data) { let rest = 0; for (const id of ids) if (peers.get(id)?.fast?.readyState === 'open') this.send(id, type, data, true); else rest++; if (rest) relay(255, type, data) },
    direct: id => peers.get(id)?.fast?.readyState === 'open',
    // The last word goes through the service: a direct channel would be closed before it is through
    bye(type, data) { relay(host ? 255 : 0, type, data); this.close() },
    close() { dead = true; clearInterval(beat); for (const p of peers.values()) drop(p); ws?.close() }
  }
}

// ---- Packing a frame: the camper and the people whole, of the things only what has moved, and a few others in turn
const TOP = HEAD + PEOPLE * MAN, MASK = Math.ceil(N / 8), UNIT = 32000
export function packer() {
  const sent = new Float32Array(N * 8); let round = 0
  return F => {
    const v = new DataView(new ArrayBuffer(HEAD * 4 + 1 + PEOPLE * MAN * 4 + MASK * 2 + N * 20 + NB * (1 + BEAST * 4))); let p = 0; for (let i = 0; i < HEAD; i++, p += 4) v.setFloat32(p, F[i], true)
    let who = 0; for (let i = 0; i < PEOPLE; i++) if (F[HEAD + i * MAN]) who |= 1 << i; v.setUint8(p++, who); for (let i = 0; i < PEOPLE; i++) if (who >> i & 1) for (let k = 0; k < MAN; k++, p += 4) v.setFloat32(p, F[HEAD + i * MAN + k], true)
    const mask = p, state = p + MASK; p += MASK * 2; round = (round + 1) % 10
    for (let i = 0; i < N; i++) {
      const o = TOP + i * THING; if (F[o]) v.setUint8(state + (i >> 3), v.getUint8(state + (i >> 3)) | 1 << (i & 7)); if (!F[o]) continue
      let d = 0; for (let k = 0; k < 8; k++) d = Math.max(d, Math.abs(F[o + k] - sent[i * 8 + k])); if (d < .002 && i % 10 !== round) continue; for (let k = 0; k < 8; k++) sent[i * 8 + k] = F[o + k]
      v.setUint8(mask + (i >> 3), v.getUint8(mask + (i >> 3)) | 1 << (i & 7)); for (let k = 1; k < 4; k++, p += 4) v.setFloat32(p, F[o + k], true); for (let k = 4; k < 8; k++, p += 2) v.setInt16(p, F[o + k] * UNIT * (F[o] === 2 ? .5 : F[o] === 3 ? .75 : 1), true)
    }
    for (let i = 0; i < NB; i++) { const o = beastAt(i); v.setUint8(p++, F[o]); if (F[o]) for (let k = 1; k < BEAST; k++, p += 4) v.setFloat32(p, F[o + k], true) }
    return new Uint8Array(v.buffer, 0, p)
  }
}
export function unpack(b, G) {
  const v = new DataView(b.buffer, b.byteOffset, b.length); let p = 0; for (let i = 0; i < HEAD; i++, p += 4) G[i] = v.getFloat32(p, true)
  const who = v.getUint8(p++); for (let i = 0; i < PEOPLE; i++) if (who >> i & 1) for (let k = 0; k < MAN; k++, p += 4) G[HEAD + i * MAN + k] = v.getFloat32(p, true); else G[HEAD + i * MAN] = 0
  const mask = p, state = p + MASK; p += MASK * 2
  for (let i = 0; i < N; i++) { const o = TOP + i * THING, bit = 1 << (i & 7); if (!(v.getUint8(state + (i >> 3)) & bit)) G[o] = 0; else if (!G[o]) G[o] = 1; if (!(v.getUint8(mask + (i >> 3)) & bit)) continue
    for (let k = 1; k < 4; k++, p += 4) G[o + k] = v.getFloat32(p, true); let l = 0; for (let k = 4; k < 8; k++, p += 2) { const q = v.getInt16(p, true) / UNIT; G[o + k] = q; l += q * q } l = Math.sqrt(l) || 1; G[o] = l < .62 ? 2 : l < .87 ? 3 : 1; for (let k = 4; k < 8; k++) G[o + k] /= l }
  for (let i = 0; i < NB; i++) { const o = beastAt(i); G[o] = v.getUint8(p++); if (G[o]) for (let k = 1; k < BEAST; k++, p += 4) G[o + k] = v.getFloat32(p, true) }
  return G
}
// What a guest wants, 12 numbers with half a kilobyte a second to spare
export const packWish = m => { const f = new Float32Array([m.x, m.y, m.yaw, m.pitch, m.far, m.clutch || 0, m.auto ? 1 : 0]); return new Uint8Array(f.buffer) }
export const readWish = b => { if (b.length < 28) return null; const v = new DataView(b.buffer, b.byteOffset, b.length), n = i => { const x = v.getFloat32(i * 4, true); return Number.isFinite(x) ? x : 0 }; return { x: n(0), y: n(1), yaw: n(2), pitch: n(3), far: n(4), clutch: n(5), auto: n(6) > .5 } }
