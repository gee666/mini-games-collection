// Hare Runner, the rules: three paths over the hills, what stands on them, and
// the hare. Nothing here draws.
//
// Lengths are in paces. z runs along the paths, x across them (the paths are
// at -LW, 0 and LW) and y is height above the grass.
//
//   wall     low, in one path          jump it
//   dolmen   a stone table             duck under it
//   stone    a standing stone          go round it
//   barrow   a long green mound        go round it, or run up its ramp and along the top
//   brook    crosses all three paths   jump it
//   hole     planks gone from a pier   jump it, or go round
//   roller   a bale rolling this way   jump it, or go round
//
// Gifts lie on the paths now and then: a clover takes one knock, a wisp calls
// the stars in, a dandelion seed carries the runner over everything for a few
// seconds, and a toadstool makes every jump high enough to land on a barrow.
//
// Leverets sit waiting on the paths. One that is found runs along behind, and
// every one of them raises what a star is worth: with three, four times as much.
// A knock that the clover takes frightens one of them off.
//
// Moons lie on the paths as well. The third opens a gate over all three paths,
// and behind it the way goes over the sky for a while, where nothing hurts.
//
// The game fills `events` as things happen; main.js turns them into sound and
// sparks and then empties the list.

import { Lands, LIKES } from './lands.js?v=51980154';

export const LW = 1.2;      // from one path to the next
export const BH = 1.8;      // height of a barrow
export const RAMP = 3.2;    // length of a barrow's ramp
export const BROOK = 1.7;   // width of a brook
const G = 29, JUMP = 9.35;  // 1.5 paces high, .64 seconds in the air
const SLIDE = .91;
const CLOVER_COST = 24;
const SPEED0 = 8.6, SPEED1 = 19;
const BUFFER = .19, EDGE_GRACE = .12;
export const FLY_T = 5, FLY_H = 3.1;   // a flight: seconds, and how high
export const DREAM_T = 13;             // seconds on the road over the sky
export const MOONS = 3, YOUNG = 3;     // moons to a gate, and how many leverets can follow
export const ROLL = 4.2;               // how fast a bale comes this way
export const HIGH_T = 10, HIGH = 1.42;  // high jumps: seconds, and how much harder the push

export const speedAt = (dist) => Math.min(SPEED1, SPEED0 + dist * 0.0042);

export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Which world lies where in the run with this seed. It has a chance of its own,
// so that the course does not depend on it.
export const worldsOf = (seed) => new Lands(makeRng(seed * 31 + 5));

// Fisher-Yates keeps mirrored routes equally likely on every engine.
function shuffled(values, rnd) {
  const a = values.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export class Game {
  constructor() { this.best = 0; this.events = []; this.reset(1, { calm: true }); }

  // calm: nothing in the way, only stars. The title screen runs like that.
  // teach: the first three things are one of each kind, with room to learn.
  // Without teach the player has been here before: every kind of thing may
  // come from the first paces on, in an order the seed decides, so no two runs
  // open alike.
  reset(seed = (Math.random() * 2 ** 31) | 0, { calm = false, teach = false } = {}) {
    this.rnd = makeRng(seed);
    this.calm = calm; this.teach = teach;
    this.lands = worldsOf(seed);
    this.state = 'run';
    this.z = 0; this.speed = SPEED0;
    this.lane = 0; this.x = 0; this.y = 0; this.vy = 0;
    this.air = false; this.dive = false; this.slide = 0; this.bump = 0; this.bumpDir = 0;
    this.wasLane = 0;
    this.jumpBuffer = 0; this.edgeGrace = 0;
    this.rescuedAt = null; this.cloverAt = -10;
    this.safe = 0;                  // seconds during which nothing can hurt
    this.clover = false; this.wisp = 0; this.fly = 0; this.high = 0;
    // The first ribbon teaches the clover. Later saves need a full wreath.
    this.charge = 0; this.cost = 6;
    this.stars = 0; this.run = 0; this.runAt = -9; this.time = 0;
    this.items = []; this.coins = []; this.gifts = [];
    this.points = 0; this.young = 0; this.moons = 0;
    this.waters = [];               // lochs, where the paths go over on planks
    this.gate = null; this.dream = null;
    this.fromLane = 0; this.leftAt = -9;
    this.youngAt = teach ? 150 : 60 + this.rnd() * 50;
    this.moonAt = teach ? 170 : 70 + this.rnd() * 40;
    this.genZ = calm ? 14 : teach ? 34 : 30 + this.rnd() * 14; this.sinceGift = this.rnd() * 250; this.lastKind = '';
    this.nextFair = teach ? 110 : 100 + this.rnd() * 60;
    this.early = teach ? 1 : 0.15;   // how long barrows and brooks wait
    this.overT = 0; this.cause = ''; this.lessonEnd = 0;
    this.events.length = 0;
    if (teach) this.lesson();
    else if (!calm) this.line(0, 7, 7);
    this.fill();
  }

  get mult() { return 1 + this.young; }
  get score() { return Math.floor(this.z) + this.points; }
  get ducking() { return this.slide > 0; }

  // ------------------------------------------------------------ the course
  fill() {
    const n = this.coins.length;
    while (this.genZ < this.z + 190 && !this.gate && !this.dream) this.segment();
    if (this.coins.length !== n) this.coins.sort((a, b) => a.z - b.z);
  }
  barrowAt(lane, z) { return this.items.some((o) => o.type === 'barrow' && o.lane === lane && z > o.z - 2 && z < o.z + o.len + 2); }

  gap(z) { return Math.max(14, speedAt(z) * 1.16); }

  put(type, lane, z, more) { const it = Object.assign({ type, lane, z, len: 0, gone: false }, more); this.items.push(it); return it; }
  coin(lane, z, y = 0.5) { this.coins.push({ lane, x: lane * LW, z, y, got: false, pull: 0 }); }
  line(lane, z0, n, step = 1.5, y = 0.5) { for (let i = 0; i < n; i++) this.coin(lane, z0 + i * step, y); }
  // stars along the path of a jump that clears z
  arc(lane, z, y0 = 0) {
    const half = speedAt(z) * (JUMP / G);
    for (let i = -2; i <= 2; i++) { const u = i / 2.35; this.coin(lane, z + u * half, y0 + 0.55 + 1.05 * (1 - u * u)); }
  }

  lesson() {
    let z = this.genZ + 8;
    this.line(0, 10, 7);
    this.put('stone', 0, z); this.line(1, z - 6, 6);
    z += 26;
    for (const l of [-1, 0, 1]) this.put('wall', l, z, { v: l === 0 ? 1 : 0 });
    this.arc(1, z);
    z += 26;
    for (const l of [-1, 0, 1]) this.put('dolmen', l, z);
    this.line(1, z - 3, 5, 1.5, 0.35);
    this.lessonEnd = z + 3;
    this.genZ = z + 20;
  }

  segment() {
    const r = this.rnd, z0 = this.genZ, hard = Math.min(1, z0 / 2600);
    if (this.calm) { this.weave(z0, 14); this.genZ += 34; return; }
    // A lantern fair breaks up long runs. The first one offers a flight
    // on whichever path the player has chosen, later ones offer a choice.
    if (z0 >= this.nextFair) {
      const first = this.nextFair < 200;
      const z = z0 + 10;
      const kinds = first ? ['seed','seed','seed'] : shuffled(['wisp','seed','shroom'], r);
      for (const lane of [-1,0,1]) {
        this.line(lane,z-7,4);
        this.gifts.push({kind:kinds[lane+1],lane,z,y:.75,got:false,fair:true});
      }
      this.genZ = z + 18;
      this.nextFair = z + 390 + r()*125;
      this.sinceGift = 0;
      return;
    }
    this.offers = [];
    let pool = [['rows', 2.3], ['slalom', 1], ['fork', 1], ['echo', 1], ['stars', 1]];
    if (z0 > 140 * this.early) pool.push(['barrows', 2.2 + hard], ['chain', 2.4]);
    if (z0 > 320 * this.early) pool.push(['brook', 1]);
    if (z0 > 260 * this.early) pool.push(['rollers', 1.1]);
    if (z0 > 420 * this.early) pool.push(['loch', 1.5]);
    const like = LIKES[this.lands.name(z0)] || {};
    pool = pool.filter(([k]) => k !== this.lastKind || k === 'rows').map(([k, w]) => [k, w * (like[k] ?? 1)]);
    let pick = r() * pool.reduce((s, p) => s + p[1], 0), kind = pool[0][0];
    for (const [k, w] of pool) { if ((pick -= w) < 0) { kind = k; break; } }
    this.lastKind = kind;
    if (kind === 'slalom' || kind === 'fork' || kind === 'echo') {
      this.sequence(kind, hard);
    } else if (kind === 'rows') {
      const n = 3 + ((r() * 4) | 0);
      for (let i = 0; i < n; i++) { this.row(this.genZ, hard, [-1, 0, 1], false); this.genZ += this.gap(this.genZ) * (1 - 0.12 * hard * r()); }
    } else if (kind === 'barrows') this.barrows(hard);
    else if (kind === 'chain') this.chain(hard);
    else if (kind === 'loch') this.loch(hard);
    else if (kind === 'rollers') this.rollers(hard);
    else if (kind === 'brook') {
      if (r() < .45) this.crossing();
      else {
        this.stream(z0, Math.floor(r() * 3) - 1);
        this.genZ += this.gap(z0) * 1.2;
      }
    } else {
      this.weave(z0, 10 + Math.floor(r() * 6));
      this.genZ += 24;
    }
    this.sinceGift += this.genZ - z0;
    if (this.sinceGift > 205 && this.nextFair - this.genZ > 95 && r() < .65) {
      this.reward(z0);
      this.sinceGift = 0;
    } else if (z0 > this.youngAt && this.find('leveret')) this.youngAt = this.genZ + 150 + r() * 110;
    else if (z0 > this.moonAt && this.find('moon')) this.moonAt = this.genZ + 60 + r() * 60;
  }

  // Sets a leveret or a moon down somewhere along the marked ways of this segment.
  find(kind) {
    const latest = this.genZ - speedAt(this.genZ) * .5;
    const spots = this.offers.map((group) => group[0]).filter((s) => s.z <= latest && (kind === 'moon' || s.y < 1 || s.y > BH + .5));
    if (!spots.length) return false;
    const spot = spots[Math.floor(this.rnd() * spots.length)];
    this.gifts.push({ ...spot, kind, got: false });
    for (let j = this.coins.length - 1; j >= 0 && this.coins[j].z > spot.z - 40; j--) {
      const c = this.coins[j];
      if (c.lane === spot.lane && Math.abs(c.z - spot.z) < 1.35) this.coins.splice(j, 1);
    }
    return true;
  }

  // Three piers over open water, with planks gone here and there. Sometimes
  // they are gone from every pier at once and there is only the jump.
  loch(hard) {
    const r = this.rnd, z0 = this.genZ, n = 3 + Math.floor(r() * 3);
    let lane = Math.floor(r() * 3) - 1, z = z0 + 9;
    this.line(lane, z0 + 1, 4);
    for (let i = 0; i < n; i++) {
      const len = 2.1 + r() * .7, all = i > 0 && r() < .32;
      if (all) {
        for (const l of [-1, 0, 1]) this.put('hole', l, z, { len });
        this.arc(lane, z + len / 2);
        this.offers.push([{ lane, z: z + len / 2, y: 1.95 }]);
      } else {
        const next = lane === 0 ? (r() < .5 ? -1 : 1) : 0;
        this.put('hole', lane, z, { len });
        if (r() < .55 + .3 * hard) this.put('hole', -lane - next, z + (r() < .5 ? 0 : 1.5), { len });
        lane = next;
        this.line(lane, z - 1.5, 4);
        this.offers.push([{ lane, z: z + 1.5, y: .75 }]);
      }
      z += len + this.gap(z);
    }
    const end = z - this.gap(z) * .45;
    this.waters.push({ z: z0, len: end - z0 });
    this.genZ = end + this.gap(end) * .8;
  }

  // Bales come rolling down the paths. They only start once they are near, so
  // the stretch in front of the first one is left clear for them.
  rollers(hard) {
    const r = this.rnd, n = 2 + Math.floor(r() * 3);
    let z = this.genZ + 17, lane = Math.floor(r() * 3) - 1;
    this.line(lane, this.genZ + 2, 5);
    for (let i = 0; i < n; i++) {
      const two = r() < .4 + .35 * hard, others = shuffled([-1, 0, 1].filter((l) => l !== lane), r);
      this.put('roller', lane, z, { spin: r() * 6 });
      if (two) this.put('roller', others[0], z + r() * 2, { spin: r() * 6 });
      this.line(others[1], z - 3, 4);
      lane = others[r() < .5 ? 0 : 1];
      z += this.gap(z) * 1.35;
    }
    this.genZ = z;
  }

  // The third moon. What lies beyond the crest is taken up again and the gate
  // put there instead.
  openGate() {
    const cut = this.z + 76;
    this.items = this.items.filter((o) => o.z < cut);
    this.waters = this.waters.filter((o) => o.z < cut);
    this.gifts = this.gifts.filter((o) => o.z < cut);
    let z = cut;
    for (const o of [...this.items, ...this.waters]) z = Math.max(z, o.z + o.len);
    this.coins = this.coins.filter((c) => c.z < z);
    z += 22;
    for (const l of [-1, 0, 1]) this.line(l, z - 14, 7);
    this.coins.sort((a, b) => a.z - b.z);
    this.gate = { z };
    this.genZ = z;
  }

  // Through the gate: ribbons of stars over the sky, in shapes to follow.
  enterDream() {
    const r = this.rnd, z0 = this.gate.z, end = z0 + this.speed * DREAM_T;
    this.gate = null; this.moons = 0;
    this.items = []; this.gifts = []; this.waters = [];
    this.coins = this.coins.filter((c) => c.z < z0);
    this.dream = { z0, end, at: this.time };
    this.fly = 0; this.slide = 0;
    let lane = this.lane, z = z0 + this.speed * 1.1;
    while (z < end - this.speed * 1.5) {
      const p = r();
      if (p < .3) {                       // a leap
        for (let i = -4; i <= 4; i++) this.coin(lane, z + 5 + i * 1.3, .55 + 2.1 * (1 - (i / 4.6) ** 2));
        z += 13;
      } else if (p < .55) {               // all three abreast
        for (const l of [-1, 0, 1]) this.line(l, z + (l + 1) * .8, 4, 1.7);
        z += 11;
      } else {                            // a wave from side to side
        const dir = lane || (r() < .5 ? -1 : 1);
        for (const l of lane ? [lane, 0, -lane, 0] : [0, dir, 0, -dir]) { this.line(l, z, 3, 1.5); z += 6.2; lane = l; }
      }
    }
    this.coins.sort((a, b) => a.z - b.z);
    this.genZ = end + 34;
    this.line(0, end + 6, 8);
    this.coins.sort((a, b) => a.z - b.z);
    this.nextFair = Math.max(this.nextFair, end + 170);
    this.moonAt = end + 210; this.youngAt = Math.max(this.youngAt, end + 40);
    this.events.push({ type: 'dream' });
  }

  // Replace stars rather than hiding a gift behind them. A fork can offer
  // two different gifts, but taking one closes the other path's offer.
  reward(start) {
    const r = this.rnd, kinds = shuffled(['clover', 'wisp', 'seed', 'shroom'], r);
    const earliest = this.genZ - this.sinceGift + 165;
    // Leave half a second to react to the next segment, even at top speed.
    const latest = this.genZ - speedAt(this.genZ) * .5;
    const options = this.offers.filter(([spot]) => spot.z >= earliest && spot.z <= latest);
    const fork = options.find(group => group.length > 1);
    let group = fork && r() < .6 ? fork : options[Math.floor(r() * options.length)];
    if (!group || r() < .18) {
      group = [{ lane: Math.floor(r() * 3) - 1, z: latest, y: .75 }];
    }
    for (const [i, spot] of group.entries()) {
      this.gifts.push({ ...spot, kind: kinds[i], got: false, choice: group.length > 1 });
      for (let j = this.coins.length - 1; j >= 0 && this.coins[j].z >= start - 6; j--) {
        const c = this.coins[j];
        if (c.lane === spot.lane && Math.abs(c.z - spot.z) < 1.35) this.coins.splice(j, 1);
      }
    }
  }

  trail(lane, z, type) {
    if (type === 'wall') {
      this.arc(lane, z);
      return { lane, z, y: 1.95 };
    }
    const low = type === 'dolmen';
    this.line(lane, z - 3, 5, 1.5, low ? .35 : .5);
    // Keep the glow clear of the lintel.
    return { lane, z: z + (low ? 1.5 : 0), y: low ? .48 : .75 };
  }

  stream(z, lane) {
    this.put('brook', 0, z, { len: BROOK });
    const offer = [this.trail(lane, z + BROOK / 2, 'wall')];
    this.offers.push(offer);
    return offer;
  }

  // A dry high road across the water, or a jump for the lower ribbon.
  crossing() {
    const [high, low] = shuffled([-1, 0, 1], this.rnd);
    const z = this.genZ, mid = z + this.gap(z) * .8, end = mid + 6;
    this.put('barrow', high, z, { ramp: true, len: end - z, v: 1 });
    this.line(high, z + RAMP + 1, Math.floor((end - z - RAMP - 2) / 1.5), 1.5, BH + .5);
    const offer = this.stream(mid - BROOK / 2, low);
    offer.push({ lane: high, z: mid, y: BH + .75 });
    this.genZ = end + this.gap(end) * .9;
  }

  // Compose a short phrase around a moving path. Slaloms leave it open;
  // forks trade jump and duck between two lanes; echoes repeat a gate
  // before reversing it. A brook can take the place of an interior beat.
  sequence(kind, hard) {
    const r = this.rnd, lanes = shuffled([-1, 0, 1], r);
    const n = 3 + Math.floor(r() * 4);
    const water = this.genZ > 320 * this.early && r() < .23 ? 1 + Math.floor(r() * (n - 2)) : -1;
    let lane = lanes[0], dir = r() < .5 ? -1 : 1;
    let action = r() < .5 ? 'wall' : 'dolmen';
    for (let i = 0; i < n; i++) {
      const z = this.genZ, opposite = action === 'wall' ? 'dolmen' : 'wall';
      const others = lanes.filter(l => l !== lane);
      if (i === water) {
        this.stream(z, lane);
      } else {
        const types = [kind === 'slalom' ? null : action, kind === 'fork' ? opposite : action,
          r() < .55 + .2 * hard ? 'stone' : null];
        if (kind === 'slalom' && r() < .4) types[1] = 'stone';
        if (kind === 'echo' && i % 2) types[1] = types[2] ? null : opposite;
        // Shallow diagonals, with the marked path always on the beat.
        const spread = kind === 'fork' && !i ? 0 : r() * .14 * speedAt(z);
        const paths = [lane, ...others];
        for (let j = 0; j < 3; j++) {
          if (types[j]) this.put(types[j], paths[j], z + spread * j / 2, { v: Math.floor(r() * 3) });
        }
        if (r() < .58 || i === 0) {
          const offer = [this.trail(lane, z, types[0])];
          if (kind === 'fork' && i === 0) {
            offer.push(this.trail(others[0], z, opposite));
            for (const spot of offer) spot.z = z + 1.5;
          }
          this.offers.push(offer);
        }
      }
      if (kind !== 'echo' || i % 2) action = opposite;
      if (kind !== 'fork' || r() < .35) {
        if (Math.abs(lane + dir) > 1) dir *= -1;
        lane += dir;
      }
      this.genZ += this.gap(z) * (1 - .05 * hard * r());
    }
  }

  // one row across the given paths. With `soft`, nothing that has to be gone round.
  row(z, hard, lanes, soft) {
    const r = this.rnd, order = shuffled(lanes, r);
    // a gate: every path is shut, and the only way through is under (or over)
    if (r() < 0.24) {
      const type = r() < 0.62 ? 'dolmen' : 'wall';
      let through = null;
      order.forEach((lane, i) => {
        const stone = !soft && r() < 0.34 && (through !== null || i < order.length - 1);
        this.put(stone ? 'stone' : type, lane, z, { v: (r() * 3) | 0 });
        if (!stone && through === null) through = lane;
      });
      this.offers.push([this.trail(through, z, type)]);
      return;
    }
    const p = r(), want = p < 0.38 - 0.2 * hard ? 1 : p < 0.86 - 0.12 * hard ? 2 : 3;
    const n = Math.min(order.length, want);
    let stones = 0, open = null;
    for (let i = 0; i < order.length; i++) {
      const lane = order[i];
      if (i >= n) { if (open === null) open = lane; continue; }
      const q = r();
      let type = q < 0.36 ? 'stone' : q < 0.7 ? 'wall' : 'dolmen';
      // at least one path of the row can always be run: free, jumped or ducked
      if (type === 'stone' && (soft || (n === order.length && i === n - 1 && stones === n - 1))) type = r() < 0.5 ? 'wall' : 'dolmen';
      if (type === 'stone') stones++;
      this.put(type, lane, z, { v: (r() * 3) | 0 });
      if (type !== 'stone' && open === null && r() < 0.5) open = { lane, type };
    }
    if (r() < 0.62 && open !== null) {
      this.offers.push([this.trail(open.lane ?? open, z, open.type)]);
    }
  }

  barrows(hard) {
    const r = this.rnd, z0 = this.genZ, len = 13 + ((r() * 10) | 0);
    const lanes = shuffled([-1, 0, 1], r);
    const p = r(), n = p < 0.4 ? 1 : p < 0.82 - 0.1 * hard ? 2 : 3;
    // three abreast always has a ramp; otherwise a ramp is a present
    const ramps = n === 3 ? 1 + (r() < 0.3 ? 1 : 0) : r() < 0.6 ? 1 : 0;
    for (let i = 0; i < n; i++) {
      const ramp = i < ramps, off = n < 3 && i > 0 && r() < 0.4 ? 4 + ((r() * 4) | 0) : 0;
      this.put('barrow', lanes[i], z0 + off, { len: len - off, ramp, v: (r() * 3) | 0 });
      if (ramp) {
        this.line(lanes[i], z0 + RAMP + 1.5, Math.floor((len - RAMP - 3) / 1.5), 1.5, BH + 0.5);
        this.offers.push([{ lane: lanes[i], z: z0 + len * .6, y: BH + .75 }]);
      }
    }
    // the paths left open get low things only
    const free = lanes.slice(n);
    if (free.length) {
      for (let z = z0 + this.gap(z0) * 0.7; z < z0 + len - 3; z += this.gap(z)) this.row(z, hard, free, true);
      if (r() < 0.5) this.line(free[0], z0 + 1, 4);
      // A choice between the ridge and the route beside it.
      if (ramps) {
        const ground = this.offers.find(group => free.includes(group[0].lane));
        if (ground) ground.push({ lane: lanes[0], z: ground[0].z, y: BH + .75 });
      }
    }
    this.genZ = z0 + len + this.gap(z0) * 0.9;
  }

  // barrows to run along one after another: the first has a ramp, and from its
  // back the next is reached by a jump over the gap or a step across to the side
  chain(hard) {
    const r = this.rnd, z0 = this.genZ, n = 2 + ((r() * 3) | 0);
    // Keep one outside path clear of mounds for the whole chain.
    const side = r() < .5 ? -1 : 1;
    let z = z0, lane = r() < .5 ? 0 : side;
    for (let i = 0; i < n; i++) {
      const len = 9 + ((r() * 6) | 0), from = z + (i === 0 ? RAMP + 1 : 1);
      this.put('barrow', lane, z, { len, ramp: i === 0, v: (r() * 3) | 0 });
      this.line(lane, from, Math.max(1, Math.floor((z + len - from - 0.5) / 1.5)), 1.5, BH + 0.5);
      if (!i) this.offers.push([{ lane, z: z + RAMP + 2, y: BH + .75 }]);
      if (i === n - 1) { z += len; break; }
      if (r() < 0.55) {
        const gap = Math.min(5, speedAt(z) * 0.3);
        this.arc(lane, z + len + gap / 2, BH);
        z += len + gap;
      } else {
        z += len - 4;
        lane = lane === 0 ? side : 0;
      }
    }
    // on the grass beside them, low things only
    for (let q = z0 + this.gap(z0) * 0.7; q < z - 3; q += this.gap(q)) {
      const free = [-1, 0, 1].filter((l) => !this.barrowAt(l, q));
      if (free.length) this.row(q, hard, free, true);
    }
    // A ground gift must not lead into a mound just past the row.
    this.offers = this.offers.filter(([spot]) => spot.lane === -side || spot.y > BH + .5);
    this.genZ = z + this.gap(z) * 0.9;
  }

  // a ribbon of stars that wanders from path to path
  weave(z0, n) {
    const r = this.rnd;
    let lane = ((r() * 3) | 0) - 1;
    for (let i = 0; i < n; i++) {
      if (i && i % 4 === 0) lane = Math.max(-1, Math.min(1, lane + (r() < 0.5 ? -1 : 1)));
      this.coin(lane, z0 + i * 1.6);
      if (!this.calm && i % 4 === 2) this.offers.push([{ lane, z: z0 + i * 1.6, y: .75 }]);
    }
  }

  // -------------------------------------------------------------- the hare
  // height of the ground under a path at z: the grass, or the back of a barrow
  floorAt(lane, z) {
    let h = 0;
    for (const it of this.items) {
      if (it.type !== 'barrow' || it.lane !== lane || it.gone || z < it.z || z > it.z + it.len) continue;
      h = Math.max(h, it.ramp ? Math.min(1, (z - it.z) / RAMP) * BH : BH);
    }
    return h;
  }

  get colLane() { return Math.max(-1, Math.min(1, Math.round(this.x / LW))); }

  move(dir) {
    if (this.state !== 'run') return false;
    const to = this.lane + dir;
    if (to < -1 || to > 1 || this.floorAt(to, this.z + 0.4) - this.y > 0.5 || this.floorAt(to, this.z - 0.4) - this.y > 0.5) {
      this.bump = 0.28; this.bumpDir = dir;
      this.events.push({ type: 'bump', dir, edge: to < -1 || to > 1 });
      return false;
    }
    this.fromLane = this.lane; this.leftAt = this.time;
    this.lane = to;
    this.events.push({ type: 'move', dir });
    return true;
  }

  jump() {
    if (this.state !== 'run' || this.fly > 0) return false;
    if (this.air && !this.edgeGrace) {
      if (this.vy < 0) this.jumpBuffer = BUFFER;
      return false;
    }
    this.jumpBuffer = this.edgeGrace = 0;
    this.vy = JUMP * (this.high > 0 ? HIGH : 1); this.air = true; this.dive = false; this.slide = 0;
    this.events.push({ type: 'jump' });
    return true;
  }

  duck() {
    if (this.state !== 'run' || this.fly > 0) return false;
    this.jumpBuffer = this.edgeGrace = 0;
    if (this.air) {
      this.dive = true;
      this.vy = Math.min(this.vy, -5);
    }
    else this.events.push({ type: 'slide' });
    this.slide = SLIDE;
    return true;
  }

  hit(kind, it) {
    if (this.safe > 0 || this.state !== 'run') return;
    if (this.clover) {
      this.clover = false; this.safe = 1.65; this.rescuedAt = this.time;
      this.charge = 0; this.cost = CLOVER_COST;
      if (it && it.type !== 'barrow' && it.type !== 'brook' && it.type !== 'hole') it.gone = true;
      // a barrow or a brook cannot be broken, so the clover throws the hare over
      else { this.vy = JUMP * 1.12; this.air = true; this.slide = 0; this.dive = false; this.y = Math.max(this.y, 0.05); }
      if (this.young) { this.young--; this.events.push({ type: 'fled' }); }
      this.events.push({ type: 'saved', kind, it });
      return;
    }
    this.jumpBuffer = this.edgeGrace = 0;
    this.state = 'over'; this.cause = kind; this.overT = 0;
    // the runner stops dead in front of what was hit, and is thrown back off it
    this.speed = 0;
    if (it && it.type !== 'brook' && it.type !== 'hole' && this.z < it.z + 1) this.z = Math.min(this.z, it.z - 0.6);
    const record = this.score > this.best;
    if (record) this.best = this.score;
    this.events.push({ type: 'over', kind, score: this.score, stars: this.stars, record });
  }

  update(dt) {
    this.time += dt;
    if (this.state === 'over') {
      this.overT += dt;
      if (this.y > 0 || this.vy > 0) { this.vy -= G * dt; this.y = Math.max(0, this.y + this.vy * dt); }
      return;
    }
    const z0 = this.z;
    this.speed = this.calm ? 8.5 : speedAt(this.z);
    this.z += this.speed * dt;
    this.x += (this.lane * LW - this.x) * (1 - Math.exp(-dt * 20));
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.edgeGrace = Math.max(0, this.edgeGrace - dt);
    this.safe = Math.max(0, this.safe - dt);
    this.bump = Math.max(0, this.bump - dt);
    this.wisp = Math.max(0, this.wisp - dt);

    this.high = Math.max(0, this.high - dt);
    for (const it of this.items) if (it.type === 'roller' && it.z - this.z < 46) it.z -= ROLL * dt;
    if (this.gate && this.z >= this.gate.z) this.enterDream();
    if (this.dream) {
      this.safe = Math.max(this.safe, .1);
      if (this.z >= this.dream.end) {
        this.dream = null; this.safe = Math.max(this.safe, 1.5);
        this.events.push({ type: 'wake' });
      }
    }
    if (this.fly > 0) {
      // carried by the seed: over everything, and set down gently when it lets go
      this.fly -= dt; this.air = true; this.slide = 0; this.dive = false; this.vy = 0;
      this.y += (FLY_H - this.y) * (1 - Math.exp(-dt * 5));
      if (this.fly <= 0) { this.fly = 0; this.safe = Math.max(this.safe, 1.8); this.events.push({ type: 'flyend' }); }
    } else if (!this.ground(dt, z0)) return;
    this.wasLane = this.colLane;
    this.collect(dt);
  }

  // running, jumping, and what is in the way. False when the run has ended.
  ground(dt, z0) {
    const lane = this.colLane, floor = this.floorAt(lane, this.z);
    // the front of a barrow, or its side while changing path
    if (floor - this.y > 0.5) {
      const it = this.items.find((o) => o.type === 'barrow' && o.lane === lane && this.z >= o.z && this.z <= o.z + o.len);
      // a jump that comes down on a ramp lands on it
      if (it && it.ramp && lane === this.wasLane && this.z < it.z + RAMP + 0.6) {
        this.y = floor;
        if (this.air) { this.air = false; this.vy = 0; this.dive = false; this.events.push({ type: 'land', v: 4 }); }
      } else {
        this.hit('barrow', it);
        if (this.state === 'over') return false;
      }
    }
    if (this.air) {
      const gravity = G * (this.dive ? 3 : this.dream ? .62 : 1);
      this.y += (this.vy - gravity * dt * .5) * dt;
      this.vy -= gravity * dt;
      if (this.y <= floor && this.vy <= 0) {
        this.y = floor; this.air = false;
        this.events.push({ type: 'land', v: -this.vy, dive: this.dive });
        if (this.dive) { this.dive = false; this.slide = SLIDE; this.events.push({ type: 'slide' }); }
        this.vy = 0;
      }
    } else if (this.y > floor + 0.02) {
      this.air = true; this.vy = 0; this.edgeGrace = EDGE_GRACE;
    }   // ran off the end of a barrow
    else this.y = floor;
    if (!this.air && this.jumpBuffer > 0) this.jump();
    if (!this.air && this.slide > 0) this.slide = Math.max(0, this.slide - dt);

    // what the hare ran through during this step
    const top = this.y + (this.slide > 0 ? 0.5 : 1);
    for (const it of this.items) {
      if (it.gone || it.type === 'barrow') continue;
      if (it.type === 'brook') {
        if (this.z > it.z + 0.15 && z0 < it.z + it.len - 0.15 && this.y < 0.04) this.hit('brook', it);
        continue;
      }
      if (it.type === 'hole') {
        if (it.lane === lane && this.z > it.z + 0.2 && z0 < it.z + it.len - 0.2 && this.y < 0.04) this.hit('brook', it);
        if (this.state === 'over') return false;
        continue;
      }
      // a thing left behind at the very last moment, a whisker away
      if (it.lane !== lane && it.lane === this.fromLane && !it.close && it.z <= this.z && it.z > z0 - .1 && this.time - this.leftAt < .3) {
        it.close = true; this.points += 20 * this.mult;
        this.events.push({ type: 'close', n: 20 * this.mult, side: Math.sign(it.lane * LW - this.x) });
      }
      if (it.lane !== lane || it.z - 0.25 > this.z || it.z + 0.25 < z0) continue;
      if (it.type === 'wall' && this.y < 0.34) this.hit('wall', it);
      else if (it.type === 'roller' && this.y < 0.6) this.hit('roller', it);
      else if (it.type === 'dolmen' && top > 0.78 && this.y < 1.75) this.hit('dolmen', it);
      else if (it.type === 'stone' && this.y < 2.3) this.hit('stone', it);
      if (this.state === 'over') return false;
    }
    return this.state === 'run';
  }

  collect(dt) {
    // stars
    const cy = this.y + 0.5;
    for (const c of this.coins) {
      if (c.got) continue;
      const dz = c.z - this.z;
      if (dz > 9) continue;
      if (this.wisp > 0 && dz < 8 && dz > -1) c.pull = Math.min(1, c.pull + dt * 3.2);
      if (c.pull > 0) {
        const k = 1 - Math.exp(-dt * (4 + 14 * c.pull));
        c.x += (this.x - c.x) * k; c.y += (cy - c.y) * k; c.z += (this.z + 0.3 - c.z) * k;
      }
      if (Math.abs(c.z - this.z) < 0.75 + this.speed * dt * 0.5 && Math.abs(c.x - this.x) < 0.62 && Math.abs(c.y - cy) < 0.85) {
        c.got = true; this.stars++; this.points += 10 * this.mult;
        if (!this.clover && ++this.charge >= this.cost) {
          this.clover = true; this.cloverAt = this.time;
          this.events.push({ type: 'gift', kind: 'clover' });
        }
        this.run = this.time - this.runAt < 0.7 ? this.run + 1 : 0; this.runAt = this.time;
        this.events.push({ type: 'star', x: c.x, y: c.y, z: c.z, run: this.run });
      }
    }
    for (const g of this.gifts) {
      if (g.got || Math.abs(g.z - this.z) > 0.8 + this.speed * dt * 0.5 || Math.abs(g.lane * LW - this.x) > 0.7 || Math.abs(g.y - cy) > 1) continue;
      g.got = true;
      if (g.fair || g.choice) for (const other of this.gifts) {
        if (other.z === g.z) other.got = true;
      }
      // A spare clover calls in the surrounding stars.
      if (g.kind === 'clover' && this.clover) g.kind = 'wisp';
      if (g.kind === 'moon') {
        if (++this.moons >= MOONS && !this.gate) this.openGate();
      } else if (g.kind === 'leveret') {
        if (this.young < YOUNG) this.young++; else this.points += 250;
      } else if (g.kind === 'clover') { this.clover = true; this.cloverAt = this.time; }
      else if (g.kind === 'wisp') this.wisp = 9;
      else if (g.kind === 'shroom') this.high = HIGH_T;
      else {
        // a ribbon of stars up where the seed flies
        this.jumpBuffer = this.edgeGrace = 0;
        this.fly = FLY_T;
        let lane = this.lane;
        for (let z = this.z + 9, i = 0; z < this.z + this.speed * FLY_T - 5; z += 1.6, i++) {
          if (i && i % 5 === 0) lane = Math.max(-1, Math.min(1, lane + (this.rnd() < 0.5 ? -1 : 1)));
          this.coin(lane, z, FLY_H + 0.5);
        }
        this.coins.sort((a, b) => a.z - b.z);
      }
      this.events.push({ type: 'gift', kind: g.kind });
    }

    // forget what is behind, lay out what is ahead
    while (this.items.length && this.items[0].z + this.items[0].len < this.z - 12) this.items.shift();
    while (this.coins.length && this.coins[0].z < this.z - 12) this.coins.shift();
    while (this.waters.length && this.waters[0].z + this.waters[0].len < this.z - 12) this.waters.shift();
    while (this.gifts.length && this.gifts[0].z < this.z - 12) this.gifts.shift();
    this.fill();
  }
}

// A careful runner. Use ?debug to run a course without taking the controls.
export function autopilot(g) {
  if (g.state !== 'run') return;
  const sp = g.speed, lane = g.lane;
  const ahead = (l, from, to) => g.items.filter((o) => !o.gone && (o.type === 'brook' || o.lane === l) && o.z + o.len > g.z + from && o.z < g.z + to);
  const stars = (l) => g.coins.filter((b) => !b.got && b.lane === l && b.z > g.z + 1 && b.z < g.z + sp * 0.9).length;
  const shut = (l) => g.floorAt(l, g.z + 0.4) - g.y > 0.5 || g.floorAt(l, g.z - 0.4) - g.y > 0.5;
  // how bad a path is over the next stretch: 0 clear, 1 needs a jump or a duck, 9 a wall of stone
  const cost = (l) => {
    let c = 0;
    for (const o of ahead(l, -0.5, sp * 1.5)) {
      if (o.type === 'stone') c += 9;
      else if (o.type === 'hole') c += 1.2;
      else if (o.type === 'barrow') c += (o.z > g.z ? (o.ramp && g.y < 0.5) || (l === lane && g.y > BH - 0.4 && o.z - g.z < 7) : !shut(l)) ? 0 : 9;
      else c += 1;
    }
    return c - 0.15 * stars(l);
  };
  if (Math.abs(g.x - lane * LW) < 0.3) {
    let to = lane, best = cost(lane) - 0.25;
    for (const l of [-1, 0, 1]) {
      if (l === lane) continue;
      // every path on the way there has to be open beside the hare
      let open = true;
      for (let k = lane; k !== l; ) { k += Math.sign(l - lane); if (shut(k) || ahead(k, -0.6, sp * 0.45).some((o) => o.type !== 'brook' && o.type !== 'barrow')) open = false; }
      const c = cost(l) + 0.3 * (Math.abs(l - lane) - 1);
      if (open && c < best) { best = c; to = l; }
    }
    if (to !== lane) g.move(Math.sign(to - lane));
  }
  const l = g.colLane;
  let busy = false;
  for (const o of ahead(l, -0.2, sp * 0.75)) {
    const d = o.z - g.z;
    if (o.type === 'wall' || o.type === 'brook' || o.type === 'dolmen' || o.type === 'hole' || o.type === 'roller') busy = true;
    if (o.type === 'hole' && !g.air && d < sp * .29 - o.len / 2) g.jump();
    if (o.type === 'roller' && !g.air && d < (sp + ROLL) * .27) g.jump();
    if ((o.type === 'wall' || o.type === 'brook') && !g.air && d < sp * 0.29 - (o.type === 'brook' ? BROOK / 2 : 0)) g.jump();
    if (o.type === 'dolmen' && d < sp * 0.3 && d > -0.5 && g.slide < 0.3) g.duck();
  }
  // from the back of one barrow over the gap to the next
  if (!g.air && g.y > BH - 0.4 && g.floorAt(l, g.z + sp * 0.07) < 1 && g.items.some((o) => o.type === 'barrow' && o.lane === l && o.z > g.z && o.z - g.z < 6)) g.jump();
  // stars hung in an arc ask for a jump
  if (!busy && !g.air && g.slide <= 0 && g.coins.some((b) => !b.got && b.lane === l && b.y - g.y > 1.1 && b.z - g.z > 0 && b.z - g.z < sp * 0.3)) g.jump();
}
