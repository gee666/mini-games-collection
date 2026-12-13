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
//
// Gifts lie on the paths now and then: a clover takes one knock, a wisp calls
// the bells in, a dandelion seed carries the runner over everything for a few
// seconds, and a toadstool makes every jump high enough to land on a barrow.
//
// The game fills `events` as things happen; main.js turns them into sound and
// sparks and then empties the list.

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

export class Game {
  constructor() { this.best = 0; this.events = []; this.reset(1, { calm: true }); }

  // calm: nothing in the way, only bells. The title screen runs like that.
  // teach: the first three things are one of each kind, with room to learn.
  // Without teach the player has been here before: every kind of thing may
  // come from the first paces on, in an order the seed decides, so no two runs
  // open alike.
  reset(seed = (Math.random() * 2 ** 31) | 0, { calm = false, teach = false } = {}) {
    this.rnd = makeRng(seed);
    this.calm = calm; this.teach = teach;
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
    this.bells = 0; this.run = 0; this.runAt = -9; this.time = 0;
    this.items = []; this.coins = []; this.gifts = [];
    this.genZ = calm ? 14 : teach ? 34 : 30 + this.rnd() * 14; this.sinceGift = this.rnd() * 250; this.lastKind = '';
    this.nextFair = teach ? 110 : 100 + this.rnd() * 60;
    this.early = teach ? 1 : 0.15;   // how long barrows and brooks wait
    this.overT = 0; this.cause = ''; this.lessonEnd = 0;
    this.events.length = 0;
    if (teach) this.lesson();
    else if (!calm) this.line(0, 7, 7);
    this.fill();
  }

  get score() { return Math.floor(this.z) + this.bells * 10; }
  get ducking() { return this.slide > 0; }

  // ------------------------------------------------------------ the course
  fill() {
    const n = this.coins.length;
    while (this.genZ < this.z + 190) this.segment();
    if (this.coins.length !== n) this.coins.sort((a, b) => a.z - b.z);
  }
  barrowAt(lane, z) { return this.items.some((o) => o.type === 'barrow' && o.lane === lane && z > o.z - 2 && z < o.z + o.len + 2); }

  gap(z) { return Math.max(14, speedAt(z) * 1.16); }

  put(type, lane, z, more) { const it = Object.assign({ type, lane, z, len: 0, gone: false }, more); this.items.push(it); return it; }
  coin(lane, z, y = 0.5) { this.coins.push({ lane, x: lane * LW, z, y, got: false, pull: 0 }); }
  line(lane, z0, n, step = 1.5, y = 0.5) { for (let i = 0; i < n; i++) this.coin(lane, z0 + i * step, y); }
  // bells along the path of a jump that clears z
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
      const kinds = first ? ['seed','seed','seed'] : ['wisp','seed','shroom'];
      const offset = Math.floor(r()*3);
      for (const lane of [-1,0,1]) {
        this.line(lane,z-7,4);
        this.gifts.push({kind:kinds[(lane+1+offset)%3],lane,z,y:.75,got:false,fair:true});
      }
      this.genZ = z + 18;
      this.nextFair = z + 390 + r()*125;
      this.sinceGift = 0;
      return;
    }
    let pool = [['rows', 5], ['bells', 1]];
    if (z0 > 140 * this.early) pool.push(['barrows', 2.2 + hard], ['chain', 2.4]);
    if (z0 > 320 * this.early) pool.push(['brook', 1]);
    pool = pool.filter(([k]) => k !== this.lastKind || k === 'rows');
    let pick = r() * pool.reduce((s, p) => s + p[1], 0), kind = pool[0][0];
    for (const [k, w] of pool) { if ((pick -= w) < 0) { kind = k; break; } }
    this.lastKind = kind;
    if (kind === 'rows') {
      const n = 3 + ((r() * 4) | 0);
      for (let i = 0; i < n; i++) { this.row(this.genZ, hard, [-1, 0, 1], false); this.genZ += this.gap(this.genZ) * (1 - 0.12 * hard * r()); }
    } else if (kind === 'barrows') this.barrows(hard);
    else if (kind === 'chain') this.chain(hard);
    else if (kind === 'brook') {
      this.put('brook', 0, z0, { len: BROOK });
      this.arc(((r() * 3) | 0) - 1, z0 + BROOK / 2);
      this.genZ += this.gap(z0) * 1.2;
    } else { this.weave(z0, 10 + ((r() * 6) | 0)); this.genZ += 24; }
    // now and then a gift, in the clear stretch after the segment
    this.sinceGift += this.genZ - z0;
    if (this.sinceGift > 205 && this.nextFair - this.genZ > 95 && r() < 0.65) {
      this.sinceGift = 0;
      this.gifts.push({ kind: ['clover', 'wisp', 'seed', 'shroom'][(r() * 4) | 0], lane: ((r() * 3) | 0) - 1, z: this.genZ - 4, y: 0.75, got: false });
    }
  }

  // one row across the given paths. With `soft`, nothing that has to be gone round.
  row(z, hard, lanes, soft) {
    const r = this.rnd, order = lanes.slice().sort(() => r() - 0.5);
    // a gate: every path is shut, and the only way through is under (or over)
    if (r() < 0.24) {
      const type = r() < 0.62 ? 'dolmen' : 'wall';
      let through = null;
      order.forEach((lane, i) => {
        const stone = !soft && r() < 0.34 && (through !== null || i < order.length - 1);
        this.put(stone ? 'stone' : type, lane, z, { v: (r() * 3) | 0 });
        if (!stone && through === null) through = lane;
      });
      if (type === 'wall') this.arc(through, z); else this.line(through, z - 3, 5, 1.5, 0.35);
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
      if (typeof open === 'number') this.line(open, z - 3, 5);
      else if (open.type === 'wall') this.arc(open.lane, z);
      else this.line(open.lane, z - 3, 5, 1.5, 0.35);
    }
  }

  barrows(hard) {
    const r = this.rnd, z0 = this.genZ, len = 13 + ((r() * 10) | 0);
    const lanes = [-1, 0, 1].sort(() => r() - 0.5);
    const p = r(), n = p < 0.4 ? 1 : p < 0.82 - 0.1 * hard ? 2 : 3;
    // three abreast always has a ramp; otherwise a ramp is a present
    const ramps = n === 3 ? 1 + (r() < 0.3 ? 1 : 0) : r() < 0.6 ? 1 : 0;
    for (let i = 0; i < n; i++) {
      const ramp = i < ramps, off = n < 3 && i > 0 && r() < 0.4 ? 4 + ((r() * 4) | 0) : 0;
      this.put('barrow', lanes[i], z0 + off, { len: len - off, ramp, v: (r() * 3) | 0 });
      if (ramp) this.line(lanes[i], z0 + RAMP + 1.5, Math.floor((len - RAMP - 3) / 1.5), 1.5, BH + 0.5);
    }
    // the paths left open get low things only
    const free = lanes.slice(n);
    if (free.length) {
      for (let z = z0 + this.gap(z0) * 0.7; z < z0 + len - 3; z += this.gap(z)) this.row(z, hard, free, true);
      if (r() < 0.5) this.line(free[0], z0 + 1, 4);
    }
    this.genZ = z0 + len + this.gap(z0) * 0.9;
  }

  // barrows to run along one after another: the first has a ramp, and from its
  // back the next is reached by a jump over the gap or a step across to the side
  chain(hard) {
    const r = this.rnd, z0 = this.genZ, n = 2 + ((r() * 3) | 0);
    let z = z0, lane = ((r() * 3) | 0) - 1;
    for (let i = 0; i < n; i++) {
      const len = 9 + ((r() * 6) | 0), from = z + (i === 0 ? RAMP + 1 : 1);
      this.put('barrow', lane, z, { len, ramp: i === 0, v: (r() * 3) | 0 });
      this.line(lane, from, Math.max(1, Math.floor((z + len - from - 0.5) / 1.5)), 1.5, BH + 0.5);
      if (i === n - 1) { z += len; break; }
      if (r() < 0.55) {
        const gap = Math.min(5, speedAt(z) * 0.3);
        this.arc(lane, z + len + gap / 2, BH);
        z += len + gap;
      } else {
        z += len - 4;
        lane = lane === 0 ? (r() < 0.5 ? -1 : 1) : 0;
      }
    }
    // on the grass beside them, low things only
    for (let q = z0 + this.gap(z0) * 0.7; q < z - 3; q += this.gap(q)) {
      const free = [-1, 0, 1].filter((l) => !this.barrowAt(l, q));
      if (free.length) this.row(q, hard, free, true);
    }
    this.genZ = z + this.gap(z) * 0.9;
  }

  // a ribbon of bells that wanders from path to path
  weave(z0, n) {
    const r = this.rnd;
    let lane = ((r() * 3) | 0) - 1;
    for (let i = 0; i < n; i++) {
      if (i && i % 4 === 0) lane = Math.max(-1, Math.min(1, lane + (r() < 0.5 ? -1 : 1)));
      this.coin(lane, z0 + i * 1.6);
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

  // The next useful action, in quarter turns from an upward arrow.
  // Prefer a clear path to one that also requires a jump. Two adjacent
  // standing stones can require a second swipe before reaching the row.
  waymark() {
    if (this.state !== 'run' || this.fly || this.y > 1.65) return;
    let obstacle, ahead = 1.3;
    for (const it of this.items) {
      if (it.gone || (it.type !== 'brook' && it.lane !== this.lane)) continue;
      const t = (it.z - this.z) / this.speed;
      if (t > 0 && t < ahead && t > this.safe) { obstacle = it; ahead = t; }
    }
    if (!obstacle || obstacle.ramp) return;
    const type = obstacle.type;
    if (type === 'dolmen') {
      if (this.slide <= ahead + .04) return { obstacle, ahead, active: ahead < .81, direction: 2 };
      return;
    }
    if (type === 'wall' || type === 'brook') {
      const when = type === 'wall' ? .54 : .62 - BROOK / this.speed;
      if (!this.air) return { obstacle, ahead, active: ahead < when, direction: 0 };
      return;
    }
    const rank = lane => {
      if (Math.abs(lane)>1 || this.floorAt(lane,this.z+.4)-this.y>.5 ||
          this.floorAt(lane,this.z-.4)-this.y>.5) return 0;
      for (const it of this.items) {
        if (it.gone || it.lane!==lane || it.z>obstacle.z+.4 || it.z+it.len<obstacle.z-.4) continue;
        if (it.type==='stone' || (it.type==='barrow' && !it.ramp)) return 0;
        if (!it.ramp) return 1;
      }
      return 2;
    };
    const left=rank(this.lane-1), right=rank(this.lane+1);
    if (left || right) return { obstacle, ahead, active:ahead<1.05, direction:left>right ? -1 : 1 };
    if (this.lane && rank(-this.lane) && !this.floorAt(0,this.z+.4)) {
      return { obstacle, ahead, active:true, direction:-this.lane };
    }
  }

  move(dir) {
    if (this.state !== 'run') return false;
    const to = this.lane + dir;
    if (to < -1 || to > 1 || this.floorAt(to, this.z + 0.4) - this.y > 0.5 || this.floorAt(to, this.z - 0.4) - this.y > 0.5) {
      this.bump = 0.28; this.bumpDir = dir;
      this.events.push({ type: 'bump', dir, edge: to < -1 || to > 1 });
      return false;
    }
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
      if (it && it.type !== 'barrow' && it.type !== 'brook') it.gone = true;
      // a barrow or a brook cannot be broken, so the clover throws the hare over
      else { this.vy = JUMP * 1.12; this.air = true; this.slide = 0; this.dive = false; this.y = Math.max(this.y, 0.05); }
      this.events.push({ type: 'saved', kind, it });
      return;
    }
    this.jumpBuffer = this.edgeGrace = 0;
    this.state = 'over'; this.cause = kind; this.overT = 0;
    // the runner stops dead in front of what was hit, and is thrown back off it
    this.speed = 0;
    if (it && it.type !== 'brook' && this.z < it.z + 1) this.z = Math.min(this.z, it.z - 0.6);
    const record = this.score > this.best;
    if (record) this.best = this.score;
    this.events.push({ type: 'over', kind, score: this.score, bells: this.bells, record });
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
      const gravity = G * (this.dive ? 3 : 1);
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
      if (it.lane !== lane || it.z - 0.25 > this.z || it.z + 0.25 < z0) continue;
      if (it.type === 'wall' && this.y < 0.34) this.hit('wall', it);
      else if (it.type === 'dolmen' && top > 0.78 && this.y < 1.75) this.hit('dolmen', it);
      else if (it.type === 'stone' && this.y < 2.3) this.hit('stone', it);
      if (this.state === 'over') return false;
    }
    return this.state === 'run';
  }

  collect(dt) {
    // bells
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
        c.got = true; this.bells++;
        if (!this.clover && ++this.charge >= this.cost) {
          this.clover = true; this.cloverAt = this.time;
          this.events.push({ type: 'gift', kind: 'clover' });
        }
        this.run = this.time - this.runAt < 0.7 ? this.run + 1 : 0; this.runAt = this.time;
        this.events.push({ type: 'bell', x: c.x, y: c.y, z: c.z, run: this.run });
      }
    }
    for (const g of this.gifts) {
      if (g.got || Math.abs(g.z - this.z) > 0.8 + this.speed * dt * 0.5 || Math.abs(g.lane * LW - this.x) > 0.7 || Math.abs(g.y - cy) > 1) continue;
      g.got = true;
      if (g.fair) for (const other of this.gifts) {
        if (other.z === g.z) other.got = true;
      }
      // A spare clover calls in the surrounding bells.
      if (g.kind === 'clover' && this.clover) g.kind = 'wisp';
      if (g.kind === 'clover') { this.clover = true; this.cloverAt = this.time; }
      else if (g.kind === 'wisp') this.wisp = 9;
      else if (g.kind === 'shroom') this.high = HIGH_T;
      else {
        // a ribbon of bells up where the seed flies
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
    while (this.gifts.length && this.gifts[0].z < this.z - 12) this.gifts.shift();
    this.fill();
  }
}

// A careful runner. Use ?debug to run a course without taking the controls.
export function autopilot(g) {
  if (g.state !== 'run') return;
  const sp = g.speed, lane = g.lane;
  const ahead = (l, from, to) => g.items.filter((o) => !o.gone && (o.type === 'brook' || o.lane === l) && o.z + o.len > g.z + from && o.z < g.z + to);
  const bells = (l) => g.coins.filter((b) => !b.got && b.lane === l && b.z > g.z + 1 && b.z < g.z + sp * 0.9).length;
  const shut = (l) => g.floorAt(l, g.z + 0.4) - g.y > 0.5 || g.floorAt(l, g.z - 0.4) - g.y > 0.5;
  // how bad a path is over the next stretch: 0 clear, 1 needs a jump or a duck, 9 a wall of stone
  const cost = (l) => {
    let c = 0;
    for (const o of ahead(l, -0.5, sp * 1.5)) {
      if (o.type === 'stone') c += 9;
      else if (o.type === 'barrow') c += (o.z > g.z ? (o.ramp && g.y < 0.5) || (l === lane && g.y > BH - 0.4 && o.z - g.z < 7) : !shut(l)) ? 0 : 9;
      else c += 1;
    }
    return c - 0.15 * bells(l);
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
    if (o.type === 'wall' || o.type === 'brook' || o.type === 'dolmen') busy = true;
    if ((o.type === 'wall' || o.type === 'brook') && !g.air && d < sp * 0.29 - (o.type === 'brook' ? BROOK / 2 : 0)) g.jump();
    if (o.type === 'dolmen' && d < sp * 0.3 && d > -0.5 && g.slide < 0.3) g.duck();
  }
  // from the back of one barrow over the gap to the next
  if (!g.air && g.y > BH - 0.4 && g.floorAt(l, g.z + sp * 0.07) < 1 && g.items.some((o) => o.type === 'barrow' && o.lane === l && o.z > g.z && o.z - g.z < 6)) g.jump();
  // bells hung in an arc ask for a jump
  if (!busy && !g.air && g.slide <= 0 && g.coins.some((b) => !b.got && b.lane === l && b.y - g.y > 1.1 && b.z - g.z > 0 && b.z - g.z < sp * 0.3)) g.jump();
}
