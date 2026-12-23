// What stands in the five farthest worlds: the blossom orchard, the dunes, the
// ember land, the country above the clouds, and the painted page. Same paintbox
// and same rules as kin.js: in paces, with the foot at the origin, and the
// things on the paths keep the height and width they have at home.

import { TAU, rgb, tone, CREAM, GOLD, INK, circ, ell, poly, blob, arch, spiral, triskele } from './paint.js?v=51980154';
import { bough, leaf } from './flora.js?v=51980154';
import { pick, line, shine, halo, waver, frond, curled, megalith } from './kin.js?v=51980154';

const { sin, cos, PI, abs, sqrt, max, min } = Math;

// a heap of round bumps on a flat foot: a cloud, or a pad of blossom
export const puffy = (x, y, rx, ry, n = 6, out = 1.34, belly = 0.2) => (g) => {
  const p = (i) => { const a = PI + PI * i / n; return [x + cos(a) * rx, y + sin(a) * ry]; };
  g.beginPath(); g.moveTo(...p(0));
  for (let i = 0; i < n; i++) { const a = PI + PI * (i + 0.5) / n; g.quadraticCurveTo(x + cos(a) * rx * out, y + sin(a) * ry * out, ...p(i + 1)); }
  g.quadraticCurveTo(x, y + ry * belly * 2, x - rx, y); g.closePath();
};

// two strands that go over and under each other along a line. at(t) gives the
// line and which way is out: [x, y, nx, ny]. n: how often they cross
export function plait(P, at, n, amp, w, a, b, edge = INK) {
  const run = (s, t0, t1) => (g) => { g.beginPath(); const m = max(5, Math.ceil((t1 - t0) * n * 9)); for (let i = 0; i <= m; i++) { const t = t0 + (t1 - t0) * i / m, [x, y, nx, ny] = at(t), o = s * amp * sin(PI * n * t); g.lineTo(x + nx * o, y + ny * o); } };
  const lay = (s, c, t0, t1, e = 0) => { P.stroke(run(s, t0, t1), edge, 0.9, w * 1.5); P.stroke(run(s, max(0, t0 - e), min(1, t1 + e)), c, 1, w); };
  lay(1, a, 0, 1); lay(-1, b, 0, 1);
  for (let k = 1; k < n; k += 2) lay(1, a, (k - 0.3) / n, (k + 0.3) / n, 0.14 / n);
}
export const round = (x, y, R, a0 = 0, a1 = TAU) => (t) => { const a = a0 + (a1 - a0) * t; return [x + cos(a) * R, y + sin(a) * R, cos(a), sin(a)]; };
export const straight = (x0, y0, x1, y1) => { const l = Math.hypot(x1 - x0, y1 - y0); return (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, -(y1 - y0) / l, (x1 - x0) / l]; };

// the swell of ground a trunk stands in
const foot = (P, x, w, h, col, o = {}) => { P.g.save(); P.g.translate(x, 0.075); P.wash(arch(0, w, h, 0.62), col, { ew: 0.045, lw: 0.014, line: 0.35, ...o }); P.g.restore(); };
const MOSS = [142, 170, 114];

// ============================================================== the blossom
export const PINKS = [[246, 172, 186], [252, 206, 208], [234, 138, 166], [255, 226, 218]];
const LACQUER = [206, 74, 62], BARK = [102, 72, 82];

// one flower: five petals, each with its notch
export function sakura(P, x, y, R, col, a0 = 0) {
  const g = P.g;
  for (let i = 0; i < 5; i++) {
    g.save(); g.translate(x, y); g.rotate(a0 + i * TAU / 5); g.fillStyle = rgb(tone(col, (i % 2) * 0.16), 0.98);
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(R * 0.62, -R * 0.3, R * 0.5, -R * 1.02, R * 0.12, -R); g.lineTo(0, -R * 0.84); g.lineTo(-R * 0.12, -R); g.bezierCurveTo(-R * 0.5, -R * 1.02, -R * 0.62, -R * 0.3, 0, 0); g.fill();
    if (R > 0.09) { g.strokeStyle = rgb(tone(col, -0.35), 0.5); g.lineWidth = R * 0.05; g.stroke(); g.beginPath(); g.moveTo(0, -R * 0.1); g.lineTo(0, -R * 0.5); g.strokeStyle = rgb([206, 78, 112], 0.6); g.stroke(); }
    g.restore();
  }
  P.dot(x, y, R * 0.17, [206, 78, 112], 0.9); P.dot(x, y, R * 0.09, GOLD);
}
function pad(P, r, x, y, rx, ry, col) {
  P.wash(puffy(x, y, rx, ry, 6), col, { box: [y - ry * 1.2, y + ry * 0.2], ew: 0.08, light: 0.24 });
  for (let i = 0; i < rx * ry * 95; i++) { const a = PI + r() * PI, d = sqrt(r()) * 0.98; const px = x + cos(a) * d * rx, py = y + sin(a) * d * ry * 1.05; if (i % 5) P.dot(px, py, 0.03 + r() * 0.025, r() < 0.6 ? tone(col, 0.5) : [226, 112, 146], 0.7); else sakura(P, px, py, 0.085, tone(pick(r, PINKS), 0.25), r() * TAU); }
  P.stroke(spiral(x + rx * 0.1, y - ry * 0.45, ry * 0.42, 1.9, r() < 0.5 ? 1 : -1, r() * TAU), CREAM, 0.7, 0.026);
}
// an old cherry, clipped into cushions
export function cherry(P, r, k) {
  const d = k % 2 ? 1 : -1, h = 2.3 + r() * 0.5, col = PINKS[k % 3];
  bough(P, -d * 0.15, 0.04, d * 0.62, -h * 0.5, -d * 0.12, -h - 0.3, 0.21, 0.08, BARK);
  bough(P, d * 0.2, -h * 0.5, d * 0.95, -h * 0.66, d * 1.2, -h - 0.32, 0.1, 0.045, BARK);
  bough(P, d * 0.16, -h * 0.64, -d * 0.8, -h * 0.72, -d * 1.08, -h - 0.45, 0.09, 0.045, BARK);
  P.stroke(spiral(d * 0.22, -h * 0.36, 0.1, 1.8, d, 0), CREAM, 0.6, 0.024);
  pad(P, r, d * 0.1, -h - 0.95, 1.3, 0.78, tone(col, 0.05));
  pad(P, r, -d * 1.12, -h - 0.42, 0.86, 0.52, tone(col, -0.06));
  pad(P, r, d * 1.2, -h - 0.3, 0.94, 0.54, col);
  pad(P, r, d * 0.12, -h - 0.28, 0.82, 0.44, tone(col, 0.22));
  foot(P, -d * 0.12, 0.95, 0.22, MOSS); for (let i = 0; i < 4; i++) sakura(P, -d * 0.12 + (r() - 0.5) * 0.7, -0.03 - r() * 0.06, 0.07, pick(r, PINKS), r() * 6);
}
// and one whose twigs hang to the ground
export function weeping(P, r) {
  const g = P.g, h = 3.3;
  bough(P, 0.12, 0.04, -0.34, -1.5, 0.1, -h, 0.2, 0.08, BARK);
  P.wash(puffy(0, -h + 0.25, 1.55, 1, 7), PINKS[0], { box: [-h - 1, -h + 0.3], ew: 0.08, light: 0.24 });
  for (let i = 0; i < 46; i++) {
    const u = ((i * 19) % 46) / 22.5 - 1, x = u * 1.5, y0 = -h - 0.55 + u * u * 0.8 + r() * 0.3, y1 = -0.5 - r() * 1.2 - (1 - abs(u)) * 0.9, c = pick(r, PINKS);
    g.strokeStyle = rgb(tone(c, -0.18), 0.75); g.lineWidth = 0.022; g.beginPath(); g.moveTo(x * 0.85, y0); g.quadraticCurveTo(x * 1.14, (y0 + y1) / 2, x * 1.06, y1); g.stroke();
    for (let y = y0; y < y1; y += 0.12) { const t = (y - y0) / (y1 - y0), px = x * (0.85 + 0.37 * t * (1 - t) * 1.6 + 0.21 * t); P.dot(px + (r() - 0.5) * 0.06, y, 0.034 + r() * 0.026, tone(c, r() * 0.4), 0.92); }
  }
  P.stroke(spiral(-0.15, -h - 0.15, 0.42, 2.2, 1, 0), CREAM, 0.7, 0.03); foot(P, 0.08, 0.95, 0.22, MOSS);
}
// a lantern cut from stone, with moss on its hat
export function stonelamp(P, r, lit) {
  if (lit) { halo(P, 0, -1.33, 1.2, '255,214,130', 0.95); P.dot(0, -1.33, 0.14, [255, 238, 180]); return; }
  const c = [158, 152, 166], o = { ew: 0.05, lw: 0.018 };
  P.wash(arch(0, 0.86, 0.2, 0.9), tone(c, -0.14), o); P.wash(poly([[-0.15, -0.14], [-0.11, -0.96], [0.11, -0.96], [0.15, -0.14]]), c, o);
  P.wash(blob([[-0.44, -0.92], [-0.36, -1.1], [0.36, -1.1], [0.44, -0.92], [0, -0.88]]), tone(c, 0.1), o);
  P.wash(poly([[-0.29, -1.08], [-0.27, -1.56], [0.27, -1.56], [0.29, -1.08]]), tone(c, 0.06), o); P.wash(circ(0, -1.32, 0.17), [250, 208, 128], { ew: 0.03, lw: 0.02 });
  P.wash((g) => { g.beginPath(); g.moveTo(-0.66, -1.56); g.quadraticCurveTo(-0.24, -1.72, -0.1, -2.02); g.lineTo(0.1, -2.02); g.quadraticCurveTo(0.24, -1.72, 0.66, -1.56); g.quadraticCurveTo(0, -1.42, -0.66, -1.56); g.closePath(); }, tone(c, -0.12), o);
  P.wash(ell(0, -2.12, 0.1, 0.14), c, o); P.stroke(spiral(0, -1.7, 0.09, 1.5, 1, 0), CREAM, 0.8, 0.02);
  for (let i = 0; i < 14; i++) P.dot((r() - 0.5) * 0.8, -1.6 - r() * 0.16 * (1 - r()), 0.03 + r() * 0.04, [128, 162, 108], 0.8);
  for (let i = 0; i < 5; i++) sakura(P, (r() - 0.5) * 0.8, -1.62 - r() * 0.1, 0.055, PINKS[1], r() * 6);
}
// a red bridge as round as the moon, and carp under it
export function moonbridge(P, r) {
  P.wash(ell(0, -0.12, 1.75, 0.26), [96, 158, 184], { ew: 0.08, light: 0.2, box: [-0.4, 0.14] });
  for (const [x, y, d, c] of [[-0.7, -0.1, 1, [240, 120, 82]], [0.35, -0.06, -1, [252, 240, 222]], [1.05, -0.16, 1, [240, 150, 90]]]) { P.wash(blob([[x - d * 0.24, y - 0.05], [x + d * 0.04, y - 0.07], [x + d * 0.2, y], [x + d * 0.04, y + 0.06], [x - d * 0.24, y + 0.06], [x - d * 0.14, y]]), c, { ew: 0.02, lw: 0.012 }); }
  const at = (t, up) => { const a = PI * (1.08 + 0.84 * t); return [cos(a) * 1.55, -0.02 + sin(a) * 1.08 + 0.26 - up]; }, arc = (up, a = 0, b = 1) => Array.from({ length: 23 }, (_, i) => at(a + (b - a) * i / 22, up));
  P.wash(poly([...arc(0.12), ...arc(-0.1).reverse()]), LACQUER, { ew: 0.05, lw: 0.018, light: 0.2, box: [-1, 0] });
  for (let i = 0; i <= 8; i++) { const [x, y] = at(0.05 + i * 0.1125, 0.1); line(P, [[x, y], [x, y - 0.42]], tone(LACQUER, -0.15), 1, 0.055); P.dot(x, y - 0.44, 0.045, GOLD); }
  for (const u of [0.36, 0.5]) P.stroke(poly(arc(u), false), tone(LACQUER, 0.08), 1, u > 0.4 ? 0.07 : 0.04);
  P.stroke(poly(arc(0.02), false), CREAM, 0.5, 0.026);
  for (const [x, s] of [[-1.62, 1], [1.62, -1]]) P.wash(arch(x, 0.5, 0.3, 0.8), [136, 162, 112], { ew: 0.04, lw: 0.016 });
}
// a paper umbrella that somebody left open on the grass
export function parasol(P, r, k) {
  const c = k ? [92, 126, 184] : [222, 92, 78], x = 0, y = -0.62, R = 0.66, n = 12, g = P.g;
  line(P, [[0.1, -0.5], [0.72, 0.02]], [120, 84, 70], 0.95, 0.045);
  for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.1, b = a + TAU / n, m = (a + b) / 2; P.wash((q) => { q.beginPath(); q.moveTo(x, y); q.lineTo(x + cos(a) * R, y + sin(a) * R * 0.92); q.quadraticCurveTo(x + cos(m) * R * 0.94, y + sin(m) * R * 0.86, x + cos(b) * R, y + sin(b) * R * 0.92); q.closePath(); }, i % 2 ? c : tone(c, 0.24), { ew: 0.03, lw: 0.013, bloom: 0.5 }); }
  for (const q of [0.62, 0.78]) P.stroke(ell(x, y, R * q, R * q * 0.92), CREAM, 0.8, 0.036);
  P.stroke(spiral(x, y, R * 0.42, 2.4, 1, 0), CREAM, 0.95, 0.034); P.dot(x, y, 0.05, GOLD); g.globalAlpha = 1;
}
export function crane(P, r) {
  const d = r() < 0.5 ? -1 : 1, X = (x) => x * d;
  line(P, [[X(0), -0.85], [X(0.03), 0]], [92, 84, 104], 0.95, 0.03); line(P, [[X(0.1), -0.85], [X(-0.12), -0.52], [X(0.12), -0.34]], [92, 84, 104], 0.95, 0.03);
  P.wash(blob([[X(-0.62), -0.78], [X(-0.2), -0.72], [X(0.3), -0.84], [X(0.4), -1.12], [X(0.1), -1.24], [X(-0.3), -1.1]]), [252, 246, 236], { ew: 0.05, box: [-1.24, -0.7], light: 0.2 });
  P.wash(blob([[X(-0.86), -0.62], [X(-0.3), -0.8], [X(-0.1), -1.02], [X(-0.4), -1.04]]), [70, 66, 96], { ew: 0.03, lw: 0.014 });
  P.stroke((g) => { g.beginPath(); g.moveTo(X(0.3), -1.06); g.bezierCurveTo(X(0.72), -1.3, X(0.12), -1.66, X(0.44), -1.94); }, [70, 60, 80], 0.6, 0.12); P.stroke((g) => { g.beginPath(); g.moveTo(X(0.3), -1.06); g.bezierCurveTo(X(0.72), -1.3, X(0.12), -1.66, X(0.44), -1.94); }, [252, 246, 236], 1, 0.09);
  P.wash(ell(X(0.48), -1.98, 0.1, 0.075), [252, 246, 236], { ew: 0.02, lw: 0.014 }); P.dot(X(0.46), -2.04, 0.05, [214, 72, 66]); P.wash(poly([[X(0.55), -2.02], [X(0.86), -1.95], [X(0.55), -1.94]]), [170, 146, 110], { ew: 0.01, lw: 0.01 }); P.dot(X(0.52), -1.99, 0.014, INK);
  P.stroke(spiral(X(-0.04), -0.98, 0.15, 1.9, d, 0), [186, 176, 196], 0.8, 0.024);
}
export function bamboo(P, r) {
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.24 + (r() - 0.5) * 0.12, h = 3.2 + r() * 1.8, b = (r() - 0.5) * 0.7, c = pick(r, [[128, 168, 108], [100, 150, 112], [160, 184, 116]]), at = (t) => [x + b * t * t, -h * t], n = 8;
    for (let j = 0; j < n; j++) { const [x0, y0] = at(j / n), [x1, y1] = at((j + 0.94) / n), w = 0.058 * (1 - j / n * 0.5); P.wash(poly([[x0 - w, y0], [x1 - w, y1], [x1 + w, y1], [x0 + w, y0]]), tone(c, (j % 2) * 0.12), { ew: 0.02, lw: 0.012, bloom: 0.4 }); if (j > 2) for (const s of [-1, 1]) if (r() < 0.62) for (let q = 0; q < 3; q++) leaf(P.g, x1, y1, 0.34 + r() * 0.14, s * (1.1 + q * 0.42), rgb(tone(c, (r() - 0.5) * 0.4), 0.94)); }
  }
}
export function petals(P, r) {
  for (let i = 0; i < 16; i++) { const a = r() * TAU; P.wash(ell(cos(a) * r() * 0.44, -0.05 + sin(a) * 0.07, 0.055, 0.034, r() * 3), pick(r, PINKS), { ew: 0.012, lw: 0.008, line: 0.35, bloom: 0, grain: 0 }); }
  for (let i = 0; i < 3; i++) sakura(P, (i - 1) * 0.26 + (r() - 0.5) * 0.1, -0.1 - r() * 0.06, 0.1, pick(r, PINKS), r() * 6);
}
export function iris(P, r) {
  for (let i = 0; i < 7; i++) leaf(P.g, (r() - 0.5) * 0.36, 0.02, 0.42 + r() * 0.24, (r() - 0.5) * 0.7, rgb(pick(r, [[98, 148, 108], [130, 170, 116]]), 0.96));
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.14 + (r() - 0.5) * 0.08, h = 0.46 + r() * 0.24, c = pick(r, [[126, 104, 196], [162, 126, 208], [98, 110, 196]]); line(P, [[x, 0], [x, -h]], [98, 146, 104], 0.95, 0.024); for (const a of [-1.9, 1.9, -0.55, 0.55, 0]) leaf(P.g, x, -h, 0.17, a, rgb(tone(c, abs(a) < 1 ? 0.2 : 0), 0.97)); P.dot(x, -h + 0.02, 0.026, GOLD); }
}
export function softgrass(P, r) {
  const g = P.g;
  for (let i = 0; i < 36; i++) { const x = (r() - 0.5) * 1.5, h = (0.1 + 0.36 * r()) * (1 - 0.7 * abs(x)), b = (r() - 0.5) * 0.36; g.fillStyle = rgb(pick(r, [[126, 166, 118], [168, 190, 130], [212, 206, 158], [104, 150, 124]]), 0.92); g.beginPath(); g.moveTo(x - 0.022, 0.02); g.quadraticCurveTo(x, -h * 0.7, x + b, -h); g.quadraticCurveTo(x + 0.03, -h * 0.5, x + 0.026, 0.02); g.fill(); if (i % 5 === 0) P.dot(x + b, -h, 0.026, pick(r, PINKS), 0.95); }
}
// two cherries that have grown into each other, hung with paper lamps
export function archBlossom(P, r, lit) {
  const lamps = [[-1.75, 0], [-0.9, 1], [0, 2], [0.9, 1], [1.75, 0]], ly = (x) => -3.0 - 0.36 * cos(x * 0.9), cols = [[232, 104, 84], [250, 214, 150], [246, 168, 180]];
  if (lit) { for (const [x, k] of lamps) halo(P, x, ly(x), 0.9, ['255,170,130', '255,222,150', '255,190,196'][k], 0.95); return; }
  for (const s of [-1, 1]) {
    bough(P, s * 2.75, 0.05, s * 3.5, -2.7, s * 0.05, -4.2, 0.28, 0.08, BARK); bough(P, s * 2.95, -1.9, s * 3.5, -2.4, s * 3.5, -3.0, 0.1, 0.04, BARK);
    P.stroke(spiral(s * 2.9, -1.0, 0.15, 2, s, 0), CREAM, 0.7, 0.03);
    foot(P, s * 2.72, 1.5, 0.38, MOSS); for (let i = 0; i < 6; i++) sakura(P, s * 2.75 + (r() - 0.5) * 1.1, -0.1 - r() * 0.14, 0.08, pick(r, PINKS), r() * 6);
  }
  for (const [x, y, rx, ry, k] of [[-3.05, -2.9, 0.78, 0.5, 2], [3.05, -3.0, 0.78, 0.5, 0], [-2.2, -3.7, 0.95, 0.6, 0], [2.25, -3.75, 0.95, 0.6, 2], [-1.1, -4.3, 0.95, 0.62, 1], [1.15, -4.3, 0.95, 0.62, 0], [0, -4.62, 0.98, 0.62, 2]]) pad(P, r, x, y, rx, ry, PINKS[k]);
  for (const [x, k] of lamps) { const y = ly(x); line(P, [[x, y - 0.85], [x, y - 0.26]], BARK, 0.8, 0.022); P.wash(ell(x, y, 0.21, 0.25), cols[k], { ew: 0.04, lw: 0.018, light: 0.2, box: [y - 0.25, y + 0.25] }); for (const q of [-0.1, 0, 0.1]) P.stroke((g) => { g.beginPath(); g.moveTo(x - 0.2, y + q); g.quadraticCurveTo(x, y + q + 0.05, x + 0.2, y + q); }, tone(cols[k], -0.35), 0.4, 0.014); line(P, [[x, y + 0.25], [x, y + 0.46]], LACQUER, 0.95, 0.03); }
}
export function blossomStone(P, r, lit) {     // a stone lantern as tall as a standing stone
  const g = P.g; g.save(); g.scale(0.98, 1.09); stonelamp(P, r, lit); g.restore();
}
export function blossomWall(P, r, k) {
  if (k === 1) { bough(P, -0.6, -0.16, 0, -0.3, 0.6, -0.12, 0.17, 0.12, BARK); P.wash(ell(-0.58, -0.17, 0.09, 0.17), [228, 194, 170], { ew: 0.03, lw: 0.018 }); P.stroke(spiral(-0.58, -0.17, 0.07, 1.7, 1, 0), BARK, 0.8, 0.016); pad(P, r, 0.16, -0.24, 0.44, 0.3, PINKS[0]); pad(P, r, -0.26, -0.3, 0.26, 0.2, PINKS[1]); return; }
  // a low fence of red lacquer with flowers looking over it
  for (const x of [-0.5, -0.17, 0.17, 0.5]) { line(P, [[x, 0.02], [x, -0.52]], LACQUER, 1, 0.075); P.dot(x, -0.56, 0.055, GOLD); }
  for (const y of [-0.2, -0.42]) line(P, [[-0.58, y], [0.58, y]], tone(LACQUER, -0.12), 1, 0.07);
  for (let i = 0; i < 9; i++) sakura(P, -0.48 + i * 0.12, -0.44 - (i % 3) * 0.05, 0.1, PINKS[i % 4], i);
}
// a sill of stone under a roof that turns up at its ends
export function pavilion(P, r) {
  for (const s of [-1, 1]) { P.wash(poly([[s * 0.4, 0.04], [s * 0.42, -0.9], [s * 0.6, -0.9], [s * 0.62, 0.04]]), LACQUER, { box: [-0.9, 0], ew: 0.05 }); P.wash(arch(s * 0.51, 0.36, 0.14, 0.9), [150, 144, 160], { ew: 0.03, lw: 0.016 }); }
  P.wash((g) => { g.beginPath(); g.moveTo(-0.92, -1.12); g.quadraticCurveTo(-0.5, -1.12, -0.36, -1.62); g.quadraticCurveTo(0, -1.72, 0.36, -1.62); g.quadraticCurveTo(0.5, -1.12, 0.92, -1.12); g.quadraticCurveTo(0.8, -0.8, 0.44, -0.82); g.lineTo(-0.44, -0.82); g.quadraticCurveTo(-0.8, -0.8, -0.92, -1.12); g.closePath(); }, [86, 104, 146], { box: [-1.7, -0.8], ew: 0.08, light: 0.24 });
  for (let i = -3; i <= 3; i++) P.stroke((g) => { g.beginPath(); g.moveTo(i * 0.1, -1.62); g.quadraticCurveTo(i * 0.14, -1.2, i * 0.22, -0.98); }, CREAM, 0.42, 0.024);
  P.stroke(poly([[-0.84, -0.95], [0.84, -0.95]], false), GOLD, 0.95, 0.05); P.stroke(spiral(-0.42, -1.1, 0.14, 2, 1, 0), CREAM, 0.9, 0.028); P.stroke(spiral(0.42, -1.1, 0.14, 2, -1, PI), CREAM, 0.9, 0.028);
  for (let i = 0; i < 7; i++) sakura(P, (r() - 0.5) * 0.9, -1.55 + r() * 0.12, 0.08, pick(r, PINKS), r() * 6);
}
// a ball wound with coloured thread
export function threadball(P) {
  const y = -0.42, R = 0.42, g = P.g;
  P.wash(circ(0, y, R), [250, 232, 214], { box: [y - R, y + R], ew: 0.07, light: 0.2, lw: 0.028 });
  g.save(); circ(0, y, R)(g); g.clip();
  for (const [n, c] of [[6, [222, 92, 98]], [6, [92, 128, 190]]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + (c[0] < 100 ? PI / n : 0); for (const q of [0.5, 0.62, 0.74]) P.stroke((b) => { b.beginPath(); b.arc(cos(a) * R * 1.02, y + sin(a) * R * 1.02, R * q, 0, TAU); }, c, 0.85, 0.028); }
  g.restore(); P.stroke(spiral(0, y, R * 0.24, 2, 1, 0), GOLD, 1, 0.036); P.stroke(circ(0, y, R * 0.98), [150, 72, 92], 0.7, 0.026);
}

// ================================================================ the dunes
const SAND = [230, 162, 118], CLAY = [[206, 96, 70], [58, 134, 142], [240, 186, 92], [150, 84, 118]];
export function palm(P, r, k) {
  const d = k % 2 ? 1 : -1, h = 3 + r() * 1.1, x1 = d * (0.5 + r() * 0.4), g = P.g;
  bough(P, 0, 0.04, -d * 0.2, -h * 0.6, x1, -h, 0.17, 0.1, [160, 110, 84]);
  for (let i = 1; i < 12; i++) { const t = i / 12, a = (1 - t) ** 2, b = 2 * t * (1 - t), x = b * -d * 0.2 + t * t * x1, y = -b * h * 0.6 - t * t * h; P.stroke((c) => { c.beginPath(); c.moveTo(x - 0.13, y - 0.02); c.quadraticCurveTo(x, y + 0.07, x + 0.13, y - 0.02); }, [96, 62, 66], 0.55, 0.026); }
  const fr = [-2.35, -1.75, -1.15, -0.5, 0, 0.5, 1.15, 1.75, 2.35];
  for (const [i, a] of fr.entries()) {
    const c = [[84, 142, 104], [118, 164, 98], [62, 122, 110]][i % 3], l = 1.45 + r() * 0.3, tx = x1 + sin(a) * l, ty = -h - cos(a) * l * 0.62 + abs(a) * 0.16, mx = x1 + sin(a) * l * 0.56, my = -h - 0.62 - cos(a) * 0.42;
    for (let j = 1; j <= 15; j++) { const t = j / 15, A = (1 - t) ** 2, B = 2 * t * (1 - t), C = t * t, x = A * x1 + B * mx + C * tx, y = A * -h + B * my + C * ty; for (const s of [-1, 1]) leaf(g, x, y, 0.42 * (1 - t * 0.55), a * 0.62 + s * (1.15 - t * 0.5) + (s > 0) * 0.1, rgb(tone(c, s * 0.14 + (r() - 0.5) * 0.14), 0.95)); }
    P.stroke((q) => { q.beginPath(); q.moveTo(x1, -h); q.quadraticCurveTo(mx, my, tx, ty); }, tone(c, 0.3), 0.8, 0.028);
  }
  for (let i = 0; i < 7; i++) { const x = x1 + (r() - 0.5) * 0.42, y = -h + 0.12 + r() * 0.24; P.wash(circ(x, y, 0.085), pick(r, [[222, 120, 62], [240, 168, 78]]), { ew: 0.02, lw: 0.012 }); }
  foot(P, 0, 1, 0.24, tone(SAND, 0.14));
}
export function cactus(P, r, k) {
  const c = [[96, 150, 118], [128, 162, 104], [78, 136, 128]][k % 3], h = 1.7 + r() * 0.9;
  const limb = (x, y0, y1, w) => { P.wash((g) => { g.beginPath(); g.moveTo(x - w, y0); g.lineTo(x - w, y1); g.arc(x, y1, w, PI, 0); g.lineTo(x + w, y0); g.closePath(); }, c, { box: [y1 - w, y0], ew: 0.06, light: 0.24 }); for (const q of [-0.5, 0, 0.5]) line(P, [[x + q * w, y0], [x + q * w, y1 - w * 0.4]], tone(c, 0.5), 0.5, 0.02); };
  for (const [s, y, l] of [[-1, 0.42, 0.62], [1, 0.58, 0.5]]) { P.stroke((g) => { g.beginPath(); g.moveTo(0, -h * y); g.quadraticCurveTo(s * 0.62, -h * y + 0.06, s * 0.6, -h * y - 0.24); }, tone(c, -0.34), 0.9, 0.31); P.stroke((g) => { g.beginPath(); g.moveTo(0, -h * y); g.quadraticCurveTo(s * 0.62, -h * y + 0.06, s * 0.6, -h * y - 0.24); }, c, 1, 0.27); limb(s * 0.6, -h * y - 0.16, -h * y - l, 0.135); }
  limb(0, 0.03, -h, 0.24);
  for (const [x, y] of [[0, -h - 0.25], [-0.6, -h * 0.42 - 0.77], [0.6, -h * 0.58 - 0.65]]) { for (let i = -2; i <= 2; i++) leaf(P.g, x, y + 0.03, 0.2, i * 0.5, rgb(tone([232, 104, 128], abs(i) * 0.2), 0.98)); P.dot(x, y, 0.03, GOLD); }
  for (let i = 0; i < 12; i++) P.dot((r() - 0.5) * 0.36, -r() * h, 0.018, CREAM, 0.9);
}
// a tent of striped cloth, with a lamp inside
export function tent(P, r, k, lit) {
  if (lit) { halo(P, 0, -0.6, 1.5, '255,196,110', 0.95); halo(P, 1.62, -1.5, 0.7, '255,214,140', 0.9); return; }
  const c = CLAY[k % 4], w = 1.7, h = 2.3, n = 8;
  line(P, [[0, -h], [0, -h - 0.6]], [120, 82, 70], 0.95, 0.05); P.wash((g) => { g.beginPath(); g.moveTo(0, -h - 0.58); g.quadraticCurveTo(0.34, -h - 0.72, 0.7, -h - 0.46); g.quadraticCurveTo(0.34, -h - 0.42, 0, -h - 0.28); g.closePath(); }, CLAY[(k + 1) % 4], { ew: 0.03, lw: 0.014 });
  for (let i = 0; i < n; i++) { const a = -w + 2 * w * i / n, b = -w + 2 * w * (i + 1) / n; P.wash((g) => { g.beginPath(); g.moveTo(0, -h); g.quadraticCurveTo(a * 0.42, -h * 0.5, a, -0.7); g.quadraticCurveTo((a + b) / 2, -0.56, b, -0.7); g.quadraticCurveTo(b * 0.42, -h * 0.5, 0, -h); g.closePath(); }, i % 2 ? c : [252, 234, 204], { ew: 0.05, lw: 0.016, box: [-h, -0.6], light: 0.12 }); }
  P.wash(poly([[-w * 0.94, -0.66], [-w * 0.98, 0.03], [w * 0.98, 0.03], [w * 0.94, -0.66]]), tone(c, -0.1), { ew: 0.07, box: [-0.7, 0] });
  P.wash((g) => { g.beginPath(); g.moveTo(-0.44, 0.03); g.quadraticCurveTo(-0.34, -0.9, 0, -1.1); g.quadraticCurveTo(0.34, -0.9, 0.44, 0.03); g.closePath(); }, [255, 208, 128], { ew: 0.06 });
  for (const s of [-1, 1]) P.wash((g) => { g.beginPath(); g.moveTo(0, -1.14); g.quadraticCurveTo(s * 0.5, -0.8, s * 0.56, 0.03); g.lineTo(s * 0.3, 0.03); g.quadraticCurveTo(s * 0.34, -0.6, 0, -1.14); g.closePath(); }, CREAM, { ew: 0.04, lw: 0.014 });
  for (const s of [-1, 1]) { P.stroke(spiral(s * 1.05, -0.3, 0.2, 2.1, s, 0), CREAM, 0.9, 0.034); }
  line(P, [[1.62, 0], [1.62, -1.8]], [120, 82, 70], 0.95, 0.04); P.wash(circ(1.62, -1.5, 0.14), [250, 204, 116], { ew: 0.03, lw: 0.016 });
}
export function camel(P, r) {
  const d = r() < 0.5 ? -1 : 1, X = (x) => x * d, c = pick(r, [[218, 162, 110], [234, 190, 140]]);
  for (const [x, k] of [[-0.62, -0.18], [-0.42, 0], [0.42, -0.18], [0.6, 0]]) { P.wash(poly([[X(x - 0.09), -1.0], [X(x - 0.045), 0.02], [X(x + 0.055), 0.02], [X(x + 0.09), -1.0]]), tone(c, k), { ew: 0.02, lw: 0.014 }); P.dot(X(x), 0, 0.06, tone(c, -0.4), 0.9); }
  P.wash((g) => { g.beginPath(); g.moveTo(X(-0.82), -0.95); g.quadraticCurveTo(X(-0.86), -1.44, X(-0.5), -1.5); g.quadraticCurveTo(X(-0.1), -2.3, X(0.3), -1.5); g.quadraticCurveTo(X(0.72), -1.46, X(0.92), -1.62); g.quadraticCurveTo(X(1.1), -2.1, X(1.04), -2.3); g.lineTo(X(1.26), -2.32); g.quadraticCurveTo(X(1.4), -1.5, X(0.92), -1.12); g.quadraticCurveTo(X(0.7), -0.84, X(0), -0.84); g.quadraticCurveTo(X(-0.6), -0.82, X(-0.82), -0.95); g.closePath(); }, c, { box: [-2.3, -0.8], ew: 0.08, light: 0.22 });
  P.wash(blob([[X(1.0), -2.34], [X(1.12), -2.52], [X(1.34), -2.5], [X(1.62), -2.32], [X(1.56), -2.2], [X(1.24), -2.2]]), c, { ew: 0.04, lw: 0.018 }); leaf(P.g, X(1.1), -2.44, 0.16, d * -0.5, rgb(tone(c, -0.2)));
  P.stroke((g) => { g.beginPath(); g.arc(X(1.3), -2.4, 0.045, 0.1, PI - 0.1); }, INK, 0.9, 0.02); P.dot(X(1.58), -2.3, 0.02, INK);
  const s = CLAY[(r() * 4) | 0]; P.wash(blob([[X(-0.44), -1.52], [X(-0.12), -1.98], [X(0.26), -1.52], [X(0.32), -1.0], [X(-0.1), -0.94], [X(-0.5), -1.0]]), s, { ew: 0.05, lw: 0.016 }); P.stroke(spiral(X(-0.1), -1.36, 0.19, 2.2, d, 0), CREAM, 0.95, 0.032); for (let i = 0; i < 6; i++) { const x = -0.46 + i * 0.15; line(P, [[X(x), -0.98], [X(x), -0.8]], GOLD, 0.95, 0.03); }
  P.stroke((g) => { g.beginPath(); g.moveTo(X(-0.82), -1.1); g.quadraticCurveTo(X(-1), -0.9, X(-0.92), -0.66); }, tone(c, -0.2), 0.95, 0.034);
}
// jars that keep the water cool
export function waterjars(P, r) {
  [[-0.42, 0.34, 0], [0.46, 0.3, 1], [0.02, 0.44, 2]].forEach(([x, R, i]) => {
    const c = CLAY[(i + ((r() * 2) | 0)) % 4], h = R * 2.3;
    P.wash((g) => { g.beginPath(); g.moveTo(x - R * 0.45, 0.03); g.bezierCurveTo(x - R * 1.5, -h * 0.3, x - R * 1.1, -h * 0.8, x - R * 0.36, -h * 0.86); g.lineTo(x - R * 0.5, -h * 1.06); g.lineTo(x + R * 0.5, -h * 1.06); g.lineTo(x + R * 0.36, -h * 0.86); g.bezierCurveTo(x + R * 1.1, -h * 0.8, x + R * 1.5, -h * 0.3, x + R * 0.45, 0.03); g.closePath(); }, c, { box: [-h, 0], ew: 0.05, light: 0.24 });
    P.wash(ell(x, -h * 1.06, R * 0.5, R * 0.14), tone(c, -0.4), { ew: 0.02, lw: 0.014 }); P.stroke(spiral(x, -h * 0.44, R * 0.42, 2.2, i % 2 ? 1 : -1, 0), CREAM, 0.95, 0.03);
    P.stroke((g) => { g.beginPath(); for (let j = 0; j <= 12; j++) g.lineTo(x - R * 0.8 + j * R * 0.133, -h * (0.74 + (j % 2) * 0.05)); }, CREAM, 0.8, 0.022);
  });
}
// rock that the wind has turned on its wheel
export function sandrock(P, r, k) {
  const h = 2 + r() * 2.2, w = 0.8 + r() * 0.5, g = P.g, c = [[214, 118, 88], [226, 142, 98], [190, 98, 92]][k % 3];
  const shape = blob([[-w * 1.2, 0.05], [-w * 0.8, -h * 0.3], [-w * 1.06, -h * 0.55], [-w * 0.6, -h * 0.74], [-w * 0.92, -h * 0.94], [0, -h * 1.05], [w * 0.96, -h * 0.92], [w * 0.62, -h * 0.72], [w * 1.0, -h * 0.5], [w * 0.74, -h * 0.26], [w * 1.25, 0.05], [0, 0.09]]);
  P.wash(shape, c, { box: [-h, 0], ew: 0.12, light: 0.22 }); g.save(); shape(g); g.clip();
  for (let y = -0.2, i = 0; y > -h; y -= 0.22 + r() * 0.1, i++) P.stroke((q) => { q.beginPath(); q.moveTo(-w * 1.4, y); q.bezierCurveTo(-w * 0.4, y - 0.14, w * 0.4, y + 0.14, w * 1.4, y - 0.04); }, i % 3 ? tone(c, 0.44) : [122, 58, 76], 0.5, i % 3 ? 0.05 : 0.03);
  g.restore(); P.stroke(spiral(0, -h * 0.52, 0.27, 2.3, 1, r() * TAU), CREAM, 0.75, 0.034);
  P.wash(arch(w * 0.4, w * 2, 0.2, 0.5), tone(SAND, 0.18), { ew: 0.04, lw: 0.014, line: 0.3 });
}
// carpets hung out in the sun
export function rugline(P, r) {
  for (const s of [-1, 1]) { line(P, [[s * 1.35, 0.03], [s * 1.3, -1.75]], [120, 82, 70], 0.95, 0.075); P.dot(s * 1.3, -1.8, 0.075, GOLD); }
  P.stroke((g) => { g.beginPath(); g.moveTo(-1.3, -1.68); g.quadraticCurveTo(0, -1.46, 1.3, -1.68); }, [96, 68, 66], 0.9, 0.034);
  [[-0.92, 0.62, 1.15], [-0.14, 0.72, 1.3], [0.76, 0.76, 1.05]].forEach(([x, w, l], i) => {
    const c = CLAY[(i + 1) % 4], y = -1.62 + 0.1 * (1 - x * x);
    P.wash(poly([[x - w / 2, y], [x - w / 2 + 0.02, y + l], [x + w / 2 - 0.02, y + l], [x + w / 2, y]]), c, { ew: 0.05, lw: 0.016, box: [y, y + l] });
    P.stroke(poly([[x - w * 0.38, y + 0.1], [x - w * 0.38, y + l - 0.1], [x + w * 0.38, y + l - 0.1], [x + w * 0.38, y + 0.1]]), CREAM, 0.85, 0.026);
    P.wash(poly([[x, y + l * 0.2], [x + w * 0.27, y + l * 0.5], [x, y + l * 0.8], [x - w * 0.27, y + l * 0.5]]), CLAY[(i + 3) % 4], { ew: 0.03, lw: 0.014 }); P.stroke(spiral(x, y + l * 0.5, w * 0.15, 1.9, 1, 0), CREAM, 0.95, 0.024);
    for (let j = 0; j <= 8; j++) line(P, [[x - w / 2 + 0.03 + j * (w - 0.06) / 8, y + l], [x - w / 2 + 0.03 + j * (w - 0.06) / 8, y + l + 0.1]], CREAM, 0.95, 0.02);
  });
}
// a fennec, mostly ears
export function fennec(P, r) {
  const d = r() < 0.5 ? -1 : 1, X = (x) => x * d, c = [244, 206, 156];
  P.wash((g) => { g.beginPath(); g.moveTo(X(-0.16), -0.05); g.bezierCurveTo(X(-0.62), 0.06, X(-0.74), -0.3, X(-0.5), -0.46); g.bezierCurveTo(X(-0.5), -0.24, X(-0.34), -0.18, X(-0.12), -0.2); g.closePath(); }, tone(c, -0.1), { ew: 0.03, lw: 0.016 }); P.dot(X(-0.5), -0.42, 0.05, [122, 82, 76], 0.9);
  P.wash(blob([[X(-0.24), 0.02], [X(-0.24), -0.3], [X(0.02), -0.46], [X(0.2), -0.3], [X(0.22), 0.02]]), c, { ew: 0.04, lw: 0.018, box: [-0.46, 0] });
  for (const s of [-1, 1]) { const x = X(0.06) + s * 0.13; P.wash(poly([[x - 0.1, -0.6], [x + s * 0.12, -1.02], [x + 0.09, -0.58]]), tone(c, -0.08), { ew: 0.03, lw: 0.016 }); P.wash(poly([[x - 0.045, -0.64], [x + s * 0.1, -0.92], [x + 0.05, -0.63]]), [240, 164, 146], { ew: 0.01, line: 0 }); }
  P.wash(ell(X(0.06), -0.54, 0.2, 0.15), c, { ew: 0.03, lw: 0.018 }); P.wash(ell(X(0.1), -0.48, 0.1, 0.07), CREAM, { ew: 0.01, line: 0 });
  for (const x of [-0.03, 0.15]) P.dot(X(x), -0.56, 0.026, INK); P.dot(X(0.09), -0.48, 0.022, INK); P.stroke(spiral(X(-0.02), -0.18, 0.09, 1.7, d, 0), CREAM, 0.9, 0.022);
}
export function aloe(P, r) {
  const c = pick(r, [[104, 158, 132], [134, 170, 122]]); for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 2.7; leaf(P.g, 0, 0.02, 0.44 - abs(a) * 0.06, a, rgb(tone(c, (i % 2) * 0.24 - 0.06), 0.97)); }
  const h = 0.62 + r() * 0.2; line(P, [[0, -0.1], [0.04, -h]], [150, 116, 90], 0.95, 0.024); for (let k = 0; k < 9; k++) leaf(P.g, 0.03 + (k % 2 ? 0.03 : -0.03), -h + k * 0.036, 0.09, PI + (k % 2 ? -0.9 : 0.9), rgb(tone([236, 112, 78], k * 0.06), 0.98));
}
export function sandgrass(P, r) {
  const g = P.g; for (let i = 0; i < 20; i++) { const x = (r() - 0.5) * 0.7, h = 0.2 + r() * 0.42, b = (x + (r() - 0.5) * 0.3) * 0.9; g.fillStyle = rgb(pick(r, [[196, 176, 110], [226, 200, 130], [160, 150, 104]]), 0.94); g.beginPath(); g.moveTo(x - 0.018, 0.02); g.quadraticCurveTo(x, -h * 0.7, x + b, -h); g.quadraticCurveTo(x + 0.04, -h * 0.5, x + 0.02, 0.02); g.fill(); if (i % 4 === 0) P.dot(x + b, -h, 0.026, [255, 232, 180], 0.95); }
}
// an arch the wind cut, and lamps of coloured glass in it
export function archDunes(P, r, lit) {
  const lamps = [[-1.5, 0], [-0.75, 1], [0, 2], [0.75, 1], [1.5, 0]], ly = (x) => -2.95 + x * x * 0.1, cols = [[72, 178, 180], [236, 110, 92], [250, 200, 104]], g = P.g;
  if (lit) { for (const [x, k] of lamps) halo(P, x, ly(x), 0.95, ['130,240,232', '255,160,130', '255,220,140'][k], 0.95); return; }
  const c = [220, 128, 94], shape = (q) => { q.beginPath(); q.moveTo(-3.7, 0.05); q.bezierCurveTo(-3.3, -1.4, -3.9, -2.8, -3.0, -4.1); q.bezierCurveTo(-1.8, -5.3, 1.2, -5.2, 2.7, -4.4); q.bezierCurveTo(4.0, -3.4, 3.2, -1.4, 3.75, 0.05); q.lineTo(2.3, 0.05); q.bezierCurveTo(2.5, -2.4, 1.9, -3.85, 0, -3.9); q.bezierCurveTo(-1.9, -3.85, -2.5, -2.4, -2.3, 0.05); q.closePath(); };
  P.wash(shape, c, { box: [-5, 0], ew: 0.14, light: 0.24 }); g.save(); shape(g); g.clip();
  for (let i = 0; i < 22; i++) { const y = -0.2 - i * 0.235; P.stroke((q) => { q.beginPath(); q.moveTo(-4, y); q.bezierCurveTo(-2, y - 0.3, 1.4, y + 0.28, 4, y - 0.12); }, i % 4 === 1 ? [128, 60, 78] : tone(c, i % 2 ? 0.46 : 0.2), 0.5, i % 4 === 1 ? 0.035 : 0.07); }
  g.restore();
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) P.stroke(spiral(s * (3.0 + i * 0.03), -0.8 - i * 0.9, 0.3 - i * 0.03, 2.3, i % 2 ? s : -s, i), CREAM, 0.9, 0.04); foot(P, s * 3, 2.2, 0.38, tone(SAND, 0.2)); }
  P.stroke(triskele(0, -4.5, 0.42, -PI / 2), CREAM, 0.95, 0.042);
  for (const [x, k] of lamps) { const y = ly(x); line(P, [[x, y - 1 + x * x * 0.12], [x, y - 0.24]], [94, 60, 62], 0.9, 0.022); P.wash(poly([[x - 0.09, y - 0.24], [x + 0.09, y - 0.24], [x + 0.18, y], [x, y + 0.26], [x - 0.18, y]]), cols[k], { ew: 0.03, lw: 0.018, light: 0.24, box: [y - 0.24, y + 0.26] }); P.stroke(spiral(x, y, 0.1, 1.6, 1, 0), CREAM, 0.95, 0.02); }
}
export function dunesStone(P, r) {
  const h = 2.45, c = [176, 84, 82], g = P.g, sh = megalith(() => 0.5, 1.02, h); P.wash(sh, c, { box: [-h, 0], ew: 0.12, light: 0.24 });
  g.save(); sh(g); g.clip(); for (let i = 0; i < 12; i++) { const y = -0.15 - i * 0.21; P.stroke((q) => { q.beginPath(); q.moveTo(-0.6, y); q.quadraticCurveTo(0, y - 0.14 + (i % 3) * 0.09, 0.6, y); }, i % 3 ? [240, 158, 112] : [100, 46, 74], 0.6, i % 3 ? 0.05 : 0.03); } g.restore();
  P.wash(circ(0, -h * 0.62, 0.35), [250, 200, 112], { ew: 0.05, lw: 0.022 }); P.stroke(spiral(0, -h * 0.62, 0.26, 2.4, 1, 0.4), [142, 62, 62], 0.95, 0.038);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(P, [[cos(a) * 0.39, -h * 0.62 + sin(a) * 0.39], [cos(a) * 0.46, -h * 0.62 + sin(a) * 0.46]], CREAM, 0.95, 0.034); }
}
export function dunesWall(P, r, k) {
  if (k === 1) {   // a carpet, rolled
    const c = CLAY[0]; P.wash((g) => { g.beginPath(); g.moveTo(-0.42, -0.02); g.lineTo(0.56, -0.02); g.quadraticCurveTo(0.66, -0.27, 0.56, -0.54); g.lineTo(-0.42, -0.56); g.closePath(); }, c, { box: [-0.56, 0], ew: 0.06, light: 0.24 });
    for (const x of [0, 0.3]) { line(P, [[x, -0.03], [x + 0.03, -0.54]], GOLD, 0.95, 0.055); line(P, [[x + 0.12, -0.03], [x + 0.15, -0.54]], CREAM, 0.85, 0.024); }
    P.wash(ell(-0.38, -0.29, 0.2, 0.27), [252, 226, 184], { ew: 0.04, lw: 0.022 }); P.stroke(spiral(-0.38, -0.29, 0.17, 2.8, 1, 0), c, 0.95, 0.036); return;
  }
  [[-0.38, 0], [0.38, 1], [0, 2]].forEach(([x, i]) => { const c = CLAY[(i + k) % 4], R = 0.23, h = 0.6; P.wash((g) => { g.beginPath(); g.moveTo(x - R * 0.5, 0.03); g.bezierCurveTo(x - R * 1.5, -h * 0.3, x - R * 1.1, -h * 0.82, x - R * 0.4, -h * 0.88); g.lineTo(x - R * 0.55, -h * 1.02); g.lineTo(x + R * 0.55, -h * 1.02); g.lineTo(x + R * 0.4, -h * 0.88); g.bezierCurveTo(x + R * 1.1, -h * 0.82, x + R * 1.5, -h * 0.3, x + R * 0.5, 0.03); g.closePath(); }, c, { box: [-h, 0], ew: 0.05, light: 0.24 }); P.stroke(spiral(x, -h * 0.44, R * 0.48, 2, 1, 0), CREAM, 0.95, 0.028); P.wash(ell(x, -h * 1.02, R * 0.55, 0.045), tone(c, -0.45), { ew: 0.02, lw: 0.012 }); });
}
export function awning(P) {
  for (const s of [-1, 1]) { P.wash(poly([[s * 0.42, 0.04], [s * 0.44, -0.9], [s * 0.6, -0.9], [s * 0.64, 0.04]]), [142, 88, 76], { ew: 0.05, box: [-0.9, 0] }); }
  const n = 8; for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n, b = -1 + 2 * (i + 1) / n; P.wash((g) => { g.beginPath(); g.moveTo(a * 0.6, -1.7 + a * a * 0.16); g.lineTo(b * 0.6, -1.7 + b * b * 0.16); g.lineTo(b * 0.86, -0.98); g.quadraticCurveTo((a + b) * 0.43, -0.74, a * 0.86, -0.98); g.closePath(); }, i % 2 ? [252, 232, 200] : [58, 134, 142], { ew: 0.05, lw: 0.018, box: [-1.72, -0.8], light: 0.2 }); if (i < n) P.dot((a + b) * 0.43, -0.82, 0.036, GOLD); }
  P.stroke(poly([[-0.83, -1.05], [0.83, -1.05]], false), [214, 96, 74], 0.95, 0.05); P.stroke(spiral(-0.36, -1.34, 0.16, 2.1, 1, 0), [214, 96, 74], 0.95, 0.032); P.stroke(spiral(0.36, -1.34, 0.16, 2.1, -1, PI), [214, 96, 74], 0.95, 0.032);
}
export function tumbleweed(P, r) {
  const y = -0.42, R = 0.4; P.wash(circ(0, y, R * 0.96), [176, 118, 80], { ew: 0.06, alpha: 0.8, box: [y - R, y + R] });
  for (let i = 0; i < 30; i++) { const a = r() * TAU, q = R * (0.3 + r() * 0.5), cx = cos(a) * (R - q) , cy = y + sin(a) * (R - q); P.stroke((g) => { g.beginPath(); g.arc(cx, cy, q, r() * TAU, r() * TAU + 2.6); }, pick(r, [[244, 204, 142], [122, 76, 66], [214, 158, 100]]), 0.92, 0.026); }
  P.stroke(spiral(0, y, R * 0.86, 3.2, 1, 0), [250, 220, 164], 0.95, 0.034); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; line(P, [[cos(a) * R * 0.94, y + sin(a) * R * 0.94], [cos(a + 0.16) * R * 1.1, y + sin(a + 0.16) * R * 1.1]], [160, 104, 74], 0.95, 0.022); }
}

// ================================================================ the ember
const FIRE = [[255, 150, 62], [250, 104, 62], [255, 204, 96], [222, 68, 72]], COAL = [78, 60, 84];
// tongues of flame that end in curls
function flame(P, x, y, h, w, k, o = {}) {
  const c = FIRE[k % 4], d = k % 2 ? 1 : -1;
  P.wash((g) => { g.beginPath(); g.moveTo(x, y + h * 0.03); g.bezierCurveTo(x - w * 1.25, y - h * 0.12, x - w * 0.86, y - h * 0.56, x + d * w * 0.16, y - h); g.bezierCurveTo(x + d * w * 0.02, y - h * 0.7, x + w * 1.0, y - h * 0.6, x + w * 0.92, y - h * 0.26); g.bezierCurveTo(x + w * 0.86, y - h * 0.04, x + w * 0.4, y + h * 0.02, x, y + h * 0.03); g.closePath(); }, c, { ew: w * 0.16, lw: 0.018, line: 0.35, box: [y - h, y], light: 0.2, ...o });
}
export function firetree(P, r, k, lit) {
  const h = 2.2 + r() * 0.6, tongues = [[-0.95, -h + 0.25, 1.5, 0.5], [0.95, -h + 0.2, 1.6, 0.52], [-0.5, -h - 0.15, 2.1, 0.58], [0.5, -h - 0.1, 2.0, 0.58], [0, -h + 0.05, 2.7, 0.72]];
  if (lit) { halo(P, 0, -h - 1, 2.3, '255,130,60', 0.62); for (const [x, y, l, w] of tongues) { P.g.globalAlpha = 0.5; flame(P, x, y, l * 0.8, w * 0.7, 2, { line: 0, edge: 0, bloom: 0 }); P.g.globalAlpha = 1; } return; }
  bough(P, 0, 0.04, 0.16, -h * 0.5, 0, -h - 0.5, 0.2, 0.09, COAL);
  for (const s of [-1, 1]) curled(P, 0.05, -h * 0.55, s * 0.6, -h * 0.62, s * 1.0, -h - 0.1, 0.085, COAL, 0.12, s);
  P.stroke((g) => { g.beginPath(); g.moveTo(-0.04, -0.1); g.quadraticCurveTo(0.12, -h * 0.4, 0.02, -h); }, [255, 140, 70], 0.9, 0.03);
  foot(P, 0, 0.8, 0.2, [98, 72, 94]);
  tongues.forEach(([x, y, l, w], i) => { flame(P, x, y, l, w, i + k); flame(P, x + 0.03, y - 0.05, l * 0.56, w * 0.56, 2, { line: 0.2, alpha: 0.9 }); });
  P.stroke(spiral(0, -h - 0.65, 0.34, 2.2, k % 2 ? 1 : -1, 0), [255, 246, 210], 0.9, 0.042); for (const s of [-1, 1]) P.stroke(spiral(s * 0.92, -h - 0.2, 0.2, 1.9, s, 0), [255, 246, 210], 0.75, 0.03);
}
export function basalt(P, r, lit) {
  const n = 7; for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.3, h = 0.9 + 2.3 * sin((i + 0.6) / n * PI) * (0.62 + r() * 0.5), c = tone(pick(r, [[86, 72, 104], [102, 84, 112], [70, 62, 96]]), r() * 0.1);
    if (lit) { P.stroke(poly([[x - 0.13, 0], [x - 0.13, -h * 0.4]], false), [255, 130, 60], 0.6, 0.05); continue; }
    P.wash(poly([[x - 0.16, 0.04], [x - 0.16, -h], [x + 0.16, -h], [x + 0.16, 0.04]]), c, { box: [-h, 0], ew: 0.06, light: 0.22 }); P.wash(poly([[x - 0.16, -h], [x - 0.08, -h - 0.1], [x + 0.09, -h - 0.1], [x + 0.16, -h], [x + 0.07, -h + 0.06], [x - 0.08, -h + 0.06]]), tone(c, 0.3), { ew: 0.02, lw: 0.014 });
    P.stroke(poly([[x - 0.13, 0], [x - 0.13, -h * 0.4]], false), [255, 130, 60], 0.7, 0.024); if (i % 3 === 1) P.stroke(spiral(x, -h * 0.62, 0.1, 1.8, 1, 0), CREAM, 0.6, 0.022);
  }
}
// a small cone that puffs
export function vent(P, r, lit) {
  if (lit) { halo(P, 0, -1.1, 1.2, '255,140,64', 0.95); for (const s of [-1, 0.3]) P.stroke((g) => { g.beginPath(); g.moveTo(s * 0.14, -1.05); g.bezierCurveTo(s * 0.5, -0.8, s * 0.1, -0.4, s * 0.8, 0); }, [255, 190, 90], 1, 0.08); return; }
  P.wash((g) => { g.beginPath(); g.moveTo(-1.05, 0.04); g.quadraticCurveTo(-0.4, -0.3, -0.3, -1.1); g.quadraticCurveTo(0, -1.0, 0.3, -1.1); g.quadraticCurveTo(0.4, -0.3, 1.05, 0.04); g.closePath(); }, [92, 68, 90], { box: [-1.1, 0], ew: 0.09, light: 0.2 });
  P.wash(ell(0, -1.09, 0.3, 0.08), [255, 180, 84], { ew: 0.03, lw: 0.02 }); for (const s of [-1, 0.3]) P.stroke((g) => { g.beginPath(); g.moveTo(s * 0.14, -1.05); g.bezierCurveTo(s * 0.5, -0.8, s * 0.1, -0.4, s * 0.8, 0); }, FIRE[0], 0.95, 0.075);
  for (const [x, y, R] of [[0.12, -1.55, 0.24], [-0.16, -2.0, 0.32], [0.2, -2.5, 0.38]]) { P.wash(circ(x, y, R), [214, 172, 178], { alpha: 0.55, ew: 0.04, line: 0.2 }); P.stroke(spiral(x, y, R * 0.72, 1.9, 1, x * 9), CREAM, 0.7, 0.03); }
}
// a dragon asleep, wound up on what it keeps
export function dragon(P, r, lit) {
  const c = [196, 72, 74], y = -0.62;
  if (lit) { halo(P, 0, -0.2, 1.8, '255,170,80', 0.55); for (const [x, q] of [[-1.42, -0.62], [-1.36, -0.92]]) halo(P, x, q, 0.34, '255,190,110', 0.8); return; }
  for (let i = 0; i < 60; i++) P.wash(circ((r() - 0.5) * 3, -r() * 0.24, 0.075 + r() * 0.04), pick(r, [GOLD, [255, 220, 130], [222, 158, 66]]), { ew: 0.02, lw: 0.012, bloom: 0, grain: 0 });
  P.wash((g) => { g.beginPath(); g.moveTo(1.1, -0.2); g.bezierCurveTo(2.0, 0.1, 2.0, -0.9, 1.5, -1.1); g.bezierCurveTo(1.7, -0.7, 1.4, -0.46, 0.9, -0.5); g.closePath(); }, tone(c, -0.1), { ew: 0.05 }); P.wash(poly([[1.5, -1.08], [1.32, -1.34], [1.72, -1.4], [1.7, -1.1]]), GOLD, { ew: 0.03, lw: 0.018 });
  P.wash(ell(0.1, y, 1.24, 0.66), c, { box: [y - 0.66, 0], ew: 0.11, light: 0.24 }); P.stroke(spiral(0.18, y - 0.02, 0.52, 2.6, 1, 0), [255, 206, 130], 0.95, 0.05);
  for (let i = 0; i < 10; i++) { const a = PI * (1.12 + i * 0.076), x = 0.1 + cos(a) * 1.22, q = y + sin(a) * 0.66; P.wash(poly([[x - 0.1, q + 0.05], [x + 0.02, q - 0.24], [x + 0.12, q + 0.03]]), GOLD, { ew: 0.02, lw: 0.014 }); }
  P.wash((g) => { g.beginPath(); g.moveTo(0.0, -0.98); g.bezierCurveTo(0.2, -1.9, 1.1, -1.9, 1.24, -1.2); g.quadraticCurveTo(0.98, -1.34, 0.84, -1.06); g.quadraticCurveTo(0.62, -1.26, 0.46, -0.98); g.quadraticCurveTo(0.22, -1.12, 0.0, -0.98); g.closePath(); }, [238, 134, 82], { ew: 0.05 }); for (const x of [0.45, 0.82]) P.stroke((g) => { g.beginPath(); g.moveTo(0.1, -1.0); g.quadraticCurveTo(x, -1.6, x + 0.02, -1.06); }, tone(c, -0.3), 0.7, 0.024);
  P.wash(blob([[-0.6, -0.5], [-0.9, -0.98], [-1.24, -0.96], [-1.66, -0.6], [-1.72, -0.36], [-1.4, -0.24], [-0.9, -0.2]]), c, { ew: 0.06, box: [-1, -0.2] });
  for (const s of [0, 1]) curled(P, -0.92 + s * 0.14, -0.88, -0.74 + s * 0.14, -1.14, -0.5 + s * 0.16, -1.24, 0.045, [252, 226, 176], 0.08, 1);
  P.stroke((g) => { g.beginPath(); g.arc(-1.2, -0.62, 0.09, 0.2, PI - 0.1); }, INK, 0.95, 0.03); P.dot(-1.6, -0.46, 0.03, INK); P.stroke(spiral(-1.72, -0.86, 0.12, 1.7, 1, 0), CREAM, 0.7, 0.024); P.stroke(spiral(-1.9, -1.16, 0.17, 1.9, -1, 0), CREAM, 0.5, 0.024);
}
export function obsidian(P, r, k, lit) {
  for (const [x, w, h, a] of [[-0.36, 0.16, 0.95, -0.4], [0.4, 0.18, 1.1, 0.34], [0, 0.24, 1.7, 0.05], [0.68, 0.1, 0.5, 0.7]]) { const c = cos(a), s = sin(a), at = (u, v) => [x + u * c + v * s, 0.03 + u * s - v * c]; if (lit) { P.stroke(poly([at(-w, 0), at(-w, h * 0.8), at(-w * 0.1, h)], false), [255, 170, 100], 0.8, 0.034); continue; } P.wash(poly([at(-w, 0), at(-w, h * 0.8), at(-w * 0.1, h), at(w, h * 0.7), at(w, 0)]), [70, 54, 92], { box: [-h, 0], ew: 0.05, light: 0.32 }); P.wash(poly([at(w * 0.2, 0), at(w * 0.2, h * 0.76), at(-w * 0.1, h), at(w, h * 0.7), at(w, 0)]), [122, 70, 104], { ew: 0.03, lw: 0.014 }); P.stroke(poly([at(-w * 0.6, h * 0.1), at(-w * 0.6, h * 0.7)], false), [255, 190, 150], 0.7, 0.028); }
}
export function emberflower(P, r, lit) {
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.19 + (r() - 0.5) * 0.07, h = 0.36 + r() * 0.34; if (lit) { halo(P, x, -h - 0.08, 0.34, '255,150,70', 0.85); continue; } line(P, [[x, 0], [x + 0.02, -h]], [120, 74, 84], 0.95, 0.026); leaf(P.g, x, -0.02, 0.2, i % 2 ? 0.9 : -0.9, rgb([126, 72, 92], 0.95)); for (const a of [-0.8, 0.8, -0.4, 0.4, 0]) leaf(P.g, x + 0.02, -h + 0.05, 0.25 - abs(a) * 0.05, a, rgb(a ? FIRE[abs(a) > 0.5 ? 3 : 1] : FIRE[2], 0.98)); }
}
export function cinder(P, r, lit) {
  const g = P.g; for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 1.3, h = (0.12 + 0.36 * r()) * (1 - 0.6 * abs(x)), b = (r() - 0.5) * 0.34, c = pick(r, [[118, 62, 80], [150, 72, 76], [84, 54, 84]]); if (!lit) { g.fillStyle = rgb(c, 0.95); g.beginPath(); g.moveTo(x - 0.022, 0.02); g.quadraticCurveTo(x, -h * 0.7, x + b, -h); g.quadraticCurveTo(x + 0.03, -h * 0.5, x + 0.026, 0.02); g.fill(); } if (i % 3 === 0) { if (lit) shine(P, '255,150,70', 8); P.dot(x + b, -h, 0.028, FIRE[2], 0.98); } }
}
export function salamander(P, r, lit) {
  const d = r() < 0.5 ? -1 : 1, X = (x) => x * d, spots = [[-0.2, -0.16], [0.02, -0.2], [0.22, -0.16]]; if (lit) { for (const [x, y] of spots) halo(P, X(x), y, 0.2, '255,190,90', 0.9); return; }
  frond(P, Array.from({ length: 14 }, (_, i) => { const t = i / 13; return [X(-0.3 - t * 0.5), -0.1 - sin(t * 5) * 0.07 - t * 0.08]; }), 0.075, 0.012, [58, 50, 80]);
  for (const x of [-0.24, 0.2]) for (const s of [-1, 1]) line(P, [[X(x), -0.12], [X(x + s * 0.09), 0.01]], [58, 50, 80], 1, 0.04);
  P.wash(blob([[X(-0.4), -0.1], [X(-0.2), -0.24], [X(0.2), -0.26], [X(0.42), -0.28], [X(0.6), -0.16], [X(0.4), -0.05], [X(0), -0.04]]), [58, 50, 80], { ew: 0.03, lw: 0.016 }); for (const [x, y] of spots) P.dot(X(x), y, 0.042, FIRE[2]); P.dot(X(0.47), -0.2, 0.026, FIRE[2]);
}
// two dragons that lean over the way and breathe at one another
export function archEmber(P, r, lit) {
  const c = [184, 64, 72], pts = (s) => Array.from({ length: 34 }, (_, i) => { const t = i / 33, a = t * PI * 0.56; return [s * (2.95 * cos(a) + 0.16 * sin(t * 9)), -4.35 * sin(a) / sin(PI * 0.56) * 1.0]; });
  const cut = (col, a) => { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const [x, y] = pts(s)[4 + i * 5]; P.stroke(spiral(x, y, 0.2 - i * 0.014, 2, i % 2 ? s : -s, i), col, a, 0.04); } };
  if (lit) { halo(P, 0, -4.3, 1.7, '255,190,100', 0.95); for (const s of [-1, 1]) halo(P, s * 2.95, -0.1, 1.3, '255,120,56', 0.7); shine(P, '255,170,80', 12); cut([255, 214, 140], 1); return; }
  for (const s of [-1, 1]) {
    const L = pts(s);
    for (let i = 3; i < 29; i += 2) { const [x, y] = L[i], [x2, y2] = L[i + 1], a = Math.atan2(y2 - y, x2 - x), nx = -sin(a) * s, ny = cos(a) * s, w = 0.36 - i * 0.004; const ox = x - nx * w * -1, oy = y - ny * w * -1; P.wash(poly([[ox - cos(a) * 0.16, oy - sin(a) * 0.16], [x + nx * (w + 0.34) + cos(a) * 0.12, y + ny * (w + 0.34) + sin(a) * 0.12], [ox + cos(a) * 0.16, oy + sin(a) * 0.16]]), GOLD, { ew: 0.03, lw: 0.016 }); }
    frond(P, L, 0.4, 0.23, c, { box: [-4.5, 0], light: 0.24, ew: 0.1, line: 0.6 });
    P.stroke(poly(L.map(([x, y], i) => { const k = 1 - 0.075; return [x * k, y * k - 0.03 * i / 33]; }), false), [250, 188, 120], 0.6, 0.1);
    // the head, with its mane of curls
    const hx = s * 0.86, hy = -4.32;
    for (const [a, l] of [[0.5, 0.7], [0.1, 0.85], [-0.35, 0.7]]) curled(P, hx + s * 0.2, hy - 0.1, hx + s * (0.5 + l * 0.3), hy - 0.35 - a * 0.7, hx + s * (0.62 + l * 0.5), hy - 0.42 - a, 0.06, [252, 224, 170], 0.13, s);
    P.wash(blob([[hx + s * 0.42, hy + 0.18], [hx + s * 0.36, hy - 0.32], [hx - s * 0.02, hy - 0.4], [hx - s * 0.44, hy - 0.2], [hx - s * 0.56, hy - 0.02], [hx - s * 0.36, hy + 0.06], [hx - s * 0.4, hy + 0.24], [hx, hy + 0.32]]), c, { ew: 0.07, light: 0.24, box: [hy - 0.4, hy + 0.3] });
    P.dot(hx - s * 0.06, hy - 0.14, 0.075, FIRE[2]); P.dot(hx - s * 0.08, hy - 0.14, 0.034, INK); P.stroke(spiral(hx - s * 0.44, hy - 0.15, 0.06, 1.4, -s, 0), INK, 0.8, 0.02); P.stroke((g) => { g.beginPath(); g.moveTo(hx - s * 0.5, hy + 0.05); g.quadraticCurveTo(hx - s * 0.2, hy + 0.12, hx + s * 0.1, hy + 0.06); }, INK, 0.7, 0.026);
    for (let i = 0; i < 7; i++) P.wash(circ(s * (2.4 + r() * 1.1), -0.05 - r() * 0.1, 0.17 + r() * 0.12), pick(r, [[86, 66, 90], [110, 78, 96]]), { ew: 0.04, lw: 0.016 }); for (let i = 0; i < 3; i++) flame(P, s * (2.55 + i * 0.38), -0.06, 0.6 + r() * 0.4, 0.16, i);
  }
  flame(P, 0, -4.0, 1.25, 0.3, 1); flame(P, 0.01, -4.03, 0.74, 0.17, 2, { line: 0.2 }); cut([255, 222, 160], 0.9);
}
export function emberStone(P, r, lit) {
  const h = 2.45, cut = (c, a) => { P.stroke(spiral(0, -h * 0.64, 0.3, 2.5, 1, 0.4), c, a, 0.042); P.stroke((g) => { g.beginPath(); g.moveTo(-0.1, -0.02); g.lineTo(0.08, -0.36); g.lineTo(-0.06, -0.62); g.lineTo(0.06, -h * 0.42); g.moveTo(0.08, -0.36); g.lineTo(0.3, -0.52); g.moveTo(-0.06, -0.62); g.lineTo(-0.3, -0.86); }, c, a, 0.04); };
  if (lit) { halo(P, 0, -h * 0.6, 1, '255,130,60', 0.5); shine(P, '255,140,60', 12); cut([255, 214, 130], 1); return; }
  const g = P.g; for (const [x, k, w] of [[-0.3, 0.8, 0.24], [0.3, 0.88, 0.24], [0, 1, 0.3]]) { const H = h * k; P.wash(poly([[x - w, 0.04], [x - w * 0.94, -H + 0.08], [x - w * 0.4, -H], [x + w * 0.5, -H], [x + w * 0.94, -H + 0.1], [x + w, 0.04]]), [66, 52, 82], { box: [-H, 0], ew: 0.08, light: 0.3 }); }
  g.globalAlpha = 1; cut([255, 150, 70], 1);
}
export function emberWall(P, r, k, lit) {
  const row = [[-0.42, 0.2], [-0.05, 0.24], [0.36, 0.22], [-0.22, 0.17, -0.27], [0.18, 0.18, -0.29]]; if (lit) { for (const [x, R, y = 0] of row) halo(P, x, y - R, R * 1.9, '255,130,56', 0.75); return; }
  row.forEach(([x, R, y = 0], i) => { P.wash(blob(Array.from({ length: 7 }, (_, j) => { const a = j / 7 * TAU + i + k, q = R * (1.05 + 0.18 * sin(j * 5 + i * 3 + k)); return [x + cos(a) * q, y - R * 0.95 + sin(a) * q * 0.95]; })), [74, 54, 78], { ew: 0.05, lw: 0.02, light: 0.24, box: [y - R * 2, y] }); P.stroke(spiral(x, y - R * 0.95, R * 0.62, 1.7, i % 2 ? 1 : -1, i + k), FIRE[i % 3], 0.98, 0.05); });
  for (let i = 0; i < 3; i++) flame(P, -0.3 + i * 0.3, -0.36, 0.26 + r() * 0.08, 0.07, i + k);
}
export function emberTable(P, r, lit) {
  const cut = (c, a) => { P.stroke(spiral(-0.4, -1.24, 0.2, 2.4, 1, 0), c, a, 0.036); P.stroke(spiral(0.4, -1.24, 0.2, 2.4, -1, PI), c, a, 0.036); P.stroke(poly([[0, -1.44], [0.1, -1.22], [0, -1.0], [-0.1, -1.22]]), c, a, 0.034); }; if (lit) { shine(P, '255,140,60', 12); cut([255, 206, 120], 1); return; }
  for (const s of [-1, 1]) for (const x of [0.4, 0.58]) P.wash(poly([[s * x - 0.1, 0.04], [s * x - 0.1, -0.88 - (x > 0.5) * 0.04], [s * x + 0.1, -0.88 - (x > 0.5) * 0.04], [s * x + 0.1, 0.04]]), tone([78, 60, 92], x > 0.5 ? 0 : 0.12), { box: [-0.9, 0], ew: 0.05, light: 0.22 });
  P.wash(poly([[-0.84, -0.86], [-0.86, -1.36], [-0.56, -1.6], [-0.2, -1.7], [0.24, -1.7], [0.6, -1.58], [0.86, -1.32], [0.84, -0.86], [0.4, -0.8], [-0.4, -0.8]]), [84, 62, 88], { box: [-1.7, -0.8], ew: 0.08, light: 0.28 }); cut([255, 160, 80], 1); for (let i = 0; i < 4; i++) flame(P, -0.45 + i * 0.3, -1.6 + abs(i - 1.5) * 0.05, 0.22, 0.06, i);
}
export function fireball(P, lit) {
  const y = -0.42, R = 0.42; if (lit) { halo(P, 0, y, 0.55, '255,140,60', 0.95); shine(P, '255,170,80', 9); P.stroke(spiral(0, y, R * 0.8, 2.8, 1, 0), [255, 232, 170], 1, 0.05); return; }
  P.wash(circ(0, y, R), [88, 60, 84], { box: [y - R, y + R], ew: 0.08, light: 0.2, lw: 0.028 }); P.stroke(spiral(0, y, R * 0.82, 2.8, 1, 0), FIRE[0], 1, 0.07); P.stroke(spiral(0, y, R * 0.82, 2.8, 1, 0), FIRE[2], 1, 0.03); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; line(P, [[cos(a) * R * 0.8, y + sin(a) * R * 0.8], [cos(a + 0.2) * R, y + sin(a + 0.2) * R]], FIRE[0], 0.95, 0.03); }
}

// ================================================================== aloft
const CLOUD = [[250, 240, 240], [236, 224, 246], [255, 228, 214], [222, 224, 248]];
export function puff(P, r, k) {
  const w = 1.1 + r() * 0.8, h = 0.7 + r() * 0.6, c = CLOUD[k % 4], o = { ew: 0.08, lw: 0.016, line: 0.35, light: 0.16, bloom: 0.45, grain: 0.7, edge: 0.6 };
  P.wash(puffy(w * 0.45, -0.14, w * 0.72, h * 0.7, 5), tone(c, -0.03), { ...o, box: [-h, 0] }); P.wash(puffy(-w * 0.3, -0.16, w * 0.85, h, 6), c, { ...o, box: [-h * 1.2, 0] });
  P.stroke(spiral(-w * 0.3, -h * 0.62, h * 0.38, 2.1, 1, 0.4), [176, 150, 204], 0.7, 0.034); P.stroke(spiral(w * 0.6, -h * 0.46, h * 0.24, 1.8, -1, 2), [176, 150, 204], 0.6, 0.026);
}
// a piece of country that has come loose, its stream still falling from it
export function islet(P, r, k) {
  const y = -1.7, g = P.g, w = 1.35;
  P.stroke((c) => { c.beginPath(); c.moveTo(w * 0.62, y); c.quadraticCurveTo(w * 0.78, y + 0.1, w * 0.76, y + 1.5); }, [176, 222, 240], 0.9, 0.15); P.stroke((c) => { c.beginPath(); c.moveTo(w * 0.62, y); c.quadraticCurveTo(w * 0.76, y + 0.2, w * 0.74, y + 1.45); }, [255, 255, 250], 0.9, 0.05);
  P.wash(puffy(w * 0.76, y + 1.62, 0.36, 0.2, 5), CLOUD[0], { ew: 0.03, lw: 0.012, line: 0.3 });
  P.wash(blob([[-w, y], [-w * 0.72, y + 0.5], [-w * 0.34, y + 0.86], [-0.05, y + 1.4], [w * 0.28, y + 0.8], [w * 0.7, y + 0.46], [w, y], [0, y - 0.06]]), [158, 122, 142], { box: [y, y + 1.3], ew: 0.08, light: 0.2 }); P.stroke(spiral(-0.06, y + 0.44, 0.24, 2.2, 1, 0), CREAM, 0.75, 0.032);
  for (const [x, l] of [[-0.6, 0.3], [0.3, 0.34], [-0.3, 0.22]]) curled(P, x, y + 0.5, x + 0.03, y + 0.6 + l, x + 0.1, y + 0.75 + l, 0.034, [124, 92, 112], 0.07, 1);
  P.wash(blob([[-w * 1.04, y + 0.06], [-w * 0.8, y - 0.26], [0, y - 0.36], [w * 0.84, y - 0.24], [w * 1.04, y + 0.06], [0, y + 0.18]]), [140, 184, 120], { ew: 0.05, box: [y - 0.36, y + 0.1] });
  const ty = y - 0.28; if (k === 1) { P.wash(poly([[-0.5, ty], [-0.5, ty - 0.5], [0.1, ty - 0.5], [0.1, ty]]), [250, 238, 212], { ew: 0.04 }); P.wash(poly([[-0.62, ty - 0.46], [-0.4, ty - 0.92], [0, ty - 0.92], [0.22, ty - 0.46]]), [214, 104, 90], { ew: 0.04 }); P.dot(-0.2, ty - 0.24, 0.08, [255, 206, 112]); }
  else { bough(P, -0.28, ty + 0.06, -0.12, ty - 0.5, -0.3, ty - 0.9, 0.08, 0.04, [120, 86, 86]); P.wash(circ(-0.3, ty - 1.15, 0.56), k ? [246, 180, 180] : [124, 176, 128], { ew: 0.08, box: [ty - 1.7, ty - 0.6], light: 0.24 }); P.stroke(spiral(-0.26, ty - 1.12, 0.36, 2.1, 1, 0), CREAM, 0.7, 0.03); }
  for (let i = 0; i < 9; i++) P.dot((r() - 0.5) * w * 1.6, y - 0.1 - r() * 0.14, 0.036, pick(r, [CREAM, [246, 160, 150], GOLD]), 0.95); g.globalAlpha = 1;
}
export function balloon(P, r, k, lit) {
  const y = -2.55, R = 0.92, cs = [[[230, 104, 92], [255, 232, 190]], [[86, 134, 200], [255, 214, 140]], [[150, 112, 190], [250, 200, 206]]][k % 3]; if (lit) { halo(P, 0, y + 0.3, 1.25, '255,206,130', 0.8); return; }
  const n = 7, bag = (u) => (g, first) => { const m = 24; for (let i = 0; i <= m; i++) { const t = first ? i / m : 1 - i / m, w = sin(PI * min(1, t * 0.86)) ** 0.62 * (t > 0.72 ? 1 - (t - 0.72) * 1.1 : 1); g.lineTo(u * R * w, y - R + t * R * 2.3); } };
  for (let i = 0; i < n; i++) { const a = sin((i / n - 0.5) * PI), b = sin(((i + 1) / n - 0.5) * PI); P.wash((g) => { g.beginPath(); bag(a)(g, true); bag(b)(g, false); g.closePath(); }, cs[i % 2], { ew: 0.05, lw: 0.014, box: [y - R, y + R * 1.2], light: 0.16 }); }
  P.stroke(spiral(0, y - 0.05, 0.36, 2.3, 1, 0), [255, 250, 230], 0.95, 0.045); for (const s of [-1, 1]) line(P, [[s * 0.3, y + R * 1.2], [s * 0.2, y + R * 1.62]], [120, 86, 76], 0.9, 0.018);
  P.wash(poly([[-0.24, y + R * 1.6], [-0.19, y + R * 1.98], [0.19, y + R * 1.98], [0.24, y + R * 1.6]]), [186, 126, 82], { ew: 0.04, lw: 0.018 }); for (const s of [-1, 1]) P.dot(s * 0.26, y + R * 1.78, 0.05, GOLD); line(P, [[0.05, y + R * 1.98], [0.14, 0]], [140, 110, 120], 0.6, 0.016);
}
// a mast with streamers that show the wind
export function mast(P, r, k) {
  const h = 4 + r(); P.wash(poly([[-0.07, 0.03], [-0.045, -h], [0.045, -h], [0.07, 0.03]]), [232, 214, 206], { ew: 0.03, lw: 0.016 }); for (let i = 0; i < 9; i++) line(P, [[-0.06, -0.3 - i * h / 9.6], [0.06, -0.46 - i * h / 9.6]], [226, 112, 96], 0.95, 0.055); P.wash(circ(0, -h - 0.1, 0.13), GOLD, { ew: 0.03, lw: 0.018 });
  [[230, 110, 96], [250, 196, 110], [104, 146, 208]].forEach((c, i) => { const y = -h + 0.25 + i * 0.62, d = (i + k) % 2 ? 1 : -1, l = 1.1 - i * 0.16; P.wash((g) => { g.beginPath(); g.moveTo(0, y - 0.13); g.bezierCurveTo(d * l * 0.4, y - 0.36, d * l * 0.6, y + 0.14, d * l, y - 0.16); g.quadraticCurveTo(d * l * 0.86, y, d * l * 1.02, y + 0.12); g.bezierCurveTo(d * l * 0.6, y + 0.38, d * l * 0.4, y - 0.06, 0, y + 0.15); g.closePath(); }, c, { ew: 0.04, lw: 0.016 }); P.stroke(spiral(d * 0.22, y - 0.02, 0.08, 1.6, d, 0), CREAM, 0.95, 0.022); });
  P.wash(puffy(0, 0.05, 0.62, 0.32, 5), CLOUD[1], { ew: 0.05, lw: 0.014, line: 0.35 });
}
export function swan(P, r) {
  const d = r() < 0.5 ? -1 : 1, X = (x) => x * d, w = [254, 248, 244];
  const neck = (g) => { g.beginPath(); g.moveTo(X(0.42), -0.3); g.bezierCurveTo(X(0.95), -0.52, X(0.3), -0.98, X(0.66), -1.2); }; P.stroke(neck, [120, 104, 140], 0.6, 0.18); P.stroke(neck, w, 1, 0.145);
  P.wash(blob([[X(-0.86), -0.5], [X(-0.6), -0.12], [X(0), -0.02], [X(0.56), -0.12], [X(0.6), -0.4], [X(0.1), -0.5], [X(-0.4), -0.44]]), w, { ew: 0.05, box: [-0.5, 0], light: 0.2 });
  for (let i = 0; i < 3; i++) P.wash((g) => { g.beginPath(); g.moveTo(X(0.34), -0.3 - i * 0.05); g.bezierCurveTo(X(0), -0.62 - i * 0.12, X(-0.4), -0.6 - i * 0.12, X(-0.78 + i * 0.12), -0.82 - i * 0.12); g.bezierCurveTo(X(-0.6), -0.3, X(-0.1), -0.14, X(0.34), -0.3 - i * 0.05); g.closePath(); }, tone(w, -0.04 * (2 - i)), { ew: 0.04, lw: 0.014 });
  P.wash(ell(X(0.7), -1.22, 0.12, 0.09, d * 0.2), w, { ew: 0.02, lw: 0.014 }); P.wash(poly([[X(0.78), -1.26], [X(1.0), -1.14], [X(0.78), -1.14]]), [240, 150, 90], { ew: 0.01, lw: 0.01 }); P.dot(X(0.73), -1.24, 0.018, INK); P.stroke(spiral(X(-0.1), -0.34, 0.14, 1.9, d, 0), [186, 160, 206], 0.8, 0.026);
  P.wash(poly([[X(0.6), -1.32], [X(0.62), -1.46], [X(0.68), -1.36], [X(0.72), -1.48], [X(0.76), -1.36], [X(0.82), -1.44], [X(0.8), -1.3]]), GOLD, { ew: 0.01, lw: 0.012 });
}
export function starflower(P, r, lit) {
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.2, h = 0.3 + r() * 0.3, c = pick(r, [[255, 236, 180], [214, 190, 246], [255, 200, 190]]); if (lit) { halo(P, x, -h, 0.26, '255,236,190', 0.85); continue; } line(P, [[x, 0], [x, -h]], [150, 160, 190], 0.9, 0.02); P.wash((g) => { g.beginPath(); for (let j = 0; j < 10; j++) { const a = j / 10 * TAU - PI / 2, q = j % 2 ? 0.05 : 0.125; g.lineTo(x + cos(a) * q, -h + sin(a) * q); } g.closePath(); }, c, { ew: 0.02, lw: 0.012, bloom: 0.3 }); P.dot(x, -h, 0.026, GOLD); }
}
export function wispgrass(P, r) {      // small tufts of cloud, some with a curl on them
  for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.42 + (r() - 0.5) * 0.12, w = 0.24 + r() * 0.12, h = 0.16 + r() * 0.12, c = CLOUD[(r() * 4) | 0], d = i % 2 ? 1 : -1; P.wash(puffy(x, -0.03, w, h, 4, 1.3, 0.35), tone(c, 0.3), { ew: 0.03, lw: 0.011, line: 0.28, bloom: 0.3, edge: 0.6 }); P.stroke(spiral(x + d * 0.02, -h * 0.62, h * 0.36, 1.7, d, i), [180, 152, 210], 0.75, 0.017); }
}
// a rainbow standing on two clouds
export const BOW = [[232, 104, 98], [246, 160, 92], [250, 214, 118], [136, 196, 142], [106, 162, 214], [160, 126, 200]];
export function archAloft(P, r, lit) {
  const y = -1.75, R = 3.05; if (lit) { P.g.globalAlpha = 0.5; BOW.forEach((c, i) => P.stroke((g) => { g.beginPath(); g.arc(0, y, R - i * 0.13, PI, 0); }, tone(c, 0.3), 0.7, 0.13)); P.g.globalAlpha = 1; for (const [x, q] of [[0, -4.85], [-2.2, -3.95], [2.2, -3.95]]) halo(P, x, q, 0.8, '255,240,190', 0.95); return; }
  BOW.forEach((c, i) => { const a = R + 0.07 - i * 0.13; P.wash((g) => { g.beginPath(); g.moveTo(-a, -0.1); g.lineTo(-a, y); g.arc(0, y, a, PI, 0); g.lineTo(a, -0.1); g.lineTo(a - 0.135, -0.1); g.lineTo(a - 0.135, y); g.arc(0, y, a - 0.135, 0, PI, true); g.lineTo(-a + 0.135, -0.1); g.closePath(); }, c, { ew: 0.03, lw: 0.012, line: 0.35, box: [-5, 0] }); });
  P.stroke((g) => { g.beginPath(); g.arc(0, y, R + 0.02, PI * 1.06, PI * 1.94); }, CREAM, 0.7, 0.03);
  for (const s of [-1, 1]) { P.wash(puffy(s * 2.85, -0.12, 1.1, 0.85, 6), CLOUD[0], { ew: 0.07, lw: 0.016, line: 0.4, box: [-1, 0], light: 0.16, bloom: 0.45, edge: 0.6 }); P.wash(puffy(s * 3.45, -0.04, 0.66, 0.5, 5), CLOUD[2], { ew: 0.05, lw: 0.014, line: 0.4 }); P.stroke(spiral(s * 2.8, -0.4, 0.34, 2.2, s, 0), [176, 150, 204], 0.8, 0.036); P.stroke(spiral(s * 3.5, -0.22, 0.17, 1.8, -s, 0), [176, 150, 204], 0.7, 0.026); }
  for (const [x, q, R2] of [[0, -4.85, 0.3], [-2.2, -3.95, 0.2], [2.2, -3.95, 0.2]]) star(P, x, q, R2);
}
// a rounded star with a spiral in it. What lies on the paths is one of these
export function star(P, x, y, R, col = [255, 206, 84], o = {}) {
  const pt = (i, k) => { const a = -PI / 2 + i * TAU / 10; return [x + cos(a) * R * k, y + sin(a) * R * k]; };
  P.wash((g) => { g.beginPath(); g.moveTo(...pt(-0.35, 0.87)); for (let i = 0; i < 10; i += 2) { g.quadraticCurveTo(...pt(i, 1.13), ...pt(i + 0.35, 0.87)); g.quadraticCurveTo(...pt(i + 1, 0.56), ...pt(i + 1.65, 0.87)); } g.closePath(); }, col, { box: [y - R, y + R], ew: R * 0.2, lw: R * 0.075, light: 0.26, lineCol: [156, 92, 40], line: 0.85, bloom: 0.5, ...o });
}
export function aloftStone(P, r) {   // a thunderhead
  const h = 2.45, c = [128, 118, 178]; for (const [x, y, rx, ry, k] of [[0, 0.06, 0.6, 0.5, 0], [-0.05, -0.55, 0.52, 0.56, 0.1], [0.05, -1.15, 0.48, 0.56, 0.2], [0, -1.7, 0.42, 0.62, 0.34]]) P.wash(puffy(x, y, rx, ry, 5, 1.3, 0.3), tone(c, k), { ew: 0.08, lw: 0.024, box: [y - ry * 1.2, y + 0.1], light: 0.26 });
  P.stroke(spiral(0, -h * 0.76, 0.26, 2.3, 1, 0.4), CREAM, 0.9, 0.042); P.stroke(spiral(0.06, -0.24, 0.17, 1.9, -1, 0), CREAM, 0.7, 0.03); P.wash(poly([[0.1, -1.4], [-0.22, -0.86], [-0.02, -0.86], [-0.14, -0.4], [0.24, -1.02], [0.04, -1.02]]), [255, 214, 96], { ew: 0.03, lw: 0.024 });
}
export function aloftWall(P, r, k) {
  const c = [[158, 146, 206], [214, 150, 176], [130, 156, 212]][k % 3]; P.wash(puffy(-0.3, 0.05, 0.32, 0.42, 4), c, { ew: 0.06, lw: 0.022, box: [-0.5, 0], light: 0.26 }); P.wash(puffy(0.3, 0.05, 0.32, 0.4, 4), c, { ew: 0.06, lw: 0.022, box: [-0.5, 0], light: 0.26 }); P.wash(puffy(0, 0.07, 0.36, 0.52, 5), tone(c, 0.14), { ew: 0.06, lw: 0.022, box: [-0.6, 0], light: 0.26 });
  P.stroke(spiral(0, -0.27, 0.17, 2, 1, 0), CREAM, 0.95, 0.034); for (const s of [-1, 1]) P.stroke(spiral(s * 0.38, -0.19, 0.1, 1.7, s, 0), CREAM, 0.8, 0.024);
}
export function aloftTable(P, r) {   // a cloud that hangs low, held up by its own rain
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * (0.36 + i * 0.09); line(P, [[x, 0.02], [x, -0.86]], i % 2 ? [176, 214, 244] : [104, 146, 214], 0.95, 0.05); P.dot(x, -0.1 - i * 0.16, 0.044, [240, 250, 255]); }
  P.wash(puffy(0, -0.84, 0.82, 0.76, 6, 1.24, 0.06), [112, 128, 190], { ew: 0.09, lw: 0.024, box: [-1.7, -0.8], light: 0.3 }); P.stroke(spiral(-0.34, -1.14, 0.2, 2.2, 1, 0), CREAM, 0.95, 0.036); P.stroke(spiral(0.36, -1.14, 0.2, 2.2, -1, PI), CREAM, 0.95, 0.036); star(P, 0, -1.42, 0.13);
}
export function cloudroll(P) {
  const y = -0.42, R = 0.42; P.wash((g) => { g.beginPath(); for (let i = 0; i <= 9; i++) { const a = i / 9 * TAU; if (!i) g.moveTo(cos(a) * R * 0.92, y + sin(a) * R * 0.92); else { const m = a - TAU / 18; g.quadraticCurveTo(cos(m) * R * 1.18, y + sin(m) * R * 1.18, cos(a) * R * 0.92, y + sin(a) * R * 0.92); } } g.closePath(); }, [206, 190, 236], { box: [y - R, y + R], ew: 0.07, light: 0.22, lw: 0.028 }); P.stroke(spiral(0, y, R * 0.76, 2.9, 1, 0), [255, 252, 246], 1, 0.062); P.stroke(spiral(0, y, R * 0.76, 2.9, 1, 0.35), [132, 110, 176], 0.7, 0.022);
}

// ================================================================= the page
const LAPIS = [54, 90, 164], VERMIL = [208, 70, 54], VERD = [58, 134, 112], GILT = [240, 186, 76], VELLUM = [246, 230, 194];
export const INKS = [LAPIS, VERMIL, VERD, GILT];
// a roundel: a plait round a disc with a knot of three in it
export function roundel(P, x, y, R, k = 0) {
  const a = INKS[k % 4], b = INKS[(k + 1) % 4], c = INKS[(k + 2) % 4]; P.wash(circ(x, y, R), a, { ew: R * 0.12, lw: R * 0.05, box: [y - R, y + R] }); P.stroke(circ(x, y, R * 0.94), GILT, 1, R * 0.07);
  plait(P, round(x, y, R * 0.76), 12, R * 0.095, R * 0.07, VELLUM, k % 4 === 3 ? VERMIL : GILT, tone(a, -0.5)); P.wash(circ(x, y, R * 0.56), k % 4 === 3 ? VELLUM : c, { ew: R * 0.08, lw: R * 0.04 }); P.stroke(triskele(x, y, R * 0.42, k), k % 4 === 3 ? VERMIL : VELLUM, 1, R * 0.075); P.dot(x, y, R * 0.075, b);
}
// red dots set round a shape, as the scribes did
const dotted = (P, pts, c = VERMIL, R = 0.024) => { for (const [x, y] of pts) P.dot(x, y, R, c, 0.95); };
export function knottree(P, r, k) {
  const h = 2.5 + r() * 0.5, c = [VERD, LAPIS, VERMIL, GILT][k % 4], c2 = [GILT, VERMIL, GILT, LAPIS][k % 4]; for (const s of [-1, 1]) curled(P, s * 0.1, -0.2, s * 0.36, -0.02, s * 0.62, -0.12, 0.06, c2, 0.1, -s);
  plait(P, straight(0, 0.02, 0, -h), 7, 0.17, 0.105, c, c2); const y = -h - 1.0;
  for (const [x, q, R, i] of [[-1.05, y + 0.72, 0.52, 1], [1.05, y + 0.66, 0.54, 2]]) { bough(P, 0, -h + 0.1, x * 0.6, -h + 0.1, x, q + 0.2, 0.06, 0.04, c); roundel(P, x, q, R, k + i); }
  roundel(P, 0, y, 1.02, k); for (let i = 0; i < 40; i++) { const a = PI * 0.82 + i / 39 * PI * 1.36; P.dot(cos(a) * 1.13, y + sin(a) * 1.13, 0.026, VERMIL, 0.95); }
  for (const s of [-1, 1]) { curled(P, s * 0.6, y - 0.86, s * 1.0, y - 1.12, s * 1.28, y - 0.86, 0.04, c2, 0.12, s); leaf(P.g, s * 0.8, y - 1.02, 0.28, s * 0.4, rgb(c)); }
}
// a quill standing in its ink
export function quill(P, r, k) {
  const d = k % 2 ? 1 : -1, c = [VERMIL, LAPIS][k % 2], X = (x) => x * d; const at = (t) => [X(0.05 + t * 0.55 + t * t * 0.5), -0.5 - 3.1 * t + 0.35 * t * t];
  const L = [], R = []; for (let i = 0; i <= 20; i++) { const t = i / 20, [x, y] = at(0.16 + t * 0.84), w = 0.36 * sin(PI * min(1, t * 0.94 + 0.05)) ** 0.7; L.push([x - X(w * 1.05), y + w * 0.1 - (i % 4 === 0 ? 0.08 : 0)]); R.unshift([x + X(w * 0.72), y + w * 0.34]); }
  P.wash(poly([...L, ...R]), [250, 240, 220], { ew: 0.07, box: [-3.4, -0.6], light: 0.18 }); for (let i = 1; i < 20; i++) { const [x, y] = at(0.18 + i * 0.041), w = 0.3 * sin(PI * i / 20) ** 0.7; line(P, [[x, y], [x - X(w), y - 0.1]], c, 0.5, 0.024); line(P, [[x, y], [x + X(w * 0.66), y + 0.02]], tone(c, 0.3), 0.5, 0.02); }
  P.stroke(poly(Array.from({ length: 15 }, (_, i) => at(i / 14)), false), [198, 150, 96], 1, 0.046); P.stroke(spiral(...at(0.95), 0.12, 1.7, d, 0), GILT, 0.95, 0.03);
  P.wash(blob([[-0.44, 0.04], [-0.5, -0.36], [-0.24, -0.54], [0.24, -0.54], [0.5, -0.36], [0.44, 0.04]]), c, { ew: 0.06, box: [-0.55, 0], light: 0.26 }); P.wash(ell(0, -0.54, 0.24, 0.07), [40, 36, 62], { ew: 0.02, lw: 0.024, lineCol: GILT, line: 1 }); P.stroke(spiral(0, -0.24, 0.15, 2, 1, 0), GILT, 1, 0.034);
}
export function bookstack(P, r) {
  let y = 0; [[0.74, 0.28, 0], [0.62, 0.24, 1], [0.66, 0.26, 3], [0.46, 0.2, 2]].forEach(([w, h, k], i) => { const x = (r() - 0.5) * 0.14, c = INKS[k]; P.wash(poly([[x - w, y], [x - w, y - h], [x + w, y - h], [x + w, y]]), c, { ew: 0.05, lw: 0.018, box: [y - h, y], light: 0.2 }); P.wash(poly([[x - w * 0.9, y - h * 0.18], [x - w * 0.9, y - h * 0.82], [x + w * (i % 2 ? -0.5 : 0.98), y - h * 0.82], [x + w * (i % 2 ? -0.5 : 0.98), y - h * 0.18]].map(([a, b]) => [i % 2 ? 2 * x - a : a, b])), VELLUM, { ew: 0.02, lw: 0.012 }); P.stroke(spiral(x + (i % 2 ? -1 : 1) * w * -0.68, y - h / 2, h * 0.28, 1.7, 1, 0), GILT, 1, 0.022); y -= h; });
  P.wash(ell(0.06, y - 0.05, 0.12, 0.05), GILT, { ew: 0.02, lw: 0.012 }); P.wash(poly([[0.0, y - 0.06], [0.0, y - 0.42], [0.12, y - 0.42], [0.12, y - 0.06]]), VELLUM, { ew: 0.02, lw: 0.014 }); leaf(P.g, 0.06, y - 0.42, 0.22, 0, rgb([255, 190, 84])); P.dot(0.06, y - 0.5, 0.04, [255, 246, 206]);
}
export function peacock(P, r) {
  const d = r() < 0.5 ? -1 : 1, X = (x) => x * d; for (let j = 0; j < 3; j++) for (let i = 0; i < 7 + j * 2; i++) { const n = 6 + j * 2, a = PI + (i / n) * PI, R = 0.75 + j * 0.42, x = cos(a) * R * 1.02, y = -0.55 + sin(a) * R; line(P, [[0, -0.5], [x, y]], VERD, 0.55, 0.022); P.wash(ell(x, y, 0.16, 0.2, a + PI / 2), [VERD, LAPIS, VERD][j], { ew: 0.03, lw: 0.012 }); P.dot(x, y, 0.09, GILT); P.dot(x, y, 0.05, j === 1 ? VERMIL : LAPIS); }
  for (const x of [-0.06, 0.08]) line(P, [[X(x), -0.2], [X(x), 0]], [190, 130, 70], 0.95, 0.028); const nk = (g) => { g.beginPath(); g.moveTo(X(0.06), -0.5); g.bezierCurveTo(X(0.44), -0.72, X(0.02), -1.04, X(0.22), -1.28); }; P.wash(ell(X(0), -0.42, 0.26, 0.28), LAPIS, { ew: 0.05, box: [-0.7, -0.1], light: 0.24 }); P.stroke(nk, INK, 0.7, 0.19); P.stroke(nk, LAPIS, 1, 0.15); P.wash(ell(X(0.24), -1.32, 0.11, 0.09), LAPIS, { ew: 0.02, lw: 0.014 }); P.wash(poly([[X(0.32), -1.36], [X(0.5), -1.29], [X(0.32), -1.27]]), GILT, { ew: 0.01, lw: 0.01 }); P.dot(X(0.26), -1.34, 0.026, VELLUM); P.dot(X(0.265), -1.34, 0.013, INK); for (const a of [-0.3, 0, 0.3]) { line(P, [[X(0.22), -1.4], [X(0.22) + sin(a) * 0.2, -1.4 - cos(a) * 0.18]], LAPIS, 0.9, 0.014); P.dot(X(0.22) + sin(a) * 0.2, -1.4 - cos(a) * 0.18, 0.028, GILT); } P.stroke(spiral(X(-0.02), -0.4, 0.15, 2, d, 0), GILT, 1, 0.028);
}
// the great initials that grow by the way: a disc on a stem, with a beast's head
export function initial(P, r, k) {
  const c = INKS[k % 3], y = -2.25, R = 0.82, d = k % 2 ? 1 : -1; plait(P, straight(0, 0.02, 0, y + R), 4, 0.13, 0.09, c, GILT); P.wash(arch(0, 0.9, 0.22, 0.8), INKS[(k + 1) % 3], { ew: 0.04, lw: 0.016 }); P.wash((g) => { circ(0, y, R)(g); g.moveTo(R * 0.6, y); g.arc(0, y, R * 0.6, 0, TAU, true); }, c, { ew: 0.07, box: [y - R, y + R] }); plait(P, round(0, y, R * 0.8), 14, 0.085, 0.06, VELLUM, GILT, tone(c, -0.5));
  P.stroke(spiral(0, y, R * 0.46, 2.6, d, 0), INKS[(k + 1) % 3], 1, 0.075); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P.dot(cos(a) * R * 0.5, y + sin(a) * R * 0.5, 0.035, VERMIL); }
  curled(P, d * R * 0.6, y - R * 0.6, d * 0.9, y - 1.1, d * 0.5, y - 1.34, 0.085, c, 0.16, -d); P.dot(d * 0.52, y - 1.18, 0.034, VELLUM); dotted(P, Array.from({ length: 30 }, (_, i) => { const a = i / 30 * TAU; return [cos(a) * (R + 0.11), y + sin(a) * (R + 0.11)]; }));
}
export function candle(P, r, lit) {
  if (lit) { halo(P, 0, -2.2, 1.5, '255,214,130', 0.95); return; }
  P.wash(blob([[-0.44, 0.04], [-0.3, -0.18], [0.3, -0.18], [0.44, 0.04]]), GILT, { ew: 0.04 }); plait(P, straight(0, -0.12, 0, -1.2), 5, 0.1, 0.07, GILT, VERMIL); P.wash(ell(0, -1.24, 0.3, 0.09), GILT, { ew: 0.03, lw: 0.018 }); P.wash(poly([[-0.13, -1.24], [-0.12, -1.96], [0.12, -1.96], [0.13, -1.24]]), VELLUM, { ew: 0.04, lw: 0.018 }); for (let i = 0; i < 3; i++) line(P, [[-0.12, -1.38 - i * 0.2], [0.12, -1.48 - i * 0.2]], VERMIL, 0.9, 0.034); leaf(P.g, 0, -1.96, 0.42, 0, rgb([255, 168, 70])); leaf(P.g, 0, -1.98, 0.24, 0, rgb([255, 240, 190]));
}
export function snail(P, r) {
  const d = r() < 0.5 ? -1 : 1, X = (x) => x * d, c = pick(r, [LAPIS, VERMIL, VERD]); P.wash((g) => { g.beginPath(); g.moveTo(X(-0.46), 0.01); g.quadraticCurveTo(X(-0.1), -0.16, X(0.24), -0.12); g.quadraticCurveTo(X(0.34), -0.42, X(0.44), -0.4); g.quadraticCurveTo(X(0.58), -0.36, X(0.48), -0.12); g.quadraticCurveTo(X(0.44), 0.02, X(0.3), 0.02); g.closePath(); }, [236, 204, 150], { ew: 0.03, lw: 0.016 }); P.wash(circ(X(-0.02), -0.27, 0.25), c, { ew: 0.05, lw: 0.018 }); P.stroke(spiral(X(-0.02), -0.27, 0.2, 2.6, d, 0), GILT, 1, 0.034); for (const a of [0.1, 0.5]) { line(P, [[X(0.44), -0.38], [X(0.44 + a * 0.24), -0.56]], [200, 160, 110], 0.95, 0.018); P.dot(X(0.44 + a * 0.24), -0.57, 0.024, VERMIL); }
}
export function inkvine(P, r) {
  const c = pick(r, [VERD, LAPIS, [74, 62, 92]]); for (let i = 0; i < 3; i++) { const d = i % 2 ? 1 : -1, x = (i - 1) * 0.24, h = 0.36 + r() * 0.34, R = 0.11 + r() * 0.03, tx = x + d * 0.14; P.stroke((g) => { g.beginPath(); g.moveTo(x, 0.01); g.quadraticCurveTo(x - d * 0.06, -h * 0.6, tx - d * R, -h); }, c, 0.98, 0.034); P.stroke(spiral(tx, -h, R, 1.6, d, d > 0 ? PI - 1.6 * TAU : -1.6 * TAU), c, 0.98, 0.032); P.dot(tx, -h, 0.036, VERMIL); leaf(P.g, x - d * 0.03, -h * 0.5, 0.17, -d * 0.9, rgb(GILT, 0.98)); dotted(P, [[tx + d * 0.16, -h - 0.03], [tx + d * 0.12, -h - 0.12], [tx + d * 0.02, -h - 0.16]], VERMIL, 0.015); }
}
export function inkgrass(P, r) {
  for (let i = 0; i < 15; i++) { const x = (r() - 0.5) * 1.1, h = (0.14 + 0.3 * r()) * (1 - 0.5 * abs(x)), b = (r() - 0.5) * 0.3, c = pick(r, [VERD, [104, 146, 110], [120, 84, 74]]); P.stroke((g) => { g.beginPath(); g.moveTo(x, 0.02); g.quadraticCurveTo(x, -h * 0.7, x + b, -h); }, c, 0.92, 0.024); if (i % 3 === 0) P.dot(x + b, -h, 0.03, pick(r, [VERMIL, GILT, LAPIS])); }
}
// the arches a scribe ruled over his tables
export function archVellum(P, r, lit) {
  const y = -2.3, R = 2.86; if (lit) { for (let i = 0; i < 9; i++) { const a = PI + (i + 0.5) / 9 * PI; halo(P, cos(a) * R, y + sin(a) * R, 0.5, '255,214,120', 0.8); } halo(P, 0, y - R - 0.1, 1, '255,226,150', 0.9); return; }
  P.wash((g) => { g.beginPath(); g.arc(0, y, R + 0.44, PI, 0); g.arc(0, y, R - 0.44, 0, PI, true); g.closePath(); }, LAPIS, { ew: 0.09, box: [y - R, y], light: 0.2 }); for (const q of [0.42, -0.42]) P.stroke((g) => { g.beginPath(); g.arc(0, y, R + q, PI, 0); }, GILT, 1, 0.07);
  plait(P, round(0, y, R, PI, TAU), 22, 0.2, 0.12, GILT, VERMIL, [34, 44, 92]);
  for (const s of [-1, 1]) { const x = s * R; P.wash(poly([[x - 0.42, -0.24], [x - 0.42, y + 0.1], [x + 0.42, y + 0.1], [x + 0.42, -0.24]]), VERD, { ew: 0.08, box: [y, 0] }); plait(P, straight(x, -0.3, x, y + 0.12), 7, 0.19, 0.11, VELLUM, GILT, [24, 66, 62]); for (const [a, c, w] of [[y - 0.02, GILT, 0.6], [y + 0.16, VERMIL, 0.54], [-0.26, VERMIL, 0.54], [-0.08, GILT, 0.64]]) P.wash(poly([[x - w, a + 0.09], [x - w * 0.9, a - 0.09], [x + w * 0.9, a - 0.09], [x + w, a + 0.09]]), c, { ew: 0.03, lw: 0.018 }); P.wash(circ(s * R, y - 0.06, 0.001), GILT); }
  roundel(P, 0, y - R, 0.66, 1); for (const s of [-1, 1]) { roundel(P, s * R * 0.72, y - R * 0.72, 0.42, s > 0 ? 3 : 2); curled(P, s * 0.7, y - R - 0.36, s * 1.1, y - R - 0.72, s * 1.5, y - R - 0.42, 0.055, VERD, 0.15, s); curled(P, s * 2.5, y - R * 0.72 - 0.2, s * 3.0, y - R * 0.76 - 0.4, s * 3.3, y - R * 0.6, 0.055, VERMIL, 0.15, s); }
  for (let i = 0; i < 64; i++) { const a = PI + (i + 0.5) / 64 * PI; P.dot(cos(a) * (R + 0.55), y + sin(a) * (R + 0.55), 0.03, VERMIL, 0.95); }
}
export function vellumStone(P, r, k) {
  const h = 2.45, c = INKS[k % 3]; P.wash((g) => { g.beginPath(); g.moveTo(-0.5, 0.04); g.lineTo(-0.5, -h + 0.5); g.arc(0, -h + 0.5, 0.5, PI, 0); g.lineTo(0.5, 0.04); g.closePath(); }, c, { box: [-h, 0], ew: 0.1, light: 0.22, lw: 0.026 }); P.stroke((g) => { g.beginPath(); g.moveTo(-0.42, -0.06); g.lineTo(-0.42, -h + 0.5); g.arc(0, -h + 0.5, 0.42, PI, 0); g.lineTo(0.42, -0.06); g.closePath(); }, GILT, 1, 0.05);
  P.wash(circ(0, -h + 0.55, 0.3), VELLUM, { ew: 0.04, lw: 0.02 }); P.stroke(triskele(0, -h + 0.55, 0.24, 0), k % 3 === 1 ? LAPIS : VERMIL, 1, 0.04); plait(P, straight(-0.17, -0.14, -0.17, -h + 1.02), 6, 0.1, 0.066, VELLUM, GILT, tone(c, -0.5)); plait(P, straight(0.19, -0.14, 0.19, -h + 1.02), 6, 0.1, 0.066, GILT, VELLUM, tone(c, -0.5));
}
export function vellumWall(P, r, k) {   // books in a row
  if (k === 1) { P.wash((g) => { g.beginPath(); g.moveTo(-0.44, -0.04); g.lineTo(0.5, -0.04); g.lineTo(0.5, -0.5); g.lineTo(-0.44, -0.5); g.closePath(); }, VELLUM, { ew: 0.06, box: [-0.5, 0], light: 0.2 }); for (const x of [-0.05, 0.12]) line(P, [[x, -0.05], [x, -0.49]], VERMIL, 1, 0.06); for (const x of [-0.48, 0.52]) { P.wash(ell(x, -0.27, 0.11, 0.27), [240, 212, 160], { ew: 0.03, lw: 0.022 }); P.stroke(spiral(x, -0.27, 0.1, 2, 1, 0), [150, 96, 66], 0.95, 0.02); } P.wash(circ(0.03, -0.27, 0.1), VERMIL, { ew: 0.02, lw: 0.018 }); return; }
  [[-0.5, 0.2, 0.52, 0], [-0.28, 0.17, 0.6, 1], [-0.09, 0.22, 0.5, 3], [0.15, 0.18, 0.62, 2], [0.35, 0.2, 0.54, 1]].forEach(([x, w, h, i]) => { const c = INKS[(i + k) % 4]; P.wash(poly([[x, 0.03], [x, -h], [x + w, -h], [x + w, 0.03]]), c, { ew: 0.04, lw: 0.022, box: [-h, 0], light: 0.22 }); for (const q of [0.14, 0.84]) line(P, [[x + 0.015, -h * q], [x + w - 0.015, -h * q]], GILT, 1, 0.034); P.stroke(spiral(x + w / 2, -h * 0.5, w * 0.32, 1.8, 1, 0), VELLUM, 1, 0.022); });
}
export function openbook(P) {   // a book laid open over two pots of ink
  for (const s of [-1, 1]) { P.wash(blob([[s * 0.36, 0.04], [s * 0.34, -0.5], [s * 0.42, -0.9], [s * 0.6, -0.9], [s * 0.68, -0.5], [s * 0.66, 0.04]]), s > 0 ? VERMIL : LAPIS, { box: [-0.9, 0], ew: 0.06, light: 0.22 }); P.stroke(spiral(s * 0.51, -0.36, 0.1, 1.8, s, 0), GILT, 1, 0.026); }
  P.wash(poly([[-0.88, -0.84], [0, -1.62], [0.88, -0.84], [0.76, -0.78], [0, -1.4], [-0.76, -0.78]]), [150, 62, 56], { ew: 0.05, lw: 0.024 }); for (const s of [-1, 1]) { P.wash((g) => { g.beginPath(); g.moveTo(0, -1.72); g.quadraticCurveTo(s * 0.5, -1.62, s * 0.9, -1.0); g.lineTo(s * 0.84, -0.86); g.quadraticCurveTo(s * 0.4, -1.3, 0, -1.42); g.closePath(); }, VELLUM, { ew: 0.05, lw: 0.02, box: [-1.72, -0.8], light: 0.16 }); P.wash(poly([[s * 0.1, -0.82], [s * 0.72, -0.82], [s * 0.06, -1.36]]), VELLUM, { ew: 0.04, lw: 0.014 }); P.wash(circ(s * 0.3, -1.42, 0.11), s > 0 ? LAPIS : VERMIL, { ew: 0.02, lw: 0.014 }); P.stroke(spiral(s * 0.3, -1.42, 0.075, 1.6, s, 0), GILT, 1, 0.02); for (let i = 0; i < 3; i++) line(P, [[s * (0.46 + i * 0.05), -1.42 + i * 0.1], [s * (0.66 + i * 0.05), -1.24 + i * 0.1]], [108, 72, 72], 0.8, 0.022); }
  P.wash(poly([[-0.05, -1.7], [-0.05, -0.7], [0, -0.78], [0.05, -0.7], [0.05, -1.7]]), VERMIL, { ew: 0.02, lw: 0.014 });
}
export function disc(P) { roundel(P, 0, -0.42, 0.42, 1); }
