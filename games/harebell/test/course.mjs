// node games/harebell/test/course.mjs
import { Game, LW, speedAt, autopilot, worldsOf } from '../src/rules.js';
import { HOME, BEYOND, LIKES, alike } from '../src/lands.js';

// A border never leads to the same world, or to one that looks like it, the
// green country is never far, and all fourteen have been seen before long.
for (let seed = 1; seed <= 200; seed++) {
  const L = worldsOf(seed); L.at(12000);
  const names = L.list.map((w) => w.name);
  for (let i = 1; i < names.length; i++) {
    const [a, b] = [names[i - 1], names[i]];
    if (a === b || alike(a, b)) throw Error(`${a} leads to ${b}: seed ${seed}`);
    if (HOME.includes(a) && HOME.includes(b)) throw Error(`Home twice in a row: seed ${seed}`);
    if (i > 1 && names.slice(i - 2, i + 1).every((n) => BEYOND.includes(n))) throw Error(`Too long away from home: seed ${seed}`);
  }
  if (new Set(names.slice(0, 20)).size !== HOME.length + BEYOND.length) throw Error(`A world is missing: seed ${seed}`);
}

for (const name of Object.keys(LIKES)) if (!BEYOND.includes(name)) throw Error(`Unknown world: ${name}`);

// Approach each non-fair gift in its own lane, without a clover or boosts.
// Use real collision and pickup rules, including the other half of a fork.
const course = new Game();
const seen = new Set();
for (let seed = 1; seed <= 500; seed++) {
  course.reset(seed, { teach: seed % 3 === 0 });
  while (course.genZ < 5200) course.segment();
  for (const gift of course.gifts) {
    if (gift.fair) continue;
    const { lane, z } = gift, speed = speedAt(z);
    const g = new Game();
    g.calm = false;
    g.genZ = Infinity;
    g.coins = [];
    g.items = course.items.filter(o => (o.lane === lane || o.type === 'brook') &&
      o.z + o.len >= z - speed * .4 && o.z < z + 2);
    g.gifts = course.gifts.filter(o => o.z === z).map(o => ({ ...o }));
    const mound = g.items.find(o => o.type === 'barrow' && o.z <= z && o.z + o.len >= z);
    g.z = mound ? mound.z - 1 : z - speed * .4;
    g.x = lane * LW;
    g.lane = g.wasLane = lane;
    const obstacle = g.items.find(o => o.type !== 'barrow');
    let acted = false;
    while (g.z < z + 1.5 && g.state === 'run') {
      if (!acted && !mound && obstacle && g.z > obstacle.z + obstacle.len / 2 - speed * .31) {
        if (obstacle.type === 'dolmen') g.duck();
        else g.jump();
        acted = true;
      }
      g.update(1 / 120);
    }
    const taken = g.events.filter(e => e.type === 'gift');
    if (g.state !== 'run' || taken.length !== 1 || taken[0].kind !== gift.kind || g.gifts.some(o => !o.got)) {
      throw Error(`Unreachable or duplicate gift: seed ${seed}, lane ${lane}, z ${z}`);
    }
    seen.add(mound ? 'ridge' : obstacle?.type ?? 'grass');
    if (gift.choice) seen.add('choice');
  }
}
// Let the careful runner play whole runs. It has to get through nearly all of
// them, and meet everything there is on the way.
const met = {};
let fell = 0;
for (let seed = 1; seed <= 60; seed++) {
  const g = new Game();
  g.reset(seed);
  for (let i = 0; i < 120 * 90 && g.state === 'run'; i++) {
    autopilot(g);
    g.update(1 / 120);
    for (const e of g.events) met[e.kind ?? e.type] = true;
    if (g.dream && g.items.length) throw Error(`Something in the way over the sky: seed ${seed}`);
    for (const o of g.items) met[o.type] = true;
    g.events.length = 0;
  }
  if (g.state !== 'run') fell++;
}
if (fell > 3) throw Error(`The careful runner fell in ${fell} of 60 runs`);
for (const kind of ['leveret', 'moon', 'dream', 'wake', 'hole', 'roller', 'close']) {
  if (!met[kind]) throw Error(`Never met: ${kind}`);
}

for (const kind of ['ridge', 'grass', 'wall', 'dolmen', 'brook', 'choice']) {
  if (!seen.has(kind)) throw Error(`Missing gift route: ${kind}`);
}
