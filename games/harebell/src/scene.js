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

import { butterfly } from './characters.js?v=ffba6efa';
import { clearing } from './meadow.js?v=ffba6efa';
import { LW, BH, RAMP, makeRng } from './rules.js?v=ffba6efa';
import { makeTextures, makeSprites, makeHills, paperOver, rgb, mix, tone, vivid, TAU, CREAM, INK } from './paint.js?v=ffba6efa';
import { drawGirl, step } from './girl.js?v=ffba6efa';
import { drawHare, stride } from './hare.js?v=ffba6efa';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const D = 5;            // the eye is this far behind the hare
const FAR = 54;         // the crest is this far ahead of the eye
const CHUNK = 16;

// ------------------------------------------------------------- hours of the day
// t runs 0..1 round the clock. tint is washed over the land, a = how strongly.
const HOURS = [
  { t: 0.0, top: [83, 155, 177], mid: [187, 221, 199], low: [255, 220, 148], tint: [255, 236, 200], a: 0.0, night: 0 },
  { t: 0.36, top: [76, 150, 179], mid: [164, 211, 210], low: [248, 234, 198], tint: [255, 226, 190], a: 0.03, night: 0 },
  { t: 0.47, top: [112, 106, 164], mid: [228, 152, 142], low: [252, 208, 134], tint: [236, 138, 112], a: 0.22, night: 0.1 },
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
// [sprite, how often, nearest to the paths, farthest, how much it sways]
const LANDS = {
  meadow: { ground: [116, 164, 103], n: 7, things: [['treeRound', 2, 3.8, 15, 1], ['treeCloud', 1, 4, 15, 1], ['bush', 2, 3.2, 14, 0.6], ['sheep', 1.2, 3, 11, 0], ['haystack', 0.6, 3.6, 12, 0], ['daisy', 3, 2, 8, 3], ['gold', 2, 2, 8, 3], ['harebell', 3.2, 2, 8, 3], ['tuft', 4, 2, 9, 3], ['boulder', 0.5, 2.8, 11, 0]] },
  wood: { ground: [77, 140, 104], n: 13, things: [['treeRound', 4, 3.8, 15, 1], ['treeTall', 2, 3.4, 15, 0.7], ['pine', 4, 3.4, 15, 0.6], ['birch', 3, 3.2, 14, 1], ['fern', 4, 2, 9, 2.4], ['mushroom', 2, 2, 7, 0], ['bush', 2, 3.1, 12, 0.6], ['tuft', 2, 2, 8, 3], ['harebell', 1.6, 2, 7, 3]] },
  moor: { ground: [133, 157, 105], n: 8, things: [['menhir', 3, 3.1, 13, 0], ['boulder', 3, 2.8, 13, 0], ['heather', 6, 2, 10, 2.4], ['tuft', 3, 2, 9, 3], ['treeCloud', 0.4, 5, 14, 1], ['harebell', 2, 2, 8, 3], ['tower', 0.14, 7, 13, 0], ['bush', 1, 3.2, 12, 0.6]] },
  village: { ground: [140, 170, 90], n: 8, things: [['cottage', 2.2, 5.2, 13, 0], ['lantern', 2, 2.5, 3.4, 0], ['sheep', 2, 3, 10, 0], ['haystack', 1.2, 4, 12, 0], ['treeRound', 1.5, 4, 15, 1], ['bush', 2, 3.2, 13, 0.6], ['daisy', 3, 2, 8, 3], ['gold', 2, 2, 8, 3], ['tuft', 2, 2, 8, 3], ['birch', 1, 3.4, 14, 1]] },
};
const SMALL = new Set(['tuft', 'daisy', 'gold', 'harebell', 'heather', 'fern', 'mushroom']);
const NAMES = Object.keys(LANDS);

class Country {
  constructor(seed) { this.reset(seed); }
  reset(seed) {
    this.seed = seed; this.rnd = makeRng(seed * 31 + 5);
    // any of the four lands may be the first
    this.lands = [{ z0: -100, z1: 200 + this.rnd() * 160, name: NAMES[(this.rnd() * NAMES.length) | 0] }];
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
  landAt(z) {
    let last = this.lands[this.lands.length - 1];
    while (last.z1 < z + 200) {
      let name; do name = NAMES[(this.rnd() * NAMES.length) | 0]; while (name === last.name);
      last = { z0: last.z1, z1: last.z1 + 240 + this.rnd() * 220, name };
      this.lands.push(last);
    }
    for (let i = this.lands.length - 1; i >= 0; i--) if (z >= this.lands[i].z0) return i;
    return 0;
  }
  // the colour of the grass at z, running from one land into the next
  groundAt(z) {
    const i = this.landAt(z), L = this.lands[i], g = LANDS[L.name].ground, nx = this.lands[i + 1];
    if (nx && L.z1 - z < 70) return mix(LANDS[nx.name].ground, g, (L.z1 - z) / 70);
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
    const r = makeRng(this.seed * 7919 + k * 104729 + 11), z0 = k * CHUNK, land = LANDS[this.lands[this.landAt(z0 + CHUNK / 2)].name];
    const total = land.things.reduce((s, t) => s + t[1], 0), out = [];
    const n = Math.round(land.n * 2 * (0.7 + r() * 0.6));
    for (let i = 0; i < n; i++) {
      let p = r() * total, th = land.things[0];
      for (const t of land.things) { if ((p -= t[1]) < 0) { th = t; break; } }
      const [key, , min, max, sway] = th, small = SMALL.has(key), side = r() < 0.5 ? -1 : 1;
      // small things also grow in the grass between the paths
      const mid = small && r() < 0.08, x = mid ? side * (0.6 + (r() - 0.5) * 0.16) : side * (min + (max - min) * r() ** 1.7);
      out.push({ key, v: (r() * 8) | 0, x, z: z0 + r() * CHUNK, k: (0.85 + r() * 0.3) * (mid ? 0.34 : 1), flip: r() < 0.5 ? -1 : 1, sway, ph: r() * TAU });
    }
    // Clumps grow beyond the outside paths. Keep the middle open.
    for(const side of [-1,1])for(let i=0;i<8;i++){
      const z=z0+2*i+r()*1.5, x=side*(2.06+r()**2*1.8);
      const plant=(key,k,dx=0)=>out.push({key,v:i,x:x+side*dx,z,k,flip:side,sway:2,ph:r()*TAU});
      plant('grass',.5+r()*.63,.28);
      if(r()<.69)plant(['harebell','daisy','gold','heather'][i%4],.47+r()*.58);
    }
    out.sort((a, b) => a.z - b.z);
    for (const o of out) this.things.push(o);
    for (let i = 0; i < 3; i++) this.patches.push({ x: (r() - 0.5) * 20, z: z0 + r() * CHUNK, rx: 1.4 + r() * 2.8, rz: 0.9 + r() * 1.6, lt: r() < 0.5 });
    this.patches.sort((a, b) => a.z - b.z);
  }
}

// ------------------------------------------------------------------- the scene
export function makeScene(cv, skyCv, seed = 1) {
  const ctx = cv.getContext('2d'), sky = skyCv.getContext('2d');
  const tex = makeTextures(11), sp = makeSprites(tex, 3), land = new Country(seed);
  const drawClearing = clearing(tex,sp);
  const v = { dTurn: 0, W: 0, H: 0, dpr: 1, cx: 0, cyv: 0, f: 1, camH: 1, c: 0, e: 0, crestY: 0, hareY: 0, camX: 0, xMax: 10, drop: 0, camH0: 1, c0: 0, lift: 0, B: 0, tilt: 0, far: FAR, turn: 0 };
  let dome = null, strips = [], stripW = 0, stripH = 0, hareCv = document.createElement('canvas'), hg = hareCv.getContext('2d'), hs = 1;
  const stars = [], clouds = [], motes = [], parts = [], birds = { t: 6, list: [] };
  const R = makeRng(seed + 99);
  for (let i = 0; i < 90; i++) stars.push({ x: R(), y: R() ** 1.4, r: 0.5 + R() * 1.1, ph: R() * TAU, big: R() < 0.12 });
  for (let i = 0; i < 7; i++) clouds.push({ x: R() * 1.5, y: 0.04 + R() * 0.22, k: 0.6 + R() * 0.7, sp: 0.004 + R() * 0.006, v: i % 4 });
  for (let i = 0; i < 30; i++) motes.push({ x: (R() - 0.5) * 16, y: 0.2 + R() * 3.4, d: 2 + R() * 46, ph: R() * TAU, r: 0.5 + R() * 0.9 });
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
    const q = Math.min(1, 640 / Math.max(W, H));
    skyCv.width = Math.round(W * q); skyCv.height = Math.round(H * q);
    paintDome(); paintStrips();
    hs = Math.min(300, (v.f / D) * dpr);
    hareCv.width = hareCv.height = Math.ceil(hs * 3.6);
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
    dome = document.createElement('canvas'); dome.width = Math.round(v.W * q); dome.height = Math.round((v.H - top) * q); dome.top = top;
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

  function paintStrips() {
    stripW = Math.round(clamp(v.W * 1.5, 900, 2048)); stripH = Math.round(clamp(v.H * 0.25, 120, 300));
    strips = [0, 1, 2].map((i) => makeHills(tex, seed * 17 + i * 5 + 1, stripW, stripH, i));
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

  // one side of a path: points from the bottom of the screen to where it goes over the crest
  const STEPS = [1.3, 1.8, 2.5, 3.4, 4.5, 6, 8, 10.5, 13.5, 17, 21, 26, 32, 38, 44, 50, 56, 63, 71, 80];
  function side(dx, out) {
    out.length = 0;
    for (let i = 0; i < STEPS.length; i++) {
      let d = STEPS[i], lx = dx + bend(d);
      if (!seenL(lx, d)) {
        if (!i) return;
        let lo = STEPS[i - 1], hi = d;
        for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2; if (seenL(dx + bend(m), m)) lo = m; else hi = m; }
        d = lo; lx = dx + bend(d); out.push(gx(lx, d), gy(lx, d));
        return;
      }
      out.push(gx(lx, d), gy(lx, d));
    }
  }
  const sideA = [], sideB = [];
  function ribbon(dx0, dx1) {
    side(dx0, sideA); side(dx1, sideB);
    ctx.beginPath();
    for (let i = 0; i < sideA.length; i += 2) ctx.lineTo(sideA[i], sideA[i + 1]);
    for (let i = sideB.length - 2; i >= 0; i -= 2) ctx.lineTo(sideB[i], sideB[i + 1]);
    ctx.closePath();
  }

  // ------------------------------------------------------------------- the sky
  function drawSky(P, time) {
    const W = v.W, H = v.H, q = skyCv.width / W;
    sky.setTransform(q, 0, 0, q, 0, 0);
    const horizon = v.crestY + v.drop, gr = sky.createLinearGradient(0, 0, 0, horizon);
    gr.addColorStop(0, rgb(P.top)); gr.addColorStop(0.55, rgb(P.mid)); gr.addColorStop(1, rgb(P.low));
    sky.fillStyle = gr; sky.fillRect(0, 0, W, H);
    // Long ribbons of northern light, a fainter veil at dawn.
    for(let j=0;j<2;j++){
      const glow=sky.createLinearGradient(0,0,0,horizon);
      glow.addColorStop(0,'#80edd900');glow.addColorStop(.55,j?'#f4b9fa66':'#77efd5a8');glow.addColorStop(1,'#c3e99600');
      sky.globalAlpha=.1+P.night*.8;sky.fillStyle=glow;
      sky.beginPath();sky.moveTo(0,0);
      for(let i=0;i<=60;i++){
        const u=i/60, a=time*.25+u*6+j*.87;
        sky.lineTo(u*W,horizon*(.36+j*.19+.115*Math.sin(a)+.05*Math.sin(a*2.15)));
      }
      sky.strokeStyle='#bcffe680';sky.lineWidth=1;sky.stroke();sky.lineTo(W,0);sky.fill();
    }
    sky.globalAlpha=1;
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
    // the wash drifts, slowly
    sky.setTransform(1, 0, 0, 1, 0, 0);
    const p = sky.createPattern(tex.bloom, 'repeat');
    if (p.setTransform) p.setTransform(new DOMMatrix().translate(time * 2.2, time * 0.4).scale(1.5));
    sky.globalAlpha = 0.22; sky.fillStyle = p; sky.fillRect(0, 0, skyCv.width, skyCv.height);
    sky.globalAlpha = 1;
  }

  function drawFar(P, time, dt) {
    const W = v.W, H = v.H;
    for (const c of clouds) {
      c.x += c.sp * dt - v.dTurn * 0.35; if (c.x > 1.45) c.x -= 1.9; else if (c.x < -0.45) c.x += 1.9;
      const s = sp.cloud[c.v], w = Math.min(Math.max(W, 450) * 0.53,H*.7) * c.k, h = (w * s.h) / s.w;
      ctx.globalAlpha = 0.87 - 0.66 * P.night;
      ctx.drawImage(s.cv, c.x * W - w / 2, c.y * H, w, h);
    }
    ctx.globalAlpha = 1;
    // birds, now and then
    if ((birds.t -= dt) < 0 && P.night < 0.5) {
      birds.t = 14 + Math.random() * 16;
      const dir = Math.random() < 0.5 ? -1 : 1, y = H * (0.08 + Math.random() * 0.16);
      for (let i = 0; i < 5 + ((Math.random() * 3) | 0); i++) birds.list.push({ x: dir > 0 ? -30 - i * 22 : W + 30 + i * 22, y: y + Math.abs(i - 2) * 9 + Math.random() * 6, dir, ph: Math.random() * TAU, s: 5 + Math.random() * 2 });
    }
    ctx.strokeStyle = rgb(INK, 0.55); ctx.lineWidth = 1.2; ctx.lineCap = 'round';
    for (let i = birds.list.length - 1; i >= 0; i--) {
      const b = birds.list[i];
      b.x += b.dir * 34 * dt; b.y += Math.sin(time + b.ph) * 2 * dt;
      if (b.x < -60 || b.x > W + 60) { birds.list.splice(i, 1); continue; }
      const f = Math.sin(time * 7 + b.ph) * 0.5;
      ctx.beginPath(); ctx.moveTo(b.x - b.s, b.y - b.s * f); ctx.quadraticCurveTo(b.x - b.s * 0.4, b.y - b.s * (0.5 + f * 0.4), b.x, b.y); ctx.quadraticCurveTo(b.x + b.s * 0.4, b.y - b.s * (0.5 + f * 0.4), b.x + b.s, b.y - b.s * f); ctx.stroke();
    }
    // three bands of hills, each paler than the one in front of it
    const foot = v.crestY + v.drop + 10;
    for (let i = 0; i < 3; i++) {
      const y = foot - stripH + (i - 2) * stripH * 0.2, off = (((time * (2.5 + i * 3.5) + v.camX * (5 + i * 9) + v.turn * W * (0.75 + i * 0.12)) % stripW) + stripW) % stripW;
      // the horizon tips with the turn
      ctx.setTransform(v.dpr, v.tilt * v.dpr, 0, v.dpr, 0, -v.cx * v.tilt * v.dpr);
      for (let x = -off; x < W; x += stripW) ctx.drawImage(strips[i], x, y, stripW, stripH + 40);
      base();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = rgb(mix(P.low, P.mid, 0.3), 0.23 - i * 0.095); ctx.fillRect(0, y - 60, W, stripH + 160);
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  // --------------------------------------------------------------- the hill
  function drawGround(game, P, time) {
    const camZ = game.z - D, H = v.H;
    ctx.fillStyle = rgb(vivid(land.groundAt(game.z + 12), 1.4).map((x) => x * 0.93));
    domePath(ctx); ctx.fill();
    ctx.save(); ctx.clip();
    // Cool pools of shade give way to a warm wash at the crest.
    const sunlit=ctx.createLinearGradient(0,v.crestY,0,H);
    sunlit.addColorStop(0,'#fff3b75c');sunlit.addColorStop(.5,'#2a716113');sunlit.addColorStop(1,'#104c5c8a');
    ctx.fillStyle=sunlit;ctx.fillRect(0,0,v.W,H);
    // patches of    // patches of lighter and darker grass
    for (const p of land.patches) {
      const d = p.z - camZ, dx = p.x - v.camX;
      if (d < 1.5) continue; if (d > v.far) break;
      if (!seen(dx, d + p.rz)) continue;
      flat(dx, d, p.rx, p.rz); ctx.fillStyle = p.lt ? 'rgba(248,244,196,.11)' : 'rgba(60,96,84,.1)'; ctx.fill();
    }
    // A worn golden centre and softer margins. The little strokes move
    // with the ground, so there is a sense of speed without a striped road.
    for(let l=-1;l<=1;l++){
      const dx=l*LW-v.camX;
      for(const [half,col] of [[.49,'#c3c07887'],[.422,'#e9c68fc7'],[.36,'#f5dca26b']]){
        ribbon(dx-half,dx+half);ctx.fillStyle=col;ctx.fill();
      }
      for(let j=Math.ceil((camZ+1.7)/.77);;j++){
        const d=j*.77-camZ;
        if(d>23||!seen(dx,d+1))break;
        const f=Math.sin(j*31.76+l*8.21), sign=f<0?-1:1;
        flat(dx+f*.37,d,.026+.054*Math.abs(f),.045);
        ctx.fillStyle=j%3?'#a0533638':'#fff4c697';ctx.fill();
        if(d<13){
          flat(dx+sign*(.4+.1*Math.sin(j*21)),d-.16,.028,.032);
          ctx.fillStyle='#48694460';ctx.fill();
          flat(dx+sign*.52,d+.11,.029+.016*Math.abs(f),.044);
          ctx.fillStyle='#e6df8270';ctx.fill();
        }
      }
    }
    // brooks
    for (const it of game.items) {
      if (it.type !== 'brook') continue;
      const d1 = it.z - camZ, d2 = d1 + it.len;
      if (d2 < 1.3 || d1 > v.far) continue;
      band(d1, d2); ctx.fillStyle = 'rgba(66,151,174,.98)'; ctx.fill();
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
      if(d<2||!seen(t.x-v.camX,d))continue;
      const size=(SMALL.has(t.key)||t.key==='grass' ? .32 : t.key==='cottage' ? 2 : .82)*t.k;
      flat(t.x-v.camX+.22*size,d,size,.38*size);
      ctx.fillStyle='#17395230';ctx.fill();
    }
    // shadows of what stands on the paths
    ctx.fillStyle = 'rgba(52,50,84,.17)';
    for (const it of game.items) {
      if (it.gone || it.type === 'brook' || it.type === 'barrow') continue;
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
  function draw(game, tod, time, dt) {
    const W = v.W, H = v.H, P = hourAt(tod), camZ = game.z - D, night = P.night;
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
    drawSky(P, time);
    if (!game.calm) paintHare(game, time, dt);

    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, cv.width, cv.height);
    base();
    drawFar(P, time, dt);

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
      const small=SMALL.has(t.key)||t.key==='grass';
      if(brooks.some(it=>t.z>it.z-.1 && t.z<it.z+it.len+.1))continue;
      if(d>(small?28:72)||Math.abs(t.x-v.camX+bend(d))>W*d/(2*v.f)+3)continue;
      // Butterflies rise from the verge as the runner approaches.
      if(t.key==='harebell' && Math.abs(t.x)>1.9 && t.v%3===0 && d>2 && d<18 && night<.5){
        const lift=clamp((13-d)/10,0,1);
        const bug=add(d-.04,null,t.x+Math.sin(t.ph+time*2)*.23,.38+t.k*.32+lift*lift*1.55+.12*Math.sin(time*3+t.ph),1,1,0,1,null,'butterfly');
        bug.ph=t.ph;
      }
      const arr = sp[t.key], s = arr[t.v % arr.length];
      const sh = t.sway ? Math.sin(time * 1.2 + t.ph) * 0.016 * t.sway : 0;
      const ky = t.key === 'sheep' ? t.k * (1 + 0.025 * Math.sin(time * 2.6 + t.ph)) : t.k;
      add(d, s, t.x, 0, t.k * t.flip, ky, sh, clamp((d-1.1)/1.3,0,1)*clamp(((small?28:72)-d)/(small?10:34),0,1), s.lit || null, s.smoke ? t : null);
    }
    for (const it of game.items) {
      const d = it.z - camZ;
      if (it.gone || it.type === 'brook' || d > 56 || d + it.len < 1.2) continue;
      const x = it.lane * LW;
      if (it.type === 'barrow') {
        // Back to front quads interleave with the runner, other paths and bells.
        for(let j=0;j<it.len;j++){
          const dj=d+j;
          if(dj+1<1.6||dj>48)continue;
          const tile=add(dj+.5,null,x,0,1,1,0,1,null,'turf');
          tile.ramp=it.ramp;tile.index=j;
        }
        if(!it.ramp && d>1.6)add(d,sp.face[0],x,0,1,1,0,clamp(d-1.6,0,1));
      } else {
        const arr = sp[it.type], s = arr[(it.v || 0) % arr.length];
        if (d > D - 1.2) add(d, s, x, 0, 1, 1, 0, passed(d), s.lit || null);
      }
    }
    for (const c of game.coins) {
      const d = c.z - camZ;
      if (c.got || d < D - 1.2) continue; if (d > 48) break;
      add(d - 0.02, sp.bell[0], c.x, c.y - 0.34 + Math.sin(time * 3 + c.z) * 0.04, 1, 1, Math.sin(time * 4.2 + c.z * 1.7) * 0.22, passed(d), null, 'bell');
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
      add(d - 0.02, sp[gf.kind][0], gf.lane * LW, gf.y - 0.4 + Math.sin(time * 2.2) * 0.08, 1.25, 1.25, 0, 1, null, 'gift');
    }
    // what floats takes its place among them, so it passes behind things too
    for (const m of motes) {
      m.d -= game.speed * dt * 0.85 + 0.6 * dt;
      if (m.d < 1.6) { m.d = 36 + Math.random() * 14; m.x = (Math.random() - 0.5) * 16; m.y = 0.2 + Math.random() * 3.4; }
      add(m.d, null, m.x + Math.sin(time * 0.9 + m.ph) * 0.5, m.y + Math.sin(time * 1.3 + m.ph * 2) * 0.3, 1, 1, 0, 1, null, 'mote').m = m;
    }
    add(D + 0.05, null, game.x, game.y, 1, 1, 0, 1, null, 'hare');
    list.sort((a, b) => b.d - a.d);

    lctx.setTransform(1, 0, 0, 1, 0, 0); lctx.globalCompositeOperation = 'source-over'; lctx.globalAlpha = 1;
    lctx.clearRect(0, 0, lightCv.width, lightCv.height);
    lit = false;
    let i = 0;
    const drawOne = (o) => {
      if(o.extra==='butterfly'){
        const dx=o.x-v.camX+bend(o.d);
        base();ctx.save();ctx.translate(gx(dx,o.d),gy(dx,o.d,o.y));
        ctx.globalAlpha=clamp((18-o.d)/5,0,1)*(1-night*2);
        ctx.rotate(Math.sin(time*2+o.ph)*.5);
        butterfly(ctx,time+o.ph,v.f/o.d*.013);ctx.restore();return;
      }
      if (o.extra === 'turf') { drawTurf(o); return; }
      if (o.extra === 'mote') { mote(o, night, time); return; }
      if (o.extra === 'hare') {
        drawHareAt(game, time);
        if (lit) { toLights(true); lctx.globalAlpha = hareAt.a; lctx.drawImage(hareCv, hareAt.x, hareAt.y, hareAt.w, hareAt.w); toPicture(); }
        return;
      }
      if (o.extra === 'gift') ringsAt(o, time);
      if (!put(o.s, o.x, o.y, o.d, o.kx, o.ky, o.sh, o.al)) return;
      if (o.extra && o.extra.key) { base(); smoke(o.x + o.kx * o.s.meta.sx, o.s.meta.sy * o.ky, o.d, time, o.extra.ph); }
      // it hides the lights behind it, then shines itself
      if (lit) { toLights(true); put(o.s, o.x, o.y, o.d, o.kx, o.ky, o.sh, o.al); toPicture(); }
      if (o.extra === 'bell') { toLights(false); glow(sp.glow, o.x, o.y + 0.3, o.d, 0.5 + 0.35 * night, (0.3 + 0.55 * night) * o.al); toPicture(); }
      else if (o.extra === 'gift') { toLights(false); glow(sp.glow, o.x, o.y + 0.45, o.d, 1.1, 0.5 + 0.4 * night); toPicture(); }
      else if (o.lit && night > 0.03) { toLights(false); put(o.lit, o.x, o.y, o.d, o.kx, o.ky, o.sh, night * o.al); toPicture(); }
    };
    // behind the crest
    for (; i < list.length; i++) { const o = list[i]; if (seen(o.x - v.camX, o.d)) break; drawOne(o); }
    base();
    drawGround(game, P, time);
    // the hill hides what shines behind it
    if (lit) { toLights(true); domePath(lctx); lctx.fill(); toPicture(); }
    // A veil of mist at the distant bend softens the details behind
    // the next few obstacles, leaving the foreground at full contrast.
    for(;i<list.length && list[i].d>26;i++)drawOne(list[i]);
    base();
    const horizon=crest(v.cx);
    const haze=ctx.createLinearGradient(0,horizon-H*.11,0,horizon+H*.12);
    haze.addColorStop(0,rgb(P.low,0));haze.addColorStop(.47,rgb(P.low,.32));haze.addColorStop(1,rgb(P.low,0));
    ctx.fillStyle=haze;ctx.fillRect(0,horizon-H*.11,W,H*.23);
    for (; i < list.length; i++) drawOne(list[i]);
    base();

    // the hour's colour, over everything painted so far
    if (P.a > 0.004) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = rgb(P.tint, P.a); ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
    }

    // then the sheet of lights: windows, lanterns and carvings by night, fireflies, the bells always a little
    if (lit) ctx.drawImage(lightCv, 0, 0, W, H);
    // the runner keeps some of its own colour in the dark, as if the moon were on it
    if (night > 0.05) { ctx.globalAlpha = 0.66 * night * hareAt.a; ctx.drawImage(hareCv, hareAt.x, hareAt.y, hareAt.w, hareAt.w); }
    ctx.globalAlpha = 1;

    drawAir(game, P, time, dt);
    signpost(game,time);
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

  // A single waymark, on the current path only. Light it when the
  // input will clear the obstacle, then let the artwork speak for itself.
  function signpost(game,time) {
    const cue = game.waymark();
    if (!cue) return;
    const { obstacle:o, ahead, active, direction } = cue;
    const angle = direction * Math.PI / 2;
    const d=D+o.z-game.z, dx=game.lane*LW-v.camX+bend(d);
    const r=clamp(v.H*.026,11,21)*(active?1.06+.065*Math.sin(15*time):.89);
    const h={stone:2.35,barrow:1.86,wall:.78,dolmen:1.7,brook:.1}[o.type];
    ctx.save();
    ctx.translate(gx(dx,d),gy(dx,d,h)-r-4);
    ctx.globalAlpha=clamp((1.3-ahead)*5,0,1)*clamp((ahead-.06)*8,0,1);
    ctx.fillStyle=active?'#ffe093':'#184551';
    ctx.strokeStyle=active?'#5c4635':'#fff1cb';
    ctx.lineWidth=1.3;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();ctx.stroke();
    ctx.rotate(angle);ctx.scale(r,r);ctx.lineWidth=.17;ctx.lineJoin=ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-.44,-.08);ctx.lineTo(0,-.54);ctx.lineTo(.44,-.08);
    ctx.moveTo(0,-.5);ctx.lineTo(0,.48);ctx.stroke();ctx.restore();
  }

  function drawTurf(o){
    const a=Math.max(1.55,o.d-.5), b=o.d+.51;
    const height=t=>o.ramp?Math.min(t/RAMP,1)*BH:BH;
    const h0=height(o.index), h1=height(o.index+1.01);
    const point=(off,d,y)=>{
      const x=o.x+off-v.camX+bend(d);
      return [gx(x,d),gy(x,d,y)];
    };
    const quad=(p,q,r,s,col)=>{
      ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.lineTo(...r);ctx.lineTo(...s);
      ctx.closePath();ctx.fillStyle=col;ctx.fill();
    };
    base();
    ctx.globalAlpha=clamp((48-o.d)/15,0,1);
    for(const side of [-.57,.57]){
      quad(point(side,a,0),point(side,b,0),point(side,b,h1),point(side,a,h0),'#416954');
    }
    for(const [half,col] of [[.58,'#577d54'],[.535,'#d0cf7a'],[.49,'#8eb560'],[.32,'#afbf6a']]){
      quad(point(-half,a,h0),point(half,a,h0),point(half,b,h1),point(-half,b,h1),col);
    }
    ctx.save();ctx.clip();
    const p=point(-.35,b,h1),q=point(.35,a,h0);
    ctx.globalAlpha*=.85;
    ctx.drawImage(tex.bloom,30,(o.index*19)%380,100,90,Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.abs(q[0]-p[0])+1,Math.abs(q[1]-p[1])+1);
    ctx.restore();
    if(o.ramp && o.index<3){
      ctx.strokeStyle='#fff1ab';ctx.lineWidth=Math.max(1,.05*v.f/b);
      ctx.beginPath();ctx.moveTo(...point(-.18,a,h0));ctx.lineTo(...point(0,a+.43,height(o.index+.43)));
      ctx.lineTo(...point(.18,a,h0));ctx.stroke();
    }
    ctx.globalAlpha=1;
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
    if (night > 0.3) {
      const tw = 0.5 + 0.5 * Math.sin(time * 2.4 + m.ph * 3), r = Math.max(5, 0.5 * sc);
      toLights(false); lctx.globalAlpha = fade * night * tw; lctx.drawImage(sp.glow, sx - r, sy - r, r * 2, r * 2); toPicture();
    } else {
      base(); ctx.globalAlpha = fade * 0.6 * (1 - night * 2); ctx.fillStyle = '#fff8e2';
      ctx.beginPath(); ctx.arc(sx, sy, Math.max(0.8, m.r * 0.035 * sc), 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    }
  }

  // the wisp's lights and the sparks of the moment
  function drawAir(game, P, time, dt) {
    const night = P.night, sc0 = v.f / D;
    // the wisp: lights circle the hare while it draws the bells in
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
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.vx *= Math.exp(-p.drag * dt); p.vy *= Math.exp(-p.drag * dt);
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
      const u = p.life / p.max;
      ctx.globalAlpha = Math.min(1, u * 2) * p.a;
      if (p.kind === 'glow') { const r = p.r * (0.6 + u); ctx.drawImage(sp.glow, p.x - r, p.y - r, r * 2, r * 2); }
      else if (p.kind === 'leaf') { ctx.fillStyle = p.col; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.45, p.rot, 0, TAU); ctx.fill(); }
      else if (p.kind === 'ring') { ctx.strokeStyle = p.col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.6 - u), 0, TAU); ctx.stroke(); }
      else { ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * u), 0, TAU); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }

  // sparks at a place in the world. kind: bell, dust, burst, leaves, splash, gift
  function spark(kind, x, y, dz = 0) {
    const d = D + dz, dx = x - v.camX + bend(d), sc = v.f / d, sx = v.cx + sc * dx, sy = gy(dx, d, y), u = sc / 60;
    const one = (o) => { if (parts.length > 240) return; const p = Object.assign({ x: sx, y: sy, vx: 0, vy: 0, g: 0, drag: 1.5, life: 0.6, r: 3 * u, a: 1, rot: 0, spin: 0, kind: 'dot', col: '#fff6dc' }, o); p.max = p.life; parts.push(p); };
    const rnd = (a, b) => a + Math.random() * (b - a);
    if (kind === 'bell') {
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

  const api = { v, resize, draw, spark, hop: drawClearing.hop, reset(s) { land.reset(s); v.camX = 0; v.lift = 0; v.turn=0; parts.length=0; Object.assign(pose,{lean:0,duck:0,wasAir:false,squash:1,sqV:0}); }, land, sprites: sp, tex, runner: 'hare' };
  return api;
}
