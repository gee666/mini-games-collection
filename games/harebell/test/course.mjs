// node games/harebell/test/course.mjs
import { Game, LW, speedAt } from '../src/rules.js';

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
for (const kind of ['ridge', 'grass', 'wall', 'dolmen', 'brook', 'choice']) {
  if (!seen.has(kind)) throw Error(`Missing gift route: ${kind}`);
}
