// The picture: black ink on white paper, and nothing else. Every thing is an
// outline, drawn the way a pen would draw it without leaving the page: the
// bank is one line that dips down to make each pool, the dunes are one line,
// the crocodile is one line that goes in at the mouth and out again.
//
// Shapes are filled with paper before they are outlined, so what stands in
// front hides what is behind. There is no grey and no colour. What matters is
// told apart by weight: the croc has the heaviest line, the things in its way
// a full one, the land behind a thin one.
//
// Everything is drawn in the world's own units (see world.js) and scaled to
// the screen, so the lines are sharp at any size. Back to front:
//
//   the sun or the moon, stars, clouds
//   pyramids, the line of the dunes, palms
//   the bank with its pools, the water's skin, weeds, what lies in the earth
//   ledges, things in the way, lost teeth, the croc and its plover
import { SURF, BED, FLOAT, BANK } from './world.js?v=ade942c0';
import { PAPER, INK } from './palette.js?v=ade942c0';

import { passage, drawProcession } from './procession.js?v=ade942c0';

const TAU = Math.PI * 2, PI = Math.PI;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

// A pen line through the points. It rounds every corner, except at points
// marked with a third value, where it turns sharply.
function trace(g, pts, closed) {
  const n = pts.length;
  if (closed) g.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  else g.moveTo(pts[0][0], pts[0][1]);
  for (let i = closed ? 0 : 1; i < n; i++) {
    const p = pts[i], q = closed ? pts[(i + 1) % n] : pts[i + 1];
    if (!q) { g.lineTo(p[0], p[1]); break; }
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    if (p[2]) { g.lineTo(p[0], p[1]); g.lineTo(mx, my); } else g.quadraticCurveTo(p[0], p[1], mx, my);
  }
  if (closed) g.closePath();
}

export function createPainter(view) {
  const g = view.getContext('2d');
  let W = 0, H = 0, S = 1, bankY = 0, GY = 0, HZ = 0, CX = 20, LW = 0.3;
  const stars = [], clouds = [];

  // ------------------------------------------------------------- size
  function resize(devW, devH) {
    plover.seen = false;
    view.width = devW; view.height = devH;
    S = Math.min(devW / (devH > devW ? 212 : 236), devH / 150);
    W = devW / S; H = devH / S;
    const tall = H > W, dpr = devW / Math.max(1, innerWidth);
    bankY = GY = Math.min(H - 56, Math.round(tall ? H * 0.62 : H / 2 + 16));
    HZ = GY - 9;
    CX = Math.round(Math.min(34, Math.max(14, W * 0.08)));
    // never thinner than a good pen line on the screen
    LW = Math.max(0.3, dpr / S);
    stars.length = 0;
    for (let i = 0; i < Math.round(W * GY / 420); i++) stars.push({ x: hash(i) * W, y: 6 + hash(i + 0.5) * (HZ - 26), b: 0.5 + hash(i + 0.25) * 0.5, tw: hash(i + 0.75) * TAU });
    clouds.length = 0;
    for (let i = 0; i < 5; i++) clouds.push({ x: hash(i + 9) * (W + 120), y: HZ - 22 - hash(i + 19) * Math.min(HZ - 34, 70), len: 16 + hash(i + 29) * 22, sp: 1.2 + hash(i + 39) * 2.4 });
    return { W, H, S, GY, CX };
  }

  // ------------------------------------------------------------- the pen
  const ink = (w = 1) => { g.lineWidth = LW * w; g.strokeStyle = INK; g.stroke(); };
  const paper = () => { g.fillStyle = PAPER; g.fill(); };
  const shape = (pts, w = 1) => { g.beginPath(); trace(g, pts, true); paper(); ink(w); };
  const line = (pts, w = 1) => { g.beginPath(); trace(g, pts, false); ink(w); };
  const seg = (x1, y1, x2, y2, w = 1) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); ink(w); };
  const ring = (x, y, r, w = 1, fill = true) => { g.beginPath(); g.arc(x, y, r, 0, TAU); if (fill) paper(); ink(w); };
  const oval = (x, y, rx, ry, w = 1, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); paper(); ink(w); };
  const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = INK; g.fill(); };
  const box = (x, y, w, h, r, lw = 1) => { g.beginPath(); g.roundRect(x, y, w, h, r); paper(); ink(lw); };
  const at = (x, y, fn) => { g.save(); g.translate(x, y); fn(); g.restore(); };

  // ------------------------------------------------------------- sky
  function sunState(p) {
    p = ((p % 1) + 1) % 1;
    const sp = p > 0.9 ? p - 1 : p, sunE = Math.sin(PI * ((sp + 0.06) / 0.7));
    const moonP = p < 0.4 ? p + 1 : p;
    const moonE = Math.sin(PI * ((moonP - 0.66) / 0.38));
    const span = Math.min(HZ - 18, 120);
    return {
      sun: sp > -0.06 && sp < 0.64 ? { x: W * (0.82 - 0.5 * ((sp + 0.06) / 0.7)), y: HZ + 6 - sunE * span, e: sunE } : null,
      moon: moonP > 0.66 && moonP < 1.04 ? { x: W * (0.78 - 0.45 * ((moonP - 0.66) / 0.38)), y: HZ + 6 - moonE * span * 0.9, e: moonE } : null,
      night: smooth(0.62, 0.72, moonP) * (1 - smooth(0.96, 1.04, moonP)),
    };
  }

  function drawSky(t, p, cam, w) {
    const idle = w.idle, st = sunState(p);
    const scene = passage(w, W, bankY, st);
    // Leave the centre of the page for the title.
    if (idle && st.sun) {
      st.sun.x = W * 0.79;
      st.sun.y = GY - Math.min(62, GY * 0.47);
    }
    // stars: small crosses that grow and shrink
    if (st.night > 0.03) for (const s of stars) {
      const r = st.night * s.b * (0.55 + 0.45 * Math.sin(t * (0.8 + s.b) + s.tw)) * 1.1;
      if (r < 0.25) continue;
      const x = ((s.x - cam * 0.004) % W + W) % W;
      g.beginPath(); g.moveTo(x - r, s.y); g.lineTo(x + r, s.y); g.moveTo(x, s.y - r); g.lineTo(x, s.y + r); ink(0.55);
    }
    // the moon: a sickle
    if (st.moon) {
      const { x, y, scale = 1 } = st.moon, R = 7 * scale;
      g.beginPath(); g.arc(x, y, R, -PI * .42, PI * .72);
      g.bezierCurveTo(x + R * .49, y + R * .82, x + R * .88, y - R * .32, x + R * Math.cos(-PI * .42), y + R * Math.sin(-PI * .42));
      g.closePath(); paper(); ink(0.9);
    }
    // the sun: a coil that the pen winds outwards and closes into a ring
    if (st.sun) {
      const { x, y, scale = 1 } = st.sun, R = 9 * scale, turns = 2.75, a0 = t * 0.25;
      g.beginPath();
      for (let i = 0; i <= 150; i++) {
        const k = i / 110, a = a0 + Math.min(k, 1) * turns * TAU + Math.max(0, k - 1) * turns * TAU, r = R * Math.min(1, k) ** 0.8;
        const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        if (i) g.lineTo(px, py); else g.moveTo(px, py);
      }
      ink(0.8);
      // Broken arcs, like the light touch of a compass on the paper.
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = i * PI / 4 - a0 * 0.38, r = scale * (12 + 0.55 * Math.sin(t * 1.3 + i));
        g.moveTo(x + r * Math.cos(a), y + r * Math.sin(a));
        g.arc(x, y, r, a, a + (i % 2 ? 0.09 : 0.46));
      }
      ink(0.5);
    }
    // clouds: a flat foot and three humps
    for (const c of idle ? [] : clouds) {
      const gap = scene ? smooth(12, 16, scene.age) + 1 - smooth(0, 1, scene.age) : 1;
      if (gap < .01) continue;
      const x = ((c.x - cam * 0.03 - t * c.sp) % (W + 120) + W + 120) % (W + 120) - 60, y = c.y, l = c.len * gap;
      g.beginPath(); g.moveTo(x, y);
      g.arc(x + l * 0.2, y, l * 0.2, PI, PI * 1.9); g.arc(x + l * 0.5, y - l * 0.08, l * 0.24, PI * 1.15, PI * 1.9); g.arc(x + l * 0.8, y, l * 0.2, PI * 1.25, TAU);
      g.closePath(); paper(); ink(0.6);
    }
    if (scene) drawProcession(g, scene, LW, w);
    // Three distant birds. The two strokes flatten between wingbeats.
    const lead = ((W * 0.22 + 36 - t * 3 - cam * 0.048) % (W + 72) + W + 72) % (W + 72) - 36;
    for (let i = 0; i < 3; i++) {
      const x = lead + i * 8, y = GY - Math.min(GY * 0.4, 48) - (i === 1 ? 4 : i) + Math.sin(t + i);
      const wing = 1 + Math.sin(t * 3.8 - i * 1.7) * 1.2;
      g.beginPath();
      g.moveTo(x - 3, y - wing);
      g.quadraticCurveTo(x - 1, y - 1.3, x, y);
      g.quadraticCurveTo(x + 1, y - 1.3, x + 3, y - wing);
      ink(0.62);
    }
    return st;
  }

  // ------------------------------------------------------------- far land
  function drawFar(cam, idle) {
    const par = cam * 0.06, seg2 = 130, base = HZ + 5;
    for (let i = Math.floor(par / seg2) - 1; i <= Math.floor((par + W) / seg2) + 1; i++) {
      if (hash(i) > 0.6) continue;
      const bx = i * seg2 + hash(i + 0.3) * 60 - par, n = 1 + Math.floor(hash(i + 0.6) * 3);
      for (let k = n - 1; k >= 0; k--) {
        const h = (12 + hash(i + 0.7) * 18) * (1 - k * 0.28), ax = bx + k * h * 1.6;
        g.beginPath(); g.moveTo(ax - h * 1.15, base); g.lineTo(ax, base - h); g.lineTo(ax + h * 1.15, base); paper(); ink(0.6);
        // the edge between its two faces
        seg(ax, base - h, ax + h * 0.32, base, 0.45);
      }
    }
    if (idle) return;
    // a lone obelisk now and then
    const par2 = cam * 0.09, seg3 = 340;
    for (let i = Math.floor(par2 / seg3) - 1; i <= Math.floor((par2 + W) / seg3) + 1; i++) {
      if (hash(i + 40) > 0.5) continue;
      const x = i * seg3 + hash(i + 41) * 200 - par2, h = 15 + hash(i + 42) * 8;
      g.beginPath(); g.moveTo(x - 1.5, base); g.lineTo(x - 1, base - h); g.lineTo(x, base - h - 2); g.lineTo(x + 1, base - h); g.lineTo(x + 1.5, base); paper(); ink(0.6);
    }
  }

  const duneY = (X) => HZ + 2 - (4 + 4 * Math.sin(X * 0.011) + 2.5 * Math.sin(X * 0.027 + 1.3));
  function drawDunes(cam, t) {
    const par = cam * 0.18;
    g.beginPath(); g.moveTo(-2, duneY(par - 2));
    for (let x = 0; x <= W + 4; x += 3) g.lineTo(x, duneY(x + par));
    g.lineTo(W + 4, GY + 2); g.lineTo(-2, GY + 2); paper();
    g.beginPath(); g.moveTo(-2, duneY(par - 2));
    for (let x = 0; x <= W + 4; x += 3) g.lineTo(x, duneY(x + par));
    ink(0.7);
    // palms
    const par2 = cam * 0.34, sg = 110;
    for (let i = Math.floor(par2 / sg) - 1; i <= Math.floor((par2 + W) / sg) + 1; i++) {
      if (hash(i + 7) > 0.5) continue;
      const n = 1 + (hash(i + 8) < 0.4 ? 1 : 0);
      for (let k = 0; k < n; k++) palm(i * sg + hash(i + 9 + k) * 70 + k * 9 - par2, GY, 15 + hash(i + 10 + k) * 11, (hash(i + 11 + k) - 0.5) * 9, t, i + k);
    }
  }
  const FRONDS = [[-1, 0.2, 10], [-1, 0.75, 9], [1, 0.2, 10], [1, 0.75, 9], [-0.25, 1.35, 6]];
  function palm(bx, by, h, lean, t, seed) {
    const sway = Math.sin(t * 1.1 + seed * 1.7), tx = bx + lean + sway * 0.6, ty = by - h;
    g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + lean * 0.15, by - h * 0.6, tx, ty); ink(0.75);
    // each frond leaves the crown, bows over and hangs
    g.beginPath();
    for (const [dir, a0, len] of FRONDS) {
      const a = a0 + sway * 0.06 * dir, ex = tx + dir * Math.cos(a) * len, ey = ty - Math.sin(a) * len * 0.6 + len * 0.42;
      g.moveTo(tx, ty); g.quadraticCurveTo(tx + dir * Math.cos(a) * len * 0.55, ty - Math.sin(a) * len * 0.9, ex, ey);
    }
    ink(0.7);
  }

  // ------------------------------------------------------------- the bank and its pools
  // the one line of the bank: along the ground, down into each pool and out again
  function bankPath(w, cam) {
    g.moveTo(-4, GY);
    for (const p of w.pools) {
      if (p.x1 - cam < -4 || p.x0 - cam > W + 4) continue;
      g.lineTo(p.x0 - cam, GY);
      for (let s = 0.01, len = p.x1 - p.x0; s < len; s += 2) g.lineTo(p.x0 + s - cam, GY + w.bedAt(p.x0 + s));
      g.lineTo(p.x1 - cam, GY + SURF); g.lineTo(p.x1 - cam, GY);
    }
    g.lineTo(W + 4, GY);
  }

  function drawGround(w, cam, t, st) {
    g.beginPath(); bankPath(w, cam); g.lineTo(W + 4, H + 4); g.lineTo(-4, H + 4); paper();
    // the pools are paper too, so the dunes do not show through them
    for (const p of w.pools) { g.fillStyle = PAPER; g.fillRect(p.x0 - cam, GY, p.x1 - p.x0, BED); }
    g.beginPath(); bankPath(w, cam); ink(1);

    for (const p of w.pools) {
      const a = p.x0 - cam, b = p.x1 - cam;
      if (b < -10 || a > W + 10) continue;
      // weeds on the bed
      for (let x = Math.ceil(p.x0 + BANK); x < p.x1 - BANK; x += 7) {
        if (hash(x) > 0.5) continue;
        const sx = x - cam, bed = GY + w.bedAt(x), hh = 5 + hash(x + 1) * 9;
        g.beginPath(); g.moveTo(sx, bed);
        for (let k = 1; k <= 6; k++) g.lineTo(sx + Math.sin(t * 1.6 + x + k * 0.9) * (k / 6) * 1.5, bed - (hh * k) / 6);
        ink(0.6);
      }
      // slow dashes drifting in the water
      for (let i = 0; i < (p.x1 - p.x0) / 22; i++) {
        const len = p.x1 - p.x0 - BANK * 2, wx = p.x0 + BANK + ((hash(p.x0 + i) * len - t * (3 + hash(i + 2) * 3)) % len + len) % len;
        const y = SURF + 6 + hash(p.x0 + i + 0.5) * (BED - SURF - 14), l = 3 + hash(i + 0.3) * 4;
        if (y > w.bedAt(wx) - 3 || y > w.bedAt(wx + l) - 3) continue;
        seg(wx - cam, GY + y, wx + l - cam, GY + y, 0.45);
      }
      // the sun or the moon laid on the water in short bars
      const body = st.sun || st.moon;
      if (body && body.x > a + 8 && body.x < b - 8) for (let r = 0; r < 4; r++) {
        const wd = 5 - r + Math.sin(t * 3 + r) * 0.9, x = body.x + Math.sin(t * 2.2 + r * 1.7) * 1.2;
        seg(x - wd / 2, GY + SURF + 2.4 + r * 2.2, x + wd / 2, GY + SURF + 2.4 + r * 2.2, 0.5);
      }
      // the water's skin: one rippling line from bank to bank
      g.beginPath();
      for (let s = 0, len = p.x1 - p.x0; s <= len; s += 1.5) {
        const X = p.x0 + Math.min(s, len), y = GY + SURF + Math.sin(X * 0.45 + t * 3) * 0.32 + Math.sin(X * 0.17 - t * 2) * 0.28;
        if (s) g.lineTo(X - cam, y); else g.moveTo(X - cam, y);
      }
      ink(0.8);
      // papyrus where the bank meets the water
      for (const [edge, dir] of [[p.x0, -1], [p.x1, 1]]) for (let k = 0; k < 3; k++) papyrus(edge - cam + dir * (2 + k * 3.6), GY, 9 + ((k * 7 + Math.round(edge)) % 8), t, edge + k);
    }
    // lotus pads lie on the skin
    for (const d of w.decor) {
      const x = d.x - cam + Math.sin(t * 0.8 + d.ph) * 1.5;
      const y = GY + SURF + Math.sin(t * 3 + d.x * 0.45) * 0.32;
      // A widening ellipse breaks into two fine arcs around the lotus.
      if (d.v) {
        const k = (t * 0.48 + d.ph) % 1;
        g.beginPath();
        g.ellipse(x, y, 3 + 6 * k, 0.9 + k, 0, PI * k * 0.48, PI * (1 - k * 0.48));
        ink(0.55 * (1 - k));
      }
      if (x < -8 || x > W + 8) continue;
      g.beginPath(); g.ellipse(x, y, 3, 0.9, 0, 0, TAU); paper(); ink(0.7);
      if (d.v) shape([[x - 1.3, y - 0.6, 1], [x - 1.6, y - 2.6], [x, y - 3.8, 1], [x + 1.6, y - 2.6], [x + 1.3, y - 0.6, 1]], 0.7);
    }

    // tufts and pebbles on the bank
    for (let i = Math.floor(cam / 23); i < (cam + W) / 23 + 1; i++) {
      const X = i * 23 + hash(i + 0.1) * 16;
      if (w.poolAt(X - 3) || w.poolAt(X + 5)) continue;
      const k = hash(i + 0.2), x = X - cam;
      if (k < 0.3) { g.beginPath(); for (const d of [-0.9, 0, 0.9]) { g.moveTo(x, GY); g.quadraticCurveTo(x + d * 0.4, GY - 1.6, x + d * 1.5, GY - 2.6 + Math.abs(d) * 0.6); } ink(0.6); }
      else if (k < 0.45) { g.beginPath(); g.arc(x, GY, 1.3, PI, TAU); paper(); ink(0.6); }
    }
    // what lies in the earth: a few seams, a fishbone, an ankh
    for (const d of [10, 24, 46, 60, 78, 100, 126]) {
      if (GY + d > H - 2) break;
      const sg = 61 + d;
      for (let i = Math.floor((cam - 40) / sg); i < (cam + W) / sg + 1; i++) {
        if (hash(i + d) > 0.55) continue;
        const X = i * sg + hash(i + d + 0.3) * sg * 0.5, l = 6 + hash(i + d + 0.6) * 16, y = d + hash(i + d + 0.8) * 4;
        if (d < BED + 6 && (w.poolAt(X - 6) || w.poolAt(X + l + 6))) continue;
        seg(X - cam, GY + y, X + l - cam, GY + y, 0.45);
      }
    }
    if (H - GY > BED + 16) for (let i = Math.floor((cam - 40) / 97); i < (cam + W) / 97 + 1; i++) {
      if (hash(i + 0.33) > 0.4) continue;
      const x = i * 97 + hash(i + 0.55) * 50 - cam, y = GY + BED + 9 + hash(i + 0.66) * Math.max(0, Math.min(H - GY - BED - 18, 70));
      if (hash(i + 0.44) < 0.5) {
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 7, y);
        for (let k = 1; k < 5; k++) { g.moveTo(x + k * 1.3, y - 1.5); g.lineTo(x + k * 1.3 + 0.5, y + 1.5); }
        g.moveTo(x + 7, y); g.lineTo(x + 8.6, y - 1.4); g.lineTo(x + 8.6, y + 1.4); g.closePath(); ink(0.5);
      } else {
        g.beginPath(); g.ellipse(x, y - 2.2, 1.1, 1.6, 0, 0, TAU); g.moveTo(x, y - 0.6); g.lineTo(x, y + 3.4); g.moveTo(x - 1.8, y + 0.4); g.lineTo(x + 1.8, y + 0.4); ink(0.5);
      }
    }
  }
  function papyrus(x, base, h, t, seed) {
    const sway = Math.sin(t * 1.4 + seed) * 1.2, tx = x + sway, ty = base - h;
    g.beginPath(); g.moveTo(x, base); g.quadraticCurveTo(x, base - h * 0.6, tx, ty);
    for (let r = -2; r <= 2; r++) { const a = r * 0.5 + sway * 0.12; g.moveTo(tx, ty); g.lineTo(tx + Math.sin(a) * 3.4, ty - Math.cos(a) * 2.8); }
    ink(0.6);
  }

  // ------------------------------------------------------------- ledges
  function drawPlats(w, cam) {
    for (const p of w.plats) {
      const x = p.x - cam, y = GY + p.top;
      if (x > W + 4 || x + p.w < -4) continue;
      if (p.kind === 'raft') {
        box(x - 0.6, y, p.w + 1.2, 2.6, 1.3, 1);
        g.beginPath(); for (let i = 5; i < p.w - 2; i += 7) { g.moveTo(x + i, y + 0.2); g.lineTo(x + i, y + 2.4); } ink(0.5);
        continue;
      }
      // a slab of cut stone: its outline, and one line where the blocks meet
      box(x, y, p.w, 5, 0.9, 1);
      g.beginPath(); g.moveTo(x + 1.4, y + 2.5);
      for (let i = 9; i < p.w - 3; i += 9) { g.lineTo(x + i, y + 2.5); g.lineTo(x + i, y + (((i / 9) | 0) % 2 ? 0.2 : 4.8)); g.moveTo(x + i, y + 2.5); }
      g.lineTo(x + p.w - 1.4, y + 2.5); ink(0.5);
    }
  }

  // ------------------------------------------------------------- what is in the way
  function drawObs(w, cam, t) {
    for (const o of w.obs) {
      const x = o.x - cam;
      if (x > W + 40 || x < -60) continue;
      switch (o.kind) {
        case 'jar': for (let k = 0; k < o.n; k++) jar(x, GY - k * 8); break;
        case 'column': at(x, GY, () => {
          const h = o.h;
          shape([[1.2, -1.4, 1], [1.2, -h + 2.4, 1], [2.8, -h, 1], [4.4, -h + 1.9, 1], [6, -h + 0.4, 1], [7.8, -h + 1.4, 1], [7.8, -1.4, 1]], 1);
          g.beginPath(); for (const fx of [3.4, 5.6]) { g.moveTo(fx, -h + 4); g.lineTo(fx, -3); } ink(0.5);
          box(0, -1.6, 9, 1.6, 0.4, 1);
        }); break;
        case 'thorns': {
          // a bramble: one line that doubles back on itself in spikes
          g.beginPath(); g.moveTo(x, GY);
          for (let i = 0; i < o.w; i += 2) { g.lineTo(x + i + 0.4 + hash(o.x + i) * 0.8, GY - 2.2 - hash(o.x + i + 0.5) * 1.3); g.lineTo(x + i + 2, GY - (i + 2 < o.w ? 0.5 : 0)); }
          ink(1);
          break;
        }
        case 'cobra': at(x, GY, () => {
          const r = o.rise * 11;
          if (r > 0.6) {
            const sw = Math.sin(t * 3 + o.ph) * 0.8, top = -4 - r;
            line([[4.5, -3.6], [4.5 + sw, -4 - r * 0.35], [4.5 - sw * 0.6, -4 - r * 0.7], [4.3, top + 1]], 1.25);
            if (r > 4.5) {
              oval(4.3, top + 2.4, 2, 2.4, 1);
              // the tongue points at the croc
              if (Math.sin(t * 9 + o.ph) > 0) line([[2.6, top + 2.2], [1.2, top + 2.6, 1], [0.4, top + 2], [1.2, top + 2.6, 1], [0.5, top + 3.3]], 0.5);
              dot(3.6, top + 1.8, 0.3);
            }
          }
          shape([[0.3, -4, 1], [8.7, -4, 1], [8, -0.6], [7, 0], [2, 0], [1, -0.6]], 1);
          line([[0.8, -2.6], [4.5, -2], [8.2, -2.6]], 0.5);
        }); break;
        case 'scarab': at(x, GY, () => {
          const a = -o.t * 9, run = Math.sin(o.t * 20);
          // the legs first, so the body covers where they start
          g.beginPath();
          for (const [lx, ph] of [[9.6, 0], [11.6, PI], [13.6, 0]]) { g.moveTo(lx, -2.4); g.lineTo(lx + Math.sin(o.t * 20 + ph) * 0.9, 0); }
          g.moveTo(8.4, -3); g.lineTo(6.8, -3.8 + run * 0.3);
          ink(0.7);
          oval(11.8, -2.9, 3.5, 2.2, 1);
          seg(9, -3.6, 14.9, -3.2, 0.5);
          ring(8.2, -2.6, 1.1, 1);
          // the dung ball: a coil that turns as it rolls
          ring(3.5, -3.5, 3.5, 1);
          g.beginPath();
          for (let i = 0; i <= 26; i++) { const k = i / 26, q = a + k * 1.6 * TAU, rr = 2.7 * k; if (i) g.lineTo(3.5 + Math.cos(q) * rr, -3.5 + Math.sin(q) * rr); else g.moveTo(3.5, -3.5); }
          ink(0.55);
        }); break;
        case 'ibis': at(x, GY + o.y, () => {
          const f = Math.sin(o.t * 11);
          // legs trail behind
          line([[10.5, -2.6], [14.4, -2.2]], 0.55);
          // the far wing, the body, then the near wing over it
          line([[7.6, -3.4], [9.4, -3.6 - f * 3.4], [12.2, -3.2 - f * 5.2]], 0.7);
          shape([[12.6, -3.2, 1], [9.5, -4.6], [5.4, -4.4], [4.2, -3.6], [5.6, -1.9], [9.6, -1.7]], 1);
          // the neck, the head and the long bent bill, in one stroke
          line([[5, -3.8], [3.4, -5], [2.3, -4.6], [1.6, -3.4], [0.5, -2.2]], 1);
          dot(2.9, -4.7, 0.28);
          line([[7.2, -3.2], [8.6, -3.2 + f * 3.6], [11, -3 + f * 5.4]], 1);
        }); break;
        case 'log': at(x, GY + SURF - 2 + (o.bob || 0), () => {
          box(1, 0, o.w - 3, 3, 1.5, 1);
          g.beginPath(); g.ellipse(o.w - 3.2, 1.5, 0.75, 1.5, 0, 0, TAU); ink(0.6);
          line([[3.5, 1.1], [7, 0.9], [9, 1.3]], 0.5);
        }); break;
        case 'boat': drawBoat(o, x, t); break;
        case 'hippo': drawHippo(o, x, t); break;
        case 'catfish': at(x, GY + (o.yy ?? o.y), () => {
          const wag = Math.sin(o.t * 7) * 0.9;
          // the old sign of the fish: one line that crosses itself at the tail
          line([[11.4, -2 + wag], [8.6, 0], [5, 2.1], [1.4, 0.6], [1.4, -0.9], [5, -2.1], [8.6, 0], [11.4, 2 + wag]], 1);
          dot(3, -0.5, 0.3);
          line([[1.4, 0.2], [-0.4, 0.6], [-1.2, 1.9 + wag * 0.3]], 0.5);
          line([[1.5, 0.6], [0.6, 1.8], [0.4, 2.9 - wag * 0.3]], 0.5);
        }); break;
        case 'nose': at(x, GY + BED, () => {
          // the Sphinx's nose, lying on its side
          shape([[1, -0.4, 1], [1.2, -5.5], [3, -9], [6.4, -9], [8.4, -5.6], [11, -4], [11, -1.4], [8.6, -0.4, 1]], 1);
          line([[8.4, -2.2], [9.6, -2.8], [9.9, -1.8], [9, -1.5]], 0.55);
          line([[3.2, -6.6], [4.6, -5.4]], 0.5);
        }); break;
      }
    }
  }
  function jar(x, y) {
    at(x, y, () => {
      shape([[2.1, 0, 1], [0.3, -2.6], [0.6, -5.6], [2.6, -6.9], [2.1, -8.6, 1], [4.9, -8.6, 1], [4.4, -6.9], [6.4, -5.6], [6.7, -2.6], [4.9, 0, 1]], 1);
      line([[0.8, -4.6], [3.5, -4], [6.2, -4.6]], 0.5);
    });
  }
  function drawBoat(o, x, t) {
    const rock = Math.sin(o.t * 1.7) * 0.5;
    // the line and the hook hang still in the water
    seg(x + 17, GY + SURF - 15 + rock, x + 17, GY + o.hook - 1, 0.45);
    line([[x + 17, GY + o.hook - 1], [x + 17, GY + o.hook + 2.2], [x + 18.4, GY + o.hook + 3], [x + 19, GY + o.hook + 1.6]], 0.9);
    line([[x + 16.6, GY + o.hook + 2], [x + 15.8, GY + o.hook + 3 + Math.sin(t * 8) * 0.4], [x + 16.4, GY + o.hook + 4]], 0.55);
    at(x, GY + SURF + rock, () => {
      // mast, the slanting yard of a felucca and its sail
      seg(13, -4, 13, -31, 0.9);
      shape([[13, -28.5, 1], [13, -5, 1], [-5, -5, 1]], 0.9);
      seg(14.2, -34, -4.6, -5.6, 0.9);
      // the fisherman and his rod
      shape([[19, -4.3, 1], [19.3, -7.6], [20.5, -8.9], [21.7, -7.6], [22, -4.3, 1]], 1); ring(20.5, -10.3, 1.3, 1);
      line([[20.5, -7.4], [18.8, -8.6], [17, -15]], 0.6);
      // hull
      shape([[-1.4, -5.2, 1], [3, -4.2], [22, -4.2], [27.4, -6.4, 1], [24, 0.6], [20, 2], [6, 2], [2, 0.6]], 1);
    });
  }
  function drawHippo(o, x, t) {
    const top = GY + SURF, yawn = o.yawn || 0, open = yawn > 0.25 ? yawn * 5 : 0;
    const dip = open ? 0 : (Math.sin(o.t * 2) > 0.7 ? 0.6 : 0);
    // most of it is under the water: a barrel on short legs
    g.beginPath(); for (const lx of [4.5, 17]) g.roundRect(x + lx, GY + BED - 10, 5, 10, [0, 0, 2, 2]); paper(); ink(1);
    box(x + 1, top + 2, 24.5, BED - SURF - 8, 11, 1);
    at(x, top + dip, () => {
      // ears first, then the head over them
      g.beginPath(); for (const ex of [18.4, 21.6]) { g.moveTo(ex - 1, -3.6); g.arc(ex, -4, 1, PI * 0.85, PI * 2.15); } ink(0.9);
      // the muzzle swings up about the hinge of the jaw when it yawns
      const an = open * 0.12, cs = Math.cos(an), sn = Math.sin(an);
      const up = (px, py, sharp) => [14 + (px - 14) * cs + (py - 0.4) * sn, 0.4 - (px - 14) * sn + (py - 0.4) * cs, sharp];
      if (open) {
        shape([[23.4, 2.6, 1], [23.6, -2.4], [20, -4.6], [15, -4.4], up(11.5, -2.6), up(7, -3.8), up(3, -3.2), up(1.4, -0.6), up(3.4, 0.4, 1), [14, 0.4, 1], [14, 2.6, 1]], 1);
        g.beginPath(); for (const tx of [4.4, 8.6]) { const q = up(tx, 0.3), r = up(tx + 0.3, 2.1); g.moveTo(q[0], q[1]); g.lineTo(r[0], r[1]); } ink(1);
        shape([[2.4, 2.6, 1], [2, 1.3], [4, 0.6], [14, 0.6, 1], [14, 2.6, 1]], 1);
      } else {
        shape([[23.4, 2.6, 1], [23.6, -2.4], [20, -4.6], [15, -4.4], [11.5, -2.6], [7, -3.8], [3, -3.2], [1.4, -0.6], [2.4, 2.6, 1]], 1);
        g.beginPath(); g.arc(4.6, -2.9, 0.55, PI, TAU); ink(0.7);
        line([[2.6, 0.8], [8, 1.2], [12.5, 0.5]], 0.6);
      }
      dot(16.4, -2.6 - open * 0.1, 0.4);
    });
  }

  // ------------------------------------------------------------- treasure
  function teethAt(x, y, open, w = 1) {
    const gp = open ? 1 : 0.15;
    for (const s of [-1, 1]) shape([[-3.6, s * gp, 1], [-4, s * (gp + 1.6)], [-2.6, s * (gp + 2.9)], [2.6, s * (gp + 2.9)], [4, s * (gp + 1.6)], [3.6, s * gp, 1],
      [2.4, s * (gp + 1), 1], [1.2, s * gp, 1], [0, s * (gp + 1), 1], [-1.2, s * gp, 1], [-2.4, s * (gp + 1), 1]].map((p) => [x + p[0], y + p[1], p[2]]), w);
  }
  function shadesAt(x, y, flip = 1) {
    g.beginPath();
    for (const lx of [-4.6, 0.8]) g.roundRect(x + lx, y - 1.3 * flip - (flip < 0 ? 2.6 : 0), 3.8, 2.6, flip > 0 ? [0.5, 0.5, 1.6, 1.6] : [1.6, 1.6, 0.5, 0.5]);
    g.fillStyle = INK; g.fill();
    seg(x - 0.9, y - 0.8 * flip, x + 0.9, y - 0.8 * flip, 0.7);
  }
  function drawLoot(w, cam, t) {
    for (const l of w.loot) {
      const x = l.x - cam, y = GY + l.y + Math.sin(l.t * 3) * 0.8;
      if (x < -12 || x > W + 12) continue;
      if (l.got >= 0) {
        // caught: a ring of short strokes flying apart
        const k = l.got / 0.6, r0 = 2 + k * 7, r1 = r0 + 2.4 * (1 - k);
        g.beginPath();
        for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.3; g.moveTo(x + Math.cos(a) * r0, y - k * 4 + Math.sin(a) * r0); g.lineTo(x + Math.cos(a) * r1, y - k * 4 + Math.sin(a) * r1); }
        ink(0.8);
        continue;
      }
      if (l.kind === 'shades') { shadesAt(x, y); continue; }
      // the teeth chatter in little bursts
      const talk = Math.sin(l.t * 1.7) > 0.2 && Math.sin(l.t * 22) > 0;
      if (l.kind === 'gold') {
        // the gold set shines: rays turn around it
        g.beginPath();
        for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + l.t * 0.9, r1 = i % 2 ? 7.4 : 8.6; g.moveTo(x + Math.cos(a) * 5.8, y + Math.sin(a) * 5.8); g.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); }
        ink(0.7);
        teethAt(x, y, talk, 1.25);
      } else teethAt(x, y, talk, 0.9);
    }
  }

  // ------------------------------------------------------------- the croc and the plover
  function drawCroc(w, t) {
    const c = w.croc, dead = c.mode === 'dead', water = c.mode === 'water', air = c.mode === 'air', idle = !!w.idle;
    const x = c.cx, y = GY + c.y;
    const sq = c.duck ? 0.58 : idle ? 1 + 0.035 * Math.sin(t * 1.8) : 1;
    // Two eddies unroll behind the tail, then taper away.
    if (water) for (let i = 0; i < 2; i++) {
      const k = (c.step * 0.8 + i * 0.5) % 1;
      const wx = x - 14 * k, wy = y - 3 + (i ? 1 : -1) * k * 1.8;
      if (w.bedAt(w.cam + wx) < c.y) continue;
      g.beginPath();
      for (let j = 0; j <= 24; j++) {
        const a = j * PI / 10, r = j * k / 10;
        g.lineTo(wx + Math.cos(a) * r, wy + (i ? 1 : -1) * Math.sin(a) * r * 0.65);
      }
      ink(0.68 * (1 - k));
    }
    const pos = { x: x + 14.5, y: y - 6.4 * sq, duck: c.duck };
    if (c.hurtT > 0 && Math.floor(t * 16) % 2) return pos;
    const chomp = c.chompT > 0 ? Math.sin(clamp(c.chompT / 0.22, 0, 1) * PI) : 0;
    const open = dead ? 0.42 : 0.04 + chomp * 0.5 + (air ? 0.1 : 0) + (idle ? Math.max(0, Math.sin(t * 0.9)) * 0.04 : 0);
    const ph = c.step * PI, LWc = 1.5;
    // the body's wave: the tail always, the whole of it in the water
    const wave = (px) => (dead ? 0 : water ? Math.sin(ph - px * 0.3) * 0.75 * (1 - px / 36) : Math.sin((idle ? t * 1.5 : t * 7) - px * 0.45) * Math.max(0, 9 - px) / 9 * (idle ? 0.5 : 0.9));
    const B = (px, py, sharp) => [px, (py + wave(px)) * sq, sharp];
    // the head turns about the hinge of the jaw
    const hx = 21.6, hy = -4.2;
    const turn = (px, py, a, sharp) => { const dx = px - hx, dy = py - hy, cs = Math.cos(a), sn = Math.sin(a); return [hx + dx * cs - dy * sn, (hy + dx * sn + dy * cs) * sq, sharp]; };
    const up = (px, py, s) => turn(px, py, -open, s), lo = (px, py, s) => turn(px, py, open * 0.3, s);

    g.save(); g.translate(x, y);
    if (dead) { g.scale(1, -1); g.translate(0, 7.6); }
    else if (air) { g.translate(16, -4); g.rotate(clamp(c.vy / 520, -0.3, 0.3)); g.translate(-16, 4); }

    // legs, behind the body: the far pair thin, the near pair full
    const leg = (lx, p, far, front) => {
      let fx, fy, kx, ky;
      const top = -2.2 * sq;
      if (dead) { fx = lx + 0.8; fy = 1.4; kx = lx + 0.2; ky = -0.4; }
      else if (c.duck) { fx = lx + (front ? 3 : -3); fy = 0; kx = lx + (front ? 1.6 : -1.6); ky = -1.9; }
      else if (air) { fx = lx + (front ? 3.2 : -3.4); fy = -0.5; kx = lx + (front ? 1.2 : -1.4); ky = -0.4; }
      else if (water) { fx = lx - 2.8 + Math.sin(p) * 0.8; fy = -0.6 + wave(lx); kx = lx - 1; ky = -0.4 + wave(lx); }
      else { const sw = idle ? 0.3 : 1; fx = lx + Math.cos(p) * 2.6 * sw + 0.6; fy = -Math.max(0, Math.sin(p)) * 1.5 * sw; kx = (lx + fx) / 2 - 0.9; ky = top * 0.45 + fy * 0.5; }
      g.beginPath(); g.moveTo(lx, top); g.quadraticCurveTo(kx, ky, fx, fy); g.lineTo(fx + 1.5, fy + (air || water ? 0.3 : 0)); ink(far ? 0.8 : LWc);
    };
    leg(20.5, ph + PI, true, true); leg(10.5, ph, true, false);

    const pts = [B(0, -3.3), B(4, -4.7), B(8.4, -5.9), B(9.8, -6.2, 1)];
    for (let i = 0; i < 7; i++) { const px = 10.3 + i * 1.4; pts.push(B(px + 0.2, -7.5, 1), B(px + 0.9, -6.2, 1)); }
    pts.push(B(20.2, -6.2), up(21.2, -7.5), up(22.6, -8.1), up(24, -7.7), up(24.9, -6.3), up(27.6, -5.7), up(30.2, -5.7), up(31.1, -6.4), up(32, -5.7), up(32, -4.5, 1));
    for (let i = 0; i < 6; i++) { const px = 31 - i * 1.45; pts.push(up(px, -3.4, 1), up(px - 0.72, -4.4, 1)); }
    pts.push(turn(hx + 0.4, hy, 0, 1), lo(26, -4.05, 1), lo(31.4, -4, 1), lo(31.7, -3.1), lo(29, -2.5), lo(24.5, -2.1), B(20, -1.4), B(13, -1.2), B(8, -1.6), B(4, -2.6));
    shape(pts, LWc);

    leg(19, ph, false, true); leg(9, ph + PI, false, false);

    // the eye
    const [ex, ey] = up(22.9, -6.7);
    if (dead) { g.beginPath(); g.moveTo(ex - 0.7, ey - 0.7); g.lineTo(ex + 0.7, ey + 0.7); g.moveTo(ex + 0.7, ey - 0.7); g.lineTo(ex - 0.7, ey + 0.7); ink(0.9); }
    else if (c.shades) { shadesAt(ex + 0.6, ey + 0.1); seg(ex - 4, ey - 0.5, ex - 7.4, ey + 0.4, 0.7); }
    else if (idle || (t % 4.3) < 0.12) { g.beginPath(); g.arc(ex, ey - 0.3, 0.8, 0.15 * PI, 0.85 * PI); ink(0.9); }
    else { ring(ex, ey, 0.85, 0.8); dot(ex + 0.2, ey, 0.38); }
    g.restore();
    return pos;
  }

  const plover = { x: 0, y: 0, vx: 0, vy: 0, flying: false, seen: false };
  function drawPlover(w, dt, t, pos) {
    const c = w.croc;
    let tx, ty, perch = false;
    if (c.mode === 'dead') { tx = c.cx + 26 + Math.sin(t * 3) * 8; ty = GY - 34 + Math.cos(t * 2.5) * 4; }
    else if (c.duck) { tx = c.cx + 9; ty = GY - 17 + Math.sin(t * 4); }
    else if (c.under || (c.mode === 'water' && c.y > FLOAT + 2)) { tx = c.cx + 12 + Math.sin(t * 2) * 3; ty = GY + SURF - 12 + Math.sin(t * 4) * 2; }
    else { tx = pos.x; ty = pos.y; perch = true; }
    if (!plover.seen || w.idle) {
      plover.flying = false; plover.vx = plover.vy = 0;
      plover.x = tx; plover.y = ty; plover.seen = true;
    }
    const d = Math.hypot(tx - plover.x, ty - plover.y);
    // once it sits, it holds on, through every jump
    if (perch && (d < 3 || !plover.flying)) { plover.x = tx; plover.y = ty; plover.vx = plover.vy = 0; plover.flying = false; }
    else {
      plover.flying = true;
      const k = perch ? 60 : 18;
      plover.vx += ((tx - plover.x) * k - plover.vx * (perch ? 14 : 6)) * dt;
      plover.vy += ((ty - plover.y) * k - plover.vy * (perch ? 14 : 6)) * dt;
      plover.x += plover.vx * dt; plover.y += plover.vy * dt;
    }
    const flap = plover.flying || c.mode === 'air';
    // on the title it picks at the croc's back
    const peck = w.idle ? 0.58 * smooth(0.55, 1, Math.sin(t * 2.2)) : 0;
    at(plover.x, plover.y, () => {
      if (!flap) { g.beginPath(); g.moveTo(-0.3, -1); g.lineTo(-0.5, 0); g.moveTo(0.7, -1); g.lineTo(0.7, 0); ink(0.6); }
      g.rotate(peck);
      shape([[4, -2.4, 1], [2.9, -3.5], [1.6, -3.5], [0.4, -2.7], [-1.6, -2.8], [-3.8, -3.1, 1], [-1.8, -1.3], [0.4, -0.7], [2, -1], [2.8, -2.1]], 0.9);
      dot(2.2, -2.75, 0.24);
      if (flap) { const f = Math.sin(t * 28); line([[0.6, -2.4], [-0.6, -2.6 - f * 2.6], [-2.4, -2.4 - f * 4]], 0.9); }
      else line([[1, -2], [-0.4, -1.5], [-1.8, -1.9]], 0.6);
    });
  }

  // ------------------------------------------------------------- bits that fly
  function drawFx(fx, cam) {
    for (const f of fx) {
      const k = clamp(f.life / (f.max * 0.5), 0, 1), x = f.x - cam, y = GY + f.y;
      if (f.kind === 'bubble') ring(x, y, 0.5 + 0.5 * k, 0.55);
      else if (f.kind === 'z') { const s = 1.4 + (1 - f.life / f.max) * 1.6; line([[x, y, 1], [x + s, y, 1], [x, y + s, 1], [x + s, y + s, 1]], 0.7 * Math.max(0.4, k)); }
      else if (f.kind === 'shades') shadesAt(x, y, -1);
      else {
        // a short stroke along the way it flies, shrinking as it goes
        const v = Math.hypot(f.vx, f.vy) || 1, l = (f.col === 'dust' ? 1 : 1.7) * k;
        seg(x, y, x - (f.vx / v) * l, y - (f.vy / v) * l, f.col === 'gold' ? 1 : 0.7);
      }
    }
  }

  // the thumb hints in the bottom corners of a touch screen
  function drawHints(hint) {
    if (!hint || hint.a <= 0.01) return;
    const y = H - 11;
    for (const [x, dir, on] of [[11, 1, hint.down], [W - 11, -1, hint.up]]) {
      g.globalAlpha = hint.a * (on ? 1 : 0.45);
      line([[x - 3.6, y - dir * 1.4, 1], [x, y + dir * 2.2, 1], [x + 3.6, y - dir * 1.4, 1]], on ? 1.4 : 0.9);
    }
    g.globalAlpha = 1;
  }

  // ------------------------------------------------------------- one frame
  function render(w, { t, dt, p, hint }) {
    // Follow the highest ledge jumps just enough to keep the plover in frame.
    const rise = Math.max(0, 56 - bankY - w.croc.y);
    GY = bankY + rise * rise / (rise + 18);
    HZ = GY - 9;
    const cam = w.idle ? w.pools[0].x0 - W * 0.52 : w.cam;
    g.setTransform(S, 0, 0, S, 0, 0);
    g.fillStyle = PAPER; g.fillRect(0, 0, W + 1, H + 1);
    g.lineCap = 'round'; g.lineJoin = 'round';
    const st = drawSky(t, p, cam, w);
    drawFar(cam, w.idle);
    drawDunes(cam, t);
    if (w.idle) {
      palm(W * 0.052, GY, 27, 4, t, 1);
      palm(W * 0.052 + 9, GY, 19, 3, t, 2);
    }
    drawGround(w, cam, t, st);
    // A narrow margin of bare paper separates high routes from the wake.
    if (!w.idle) {
      g.fillStyle = PAPER;
      for (const p of w.plats) if (p.top < -30) {
        g.beginPath(); g.roundRect(p.x - cam - 1.4, GY + p.top - 1.4, p.w + 2.8, 7.8, 2); paper();
      }
      for (const l of w.loot) if (l.y < -28 && l.got < 0 && l.x - cam < W + 8) {
        g.beginPath(); g.ellipse(l.x - cam, GY + l.y + Math.sin(l.t * 3) * .8, 5.4, 5, 0, 0, TAU); paper();
      }
    }
    drawPlats(w, cam);
    drawObs(w, cam, t);
    drawLoot(w, cam, t);
    // Enlarge the sleeping pair together, keeping their feet on the bank.
    const pen = LW;
    if (w.idle) {
      g.save();
      const zoom = Math.min(2.7, W * 0.009);
      LW /= Math.sqrt(zoom);
      g.translate(W * 0.15, GY);
      g.scale(zoom, zoom);
      g.translate(-w.croc.cx, -GY);
    }
    drawPlover(w, dt, t, drawCroc(w, t));
    if (w.idle) {
      LW = pen;
      g.restore();
      return;
    }
    drawFx(w.fx, cam);
    drawHints(hint);
  }

  return { lo: view, resize, render, get size() { return { W, H, S, GY, CX }; }, sunState };
}
