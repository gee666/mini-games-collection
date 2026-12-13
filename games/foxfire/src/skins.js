// Ball sets: every kind is a round ball with its own painted surface, which
// turns slowly. The player picks a set; the old faced wisps are one of them
// (they live in wisps.js, this file only knows them by name).
//
// A surface is a function of a point on the unit sphere. It is painted once
// into a flat map (longitude by latitude), and from that map a sheet of turning
// frames is lit and laid out for each kind. Drawing a ball is then two
// drawImage calls, the frame it is on and the next one faded over it.

const TAU = Math.PI * 2;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sstep = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const fract = (v) => v - Math.floor(v);
export const hex = (h) => { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

// ------------------------------------------------------------- noise
const PERM = new Uint8Array(768), RND = new Float32Array(256);
{
  let s = 1234567;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 768; i++) PERM[i] = p[i & 255];
  for (let i = 0; i < 256; i++) RND[i] = r();
}
const h3 = (i, j, k) => PERM[PERM[PERM[i & 255] + (j & 255)] + (k & 255)];

function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let fx = x - xi, fy = y - yi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const a = RND[h3(xi, yi, zi)], b = RND[h3(xi + 1, yi, zi)], c = RND[h3(xi, yi + 1, zi)], d = RND[h3(xi + 1, yi + 1, zi)];
  const e = RND[h3(xi, yi, zi + 1)], f = RND[h3(xi + 1, yi, zi + 1)], g = RND[h3(xi, yi + 1, zi + 1)], h = RND[h3(xi + 1, yi + 1, zi + 1)];
  const ab = a + (b - a) * fx, cd = c + (d - c) * fx, ef = e + (f - e) * fx, gh = g + (h - g) * fx;
  const l0 = ab + (cd - ab) * fy, l1 = ef + (gh - ef) * fy;
  return l0 + (l1 - l0) * fz;
}
function fbm(x, y, z, oct = 4) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x, y, z); n += a; a *= 0.5; x *= 2.03; y *= 2.03; z *= 2.03; }
  return s / n;
}
// thin bright ridges where the noise crosses its middle
function ridge(x, y, z, oct = 4) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oct; i++) { s += a * (1 - Math.abs(2 * vnoise(x, y, z) - 1)); n += a; a *= 0.5; x *= 2.03; y *= 2.03; z *= 2.03; }
  return s / n;
}
// cells: distance to the nearest and second nearest point, and a number for the nearest cell
const CELL = { f1: 0, f2: 0, id: 0 };
function cells(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let f1 = 9, f2 = 9, id = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const cx = xi + i, cy = yi + j, cz = zi + k, h = h3(cx, cy, cz);
    const dx = cx + RND[h] - x, dy = cy + RND[(h + 71) & 255] - y, dz = cz + RND[(h + 151) & 255] - z;
    const d = dx * dx + dy * dy + dz * dz;
    if (d < f1) { f2 = f1; f1 = d; id = RND[(h + 37) & 255]; } else if (d < f2) f2 = d;
  }
  CELL.f1 = Math.sqrt(f1); CELL.f2 = Math.sqrt(f2); CELL.id = id;
  return CELL;
}

// a colour ramp: ramp([[0,'#000'],[1,'#fff']])(v, out)
function ramp(stops) {
  const s = stops.map(([t, c]) => [t, hex(c)]);
  return (v, o) => {
    v = clamp01(v);
    let i = 1;
    while (i < s.length - 1 && v > s[i][0]) i++;
    const a = s[i - 1], b = s[i], k = clamp01((v - a[0]) / (b[0] - a[0] || 1));
    o[0] = a[1][0] + (b[1][0] - a[1][0]) * k; o[1] = a[1][1] + (b[1][1] - a[1][1]) * k; o[2] = a[1][2] + (b[1][2] - a[1][2]) * k;
    return o;
  };
}
function toward(o, c, t) { o[0] += (c[0] - o[0]) * t; o[1] += (c[1] - o[1]) * t; o[2] += (c[2] - o[2]) * t; }
function hsl(h, s, l, o) {
  h = fract(h);
  const f = (n) => { const k = (n + h * 12) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  o[0] = f(0); o[1] = f(8); o[2] = f(4);
  return o;
}
const WHITE = [1, 1, 1];

// A surface writes colour into o[0..2], how much it glows by itself into o[3]
// and how glossy it is into o[4]. (x, y, z) is on the unit sphere, y up.

// ------------------------------------------------------------- planets
const lavaRock = ramp([[0, '#1a1020'], [0.5, '#2e1830'], [1, '#4a2236']]), lavaHot = ramp([[0, '#d8401c'], [0.5, '#ff8a2e'], [1, '#ffe28a']]);
const giant = ramp([[0, '#7c4318'], [0.3, '#c9832c'], [0.55, '#f2bf4a'], [0.8, '#ffe39a'], [1, '#fff6dc']]);
const jungleSea = ramp([[0, '#0f3f3a'], [1, '#2a7a60']]), jungleLand = ramp([[0, '#2f7a34'], [0.5, '#62b844'], [1, '#b6dc62']]);
const oceanSea = ramp([[0, '#132e78'], [0.6, '#2a6cd0'], [1, '#62bdf2']]);
const banded = ramp([[0, '#3c2170'], [0.35, '#6f47b8'], [0.7, '#a98aea'], [1, '#e4d6ff']]);
const moonDust = ramp([[0, '#a6466e'], [0.5, '#e07ea2'], [1, '#ffc6da']]);
const iceSea = ramp([[0, '#1f8f86'], [0.55, '#5fd4c2'], [1, '#d4fff4']]);
const CLOUD = hex('#f5fbff'), CRACK_ICE = hex('#16615f'), SAND = hex('#e9d49a');

function planetLava(x, y, z, o) {
  const n = fbm(x * 2.4 + 3, y * 2.4, z * 2.4, 4), r = ridge(x * 2.8 + 11, y * 2.8, z * 2.8, 4);
  const crack = sstep(0.72, 0.9, r);
  lavaRock(n, o);
  const pool = sstep(0.62, 0.74, fbm(x * 1.3 - 5, y * 1.3, z * 1.3, 3)) * 0.8;
  const hot = Math.max(crack, pool);
  const c = lavaHot(r * 0.8 + pool * 0.4, [0, 0, 0]);
  toward(o, c, hot); o[3] = hot * 0.92; o[4] = 0.15;
}
function planetGiant(x, y, z, o) {
  const w = fbm(x * 1.8, y * 1.8, z * 1.8, 3), w2 = fbm(x * 5, y * 10, z * 5, 3);
  const v = y * 3.1 + (w - 0.5) * 1.1 + (w2 - 0.5) * 0.35;
  giant(0.5 + 0.5 * Math.sin(v * TAU * 0.9), o);
  // the storm
  const sx = x - Math.cos(-0.3) * Math.sin(1.1), sy = (y + 0.32) * 1.9, sz = z - Math.cos(-0.3) * Math.cos(1.1);
  const d = Math.sqrt(sx * sx + sy * sy + sz * sz);
  if (d < 0.36) { const k = 1 - sstep(0.18, 0.36, d); toward(o, hex('#c4532a'), k * (0.6 + 0.4 * Math.sin(d * 40 + w * 6))); }
  o[3] = 0; o[4] = 0.12;
}
function planetJungle(x, y, z, o) {
  const h = fbm(x * 1.7 + 7, y * 1.7, z * 1.7, 5), land = sstep(0.5, 0.53, h);
  jungleSea(h * 1.7 - 0.2, o);
  const l = jungleLand(fbm(x * 5, y * 5, z * 5, 3), [0, 0, 0]);
  toward(o, l, land);
  if (Math.abs(y) > 0.9) toward(o, CLOUD, sstep(0.9, 0.95, Math.abs(y) + (h - 0.5) * 0.1));
  const cl = sstep(0.56, 0.72, fbm(x * 2.6 + 2 + h, y * 4, z * 2.6, 4));
  toward(o, CLOUD, cl * 0.85);
  o[3] = 0; o[4] = (1 - land) * 0.6 * (1 - cl);
}
function planetOcean(x, y, z, o) {
  const h = fbm(x * 1.9 - 4, y * 1.9, z * 1.9, 5), isl = sstep(0.66, 0.68, h);
  oceanSea(h * 1.5 - 0.15, o);
  toward(o, SAND, isl); if (h > 0.71) toward(o, hex('#5aa04a'), sstep(0.71, 0.75, h));
  const sw = fbm(x * 1.5, y * 1.5, z * 1.5, 2) * 5;
  const cl = sstep(0.55, 0.7, fbm(x * 2.2 + Math.sin(sw), y * 5, z * 2.2 + Math.cos(sw), 4));
  toward(o, CLOUD, cl * 0.9);
  o[3] = 0; o[4] = (1 - isl) * 0.85 * (1 - cl);
}
function planetBanded(x, y, z, o) {
  const w = fbm(x * 2, y * 2, z * 2, 3);
  banded(0.55 + 0.35 * Math.sin((y * 2.6 + (w - 0.5) * 0.9) * TAU * 0.8) + (fbm(x * 6, y * 14, z * 6, 2) - 0.5) * 0.3, o);
  o[3] = 0; o[4] = 0.1;
}
function planetMoon(x, y, z, o) {
  moonDust(fbm(x * 3, y * 3, z * 3, 4) * 1.3 - 0.15, o);
  const c = cells(x * 2.6 + 9, y * 2.6, z * 2.6);
  if (c.id > 0.3) {
    const rr = 0.18 + 0.24 * c.id, d = c.f1 / rr;
    if (d < 1.25) {
      const floor = 1 - sstep(0.7, 0.9, d), rim = sstep(0.8, 0.95, d) * (1 - sstep(1.0, 1.25, d));
      o[0] *= 1 - 0.28 * floor; o[1] *= 1 - 0.3 * floor; o[2] *= 1 - 0.22 * floor;
      toward(o, hex('#ffe3ec'), rim * 0.7);
    }
  }
  o[3] = 0; o[4] = 0.04;
}
function planetIce(x, y, z, o) {
  iceSea(fbm(x * 2.4 + 1, y * 2.4, z * 2.4, 4) * 1.3 - 0.1, o);
  const r = ridge(x * 2.2 - 3, y * 2.2, z * 2.2, 3), r2 = ridge(x * 4.3 + 8, y * 4.3, z * 4.3, 2);
  toward(o, CRACK_ICE, sstep(0.9, 0.97, r) * 0.85 + sstep(0.93, 0.98, r2) * 0.5);
  o[3] = 0; o[4] = 0.55;
}
function pearl(x, y, z, o) {
  const n = fbm(x * 1.5 + 2, y * 1.5, z * 1.5, 3);
  hsl(n * 2.2 + y * 0.35, 0.8, 0.78, o);
  toward(o, WHITE, 0.4 + 0.2 * fbm(x * 4, y * 4, z * 4, 2));
  o[3] = 0.22; o[4] = 0.7;
}

// ------------------------------------------------------------- marbles
function swirl(deep, mid, thin, arms, twist, rainbow) {
  const D = hex(deep), M = hex(mid), T = hex(thin), tmp = [0, 0, 0];
  return (x, y, z, o) => {
    const a = Math.atan2(x, z), w = fbm(x * 1.6 + arms, y * 1.6, z * 1.6, 3);
    const v = a * arms + y * twist + (w - 0.5) * 6;
    const rib = sstep(0.5, 0.78, 0.5 + 0.5 * Math.sin(v)), th = sstep(0.86, 0.97, 0.5 + 0.5 * Math.sin(v * 2 + 1.7));
    o[0] = D[0]; o[1] = D[1]; o[2] = D[2];
    toward(o, rainbow ? hsl(v / TAU * 0.5, 0.75, 0.62, tmp) : M, rib);
    toward(o, T, th * 0.85);
    // a cloud of tiny bubbles in the glass
    const b = vnoise(x * 22, y * 22, z * 22);
    if (b > 0.86) toward(o, WHITE, (b - 0.86) * 2.5);
    o[3] = 0.06 * rib; o[4] = 1;
  };
}

// ------------------------------------------------------------- stones
const agate = ramp([[0, '#7a1c10'], [0.3, '#c8401e'], [0.55, '#f07a3a'], [0.75, '#ffd2a8'], [0.88, '#fff4e4'], [1, '#d65a28']]);
function stoneAgate(x, y, z, o) {
  const dx = x - 0.4, dy = y - 0.5, dz = z - 0.77, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const v = d * 3.6 + fbm(x * 1.6, y * 1.6, z * 1.6, 4) * 1.6;
  agate(fract(v), o);
  o[3] = 0; o[4] = 0.75;
}
const tiger = ramp([[0, '#3d220c'], [0.35, '#8a5418'], [0.65, '#e0a33a'], [0.85, '#ffe08a'], [1, '#fff2c0']]);
function stoneTiger(x, y, z, o) {
  const w = fbm(x * 1.5, y * 1.5, z * 1.5, 3), s = fbm(x * 1.2 + y * 6, y * 1.2, z * 1.2 + y * 6, 3);
  tiger(0.5 + 0.5 * Math.sin((y * 5 + x * 1.5 + w * 3) * 2.2) * 0.7 + (s - 0.5) * 0.6, o);
  o[3] = 0; o[4] = 0.85;
}
const malach = ramp([[0, '#063f2a'], [0.3, '#0f6e45'], [0.55, '#2aa868'], [0.8, '#7ee0a8'], [1, '#c8ffe0']]);
function stoneMalachite(x, y, z, o) {
  const c = cells(x * 1.1 + 4, y * 1.1, z * 1.1);
  const v = c.f1 * 5 + fbm(x * 2.2, y * 2.2, z * 2.2, 3) * 1.6;
  const b = fract(v);
  malach(b < 0.5 ? b * 1.5 : 0.75 + (b - 0.5) * 0.5, o);
  if (c.f2 - c.f1 < 0.03) toward(o, hex('#03261a'), 0.6);
  o[3] = 0; o[4] = 0.7;
}
const lapis = ramp([[0, '#0f2266'], [0.5, '#1f42a8'], [1, '#3c6ad8']]);
function stoneLapis(x, y, z, o) {
  lapis(fbm(x * 3.2, y * 3.2, z * 3.2, 4) * 1.4 - 0.2, o);
  const calc = sstep(0.88, 0.96, ridge(x * 2.4 + 5, y * 2.4, z * 2.4, 3));
  toward(o, hex('#c9d6f0'), calc * 0.55);
  const fl = vnoise(x * 26 + 3, y * 26, z * 26) * vnoise(x * 13, y * 13 - 2, z * 13);
  const gold = sstep(0.5, 0.62, fl);
  toward(o, hex('#ffd66a'), gold);
  o[3] = gold * 0.5; o[4] = 0.6 + gold * 0.4;
}
function stoneAmethyst(x, y, z, o) {
  const c = cells(x * 3.4, y * 3.4, z * 3.4);
  hsl(0.74 + (c.id - 0.5) * 0.06, 0.62, 0.3 + c.id * 0.4, o);
  const edge = 1 - sstep(0.02, 0.08, c.f2 - c.f1);
  toward(o, hex('#f2e2ff'), edge * 0.7);
  toward(o, hex('#3a1660'), (1 - sstep(0, 0.5, c.f1)) * 0.25);
  o[3] = 0; o[4] = 0.6 + 0.4 * c.id;
}
const rose = ramp([[0, '#d0708e'], [0.5, '#f0a2b8'], [1, '#ffdce6']]);
function stoneRose(x, y, z, o) {
  rose(fbm(x * 2.2 + 3, y * 2.2, z * 2.2, 4) * 1.3 - 0.1, o);
  toward(o, hex('#fff4f7'), sstep(0.62, 0.8, fbm(x * 4 + 9, y * 1.5, z * 4, 4)) * 0.6);
  o[3] = 0.05; o[4] = 0.55;
}
const turq = ramp([[0, '#1f9c90'], [0.6, '#46cfc0'], [1, '#9ff2e2']]);
function stoneTurquoise(x, y, z, o) {
  turq(fbm(x * 3, y * 3, z * 3, 4) * 1.3 - 0.15, o);
  const c = cells(x * 2.8 + 2, y * 2.8, z * 2.8), web = 1 - sstep(0.015, 0.06, c.f2 - c.f1);
  const c2 = cells(x * 6.5, y * 6.5, z * 6.5), web2 = 1 - sstep(0.01, 0.045, c2.f2 - c2.f1);
  toward(o, hex('#3a2a20'), Math.max(web, web2 * 0.6) * 0.85);
  o[3] = 0; o[4] = 0.45;
}
function stoneOpal(x, y, z, o) {
  o[0] = 0.9; o[1] = 0.93; o[2] = 0.98;
  toward(o, hex('#c8d8f0'), fbm(x * 2.5, y * 2.5, z * 2.5, 3) * 0.6);
  const c = cells(x * 2.4, y * 2.4, z * 2.4), f = fbm(x * 3 + 1, y * 3, z * 3, 3);
  const flash = sstep(0.4, 0.7, f) * (1 - sstep(0.2, 0.8, c.f1));
  toward(o, hsl(c.id * 1.3 + f, 0.95, 0.6, [0, 0, 0]), flash * 0.85);
  o[3] = 0.15 + flash * 0.3; o[4] = 0.9;
}

// ------------------------------------------------------------- nature
const fire = ramp([[0, '#5a0f12'], [0.35, '#c8301c'], [0.6, '#ff7a26'], [0.85, '#ffc94a'], [1, '#fff3b8']]);
function natureFire(x, y, z, o) {
  const w = fbm(x * 1.6, y * 1.6, z * 1.6, 3) * 4;
  const f = fbm(x * 2.6 + Math.sin(w), y * 2.6 + Math.cos(w), z * 2.6, 5);
  const v = sstep(0.2, 0.8, f);
  fire(v, o);
  o[3] = 0.35 + v * 0.55; o[4] = 0.1;
}
const honey = ramp([[0, '#6a3004'], [0.4, '#c8780a'], [0.7, '#f2aa1e'], [1, '#ffe07a']]);
function natureHoney(x, y, z, o) {
  const w = fbm(x * 1.5, y * 1.5, z * 1.5, 3) * 4;
  honey(0.5 + 0.38 * Math.sin(y * 6 + w) + (fbm(x * 3, y * 3, z * 3, 3) - 0.5) * 0.5, o);
  // bubbles caught in it
  const c = cells(x * 3.6, y * 3.6, z * 3.6);
  if (c.id > 0.4) {
    const rr = 0.1 + 0.22 * (c.id - 0.4), d = c.f1 / rr;
    if (d < 1) { toward(o, hex('#ffd060'), 0.45); toward(o, hex('#fff6c8'), sstep(0.6, 0.92, d) * 0.9); }
  }
  o[3] = 0.22; o[4] = 0.95;
}
// a leaf: the midrib runs round the middle, veins curve off it on both sides
function natureLeaf(x, y, z, o) {
  const a = Math.atan2(x, z), ay = Math.abs(y);
  const base = fbm(x * 3, y * 3, z * 3, 3);
  o[0] = 0.12 + base * 0.12; o[1] = 0.4 + base * 0.2; o[2] = 0.16 + base * 0.08;
  const v = (a / TAU) * 9 - Math.pow(ay, 0.8) * 2.4, fv = fract(v);
  // the leaf swells between the veins
  const bulge = Math.sin(fv * Math.PI);
  const k = 0.78 + 0.34 * bulge; o[0] *= k; o[1] *= k; o[2] *= k;
  const mid = 1 - sstep(0.025, 0.06, ay);
  const vein = (1 - sstep(0.02, 0.07, Math.min(fv, 1 - fv) * (1.2 - ay))) * (1 - sstep(0.75, 0.95, ay)) * sstep(0.03, 0.08, ay);
  toward(o, hex('#b4e67a'), Math.max(mid, vein * 0.8));
  o[3] = 0; o[4] = 0.4;
}
const sea = ramp([[0, '#0c2f6a'], [0.5, '#1d62b8'], [1, '#4aa8e8']]);
function natureWave(x, y, z, o) {
  const w = fbm(x * 1.4, y * 1.4, z * 1.4, 3) * 6;
  const v = Math.sin(y * 9 + Math.sin(w) * 2.4 + x * 2);
  sea(0.5 + 0.5 * v, o);
  const foam = sstep(0.7, 0.86, ridge(x * 2 + Math.cos(w) * 0.4, y * 3, z * 2, 4));
  toward(o, hex('#e8f8ff'), foam * 0.9);
  o[3] = 0; o[4] = 0.7 * (1 - foam);
}
const night = ramp([[0, '#140a2e'], [0.45, '#3a1c6e'], [0.75, '#8a52d6'], [1, '#e0b8ff']]);
function natureNight(x, y, z, o) {
  const w = fbm(x * 1.3, y * 1.3, z * 1.3, 3) * 3;
  night(sstep(0.3, 0.75, fbm(x * 2.2 + w, y * 2.2, z * 2.2 - w, 5)), o);
  const st = vnoise(x * 34, y * 34, z * 34), star = sstep(0.9, 0.97, st);
  toward(o, hex('#fff6d8'), star);
  o[3] = 0.12 + star * 0.8; o[4] = 0.3;
}
function natureGrapefruit(x, y, z, o) {
  const a = Math.atan2(x, z), sv = (a / TAU + 0.5) * 11, si = Math.floor(sv), seg = sv - si, lat = Math.abs(y);
  // juice cells: little drops running out from the middle
  const st = vnoise(seg * 3 + si * 5.3, lat * 16, si), st2 = fbm(seg * 6 + si * 2, lat * 30, 1.5, 2);
  o[0] = 0.86 + st * 0.12; o[1] = 0.2 + st * 0.3 + st2 * 0.12; o[2] = 0.3 + st * 0.18;
  toward(o, hex('#ffd0c8'), sstep(0.7, 0.9, st2) * 0.6);
  const wall = 1 - sstep(0.03, 0.09, Math.min(seg, 1 - seg) * Math.sqrt(1 - y * y) * 2.2);
  toward(o, hex('#ffe6e6'), Math.max(wall * 0.85, sstep(0.93, 0.98, lat)));
  o[3] = 0.05; o[4] = 0.75;
}
function natureIce(x, y, z, o) {
  const n = fbm(x * 2.5, y * 2.5, z * 2.5, 4);
  o[0] = 0.5 + n * 0.4; o[1] = 0.84 + n * 0.15; o[2] = 0.92 + n * 0.08;
  toward(o, hex('#2a8ab0'), sstep(0.55, 0.78, fbm(x * 1.4 - 2, y * 1.4, z * 1.4, 3)) * 0.55);
  const r = ridge(x * 2 + 3, y * 2, z * 2, 3), r2 = ridge(x * 4.6 - 1, y * 4.6, z * 4.6, 2);
  toward(o, hex('#1d5f86'), sstep(0.9, 0.97, r) * 0.7);
  toward(o, hex('#ffffff'), sstep(0.84, 0.92, r2) * 0.8);
  o[3] = 0.05; o[4] = 0.95;
}

// ------------------------------------------------------------- wool
// a tartan: a list of [colour, width] stripes, mirrored, the same both ways
function tartan(sett, cycles) {
  const list = [];
  for (const s of sett) list.push([hex(s[0]), s[1]]);
  for (let i = sett.length - 2; i > 0; i--) list.push([hex(sett[i][0]), sett[i][1]]);
  const total = list.reduce((a, s) => a + s[1], 0);
  const at = (u) => { let v = fract(u) * total; for (const s of list) { if (v < s[1]) return s[0]; v -= s[1]; } return list[0][0]; };
  return (x, y, z, o) => {
    const a = Math.atan2(x, z) / TAU + 0.5, lat = Math.asin(Math.max(-1, Math.min(1, y))) / Math.PI + 0.5;
    const ca = at(a * cycles), cb = at(lat * cycles * 0.5);
    // the twill: warp and weft show in diagonal steps
    const tw = 0.5 + 0.3 * Math.sin((a * cycles * 60 + lat * cycles * 30) * TAU);
    o[0] = ca[0] * tw + cb[0] * (1 - tw); o[1] = ca[1] * tw + cb[1] * (1 - tw); o[2] = ca[2] * tw + cb[2] * (1 - tw);
    const f = 0.86 + 0.2 * fbm(x * 18, y * 18, z * 18, 2);
    o[0] *= f; o[1] *= f; o[2] *= f;
    o[3] = 0; o[4] = 0;
  };
}
function rainbowWool(x, y, z, o) {
  const a = Math.atan2(x, z) / TAU + 0.5, lat = Math.asin(Math.max(-1, Math.min(1, y))) / Math.PI + 0.5;
  o[0] = 0.96; o[1] = 0.92; o[2] = 0.82;
  const sa = fract(a * 6), sb = fract(lat * 3), tmp = [0, 0, 0];
  if (sa < 0.14) toward(o, hsl(Math.floor(a * 6) / 6, 0.7, 0.6, tmp), 0.55);
  if (sb < 0.14) toward(o, hsl(Math.floor(lat * 3) / 3 + 0.5, 0.7, 0.6, tmp), 0.55);
  const f = 0.88 + 0.18 * fbm(x * 18, y * 18, z * 18, 2);
  o[0] *= f; o[1] *= f; o[2] *= f;
  o[3] = 0.1; o[4] = 0;
}

// ------------------------------------------------------------- the sets
// light: amb ambient, wrap soft terminator, spec and pow the highlight, sheen a
// broad soft highlight, trans light gathering at the far side, atmo a coloured
// rim, edge a fine dark line at the edge, grain the paper.
// Kinds: 1 ember, 2 honey, 3 moss, 4 dew, 5 plum, 6 rose, 7 fern, 8 the moon wisp that fits any colour.
// key is the colour a kind is known by: its glow, its light threads and its fireflies.
export const SKINS = [
  { id: 'charms', name: 'Charms' },
  {
    id: 'planets', name: 'Planets', tilt: 0.38, roll: -0.32, speed: 1 / 30,
    light: { amb: 0.14, wrap: 0.28, spec: 0.5, pow: 40, sheen: 0.12, trans: 0, atmo: 0.75, edge: 0.1, grain: 0.07 },
    kinds: [null,
      { key: '#ff7f4f', tex: planetLava, atmo: '#ff9a5a', liquid: ['#ffc48a', '#e8582a', '#5a1c22'] },
      { key: '#ffcf4d', tex: planetGiant, atmo: '#fff0b0' },
      { key: '#8ed65c', tex: planetJungle, atmo: '#c8f8a0' },
      { key: '#58b6f5', tex: planetOcean, atmo: '#a8dcff' },
      { key: '#a878ee', tex: planetBanded, atmo: '#d8c2ff' },
      { key: '#ff8fb4', tex: planetMoon, atmo: '#ffd0e0' },
      { key: '#4fdcc0', tex: planetIce, atmo: '#c0fff0' },
      { key: '#e9eeff', tex: pearl, atmo: '#ffffff' },
    ],
  },
  {
    id: 'stones', name: 'Stones', tilt: 0.2, roll: 0.3, speed: 1 / 40,
    light: { amb: 0.4, wrap: 0.5, spec: 0.95, pow: 70, sheen: 0.25, trans: 0.35, atmo: 0.12, edge: 0.18, grain: 0.06 },
    kinds: [null,
      { key: '#ff7f4f', tex: stoneAgate },
      { key: '#ffcf4d', tex: stoneTiger },
      { key: '#8ed65c', tex: stoneMalachite },
      { key: '#58b6f5', tex: stoneLapis },
      { key: '#a878ee', tex: stoneAmethyst },
      { key: '#ff8fb4', tex: stoneRose },
      { key: '#4fdcc0', tex: stoneTurquoise },
      { key: '#e9eeff', tex: stoneOpal },
    ],
  },
  {
    id: 'marbles', name: 'Marbles', tilt: 0.5, roll: 0.2, speed: 1 / 24,
    light: { amb: 0.38, wrap: 0.55, spec: 1.2, pow: 90, sheen: 0.3, trans: 0.75, atmo: 0.2, edge: 0.2, grain: 0.05 },
    kinds: [null,
      { key: '#ff7f4f', tex: swirl('#6a140e', '#ff6a36', '#ffd8b0', 2, 3, false) },
      { key: '#ffcf4d', tex: swirl('#7a4e06', '#ffc838', '#fff6d0', 3, -2.5, false) },
      { key: '#8ed65c', tex: swirl('#0f4a22', '#6ed448', '#eaffcc', 2, -3.5, false) },
      { key: '#58b6f5', tex: swirl('#0a2a72', '#3c9cf5', '#dcf2ff', 3, 2.5, false) },
      { key: '#a878ee', tex: swirl('#2e1266', '#a06ef0', '#f0e4ff', 2, 4, false) },
      { key: '#ff8fb4', tex: swirl('#721a42', '#ff88b2', '#ffe4ee', 3, -3, false) },
      { key: '#4fdcc0', tex: swirl('#08484c', '#3edac2', '#d8fff6', 2, 2, false) },
      { key: '#e9eeff', tex: swirl('#d6d8ea', '#ffffff', '#ffffff', 4, 3, true) },
    ],
  },
  {
    id: 'nature', name: 'Nature', tilt: 0.3, roll: -0.2, speed: 1 / 32,
    light: { amb: 0.34, wrap: 0.45, spec: 0.75, pow: 50, sheen: 0.18, trans: 0.3, atmo: 0.18, edge: 0.15, grain: 0.07 },
    kinds: [null,
      { key: '#ff7f4f', tex: natureFire, liquid: ['#ffd27a', '#ff6a26', '#8a1a14'] },
      { key: '#ffcf4d', tex: natureHoney },
      { key: '#8ed65c', tex: natureLeaf },
      { key: '#58b6f5', tex: natureWave },
      { key: '#a878ee', tex: natureNight, liquid: ['#d6b0ff', '#6a3cb8', '#1e0f40'] },
      { key: '#ff8fb4', tex: natureGrapefruit },
      { key: '#4fdcc0', tex: natureIce },
      { key: '#e9eeff', tex: pearl },
    ],
  },
  {
    id: 'wool', name: 'Wool', tilt: 0.25, roll: 0.15, speed: 1 / 36,
    light: { amb: 0.42, wrap: 0.6, spec: 0, pow: 10, sheen: 0.1, trans: 0, atmo: 0.35, edge: 0.14, grain: 0.09 },
    kinds: [null,
      { key: '#ff7f4f', tex: tartan([['#c8281e', 10], ['#1a2450', 4], ['#c8281e', 2], ['#1e5a34', 5], ['#f0e0b0', 1], ['#c8281e', 8]], 4), atmo: '#ffb090' },
      { key: '#ffcf4d', tex: tartan([['#f2c232', 10], ['#24201c', 3], ['#f2c232', 3], ['#c84a1e', 1], ['#f2c232', 6]], 4), atmo: '#fff0b0' },
      { key: '#8ed65c', tex: tartan([['#4e9a36', 9], ['#173a2a', 5], ['#4e9a36', 2], ['#e8d84a', 1], ['#7cc454', 6]], 4), atmo: '#d0f8a8' },
      { key: '#58b6f5', tex: tartan([['#2a6ac8', 10], ['#10244e', 5], ['#2a6ac8', 2], ['#f2f2f2', 1], ['#5aa4ee', 5]], 4), atmo: '#bfe2ff' },
      { key: '#a878ee', tex: tartan([['#7a4ac8', 10], ['#24123e', 4], ['#7a4ac8', 2], ['#d8c4ff', 1], ['#9a70e0', 5]], 4), atmo: '#e0d0ff' },
      { key: '#ff8fb4', tex: tartan([['#f07aa2', 10], ['#fff2f4', 2], ['#f07aa2', 3], ['#8a1c46', 3], ['#f6a2c0', 5]], 4), atmo: '#ffd6e4' },
      { key: '#4fdcc0', tex: tartan([['#2ab8a0', 10], ['#0e3a48', 4], ['#2ab8a0', 2], ['#f4ecc8', 1], ['#5ad6c0', 5]], 4), atmo: '#c8fff2' },
      { key: '#e9eeff', tex: rainbowWool, atmo: '#ffffff' },
    ],
  },
  { id: 'wisps', name: 'Wisps' },
];
export const DEFAULT_SKIN = 'charms';
export const skinById = (id) => SKINS.find((s) => s.id === id) || SKINS.find((s) => s.id === DEFAULT_SKIN);

// ------------------------------------------------------------- painting
const css = (c) => `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// The flat map of one kind's surface, TW by TH texels, five numbers each.
function paintMap(tex, TW, TH) {
  const map = new Float32Array(TW * TH * 5), o = new Float32Array(5);
  let sum = [0, 0, 0], wsum = 0;
  for (let j = 0; j < TH; j++) {
    const lat = ((j + 0.5) / TH - 0.5) * Math.PI, cl = Math.cos(lat), y = Math.sin(lat);
    for (let i = 0; i < TW; i++) {
      const lon = ((i + 0.5) / TW - 0.5) * TAU;
      o[3] = 0; o[4] = 0;
      tex(cl * Math.sin(lon), y, cl * Math.cos(lon), o);
      const k = (j * TW + i) * 5;
      map[k] = o[0]; map[k + 1] = o[1]; map[k + 2] = o[2]; map[k + 3] = o[3]; map[k + 4] = o[4];
      sum[0] += o[0] * cl; sum[1] += o[1] * cl; sum[2] += o[2] * cl; wsum += cl;
    }
  }
  return { map, avg: sum.map((v) => v / wsum) };
}

// What each pixel of a ball D across needs to know, whatever the surface:
// how much it covers, its light, and where on the map it looks.
function lightTable(skin, D, Rp) {
  const L = skin.light, n = D * D, c = D / 2;
  const t = { A: new Float32Array(n), SH: new Float32Array(n), SP: new Float32Array(n), TR: new Float32Array(n), RM: new Float32Array(n), lat: new Float32Array(n), lon: new Float32Array(n) };
  let lx = -0.45, ly = 0.58, lz = 0.68; const ll = Math.hypot(lx, ly, lz); lx /= ll; ly /= ll; lz /= ll;
  let hx = lx, hy = ly, hz = lz + 1; const hl = Math.hypot(hx, hy, hz); hx /= hl; hy /= hl; hz /= hl;
  const cr = Math.cos(skin.roll), sr = Math.sin(skin.roll), ct = Math.cos(skin.tilt), st = Math.sin(skin.tilt);
  let seed = 99;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let py = 0; py < D; py++) for (let px = 0; px < D; px++) {
    const p = py * D + px, dx = (px + 0.5 - c) / Rp, dy = (py + 0.5 - c) / Rp, d = Math.hypot(dx, dy);
    const a = clamp01(Rp - d * Rp + 0.5);
    t.A[p] = a;
    if (a <= 0) continue;
    const r2 = Math.min(1, d * d), nx = dx / Math.max(1, d), nu = -dy / Math.max(1, d), nz = Math.sqrt(1 - r2);
    const ndl = nx * lx + nu * ly + nz * lz;
    const grain = 1 + (rnd() - 0.5) * L.grain * 2;
    t.SH[p] = (L.amb + (1 - L.amb) * Math.pow(clamp01((ndl + L.wrap) / (1 + L.wrap)), 1.25)) * (1 - L.edge * sstep(0.88, 1, d)) * grain;
    const nh = Math.max(0, nx * hx + nu * hy + nz * hz);
    t.SP[p] = L.spec * Math.pow(nh, L.pow) + L.sheen * Math.pow(nh, 6) * 0.5;
    t.TR[p] = L.trans * Math.exp(-((nx - 0.3) ** 2 + (nu + 0.4) ** 2) / 0.14) * nz * 0.6;
    t.RM[p] = L.atmo * Math.pow(1 - nz, 2.4) * (0.3 + 0.7 * clamp01(ndl + 0.5));
    // into the ball's own frame: roll, then lean the pole towards the viewer
    const x1 = nx * cr - nu * sr, y1 = nx * sr + nu * cr;
    const oy = y1 * ct + nz * st, oz = -y1 * st + nz * ct;
    t.lat[p] = Math.asin(Math.max(-1, Math.min(1, oy)));
    t.lon[p] = Math.atan2(x1, oz);
  }
  return t;
}

// All the turning frames of one kind, laid out in a grid on one canvas.
function paintSheet(skin, kind, D, F, table, painted) {
  const K = skin.kinds[kind], { map } = painted, TW = painted.TW, TH = painted.TH;
  const cols = Math.min(F, 8), rows = Math.ceil(F / cols);
  const sheet = document.createElement('canvas');
  sheet.width = cols * D; sheet.height = rows * D;
  const sg = sheet.getContext('2d');
  const img = sg.createImageData(D, D), px = img.data, n = D * D;
  const tr = hex(K.key).map((v) => Math.min(1, v * 0.6 + 0.45)), at = hex(K.atmo || K.key);
  const rowIdx = new Int32Array(n), lon0 = new Float32Array(n);
  for (let p = 0; p < n; p++) {
    rowIdx[p] = Math.min(TH - 1, Math.max(0, Math.floor((table.lat[p] / Math.PI + 0.5) * TH)));
    lon0[p] = (table.lon[p] / TAU + 0.5) * TW;
  }
  for (let f = 0; f < F; f++) {
    const off = (f / F) * TW;
    for (let p = 0; p < n; p++) {
      const a = table.A[p], q = p * 4;
      if (a <= 0) { px[q + 3] = 0; continue; }
      let ci = Math.floor(lon0[p] + off) % TW;
      const k = (rowIdx[p] * TW + ci) * 5, e = map[k + 3], s = map[k + 4] * table.SP[p];
      const lit = table.SH[p] * (1 - e) + e * 1.2, tt = table.TR[p], rm = table.RM[p];
      px[q] = Math.min(255, (map[k] * lit + s + tt * tr[0] + rm * at[0]) * 255);
      px[q + 1] = Math.min(255, (map[k + 1] * lit + s + tt * tr[1] + rm * at[1]) * 255);
      px[q + 2] = Math.min(255, (map[k + 2] * lit + s + tt * tr[2] + rm * at[2]) * 255);
      px[q + 3] = a * 255;
    }
    const ox = (f % cols) * D, oy = Math.floor(f / cols) * D;
    sg.putImageData(img, ox, oy);
  }
  return { sheet, cols };
}

// Everything one set needs at one ball size: sheets of frames, flat maps for
// the liquid, and the colours of each kind.
// R is the ball radius in CSS pixels; the sprite reaches out to R * margin.
export function buildSkin(skin, R, dpr, opts = {}) {
  const margin = 1.03;
  const D = Math.max(16, Math.min(opts.max || 168, Math.ceil(R * 2 * margin * dpr)));
  const Rp = D / 2 / margin;
  const F = opts.frames || Math.max(16, Math.min(48, Math.round(9e6 / (8 * D * D))));
  const TW = Math.max(48, Math.min(512, Math.round(Math.PI * Rp * 2 * 0.85))), TH = Math.max(24, Math.round(TW / 2));
  const table = lightTable(skin, D, Rp);
  const kinds = [null];
  for (let k = 1; k < skin.kinds.length; k++) {
    const K = skin.kinds[k];
    const painted = paintMap(K.tex, TW, TH);
    painted.TW = TW; painted.TH = TH;
    const { sheet, cols } = paintSheet(skin, k, D, F, table, painted);
    const key = hex(K.key), avg = painted.avg;
    // the liquid: its own colours, or the surface's own average pulled towards the key
    const base = K.liquid ? hex(K.liquid[1]) : mixc(avg, key, 0.35);
    const light = K.liquid ? hex(K.liquid[0]) : mixc(base, [1, 1, 1], 0.5);
    const deep = K.liquid ? hex(K.liquid[2]) : mixc(base, [0, 0, 0], 0.5);
    kinds.push({
      sheet, cols, map: painted.map, TW, TH, flat: null,
      pal: { name: skin.id + k, light: css(light), base: css(base), deep: css(deep), glow: css(mixc(key, [1, 1, 1], 0.12)) },
    });
  }
  return { skin, D, F, margin, kinds, R };
}

// a flat picture of a kind's surface, for filling the liquid it melts into
export function flatMap(built, k) {
  const K = built.kinds[k];
  if (K.flat) return K.flat;
  const c = document.createElement('canvas');
  c.width = K.TW; c.height = K.TH;
  const g = c.getContext('2d'), img = g.createImageData(K.TW, K.TH), m = K.map;
  for (let i = 0, n = K.TW * K.TH; i < n; i++) {
    const e = m[i * 5 + 3], lit = 0.9 + e * 0.3;
    img.data[i * 4] = Math.min(255, m[i * 5] * lit * 255);
    img.data[i * 4 + 1] = Math.min(255, m[i * 5 + 1] * lit * 255);
    img.data[i * 4 + 2] = Math.min(255, m[i * 5 + 2] * lit * 255);
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // only the middle latitudes (the poles squeeze into stripes), mirrored below
  // themselves so the picture repeats without a seam
  const tile = document.createElement('canvas'), y0 = Math.round(K.TH * 0.22), hh = K.TH - y0 * 2;
  tile.width = K.TW; tile.height = K.TH * 2;
  const tg = tile.getContext('2d');
  tg.drawImage(c, 0, y0, K.TW, hh, 0, 0, K.TW, K.TH);
  tg.translate(0, K.TH * 2); tg.scale(1, -1); tg.drawImage(c, 0, y0, K.TW, hh, 0, 0, K.TW, K.TH);
  K.flat = tile;
  return tile;
}
