// The picture. One hill, round like the back of the world, with three paths
// over it; the country comes up over its crest and runs past.
//
// The view is a storybook one: the ground is seen from fairly high up, but
// every thing on it stands upright and faces us. A point at distance d ahead of
// the eye, x to the side and y above the grass lands at
//
//   sx = cx + f * x / d
//   sy = cyv + f * (camH + c*d*d + e*x*x - y) / d
//
// The c and e terms let the ground fall away ahead and to the sides, which is
// what makes the hill. Ground is in sight while c*d*d + e*x*x <= camH; past
// that it is behind the crest, and whatever stands there shows only its top.
//
// The paths do not run straight. Where they turn, everything ahead is pushed
// sideways by B*(d-D)^2, so the paths bend away over the hill, the far hills
// swing across the sky, and the horizon tips into the turn (sy gets
// tilt*(sx-cx) added). The ground also rises and falls: c grows and shrinks as
// the run goes on, which brings the crest nearer or sends it further off.
// And the eye climbs with the hare, onto a barrow and a little way into a
// jump, by adding to camH.
//
// Layers, back to front: the sky canvas (colour, sun, moon, stars), then on
// the main canvas clouds, three bands of far hills, things behind the crest,
// the hill, things on it. Then one wash of the hour's colour over all of that,
// and last the lights, which the wash must not dim.
//
// The lights are kept on a sheet of their own while the picture is painted.
// Each glow goes onto it when its turn comes, far to near, and every thing
// painted after that is also cut out of the sheet. So a stone in front of a
// lit window hides it, and a firefly passes behind a tree.
//
// Two worlds can be in sight at once. The next one starts behind an arch, and
// its ground lies ahead with its own colour, its paths and its plants. As the
// arch comes nearer a round window opens out of it with the next world's sky and
// far hills inside and a wreath of that world's own things round the edge, and
// it has taken the whole sky by the time the runner is through. See worlds.js,
// vistas.js and wreath.js.

import { butterfly, brushes } from './characters.js?v=51980154';
import { migration } from './migration.js?v=51980154';
import { clearing } from './meadow.js?v=51980154';
import { LW, BH, RAMP, FLY_T, makeRng } from './rules.js?v=51980154';
import { Lands } from './lands.js?v=51980154';
import { LANDS, SMALL, SHADE, lightIn, between } from './worlds.js?v=51980154';
import { makeFar, skylife } from './vistas.js?v=51980154';
import { makeWreaths } from './wreath.js?v=51980154';
import { makeTextures, makeSprites, isWaiting, forget, paperOver, rgb, mix, tone, vivid, TAU, CREAM } from './paint.js?v=51980154';
import { drawGirl, step } from './girl.js?v=51980154';
import { drawHare, drawLeveret, stride } from './hare.js?v=51980154';
import { dreamland } from './dream.js?v=51980154';
import { COATS } from './flora.js?v=51980154';

const STILL = new Set(['snow', 'bubble', 'sakura', 'feather', 'gild']);   // these stay in the air at night; the rest give way to fireflies
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const D = 5;            // the eye is this far behind the hare
const FAR = 54;         // the crest is this far ahead of the eye
const CHUNK = 16;
const OPEN = 52;        // so far before an arch the world behind it begins to spread
const WIPE = 1.45;      // seconds for a whole new picture to spread over the last one
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

// ------------------------------------------------------------- hours of the day
// t runs 0..1 round the clock. tint is washed over the land, a = how strongly.
const HOURS = [
  { t: 0.0, top: [83, 155, 177], mid: [187, 221, 199], low: [255, 220, 148], tint: [255, 236, 200], a: 0.0, night: 0 },
  { t: 0.36, top: [76, 150, 179], mid: [164, 211, 210], low: [248, 234, 198], tint: [255, 226, 190], a: 0.03, night: 0 },
  { t: 0.47, top: [112, 106, 164], mid: [228, 152, 142], low: [252, 208, 134], tint: [240, 128, 116], a: 0.15, night: 0.1 },
  { t: 0.57, top: [26, 34, 82], mid: [46, 62, 120], low: [88, 108, 156], tint: [28, 38, 94], a: 0.55, night: 1 },
  { t: 0.86, top: [24, 32, 80], mid: [44, 60, 118], low: [84, 104, 152], tint: [28, 38, 94], a: 0.55, night: 1 },
  { t: 0.95, top: [116, 146, 190], mid: [240, 192, 182], low: [253, 228, 172], tint: [246, 176, 160], a: 0.17, night: 0.12 },
  { t: 1.0, top: [83, 155, 177], mid: [187, 221, 199], low: [255, 220, 148], tint: [255, 236, 200], a: 0.0, night: 0 },
];
const SUNRISE = 0.93, SUNSET = 0.5;

export function hourAt(tod) {
  const t = ((tod % 1) + 1) % 1;
  let i = 0;
  while (i < HOURS.length - 2 && HOURS[i + 1].t <= t) i++;
  const a = HOURS[i], b = HOURS[i + 1], u0 = (t - a.t) / (b.t - a.t), u = u0 * u0 * (3 - 2 * u0);
  const P = { top: vivid(mix(a.top, b.top, u), 1.3), mid: vivid(mix(a.mid, b.mid, u), 1.25), low: vivid(mix(a.low, b.low, u), 1.2), tint: mix(a.tint, b.tint, u), a: a.a + (b.a - a.a) * u, night: a.night + (b.night - a.night) * u, t };
  // sun and moon each cross the sky once; up is 0 at the horizon, 1 at the top
  const day = 1 - SUNRISE + SUNSET, s = (t - SUNRISE + 1) % 1;
  P.sun = s < day ? { u: s / day, up: Math.sin((Math.PI * s) / day) } : null;
  P.moon = s >= day ? { u: (s - day) / (1 - day), up: Math.sin((Math.PI * (s - day)) / (1 - day)) } : null;
  return P;
}

// ----------------------------------------------------------------- the country
class Country {
  constructor(seed) { this.reset(seed); }
  // `order` is the list of worlds the course was made with
  reset(seed, order) {
    this.seed = seed; this.rnd = makeRng(seed * 31 + 5);
    this.order = order || new Lands(this.rnd); this.lands = this.order.list;
    this.things = []; this.patches = []; this.next = -1;
    this.ph = [0, 1, 2, 3].map(() => this.rnd() * TAU);
  }
  // how hard the paths turn at z, -1 left .. 1 right, with straight stretches between
  turnAt(z) {
    const n = Math.sin(z * 0.019 + this.ph[0]) * 0.75 + Math.sin(z * 0.0073 + this.ph[1]) * 0.6, a = Math.abs(n);
    return a < 0.22 ? 0 : Math.sign(n) * Math.min(1, (a - 0.22) / 0.8);
  }
  // how the ground swells at z, -1 a long flat .. 1 a steep brow
  swellAt(z) { return Math.sin(z * 0.013 + this.ph[2]) * 0.6 + Math.sin(z * 0.031 + this.ph[3]) * 0.4; }
  landAt(z) { return this.order.at(z); }
  nameAt(z) { return this.lands[this.landAt(z)].name; }
  // the colour of the ground at z, running from one land into the next
  groundAt(z, what = 'ground') {
    const i = this.landAt(z), L = this.lands[i], g = LANDS[L.name][what], nx = this.lands[i + 1];
    if (nx && L.z1 - z < 5) return mix(LANDS[nx.name][what], g, (L.z1 - z) / 5);
    return g;
  }
  ensure(z) {
    while (this.next * CHUNK < z + 190) this.chunk(this.next++);
    let k = 0; while (k < this.things.length && this.things[k].z < z - 10) k++;
    if (k > 40) this.things.splice(0, k);
    k = 0; while (k < this.patches.length && this.patches[k].z < z - 12) k++;
    if (k > 20) this.patches.splice(0, k);
  }
  chunk(k) {
    const r = makeRng(this.seed * 7919 + k * 104729 + 11), z0 = k * CHUNK, name = this.nameAt(z0 + CHUNK / 2), land = LANDS[name];
    const total = land.things.reduce((s, t) => s + t[1], 0), out = [];
    const n = Math.round(land.n * 2 * (0.7 + r() * 0.6));
    for (let i = 0; i < n; i++) {
      let p = r() * total, th = land.things[0];
      for (const t of land.things) { if ((p -= t[1]) < 0) { th = t; break; } }
      const [key, , min, max, sway, lo = 0, hi = 0] = th, small = SMALL.has(key), side = r() < 0.5 ? -1 : 1;
      // small things also grow in the grass between the paths
      const mid = small && r() < 0.08, x = mid ? side * (0.6 + (r() - 0.5) * 0.16) : side * (min + (max - min) * r() ** 1.7);
      out.push({ key, v: (r() * 8) | 0, x, z: z0 + r() * CHUNK, k: (0.85 + r() * 0.3) * (mid ? 0.34 : 1), flip: r() < 0.5 ? -1 : 1, sway, y: hi ? lo + (hi - lo) * r() : 0, ph: r() * TAU });
    }
    // Clumps grow beyond the outside paths. Keep the middle open.
    for(const side of [-1,1])for(let i=0;i<8;i++){
      const z=z0+2*i+r()*1.5, x=side*(2.06+r()**2*1.8);
      const plant=(key,k,dx=0)=>out.push({key,v:i,x:x+side*dx,z,k,flip:side,sway:2,ph:r()*TAU});
      plant(land.grass,.5+r()*.63,.28);
      if(r()<.69)plant(land.verge[i%4],.47+r()*.58);
    }
    out.sort((a, b) => a.z - b.z);
    for (const o of out) this.things.push(o);
    // patches of other grass, some with a carpet of small flowers
    for (let i = 0; i < 6; i++) {
      const side = r() < .5 ? -1 : 1, p = { x: side * (2.6 + r() * 9), z: z0 + r() * CHUNK, rx: 0.9 + r() * 2.2, rz: 0.8 + r() * 1.5, col: '', fill: (land.patch || ['rgba(252,246,176,.17)', 'rgba(30,92,88,.13)'])[r() < .5 ? 0 : 1], dots: [] };
      const col = land.bloom[(r() * 3) | 0];
      if (r() < .75) for (let k = 0; k < 22; k++) { const a = r() * TAU, q = Math.sqrt(r()); p.dots.push([Math.cos(a) * q * p.rx, Math.sin(a) * q * p.rz, .022 + r() * .03]); }
      p.dots.sort((a, b) => b[1] - a[1]); p.col = rgb(tone(col, r() * .3), .95);
      this.patches.push(p);
    }
    this.patches.sort((a, b) => a.z - b.z);
  }
}

// ------------------------------------------------------------------- the scene
export function makeScene(cv, skyCv, seed = 1) {
  const ctx = cv.getContext('2d'), sky = skyCv.getContext('2d');
  const tex = makeTextures(11), sp = makeSprites(tex, 3), land = new Country(seed);
  const drawClearing = clearing(tex,sp), dream = dreamland(tex, sp);
  const hist = [], fled = [], joined = [0, 0, 0];
  // one column of the northern lights: sharp at the foot, fading as it rises
  const auroraCv = document.createElement('canvas');
  function paintAurora() {
    auroraCv.width = 4; auroraCv.height = 256;
    const g = auroraCv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, 'rgba(190,130,240,0)'); gr.addColorStop(.35, 'rgba(150,140,240,.35)'); gr.addColorStop(.7, 'rgba(96,226,200,.75)'); gr.addColorStop(.93, 'rgba(206,255,214,1)'); gr.addColorStop(1, 'rgba(190,255,220,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  }
  paintAurora();
  const v = { dTurn: 0, W: 0, H: 0, dpr: 1, cx: 0, cyv: 0, f: 1, camH: 1, c: 0, e: 0, crestY: 0, hareY: 0, camX: 0, xMax: 10, drop: 0, camH0: 1, c0: 0, lift: 0, B: 0, tilt: 0, far: FAR, turn: 0 };
  const dome = document.createElement('canvas'), bands = {};    // bands: the far country, three painted strips for each kind
  const wreath = makeWreaths(tex), life = skylife(sp, dream.whale);
  const [skyB, farB, past, wet] = [0, 1, 2, 3].map(() => document.createElement('canvas'));   // the next world's sky and hills, the last picture, and a sheet to cut holes in
  const skyBg = skyB.getContext('2d'), farBg = farB.getContext('2d'), wetg = wet.getContext('2d');
  const hareCv = document.createElement('canvas'), hg = hareCv.getContext('2d');
  const youngCv = document.createElement('canvas'), yg = youngCv.getContext('2d');   // a cell for each leveret
  let stripW = 0, stripH = 0, hs = 1;
  const stars = [], clouds = [], motes = [], parts = [];
  let flock = migration(ctx, tex, { brushes, paperOver, TAU, FLY_T }), flockB = migration(farBg, tex, { brushes, paperOver, TAU, FLY_T });
  const R = makeRng(seed + 99);
  for (let i = 0; i < 90; i++) stars.push({ x: R(), y: R() ** 1.4, r: 0.5 + R() * 1.1, ph: R() * TAU, big: R() < 0.12 });
  for (let i = 0; i < 7; i++) clouds.push({ x: R() * 1.5, y: 0.04 + R() * 0.22, k: 0.6 + R() * 0.7, sp: 0.004 + R() * 0.006, v: i % 4 });
  for (let i = 0; i < 64; i++) motes.push({ x: (R() - 0.5) * 16, y: 0.2 + R() * 3.4, d: 2 + R() * 46, ph: R() * TAU, r: 0.5 + R() * 0.9 });
  const hareAt = { x: 0, y: 0, w: 0, a: 1 };
  const pose = { hx: 0, hxV: 0, dustIn: 0, head: null, u: 0, lastU: 0, hop: 0, duck: 0, lean: 0, squash: 1, sqV: 0, ears: 0.3, wasAir: false, ear: 0, earV: 0, tail: 0, tailV: 0 };

  // ---------------------------------------------------------------- layout
  function resize(W, H, dpr, safeBottom = 0) {
    const tall = H >= W;
    v.W = W; v.H = H; v.dpr = dpr; v.cx = W / 2;
    const lanePx = tall ? Math.min(W * 0.269, H * 0.174) : Math.min(W * 0.126, H * 0.204);
    v.f = (lanePx * D) / LW;
    v.crestY = H * (tall ? 0.355 : 0.33);
    v.hareY = H * (tall ? 0.777 : 0.83) - safeBottom * 0.6;
    v.camH = ((v.hareY - v.crestY) * D) / (v.f * (1 - D / FAR) ** 2);
    v.c = v.camH / (FAR * FAR);
    const off = (2 * v.f * v.camH) / FAR;
    v.cyv = v.crestY - off;
    v.drop = H * (tall ? 0.07 : 0.155);
    v.e = (((off + v.drop) / 2) ** 2 / v.camH - v.f * v.f * v.c) / (W / 2) ** 2;
    v.xMax = Math.sqrt(v.camH / v.e); v.camH0 = v.camH; v.c0 = v.c;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    lightCv.width = cv.width; lightCv.height = cv.height;
    const q = Math.min(1.5, 1200 / Math.max(W, H));
    skyCv.width = Math.round(W * q); skyCv.height = Math.round(H * q);
    skyB.width = skyCv.width; skyB.height = Math.round(Math.min(H, v.crestY + v.drop + 70) * q);
    farB.width = Math.round(W * Math.min(dpr, 1.5)); farB.height = Math.round(Math.min(H, v.crestY + v.drop + 90) * Math.min(dpr, 1.5));
    wipeAt = WIPE;
    paintDome(); dropBands(); dream.prepare(v);
    hs = Math.min(300, (v.f / D) * dpr);
    hareCv.width = hareCv.height = Math.ceil(hs * 3.6);
    youngCv.height = Math.ceil(hs * 1.5); youngCv.width = youngCv.height * 6;
  }

  const crest = (sx) => v.cyv + 2 * Math.sqrt(v.camH * (v.f * v.f * v.c + v.e * (sx - v.cx) ** 2)) + (sx - v.cx) * v.tilt;
  const bend = (d) => v.B * (d - D) * Math.abs(d - D);            // how far the turn has carried things at distance d
  const reach = (dx) => Math.sqrt(Math.max(0, v.camH - v.e * dx * dx) / v.c);   // how far ground is in sight, dx to the side
  const gx = (dx, d) => v.cx + (v.f * dx) / d;
  const gy = (dx, d, y = 0) => v.cyv + (v.f * (v.camH + v.c * d * d + v.e * dx * dx - y + dx * v.tilt)) / d;

  function domePath(g) {
    g.beginPath(); g.moveTo(-4, v.H + 4);
    for (let i = 0; i <= 48; i++) { const sx = -4 + ((v.W + 8) * i) / 48; g.lineTo(sx, crest(sx)); }
    g.lineTo(v.W + 4, v.H + 4); g.closePath();
  }

  // the washes on the hill never move; they are the paper the run is painted on.
  // A sheet of them is painted here and cut to the hill's outline every frame.
  function paintDome() {
    const q = Math.min(v.dpr, 1.5), top = Math.floor(crest(v.cx)) - 2;
    dome.width = Math.round(v.W * q); dome.height = Math.round((v.H - top) * q); dome.top = top;
    const g = dome.getContext('2d');
    g.setTransform(q, 0, 0, q, 0, -top * q);
    g.save();
    let gr = g.createLinearGradient(0, top, 0, v.H);
    gr.addColorStop(0, 'rgba(255,250,222,.16)'); gr.addColorStop(0.3, 'rgba(255,250,222,.03)'); gr.addColorStop(0.62, 'rgba(60,70,90,0)'); gr.addColorStop(1, 'rgba(60,70,90,.08)');
    g.fillStyle = gr; g.fillRect(0, top, v.W, v.H - top);
    gr = g.createRadialGradient(v.cx, v.hareY, v.W * 0.15, v.cx, v.hareY, Math.max(v.W, v.H) * 0.75);
    gr.addColorStop(0, 'rgba(50,60,84,0)'); gr.addColorStop(1, 'rgba(50,60,84,.12)');
    g.fillStyle = gr; g.fillRect(0, top, v.W, v.H - top);
    g.setTransform(1, 0, 0, 1, 0, 0);
    let p = g.createPattern(tex.bloom, 'repeat');
    if (p.setTransform) p.setTransform(new DOMMatrix().scale(q * Math.max(1.1, v.W / 700)));
    g.globalAlpha = 0.8; g.fillStyle = p; g.fillRect(0, 0, dome.width, dome.height);
    p = g.createPattern(tex.grain, 'repeat');
    if (p.setTransform) p.setTransform(new DOMMatrix().scale(q));
    g.globalAlpha = 0.7; g.fillStyle = p; g.fillRect(0, 0, dome.width, dome.height);
    g.restore();
  }

  function dropBands() {
    stripW = Math.round(clamp(v.W * 1.5, 900, 2048)); stripH = Math.round(clamp(v.H * 0.27, 130, 330));
    for (const set of Object.values(bands)) for (const b of set) b.stale = true;
  }
  // one strip of the far country, painted when it is first asked for at this size
  function band3(name, i) {
    const far = LANDS[name].far, set = bands[far] || (bands[far] = [0, 1, 2].map(() => ({ cv: document.createElement('canvas'), stale: true }))), b = set[i];
    if (b.stale) { makeFar(tex, far, seed * 17 + i * 5 + 1, stripW, stripH, i, b.cv); b.stale = false; }
    return b.cv;
  }

  // Paints one thing that a world will need and that is not painted yet, so
  // that its border can be reached without a stumble. False when all is ready.
  const KEEP = 6;            // so many worlds may stay painted at once
  const used = new Map();    // the painted ones, the one used longest ago first
  const keysOf = (name) => { const L = LANDS[name]; return [L.grass, ...L.verge, ...L.things.map((t) => t[0]), ...(L.sky2 || [])]; };
  function putAway(near) {
    for (const name of [...used.keys()]) {
      if (used.size <= KEEP) return;
      if (near.includes(name)) continue;
      used.delete(name);
      const left = [...used.keys()], still = new Set(left.flatMap(keysOf));
      for (const k of keysOf(name)) if (!still.has(k)) forget(sp, k);
      forget(sp.arches, name); wreath.forget(name);
      if (sp.skins[name]) for (const k of ['stone', 'wall', 'dolmen', 'roller', 'face']) forget(sp.skins[name], k);
      if (!left.some((n) => LANDS[n].far === LANDS[name].far)) for (const b of bands[LANDS[name].far] || []) { b.cv.width = b.cv.height = 0; b.stale = true; }
    }
  }
  function ready(name) {
    const L = LANDS[name], set = bands[L.far];
    used.delete(name); used.set(name, true);
    if (!wreath.has(name)) { wreath.ornaments(name); return true; }
    for (let i = 0; i < 3; i++) if (!set || set[i].stale) { band3(name, i); return true; }
    for (const [o, keys] of [[sp.arches, [name]], [sp, keysOf(name)], [sp.skins[name] || {}, Object.keys(sp.skins[name] ? { stone: 1, wall: 1, dolmen: 1, roller: 1, face: 1 } : {})]])
      for (const k of keys) if (isWaiting(o, k)) { void o[k]; return true; }
    return false;
  }
  let turnNo = 0;
  function getReady(game) {
    if (game.calm) { if (++turnNo % 3 === 0 && !api.soon.some(ready)) putAway(api.soon); return; }
    if (++turnNo % 6) return;
    if (game.state === 'over') { api.soon.some(ready); return; }
    const i = land.landAt(game.z);
    const near = land.lands.slice(i, i + 3).map((L) => L.name);
    for (const name of near) if (ready(name)) return;
    if (!wreath.has('dream')) wreath.ornaments('dream'); else putAway(near);
  }

  // ------------------------------------------------------------- drawing things
  const pool = [], list = [];
  const lightCv = document.createElement('canvas'), lctx = lightCv.getContext('2d');
  let T = ctx, lit = false;   // where put() and glow() paint; whether the sheet of lights has anything on it yet
  let count = 0;
  function add(d, s, x, y, kx = 1, ky = 1, sh = 0, al = 1, lit = null, extra = null) {
    const o = pool[count] || (pool[count] = {}); count++;
    o.d = d; o.s = s; o.x = x; o.y = y; o.kx = kx; o.ky = ky; o.sh = sh; o.al = al; o.lit = lit; o.extra = extra;
    list.push(o);
    return o;
  }
  // draws a sprite standing at (x, y) at distance d. Returns false when it is off the screen.
  function put(s, x, y, d, kx, ky, sh, al) {
    const dx = x - v.camX + bend(d), sc = v.f / d, sx = v.cx + sc * dx, sy = v.cyv + sc * (v.camH + v.c * d * d + v.e * dx * dx - y + dx * v.tilt);
    const hw = s.ax * sc * Math.abs(kx);
    if (sx + hw < 0 || sx - hw > v.W || sy - s.ay * sc * ky > v.H || sy + 0.2 * sc < 0) return false;
    const q = (sc / s.ppu) * v.dpr;
    T.globalAlpha = al;
    T.setTransform(q * kx, 0, sh * q * ky, q * ky, sx * v.dpr, sy * v.dpr);
    T.drawImage(s.cv, -s.ax * s.ppu, -s.ay * s.ppu);
    return true;
  }
  const starTurn = (time, z) => { const c = Math.cos(time * 2.6 - z * .32); return Math.sign(c || 1) * (.36 + .64 * Math.abs(c)); };
  // what the hare has passed fades before it can stand between us and the hare
  const passed = (d) => clamp((d - (D - .66)) / .65, 0, 1)*clamp((48-d)/18,0,1);
  const base = () => { ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); ctx.globalAlpha = 1; };

  function glow(img, x, y, d, size, al) {
    const dx = x - v.camX + bend(d), sc = v.f / d, r = size * sc;
    const sx = v.cx + sc * dx, sy = gy(dx, d, y);
    T.globalAlpha = al; T.drawImage(img, sx - r, sy - r, r * 2, r * 2);
  }
  // the sheet of lights: start painting on it, cut a shape out of it, go back to the picture
  const toLights = (cut) => { T = lctx; lctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); lctx.globalAlpha = 1; lctx.globalCompositeOperation = cut ? 'destination-out' : 'source-over'; if (!cut) lit = true; };
  const toPicture = () => { T = ctx; };

  // an oval lying flat on the grass
  function flat(dx, d, rx, rz) {
    dx += bend(d);
    const sc = v.f / d, ry = rz * Math.abs(v.f * (v.c - (v.camH + v.e * dx * dx) / (d * d)));
    ctx.beginPath(); ctx.ellipse(v.cx + sc * dx, gy(dx, d), rx * sc, Math.max(0.5, ry), 0, 0, TAU);
  }
  const seenL = (lx, d) => d > 1.2 && v.c * d * d + v.e * lx * lx < v.camH;
  const seen = (dx, d) => seenL(dx + bend(d), d);

  // a strip of ground from one distance to the next, right across the hill
  function band(d1, d2) {
    const n = 12, X = v.xMax * .999;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) { const dx = -X + (2 * X * i) / n, d = Math.min(Math.max(d1, 1.2), reach(dx)); if (i) ctx.lineTo(gx(dx, d), gy(dx, d)); else ctx.moveTo(gx(dx, d), gy(dx, d)); }
    for (let i = n; i >= 0; i--) { const dx = -X + (2 * X * i) / n, d = Math.min(Math.max(d2, 1.2), reach(dx)); ctx.lineTo(gx(dx, d), gy(dx, d)); }
    ctx.closePath();
  }
  function edge(d1) {
    const n = 12, X = v.xMax * .999;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) { const dx = -X + (2 * X * i) / n, d = Math.min(d1, reach(dx)); if (i) ctx.lineTo(gx(dx, d), gy(dx, d)); else ctx.moveTo(gx(dx, d), gy(dx, d)); }
  }

  // One side of a path: points from the bottom of the screen to where it goes
  // over the crest. They keep to fixed places in the country, so the uneven
  // edge runs past with the grass.
  const DS = [];
  let eyeZ = 0;
  function layDepths(camZ) {
    eyeZ = camZ; DS.length = 0; DS.push(1.3);
    for (const [gap, to] of [[.24, 3.6], [.6, 12], [1.4, 26], [3.5, 90]])
      for (let z = Math.ceil((camZ + DS[DS.length - 1] + .05) / gap) * gap; z - camZ < to; z += gap) DS.push(z - camZ);
  }
  function side(dx, out, amp, ph) {
    out.length = 0;
    const off = (d) => { const z = d + eyeZ; return dx + bend(d) + (amp ? amp * (Math.sin(z * 1.9 + ph) * .6 + Math.sin(z * 4.3 + ph * 1.7) * .4) : 0); };
    for (let i = 0; i < DS.length; i++) {
      let d = DS[i], lx = off(d);
      if (!seenL(lx, d)) {
        if (!i) return;
        let lo = DS[i - 1], hi = d;
        for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2; if (seenL(off(m), m)) lo = m; else hi = m; }
        d = lo; lx = off(d); out.push(gx(lx, d), gy(lx, d));
        return;
      }
      out.push(gx(lx, d), gy(lx, d));
    }
  }
  const sideA = [], sideB = [];
  function ribbon(dx0, dx1, amp = 0, ph = 0) {
    side(dx0, sideA, amp, ph); side(dx1, sideB, amp, ph + 2.6);
    ctx.beginPath();
    for (let i = 0; i < sideA.length; i += 2) ctx.lineTo(sideA[i], sideA[i + 1]);
    for (let i = sideB.length - 2; i >= 0; i -= 2) ctx.lineTo(sideB[i], sideB[i + 1]);
    ctx.closePath();
  }

  // ------------------------------------------------------------------- the sky
  function drawSky(sky, P, name, time) {
    const W = v.W, H = v.H, q = skyCv.width / W, open = LANDS[name].open;
    sky.setTransform(q, 0, 0, q, 0, 0);
    const horizon = v.crestY + v.drop, gr = sky.createLinearGradient(0, 0, 0, horizon);
    gr.addColorStop(0, rgb(P.top)); gr.addColorStop(0.55, rgb(P.mid)); gr.addColorStop(1, rgb(P.low));
    sky.fillStyle = gr; sky.fillRect(0, 0, W, H);
    if (!open) { life(name, sky, v, P, time); damp(sky, time); return; }
    // A rainbow stands over the hills for part of the morning.
    const bow = clamp((P.t - .1) / .05, 0, 1) * clamp((.31 - P.t) / .06, 0, 1);
    if (bow > 0) {
      const r = Math.min(W * .72, horizon * 1.05), x = W * .46, y = horizon + r * .16;
      sky.lineWidth = r * .032;
      ['#e88f7d', '#f3bd7c', '#f7e6a2', '#a5d3a4', '#8fbbdd', '#b3a0da'].forEach((c, i) => {
        sky.globalAlpha = bow * .34; sky.strokeStyle = c; sky.beginPath(); sky.arc(x, y, r * (1 - i * .032), Math.PI, 0); sky.stroke();
      });
      sky.globalAlpha = 1;
    }
    // northern lights: two curtains hung in columns
    if (P.night > .05) {
      const n = 84;
      for (let j = 0; j < 2; j++) for (let i = 0; i <= n; i++) {
        const u = i / n, y = horizon * (.44 + j * .2 + .1 * Math.sin(u * 5.2 + time * .16 + j * 2.4) + .045 * Math.sin(u * 12.6 - time * .23));
        const h = horizon * (.3 + .1 * Math.sin(u * 8.4 + time * .31 + j)), al = P.night * (.17 + .08 * Math.sin(u * 27 + time * .8) + .09 * Math.sin(u * 9.1 - time * .37 + j * 3)) * (j ? .62 : 1);
        if (al <= .01) continue;
        sky.globalAlpha = al; sky.drawImage(auroraCv, u * W - W / n, y - h, W / n * 3.4, h);
      }
      sky.globalAlpha = 1;
      // now and then a star falls
      const fall = (time % 9.7) / .8, no = Math.floor(time / 9.7);
      if (fall < 1) {
        const x0 = W * (.15 + .7 * Math.abs(Math.sin(no * 7.7))), y0 = horizon * (.06 + .2 * Math.abs(Math.sin(no * 3.1))), dx = W * .3 * (no % 2 ? 1 : -1), dy = horizon * .28;
        const x = x0 + dx * fall, y = y0 + dy * fall, tail = sky.createLinearGradient(x, y, x - dx * .32, y - dy * .32);
        tail.addColorStop(0, 'rgba(255,250,224,' + P.night * Math.sin(fall * Math.PI) + ')'); tail.addColorStop(1, 'rgba(255,250,224,0)');
        sky.strokeStyle = tail; sky.lineWidth = 2; sky.beginPath(); sky.moveTo(x, y); sky.lineTo(x - dx * .32, y - dy * .32); sky.stroke();
      }
    }
    // stars
    if (P.night > 0.05) {
      sky.fillStyle = '#fff6dc';
      for (const s of stars) {
        const a = P.night * (0.45 + 0.55 * Math.sin(time * (0.8 + s.r) + s.ph)) * (1 - s.y * 0.5);
        if (a <= 0.02) continue;
        const x = s.x * W, y = s.y * horizon * 0.92;
        sky.globalAlpha = a; sky.beginPath(); sky.arc(x, y, s.r, 0, TAU); sky.fill();
        if (s.big) { sky.fillRect(x - s.r * 3.2, y - 0.3, s.r * 6.4, 0.6); sky.fillRect(x - 0.3, y - s.r * 3.2, 0.6, s.r * 6.4); }
      }
      sky.globalAlpha = 1;
    }
    const R0 = clamp(Math.min(W, H) * 0.075, 26, 60);
    const disc = (o, warm) => {
      const x = W * (0.09 + 0.82 * o.u), y = horizon - 10 - o.up * (horizon * 0.79), breathe = 1 + 0.03 * Math.sin(time * 0.7);
      const ring = warm ? mix([255, 214, 130], [255, 244, 200], o.up) : [200, 216, 244];
      const halo=sky.createRadialGradient(x,y,R0*.5,x,y,R0*4.6);
      halo.addColorStop(0,warm?'#fff5addd':'#dff5ff99');
      halo.addColorStop(1,warm?'#ffe17600':'#96e7ff00');
      sky.fillStyle=halo;sky.fillRect(0,0,W,horizon+R0);
      // broad soft rays turn round the sun
      if (warm) for (let i = 0; i < 14; i++) {
        const a = i / 14 * TAU + time * .025, w = .07 + .035 * Math.sin(i * 2.7 + time * .4), l = R0 * (6.5 + 2 * Math.sin(i * 4.1 + time * .3));
        const ray = sky.createRadialGradient(x, y, R0, x, y, l); ray.addColorStop(0, 'rgba(255,248,206,.3)'); ray.addColorStop(1, 'rgba(255,244,196,0)');
        sky.fillStyle = ray; sky.beginPath(); sky.moveTo(x, y); sky.lineTo(x + Math.cos(a - w) * l, y + Math.sin(a - w) * l); sky.lineTo(x + Math.cos(a + w) * l, y + Math.sin(a + w) * l); sky.fill();
      }
      sky.strokeStyle='#fffce393';sky.lineWidth=.85;
      for(let i=1;i<=3;i++){
        sky.beginPath();sky.arc(x,y,R0*(1+i*.66*breathe),0,TAU);sky.stroke();
      }
      // the light stands round it in rings
      for (let i = 5; i >= 1; i--) { sky.fillStyle = rgb(ring, warm ? 0.085 + 0.05 * (1 - o.up) : 0.07); sky.beginPath(); sky.arc(x, y, R0 * (1 + i * 0.62 * breathe), 0, TAU); sky.fill(); }
      sky.fillStyle = warm ? rgb(mix([255, 226, 150], [255, 250, 226], o.up)) : '#f6f0dc';
      sky.beginPath(); sky.arc(x, y, R0, 0, TAU); sky.fill();
      sky.strokeStyle = warm ? 'rgba(214,150,80,.3)' : 'rgba(120,130,170,.4)'; sky.lineWidth = 1.2;
      sky.beginPath();
      for (let i = 0; i <= 60; i++) { const u = i / 60, a = u * TAU * 2.4 + time * 0.05, r = R0 * 0.72 * u; if (i) sky.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else sky.moveTo(x, y); }
      sky.stroke();
    };
    if (P.sun) disc(P.sun, true);
    if (P.moon) disc(P.moon, false);
    life(name, sky, v, P, time);
    damp(sky, time);
  }
  // the wash drifts, slowly
  function damp(sky, time) {
    sky.setTransform(1, 0, 0, 1, 0, 0);
    const p = sky.createPattern(tex.bloom, 'repeat');
    if (p.setTransform) p.setTransform(new DOMMatrix().translate(time * 2.2, time * 0.4).scale(1.5));
    sky.globalAlpha = 0.22; sky.fillStyle = p; sky.fillRect(0, 0, skyCv.width, skyCv.height);
    sky.globalAlpha = 1;
  }

  // clouds and the three strips of one world, onto the picture or onto the sheet for the next world
  function drawFar(g, k, birds, P, name, time, game) {
    const W = v.W, H = v.H, L = LANDS[name];
    g.setTransform(k, 0, 0, k, 0, 0);
    if (L.open) for (const c of clouds) {
      const s = sp.cloud[c.v], w = Math.min(Math.max(W, 450) * 0.53,H*.7) * c.k, h = (w * s.h) / s.w;
      g.globalAlpha = 0.87 - 0.66 * P.night;
      g.drawImage(s.cv, c.x * W - w / 2, c.y * H, w, h);
    }
    g.globalAlpha = 1;
    if (L.birds) birds.crossing(v, game, time, P.night, land.seed);
    // three bands of hills, each paler than the one in front of it
    const foot = v.crestY + v.drop + 10;
    for (let i = 0; i < 3; i++) {
      const strip = band3(name, i), swell = L.far === 'shore' ? Math.sin(time * .8 + i * 1.7) * stripH * .016 * i : 0;
      const y = foot - stripH + (i - 2) * stripH * 0.2 + swell, off = (((time * (2.5 + i * 3.5) * (L.far === 'shore' ? 2.4 : 1) + v.camX * (5 + i * 9) + v.turn * W * (0.75 + i * 0.12)) % stripW) + stripW) % stripW;
      if (i === 2) birds.mist(v, time, P.night, false);
      // the horizon tips with the turn
      g.setTransform(k, v.tilt * k, 0, k, 0, -v.cx * v.tilt * k);
      for (let x = -off; x < W; x += stripW) g.drawImage(strip, x, y, stripW, stripH + 40);
      g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = rgb(mix(P.low, P.mid, 0.3), 0.13 - i * 0.05); g.fillRect(0, y - 60, W, stripH + 160);
      g.globalCompositeOperation = 'source-over';
    }
  }

  // Where the way leads on, and how far the world behind it has spread. x and y
  // are the middle of the arch on the screen, r how far the drop reaches.
  function ahead(game, camZ) {
    const z = game.z - 1.5, i = land.landAt(z), A = land.lands[i], B = land.lands[i + 1], u = game.calm ? 0 : clamp((z + OPEN - A.z1 + 1.5) / OPEN, 0, 1);
    if (!u) return { A: game.calm ? 'meadow' : A.name, B: null, u: 0 };
    const d = Math.max(3.4, A.z1 - camZ), x = gx(bend(d) - v.camX, d), y = Math.min(gy(bend(d) - v.camX, d, 2.5), v.crestY + v.drop * .2);
    const all = Math.hypot(v.W / 2 + Math.abs(x - v.cx), Math.max(y, v.crestY + v.drop + 90 - y));
    const r = Math.max(2.5 * v.f / d * (.5 + 3.4 * u ** 1.7), all * smooth((u - .55) / .4));
    return { A: A.name, B: B.name, u, x, y, r, turn: A.z1 + u * .7 };
  }

  const rimOf = (w) => Math.min(1, w.u * 7) * (1 - smooth((w.u - .86) / .13));

  // The sky and the far country, of one world or of two.
  function drawBeyond(w, PA, PB, time, dt, game) {
    for (const c of clouds) { c.x += c.sp * dt - v.dTurn * 0.35; if (c.x > 1.45) c.x -= 1.9; else if (c.x < -0.45) c.x += 1.9; }
    drawSky(sky, PA, w.A, time);
    drawFar(ctx, v.dpr, flock, PA, w.A, time, game);
    if (!w.B) { base(); return; }
    const q = skyCv.width / v.W, k = farB.width / v.W;
    drawSky(skyBg, PB, w.B, time);
    skyBg.setTransform(1, 0, 0, 1, 0, 0); wreath.cut(skyBg, w.x * q, w.y * q, w.r * q, w.turn);
    sky.setTransform(1, 0, 0, 1, 0, 0); sky.globalAlpha = 1; sky.drawImage(skyB, 0, 0);
    farBg.setTransform(1, 0, 0, 1, 0, 0); farBg.globalCompositeOperation = 'source-over'; farBg.clearRect(0, 0, farB.width, farB.height);
    drawFar(farBg, k, flockB, PB, w.B, time, game);
    farBg.setTransform(1, 0, 0, 1, 0, 0); wreath.cut(farBg, w.x * k, w.y * k, w.r * k, w.turn);
    base(); wreath.hole(ctx, w.x, w.y, w.r, w.turn);
    ctx.drawImage(farB, 0, 0, v.W, farB.height / k);
    wreath.rim(ctx, w.x, w.y, w.r, w.turn, rimOf(w), time, w.B);
    base();
  }

  // --------------------------------------------------------------- the paths
  // Trodden earth with an uneven edge, flags set into it, and here and there a
  // great flat stone with a spiral cut in it, which glows at night.
  const cuts = [];
  const hash = (n) => { const h = Math.sin(n * 127.1) * 43758.5453; return h - Math.floor(h); };
  function flatSpiral(g, dx, d, r, turns, a0) {
    g.beginPath();
    for (let i = 0; i <= 34; i++) { const u = i / 34, a = a0 + u * turns * TAU, dd = d + Math.sin(a) * r * u, lx = dx + Math.cos(a) * r * u + bend(dd); g.lineTo(gx(lx, dd), gy(lx, dd)); }
  }
  function slab(dx, d, rx, rz, seedling) {
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * TAU + seedling, k = .84 + .22 * hash(seedling * 3.1 + i), dd = Math.max(1.3, d + Math.sin(a) * rz * k), lx = dx + Math.cos(a) * rx * k + bend(dd);
      ctx.lineTo(gx(lx, dd), gy(lx, dd));
    }
    ctx.closePath();
  }
  const onWater = (game, z) => game.waters.some((w) => z > w.z - .7 && z < w.z + w.len + .7);
  function layPaths(name, wet = (c) => c) {
    const earth = LANDS[name].path;
    for (let l = -1; l <= 1; l++) {
      const dx = l * LW - v.camX, ph = l * 5.1;
      ribbon(dx - .53, dx + .53, .07, ph); ctx.fillStyle = wet(LANDS[name].ink.rim); ctx.fill();
      ribbon(dx - .475, dx + .475, .06, ph); ctx.fillStyle = wet(rgb(tone(earth, -.17))); ctx.fill();
      ribbon(dx - .41, dx + .41, .045, ph + 1); ctx.fillStyle = wet(rgb(earth)); ctx.fill();
      ribbon(dx - .23, dx + .23, .07, ph + 2); ctx.fillStyle = wet(rgb(tone(earth, .5), .4)); ctx.fill();
    }
  }
  function drawPaths(game, P, time, camZ, near, next, db) {
    layPaths(near);
    if (next) {
      // the colours of the next world's paths soak into these from the border on
      const at = (d) => gy(bend(d), d), d1 = Math.min(db + 2, v.far), d0 = Math.min(Math.max(db - 6, 1.25), d1 - .2), y0 = at(d0), y1 = Math.min(at(d1), y0 - 1);
      layPaths(next, (c) => {
        const [r, g, b, a] = c.match(/[\d.]+/g), gr = ctx.createLinearGradient(0, y0, 0, y1);
        for (let k = 0; k <= 6; k++) { const d = d0 + (d1 - d0) * k / 6; gr.addColorStop(clamp((at(d) - y0) / (y1 - y0), 0, 1), `rgba(${r},${g},${b},${a * smooth((d - db + 6) / 7.5)})`); }
        return gr;
      });
      for (let i = 0; i < 26; i++) {
        const f = hash(i * 7.7 + db + camZ), h = hash(i * 2.9 + db + camZ), out = i % 3, d = db + (out ? -1 - f * 7 : 1 + f * 4), dx = (i % 3 - 1) * LW + (h - .5) * .6 - v.camX, k = .07 + .16 * hash(i * 4.3);
        if (d < 1.6 || !seen(dx, d)) continue;
        flat(dx, d, k * 1.2, k * 1.3); ctx.fillStyle = rgb(LANDS[out ? next : near].path, .55); ctx.fill();
      }
    }
    cuts.length = 0;
    for (let l = -1; l <= 1; l++) {
      const dx = l * LW - v.camX;
      for (let j = Math.ceil((camZ + 1.5) / .62); ; j++) {
        const d = j * .62 - camZ;
        if (d > 27 || !seen(dx, d + 1)) break;
        const n = j * 3 + l, f = hash(n), h = hash(n + .37), earth = LANDS[next && d > db ? next : near].path, dk = tone(earth, -.32);
        if (onWater(game, j * .62)) continue;
        const al = clamp((27 - d) / 12, 0, 1);
        if ((j + l * 7 + 70) % 19 === 0) {
          slab(dx, d, .4, .42, n); ctx.fillStyle = rgb(tone([150, 152, 170], .12), .95 * al); ctx.fill();
          ctx.strokeStyle = rgb([58, 62, 92], .5 * al); ctx.lineWidth = Math.max(.8, .02 * v.f / d); ctx.stroke();
          flatSpiral(ctx, dx, d, .29, 2.3, n); ctx.strokeStyle = rgb(CREAM, .85 * al); ctx.lineWidth = Math.max(.8, .034 * v.f / d); ctx.stroke();
          if (P.night > .1) cuts.push([dx, d, n, al]);
          continue;
        }
        if ((j + l * 7 + 71) % 19 < 3) continue;
        if (f < .5) {
          const x = dx + (h - .5) * .5;
          slab(x, d, .1 + f * .2, .1 + h * .1, n); ctx.fillStyle = rgb(tone(earth, h < .5 ? .42 : -.14), .8 * al); ctx.fill();
          if (d < 15) { ctx.strokeStyle = rgb(dk, .42 * al); ctx.lineWidth = Math.max(.6, .013 * v.f / d); ctx.stroke(); }
        }
        // pebbles, and petals blown to the edge
        flat(dx + (h - .5) * .78, d + .3, .02 + f * .025, .025); ctx.fillStyle = rgb(dk, .55 * al); ctx.fill();
        if (d < 15) { flat(dx + (f < .5 ? -1 : 1) * (.34 + h * .1), d + .16, .034, .03); ctx.fillStyle = h < .5 ? 'rgba(255,236,206,.85)' : 'rgba(240,170,140,.7)'; ctx.fill(); }
      }
    }
  }

  // Open water from one side of the hill to the other, three piers over it.
  function drawLoch(w, game, P, time, camZ) {
    const d1 = w.z - camZ, d2 = d1 + w.len;
    if (d2 < 1.4 || d1 > v.far) return;
    const top = gy(0, Math.min(d2, v.far)), low = Math.min(v.H, gy(0, Math.max(d1, 1.3)) + 20), name = land.nameAt(w.z + 2), L = LANDS[name], deep = mix(L.water, P.top, name === 'deep' ? .06 : .3), bank = tone(L.path, .3);
    const gr = ctx.createLinearGradient(0, top, 0, Math.max(top + 1, low));
    gr.addColorStop(0, rgb(mix(P.low, deep, .5))); gr.addColorStop(.35, rgb(mix(P.mid, deep, .72))); gr.addColorStop(1, rgb(deep));
    band(d1 - .22, d2 + .22); ctx.fillStyle = rgb(bank, .85); ctx.fill();
    band(d1, d2); ctx.fillStyle = gr; ctx.fill();
    ctx.save(); ctx.clip();
    // the light lies on it in strokes
    ctx.lineCap = 'round';
    for (let j = Math.ceil(Math.max(d1, 1.5) + camZ); j < Math.min(d2, 42) + camZ; j++) for (let i = 0; i < 5; i++) {
      const d = j + hash(j * 7 + i) - camZ, f = hash(j * 5.3 + i * 11), lx = (f - .5) * (6 + d * .9) * 1.3 - v.camX * .9 + bend(d), sc = v.f / d, x = gx(lx, d); if (x < -40 || x > v.W + 40 || d < 1.4) continue;
      const y = gy(lx, d), l = (.25 + .3 * Math.sin(time * 1.1 + j * 2 + i)) * sc;
      ctx.strokeStyle = i % 3 ? 'rgba(255,252,226,.42)' : 'rgba(18,74,110,.24)'; ctx.lineWidth = Math.max(.8, .035 * sc);
      ctx.beginPath(); ctx.moveTo(x - l, y); ctx.quadraticCurveTo(x, y - .05 * sc, x + l, y); ctx.stroke();
      if (i === 4 && j % 3 === 0) { const r = ((time * .4 + f) % 1); ctx.globalAlpha = 1 - r; flat(lx - bend(d), d, .15 + r * .6, .1 + r * .4); ctx.stroke(); ctx.globalAlpha = 1; }
    }
    // lily pads, or in the snow floes of ice
    if (L.lilies || name === 'snow') for (let j = Math.ceil((Math.max(d1 + .8, 1.6) + camZ) / 1.1); j * 1.1 < Math.min(d2 - .6, 34) + camZ; j++) {
      const sgn = j % 2 ? 1 : -1, d = j * 1.1 - camZ, x0 = sgn * (2.05 + hash(j) * 1.1);
      for (let k = 0; k < 3; k++) {
        const x = x0 + sgn * (k * .75 + hash(j + k * 3) * .4), r = .24 + .16 * hash(j * 3 + k), dd = d + Math.sin(k * 2 + j) * .3;
        flat(x - v.camX, dd, r * 1.08, r * .8); ctx.fillStyle = 'rgba(12,66,82,.35)'; ctx.fill();
        flat(x - v.camX, dd + .05, r, r * .74); ctx.fillStyle = (L.lilies ? ['#5f9d6c', '#7cb176', '#4b8a70'] : ['#eef6fc', '#dcebf6', '#fbfdff'])[k]; ctx.fill();
        if (d < 18) { flatSpiral(ctx, x - v.camX, dd + .05, r * .6, 1.6, j); ctx.strokeStyle = L.lilies ? 'rgba(240,248,206,.5)' : 'rgba(96,146,196,.6)'; ctx.lineWidth = Math.max(.7, .02 * v.f / d); ctx.stroke(); }
      }
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,252,232,.75)'; ctx.lineWidth = clamp(24 / Math.max(d1, 2), .8, 2.6);
    if (d1 > 1.3) { edge(d1 + .1); ctx.stroke(); } if (d2 < v.far) { edge(d2 - .1); ctx.stroke(); }
    // the piers, plank by plank
    const holes = game.items.filter((o) => o.type === 'hole' && !o.gone), far = Math.min(d2, 46);
    const quad = (x0, x1, a, b, y) => { const p = bend(a), q = bend(b); ctx.beginPath(); ctx.moveTo(gx(x0 + p, a), gy(x0 + p, a, y)); ctx.lineTo(gx(x1 + p, a), gy(x1 + p, a, y)); ctx.lineTo(gx(x1 + q, b), gy(x1 + q, b, y)); ctx.lineTo(gx(x0 + q, b), gy(x0 + q, b, y)); ctx.closePath(); };
    for (let l = -1; l <= 1; l++) {
      const dx = l * LW - v.camX;
      for (let j = Math.floor((far + camZ) / .5); j * .5 > w.z - .8 && j * .5 - camZ > 1.35; j--) {
        const a = j * .5 - camZ, z = j * .5 + .25, n = j * 3 + l + 9;
        if (!seen(dx, a + .5) || holes.some((o) => o.lane === l && z > o.z && z < o.z + o.len)) continue;
        const end = holes.some((o) => o.lane === l && (Math.abs(z - o.z) < .5 || Math.abs(z - o.z - o.len) < .5)), sk = (hash(n) - .5) * .07;
        quad(dx - .52 + sk, dx + .52 + sk, a, a + .45, -.13); ctx.fillStyle = 'rgba(14,48,72,.5)'; ctx.fill();
        quad(dx - .5 + sk, dx + .5 + sk, a, a + .45, 0); ctx.fillStyle = rgb(tone(end ? [226, 186, 132] : [190, 144, 104], (hash(n + 5) - .5) * .28)); ctx.fill();
        if (a < 20) {
          ctx.strokeStyle = 'rgba(78,48,50,.5)'; ctx.lineWidth = Math.max(.7, .016 * v.f / a); ctx.stroke();
          const m = a + .22, q = bend(m); ctx.strokeStyle = 'rgba(255,232,190,.35)'; ctx.beginPath(); ctx.moveTo(gx(dx - .4 + sk + q, m), gy(dx + q, m)); ctx.lineTo(gx(dx + .3 + sk + q, m), gy(dx + q, m)); ctx.stroke();
          ctx.fillStyle = 'rgba(70,48,56,.7)'; for (const e of [-.42, .42]) { ctx.beginPath(); ctx.arc(gx(dx + e + sk + q, m), gy(dx + e + q, m), Math.max(.7, .018 * v.f / a), 0, TAU); ctx.fill(); }
        }
      }
    }
  }

  // --------------------------------------------------------------- the hill
  const turf = (c) => vivid(c, 1.4).map((x) => x * 0.93);
  // Where one ground gives way to the next: eight washes, each a little nearer
  // the new colour, blots of either that ran into the other, and a tide line
  // that curls.
  function drawBorder(A, B, db, zb) {
    const a = turf(LANDS[A].ground), b = turf(LANDS[B].ground);
    for (let k = 0; k < 8; k++) { const d = db - 5 + k * 1.2; if (d > v.far) break; band(Math.max(d, 1.2), v.far + 9); ctx.fillStyle = rgb(mix(a, b, (k + 1) / 8)); ctx.fill(); }
    for (let i = 0; i < 44; i++) {
      const f = hash(i * 3.7 + zb), h = hash(i * 9.1 + zb), out = i % 3, d = db + (out ? -1.5 - f * 7 : 1.5 + f * 5), x = (hash(i * 5.3 + zb) - .5) * 22, k = .25 + h * (out ? 1.1 * (1 - f * .6) : .9);
      if (d < 1.6 || !seen(x - v.camX, d)) continue;
      flat(x - v.camX, d, k * 1.25, k * .7); ctx.fillStyle = rgb(out ? b : a, .5); ctx.fill();
      flat(x - v.camX, d, k * .85, k * .45); ctx.fillStyle = rgb(out ? b : a, .62); ctx.fill();
    }
    if (db < 1.8) return;
    const shore = (x) => db - 1.6 + Math.sin(x * 1.3 + zb) * .5 + Math.sin(x * .47 + zb * 2) * .7;
    ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,250,228,.62)'; ctx.lineWidth = Math.max(1, .06 * v.f / Math.max(db, 4));
    ctx.beginPath(); let pen = false;
    for (let x = -12; x <= 12; x += .5) { const d = shore(x), lx = x - v.camX + bend(d); if (d < 1.4 || !seenL(lx, d)) { pen = false; continue; } if (pen) ctx.lineTo(gx(lx, d), gy(lx, d)); else ctx.moveTo(gx(lx, d), gy(lx, d)); pen = true; }
    ctx.stroke();
    for (let i = -5; i <= 5; i++) { const x = i * 2.05 + (i < 0 ? -.6 : .6), d = shore(x) - .5; if (Math.abs(x) < 1.9 || d < 1.8 || !seen(x - v.camX, d)) continue; flatSpiral(ctx, x - v.camX, d, .55, 2.1, i); ctx.stroke(); }
  }

  function drawGround(game, P, time) {
    const camZ = game.z - D, H = v.H, i0 = land.landAt(camZ + 1.2), near = land.lands[i0].name, zb = land.lands[i0].z1, db = zb - camZ, next = db < v.far + 6 && land.lands[i0 + 1] ? land.lands[i0 + 1].name : null;
    ctx.fillStyle = rgb(turf(LANDS[near].ground));
    domePath(ctx); ctx.fill();
    ctx.save(); ctx.clip();
    if (next) drawBorder(near, next, db, zb);
    // Cool pools of shade give way to a warm wash at the crest.
    const sunlit=ctx.createLinearGradient(0,v.crestY,0,H);
    P.pool.forEach((c, i) => sunlit.addColorStop(i / 2, rgb(c, c[3])));
    ctx.fillStyle=sunlit;ctx.fillRect(0,0,v.W,H);
    // the shadows of clouds slide over the hill
    ctx.fillStyle = `rgba(24,66,84,${.09 * P.open})`;
    if (P.open > .1) for (let j = Math.floor(camZ / 38); j < camZ / 38 + 2; j++) {
      const d = j * 38 + 20 + Math.sin(j * 9.1) * 9 - camZ - (time * .5) % 38 * .2;
      if (d < 3 || d > 46) continue;
      for (const [ox, od, k] of [[0, 0, 1], [3.4, 1.4, .7], [-3.2, -.8, .62]]) { flat(Math.sin(j * 5.3) * 7 + ox - v.camX, Math.max(2, d + od), 4.4 * k, 3.2 * k); ctx.fill(); }
    }
    for (const p of land.patches) {
      const d = p.z - camZ, dx = p.x - v.camX;
      if (d < 1.5) continue; if (d > v.far) break;
      if (!seen(dx, d + p.rz)) continue;
      flat(dx, d, p.rx, p.rz); ctx.fillStyle = p.fill; ctx.fill();
      if (d < 30 && p.dots.length) {
        ctx.fillStyle = p.col; ctx.beginPath();
        for (const [ox, oz, r] of p.dots) {
          const dd = d + oz; if (dd < 1.6) continue;
          const lx = dx + ox + bend(dd), x = gx(lx, dd), y = gy(lx, dd, .06), q = Math.max(.7, r * v.f / dd);
          if (x < -5 || x > v.W + 5) continue;
          ctx.moveTo(x + q, y); ctx.ellipse(x, y, q, q * .72, 0, 0, TAU);
        }
        ctx.fill();
      }
    }
    // Blades of grass, set in the country, so the ground itself runs past. On
    // sand and snow they are ripples that the wind has left.
    for (const name of next ? [near, next] : [near]) for (const [k, w] of [[0, .022], [1, .026]]) {
      const [col, col2, kind] = LANDS[name].blades, ripple = kind === 'ripple';
      ctx.strokeStyle = k ? col2 : col; ctx.beginPath(); ctx.lineCap = 'round';
      for (let j = Math.ceil((camZ + 1.7) / .42); j * .42 - camZ < 15; j++) { if (next && (name === next) !== (j * .42 > zb)) continue; for (let i = 0; i < 5; i++) {
        const h = Math.sin(j * 12.9898 + i * 78.233 + k * 37.7) * 43758.5453, f = h - Math.floor(h), sgn = i % 2 ? 1 : -1;
        const d = j * .42 - camZ, lx = sgn * (1.9 + f * f * (3 + d * .55)) - v.camX + bend(d), x = gx(lx, d); if (x < -9 || x > v.W + 9) continue;
        const y = gy(lx, d), sc = v.f / d, sway = Math.sin(time * 1.7 + j + i) * .02;
        if (ripple) { if (i > 2) continue; const l = (.14 + .2 * f) * sc, up = .035 * sc * (k ? -1 : 1); ctx.moveTo(x - l, y); ctx.quadraticCurveTo(x - l * .4, y - up, x, y); ctx.quadraticCurveTo(x + l * .4, y + up, x + l, y - up * .4); continue; }
        ctx.moveTo(x, y); ctx.lineTo(x + (f - .5 + sway) * .09 * sc, y - (.07 + f * .09) * sc);
        ctx.moveTo(x + .05 * sc, y); ctx.lineTo(x + (.05 + (f - .3) * .1 + sway) * sc, y - (.05 + f * .06) * sc);
      } }
      ctx.lineWidth = Math.max(1, w * v.f / 6); ctx.stroke();
    }
    drawPaths(game, P, time, camZ, near, next, db);
    for (const w of game.waters) drawLoch(w, game, P, time, camZ);
    // brooks
    for (const it of game.items) {
      if (it.type !== 'brook') continue;
      const d1 = it.z - camZ, d2 = d1 + it.len;
      if (d2 < 1.3 || d1 > v.far) continue;
      band(d1, d2); ctx.fillStyle = rgb(tone(LANDS[land.nameAt(it.z)].water, .12), .98); ctx.fill();
      ctx.strokeStyle = 'rgba(64,92,120,.45)'; ctx.lineWidth = clamp(30 / d1, 0.8, 2.5);
      edge(Math.max(d1, 1.3)); ctx.stroke(); edge(d2); ctx.stroke();
      // ripples curl along it
      if (d1 > 1.6 && d1 < v.far - 3) {
        ctx.strokeStyle = 'rgba(248,244,226,.7)'; ctx.lineWidth = clamp(26 / d1, 0.7, 2.2);
        const dm = (d1 + d2) / 2, sc = v.f / dm;
        for (let i = -6; i <= 6; i++) {
          const wx = i * 2.1 + ((time * 0.7) % 2.1), dx = wx - v.camX + bend(dm);
          if (!seenL(dx, d2)) continue;
          const x = gx(dx, dm), y = gy(dx, dm), ry = Math.abs(gy(dx, d1) - gy(dx, d2)) * 0.3, r = 0.34 * sc;
          ctx.beginPath(); ctx.moveTo(x - r * 2.2, y + ry * 0.4);
          ctx.quadraticCurveTo(x - r, y - ry * 0.9, x, y);
          for (let k = 0; k <= 14; k++) { const u = k / 14, a = Math.PI + u * TAU * 1.25, rr = r * 0.45 * (1 - u); ctx.lineTo(x + r * 0.45 + Math.cos(a) * rr, y + Math.sin(a) * rr * (ry / r) * 1.6); }
          ctx.stroke();
        }
      }
    }
    for(const t of land.things){
      const d=t.z-camZ;
      if(d>26)break;
      if(d<2||!seen(t.x-v.camX,d)||onWater(game,t.z))continue;
      const size=(SMALL.has(t.key) ? .32 : SHADE[t.key] || .82)*t.k;
      flat(t.x-v.camX+.22*size,d,size,.38*size);
      ctx.fillStyle='#0f3a4a40';ctx.fill();
    }
    // shadows of what stands on the paths
    ctx.fillStyle = 'rgba(52,50,84,.17)';
    for (const it of game.items) {
      if (it.gone || it.type === 'brook' || it.type === 'barrow' || it.type === 'hole') continue;
      const d = it.z - camZ, dx = it.lane * LW - v.camX;
      if (!seen(dx, d + 0.5)) continue;
      flat(dx, d, 0.62, 0.3); ctx.fill();
    }
    for (const c of game.coins) {
      if (c.got || c.y > 1.2) continue;
      const d = c.z - camZ, dx = c.x - v.camX;
      if (d > 30) break; if (!seen(dx, d)) continue;
      flat(dx, d, 0.16, 0.09); ctx.fill();
    }
    // the sheet of washes, cut to the hill; then the pigment under the crest and the pencil along it
    const top = crest(v.cx) - 2 - Math.abs(v.tilt) * v.W * 0.5;
    ctx.drawImage(dome, 0, top, v.W, H - top);
    ctx.restore();
    ctx.beginPath(); for (let i = 0; i <= 48; i++) { const sx = (v.W * i) / 48; ctx.lineTo(sx, crest(sx)); }
    ctx.strokeStyle = 'rgba(58,74,70,.1)'; ctx.lineWidth = 9; ctx.stroke();
    ctx.strokeStyle = 'rgba(58,74,70,.14)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = 'rgba(78,62,66,.4)'; ctx.lineWidth = 1; ctx.stroke();
  }

  // smoke from a chimney: it rises, leans with the air and rolls up at the top
  function smoke(x, y, d, time, ph) {
    const dx = x - v.camX + bend(d), sc = v.f / d, sx = v.cx + sc * dx, sy = gy(dx, d, y);
    if (sx < -80 || sx > v.W + 80) return;
    ctx.strokeStyle = 'rgba(250,246,232,.62)'; ctx.lineWidth = Math.max(1, 0.11 * sc); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx, sy);
    const h = 1.5 * sc, lean = Math.sin(time * 0.5 + ph) * 0.25 * sc, r = 0.42 * sc;
    ctx.bezierCurveTo(sx - 0.2 * sc, sy - h * 0.4, sx + 0.3 * sc + lean * 0.5, sy - h * 0.7, sx + lean, sy - h);
    const cxx = sx + lean + r * 0.9, cyy = sy - h - r * 0.2, turn = time * 0.6 + ph;
    for (let i = 0; i <= 30; i++) { const u = i / 30, a = Math.PI * 0.95 + u * TAU * 1.6, rr = r * (1 - u * 0.92) * (1 + 0.06 * Math.sin(turn + u * 5)); ctx.lineTo(cxx + Math.cos(a) * rr, cyy + Math.sin(a) * rr); }
    ctx.stroke();
  }

  function paintHare(game, time, dt) {
    const over = game.state === 'over', sp0 = clamp(game.speed / 21, 0, 1), running = !over && !game.air, girl = api.runner === 'girl';
    // the bounds get longer as it goes faster, so the legs never blur
    // the girl takes two steps to a turn of u, and quicker ones as she speeds up
    if (running && pose.wasAir) pose.u = girl ? 0 : .73;
    if (running) pose.u = (pose.u + (girl ? dt * (1.55 + 0.6 * sp0) : (dt * game.speed) / (2.04 + game.speed * 0.16))) % 1;
    pose.duck += ((game.slide > 0 && !over ? 1 : 0) - pose.duck) * (1 - Math.exp(-dt * 24));
    const hopNow = running ? (girl ? step(pose.u) : stride(pose.u).hop) * (1 - pose.duck) : 0, hv = dt > 0 ? (hopNow - pose.hop) / dt : 0;
    pose.hop = hopNow;
    // a puff of dust where the hind feet push off
    if (running && pose.duck < 0.3 && dt > 0 && (pose.u < pose.lastU || (girl && pose.u >= 0.5 && pose.lastU < 0.5))) spark('puff', game.x, game.y);
    pose.lastU = pose.u;
    const want = clamp((game.lane * LW - game.x) * 0.42, -0.5, 0.5) + (game.bump > 0 ? game.bumpDir * Math.sin((game.bump / 0.28) * Math.PI) * 0.28 : 0) + v.B * 24;
    pose.lean += (want - pose.lean) * (1 - Math.exp(-dt * 18));
    if (pose.wasAir && !game.air) pose.sqV = -3.2;
    pose.wasAir = game.air;
    pose.sqV += ((1 - pose.squash) * 260 - pose.sqV * 16) * dt; pose.squash = clamp(pose.squash + pose.sqV * dt, 0.7, 1.15);
    // ears and scut are loose: they follow the body a beat late and overshoot
    const bodyV = over ? 0 : game.air ? game.vy * 0.22 : hv;
    pose.earV += ((clamp(bodyV * 0.35, -1, 1) - pose.ear) * 150 - pose.earV * 11) * dt; pose.ear = clamp(pose.ear + pose.earV * dt, -1.5, 1.5);
    pose.tailV += ((clamp(-bodyV * 0.5, -1, 1) - pose.tail) * 230 - pose.tailV * 12) * dt; pose.tail = clamp(pose.tail + pose.tailV * dt, -1.5, 1.5);
    // her hair swings a beat behind her steps and trails out of a turn
    const hxTo = girl ? -pose.lean * 0.3 + (running ? Math.sin(TAU * pose.u - 1.2) * 0.09 : 0) : 0;
    pose.hxV += ((hxTo - pose.hx) * 160 - pose.hxV * 9) * dt; pose.hx = clamp(pose.hx + pose.hxV * dt, -0.3, 0.3);
    // a slide throws up dust all the way
    if (game.slide > 0 && !game.air && !over && dt > 0 && (pose.dustIn -= dt) < 0) { pose.dustIn = 0.05; spark('puff', game.x, game.y); }
    const earsTo = game.fly > 0 ? 0.55 : game.air ? (game.vy > 0 ? 0.8 : 0.1) : 0.3 + 0.4 * sp0;
    pose.ears += (earsTo - pose.ears) * (1 - Math.exp(-dt * 10));
    const w = hareCv.width, g = hg;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, w);
    g.setTransform(hs, 0, 0, hs, w / 2, w * 0.66);
    const p = { time, u: pose.u, duck: pose.duck, lean: pose.lean, squash: pose.squash, ears: clamp(pose.ears + pose.ear * 0.4, 0, 1), splay: clamp(-pose.ear, 0, 1) * 0.55, earSwing: -pose.lean * 0.35 + Math.sin(pose.u * TAU) * 0.03, tail: pose.tail };
    p.fly = game.fly > 0;
    if (game.air) p.reach = p.fly ? (girl ? 1 : 0.55) : clamp(game.vy / 7, -0.5, 1);
    if (girl) { p.hairX = pose.hx; p.hairUp = clamp(-pose.ear * 0.8, 0, 1); }
    if (over && girl) { p.hit = game.overT; p.wet = game.cause === 'brook'; p.lean = 0; p.squash = 1; p.duck = 0; delete p.reach; }
    else if (over) {
      // A little recoil, then the ears droop.
      const t = game.overT, wet = game.cause === 'brook';
      const spin = wet ? 0 : Math.sin(t*10)*Math.exp(-t*3)*.72;
      const done = clamp((t - 0.9) * 2.5, 0, 1);
      p.reach = -1 + done * 0.3; p.duck = 0; p.lean = 0; p.droop = done; p.ears = 0; p.splay = 0; p.earSwing = 0; p.tail = 0; p.squash = wet ? 0.8 : 1;
      g.translate(0, -0.4); g.rotate(spin); g.translate(0, 0.4);
    }
    pose.head = (girl ? drawGirl : drawHare)(g, p) || null;
    paperOver(g, tex, w, w, 0, 0, girl ? 0.45 : 0.6);
  }

  // ------------------------------------------------------------------ frame
  // Spreads the picture that is about to be drawn over the one now on the screen.
  let wipeAt = WIPE, dreaming = false, wipeTo = 'meadow';
  function wipe(name) {
    wipeTo = name || api.soon[0] || 'meadow';
    const q = Math.min(1, 1300 / Math.max(cv.width, cv.height));
    past.width = wet.width = Math.round(cv.width * q); past.height = wet.height = Math.round(cv.height * q);
    const g = past.getContext('2d'); g.drawImage(skyCv, 0, 0, past.width, past.height); g.drawImage(cv, 0, 0, past.width, past.height);
    wipeAt = 0;
  }
  function drawWipe(dt, time) {
    if (wipeAt >= WIPE) return;
    const u = wipeAt / WIPE, k = past.width / v.W, x = v.cx, y = v.hareY - v.H * .14, r = Math.hypot(v.W / 2, Math.max(y, v.H - y)) * (.03 + 1.02 * u ** 1.9), turn = 1 + u * 1.6;
    wetg.setTransform(1, 0, 0, 1, 0, 0); wetg.globalCompositeOperation = 'copy'; wetg.globalAlpha = 1; wetg.drawImage(past, 0, 0); wetg.globalCompositeOperation = 'source-over';
    wreath.hole(wetg, x * k, y * k, r * k, turn);
    base(); ctx.drawImage(wet, 0, 0, v.W, v.H);
    wreath.rim(ctx, x, y, r, turn, Math.min(1, u * 8) * (1 - smooth((u - .8) / .2)), time, wipeTo);
    base(); wipeAt += dt;
  }

  function draw(game, tod, time, dt) {
    const over = !!game.dream && game.state === 'run';
    if (over !== dreaming) { dreaming = over; if (wipeAt >= WIPE) wipe(over ? 'dream' : land.nameAt(game.z)); }
    getReady(game);
    paint(game, tod, time, dt);
    drawWipe(dt, time);
  }

  function paint(game, tod, time, dt) {
    const W = v.W, H = v.H, camZ = game.z - D;
    v.camX += (game.x * 0.6 - v.camX) * (1 - Math.exp(-dt * 9));
    // the eye climbs with the hare: all the way onto a barrow, a third of the way into a jump
    const floor = game.state === 'over' ? 0 : game.floorAt(game.colLane, game.z);
    v.lift += (floor + (game.y - floor) * (game.fly > 0 ? 0.62 : game.high > 0 ? 0.5 : 0.35) - v.lift) * (1 - Math.exp(-dt * 7));
    // Ease the camera back after a fall to leave room for replay.
    const settle=game.state==='over'?1-Math.exp(-game.overT*4):0;
    v.camH = v.camH0 + v.lift - settle*H*.115*D/v.f;
    // the turn of the paths and the swell of the ground, a little ahead of the hare
    v.B = game.calm ? 0 : land.turnAt(game.z + 12) * 0.005;
    v.c = v.c0 * (1 + 0.38 * land.swellAt(game.z + 10));
    v.far = Math.sqrt(v.camH / v.c); v.xMax = Math.sqrt(v.camH / v.e);
    v.tilt = game.calm ? 0 : -v.B * 9 - pose.lean * 0.02;
    v.dTurn = v.B * game.speed * dt * 4.5; v.turn += v.dTurn;
    if(!game.calm)land.ensure(game.z);
    layDepths(camZ);
    follow(game, dt); paintYoung(time);
    const w = ahead(game, camZ), hour = hourAt(tod), PA = lightIn(hour, w.A), PB = w.B ? lightIn(hour, w.B) : PA, P = w.B ? between(PA, PB, smooth(w.u)) : PA, night = P.night;
    // through an arch: what is in the air there comes out to meet the runner
    if (!game.calm) { const i = land.landAt(game.z); if (api.index >= 0 && i === api.index + 1 && !game.dream) { rush(land.lands[i].name); api.crossed(land.lands[i].name); } api.index = i; api.here = land.lands[i].name; }
    if (game.dream && game.state === 'run') { api.dark = 1; drawDream(game, time, dt); return; }
    api.dark = P.dark;
    if (!game.calm) paintHare(game, time, dt);

    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, cv.width, cv.height);
    base();
    drawBeyond(w, PA, PB, time, dt, game);

    if(game.calm) {
      drawClearing(ctx,v,time,P,api.runner==='girl');
      return;
    }

    // gather every upright thing, then sort it far to near
    count = 0; list.length = 0;
    const brooks=game.items.filter(it=>it.type==='brook' && it.z-camZ<74);
    for (const t of land.things) {
      const d = t.z - camZ;
      if (d < 1.1) continue; if (d > 175) break;
      const small=SMALL.has(t.key);
      if(brooks.some(it=>t.z>it.z-.1 && t.z<it.z+it.len+.1)||onWater(game,t.z))continue;
      if(Math.abs(t.x)<4.4&&land.lands.some(L=>Math.abs(L.z1-t.z)<1.6))continue;
      if(d>(small?28:72)||Math.abs(t.x-v.camX+bend(d))>W*d/(2*v.f)+3)continue;
      // Butterflies rise from the verge as the runner approaches.
      if(t.key==='harebell' && Math.abs(t.x)>1.9 && t.v%3===0 && d>2 && d<18 && night<.5){
        const lift=clamp((13-d)/10,0,1);
        const bug=add(d-.04,null,t.x+Math.sin(t.ph+time*2)*.23,.38+t.k*.32+lift*lift*1.55+.12*Math.sin(time*3+t.ph),1,1,0,1,null,'butterfly');
        bug.ph=t.ph;
      }
      const arr = sp[t.key], s = arr[t.v % arr.length];
      const sh = t.sway ? Math.sin(time * 1.2 + t.ph) * 0.016 * t.sway : 0;
      const y = t.y ? t.y + Math.sin(time * .9 + t.ph) * .22 : 0;
      const ky = t.key === 'jelly' ? t.k * (1 + .08 * Math.sin(time * 2.2 + t.ph)) : t.key === 'sheep' ? t.k * (1 + 0.025 * Math.sin(time * 2.6 + t.ph)) : t.k;
      add(d, s, t.key === 'shoal' ? t.x + Math.sin(time * .5 + t.ph) * .8 : t.x, y, t.k * (t.key === 'shoal' ? (Math.cos(time * .5 + t.ph) < 0 ? -1 : 1) : t.flip), ky, sh, clamp((d-1.1)/1.3,0,1)*clamp(((small?28:72)-d)/(small?10:34),0,1), s.lit || null, s.smoke ? t : t.key === 'harebell' ? 'bluebell' : t.key === 'windmill' ? 'mill' : null).ph = t.ph;
    }
    // tufts stand along the edges of the paths and in the strips between them
    for (let j = Math.ceil((camZ + 1.5) / .8); j * .8 - camZ < 24; j++) for (let e = 0; e < 4; e++) {
      const z = j * .8 + hash(j * 4 + e) * .6, f = hash(j * 9 + e * 5); if (f > .74 || onWater(game, z) || brooks.some(it => z > it.z - .2 && z < it.z + it.len + .2)) continue;
      const lane = [-1.75, -.6, .6, 1.75][e], d = z - camZ; if (d < 1.4) continue;
      if (game.items.some(it => it.type === 'barrow' && Math.abs(it.lane * LW - lane) < .7 && z > it.z - .3 && z < it.z + it.len + .3)) continue;
      const L = LANDS[land.nameAt(z)], small = e === 1 || e === 2, bl = f < .09 ? L.verge[Math.abs(j) % 4] : L.grass, arr = sp[bl], s = arr[Math.abs(j) % arr.length];
      add(d, s, lane + (f - .37) * .16, 0, small ? .26 : .36, (small ? .4 : .56) * (.7 + f), Math.sin(time * 1.5 + j) * .05, clamp((d - 1.4), 0, 1) * clamp((24 - d) / 8, 0, 1), s.lit || null);
    }
    // the next world's plants spring up along the border as the runner comes near
    land.lands.forEach((L, i) => {
      const next = land.lands[i + 1], d0 = L.z1 - camZ; if (!next || d0 < 1.4 || d0 > 40) return;
      const N = LANDS[next.name];
      for (let j = 0; j < 30; j++) {
        const f = hash(j * 5.1 + i), h = hash(j * 2.3 + i * 7), x = (j % 2 ? 1 : -1) * (1.95 + (j >> 1) * .5 + f * .3), z = L.z1 - .5 + (h - .35) * 2.6, d = z - camZ;
        if (d < 1.5 || onWater(game, z) || brooks.some(it => z > it.z - .2 && z < it.z + it.len + .2)) continue;
        const up = clamp((36 - d - Math.abs(x) * .9) / 9, 0, 1), k = up * (1 + .5 * Math.sin(up * Math.PI)); if (k <= .02) continue;
        const arr = sp[j % 3 ? N.verge[j % 4] : N.grass], s = arr[j % arr.length];
        add(d, s, x, 0, (.8 + f * .5) * (j & 2 ? 1 : -1), (.9 + f * .55) * k, Math.sin(time * 1.6 + j) * .05, clamp((d - 1.4) / 1.2, 0, 1), s.lit || null);
      }
    });
    // reeds and lilies in the lochs
    for (const w of game.waters) if (LANDS[land.nameAt(w.z + 2)].lilies) for (let j = Math.ceil(w.z / 1.3) + 1; j * 1.3 < w.z + w.len - .8; j++) {
      const d = j * 1.3 - camZ; if (d < 1.5 || d > 40) continue;
      const sgn = j % 2 ? 1 : -1, f = hash(j * 2.3), al = clamp((40 - d) / 12, 0, 1);
      if (f < .45) add(d, sp.reeds[j & 1], sgn * (2.9 + f * 5), 0, 1, 1, Math.sin(time * 1.1 + j) * .04, al);
      else if (f < .8) add(d - .1, sp.lily, sgn * (2.25 + (f - .45) * 3), 0, .95, .95, 0, al);
    }
    // an arch where one land ends and the next begins
    land.lands.forEach((L, i) => {
      const d = L.z1 - camZ, next = land.lands[i + 1]; if (!next || d < 1.4 || d > 52 || game.fly > 0 && d < D + 3) return;
      // it fades as it goes over the runner, so that nothing hung in it hides them
      const al = clamp((52 - d) / 14, 0, 1) * clamp((d - 2.9) / 2, 0, 1), arc = sp.arches[next.name] || sp.bunting;
      add(d, arc, 0, 0, arc === sp.bunting ? 1.16 : 1, arc === sp.bunting ? 1.16 : 1, 0, al, arc.lit || null, 'arch');
    });
    if (game.gate) {
      const d = game.gate.z - camZ;
      if (d > 1.4 && d < 56) add(d, sp.gate, 0, 0, 1, 1, 0, clamp((56 - d) / 12, 0, 1), sp.gate.lit, 'gate');
    }
    if (api.farthest > 60) { const d = api.farthest - camZ; if (d > 1.4 && d < 52) add(d, sp.cairn, 2.5, 0, 1, 1, 0, clamp((52 - d) / 12, 0, 1)); }
    // A fisher stands in the shallows. Sort her with the reeds and trees.
    for (const w of game.waters) if (LANDS[land.nameAt(w.z + 2)].birds) for (const [u, sd] of [[.3, 1], [.72, -1]]) {
      const d = w.z + w.len * u - camZ;
      if (d > 3 && d < 34) add(d, null, sd * 3.3, 0, sd, 1, 0, clamp((34 - d) / 8, 0, 1), null, 'fisher');
    }
    for (const brook of brooks) {
      const d = brook.z + brook.len*.5 - camZ;
      if (d < 3 || d > 30 || !LANDS[land.nameAt(brook.z)].birds) continue;
      const side = Math.sin(brook.z*25 + land.seed) > 0 ? 1 : -1;
      add(d, null, side*2.72, 0, side, 1, 0, clamp((30-d)/8,0,1), null, 'fisher');
    }
    for (const it of game.items) {
      const d = it.z - camZ;
      if (it.gone || it.type === 'brook' || it.type === 'hole' || d > 56 || d + it.len < 1.2) continue;
      const x = it.lane * LW, skin = sp.skins[it.world ?? (it.world = land.nameAt(it.z))];
      if (it.type === 'barrow') {
        // Back to front quads interleave with the runner, other paths and stars.
        for(let j=0;j<it.len;j++){
          const dj=d+j;
          if(dj+1<1.6||dj>48)continue;
          const tile=add(dj+.5,null,x,0,1,1,0,1,null,'turf');
          tile.ramp=it.ramp;tile.index=j;tile.seed=Math.round(it.z);
        }
        if(!it.ramp && d>1.6)add(d,(skin?.face||sp.face)[0],x,0,1,1,0,clamp(d-1.6,0,1));
      } else {
        const arr = skin?.[it.type] || sp[it.type], s = arr[(it.v || 0) % arr.length];
        if (d > D - 1.2) { const o = add(d, s, x, 0, 1, 1, 0, passed(d), s.lit || null, it.type === 'roller' ? 'roller' : null); if (it.type === 'roller') { o.ph = it.z / .42 + it.spin; o.chaff = rgb(LANDS[it.world].bloom[0], .85); } }
      }
    }
    for (const c of game.coins) {
      const d = c.z - camZ;
      if (c.got || d < D - 1.2) continue; if (d > 48) break;
      add(d - 0.02, sp.star[0], c.x, c.y - 0.34 + Math.sin(time * 3 + c.z) * 0.05, starTurn(time, c.z), 1, Math.sin(time * 2.4 + c.z * 1.7) * 0.12, passed(d), null, 'star');
    }
    for (const gf of game.gifts) {
      const d = gf.z - camZ;
      if (gf.fair && gf.lane === 0 && d > 1.5 && d < 48) {
        const lantern=sp.lantern[0];
        add(d,sp.bunting,0,0,1,1,.016*Math.sin(2*time),clamp((48-d)/20,0,1));
        for (const side of [-1,1]) for (let j=-1;j<=2;j++) {
          const depth=d+4*j;
          if (depth<1.5) continue;
          add(depth,lantern,side*2.08,0,.78,.78,0,clamp((48-depth)/18,0,1),lantern.lit);
        }
      }
      if (gf.got || d < 1.3 || d > 48) continue;
      const arr = sp[gf.kind], s = arr[gf.kind === 'leveret' ? game.young % arr.length : 0];
      if (gf.kind === 'leveret') { const hop = Math.max(0, Math.sin(time * 5.4)) * .16 * clamp((26 - d) / 10, 0, 1); add(d - 0.02, s, gf.lane * LW, Math.max(0, gf.y - .75) + (gf.y > BH ? 0 : 0) + hop, 1.05, 1.05 + hop * .4, 0, 1, null, 'gift'); }
      else add(d - 0.02, s, gf.lane * LW, gf.y - 0.4 + Math.sin(time * 2.2) * 0.08, 1.25, 1.25, 0, 1, null, 'gift');
    }
    // what floats takes its place among them, so it passes behind things too
    for (let q = 0; q < motes.length; q++) {
      const m = motes[q], L = LANDS[land.nameAt(camZ + m.d)], fall = L.air === 'snow' ? -.7 : L.air === 'bubble' ? .8 : L.air === 'maple' || L.air === 'sakura' ? -.35 : L.air === 'spark' ? .7 : L.air === 'feather' ? -.2 : 0;
      m.d -= game.speed * dt * 0.85 + 0.6 * dt; m.y += fall * dt * (.6 + m.r * .5);
      if (fall && m.y < 0) m.y += 3.8; else if (fall && m.y > 4) m.y -= 3.9;
      if (m.d < 1.6) { m.d = 36 + Math.random() * 14; m.x = (Math.random() - 0.5) * 16; m.y = 0.2 + Math.random() * 3.4; }
      if (q > 29 && !L.thick) continue;
      add(m.d, null, m.x + Math.sin(time * 0.9 + m.ph) * 0.5, m.y + Math.sin(time * 1.3 + m.ph * 2) * 0.3, 1, 1, 0, 1, null, 'mote').m = Object.assign(m, { air: L.air });
    }
    addYoung();
    if (game.fly) add(D + 1.3, null, 0, 0, 1, 1, 0, 1, null, 'escort');
    add(D + 0.05, null, game.x, game.y, 1, 1, 0, 1, null, 'hare');
    list.sort((a, b) => b.d - a.d);

    lctx.setTransform(1, 0, 0, 1, 0, 0); lctx.globalCompositeOperation = 'source-over'; lctx.globalAlpha = 1;
    lctx.clearRect(0, 0, lightCv.width, lightCv.height);
    lit = false;
    // by night the wreath shines
    if (w.B && night > .2) { toLights(false); wreath.rim(lctx, w.x, w.y, w.r, w.turn, rimOf(w) * .62 * night, time, w.B); toPicture(); }
    let i = 0;
    const drawOne = (o) => {
      if (o.extra === 'fisher') {
        const dx = o.x-v.camX+bend(o.d);
        base();
        ctx.globalAlpha = o.al;
        flock.fisher(gx(dx,o.d), gy(dx,o.d), v.f/o.d, o.kx, o.d, time);
        return;
      }
      if(o.extra==='butterfly'){
        const dx=o.x-v.camX+bend(o.d);
        base();ctx.save();ctx.translate(gx(dx,o.d),gy(dx,o.d,o.y));
        ctx.globalAlpha=clamp((18-o.d)/5,0,1)*(1-night*2);
        ctx.rotate(Math.sin(time*2+o.ph)*.5);
        butterfly(ctx,time+o.ph,v.f/o.d*.013);ctx.restore();return;
      }
      if (o.extra === 'turf') { drawTurf(o); return; }
      if (o.extra === 'mote') { mote(o, night, time); return; }
      if (o.extra === 'escort') {
        base(); flock.escort(v, game, time);
        return;
      }
      if (o.extra === 'young') { drawYoung(o, time); return; }
      if (o.extra === 'gate') drawPortal(o, time);
      if (o.extra === 'roller') { drawRoller(o, night); return; }
      if (o.extra === 'hare') {
        drawHareAt(game, time);
        if (lit) { toLights(true); lctx.globalAlpha = hareAt.a; lctx.drawImage(hareCv, hareAt.x, hareAt.y, hareAt.w, hareAt.w); toPicture(); }
        return;
      }
      if (o.extra === 'gift') ringsAt(o, time);
      if (!put(o.s, o.x, o.y, o.d, o.kx, o.ky, o.sh, o.al)) return;
      if (o.extra === 'mill') {
        const dx = o.x - v.camX + bend(o.d), q = (v.f / o.d / sp.sails.ppu) * Math.abs(o.kx);
        base(); ctx.globalAlpha = o.al; ctx.translate(gx(dx, o.d), gy(dx, o.d, o.s.meta.hub * o.ky)); ctx.rotate(time * .55 + o.ph); ctx.scale(q, q);
        ctx.drawImage(sp.sails.cv, -sp.sails.cv.width / 2, -sp.sails.cv.height / 2); base();
      }
      if (o.extra && o.extra.key) { base(); smoke(o.x + o.kx * o.s.meta.sx, o.s.meta.sy * o.ky, o.d, time, o.extra.ph); }
      // it hides the lights behind it, then shines itself
      if (lit) { toLights(true); put(o.s, o.x, o.y, o.d, o.kx, o.ky, o.sh, o.al); toPicture(); }
      if (o.extra === 'star') { toLights(false); glow(sp.glow, o.x, o.y + 0.3, o.d, 0.5 + 0.35 * night, (0.3 + 0.55 * night) * o.al); toPicture(); }
      else if (o.extra === 'gift') { toLights(false); glow(sp.glow, o.x, o.y + 0.45, o.d, 1.1, 0.5 + 0.4 * night); toPicture(); }
      else if (o.extra === 'bluebell' && night > .2) { if (o.d < 20) { toLights(false); glow(sp.glowCool, o.x, .3 * o.ky, o.d, .62 * o.ky, .42 * night * o.al * (.75 + .25 * Math.sin(time * 1.6 + o.ph))); toPicture(); } }
      else if (o.extra === 'gate') { toLights(false); put(o.lit, o.x, o.y, o.d, o.kx, o.ky, o.sh, Math.max(night, .85) * o.al); toPicture(); }
      else if (o.extra === 'arch' && o.lit) { toLights(false); put(o.lit, o.x, o.y, o.d, o.kx, o.ky, o.sh, Math.max(night, .6) * o.al); toPicture(); }
      else if (o.lit && night > 0.03) { toLights(false); put(o.lit, o.x, o.y, o.d, o.kx, o.ky, o.sh, night * o.al); toPicture(); }
    };
    // behind the crest
    for (; i < list.length; i++) { const o = list[i]; if (seen(o.x - v.camX, o.d)) break; drawOne(o); }
    base();
    drawGround(game, P, time);
    // the hill hides what shines behind it
    if (lit) { toLights(true); domePath(lctx); lctx.fill(); toPicture(); }
    if (cuts.length) {
      toLights(false); lctx.strokeStyle = 'rgba(190,240,232,1)';
      for (const [dx, d, n, al] of cuts) { flatSpiral(lctx, dx, d, .29, 2.3, n); lctx.globalAlpha = night * al * .9; lctx.lineWidth = Math.max(1, .04 * v.f / d); lctx.stroke(); glow(sp.glowCool, dx + v.camX, .02, d, .8, .3 * night * al); }
      toPicture();
    }
    // A veil of mist at the distant bend softens the details behind
    // the next few obstacles, leaving the foreground at full contrast.
    for(;i<list.length && list[i].d>26;i++)drawOne(list[i]);
    base();
    const horizon=crest(v.cx);
    const haze=ctx.createLinearGradient(0,horizon-H*.11,0,horizon+H*.12);
    haze.addColorStop(0,rgb(P.low,0));haze.addColorStop(.47,rgb(P.low,.2));haze.addColorStop(1,rgb(P.low,0));
    ctx.fillStyle=haze;ctx.fillRect(0,horizon-H*.11,W,H*.23);
    flock.mist(v, time, night, true);
    for (; i < list.length; i++) drawOne(list[i]);
    base();

    // the hour's colour, over everything painted so far
    if (P.a > 0.004) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = rgb(P.tint, P.a); ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
    }

    // the sun lies across the land from wherever it stands
    if (P.sun) {
      const sx = W * (.09 + .82 * P.sun.u), k = (.13 + .2 * (1 - P.sun.up)) * (1 - night) * P.open, gr = ctx.createRadialGradient(sx, v.crestY, 0, sx, v.crestY, Math.max(W, H) * .62);
      gr.addColorStop(0, 'rgba(255,226,150,' + k + ')'); gr.addColorStop(1, 'rgba(255,214,150,0)');
      ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    }

    // then the sheet of lights: windows, lanterns and carvings by night, fireflies, the stars always a little
    if (lit) ctx.drawImage(lightCv, 0, 0, W, H);
    // the runner keeps some of its own colour in the dark, as if the moon were on it
    if (night > 0.05) { ctx.globalAlpha = 0.66 * night * hareAt.a; ctx.drawImage(hareCv, hareAt.x, hareAt.y, hareAt.w, hareAt.w); for (const y of young) drawYoung({ young: { ...y, al: .5 * night, bare: true } }, time); base(); }
    ctx.globalAlpha = 1;

    drawAir(game, P, time, dt);
    runAway(dt);
    if (game.safe > 0 && game.rescuedAt != null) {
      const age = game.time - game.rescuedAt;
      if (age < 1.45) {
        const sc = v.f/D, y = gy(game.x-v.camX,D,game.y+.58);
        ctx.save();
        ctx.globalAlpha=clamp(2-age*1.38,0,1);
        for (let i=0;i<8;i++) {
          ctx.save();
          const a = TAU*i/8+age*1.6;
          ctx.translate(gx(game.x-v.camX,D)+Math.cos(a)*sc*(.35+age),
            y+sc*(Math.sin(a)*.52-age*(.7+i%3*.25)));
          ctx.rotate(Math.cos(a)*.6);
          butterfly(ctx,time+i,sc*.014); ctx.restore();
        }
        ctx.restore();
      }
    }
  }

  // One pace of a barrow: its sides with a kerb of stones, the turf over it, the
  // trodden line along its back, and grass that hangs over the edge.
  function drawTurf(o){
    const a=Math.max(1.55,o.d-.5), b=o.d+.52;
    const height=t=>o.ramp?Math.min(t/RAMP,1)*BH:BH;
    const h0=height(o.index), h1=height(o.index+1.02), n=o.seed*31+o.index;
    const at=(off,d,y)=>{ const x=o.x+off-v.camX+bend(d); return [gx(x,d),gy(x,d,y)]; };
    const quad=(p,q,r,t,col)=>{ ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.lineTo(...r);ctx.lineTo(...t);ctx.closePath();ctx.fillStyle=col;ctx.fill(); };
    const g0=land.groundAt(eyeZ+o.d), turf=vivid(tone(g0,.2),1.25), wall=vivid(tone(g0,-.36),1.1), earth=land.groundAt(eyeZ+o.d,'path'), sc=v.f/o.d;
    base();
    ctx.globalAlpha=clamp((48-o.d)/15,0,1);
    for(const side of [-1,1]){
      const e=side*.57, m=at(e,o.d,0);
      if((m[0]-v.cx)*side>0) continue;               // that side faces away from us
      quad(at(e,a,0),at(e,b,0),at(e,b,h1),at(e,a,h0),rgb(wall));
      quad(at(e,a,h0*.55),at(e,b,h1*.55),at(e,b,h1),at(e,a,h0),rgb(tone(wall,.14),.7));
      if(o.d<30)for(let k=0;k<2;k++){
        const d=a+(b-a)*(.25+k*.5), [x,y]=at(e,d,.17), w=Math.abs(at(e,d-.24,0)[0]-at(e,d+.24,0)[0])*.55+.05*sc;
        ctx.beginPath();ctx.ellipse(x,y,w,.2*v.f/d*(.8+.3*hash(n+k)),0,0,TAU);
        ctx.fillStyle=rgb(tone([146,146,164],(hash(n*3+k)-.5)*.35));ctx.fill();ctx.strokeStyle='rgba(50,48,76,.45)';ctx.lineWidth=Math.max(.7,.018*sc);ctx.stroke();
      }
    }
    quad(at(-.58,a,h0),at(.58,a,h0),at(.58,b,h1),at(-.58,b,h1),rgb(tone(turf,-.16)));
    quad(at(-.5,a,h0),at(.5,a,h0),at(.5,b,h1),at(-.5,b,h1),rgb(turf));
    const w0=.21+.04*Math.sin((o.seed+o.index)*1.9), w1=.21+.04*Math.sin((o.seed+o.index+1)*1.9);
    quad(at(-w0-.05,a,h0),at(w0+.05,a,h0),at(w1+.05,b,h1),at(-w1-.05,b,h1),rgb(tone(earth,-.16),.75));
    quad(at(-w0,a,h0),at(w0,a,h0),at(w1,b,h1),at(-w1,b,h1),rgb(earth,.9));
    if(o.d<26){
      ctx.lineCap='round';ctx.lineWidth=Math.max(1,.026*sc);
      for(let k=0;k<11;k++){
        const u=hash(n*7+k), d=a+(b-a)*(k/11), y=h0+(h1-h0)*(k/11), sd=k%2?1:-1, [x,yy]=at(sd*(.5+.07*u),d,y), q=v.f/d;
        ctx.strokeStyle=k%3?rgb(tone(turf,.34)):rgb(tone(wall,.05));
        ctx.beginPath();ctx.moveTo(x,yy);ctx.quadraticCurveTo(x+sd*.05*q,yy-.09*q,x+sd*(.07+.07*u)*q,yy+(u-.62)*.16*q);ctx.stroke();
        if(k<5){const [fx,fy]=at((u<.5?-1:1)*(.3+.16*hash(n+k*3)),d,y+.02);
          ctx.fillStyle=u<.25?'#fff3d2':u<.4?'#f2b16d':rgb(tone(turf,k%2?.3:-.2),.8);ctx.beginPath();ctx.ellipse(fx,fy,.035*q,.022*q,0,0,TAU);ctx.fill();}
      }
    }
    if(lit){
      toLights(true);lctx.beginPath();
      for(const [e,d,y] of [[-.58,a,0],[-.58,a,h0],[-.58,b,h1],[.58,b,h1],[.58,a,h0],[.58,a,0]])lctx.lineTo(...at(e,d,y));
      lctx.fill();toPicture();
    }
    ctx.globalAlpha=1;
  }

  function drawRoller(o, night) {
    const dx = o.x - v.camX + bend(o.d), sc = v.f / o.d, x = gx(dx, o.d), y = gy(dx, o.d, .43 + .05 * Math.abs(Math.sin(o.ph))), q = sc * 1.08;
    const stamp = (g, s = o.s) => { const k = q / s.ppu; g.save(); g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); g.globalAlpha = o.al; g.translate(x, y); g.rotate(o.ph); g.scale(k, k); g.drawImage(s.cv, -s.ax * s.ppu, -(s.ay - .42) * s.ppu); g.restore(); };
    if (lit) { toLights(true); stamp(lctx); toPicture(); }
    stamp(ctx); base();
    if (o.s.lit && night > .03) { toLights(false); stamp(lctx, o.s.lit); toPicture(); base(); }
    // chaff flies off behind it, or spray, or snow
    ctx.fillStyle = o.chaff || 'rgba(246,216,140,.8)';
    for (let i = 0; i < 6; i++) { const u = (o.ph * .3 + i / 6) % 1; ctx.beginPath(); ctx.ellipse(x + Math.sin(i * 9 + o.ph * .1) * .5 * sc, y - (.35 + u * .5) * sc, .05 * sc, .015 * sc, i + o.ph, 0, TAU); ctx.fill(); }
  }

  // what is inside the ring: night, turning
  function drawPortal(o, time) {
    const dx = -v.camX + bend(o.d), sc = v.f / o.d, x = gx(dx, o.d), y = gy(dx, o.d, 2.5), R = 2.3 * sc;
    base(); ctx.globalAlpha = o.al;
    const gr = ctx.createRadialGradient(x, y, 0, x, y, R);
    gr.addColorStop(0, 'rgba(255,246,214,.96)'); gr.addColorStop(.3, 'rgba(190,204,250,.85)'); gr.addColorStop(.75, 'rgba(72,84,176,.8)'); gr.addColorStop(1, 'rgba(40,46,120,.85)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill();
    if (lit) { toLights(true); lctx.globalAlpha = o.al; lctx.beginPath(); lctx.arc(x, y, R, 0, TAU); lctx.fill(); toPicture(); }
    ctx.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      ctx.strokeStyle = k % 2 ? 'rgba(255,248,214,.75)' : 'rgba(170,226,240,.6)'; ctx.lineWidth = Math.max(1, .05 * sc); ctx.beginPath();
      for (let i = 0; i <= 26; i++) { const u = i / 26, a = k / 6 * TAU + time * 1.3 + u * 3.4; ctx.lineTo(x + Math.cos(a) * R * u * .96, y + Math.sin(a) * R * u * .96); } ctx.stroke();
    }
    toLights(false); lctx.globalAlpha = .55 * o.al; lctx.drawImage(sp.glowCool, x - R * 1.7, y - R * 1.7, R * 3.4, R * 3.4); toPicture(); base();
  }

  // -------------------------------------------------------------- the leverets
  // They go where the runner went, a little later. What it did is kept for a
  // second so that each can do the same when it gets there.
  const SPOTS = () => v.H >= v.W ? [[-.46, 4.36], [.48, 4.22], [.02, 3.9]] : [[-.6, 4.62], [.62, 4.5], [.04, 4.2]];
  let young = [], coats = [];
  function follow(game, dt) {
    if (dt > 0 && game.state === 'run') {
      hist.push({ t: game.time, x: game.x, y: game.y, duck: game.slide > 0 ? 1 : 0, air: game.air });
      while (hist.length > 2 && hist[0].t < game.time - 1) hist.shift();
    }
    while (coats.length < game.young) { joined[coats.length] = game.time; coats.push([0, 1, 2].find((c) => !coats.includes(c)) ?? 0); }
    young = SPOTS().slice(0, game.young).map(([ox, d], i) => {
      const at = game.time - (D - d + .5) / Math.max(6, game.speed) - .04 * i;
      let h = hist[0]; for (const e of hist) if (e.t <= at) h = e;
      // they are small, and jump lower
      const floor = h && h.y > BH - .2 ? BH : 0;
      return h && { ox, d, x: h.x + ox, y: h.y < floor ? h.y : floor + (h.y - floor) * .58, duck: h.duck, air: h.air, k: clamp((game.time - joined[i]) * 3.4, 0, 1), c: coats[i], i, over: game.state === 'over' ? game.overT : 0, u: game.time * (2.1 + .05 * game.speed) + i * .37 };
    }).filter(Boolean);
  }
  const addYoung = () => { for (const y of young) add(y.d, null, y.x, y.y, 1, 1, 0, 1, null, 'young').young = y; for (const f of fled) add(f.d, null, f.x, 0, 1, 1, 0, 1, null, 'young').young = f; };
  function drawYoung(o, time) {
    const y = o.young, dx = y.x - v.camX, sc = v.f / y.d, x = gx(dx, y.d), jump = y.over ? 0 : Math.sin(y.k * Math.PI) * .5, sy = gy(dx, y.d, y.y + jump), ground = gy(dx, y.d, Math.min(y.y, y.y > BH - .2 ? BH : 0));
    base(); ctx.fillStyle = y.bare ? 'transparent' : 'rgba(40,44,80,.24)'; ctx.beginPath(); ctx.ellipse(x, ground, .24 * sc, .075 * sc, 0, 0, TAU); ctx.fill();
    const k = sc * (.55 + .45 * y.k) * .84 * 1.5, lay = (g) => { g.globalAlpha = y.al ?? 1; g.drawImage(youngCv, y.cell * youngCv.height, 0, youngCv.height, youngCv.height, x - k / 2, sy - k * .78, k, k); g.globalAlpha = 1; };
    lay(ctx);
    if (lit && !y.bare) { toLights(true); lay(lctx); toPicture(); }
  }
  // Paint each one that is about, once a frame, in its own cell.
  function paintYoung(time) {
    const all = [...young, ...fled].slice(0, 6), w = youngCv.height;
    if (!all.length) return;
    yg.setTransform(1, 0, 0, 1, 0, 0); yg.clearRect(0, 0, youngCv.width, w);
    all.forEach((y, i) => {
      y.cell = i; yg.setTransform(hs, 0, 0, hs, (i + .5) * w, w * .78);
      drawLeveret(yg, { u: y.over ? .02 : (y.u % 1), air: y.air && !y.over, duck: y.duck, time, lean: y.lean || 0 }, COATS[y.c].map((c) => rgb(c)));
    });
    paperOver(yg, tex, w * all.length, w, 0, 0, .5);
  }
  // one of them takes fright and makes for the hedge
  function flee() { const y = young[young.length - 1], c = coats.pop() ?? 0, side = Math.random() < .5 ? -1 : 1; fled.push({ cell: 0, x: y ? y.x : 0, y: 0, d: 4.4, side, t: 0, c, k: 1, u: 0, duck: 0, lean: side * .3, al: 1 }); }
  function runAway(dt) { for (let i = fled.length - 1; i >= 0; i--) { const f = fled[i]; f.t += dt; f.u += dt * 3; f.x += f.side * dt * 5; f.d += dt * 1.6; f.al = clamp(2 - f.t * 1.8, 0, 1); if (f.t > 1.2) fled.splice(i, 1); } }

  // -------------------------------------------------------- over the sky
  const NIGHT = { night: 1, a: 0 };
  function drawDream(game, time, dt) {
    const camZ = game.z - D, age = game.time - game.dream.at, left = (game.dream.end - game.z) / game.speed;
    v.B = .0042 * Math.sin(age * .55) * clamp(age / 2, 0, 1) * clamp(left / 2, 0, 1); v.tilt = -v.B * 9 - pose.lean * .02; v.c = v.c0;
    v.far = Math.sqrt(v.camH / v.c); layDepths(camZ);
    paintHare(game, time, dt);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; base();
    dream.back(ctx, v, game, time);
    dream.leap(ctx, v, time, 1);
    dream.clouds(ctx, v, game, time);
    dream.road(ctx, v, game, time, { ribbon, flat, seen });
    dream.leap(ctx, v, time + .7, -1);
    count = 0; list.length = 0;
    for (const c of game.coins) {
      const d = c.z - camZ; if (c.got || d < D - 1.2) continue; if (d > 48) break;
      add(d - 0.02, sp.star[0], c.x, c.y - 0.34 + Math.sin(time * 3 + c.z) * 0.05, 1.08 * starTurn(time, c.z), 1.08, Math.sin(time * 2.4 + c.z * 1.7) * 0.12, passed(d) * clamp((48 - d) / 10, 0, 1), null, 'star');
    }
    addYoung(); runAway(dt);
    add(D + 0.05, null, game.x, game.y, 1, 1, 0, 1, null, 'hare');
    list.sort((a, b) => b.d - a.d);
    for (const o of list) {
      if (o.extra === 'hare') { drawHareAt(game, time); continue; }
      if (o.extra === 'young') { drawYoung(o, time); continue; }
      base(); glow(sp.glow, o.x, o.y + .3, o.d, .95, .75 * o.al); put(o.s, o.x, o.y, o.d, o.kx, o.ky, o.sh, o.al);
    }
    base();
    drawAir(game, NIGHT, time, dt);
  }

  function ringsAt(o, time) {
    base();
    const dx = o.x - v.camX + bend(o.d), sc = v.f / o.d, sx = v.cx + sc * dx, sy = gy(dx, o.d, o.y + 0.45);
    for (let k = 0; k < 3; k++) {
      const u = (time * 0.5 + k / 3) % 1;
      ctx.strokeStyle = `rgba(255,244,206,${0.55 * (1 - u)})`; ctx.lineWidth = Math.max(1, 0.035 * sc);
      ctx.beginPath(); ctx.arc(sx, sy, (0.35 + u * 0.55) * sc, 0, TAU); ctx.stroke();
    }
  }

  function drawHareAt(game, time) {
    base();
    const dx = game.x - v.camX, sc = v.f / D, floor = game.state === 'over' ? 0 : game.floorAt(game.colLane, game.z);
    const sx = v.cx + sc * dx, sy = gy(dx, D, game.y);
    // shadow on whatever is under it
    const lift = clamp(1 - (game.y - floor + pose.hop * 2) / 2.2, 0.3, 1);
    ctx.fillStyle = `rgba(52,50,84,${0.22 * lift})`;
    ctx.beginPath(); ctx.ellipse(sx, gy(dx, D, floor) + 0.02 * sc, 0.4 * sc * lift, 0.13 * sc * lift, 0, 0, TAU); ctx.fill();
    if (game.state === 'over' && game.cause === 'brook') {
      for (let k = 0; k < 3; k++) { const u = (game.overT * 0.9 + k / 3) % 1; ctx.strokeStyle = `rgba(248,244,226,${0.7 * (1 - u)})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(sx, sy, (0.3 + u * 0.9) * sc, (0.1 + u * 0.3) * sc, 0, 0, TAU); ctx.stroke(); }
    }
    if (game.fly > 0) {
      // the dandelion seed it hangs from: a stem, and a head of down
      const a = Math.min(1, game.fly / 0.6), sway = Math.sin(time * 1.7) * 0.12 * sc;
      const top = sy - 2.25 * sc, hx = sx + sway, R = 0.52 * sc;
      ctx.globalAlpha = a;
      ctx.strokeStyle = 'rgba(96,128,88,.9)'; ctx.lineWidth = Math.max(1.2, 0.035 * sc); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sx, sy - 1.0 * sc); ctx.quadraticCurveTo(sx - sway * 0.6, sy - 1.7 * sc, hx, top); ctx.stroke();
      const gr = ctx.createRadialGradient(hx, top, 0, hx, top, R * 1.25); gr.addColorStop(0, 'rgba(255,252,236,.85)'); gr.addColorStop(0.6, 'rgba(255,250,228,.4)'); gr.addColorStop(1, 'rgba(255,250,228,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(hx, top, R * 1.25, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,253,242,.95)'; ctx.lineWidth = Math.max(0.8, 0.014 * sc); ctx.fillStyle = '#fffdf4';
      for (let k = 0; k < 22; k++) {
        const an = (k / 22) * TAU + Math.sin(time * 0.8) * 0.15, r = R * (0.82 + (k % 3) * 0.09), x = hx + Math.cos(an) * r, y = top + Math.sin(an) * r * 0.92;
        ctx.beginPath(); ctx.moveTo(hx, top); ctx.lineTo(x, y); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, Math.max(1, 0.03 * sc), 0, TAU); ctx.fill();
      }
      ctx.fillStyle = '#d8c080'; ctx.beginPath(); ctx.arc(hx, top, 0.07 * sc, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
      toLights(false);
      lctx.globalAlpha = a*.7;
      lctx.drawImage(sp.glow, hx-2*R, top-2*R, 4*R, 4*R);
      toPicture();
    }
    const w = (hareCv.width / hs)*sc, blink = game.safe > 0 ? .8+.2*Math.cos(time*14) : 1;
    ctx.globalAlpha = blink;
    ctx.drawImage(hareCv, sx - w / 2, sy - w * 0.66, w, w);
    hareAt.x = sx - w / 2; hareAt.y = sy - w * 0.66; hareAt.w = w; hareAt.a = blink;
    ctx.globalAlpha = 1;
    // what it carries goes round it: the clover, and the toadstool while its spring lasts
    if (game.state !== 'over') {
      const orbit = (s, ph, al) => { const a = time * 2.2 + ph, k = 0.5 * sc, x = sx + Math.cos(a) * 0.55 * sc, y = sy - 0.75 * sc + Math.sin(a * 1.3) * 0.12 * sc; ctx.globalAlpha = al; ctx.drawImage(s.cv, x - k / 2, y - k / 2, k, k); ctx.globalAlpha = 1; };
      const age = game.time - game.cloverAt;
      if (game.clover && age < 1.6) orbit(sp.clover[0], 0, clamp(1.6-age,0,1));
      if (game.high > 0) orbit(sp.shroom[0], Math.PI, game.high < 2 && Math.sin(time * 22) > 0 ? 0.35 : 1);
    }
    if (game.state === 'over' && game.cause !== 'brook' && game.overT > 0.9) {
      // it sees stars for a moment
      ctx.strokeStyle = 'rgba(255,240,190,.9)'; ctx.lineWidth = 1.4;
      for (let k = 0; k < 3; k++) {
        const a = game.overT * 3 + (k * TAU) / 3, x = sx + ((pose.head ? pose.head.x : 0) + Math.cos(a) * 0.36) * sc, y = sy + ((pose.head ? pose.head.y - 0.12 : -1.02) + Math.sin(a) * 0.1) * sc, r = 0.07 * sc;
        ctx.beginPath(); for (let j = 0; j <= 16; j++) { const u = j / 16, th = u * TAU * 1.5 + a; ctx.lineTo(x + Math.cos(th) * r * u, y + Math.sin(th) * r * u); } ctx.stroke();
      }
    }
  }

  // a seed drifting by day, a firefly by night
  function mote(o, night, time) {
    const m = o.m, dx = o.x - v.camX + bend(o.d), sc = v.f / o.d, sx = v.cx + sc * dx, sy = gy(dx, o.d, o.y);
    if (sx < -20 || sx > v.W + 20 || sy > v.H + 20) return;
    const fade = clamp((o.d - 1.6) / 3, 0, 1) * clamp((50 - o.d) / 10, 0, 1);
    if (m.air === 'spark') {
      const tw = .5 + .5 * Math.sin(time * 6 + m.ph * 3), r = Math.max(4, (.2 + .16 * m.r) * sc);
      toLights(false); lctx.globalAlpha = fade * (.5 + .5 * tw); lctx.drawImage(sp.glow, sx - r, sy - r, r * 2, r * 2); lctx.fillStyle = m.ph > 4 ? '#ffe7a6' : '#ff9c52'; lctx.beginPath(); lctx.arc(sx, sy, Math.max(.9, .028 * m.r * sc), 0, TAU); lctx.fill(); toPicture();
    } else if (m.air === 'spore') {
      const tw = .45 + .55 * Math.sin(time * 1.8 + m.ph * 3) ** 2, r = Math.max(5, (.34 + .2 * m.r) * sc);
      toLights(false); lctx.globalAlpha = fade * tw; lctx.drawImage(m.ph < 4 ? sp.glowCool : sp.glow, sx - r, sy - r, r * 2, r * 2); toPicture();
    } else if (night > 0.3 && !STILL.has(m.air)) {
      const tw = 0.5 + 0.5 * Math.sin(time * 2.4 + m.ph * 3), r = Math.max(5, 0.5 * sc);
      toLights(false); lctx.globalAlpha = fade * night * tw; lctx.drawImage(sp.glow, sx - r, sy - r, r * 2, r * 2); toPicture();
    } else {
      // each land has something of its own in the air
      const calm = STILL.has(m.air); base(); ctx.globalAlpha = fade * .85 * (calm ? 1 : 1 - night * 2);
      bit(m.air === 'seed' || m.air === 'petal' ? (m.ph > 4 ? 'petal' : 'seed') : m.air, sx, sy, Math.max(1.1, .055 * m.r * sc), m.ph + time * 1.4, m.ph, time);
      ctx.globalAlpha = 1;
    }
  }

  // One small thing in the air: a petal, a leaf, a flake, a bubble, a seed.
  function bit(air, x, y, r, rot, ph, time) {
    if (air === 'snow') {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r * (ph > 5 ? .5 : .9), 0, TAU); ctx.fill();
      if (ph > 5 && r > 2.2) { ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(.7, r * .2); ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = rot * .5 + k * TAU / 6; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 1.9, y + Math.sin(a) * r * 1.9); } ctx.stroke(); }
    } else if (air === 'bubble') {
      const q = r * (.8 + ph * .16); ctx.strokeStyle = 'rgba(240,255,246,.9)'; ctx.lineWidth = Math.max(.8, q * .16); ctx.beginPath(); ctx.arc(x, y, q, 0, TAU); ctx.stroke();
      ctx.fillStyle = 'rgba(220,255,244,.2)'; ctx.fill(); ctx.beginPath(); ctx.arc(x, y, q * .62, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
    } else if (air === 'maple') {
      ctx.fillStyle = ['#d2583c', '#e88a3e', '#f0b85a', '#b4433f'][Math.floor(ph * 7) % 4]; const q = r * 1.5, f = .3 + .7 * Math.abs(Math.sin(time * 2.1 + ph));
      for (const k of [-.85, 0, .85]) { ctx.beginPath(); ctx.ellipse(x + Math.sin(rot + k) * q * .7, y - Math.cos(rot + k) * q * .7 * f, q * .36, q * .9, rot + k, 0, TAU); ctx.fill(); }
    } else if (air === 'sakura') {
      const q = r * 1.7, f = .3 + .7 * Math.abs(Math.sin(time * 1.9 + ph)); ctx.fillStyle = ['#ffd6dc', '#f9afc0', '#fff1ee'][Math.floor(ph * 5) % 3];
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(q, q * f); ctx.beginPath(); ctx.moveTo(0, 1); ctx.bezierCurveTo(.95, .5, .8, -.9, .22, -1); ctx.lineTo(0, -.68); ctx.lineTo(-.22, -1); ctx.bezierCurveTo(-.8, -.9, -.95, .5, 0, 1); ctx.fill(); ctx.restore();
    } else if (air === 'sand') {
      ctx.fillStyle = ph < 3 ? '#fff0c8' : '#ffd08a'; ctx.beginPath(); ctx.ellipse(x, y, r * 2.4, r * .34, -.12 + .1 * Math.sin(time + ph), 0, TAU); ctx.fill();
    } else if (air === 'spark') {
      const q = r * 3.2; ctx.drawImage(sp.glow, x - q, y - q, q * 2, q * 2); ctx.fillStyle = ph < 3 ? '#ffe7a6' : '#ff9c52'; ctx.beginPath(); ctx.arc(x, y, r * .6, 0, TAU); ctx.fill();
    } else if (air === 'feather') {
      const q = r * 2.1; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(time * 1.4 + ph) * .9 + ph); ctx.fillStyle = '#fffdf8'; ctx.beginPath(); ctx.moveTo(0, q); ctx.quadraticCurveTo(q * .62, 0, 0, -q); ctx.quadraticCurveTo(-q * .42, 0, 0, q); ctx.fill(); ctx.strokeStyle = 'rgba(178,150,210,.8)'; ctx.lineWidth = Math.max(.6, q * .08); ctx.beginPath(); ctx.moveTo(0, q * 1.4); ctx.lineTo(0, -q * .7); ctx.stroke(); ctx.restore();
    } else if (air === 'gild') {
      // flakes of gold leaf, and now and then a drop of red lead
      const q = r * 1.2; if (ph > 5) { ctx.fillStyle = '#d04636'; ctx.beginPath(); ctx.arc(x, y, q * .6, 0, TAU); ctx.fill(); return; }
      const f = Math.sin(time * 3 + ph); ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(q, q * (.25 + .75 * Math.abs(f))); ctx.fillStyle = f > .6 ? '#fff6cf' : f > 0 ? '#f4c65c' : '#d99a35'; ctx.beginPath(); ctx.moveTo(-1, -.6); ctx.lineTo(.7, -1); ctx.lineTo(1, .5); ctx.lineTo(-.4, 1); ctx.fill(); ctx.restore();
    } else if (air === 'spray') {
      ctx.fillStyle = ph < 2 ? '#fff' : '#eaf8f4'; ctx.beginPath(); ctx.arc(x, y, r * .8, 0, TAU); ctx.fill();
    } else if (air === 'spore') {
      ctx.globalAlpha *= .9; const q = r * 4.4; ctx.drawImage(ph < 4 ? sp.glowCool : sp.glow, x - q, y - q, q * 2, q * 2);
    } else if (air === 'seed') {
      // a seed on its parachute
      ctx.strokeStyle = '#fffbe8'; ctx.lineWidth = Math.max(.6, r * .22); ctx.beginPath();
      for (let k = -2; k <= 2; k++) { ctx.moveTo(x, y + r * 1.6); ctx.lineTo(x + k * r * .75, y - r * (1 - k * k * .13)); } ctx.stroke();
    } else {
      ctx.fillStyle = air === 'leaf' ? (ph < 3 ? '#e8b45e' : '#b9cf7c') : air === 'heath' ? '#dcaedd' : '#ffd3c6';
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.7, r * (.35 + .6 * Math.abs(Math.sin(time * 2.6 + ph))), rot, 0, TAU); ctx.fill();
    }
  }
  // Through an arch: the wreath bursts and flies past the runner, with a gust of
  // the new world's air behind it. It goes up and to the sides, never over the paths.
  function rush(name) {
    const air = LANDS[name].air, S = Math.min(v.W, v.H), y0 = v.crestY + v.H * .06, orn = wreath.ornaments(name);
    parts.push({ kind: 'wave', col: wreath.glow(name), x: v.cx, y: y0, vx: 0, vy: 0, g: 0, drag: 0, life: .85, max: .85, r: Math.hypot(v.W, v.H) * .62, a: 1, rot: 0, spin: 0 });
    for (let i = 0; i < 26; i++) {
      const a = Math.PI * (.93 + 1.14 * i / 25), out = S * (.34 + .12 * Math.random()), k = .7 + Math.random() * .7, life = .8 + Math.random() * .6;
      parts.push({ kind: 'orn', s: orn[i % orn.length], x: v.cx + Math.cos(a) * out, y: y0 + Math.sin(a) * out * .8, vx: Math.cos(a) * out * k, vy: Math.sin(a) * out * k, g: 0, drag: -1.7, life, max: life, r: S * (.07 + .05 * Math.random()), a: 1, rot: a, spin: (Math.random() - .5) * 4 });
    }
    for (let i = 0; i < 54; i++) {
      const a = i * 2.399, d = S * (.03 + .13 * Math.sqrt(i / 54)), k = 1.5 + Math.random() * 1.1, life = .9 + Math.random() * .9;
      parts.push({ kind: 'air', air: air === 'petal' && i % 2 ? 'seed' : air, x: v.cx + Math.cos(a) * d, y: y0 + Math.sin(a) * d * .8, vx: Math.cos(a) * d * k, vy: Math.sin(a) * d * k, g: 0, drag: -1.9, life, max: life, r: S * (.004 + .004 * Math.random()), a: 1, rot: a, spin: 2 + Math.random() * 3, ph: Math.random() * TAU });
    }
  }

  // the wisp's lights and the sparks of the moment
  function drawAir(game, P, time, dt) {
    const night = P.night, sc0 = v.f / D;
    // the wisp: lights circle the hare while it draws the stars in
    if (game.wisp > 0 && game.state === 'run') {
      const dx = game.x - v.camX, sx = v.cx + sc0 * dx, sy = gy(dx, D, game.y + 0.5), fade = Math.min(1, game.wisp / 1.5);
      for (let k = 0; k < 5; k++) {
        const a = time * 3 + (k * TAU) / 5, r = 0.3 * sc0;
        ctx.globalAlpha = fade * 0.9; ctx.drawImage(sp.glow, sx + Math.cos(a) * 0.75 * sc0 - r, sy + Math.sin(a * 1.0) * 0.3 * sc0 - Math.sin(a * 2 + k) * 0.2 * sc0 - r, r * 2, r * 2);
      }
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0 || p.s && !p.s.cv.width) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.vx *= Math.exp(-p.drag * dt); p.vy *= Math.exp(-p.drag * dt);
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
      const u = p.life / p.max;
      if (p.kind === 'home') {
        const t = 1 - u, e = t * t * (3 - 2 * t), x = p.x0 + (p.tx - p.x0) * e + Math.sin(t * Math.PI) * p.bow, y = p.y0 + (p.ty - p.y0) * e, q = p.r * (1 - e) + 9 * e;
        ctx.globalAlpha = .9; ctx.drawImage(sp.glow, x - q * 1.5, y - q * 1.5, q * 3, q * 3);
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot); ctx.drawImage(sp.star[0].cv, -q, -q * .93, q * 2, q * 2); ctx.restore();
        if (p.life - dt <= 0) api.counted();
        continue;
      }
      ctx.globalAlpha = Math.min(1, u * 2) * p.a;
      if (p.kind === 'air') { ctx.globalAlpha = Math.min(1, u * 2.5, (1 - u) * 6) * .95; bit(p.air, p.x, p.y, p.r * (1 + (1 - u) * 2.6), p.rot, p.ph, time); }
      else if (p.kind === 'orn') { ctx.globalAlpha = Math.min(1, u * 2.6, (1 - u) * 9); wreath.stamp(ctx, p.s, p.x, p.y, p.r * (1 + (1 - u) * 1.7), p.rot); }
      else if (p.kind === 'wave') { const q = p.r * (1 - u) ** .8; for (const [w, a] of [[.2, .2], [.08, .4], [.02, .8]]) { ctx.globalAlpha = a * u; ctx.strokeStyle = rgb(p.col); ctx.lineWidth = p.r * w; ctx.beginPath(); ctx.arc(p.x, p.y, q, 0, TAU); ctx.stroke(); } }
      else if (p.kind === 'glow') { const r = p.r * (0.6 + u); ctx.drawImage(sp.glow, p.x - r, p.y - r, r * 2, r * 2); }
      else if (p.kind === 'leaf') { ctx.fillStyle = p.col; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.45, p.rot, 0, TAU); ctx.fill(); }
      else if (p.kind === 'text') { ctx.font = 'italic 700 ' + Math.round(p.r) + 'px "Cormorant Garamond", Georgia, serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(22,62,73,.8)'; ctx.strokeText(p.text, p.x, p.y); ctx.fillStyle = p.col; ctx.fillText(p.text, p.x, p.y); }
      else if (p.kind === 'ring') { ctx.strokeStyle = p.col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.6 - u), 0, TAU); ctx.stroke(); }
      else { ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * u), 0, TAU); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }

  // sparks at a place in the world. kind: star, dust, burst, leaves, splash, gift
  function spark(kind, x, y, dz = 0, text = '') {
    const d = D + dz, dx = x - v.camX + bend(d), sc = v.f / d, sx = v.cx + sc * dx, sy = gy(dx, d, y), u = sc / 60;
    const one = (o) => { if (parts.length > 240) return; const p = Object.assign({ x: sx, y: sy, vx: 0, vy: 0, g: 0, drag: 1.5, life: 0.6, r: 3 * u, a: 1, rot: 0, spin: 0, kind: 'dot', col: '#fff6dc' }, o); p.max = p.life; parts.push(p); };
    const rnd = (a, b) => a + Math.random() * (b - a);
    if (kind === 'close') {
      one({ kind: 'text', text, x: clamp(sx + x * 0, 40, v.W - 40), vy: -70 * u, drag: 1.4, r: Math.max(20, 26 * u), col: '#ffe39a', life: .8 });
      for (let i = 0; i < 9; i++) one({ kind: 'leaf', x: sx + rnd(-8, 8) * u, vx: rnd(-90, 90) * u, vy: rnd(-150, -30) * u, g: 240 * u, r: rnd(2, 4) * u, spin: rnd(-9, 9), col: '#fff0c4', life: rnd(.35, .7) });
    } else if (kind === 'friend') {
      one({ kind: 'ring', col: 'rgba(255,226,196,.95)', r: 40 * u, life: .5 });
      if (text) one({ kind: 'text', text, y: sy - 70 * u, vy: -46 * u, drag: 1, r: Math.max(24, 34 * u), col: '#ffe39a', life: 1.15 });
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; one({ kind: 'leaf', vx: Math.cos(a) * 150 * u, vy: Math.sin(a) * 150 * u - 60 * u, g: 260 * u, drag: 2, r: rnd(3, 5) * u, spin: rnd(-6, 6), col: ['#ffd3c6', '#fff3d2', '#f2b16d'][i % 3], life: rnd(.6, 1) }); }
    } else if (kind === 'star') {
      one({ kind: 'ring', col: 'rgba(255,238,180,.9)', r: 14 * u, life: 0.35 });
      one({ kind: 'glow', r: 26 * u, life: 0.3, a: 0.8 });
      for (let i = 0; i < 5; i++) { const a = rnd(0, TAU), s = rnd(40, 130) * u; one({ vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40 * u, g: 160 * u, r: rnd(1.5, 3) * u, col: '#ffe9a6', life: rnd(0.3, 0.6) }); }
    } else if (kind === 'puff') {
      for (let i = 0; i < 2; i++) one({ x: sx + rnd(-10, 10) * u, vx: rnd(-30, 30) * u, vy: rnd(10, 60) * u, drag: 3, r: rnd(2.5, 4.5) * u, a: 0.4, col: '#f4ecd0', life: rnd(0.25, 0.4) });
    } else if (kind === 'dust') {
      for (let i = 0; i < 6; i++) one({ x: sx + rnd(-14, 14) * u, vx: rnd(-70, 70) * u, vy: rnd(-50, -10) * u, drag: 4, r: rnd(3, 6) * u, a: 0.5, col: '#f4ecd0', life: rnd(0.3, 0.55) });
    } else if (kind === 'burst' || kind === 'leaves') {
      const cols = kind === 'leaves' ? ['#8fb06e', '#a9c07a', '#f4ecd0'] : ['#f4ecd0', '#c9c6d2', '#ffe9a6'];
      for (let i = 0; i < 16; i++) { const a = rnd(0, TAU), s = rnd(60, 260) * u; one({ kind: 'leaf', vx: Math.cos(a) * s, vy: Math.sin(a) * s - 90 * u, g: 420 * u, r: rnd(3, 6) * u, spin: rnd(-9, 9), col: cols[i % 3], life: rnd(0.5, 1) }); }
      one({ kind: 'ring', col: 'rgba(255,250,230,.8)', r: 34 * u, life: 0.4 });
    } else if (kind === 'splash') {
      for (let i = 0; i < 16; i++) one({ vx: rnd(-120, 120) * u, vy: rnd(-300, -90) * u, g: 620 * u, r: rnd(2, 4.5) * u, col: '#eaf4f4', life: rnd(0.5, 0.9) });
    } else if (kind === 'gift') {
      for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; one({ kind: 'glow', vx: Math.cos(a) * 170 * u, vy: Math.sin(a) * 170 * u, drag: 3, r: 9 * u, life: 0.7 }); }
      one({ kind: 'ring', col: 'rgba(255,244,206,.9)', r: 44 * u, life: 0.5 });
    }
  }

  // A caught star goes up to the counter in a curve.
  function toTally(x, y, dz) {
    const d = D + dz, sc = v.f / d, sx = v.cx + sc * (x - v.camX + bend(d)), sy = gy(x - v.camX, d, y);
    if (parts.filter((p) => p.kind === 'home').length > 14) return;
    const [tx, ty] = api.tally(); if (!tx) return;
    parts.push({ kind: 'home', x: sx, y: sy, x0: sx, y0: sy, tx, ty, bow: (Math.random() - .2) * v.W * .16, vx: 0, vy: 0, g: 0, drag: 0, life: .62, max: .62, r: sc * .3, a: 1, rot: 0, spin: 9 });
  }

  // Keep canvas identities across resizes so detached surfaces stay watched.
  function surfaces() {
    const sheets = [dome, ...Object.values(bands).flat().map((b) => b.cv), ...wreath.sheets, skyB, farB, past, wet, hareCv, youngCv, lightCv, flock.bank, flockB.bank, dream.sheet, auroraCv, ...drawClearing.surfaces, ...Object.values(tex)];
    for (const s of [...Object.values(sp).flat(), ...Object.values(sp.arches), ...Object.values(sp.skins).flatMap((k) => Object.values(k).flat())]) {
      if (!s.cv && !s.getContext) continue;
      sheets.push(s.cv || s);
      if (s.lit) sheets.push(s.lit.cv);
    }
    return sheets;
  }

  // Keep the country, camera, particles and pose. Resize repaints the hills
  // and resets the visible, runner and light contexts, even at the same size.
  function rebuild(time) {
    pool.length = list.length = count = 0;
    T = ctx; lit = false;
    Object.assign(tex, makeTextures(11));
    Object.defineProperties(sp, Object.getOwnPropertyDescriptors(makeSprites(tex, 3)));
    wreath.repaint(); used.clear(); dropBands(); wipeAt = WIPE;
    flock = migration(ctx, tex, { brushes, paperOver, TAU, FLY_T }); flockB = migration(farBg, tex, { brushes, paperOver, TAU, FLY_T });
    paintAurora(); dream.prepare(v);
    drawClearing.rebuild(v, time, api.runner === 'girl');
  }

  const contextLost = () => ctx.isContextLost?.() || sky.isContextLost?.();
  const api = { toTally, tally: () => [40, 40], counted() {}, v, resize, rebuild, surfaces, contextLost, draw, spark, flee, wipe, farthest: 0, index: -1, here: 'meadow', soon: [], dark: 0, crossed() {}, hop: drawClearing.hop, reset(s, order) { land.reset(s, order); api.index = -1; dreaming = false; v.camX = 0; v.lift = 0; v.turn=0; parts.length=0; hist.length=0; fled.length=0; coats.length=0; Object.assign(pose,{lean:0,duck:0,wasAir:false,squash:1,sqV:0}); }, land, sprites: sp, tex, runner: 'hare' };
  return api;
}
