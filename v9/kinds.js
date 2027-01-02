// What the picture of the game is made of: one row of numbers that the host fills 20 to 60 times a second. Everything that is drawn is read from it.
export const HEAD = 72, MAN = 20, PEOPLE = 4, THING = 8
// The van: 0 time, 1-3 place, 4-7 turn, then:
export const V = { speed: 8, rpm: 9, steer: 10, gas: 11, flags: 12, drop: 13, spin: 17, winch: 21, body: 37, engine: 38, wheel: 39, fuel: 43, stop: 44, along: 45, slip: 46, done: 50, clock: 51, wet: 52, gear: 53, clutch: 54, heat: 55, broke: 56, tape: 57, crank: 58, leaf: 59, lid: 60, small: 61, grime: 62, lift: 63, load: 64, raft: 65, haul: 66 }
// lift: how far the gate of the depot is up, load: kilograms in its basket; raft: where the ferry is (z), haul: how fast it goes
// Small things one can switch. leaf and lid: how far the door and the hatch stand open, 0 to 1; grime: mud on the windscreen
export const SMALL = { wipe: 1, lamp: 2, stove: 4 }
export const FLAG = { on: 1, brake: 2, lights: 4, horn: 8, braking: 16, back: 32, door: 64, lost: 128 }
// A winch, 8 numbers: state (0 on the bumper, 1 in a hand, 2 loose, 3 hooked), place of the hook, length, tension 0..1, motor, who
export const WINCH = 8, STOWED = 0, HELD = 1, LOOSE = 2, SET = 3, ROPE = 34
// A person, 20 numbers
export const M = { used: 0, x: 1, y: 2, z: 3, yaw: 4, pitch: 5, flags: 6, seat: 7, speed: 8, item: 9, hp: 10, emote: 11, far: 12, pace: 13, hook: 14, look: 15, down: 16, talk: 17, wound: 18, state: 19 }          // state: 1 poisoned, 2 drunk, 4 smoking, 8 in the claws of the eagle
// cab: walks in the camper's own space and leans with it
export const BIT = { ground: 1, down: 2, van: 4, out: 8, wet: 16, use: 32, cab: 64 }

// ---- The van, in its own metres: x right, y up from the floor, −z forward. One of its metres is BIG metres of the world. WIDE: how far the door turns on its hinges
export const BIG = 1.12, WIDE = 2.7
export const WHEELS = [[-.98, -1.95], [.98, -1.95], [-.98, 1.8], [.98, 1.8]], RADIUS = .5, SPRING = { top: -.02, long: .54 }
export const HOOKS = [{ x: 0, y: -.12, z: -3.28 }, { x: 0, y: -.12, z: 3.26 }], DOOR = { x: 1.12, z: -.62, half: .4 }
export const SEATS = [{ x: -.55, y: .5, z: -1.82, yaw: 0, name: 'Кермо' }, { x: .55, y: .5, z: -1.82, yaw: 0, name: 'Місце поруч' }, { x: -.72, y: .5, z: -1.02, yaw: Math.PI, name: 'Диванчик' }, { x: -.72, y: .5, z: .24, yaw: 0, name: 'Диванчик' },
  { x: -.62, y: .5, z: 2.05, yaw: 0, name: 'Ліжко' }, { x: 0, y: .5, z: 2.05, yaw: 0, name: 'Ліжко' }, { x: .62, y: .5, z: 2.05, yaw: 0, name: 'Ліжко' }]
// Boxes one bumps into: half sizes, then the middle
export const BOXES = [
  [1.12, .09, 3.02, 0, -.09, 0], [1.1, .15, .12, 0, -.13, -3.1], [1.1, .15, .1, 0, -.13, 3.1], [1.12, .05, 1.84, 0, 2.03, -1.12],
  [.04, 1, 3, -1.1, 1, 0], [.04, 1, .98, 1.1, 1, -2.02], [.04, 1, 1.61, 1.1, 1, 1.39], [.04, .06, .4, 1.1, 1.94, -.62], [1.1, 1, .05, 0, 1, -2.98], [1.1, 1, .05, 0, 1, 2.98],
  // The kitchen and the fridge on the right; on the left the cupboard, the table and its two benches; the bed across the back
  [.28, .43, .6, .8, .43, .46], [.28, .98, .26, .8, .98, 1.32], [.28, .98, .44, -.8, .98, .94], [.34, .03, .32, -.74, .74, -.38], [.36, .22, .2, -.72, .22, -1.06], [.36, .22, .2, -.72, .22, .28], [1.06, .24, .6, 0, .24, 2.4],
  [1.06, .445, .24, 0, .445, -2.77], [.25, .2, .24, -.55, .2, -1.82], [.25, .2, .24, .55, .2, -1.82], [.2, .03, .38, 1.28, -.4, -.62],
  // The roof round the hatch, and what is tied down on it
  [1.12, .05, .72, 0, 2.03, 2.24], [.31, .05, .4, -.81, 2.03, 1.12], [.41, .05, .4, .71, 2.03, 1.12], [.36, .13, .36, 0, 2.24, .2], [.43, .13, .25, -.3, 2.27, -2.2], [.3, .1, .23, .45, 2.24, -2.2], [.62, .13, .13, 0, 2.27, 2.1],
  // The cup holder between the seats
  [.14, .21, .17, .08, .21, -2.36]]
// The hatch: the middle of the hole and half its side. Ladders: where one hangs on it, how low and how high it goes, which way one steps off at the top; the first needs the open hatch
export const HATCH = { x: -.1, z: 1.12, half: .4 }, LADDERS = [{ x: -.17, z: 1.12, low: 0, top: 2.1, out: [1, 0], face: [-1, 0], hatch: true }, { x: -1.48, z: 2.72, low: -1.35, top: 2.1, out: [1, 0], face: [1, 0] }]
export const STOVE = { x: .8, y: .9, z: .66 }

// ---- Things to carry. size: half a box { x, y, z }, or r and h for a can; mass in kilograms
const plank = { name: 'Дошка', shape: 'box', size: [.33, .05, 2.8], mass: 18, along: true }, meat = { name: 'Котлета', shape: 'can', size: [.075, .025], mass: .3, eat: 45 }
export const TYPES = {
  plank, log: { name: 'Колода', shape: 'log', size: [.3, 3.1], mass: 700, heavy: true }, hammer: { name: 'Молоток', shape: 'box', size: [.05, .035, .16], mass: 1.2 }, scrap: { name: 'Залізяка', shape: 'box', size: [.17, .02, .24], mass: 2.5 },
  stone: { name: 'Камінь', shape: 'rock', size: [.32], mass: 32, form: 1 }, slab: { name: 'Важкий камінь', shape: 'rock', size: [.42], mass: 55, form: 3 }, boulder: { name: 'Брила', shape: 'rock', size: [1.05], mass: 2100, form: 2, heavy: true },
  rubble: { name: 'Уламок скелі', shape: 'rock', size: [.58], mass: 420, form: 2, heavy: true }, wreck: { name: 'Стара машина', shape: 'box', size: [.84, .52, 2.02], mass: 1050, heavy: true },
  cobble: { name: 'Кругляк', shape: 'rock', size: [.11], mass: 2.4, form: 4 }, door: { name: 'Двері кемпера', shape: 'box', size: [.47, 1.1, .045], mass: 18, part: 0 }, tail: { name: 'Задня стінка', shape: 'box', size: [1.17, 1.12, .07], mass: 34, part: 1, along: false },
  beer: { name: 'Пиво', shape: 'can', size: [.036, .065], mass: .5, eat: 4 }, smokes: { name: 'Цигарки', shape: 'box', size: [.045, .06, .02], mass: .1, eat: 0, smoke: true },
  oil: { name: 'Олива', shape: 'can', size: [.085, .12], mass: 1.8 }, fuel: { name: 'Каністра', shape: 'box', size: [.09, .17, .13], mass: 5 }, wheel: { name: 'Запаска', shape: 'can', size: [.4, .12], mass: 14 },
  meat, soda: { name: 'Газованка', shape: 'can', size: [.034, .06], mass: .35, eat: 15 }, kit: { name: 'Аптечка', shape: 'box', size: [.15, .1, .08], mass: 1.5, eat: 100 }, ball: { name: 'М’яч', shape: 'ball', size: [.12], mass: .45 },
  box: { name: 'Холодильник', shape: 'box', size: [.26, .17, .17], mass: 4 }, chair: { name: 'Стілець', shape: 'box', size: [.24, .3, .24], mass: 3 }, radio: { name: 'Радіо', shape: 'box', size: [.15, .1, .06], mass: 1.6 }
}
// What fits into one hand
export const single = k => !k.along && k.mass < 3 && Math.max(...k.size) < .18
// Which things there are. in: they start in the van, at: along the road { s, a }
export const THINGS = [
  { type: 'log', road: 'log' }, { type: 'plank', road: 'pile', n: 0 }, { type: 'plank', road: 'pile', n: 1 }, { type: 'plank', road: 'pile', n: 2 },
  { type: 'hammer', in: [.74, .92, .24] }, { type: 'scrap', in: [-.92, .05, -.36] }, { type: 'scrap', in: [-.92, .1, -.36] }, { type: 'scrap', road: 'gap', a: 3.2 }, { type: 'oil', in: [.6, .7, 2.5] }, { type: 'fuel', road: 'camp', a: -2.6, f: 7 }, { type: 'wheel', in: [.1, .75, 2.6] },
  { type: 'meat', in: [-.62, .82, -.5] }, { type: 'meat', in: [-.85, .82, -.5] }, { type: 'meat', in: [-.62, .82, -.27] }, { type: 'meat', in: [-.85, .82, -.27] }, { type: 'soda', in: [-.98, .86, -.6] }, { type: 'soda', in: [-.5, .86, -.62] }, { type: 'kit', in: [-.5, .62, 2.3] },
  { type: 'ball', road: 'camp', a: 2.7, f: 5 }, { type: 'box', road: 'camp', a: 3.6, f: 2 }, { type: 'chair', road: 'camp', a: 3.9, f: 4.4 }, { type: 'chair', road: 'camp', a: 5.6, f: 3.4 }, { type: 'radio', in: [.12, 1.02, -2.8], turn: Math.PI }, { type: 'scrap', road: 'bank', a: 3.4 },
  ...[['boulder', -2.85, .2, 0], ['boulder', .05, -.2, 0], ['boulder', 3, .3, 0], ['slab', 1.3, -1.2, 0], ['slab', -3.1, .7, 0], ['slab', 3.4, -.3, 0], ['stone', -.6, -1.3, 0], ['stone', .9, -1.1, 0], ['stone', -2.5, -1, 0], ['stone', 2.7, 1.9, 0], ['stone', .2, .9, .3], ['stone', -.7, .2, .75], ['stone', 1, -.2, .7]].map(([type, a, f, up]) => ({ type, road: 'fall', a, f, up }))]
THINGS.push({ type: 'door', part: 0 }, { type: 'tail', part: 1 }, { type: 'beer', in: [-.98, .9, -.2] }, { type: 'beer', in: [-.98, .9, -.36] }, { type: 'beer', in: [-.5, .9, -.15] }, { type: 'smokes', in: [.5, .99, -2.72] },
  ...[['fall', 4.2, 9], ['top', 3.6, 12], ['top', 3.8, 12.6], ['ledge', -2.6, 6], ['gap', 3.4, 40], ['gap', -3.2, 44], ['gap', 3, 52], ['dry', 3.2, 30], ['dry', -3, 60], ['dry', 3.3, 96], ['dry', -3.1, 140], ['ridge', 3, -22]].map(([road, a, f]) => ({ type: 'cobble', road, a, f, loose: true })),
  // Worth a walk: in the barn and by the hut on the ice
  { type: 'fuel', road: 'dry', a: -30, f: 90, loose: true }, { type: 'scrap', road: 'dry', a: -33, f: 95, loose: true }, { type: 'oil', road: 'top', a: 13, f: 43, loose: true })
// The northern half. Stones for the basket at the gate, wrecks in the cut, a beam and stones in the tunnel, stones that wait on the mountain, planks for the trestle, and what people have left at the station, the ferry and the lighthouse
THINGS.push(...[['stone', -7.6, -5.2], ['stone', -8.7, -7.6], ['stone', -6.9, -9], ['stone', -9.6, -4.4], ['slab', -8.3, -11]].map(([type, a, f]) => ({ type, road: 'gate', a, f, loose: true })),
  ...[[-2.5, -4.2, .45], [1.7, -2, -.75], [-.9, 3.2, 1.25], [2.9, 5.2, .2]].map(([a, f, yaw], look) => ({ type: 'wreck', road: 'jam', a, f, yaw, look })),
  { type: 'log', road: 'hole', a: .2, f: 47 }, ...[['slab', -1.5, 43], ['stone', .6, 42], ['slab', 1.9, 50], ['stone', -.7, 51.5], ['stone', 2.1, 44.5]].map(([type, a, f]) => ({ type, road: 'hole', a, f, loose: true })),
  ...[[15, -5, 0, 2.6], [17, 2, .5, .6], [15.5, 8, 1.1, 1.8], [18.5, -1, 1.7, -.9], [16, 5, 2.4, .1]].map(([a, f, wait, rest]) => ({ type: 'rubble', road: 'slide', a, f, wait, rest, loose: true })), ...[0, 1, 2].map(n => ({ type: 'plank', road: 'span', a: -3.6 + n * .5, f: -55 })),
  ...[['fuel', 'end', -8.6, 5], ['fuel', 'end', -8.9, 7.2], ['oil', 'end', -9.4, 4], ['scrap', 'gate', 8, -6], ['scrap', 'gate', 8.4, -6.6], ['wheel', 'gate', 9, -3], ['scrap', 'pier', 4.6, -19], ['fuel', 'pier', 5.2, -18], ['meat', 'pier', -5, -21], ['soda', 'pier', -5.4, -20.6], ['oil', 'span', 4, -57], ['scrap', 'span', 4.4, -58], ['kit', 'brow', -4.2, 14], ['soda', 'brow', -4.6, 14.6], ['ball', 'finish', 5, -6], ['meat', 'finish', -5.5, -2], ['soda', 'finish', -5.2, -3],
    ['cobble', 'night', 3.6, 20], ['cobble', 'night', -3.8, 26], ['cobble', 'beam', 3.5, 14], ['cobble', 'span', 3.4, -50], ['cobble', 'brow', 3.6, 6], ['cobble', 'bend', -3.5, 30]].map(([type, road, a, f]) => ({ type, road, a, f, loose: true })))
// ---- Who lives here. road and f: where along the road, a: how far to the right. A beast in a frame: type + 1 or 0, place, heading, state, steps, how far the state has come
export const BEAST = 8, BEASTS = [{ type: 'bear', road: 'gap', f: 84, a: 13 }, { type: 'bear', road: 'ridge', f: -62, a: -10 }, { type: 'moose', road: 'dry', f: 64, a: .4 }, { type: 'eagle', road: 'ledge', f: 8, a: 0 }, { type: 'eagle', road: 'ridge', f: 6, a: 0 }, ...[0, 1, 2].map(n => ({ type: 'wolf', road: 'dry', f: 226 + n * 5, a: n % 2 ? 15 : -15, n })),
  ...[['fall', 12, 4.3], ['top', 7, 4], ['gap', -16, -4.4], ['swamp', 18, -4.4], ['swamp', 72, 4.6], ['swamp', 116, 4.2], ['brow', 22, 4.3], ['foot', 34, -4.2]].map(([road, f, a]) => ({ type: 'snake', road, f, a })),
  { type: 'bear', road: 'bend', f: 34, a: 17 }, { type: 'moose', road: 'down', f: 26, a: .5 }, { type: 'eagle', road: 'span', f: 64, a: 0 }, ...[0, 1, 2].map(n => ({ type: 'wolf', road: 'night', f: 44 + n * 5, a: n % 2 ? 16 : -16, n }))]
export const KIND = ['bear', 'moose', 'eagle', 'wolf', 'snake'], NB = BEASTS.length, CALM = 0, ALERT = 1, CHASE = 2, HIT = 3, EAT = 4, FLEE = 5, DOWN = 6, CARRY = 7
export const N = THINGS.length, SIZE = HEAD + PEOPLE * MAN + N * THING + NB * BEAST, beastAt = i => HEAD + PEOPLE * MAN + N * THING + i * BEAST, manAt = i => HEAD + i * MAN, thingAt = i => HEAD + PEOPLE * MAN + i * THING
