// The hare, seen from behind and a little from above, drawn fresh every frame
// from a handful of numbers. Units are paces, the origin is the ground under
// it, and up is negative y.
//
// A hare runs in bounds. Both hind legs push off together and kick out behind,
// soles up; it flies stretched out; the forefeet come down and the head dips
// while the rump is still high; then the hind feet swing forward past them and
// land. stride(u) gives that bound as numbers for u = 0..1:
//
//   st      0 hind legs gathered under it .. 1 kicked out behind
//   hop     how high the body is off the grass
//   pitch   -1 rump low, head high (the push) .. 1 rump high, head low (forefeet down)
//
// drawHare takes them, and besides
//
//   reach   set in a jump instead of u: -1 gathered .. 1 at full stretch
//   duck    0 upright .. 1 sliding flat on its front: forepaws out ahead, ears laid
//           along its back, hind feet trailing with the soles towards us
//   lean    roll to one side, radians
//   ears    how far the ears are thrown back, 0..1
//   splay   ears flung apart, 0..1
//   droop   ears hanging, 0..1 (after a tumble)
//   tail    the scut bobbing, -1..1
//   squash  1, or less just after landing

import { TAU } from './paint.js?v=d21d49b7';

const FUR = '#b8946f', FUR2 = '#a27f60', DARK = '#4e3c42', CREAM = '#f6ecd4', PINK = '#e2b0a4', LINE = 'rgba(78,62,66,.55)';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

export function stride(u) {
  const st = ss(0, 0.15, u) * (1 - ss(0.38, 0.68, u));
  const hop = u > 0.06 && u < 0.62 ? Math.sin((Math.PI * (u - 0.06)) / 0.56) * 0.18 : u >= 0.62 && u < 0.96 ? Math.sin((Math.PI * (u - 0.62)) / 0.34) * 0.04 : 0;
  return { st, hop, pitch: Math.sin(TAU * (u - 0.32)) };
}

export function drawHare(g, p) {
  const lerp = (a, b, t) => a + (b - a) * t;
  const k = p.duck || 0, air = p.reach !== undefined;
  const s = air ? { st: (p.reach + 1) / 2, hop: 0, pitch: -p.reach * 0.7 } : stride(p.u || 0);
  const st = s.st, pitch = s.pitch * (1 - k), hop = s.hop * (1 - k);
  g.save();
  g.rotate(p.lean || 0);
  g.scale(2 - (p.squash || 1), p.squash || 1);
  if (!air) g.translate(Math.sin(TAU * (p.u || 0)) * 0.014 * (1 - k), 0);
  g.lineWidth = 0.02; g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = LINE;
  const part = (col, line = true) => { g.fillStyle = col; g.fill(); if (line) g.stroke(); };
  const oval = (x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); };

  // the rump rises as the forefeet land, and the head goes down in front of it
  const land = Math.max(0, pitch) * (1 - st);
  const by = lerp(-0.4 - hop - pitch * 0.055, -0.24, k), brx = lerp(0.33 - 0.05 * st + 0.025 * land, 0.31, k), bry = lerp(0.32 + 0.075 * st - 0.035 * land, 0.245, k);
  const hy = lerp(by - 0.37 - 0.06 * st + pitch * 0.1, -0.5, k), hr = lerp(0.185, 0.155, k);

  // ears: thrown back they look shorter from here; in a slide they lie along its back
  const back = clamp((p.ears || 0) + k * 0.2, 0, 1), droop = p.droop || 0, splay = p.splay || 0;
  const ears = () => {
    for (const sd of [-1, 1]) {
      const a = sd * lerp(lerp(0.15 + 0.1 * back + 0.32 * splay, Math.PI - 0.5, k), 2.2, droop) + (p.earSwing || 0) * (1 - k) * (sd > 0 ? 1 : 0.7);
      const len = lerp(0.57 - 0.21 * back, 0.34, k), w = 0.078, bx = sd * lerp(0.085, 0.09, k), y0 = hy - hr * lerp(0.72, -0.3, k);
      g.save(); g.translate(bx, y0); g.rotate(a);
      // the tip trails behind the root
      const bend = sd * (splay * 0.5 - back * 0.25) * w * (1 - k);
      g.beginPath(); g.moveTo(-w * 0.55, 0); g.bezierCurveTo(-w * 1.5, -len * 0.45, -w * 0.9 + bend, -len * 0.92, bend * 1.6, -len);
      g.bezierCurveTo(w * 0.9 + bend, -len * 0.92, w * 1.5, -len * 0.45, w * 0.55, 0); g.closePath(); part(FUR);
      // black tips, and a sliver of the inside
      g.beginPath(); g.moveTo(-w * 0.86 + bend, -len * 0.74); g.quadraticCurveTo(-w * 0.5 + bend, -len * 0.98, bend * 1.6, -len); g.quadraticCurveTo(w * 0.5 + bend, -len * 0.98, w * 0.86 + bend, -len * 0.74); g.quadraticCurveTo(bend, -len * 0.66, -w * 0.86 + bend, -len * 0.74); part(DARK, false);
      if (k < 0.5) { g.beginPath(); g.moveTo(sd * w * 0.2, -len * 0.1); g.quadraticCurveTo(sd * w * 0.8, -len * 0.4, sd * w * 0.28, -len * 0.66); g.quadraticCurveTo(sd * w * 0.3, -len * 0.4, sd * w * 0.2, -len * 0.1); part(PINK, false); }
      g.restore();
    }
  };
  if (k < 0.5) ears();
  // sliding, the forepaws are stretched out ahead of its nose
  if (k >= 0.5) for (const sd of [-1, 1]) { oval(sd * 0.1, hy - hr - 0.07, 0.045, 0.1, sd * 0.12); part(FUR2); }
  // forelegs reach ahead in flight; we see them past the shoulders
  if (st > 0.4 && k < 0.3) for (const sd of [-1, 1]) { oval(sd * 0.14, hy + 0.02 - (st - 0.4) * 0.26, 0.05, 0.11, sd * -0.1); part(FUR2); }
  // whiskers and head
  g.beginPath();
  for (const sd of [-1, 1]) for (const d of [-0.05, 0.03]) { g.moveTo(sd * hr * 0.9, hy + 0.03); g.lineTo(sd * (hr + 0.17), hy + 0.03 + d); }
  g.save(); g.lineWidth = 0.012; g.stroke(); g.restore();
  oval(0, hy, hr * 1.06, hr * (1 - 0.06 * land)); part(FUR);

  // hind feet: from tucked beside the body, out and round, to kicked straight back
  const foot = (sd) => {
    const fx = sd * (lerp(0.31, 0.16, st) + 0.07 * Math.sin(Math.PI * st)), fy = lerp(-0.06, by + bry * 0.55 + 0.17, st);
    const x = lerp(fx, sd * 0.19, k), y = lerp(fy, 0.04, k), kick = Math.max(st, k);
    oval(x, y, lerp(0.078, 0.07, kick), lerp(0.115, 0.17, kick), sd * lerp(0.25, 0.1, kick));
    if (kick > 0.45) {
      part(CREAM);
      // the pads
      const u = (kick - 0.45) / 0.55;
      oval(x, y + 0.03 * u, 0.032, 0.02 + 0.045 * u); part(PINK, false);
      for (const t of [-1, 0, 1]) { oval(x + t * 0.03, y - 0.03 - 0.07 * u, 0.012, 0.014); part(PINK, false); }
    } else part(FUR2);
  };
  if (Math.max(st, k) <= 0.45) { foot(-1); foot(1); }
  // body, then the haunches, which swing down as the legs straighten
  oval(0, by, brx, bry); part(FUR);
  for (const sd of [-1, 1]) { oval(sd * lerp(0.2 + 0.02 * (1 - st), 0.19, k), by + lerp(0.1 + 0.05 * st, 0.1, k), lerp(0.185, 0.17, k), lerp(0.215 - 0.02 * st, 0.17, k), sd * lerp(-0.18 - 0.2 * st, -0.3, k)); part(FUR2); }
  // the mark every animal here carries
  g.save(); g.strokeStyle = 'rgba(248,238,212,.75)'; g.lineWidth = 0.02;
  const cx = lerp(0.2, 0.19, k), cy = by + lerp(0.1 + 0.05 * st, 0.1, k);
  g.beginPath(); for (let i = 0; i <= 36; i++) { const u = i / 36, a = u * TAU * 1.8, r = 0.105 * u; const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * lerp(1, 0.7, k); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  g.stroke(); g.restore();
  if (Math.max(st, k) > 0.45) { foot(-1); foot(1); }
  if (k >= 0.5) ears();
  // the scut: it bobs a beat behind the body
  const ty = by + lerp(bry * 0.52, bry * 0.62, k) + (p.tail || 0) * 0.035, tr = 0.1 * (1 + 0.08 * Math.abs(p.tail || 0));
  g.beginPath();
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * TAU, r = tr * (i % 2 ? 1.12 : 0.94), x = Math.cos(a) * r, y = ty + Math.sin(a) * r; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  g.closePath(); part(CREAM);
  g.restore();
}
