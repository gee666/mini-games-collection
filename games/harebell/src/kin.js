// What stands in the five worlds beyond the green country: the shore, the snow,
// the amber wood, the deep, and the hollow under the hill. Painted once each,
// like everything in paint.js, in paces, with the foot at the origin.
//
// Every one of these worlds dresses the five things that stand on the paths in
// its own way. They keep the height and the width they have at home, so what
// has to be jumped, ducked under or gone round can still be told at a glance.

import { TAU, rgb, tone, CREAM, GOLD, INK, circ, ell, poly, blob, arch, spiral, triskele } from './paint.js?v=51980154';
import { bough, leaf, crown, shrub } from './flora.js?v=51980154';

const { sin, cos, PI, abs, sqrt, max, min } = Math;
export const pick = (r, list) => list[(r() * list.length) | 0];
export const line = (P, pts, col, a, w) => P.stroke(poly(pts, false), col, a, w);
// a lit double of something: only its lights, with a halo
export const shine = (P, col = '255,226,150', blur = 10) => { P.g.shadowColor = `rgba(${col},.95)`; P.g.shadowBlur = blur; };
export const halo = (P, x, y, R, col, a = 0.7) => { const g = P.g, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(0.35, `rgba(${col},${a * 0.38})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); };
// a line that waves as it goes up, as [x, y] points
export const waver = (x, h, amp, ph, n = 18, lean = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [x + sin(t * 5 + ph) * amp * t + lean * t * t, -h * t]; });
// a band round such a line, thin at the tip
export function frond(P, pts, w0, w1, col, o = {}) {
  const L = [], R = [];
  pts.forEach(([x, y], i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = w0 + (w1 - w0) * (i / (pts.length - 1)); L.push([x - dy / l * w, y + dx / l * w]); R.unshift([x + dy / l * w, y - dx / l * w]); });
  P.wash(poly([...L, ...R]), col, { ew: 0.04, line: 0.4, bloom: 0.6, ...o });
}
// a bough that rolls up at its end
export function curled(P, x0, y0, x1, y1, x2, y2, w, col, R, dir, o) {
  bough(P, x0, y0, x1, y1, x2, y2, w, w * 0.42, col, o);
  const a = Math.atan2(y2 - y1, x2 - x1), cx = x2 - sin(a) * R * dir, cy = y2 + cos(a) * R * dir, t = 1.6;
  P.stroke(spiral(cx, cy, R, t, dir, a - dir * PI / 2 - dir * t * TAU), tone(col, -0.45), 0.5, w * 0.95);
  P.stroke(spiral(cx, cy, R, t, dir, a - dir * PI / 2 - dir * t * TAU), col, 1, w * 0.72);
}
export const megalith = (r, w, h) => blob([[-w / 2, 0.04], [-w * 0.49, -h * 0.5], [-w * 0.41, -h * 0.93], [(r() - 0.5) * 0.2, -h * 1.02], [w * 0.4, -h * 0.9], [w * 0.5, -h * 0.5], [w / 2, 0.04], [0, 0.07]]);

// the face of a mound, seen from the front
export function face(P, h, skin, stone) {
  P.wash(arch(0, 1.14, h, 1), skin, { box: [-h, 0], ew: 0.1, light: 0.2 });
  P.wash(arch(0, 0.94, h - 0.2, 0.7), stone, { box: [-h + 0.2, 0], ew: 0.09, light: 0.2 });
  P.stroke(triskele(0, -h * 0.5, 0.34, -PI / 2), CREAM, 0.75, 0.03);
  P.stroke((g) => { g.beginPath(); g.moveTo(-0.36, -0.16); g.quadraticCurveTo(0, -0.26, 0.36, -0.16); }, CREAM, 0.4, 0.024);
}

// ================================================================= the shore
export function seastack(P, r) {
  const h = 3.4 + r() * 1.7, w = 0.85 + r() * 0.35, col = pick(r, [[142, 134, 150], [160, 140, 136], [122, 134, 152]]), g = P.g;
  const shape = blob([[-w * 1.15, 0.05], [-w * 0.95, -h * 0.2], [-w * 0.7, -h * 0.52], [-w * 0.86, -h * 0.84], [-w * 0.5, -h], [w * 0.3, -h * 1.04], [w * 0.84, -h * 0.9], [w * 0.6, -h * 0.55], [w * 0.9, -h * 0.22], [w * 1.2, 0.05], [0, 0.1]]);
  P.wash(shape, col, { box: [-h, 0], ew: 0.14, light: 0.22 });
  g.save(); shape(g); g.clip();
  for (let y = -0.25; y > -h; y -= 0.24 + r() * 0.12) P.stroke((c) => { c.beginPath(); c.moveTo(-w * 1.3, y); c.bezierCurveTo(-w * 0.4, y - 0.16, w * 0.4, y + 0.12, w * 1.3, y - 0.05); }, tone(col, r() < 0.5 ? 0.4 : -0.4), 0.42, 0.028);
  g.restore();
  P.stroke(spiral(0, -h * 0.5, 0.32, 2.3, r() < 0.5 ? 1 : -1, r() * TAU), CREAM, 0.5, 0.03);
  P.wash(blob([[-w * 0.74, -h * 0.9], [-w * 0.5, -h * 1.08], [w * 0.3, -h * 1.12], [w * 0.86, -h * 0.95], [w * 0.4, -h * 0.9], [0, -h * 0.94], [-w * 0.3, -h * 0.86]]), [134, 168, 104], { ew: 0.05, lw: 0.016 });
  for (let i = 0; i < 9; i++) { const a = r() * 1.4 - 0.7; P.dot(a * w, -h * (0.98 + r() * 0.08), 0.035, i % 3 ? CREAM : [232, 150, 170], 0.95); }
  for (const s of [-1, 1]) P.stroke((c) => { c.beginPath(); c.ellipse(s * w * 0.5, 0.02, w * 0.75, 0.1, 0, PI, TAU); }, CREAM, 0.85, 0.05);
}

// a currach drawn up on the sand
export function currach(P, r) {
  const col = pick(r, [[204, 92, 70], [58, 128, 138], [226, 168, 78]]), d = r() < 0.5 ? -1 : 1, X = (x) => x * d;
  const hull = (g) => { g.beginPath(); g.moveTo(X(-1.25), -0.86); g.quadraticCurveTo(X(-0.9), 0.02, X(0.1), 0.02); g.quadraticCurveTo(X(1.0), 0.02, X(1.42), -1.12); g.quadraticCurveTo(X(0.7), -0.6, X(0), -0.58); g.quadraticCurveTo(X(-0.7), -0.58, X(-1.25), -0.86); g.closePath(); };
  P.wash(hull, col, { box: [-0.9, 0], ew: 0.08, light: 0.24 });
  P.stroke((g) => { g.beginPath(); g.moveTo(X(-1.2), -0.72); g.quadraticCurveTo(X(0.1), -0.22, X(1.36), -0.94); }, CREAM, 0.85, 0.05);
  P.stroke(spiral(X(0.62), -0.34, 0.15, 2, d, 0), CREAM, 0.85, 0.028);
  P.stroke(spiral(X(1.32), -1.3, 0.17, 1.7, -d, PI / 2), tone(col, -0.35), 1, 0.07);
  line(P, [[X(-0.9), -0.66], [X(-1.75), 0.04]], [140, 100, 76], 0.95, 0.06);
  P.wash(ell(X(-1.75), 0, 0.2, 0.06, d * -0.6), [170, 124, 90], { ew: 0.02, lw: 0.014 });
}

export function lighthouse(P, r, lit) {
  const h = 5, y = -h - 0.45;
  if (lit) {
    halo(P, 0, y, 2.4, '255,228,150', 0.9);
    const g = P.g;
    for (const s of [-1, 1]) { const gr = g.createLinearGradient(0, 0, s * 3.4, 0); gr.addColorStop(0, 'rgba(255,240,186,.7)'); gr.addColorStop(1, 'rgba(255,240,186,0)'); g.fillStyle = gr; poly([[0, y - 0.1], [s * 3.4, y - 0.62], [s * 3.4, y + 0.72], [0, y + 0.1]])(g); g.fill(); }
    return;
  }
  P.wash(poly([[-0.86, 0.03], [-0.5, -h], [0.5, -h], [0.86, 0.03]]), [246, 236, 214], { box: [-h, 0], ew: 0.12 });
  for (const [a, b] of [[0.18, 0.38], [0.58, 0.78]]) { const w = (t) => 0.86 - 0.36 * t; P.wash(poly([[-w(a), -h * a], [-w(b), -h * b], [w(b), -h * b], [w(a), -h * a]]), [208, 94, 76], { ew: 0.07 }); }
  P.wash(poly([[-0.68, -h + 0.02], [-0.6, -h - 0.14], [0.6, -h - 0.14], [0.68, -h + 0.02]]), [70, 88, 108], { ew: 0.03 });
  P.wash(poly([[-0.34, -h - 0.14], [-0.34, -h - 0.78], [0.34, -h - 0.78], [0.34, -h - 0.14]]), [255, 224, 140], { ew: 0.04, bloom: 0.4 });
  for (const x of [-0.12, 0.12]) line(P, [[x, -h - 0.14], [x, -h - 0.78]], [70, 78, 98], 0.7, 0.03);
  P.wash((g) => { g.beginPath(); g.moveTo(-0.5, -h - 0.76); g.quadraticCurveTo(-0.2, -h - 1.25, 0, -h - 1.35); g.quadraticCurveTo(0.2, -h - 1.25, 0.5, -h - 0.76); g.closePath(); }, [70, 100, 118], { ew: 0.05 });
  P.dot(0, -h - 1.4, 0.06, GOLD);
  P.wash((g) => { g.beginPath(); g.moveTo(-0.22, 0.03); g.lineTo(-0.22, -0.56); g.arc(0, -0.56, 0.22, PI, 0); g.lineTo(0.22, 0.03); g.closePath(); }, [58, 108, 122], { ew: 0.04 });
  for (const y1 of [-2.4, -4.3]) P.wash(circ(0, y1, 0.13), [90, 116, 132], { ew: 0.03 });
  P.stroke(spiral(0, -1.45, 0.24, 2.2, 1, 0), CREAM, 0.75, 0.03);
}

export function marram(P, r) {
  const g = P.g;
  for (let i = 0; i < 26; i++) {
    const x = (r() - 0.5) * 0.7, h = 0.4 + r() * 0.6, b = (x + (r() - 0.35) * 0.5) * 0.9, c = pick(r, [[116, 150, 112], [162, 178, 116], [206, 196, 132], [88, 134, 118]]);
    g.fillStyle = rgb(c, 0.95); g.beginPath(); g.moveTo(x - 0.018, 0.02); g.quadraticCurveTo(x, -h * 0.7, x + b, -h); g.quadraticCurveTo(x + 0.05, -h * 0.55, x + 0.022, 0.02); g.fill();
  }
}

export function thrift(P, r) {
  for (let i = 0; i < 15; i++) leaf(P.g, (r() - 0.5) * 0.46, 0.02, 0.13 + r() * 0.09, (r() - 0.5) * 1.6, rgb(pick(r, [[92, 142, 104], [126, 164, 112]]), 0.95));
  for (let i = 0; i < 8; i++) {
    const x = (r() - 0.5) * 0.5, h = 0.2 + r() * 0.26, b = x * 0.5, c = pick(r, [[236, 140, 164], [246, 178, 186], [220, 112, 148]]);
    line(P, [[x, 0], [x + b, -h]], [104, 142, 100], 0.9, 0.018);
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; P.dot(x + b + cos(a) * 0.042, -h + sin(a) * 0.034, 0.032, tone(c, (k % 3) * 0.2), 0.95); }
  }
}

export function shells(P, r, k) {
  const col = pick(r, [[246, 206, 178], [238, 178, 160], [226, 206, 224]]);
  if (k === 2) {     // a starfish
    P.wash((g) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, q = 0.1 + 0.15 * (0.5 + 0.5 * cos(a * 5 + 0.4)) ** 1.6; g.lineTo(cos(a) * q * 1.15, -0.13 + sin(a) * q * 0.75); } g.closePath(); }, [232, 124, 86], { ew: 0.03, lw: 0.014 });
    for (let i = 0; i < 5; i++) for (let j = 1; j < 4; j++) { const a = i / 5 * TAU - 0.08; P.dot(cos(a) * j * 0.055, -0.13 + sin(a) * j * 0.036, 0.012, CREAM, 0.95); }
    return;
  }
  const R = 0.19 + r() * 0.06;
  P.wash(blob([[-R * 1.1, -R * 0.4], [-R * 0.9, -R * 1.7], [0, -R * 2.1], [R, -R * 1.5], [R * 1.7, -R * 0.2], [R * 0.6, 0.02], [-R * 0.6, 0.02]]), col, { ew: 0.04, lw: 0.016, box: [-R * 2, 0] });
  P.stroke(spiral(-R * 0.08, -R * 1.02, R * 0.85, 2.4, 1, 0.3), tone(col, -0.5), 0.75, 0.02);
}

export function seal(P, r) {
  const col = pick(r, [[122, 128, 150], [168, 158, 158], [96, 112, 138]]), d = r() < 0.5 ? -1 : 1, X = (x) => x * d;
  P.wash(blob([[X(-0.98), -0.06], [X(-1.12), -0.34], [X(-0.84), -0.2]]), tone(col, -0.15), { ew: 0.03, lw: 0.016 });
  P.wash(blob([[X(-0.9), 0.03], [X(-0.86), -0.22], [X(-0.2), -0.56], [X(0.34), -0.62], [X(0.44), -0.98], [X(0.74), -1.1], [X(0.96), -0.86], [X(0.86), -0.5], [X(0.74), 0.03]]), col, { box: [-1.1, 0], ew: 0.08, light: 0.26 });
  P.wash(blob([[X(0.8), -0.04], [X(0.84), -0.5], [X(0.62), -0.52], [X(0.4), -0.05]]), tone(col, 0.42), { ew: 0.03, line: 0, alpha: 0.8 });
  P.wash(ell(X(0.3), -0.03, 0.3, 0.07, d * 0.1), tone(col, -0.2), { ew: 0.02, lw: 0.014 });
  P.dot(X(0.78), -0.92, 0.036, INK); P.dot(X(0.77), -0.932, 0.012, CREAM); P.dot(X(0.95), -0.86, 0.035, INK);
  for (const k of [-0.04, 0.02, 0.08]) line(P, [[X(0.92), -0.8], [X(1.12), -0.8 + k]], CREAM, 0.7, 0.012);
  P.stroke(spiral(X(-0.12), -0.26, 0.18, 2, d, 0), CREAM, 0.6, 0.026);
  for (let i = 0; i < 9; i++) P.dot(X(-0.6 + r() * 1), -0.16 - r() * 0.24, 0.022, tone(col, -0.4), 0.5);
}

export function gull(P, r) {
  const d = r() < 0.5 ? -1 : 1, X = (x) => x * d;
  for (const x of [-0.02, 0.09]) line(P, [[X(x), -0.2], [X(x + 0.01), 0]], [230, 150, 80], 0.95, 0.024);
  P.wash(blob([[X(-0.44), -0.24], [X(-0.1), -0.18], [X(0.2), -0.24], [X(0.24), -0.46], [X(0.22), -0.62], [X(0.36), -0.68], [X(0.38), -0.56], [X(0.3), -0.3], [X(0), -0.14]]), [252, 246, 232], { ew: 0.03, lw: 0.016 });
  P.wash(ell(X(0.27), -0.6, 0.1, 0.09), [252, 246, 232], { ew: 0.02, lw: 0.014 });
  P.wash(blob([[X(0.12), -0.42], [X(-0.1), -0.42], [X(-0.52), -0.26], [X(-0.12), -0.24], [X(0.14), -0.28]]), [150, 164, 180], { ew: 0.03, lw: 0.014 });
  P.stroke(spiral(X(0.02), -0.34, 0.07, 1.5, d, 0), CREAM, 0.8, 0.018);
  P.wash(poly([[X(0.35), -0.62], [X(0.5), -0.57], [X(0.35), -0.55]]), [238, 170, 80], { ew: 0.01, lw: 0.01 }); P.dot(X(0.3), -0.62, 0.016, INK);
}

// nets hung up to dry, with glass floats that hold the light
export function nets(P, r, lit) {
  const at = (x) => -1.5 + 0.5 * (1 - (x / 1.05) ** 2), cols = [[104, 184, 176], [238, 178, 96], [214, 118, 98]];
  const floats = [[-0.7, 0], [-0.25, 1], [0.2, 2], [0.66, 0]];
  if (lit) { for (const [x, k] of floats) halo(P, x, at(x) + 0.12, 0.55, ['150,240,226', '255,214,140', '255,170,140'][k], 0.85); return; }
  for (const s of [-1, 1]) { line(P, [[s * 1.05, 0.03], [s * 1.0, -1.72]], [128, 96, 80], 0.95, 0.075); P.stroke(spiral(s * 1.0, -1.78, 0.08, 1.4, s, 0), [128, 96, 80], 0.95, 0.03); }
  for (let i = 0; i <= 12; i++) { const x = -1 + i / 6; for (const k of [-1, 1]) line(P, [[x, at(x)], [x + k * 0.26, min(-0.12, at(x) + 0.8)]], [92, 122, 130], 0.6, 0.017); }
  line(P, Array.from({ length: 13 }, (_, i) => [-1 + i / 6, at(-1 + i / 6)]), [92, 104, 118], 0.95, 0.035);
  for (const [x, k] of floats) { P.wash(circ(x, at(x) + 0.12, 0.13), cols[k], { ew: 0.03, lw: 0.016 }); P.stroke(spiral(x, at(x) + 0.12, 0.09, 1.5, 1, 0), CREAM, 0.85, 0.018); }
}

export function driftwood(P, r) {
  const col = [196, 178, 158], d = r() < 0.5 ? -1 : 1;
  curled(P, -0.9 * d, -0.06, 0, -0.34, 0.6 * d, -0.5, 0.11, col, 0.16, -d);
  curled(P, -0.2 * d, -0.2, -0.1 * d, -0.6, -0.36 * d, -0.76, 0.06, tone(col, 0.1), 0.1, -d);
  bough(P, 0.2 * d, -0.26, 0.5 * d, -0.1, 0.8 * d, 0.02, 0.06, 0.03, tone(col, -0.12));
}

// two jawbones of a whale, set up long ago
export function archShore(P, r, lit) {
  const bone = [244, 232, 206], cols = [[104, 184, 176], [238, 178, 96], [214, 118, 98]];
  const cord = (x) => -3.55 + 0.75 * (1 - (x / 1.9) ** 2), n = 7;
  if (lit) { for (let i = 0; i < n; i++) { const x = -1.65 + i * 0.55; halo(P, x, cord(x) + 0.26, 0.6, ['150,240,226', '255,214,140', '255,170,140'][i % 3], 0.85); } return; }
  for (const s of [-1, 1]) {
    bough(P, s * 2.7, 0.05, s * 3.7, -3.1, s * 0.12, -4.75, 0.34, 0.13, bone, { box: [-4.7, 0], light: 0.2 });
    for (let i = 0; i < 5; i++) { const t = 0.16 + i * 0.15, a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t; P.stroke(spiral(s * (a * 2.7 + b * 3.7 + c * 0.12), a * 0.05 - b * 3.1 - c * 4.75, 0.17 - i * 0.012, 2, i % 2 ? s : -s, i), [150, 116, 96], 0.75, 0.032); }
    for (let i = 0; i < 6; i++) P.wash(ell(s * (2.3 + r() * 0.9), -0.05 - r() * 0.1, 0.2 + r() * 0.12, 0.15, 0), pick(r, [[142, 134, 150], [168, 152, 146]]), { ew: 0.04, lw: 0.016 });
  }
  P.wash(circ(0, -4.74, 0.26), bone, { ew: 0.06 }); P.stroke(triskele(0, -4.74, 0.2, 0), [150, 116, 96], 0.8, 0.03);
  line(P, Array.from({ length: 21 }, (_, i) => [-2 + i * 0.2, cord(-2 + i * 0.2)]), [98, 104, 116], 0.9, 0.04);
  for (let i = 0; i < n; i++) { const x = -1.65 + i * 0.55, y = cord(x); line(P, [[x, y], [x, y + 0.14]], [98, 104, 116], 0.9, 0.022); P.wash(circ(x, y + 0.28, 0.16), cols[i % 3], { ew: 0.03, lw: 0.018 }); P.stroke(spiral(x, y + 0.28, 0.11, 1.7, 1, 0), CREAM, 0.9, 0.022); }
}

// ================================================================== the snow
const SNOW = [244, 248, 252], ICE = [158, 200, 226];
const cap = (P, pts, a = 1) => P.wash(blob(pts), SNOW, { ew: 0.04, lw: 0.014, line: 0.35, alpha: a, bloom: 0.5 });
const icicles = (P, r, x0, x1, y, n, len) => { for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / n, l = len * (0.45 + r() * 0.65); P.wash(poly([[x - 0.045, y], [x + 0.045, y], [x + 0.005, y + l]]), [206, 232, 244], { ew: 0.02, lw: 0.01, bloom: 0.3 }); } };

export function snowfir(P, r) {
  const h = 3.6 + r() * 1.9, n = 5, col = pick(r, [[62, 112, 122], [78, 124, 118], [70, 104, 132]]);
  bough(P, 0, 0.03, 0, -0.5, 0, -1, 0.11, 0.09);
  for (let i = 0; i < n; i++) {
    const y0 = -0.45 - (h - 0.9) * (i / n), hh = ((h - 0.4) / n) * 1.75, w = 1.12 * (1 - i / (n + 0.7)), k = 5;
    const hem = (g, drop, inset) => { for (let j = 0; j < k; j++) { const q = w * inset, a = q - (2 * q * (j + 0.5)) / k, b = q - (2 * q * (j + 1)) / k; g.quadraticCurveTo(a, y0 + drop + 0.24, b, y0 + drop + 0.02 - 0.05 * sin(((j + 1) / k) * PI)); } };
    P.wash((g) => { g.beginPath(); g.moveTo(0, y0 - hh); g.quadraticCurveTo(w * 0.32, y0 - hh * 0.45, w, y0); hem(g, 0, 1); g.quadraticCurveTo(-w * 0.32, y0 - hh * 0.45, 0, y0 - hh); g.closePath(); }, tone(col, -0.08 + i * 0.05), { box: [y0 - hh, y0 + 0.1], ew: 0.07 });
    // the snow lies on each bough and hangs over a little
    P.wash((g) => { g.beginPath(); g.moveTo(0, y0 - hh - 0.04); g.quadraticCurveTo(w * 0.34, y0 - hh * 0.5, w * 0.94, y0 - 0.12); hem(g, -hh * 0.3, 0.94); g.quadraticCurveTo(-w * 0.34, y0 - hh * 0.5, 0, y0 - hh - 0.04); g.closePath(); }, SNOW, { ew: 0.05, line: 0.25, bloom: 0.6, alpha: 0.95 });
    if (i < 3) P.stroke(spiral((r() - 0.5) * w * 0.5, y0 - hh * 0.3, 0.13 * (1 - i * 0.18), 1.7, i % 2 ? 1 : -1, r() * TAU), [150, 184, 212], 0.7, 0.022);
  }
}

// a bare tree whose twigs have all rolled themselves up against the cold
export function curltree(P, r) {
  const col = [120, 122, 150], h = 2.5 + r() * 0.6;
  bough(P, 0, 0.04, 0.1, -h * 0.5, 0, -h, 0.2, 0.1, col);
  const arms = [[-1, 0.62, 1.15, 0.9], [1, 0.7, 1.2, 1.05], [-1, 0.9, 0.7, 1.5], [1, 0.95, 0.66, 1.65], [-1, 0.5, 1.45, 0.35], [1, 0.52, 1.5, 0.4]];
  for (const [s, t, dx, dy] of arms) { const x = s * dx * (0.85 + r() * 0.25), y = -h * t - dy; curled(P, 0, -h * t, s * abs(x) * 0.72, -h * t - 0.1, x, y, 0.07, tone(col, r() * 0.2), 0.27 + r() * 0.1, s); }
  curled(P, 0, -h * 0.9, 0.05, -h - 0.7, -0.1, -h - 1.2, 0.07, col, 0.3, 1);
  for (let i = 0; i < 26; i++) { const a = -PI * r(), d = 0.7 + r() * 1.3; P.dot(cos(a) * d, -h - 0.35 + sin(a) * d * 0.95, 0.035 + r() * 0.04, SNOW, 0.95); }
  cap(P, [[-0.4, 0.04], [-0.3, -0.16], [0.1, -0.22], [0.42, -0.1], [0.5, 0.05], [0, 0.08]]);
}

export function drift(P, r) {
  const w = 1.6 + r() * 0.7, h = 0.5 + r() * 0.3;
  P.wash(arch(0, w, h, 0.5), [226, 236, 246], { box: [-h, 0], ew: 0.07, lw: 0.016, line: 0.35, light: 0.2 });
  P.wash(arch(w * 0.36, w * 0.5, h * 0.6, 0.5), SNOW, { box: [-h * 0.6, 0], ew: 0.05, lw: 0.014, line: 0.3 });
  P.stroke(spiral(-w * 0.12, -h * 0.45, h * 0.36, 2.1, 1, r() * TAU), [140, 176, 208], 0.75, 0.026);
}

export function snowman(P, r) {
  const d = r() < 0.5 ? -1 : 1;
  P.wash(circ(0, -0.42, 0.46), SNOW, { box: [-0.9, 0], ew: 0.07, lw: 0.018, light: 0.2 });
  P.wash(circ(0, -1.1, 0.32), SNOW, { box: [-1.4, -0.8], ew: 0.05, lw: 0.018, light: 0.2 });
  P.stroke(spiral(0, -0.4, 0.26, 2.2, d, 0), [140, 176, 208], 0.7, 0.026);
  P.wash(blob([[-0.34, -0.86], [0, -0.74], [0.34, -0.86], [0.28, -0.74], [0, -0.64], [-0.3, -0.74]]), [212, 92, 74], { ew: 0.03, lw: 0.016 });
  P.wash(poly([[d * 0.2, -0.76], [d * 0.36, -0.36], [d * 0.18, -0.34], [d * 0.08, -0.7]]), [226, 112, 84], { ew: 0.03, lw: 0.014 });
  for (const x of [-0.11, 0.11]) P.dot(x, -1.16, 0.03, INK);
  P.wash(poly([[0, -1.1], [d * 0.27, -1.03], [0, -1.02]]), [238, 156, 76], { ew: 0.01, lw: 0.01 });
  for (const s of [-1, 1]) curled(P, s * 0.4, -0.62, s * 0.6, -0.74, s * 0.72, -0.96, 0.024, [116, 92, 92], 0.06, s);
  P.wash((g) => { g.beginPath(); g.moveTo(-0.3, -1.32); g.quadraticCurveTo(-0.1, -1.78, d * 0.26, -1.74); g.quadraticCurveTo(0.24, -1.5, 0.3, -1.32); g.closePath(); }, [64, 120, 138], { ew: 0.03, lw: 0.016 }); P.dot(d * 0.28, -1.72, 0.07, CREAM);
}

// a little house of snowballs with a light in it
export function icelantern(P, r, lit) {
  if (lit) { halo(P, 0, -0.34, 1.25, '255,206,120', 0.95); return; }
  P.dot(0, -0.3, 0.26, [255, 214, 128], 0.95);
  for (const [n, y, R] of [[5, -0.1, 0.42], [4, -0.32, 0.31], [3, -0.53, 0.19], [1, -0.72, 0]]) for (let i = 0; i < n; i++) { const x = n > 1 ? (i / (n - 1) - 0.5) * 2 * R : 0; P.wash(circ(x, y, 0.125), i % 2 ? [234, 240, 248] : [255, 240, 208], { ew: 0.03, lw: 0.014, line: 0.4, bloom: 0.4 }); }
}

export function snowdrop(P, r) {
  for (let i = 0; i < 5; i++) {
    const x = (r() - 0.5) * 0.44, h = 0.26 + r() * 0.24, s = r() < 0.5 ? -1 : 1, tx = x + s * 0.1;
    leaf(P.g, x, 0.02, 0.3, s * -0.35, rgb([96, 150, 128], 0.95));
    P.stroke((g) => { g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x, -h - 0.1, tx, -h); }, [96, 146, 122], 0.95, 0.022);
    for (const k of [-0.5, 0, 0.5]) leaf(P.g, tx, -h, 0.15, PI + k, rgb(k ? [232, 240, 250] : [255, 255, 255], 1));
    P.stroke(ell(tx, -h + 0.07, 0.06, 0.075), [120, 146, 178], 0.6, 0.012); P.dot(tx, -h + 0.13, 0.014, [120, 176, 110]);
  }
}

export function frostgrass(P, r) {
  const g = P.g;
  for (let i = 0; i < 20; i++) { const x = (r() - 0.5) * 1.1, h = (0.12 + 0.34 * r()) * (1 - 0.8 * abs(x)), b = (r() - 0.5) * 0.3; g.strokeStyle = rgb(pick(r, [[168, 196, 214], [222, 236, 244], [138, 168, 178]]), 0.9); g.lineWidth = 0.022; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 0.02); g.quadraticCurveTo(x, -h * 0.7, x + b, -h); g.stroke(); if (i % 3 === 0) P.dot(x + b, -h, 0.026, SNOW, 1); }
}

// two great antlers of ice
export function archSnow(P, r, lit) {
  const cut = (c, a) => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const t = 0.14 + i * 0.17, A = (1 - t) ** 2, B = 2 * t * (1 - t), C = t * t; P.stroke(spiral(s * (A * 2.75 + B * 3.5 + C * 0.3), -B * 3.2 - C * 4.5, 0.17, 2, i % 2 ? s : -s, i), c, a, 0.032); } P.stroke(triskele(0, -4.5, 0.3, -PI / 2), c, a, 0.034); };
  if (lit) { shine(P, '176,226,255', 14); cut([226, 246, 255], 1); return; }
  for (const s of [-1, 1]) {
    for (const [t, dx, dy, w] of [[0.3, 0.75, -0.75, 0.1], [0.52, 0.8, -0.95, 0.09], [0.72, 0.42, -0.95, 0.08]]) { const A = (1 - t) ** 2, B = 2 * t * (1 - t), C = t * t, x = s * (A * 2.75 + B * 3.5 + C * 0.3), y = -B * 3.2 - C * 4.5; curled(P, x, y, x + s * dx, y - 0.1, x + s * dx, y + dy, w, tone(ICE, 0.25), 0.15, -s); }
    bough(P, s * 2.75, 0.05, s * 3.5, -3.2, s * 0.2, -4.5, 0.36, 0.17, ICE, { box: [-4.6, 0], light: 0.3 });
    P.wash(arch(s * 2.75, 1.7, 0.55, 0.5), SNOW, { box: [-0.5, 0], ew: 0.06, lw: 0.016, line: 0.4 });
    for (let i = 0; i < 4; i++) { const t = 0.55 + i * 0.12, A = (1 - t) ** 2, B = 2 * t * (1 - t), C = t * t, x = s * (A * 2.75 + B * 3.5 + C * 0.3), y = -B * 3.2 - C * 4.5; icicles(P, r, x - 0.2, x + 0.2, y + 0.16, 3, 0.55); }
  }
  P.wash(circ(0, -4.5, 0.42), tone(ICE, 0.2), { ew: 0.07, box: [-4.9, -4.1] });
  cap(P, [[-0.5, -4.7], [-0.3, -5.0], [0.3, -5.0], [0.5, -4.7], [0, -4.78]]);
  cut([250, 253, 255], 0.9);
}

export function snowStone(P, r, lit) {
  const h = 2.45, cut = (c, a) => { P.stroke(spiral(0, -h * 0.6, 0.3, 2.5, 1, 0.4), c, a, 0.034); P.stroke(circ(0, -h * 0.6, 0.38), c, a, 0.02); P.stroke(spiral(0, -h * 0.28, 0.16, 1.8, -1, 0), c, a, 0.026); };
  if (lit) { shine(P, '176,226,255'); cut([226, 246, 255], 0.95); return; }
  P.wash(megalith(r, 1.02, h), [82, 126, 172], { box: [-h, 0], ew: 0.12, light: 0.24 });
  cap(P, [[-0.5, -h * 0.86], [-0.48, -h * 1.02], [0, -h * 1.12], [0.48, -h * 1.0], [0.5, -h * 0.84], [0.28, -h * 0.9], [0.04, -h * 0.84], [-0.24, -h * 0.92]]);
  cap(P, [[-0.64, 0.05], [-0.4, -0.22], [0, -0.12], [0.44, -0.26], [0.66, 0.05], [0, 0.08]]);
  cut([236, 248, 255], 0.85);
}

export function snowWall(P, r, k) {
  if (k === 1) {     // a log under snow
    P.wash((g) => { g.beginPath(); g.moveTo(-0.4, -0.04); g.lineTo(0.54, -0.02); g.quadraticCurveTo(0.64, -0.26, 0.54, -0.5); g.lineTo(-0.4, -0.52); g.closePath(); }, [122, 88, 84], { box: [-0.5, 0], ew: 0.06 });
    P.wash(ell(-0.36, -0.28, 0.2, 0.26), [232, 210, 176], { ew: 0.04, lw: 0.022 }); P.stroke(spiral(-0.36, -0.28, 0.16, 2.3, 1, 0), [150, 112, 94], 0.8, 0.024);
    cap(P, [[-0.56, -0.42], [-0.4, -0.62], [0, -0.66], [0.4, -0.64], [0.64, -0.44], [0.4, -0.4], [0.1, -0.46], [-0.2, -0.4]]); return;
  }
  for (const [x, y] of [[-0.4, -0.13], [-0.13, -0.13], [0.14, -0.13], [0.41, -0.13], [-0.27, -0.37], [0, -0.37], [0.27, -0.37]]) P.wash(poly([[x - 0.135, y + 0.13], [x - 0.13, y - 0.11], [x + 0.13, y - 0.11], [x + 0.135, y + 0.13]]), tone([146, 186, 220], r() * 0.3), { ew: 0.04, lw: 0.02, box: [y - 0.12, y + 0.12], light: 0.24 });
  cap(P, [[-0.6, -0.4], [-0.44, -0.58], [-0.1, -0.64], [0.3, -0.62], [0.6, -0.42], [0.3, -0.45], [0, -0.42], [-0.3, -0.46]]);
}

// one table of stone does for three worlds; what lies on it changes
export function table(P, r, col, over, carve = CREAM, lit = false) {
  const cut = (c, a) => { P.stroke(circ(0, -1.22, 0.114), c, a, 0.025); P.stroke(spiral(-0.4, -1.22, 0.2, 2.4, 1, 0), c, a * 0.9, 0.026); P.stroke(spiral(0.4, -1.22, 0.2, 2.4, -1, PI), c, a * 0.9, 0.026); };
  if (lit) { shine(P, '190,150,255'); cut([236, 220, 255], 1); return; }
  for (const s of [-1, 1]) P.wash(blob([[s * 0.36, 0.04], [s * 0.37, -0.5], [s * 0.4, -0.86], [s * 0.62, -0.86], [s * 0.64, -0.4], [s * 0.6, 0.04], [s * 0.48, 0.07]]), tone(col, -0.25), { box: [-0.86, 0], ew: 0.06 });
  P.wash(blob([[-0.8, -0.98], [-0.74, -1.42], [-0.32, -1.68], [0.3, -1.72], [0.74, -1.5], [0.8, -1.04], [0.42, -0.8], [-0.42, -0.78]]), col, { box: [-1.72, -0.78], ew: 0.08, light: 0.2 });
  over(P, r); cut(carve, 0.72); if (carve === CREAM) P.dot(0, -1.22, 0.052, GOLD);
}
export const snowTop = (P, r) => { cap(P, [[-0.82, -1.3], [-0.6, -1.66], [0, -1.84], [0.6, -1.7], [0.84, -1.32], [0.5, -1.46], [0.2, -1.42], [-0.1, -1.5], [-0.46, -1.42]]); icicles(P, r, -0.72, -0.4, -0.88, 3, 0.2); icicles(P, r, 0.4, 0.72, -0.88, 3, 0.2); };
export const ivyTop = (P, r) => { for (let i = 0; i < 74; i++) { const u = r() * 2 - 1, y = -1.62 + u * u * 0.3 + r() * 0.2 - 0.06; leaf(P.g, u * 0.78, y, 0.13 + r() * 0.07, PI + (r() - 0.5) * 2.4, rgb(pick(r, REDS), 0.97)); } for (const x of [-0.66, 0.7]) for (let k = 0; k < 9; k++) leaf(P.g, x + (r() - 0.5) * 0.1, -1.32 + k * 0.1, 0.13, PI + (k % 2 ? 0.7 : -0.7), rgb(pick(r, REDS), 0.97)); };

export function snowball(P) {
  const y = -0.42, R = 0.43;
  P.wash(circ(0, y, R), [236, 243, 250], { box: [y - R, y + R], ew: 0.08, light: 0.2, lw: 0.03, lineCol: [92, 128, 172], line: 0.8 });
  P.stroke(spiral(0, y, R * 0.84, 3.2, 1, 0), [116, 160, 204], 0.9, 0.036);
  for (let i = 0; i < 9; i++) { const a = i * 0.7; P.dot(cos(a) * R * 0.98, y + sin(a) * R * 0.98, 0.05, SNOW, 1); }
}

// ================================================================ amber wood
export const REDS = [[204, 78, 58], [226, 130, 58], [178, 58, 62], [238, 180, 84]];

export function pumpkin(P, x, R, col = [230, 128, 52], g = P.g) {
  const y = -R * 0.82;
  for (const k of [0, 1, -1, 2, -2].reverse()) P.wash(ell(x + k * R * 0.42, y, R * (0.62 - abs(k) * 0.07), R * (0.84 - abs(k) * 0.05)), tone(col, k * -0.05 + 0.05), { box: [y - R * 0.8, y + R * 0.8], ew: R * 0.12, lw: R * 0.045, bloom: 0.5, light: 0.22 });
  P.stroke((c) => { c.beginPath(); c.moveTo(x, y - R * 0.76); c.quadraticCurveTo(x + R * 0.02, y - R * 1.1, x + R * 0.26, y - R * 1.16); }, [104, 122, 74], 1, R * 0.17);
  P.stroke(spiral(x + R * 0.62, y - R * 0.94, R * 0.2, 1.7, 1, PI), [112, 142, 84], 0.95, R * 0.05);
}
export const pumpkins = (P, r) => { pumpkin(P, -0.42, 0.34, [236, 150, 70]); pumpkin(P, 0.44, 0.28, [214, 104, 52]); pumpkin(P, 0.04, 0.42); };

// the same three, small enough to lie on one path
export const pumpkinRow = (P) => { pumpkin(P, -0.36, 0.24, [236, 150, 70]); pumpkin(P, 0.37, 0.23, [214, 104, 52]); pumpkin(P, 0, 0.33); };

export function leafpile(P, r) {
  const w = 1.5;
  P.wash(arch(0, w, 0.5, 0.45), [196, 106, 58], { box: [-0.5, 0], ew: 0.07 });
  for (let i = 0; i < 90; i++) { const a = -r() * PI, d = sqrt(r()); leaf(P.g, cos(a) * d * w * 0.5, sin(a) * d * 0.46, 0.17, r() * TAU, rgb(pick(r, REDS), 0.95)); }
  P.stroke(spiral(0, -0.22, 0.17, 2, 1, 0), CREAM, 0.55, 0.026);
}

// fallen leaves, some still turning on their tips
export function fallen(P, r) {
  for (let i = 0; i < 11; i++) { const x = (r() - 0.5) * 0.9, y = -r() * 0.12, c = pick(r, REDS), a = (r() - 0.5) * 3; for (const k of [-0.7, 0, 0.7]) leaf(P.g, x, y, 0.13, a + k, rgb(tone(c, abs(k) * 0.2), 0.97)); line(P, [[x, y], [x - sin(a) * 0.07, y + cos(a) * 0.07]], [120, 72, 56], 0.8, 0.014); }
}
export function drygrass(P, r) {
  const g = P.g;
  for (let i = 0; i < 34; i++) { const x = (r() - 0.5) * 1.5, h = (0.12 + 0.44 * r()) * (1 - 0.7 * abs(x)), b = (r() - 0.5) * 0.4; g.fillStyle = rgb(pick(r, [[186, 140, 70], [226, 188, 108], [156, 122, 72], [204, 108, 62]]), 0.92); g.beginPath(); g.moveTo(x - 0.022, 0.02); g.quadraticCurveTo(x, -h * 0.7, x + b, -h); g.quadraticCurveTo(x + 0.03, -h * 0.5, x + 0.024, 0.02); g.fill(); if (i % 5 === 0) P.dot(x + b, -h, 0.022, [250, 226, 170], 0.95); }
}

// a fox asleep, wound up like a spiral
export function fox(P, r) {
  const d = r() < 0.5 ? -1 : 1, X = (x) => x * d, col = [218, 112, 62];
  P.wash(ell(0, -0.32, 0.66, 0.34), col, { box: [-0.66, 0], ew: 0.07, light: 0.24 });
  P.stroke(spiral(X(-0.1), -0.36, 0.24, 1.8, d, 0), CREAM, 0.6, 0.026);
  P.wash((g) => { g.beginPath(); g.moveTo(X(-0.64), -0.24); g.quadraticCurveTo(X(-0.5), 0.06, X(0.1), 0.04); g.quadraticCurveTo(X(0.5), 0.03, X(0.56), -0.12); g.quadraticCurveTo(X(0.1), -0.2, X(-0.2), -0.18); g.quadraticCurveTo(X(-0.44), -0.18, X(-0.64), -0.24); g.closePath(); }, tone(col, 0.12), { ew: 0.05, lw: 0.018 });
  P.wash(blob([[X(0.3), -0.02], [X(0.62), -0.02], [X(0.62), -0.15], [X(0.4), -0.17]]), CREAM, { ew: 0.02, lw: 0.012 });
  for (const x of [0.26, 0.52]) P.wash(poly([[X(x - 0.09), -0.42], [X(x + 0.01), -0.7], [X(x + 0.1), -0.4]]), tone(col, -0.12), { ew: 0.03, lw: 0.016 });
  P.wash(blob([[X(0.12), -0.34], [X(0.3), -0.5], [X(0.6), -0.46], [X(0.74), -0.3], [X(0.62), -0.16], [X(0.36), -0.14]]), col, { ew: 0.04, lw: 0.018 });
  P.wash(blob([[X(0.42), -0.16], [X(0.6), -0.3], [X(0.76), -0.28], [X(0.62), -0.14]]), CREAM, { ew: 0.02, line: 0 });
  P.stroke((g) => { g.beginPath(); g.arc(X(0.44), -0.33, 0.055, 0.2, PI - 0.2); }, INK, 0.9, 0.02); P.dot(X(0.74), -0.28, 0.03, INK);
}

export function hedgehog(P, r) {
  const d = r() < 0.5 ? -1 : 1, X = (x) => x * d;
  P.wash(blob([[X(0.08), -0.02], [X(0.1), -0.28], [X(0.3), -0.24], [X(0.44), -0.1], [X(0.32), 0]]), [232, 198, 158], { ew: 0.03, lw: 0.016 });
  P.wash(arch(X(-0.08), 0.62, 0.42, 0.5), [126, 88, 74], { box: [-0.42, 0], ew: 0.05 });
  for (let i = 0; i < 40; i++) { const a = -r() * PI, q = sqrt(r()), x = -0.08 + cos(a) * q * 0.29, y = sin(a) * q * 0.38; line(P, [[X(x), y], [X(x - 0.06), y - 0.07]], pick(r, [[236, 206, 160], [84, 58, 60]]), 0.9, 0.016); }
  leaf(P.g, X(-0.1), -0.36, 0.17, 0.8 * d, rgb(REDS[0])); leaf(P.g, X(-0.2), -0.3, 0.15, -0.5 * d, rgb(REDS[3]));
  P.dot(X(0.29), -0.17, 0.02, INK); P.dot(X(0.44), -0.1, 0.028, INK);
}

export function sheaf(P, r) {
  const g = P.g;
  for (let i = 0; i < 46; i++) { const u = r() * 2 - 1, h = 1.2 + r() * 0.3, c = pick(r, [[232, 188, 98], [208, 154, 76], [250, 220, 144]]); g.strokeStyle = rgb(c, 0.95); g.lineWidth = 0.034; g.lineCap = 'round'; g.beginPath(); g.moveTo(u * 0.46, 0.02); g.quadraticCurveTo(u * 0.1, -0.62, u * 0.62, -h); g.stroke(); if (i % 2) for (let k = 0; k < 4; k++) leaf(g, u * (0.62 - k * 0.03), -h + k * 0.06, 0.09, (k % 2 ? 0.6 : -0.6) + u, rgb(tone(c, 0.2), 0.95)); }
  P.wash(blob([[-0.26, -0.56], [0, -0.5], [0.26, -0.56], [0.25, -0.7], [0, -0.65], [-0.25, -0.7]]), [198, 84, 62], { ew: 0.03, lw: 0.016 });
  P.stroke(spiral(0.06, -0.6, 0.07, 1.5, 1, 0), CREAM, 0.9, 0.018);
}

export function scarecrow(P, r) {
  line(P, [[0, 0.03], [0, -1.5]], [122, 86, 66], 0.95, 0.08); line(P, [[-0.86, -1.42], [0.86, -1.5]], [122, 86, 66], 0.95, 0.065);
  P.wash(poly([[-0.84, -1.3], [-0.8, -1.56], [0.8, -1.64], [0.84, -1.38], [0.34, -1.26], [0.46, -0.5], [0.16, -0.58], [0, -0.46], [-0.2, -0.58], [-0.46, -0.48], [-0.34, -1.24]]), [66, 118, 126], { ew: 0.07, box: [-1.6, -0.5] });
  P.wash(poly([[-0.2, -0.84], [0, -0.82], [0, -0.62], [-0.2, -0.64]]), [226, 170, 86], { ew: 0.02, lw: 0.014 });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) line(P, [[s * 0.82, -1.46], [s * (1.02 + r() * 0.08), -1.6 + i * 0.07]], [232, 190, 104], 0.95, 0.024);
  P.wash(circ(0, -1.86, 0.25), [238, 206, 146], { ew: 0.05 }); for (const x of [-0.08, 0.1]) P.dot(x, -1.9, 0.026, INK);
  P.stroke((g) => { g.beginPath(); g.arc(0.01, -1.85, 0.11, 0.4, PI - 0.4); }, INK, 0.8, 0.02);
  P.wash(blob([[-0.44, -1.98], [-0.2, -2.1], [-0.12, -2.4], [0.18, -2.42], [0.22, -2.1], [0.46, -2.0], [0, -1.94]]), [176, 92, 66], { ew: 0.04, lw: 0.018 });
  P.stroke(spiral(0.03, -2.24, 0.09, 1.6, 1, 0), CREAM, 0.8, 0.02);
  // and the crow that is not afraid of him
  P.wash(blob([[0.44, -1.62], [0.56, -1.86], [0.78, -1.86], [0.84, -1.7], [0.7, -1.6], [0.36, -1.5]]), [58, 62, 92], { ew: 0.03, lw: 0.014 }); P.wash(poly([[0.82, -1.8], [0.96, -1.74], [0.82, -1.71]]), GOLD, { ew: 0.01, lw: 0.01 }); P.dot(0.76, -1.78, 0.018, CREAM);
}

export function amberStone(P, r) {
  const h = 2.45; P.wash(megalith(r, 1.02, h), [96, 78, 102], { box: [-h, 0], ew: 0.12, light: 0.22 });
  P.stroke(circ(0, -h * 0.6, 0.38), CREAM, 0.6, 0.02); P.stroke(spiral(0, -h * 0.6, 0.3, 2.5, 1, 0.4), CREAM, 0.7, 0.032);
  const g = P.g;
  for (let k = 0; k < 2; k++) { const s = k ? 1 : -1; for (let i = 0; i < 26; i++) { const t = i / 26, x = s * (0.5 - 0.1 * t) + sin(t * 9 + k) * 0.08, y = -t * h * (k ? 0.72 : 1); leaf(g, x, y, 0.15 + r() * 0.06, PI + (i % 2 ? 0.9 : -0.9), rgb(pick(r, REDS), 0.97)); } }
  for (let i = 0; i < 24; i++) leaf(g, (r() - 0.5) * 0.7, -h * (0.96 + r() * 0.06), 0.15, PI + (r() - 0.5) * 2, rgb(pick(r, REDS), 0.97));
}

// ================================================================== the deep
export function kelp(P, r) {
  const g = P.g, n = 3 + ((r() * 2) | 0);
  for (let i = 0; i < n; i++) {
    const h = 2.6 + r() * 2.8, x = (i - (n - 1) / 2) * 0.42, pts = waver(x, h, 0.3, r() * TAU, 22, (r() - 0.5) * 0.7), col = pick(r, [[116, 146, 76], [82, 138, 100], [168, 152, 78]]);
    for (let k = 2; k < pts.length; k++) { const [px, py] = pts[k], s = k % 2 ? 1 : -1, l = 0.62 * (1 - 0.5 * k / pts.length); g.save(); g.translate(px, py); g.rotate(s * 0.95 + sin(k) * 0.15); g.scale(0.72, 1); leaf(g, 0, 0, l, 0, rgb(tone(col, s * 0.16 + (r() - 0.5) * 0.14), 0.95)); g.restore(); P.dot(px + s * 0.05, py - 0.03, 0.05, tone(col, 0.42), 0.95); }
    frond(P, pts, 0.07, 0.02, tone(col, -0.2), { grain: 0.5 });
  }
}

const CORALS = [[232, 116, 98], [240, 158, 104], [206, 108, 148], [246, 192, 132]];
export function coral(P, r) {
  const col = pick(r, CORALS);
  const grow = (x, y, a, l, w, n) => { const x2 = x + sin(a) * l, y2 = y - cos(a) * l; if (n) for (const s of [-1, 1]) grow(x2, y2, a + s * (0.34 + r() * 0.3), l * (0.68 + r() * 0.16), w * 0.72, n - 1); bough(P, x, y, x + sin(a) * l * 0.5 + (r() - 0.5) * 0.1, y - cos(a) * l * 0.5, x2, y2, w, w * 0.72, tone(col, (4 - n) * 0.05), { line: 0.3 }); if (!n) { P.dot(x2, y2, w * 1.25, tone(col, 0.4)); P.dot(x2, y2, w * 0.5, CREAM, 0.9); } };
  for (const a of [-0.55, 0, 0.55]) grow(a * 0.2, 0.03, a + (r() - 0.5) * 0.2, 0.6 + r() * 0.16, 0.12, 3);
}

export function seafan(P, r) {
  const col = pick(r, [[196, 104, 156], [236, 142, 92], [146, 116, 188]]), h = 1.7 + r() * 0.5, g = P.g, shape = (c) => { c.beginPath(); c.moveTo(0, 0.02); c.bezierCurveTo(-h * 0.72, -h * 0.3, -h * 0.66, -h * 1.02, 0, -h); c.bezierCurveTo(h * 0.66, -h * 1.02, h * 0.72, -h * 0.3, 0, 0.02); c.closePath(); };
  P.wash(shape, col, { box: [-h, 0], ew: 0.09, alpha: 0.86, light: 0.2 });
  g.save(); shape(g); g.clip();
  for (let i = -7; i <= 7; i++) P.stroke((c) => { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(i * 0.05 * h, -h * 0.5, i * 0.092 * h, -h * 1.05); }, tone(col, 0.55), 0.6, 0.026);
  for (let j = 1; j < 8; j++) P.stroke(circ(0, 0.1, h * j / 7.4), tone(col, -0.35), 0.4, 0.022);
  g.restore(); P.stroke(spiral(0, -h * 0.62, h * 0.2, 2.3, 1, r() * TAU), CREAM, 0.75, 0.03);
}

export function vases(P, r) {
  const col = pick(r, [[236, 178, 88], [122, 146, 206], [214, 112, 122]]);
  [[-0.46, 0.9, 0.2], [0.42, 1.15, 0.22], [-0.04, 1.6, 0.25], [0.72, 0.6, 0.15], [-0.78, 0.5, 0.14]].forEach(([x, h, w], i) => {
    h *= 0.85 + r() * 0.3; const c = tone(col, (i % 3 - 1) * 0.12), b = x * 0.24;
    P.wash((g) => { g.beginPath(); g.moveTo(x * 0.6 - w * 0.5, 0.03); g.quadraticCurveTo(x + b - w * 1.25, -h * 0.6, x + b - w, -h); g.lineTo(x + b + w, -h); g.quadraticCurveTo(x + b + w * 1.25, -h * 0.6, x * 0.6 + w * 0.5, 0.03); g.closePath(); }, c, { box: [-h, 0], ew: 0.06, light: 0.2 });
    P.wash(ell(x + b, -h, w, w * 0.4), tone(c, -0.45), { ew: 0.02, lw: 0.02 }); P.stroke(ell(x + b, -h, w, w * 0.4), tone(c, 0.55), 0.9, 0.035);
    for (let k = 0; k < 4; k++) P.dot(x + b * 0.7 + (r() - 0.5) * w, -h * (0.2 + k * 0.17), 0.028, CREAM, 0.75);
  });
}

export function anemone(P, r) {
  const col = pick(r, CORALS), g = P.g;
  for (let i = 0; i < 17; i++) { const a = (i / 16 - 0.5) * 2.5, l = 0.3 + r() * 0.14; g.strokeStyle = rgb(tone(col, (i % 3) * 0.2), 0.95); g.lineWidth = 0.042; g.lineCap = 'round'; g.beginPath(); g.moveTo(sin(a) * 0.09, -0.16); g.quadraticCurveTo(sin(a) * l * 0.9, -0.16 - cos(a) * l * 0.5, sin(a) * l * 1.1 + (r() - 0.5) * 0.08, -0.16 - cos(a) * l); g.stroke(); P.dot(sin(a) * l * 1.1, -0.17 - cos(a) * l, 0.028, CREAM, 0.95); }
  P.wash(arch(0, 0.3, 0.22, 0.8), tone(col, -0.15), { ew: 0.03, lw: 0.016, box: [-0.2, 0] });
}
export function eelgrass(P, r) {
  const g = P.g;
  for (let i = 0; i < 20; i++) { const x = (r() - 0.5) * 1.1, h = (0.25 + 0.6 * r()) * (1 - 0.7 * abs(x)), c = pick(r, [[72, 142, 112], [122, 172, 112], [54, 116, 116]]), s = r() < 0.5 ? 1 : -1; g.strokeStyle = rgb(c, 0.95); g.lineWidth = 0.034; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 0.02); g.bezierCurveTo(x + s * 0.1, -h * 0.35, x - s * 0.12, -h * 0.65, x + s * 0.05, -h); g.stroke(); }
}

// the stem of a ship that lies here since the old kings
export function wreck(P, r) {
  const wood = [142, 104, 88], d = r() < 0.5 ? -1 : 1, X = (x) => x * d;
  for (let i = 0; i < 4; i++) P.stroke((g) => { const x = -1.9 + i * 0.62; g.beginPath(); g.moveTo(X(x), 0.03); g.quadraticCurveTo(X(x - 0.34), -1.0, X(x + 0.2), -1.75 - i * 0.16); }, tone(wood, -0.25), 1, 0.13);
  P.wash((g) => { g.beginPath(); g.moveTo(X(-2.1), 0.03); g.lineTo(X(-1.9), -0.62); g.quadraticCurveTo(X(0.2), -0.9, X(1.32), -2.3); g.quadraticCurveTo(X(1.7), -1.3, X(1.0), 0.03); g.closePath(); }, wood, { box: [-2, 0], ew: 0.1, light: 0.2 });
  for (let k = 1; k < 5; k++) P.stroke((g) => { g.beginPath(); g.moveTo(X(-2.04), -0.12 * k); g.quadraticCurveTo(X(0.2), -0.2 * k, X(1.34 + k * 0.03), -0.46 * k); }, tone(wood, -0.5), 0.6, 0.03);
  curled(P, X(1.12), -1.4, X(1.66), -2.3, X(1.5), -3.3, 0.13, wood, 0.34, -d);
  for (let i = 0; i < 22; i++) leaf(P.g, X(-1.8 + r() * 3), -0.2 - r() * 0.9, 0.24, PI + (r() - 0.5), rgb(pick(r, [[86, 146, 108], [124, 168, 100]]), 0.9));
  for (let i = 0; i < 8; i++) P.stroke(spiral(X(-1.5 + r() * 2.6), -0.15 - r() * 0.4, 0.08, 1.6, 1, 0), CREAM, 0.7, 0.02);
}

// a doorway of the drowned town
export function ruin(P, r) {
  const col = [150, 176, 178];
  for (const s of [-1, 1]) {
    const h = s < 0 ? 3 : 2.5;
    P.wash(poly([[s * 0.8 - 0.26, 0.03], [s * 0.8 - 0.2, -h], [s * 0.8 + 0.2, -h], [s * 0.8 + 0.26, 0.03]]), col, { box: [-h, 0], ew: 0.08 });
    P.wash(poly([[s * 0.8 - 0.34, -h], [s * 0.8 - 0.28, -h - 0.2], [s * 0.8 + 0.28, -h - 0.2], [s * 0.8 + 0.34, -h]]), tone(col, 0.2), { ew: 0.04 });
    for (let i = 0; i < 4; i++) P.stroke(spiral(s * 0.8, -0.5 - i * 0.55, 0.13, 1.9, i % 2 ? s : -s, i), CREAM, 0.75, 0.026);
  }
  P.wash((g) => { g.beginPath(); g.moveTo(-1.1, -3.2); g.quadraticCurveTo(-0.9, -4.3, 0.24, -4.24); g.lineTo(0.3, -3.8); g.quadraticCurveTo(-0.4, -3.9, -0.56, -3.2); g.closePath(); }, tone(col, 0.05), { ew: 0.07 });
  for (let i = 0; i < 26; i++) leaf(P.g, -0.95 + r() * 1.1, -3.9 + r() * 0.5, 0.36, PI + (r() - 0.5) * 0.7, rgb(pick(r, [[86, 146, 108], [124, 168, 100]]), 0.9));
}

export function jelly(P, r, lit) {
  const y = -1.05, col = pick(r, [[246, 176, 176], [178, 176, 236], [250, 214, 160]]), g = P.g;
  if (lit) { halo(P, 0, y - 0.1, 0.95, '255,220,210', 0.75); return; }
  for (let i = 0; i < 9; i++) { const x = (i / 8 - 0.5) * 0.76; P.stroke((c) => { c.beginPath(); for (let j = 0; j <= 16; j++) c.lineTo(x * (1 - j * 0.02) + sin(j * 0.7 + i) * 0.055, y + j * 0.058 * (1 - abs(x) * 0.5)); }, tone(col, 0.35), 0.75, i % 2 ? 0.022 : 0.045); }
  P.wash((c) => { c.beginPath(); c.moveTo(-0.5, y); c.bezierCurveTo(-0.52, y - 0.72, 0.52, y - 0.72, 0.5, y); for (let k = 0; k < 5; k++) c.quadraticCurveTo(0.4 - k * 0.2, y + 0.12, 0.3 - k * 0.2, y); c.closePath(); }, col, { ew: 0.06, alpha: 0.9, box: [y - 0.55, y], light: 0.3 });
  P.stroke(spiral(0, y - 0.26, 0.2, 2, 1, 0), CREAM, 0.9, 0.026);
}

export function shoal(P, r) {
  const cols = [[250, 190, 96], [238, 128, 98], [246, 226, 180]];
  for (let i = 0; i < 5; i++) { const x = (i % 3 - 1) * 0.5 + r() * 0.14, y = -0.4 - ((i * 7) % 5) * 0.16, c = cols[i % 3], k = 0.2 + r() * 0.05; P.wash((g) => { g.beginPath(); g.moveTo(x + k, y); g.quadraticCurveTo(x, y - k * 0.75, x - k * 0.8, y); g.lineTo(x - k * 1.35, y - k * 0.5); g.lineTo(x - k * 1.2, y); g.lineTo(x - k * 1.35, y + k * 0.5); g.lineTo(x - k * 0.8, y); g.quadraticCurveTo(x, y + k * 0.75, x + k, y); g.closePath(); }, c, { ew: 0.02, lw: 0.012, bloom: 0.4 }); P.stroke(spiral(x, y, k * 0.32, 1.4, 1, 0), CREAM, 0.8, 0.014); P.dot(x + k * 0.62, y - k * 0.08, 0.018, INK); }
}

// two waves that lean together and curl over the way down
export function archDeep(P, r) {
  const wave = (s, k, col) => (g) => { const x = (u) => s * u * k; g.beginPath(); g.moveTo(x(3.45), 0.05); g.bezierCurveTo(x(3.9), -2.2, x(3.0), -4.5, x(1.0), -4.9 * k); g.bezierCurveTo(x(0.2), -5.0 * k, x(-0.02), -4.3 * k, x(0.32), -3.9 * k); g.bezierCurveTo(x(0.5), -4.3 * k, x(1.0), -4.36 * k, x(1.5), -4.0); g.bezierCurveTo(x(2.5), -3.2, x(2.35), -1.4, x(2.28), 0.05); g.closePath(); };
  const cols = [[40, 118, 146], [74, 162, 172], [146, 208, 200]];
  for (const s of [-1, 1]) {
    P.wash(wave(s, 1), cols[0], { box: [-4.9, 0], ew: 0.14, light: 0.2 });
    const g = P.g; g.save(); wave(s, 1)(g); g.clip();
    for (let i = 1; i < 6; i++) P.stroke((c) => { const q = i * 0.17; c.beginPath(); c.moveTo(s * (3.6 - q), 0.05); c.bezierCurveTo(s * (4.0 - q), -2.2, s * (3.0 - q * 0.8), -4.5 + q, s * 1.0, -4.9 + q); }, i % 2 ? cols[2] : cols[1], 0.75, 0.075);
    g.restore();
    P.stroke(spiral(s * 0.62, -4.1, 0.46, 2.2, -s, s > 0 ? PI * 0.9 : PI * 0.1), CREAM, 0.95, 0.075);
    P.stroke(spiral(s * 2.95, -1.1, 0.34, 2.3, s, 0), CREAM, 0.7, 0.045); P.stroke(spiral(s * 3.02, -2.4, 0.26, 2.1, -s, 0), CREAM, 0.7, 0.04);
    for (let i = 0; i < 24; i++) { const t = r(), a = t * 1.8; P.dot(s * (0.5 + a * 1.6 + r() * 0.2), -4.98 + a * a * 0.62 - r() * 0.24, 0.035 + r() * 0.075, CREAM, 0.95); }
    for (let i = 0; i < 9; i++) P.wash(circ(s * (2.15 + r() * 1.5), -0.06 - r() * 0.12, 0.16 + r() * 0.14), [236, 244, 236], { ew: 0.03, lw: 0.014, line: 0.35, bloom: 0.4 });
  }
}

export function deepStone(P, r, lit) {
  const h = 2.45, col = [206, 84, 96], tubes = [[-0.3, 0.72, 0.17], [0.32, 0.86, 0.18], [0.02, 1, 0.24], [-0.4, 0.42, 0.13], [0.42, 0.5, 0.14]];
  if (lit) { for (const [x, k, w] of tubes) halo(P, x, -h * k, w * 2.4, '255,196,170', 0.8); return; }
  tubes.forEach(([x, k, w], i) => { const y = -h * k, c = tone(col, (i - 2) * 0.07); P.wash((g) => { g.beginPath(); g.moveTo(x * 0.9 - w * 0.95, 0.04); g.quadraticCurveTo(x - w * 0.7, y * 0.5, x - w, y); g.lineTo(x + w, y); g.quadraticCurveTo(x + w * 0.7, y * 0.5, x * 0.9 + w * 0.95, 0.04); g.closePath(); }, c, { box: [y, 0], ew: 0.07, light: 0.22 }); P.wash(ell(x, y, w, w * 0.42), [104, 42, 74], { ew: 0.02 }); P.stroke(ell(x, y, w, w * 0.42), [255, 206, 170], 0.95, 0.04); for (let j = 1; j < 5; j++) P.dot(x + (j % 2 ? 1 : -1) * w * 0.4, y * (1 - j * 0.18), 0.034, [255, 214, 180], 0.9); });
  P.stroke(spiral(0.02, -h * 0.46, 0.19, 2.2, 1, 0), CREAM, 0.95, 0.034);
}

// a clam that has opened, with its pearl
export function clam(P, r, k) {
  const c = [[176, 128, 190], [226, 144, 118], [120, 146, 200]][k];
  P.wash((g) => { g.beginPath(); g.moveTo(-0.52, -0.2); for (let i = 0; i < 5; i++) g.quadraticCurveTo(-0.52 + (i + 0.5) * 0.208, -0.66 - sin((i + 0.5) / 5 * PI) * 0.14, -0.52 + (i + 1) * 0.208, i === 4 ? -0.2 : -0.5 - sin((i + 1) / 5 * PI) * 0.1); g.quadraticCurveTo(0, -0.1, -0.52, -0.2); g.closePath(); }, tone(c, 0.12), { ew: 0.05, box: [-0.68, -0.15], light: 0.2 });
  for (let i = -2; i <= 2; i++) P.stroke((g) => { g.beginPath(); g.moveTo(i * 0.05, -0.2); g.lineTo(i * 0.19, -0.54 + abs(i) * 0.05); }, CREAM, 0.6, 0.026);
  P.wash(ell(0, -0.2, 0.5, 0.14), [250, 214, 200], { ew: 0.04, lw: 0.016 }); P.dot(0.05, -0.26, 0.1, [255, 250, 236]); P.stroke(spiral(0.05, -0.26, 0.06, 1.4, 1, 0), [190, 160, 180], 0.8, 0.014);
  P.wash((g) => { g.beginPath(); g.moveTo(-0.56, -0.19); for (let i = 0; i < 5; i++) g.quadraticCurveTo(-0.56 + (i + 0.5) * 0.224, -0.02 - (i % 2) * 0.03, -0.56 + (i + 1) * 0.224, -0.17); g.quadraticCurveTo(0.46, 0.05, 0, 0.05); g.quadraticCurveTo(-0.46, 0.05, -0.56, -0.19); g.closePath(); }, c, { ew: 0.05, box: [-0.2, 0.05] });
}

export function tableCoral(P, r) {
  const col = [232, 132, 72];
  for (const s of [-1, 1]) bough(P, s * 0.52, 0.05, s * 0.46, -0.5, s * 0.52, -0.96, 0.13, 0.11, tone(col, -0.3));
  P.wash(blob([[-0.84, -0.96], [-0.8, -1.3], [-0.5, -1.58], [0, -1.66], [0.5, -1.6], [0.82, -1.3], [0.84, -0.98], [0.44, -0.8], [-0.44, -0.79]]), col, { box: [-1.68, -0.78], ew: 0.08, light: 0.24 });
  for (let i = 0; i < 11; i++) { const x = -0.7 + i * 0.14, y = -1.56 + (x * 1.05) ** 2 * 0.5; bough(P, x, y + 0.1, x, y, x + (r() - 0.5) * 0.08, y - 0.14, 0.05, 0.045, tone(col, 0.2), { line: 0.3 }); P.dot(x, y - 0.14, 0.05, CREAM, 0.95); }
  P.stroke(spiral(-0.38, -1.16, 0.2, 2.4, 1, 0), CREAM, 0.8, 0.03); P.stroke(spiral(0.38, -1.16, 0.2, 2.4, -1, PI), CREAM, 0.8, 0.03); P.dot(0, -1.2, 0.06, CREAM, 0.9);
}

export function nautilus(P) {
  const y = -0.42, R = 0.42, col = [240, 206, 172];
  P.wash(circ(0, y, R), col, { box: [y - R, y + R], ew: 0.07, light: 0.2 });
  for (let i = 0; i < 13; i++) { const a = i / 13 * TAU; P.stroke((g) => { g.beginPath(); g.moveTo(cos(a) * R * 0.42, y + sin(a) * R * 0.42); g.quadraticCurveTo(cos(a + 0.24) * R * 0.75, y + sin(a + 0.24) * R * 0.75, cos(a + 0.12) * R * 0.99, y + sin(a + 0.12) * R * 0.99); }, [188, 92, 76], 0.85, 0.055); }
  P.wash(circ(0, y, R * 0.4), [252, 232, 206], { ew: 0.04, lw: 0.02 }); P.stroke(spiral(0, y, R * 0.34, 2.6, 1, 0), [170, 84, 80], 0.95, 0.03); P.stroke(circ(0, y, R), [120, 62, 78], 0.8, 0.03);
}

// ================================================================ the hollow
const CAPS = [[[146, 96, 182], '216,166,255'], [[62, 142, 160], '146,244,240'], [[206, 104, 128], '255,186,190'], [[92, 104, 186], '176,196,255']];
export function toadcap(P, x, h, w, k, r, lit, base = 0) {
  const [col, glowCol] = CAPS[k % 4], y = base - h, ch = w * 0.62, g = P.g, spots = [[-0.52, 0.42, 0.1], [0.06, 0.7, 0.13], [0.5, 0.36, 0.09], [-0.14, 0.34, 0.07], [0.32, 0.72, 0.06]];
  if (lit) { halo(P, x, y, w * 1.7, glowCol, 0.6); shine(P, glowCol, 8); for (const [u, t, q] of spots) P.dot(x + u * w, y - t * ch * (1 - u * u * 0.5), q * w * 0.75, glowCol.split(',').map(Number), 0.95); for (let i = -4; i <= 4; i++) line(P, [[x + i * w * 0.05, y + ch * 0.18], [x + i * w * 0.2, y + 0.01]], glowCol.split(',').map(Number), 0.5, w * 0.022); g.shadowBlur = 0; return; }
  frond(P, Array.from({ length: 12 }, (_, i) => { const t = i / 11; return [x + sin(t * PI) * w * 0.12 * (k % 2 ? 1 : -1), base - h * t]; }), w * 0.17, w * 0.1, [226, 212, 224], { box: [y, base], ew: 0.05 });
  P.wash((c) => { c.beginPath(); c.moveTo(x - w * 0.96, y); c.quadraticCurveTo(x, y + ch * 0.52, x + w * 0.96, y); c.quadraticCurveTo(x, y - ch * 0.2, x - w * 0.96, y); c.closePath(); }, tone(col, 0.62), { ew: 0.04, lw: 0.016 });
  for (let i = -5; i <= 5; i++) line(P, [[x + i * w * 0.05, y + ch * 0.2], [x + i * w * 0.17, y - 0.01]], tone(col, -0.2), 0.45, 0.016);
  P.wash((c) => { c.beginPath(); c.moveTo(x - w, y + 0.01); c.bezierCurveTo(x - w * 0.95, y - ch * 1.32, x + w * 0.95, y - ch * 1.32, x + w, y + 0.01); c.quadraticCurveTo(x, y + ch * 0.16, x - w, y + 0.01); c.closePath(); }, col, { box: [y - ch, y], ew: w * 0.08, light: 0.26 });
  P.stroke(spiral(x + w * 0.28, y - ch * 0.42, w * 0.2, 2, k % 2 ? 1 : -1, r() * TAU), CREAM, 0.55, 0.026);
  for (const [u, t, q] of spots) P.dot(x + u * w, y - t * ch * (1 - u * u * 0.5), q * w * 0.7, tone(col, 0.72), 0.95);
}
export function bigcaps(P, r, k, lit) { const h = 2.3 + (k * 0.77 % 1) * 2, w = 1.1 + (k * 0.41 % 1) * 0.55; toadcap(P, 0.95, h * 0.46, w * 0.5, k + 1, r, lit); toadcap(P, -0.1, h, w, k, r, lit); toadcap(P, -0.98, h * 0.28, w * 0.36, k + 2, r, lit); }
export function littlecaps(P, r, k, lit) { for (const [x, h, w] of [[-0.24, 0.2, 0.13], [0.02, 0.36, 0.17], [0.27, 0.16, 0.12]]) toadcap(P, x, h, w, k, r, lit); }

const prism = (P, x, w, h, a, col, lit) => {
  const c = cos(a), s = sin(a), at = (u, v) => [x + u * c + v * s, 0.03 + u * s - v * c], pts = [at(-w, 0), at(-w, h * 0.8), at(-w * 0.1, h), at(w, h * 0.76), at(w, 0)];
  if (lit) { P.g.globalAlpha = 0.8; P.stroke(poly(pts, false), [230, 246, 255], 0.9, 0.03); P.stroke(poly([at(w * 0.24, 0), at(w * 0.24, h * 0.8), at(-w * 0.1, h)], false), [190, 240, 255], 0.9, 0.03); P.g.globalAlpha = 1; return; }
  P.wash(poly(pts), col, { box: [-h, 0], ew: 0.05, light: 0.3 });
  P.wash(poly([at(w * 0.24, 0), at(w * 0.24, h * 0.8), at(-w * 0.1, h), at(w, h * 0.76), at(w, 0)]), tone(col, -0.3), { ew: 0.03, lw: 0.014, alpha: 0.8 });
  P.stroke(poly([at(-w * 0.62, h * 0.1), at(-w * 0.62, h * 0.72)], false), CREAM, 0.7, 0.03);
};
const GEMS = [[134, 196, 226], [182, 146, 224], [236, 164, 188]];
export function crystals(P, r, k, lit) {
  const col = GEMS[k % 3]; if (lit) { halo(P, 0, -0.7, 1.15, '176,226,255', 0.6); shine(P, '176,226,255', 8); }
  for (const [x, w, h, a] of [[-0.44, 0.16, 1.1, -0.5], [0.46, 0.17, 1.2, 0.46], [-0.2, 0.2, 1.6, -0.18], [0.2, 0.23, 1.95, 0.12], [0.62, 0.1, 0.6, 0.8], [-0.64, 0.1, 0.56, -0.85]]) prism(P, x, w, h, a, tone(col, (r() - 0.4) * 0.2), lit);
}

// a root as thick as a tree, come up through the floor and feeling for the roof
export function root(P, r) {
  const col = [112, 88, 112], h = 5.2 + r();
  for (const [x0, x1, x2, k, w, s] of [[-0.8, 0.6, -0.62, 0.86, 0.2, -1], [0.75, -0.6, 0.66, 0.78, 0.22, 1], [0.05, 0.12, 0.1, 1, 0.3, 1]]) curled(P, x0, 0.05, x1, -h * 0.5, x2, -h * k, w, tone(col, (r() - 0.5) * 0.22), 0.3, s, { box: [-h, 0], light: 0.16 });
  for (const [s, y] of [[-1, -1.4], [1, -2.5], [-1, -3.6], [1, -4.5]]) curled(P, 0, y, s * 0.5, y + 0.05, s * 0.7, y + 0.34, 0.06, col, 0.15, s);
  for (let i = 0; i < 12; i++) P.dot((r() - 0.5) * 0.9, -r() * 3, 0.05 + r() * 0.06, [96, 168, 160], 0.7);
}

export function dripstone(P, r) {
  const h = 1.3 + r() * 1.1, col = pick(r, [[106, 96, 142], [126, 104, 140], [86, 100, 142]]);
  for (const [x, k, w] of [[0.42, 0.5, 0.24], [-0.4, 0.36, 0.2], [0, 1, 0.36]]) { P.wash((g) => { g.beginPath(); g.moveTo(x - w, 0.04); g.quadraticCurveTo(x - w * 0.24, -h * k * 0.4, x, -h * k); g.quadraticCurveTo(x + w * 0.24, -h * k * 0.4, x + w, 0.04); g.closePath(); }, tone(col, x * 0.3), { box: [-h * k, 0], ew: 0.06, light: 0.26 }); for (let j = 1; j < 5; j++) P.stroke((g) => { const y = -h * k * j * 0.15, q = w * (1 - j * 0.17); g.beginPath(); g.moveTo(x - q, y); g.quadraticCurveTo(x, y + 0.09, x + q, y); }, tone(col, 0.5), 0.5, 0.024); }
}

export function glowfern(P, r, lit) {
  const c = lit ? [176, 250, 236] : [74, 150, 156]; if (lit) shine(P, '140,240,230', 9);
  for (let i = 0; i < 5; i++) { const dir = i % 2 ? 1 : -1, x = (i - 2) * 0.13, h = 0.42 + r() * 0.5, tx = x + dir * (0.1 + r() * 0.14), R = 0.11; P.stroke((g) => { g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x - dir * 0.05, -h * 0.6, tx - dir * R, -h); }, c, lit ? 0.5 : 0.95, 0.034); P.stroke(spiral(tx, -h, R, 1.6, dir, dir > 0 ? PI - 1.6 * TAU : -1.6 * TAU), c, 0.95, 0.032); P.dot(tx, -h, 0.03, lit ? [240, 255, 250] : [186, 240, 226]); }
}

// somebody lives here
export function fairydoor(P, r, lit) {
  const wins = [[-0.86, -0.62], [0.88, -0.6]];
  if (lit) { for (const [x, y] of wins) { halo(P, x, y, 0.8, '255,206,118', 0.95); P.dot(x, y, 0.15, [255, 232, 164]); } halo(P, 0, -0.95, 0.5, '255,206,118', 0.8); return; }
  P.wash(arch(0, 3, 1.75, 0.62), [82, 104, 124], { box: [-1.7, 0], ew: 0.1, light: 0.24 });
  for (let i = 0; i < 30; i++) { const a = -PI * (0.12 + r() * 0.76); P.dot(cos(a) * 1.32, sin(a) * 1.55, 0.05 + r() * 0.08, pick(r, [[86, 160, 150], [118, 188, 160]]), 0.85); }
  P.wash((g) => { g.beginPath(); g.moveTo(-0.42, 0.04); g.lineTo(-0.42, -0.6); g.arc(0, -0.6, 0.42, PI, 0); g.lineTo(0.42, 0.04); g.closePath(); }, [226, 206, 182], { ew: 0.05 });
  P.wash((g) => { g.beginPath(); g.moveTo(-0.32, 0.04); g.lineTo(-0.32, -0.58); g.arc(0, -0.58, 0.32, PI, 0); g.lineTo(0.32, 0.04); g.closePath(); }, [196, 84, 84], { ew: 0.05 });
  P.stroke(spiral(0, -0.56, 0.2, 2.2, 1, 0), GOLD, 0.95, 0.03); P.dot(0.21, -0.28, 0.035, GOLD);
  for (const [x, y] of wins) { P.wash(circ(x, y, 0.17), [250, 206, 120], { ew: 0.04, lw: 0.03 }); line(P, [[x - 0.17, y], [x + 0.17, y]], INK, 0.6, 0.02); line(P, [[x, y - 0.17], [x, y + 0.17]], INK, 0.6, 0.02); }
  toadcap(P, 1.25, 0.3, 0.2, 2, r, false); toadcap(P, -1.3, 0.22, 0.16, 0, r, false);
}

// roots that knit themselves into a doorway under the hill
export function archHollow(P, r, lit) {
  const col = [118, 90, 110], lamps = [[-1.5, 0], [-0.75, 1], [0, 0], [0.75, 1], [1.5, 0]], ly = (x) => -3.72 + (x / 1.5) ** 2 * 0.42;
  const cut = (c, a) => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) P.stroke(spiral(s * (2.84 - i * 0.02), -0.7 - i * 0.72, 0.22 - i * 0.015, 2.1, i % 2 ? s : -s, i), c, a, 0.036); P.stroke(triskele(0, -4.62, 0.4, -PI / 2), c, a, 0.04); };
  if (lit) { for (const [x, k] of lamps) { halo(P, x, ly(x), 0.85, k ? '150,244,236' : '255,206,130', 0.95); } shine(P, '176,226,255', 12); cut([216, 244, 255], 1); return; }
  for (const s of [-1, 1]) {
    bough(P, s * 3.2, 0.05, s * 3.3, -3.4, s * 0.1, -4.66, 0.3, 0.2, tone(col, -0.12), { box: [-4.8, 0] });
    bough(P, s * 2.5, 0.05, s * 2.8, -3.2, s * 0.16, -4.36, 0.24, 0.14, tone(col, 0.1), { box: [-4.8, 0] });
    P.wash(blob([[s * 2.42, 0.05], [s * 2.5, -1.8], [s * 2.46, -3.3], [s * 3.12, -3.4], [s * 3.2, -1.6], [s * 3.26, 0.05]]), [94, 92, 138], { box: [-3.4, 0], ew: 0.09, light: 0.24 });
    curled(P, s * 2.9, -3.3, s * 3.6, -3.7, s * 3.5, -4.3, 0.09, col, 0.2, -s); curled(P, s * 1.7, -4.1, s * 2.0, -4.9, s * 1.5, -5.15, 0.09, col, 0.2, -s); curled(P, s * 0.5, -4.7, s * 0.7, -5.3, s * 1.1, -5.4, 0.07, col, 0.16, s);
    toadcap(P, s * 3.42, 0.6, 0.32, s > 0 ? 1 : 2, r, false); toadcap(P, s * 2.28, 0.3, 0.2, 0, r, false);
  }
  P.wash(circ(0, -4.62, 0.52), [94, 92, 138], { ew: 0.08, box: [-5.1, -4.1] });
  for (const [x, k] of lamps) { line(P, [[x, ly(x) - 0.75], [x, ly(x) - 0.16]], tone(col, -0.2), 0.95, 0.03); P.wash(circ(x, ly(x), 0.16), k ? [140, 220, 214] : [250, 206, 124], { ew: 0.03, lw: 0.018 }); P.stroke(spiral(x, ly(x), 0.1, 1.5, 1, 0), CREAM, 0.9, 0.02); }
  cut(CREAM, 0.7);
}

export function hollowStone(P, r, lit) {
  if (lit) { halo(P, 0, -1.3, 1.3, '196,166,255', 0.5); shine(P, '206,186,255', 9); }
  for (const [x, w, h, a] of [[-0.3, 0.18, 1.7, -0.13], [0.3, 0.19, 1.95, 0.12], [0, 0.27, 2.45, 0], [-0.4, 0.11, 0.9, -0.3], [0.4, 0.12, 0.95, 0.28]]) prism(P, x, w, h, a, [166, 120, 218], lit);
  P.stroke(spiral(-0.02, -1.35, 0.17, 2.1, 1, 0), lit ? [255, 246, 255] : CREAM, 0.95, 0.032);
}
export function hollowWall(P, r, k, lit) { toadcap(P, -0.36, 0.3, 0.22, k + 1, r, lit); toadcap(P, 0.38, 0.28, 0.21, k + 2, r, lit); toadcap(P, 0.02, 0.36, 0.29, k, r, lit); }
export function geode(P, lit) {
  const y = -0.42, R = 0.42;
  if (lit) { halo(P, 0, y, 0.55, '190,170,255', 0.7); shine(P, '206,196,255', 8); P.stroke(spiral(0, y, R * 0.6, 2.4, 1, 0), [240, 232, 255], 1, 0.04); return; }
  P.wash(circ(0, y, R), [104, 96, 132], { box: [y - R, y + R], ew: 0.07, light: 0.2, lw: 0.03 });
  P.wash((g) => { g.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, q = R * (i % 2 ? 0.72 : 0.62); g.lineTo(cos(a) * q, y + sin(a) * q); } g.closePath(); }, [198, 168, 236], { ew: 0.06, lw: 0.024 });
  P.stroke(spiral(0, y, R * 0.6, 2.4, 1, 0), [255, 246, 255], 0.95, 0.04);
}

// ------------------------------------------------- the same five things at the shore
export function shoreStone(P, r) {
  const h = 2.45, col = [98, 104, 132]; P.wash(megalith(r, 1.02, h), col, { box: [-h, 0], ew: 0.12, light: 0.24 });
  const g = P.g; g.save(); megalith(() => 0.5, 1.02, h)(g); g.clip(); for (let y = -0.3; y > -h; y -= 0.26) P.stroke((c) => { c.beginPath(); c.moveTo(-0.6, y); c.quadraticCurveTo(0, y - 0.12, 0.6, y + 0.04); }, tone(col, 0.4), 0.35, 0.024); for (let i = 0; i < 26; i++) P.dot((r() - 0.5) * 1, -r() * 0.6, 0.03 + r() * 0.035, CREAM, 0.85); g.restore();
  P.stroke(circ(0, -h * 0.6, 0.38), CREAM, 0.6, 0.02); P.stroke(spiral(0, -h * 0.6, 0.3, 2.5, 1, 0.4), CREAM, 0.8, 0.034);
  for (const s of [-1, 1]) P.stroke((c) => { c.beginPath(); c.ellipse(s * 0.28, 0.02, 0.36, 0.09, 0, PI, TAU); }, CREAM, 0.95, 0.05);
  for (let i = 0; i < 12; i++) leaf(g, (r() - 0.5) * 0.7, -h * 0.97, 0.24, PI + (r() - 0.5) * 1.5, rgb(pick(r, [[96, 142, 104], [140, 160, 90]]), 0.95));
}
export function upturned(P, r) {
  const col = pick(r, [[54, 118, 134], [200, 88, 70]]);
  for (const s of [-1, 1]) P.wash(blob([[s * 0.36, 0.04], [s * 0.38, -0.5], [s * 0.42, -0.9], [s * 0.64, -0.88], [s * 0.66, -0.4], [s * 0.62, 0.04], [s * 0.5, 0.07]]), [128, 118, 132], { box: [-0.9, 0], ew: 0.06 });
  P.wash((g) => { g.beginPath(); g.moveTo(-0.86, -0.84); g.bezierCurveTo(-0.84, -1.5, -0.4, -1.74, 0, -1.74); g.bezierCurveTo(0.4, -1.74, 0.84, -1.5, 0.86, -0.84); g.quadraticCurveTo(0, -0.74, -0.86, -0.84); g.closePath(); }, col, { box: [-1.74, -0.8], ew: 0.08, light: 0.24 });
  for (const k of [0.33, 0.66]) P.stroke((g) => { g.beginPath(); g.moveTo(-0.86 * (1 - k * 0.22), -0.84 - k * 0.62); g.quadraticCurveTo(0, -0.76 - k * 0.98, 0.86 * (1 - k * 0.22), -0.84 - k * 0.62); }, tone(col, -0.4), 0.55, 0.024);
  P.stroke((g) => { g.beginPath(); g.moveTo(-0.86, -0.86); g.quadraticCurveTo(0, -0.76, 0.86, -0.86); }, CREAM, 0.95, 0.07);
  P.stroke(spiral(-0.38, -1.2, 0.18, 2.3, 1, 0), CREAM, 0.85, 0.03); P.stroke(spiral(0.38, -1.2, 0.18, 2.3, -1, PI), CREAM, 0.85, 0.03); P.dot(0, -1.3, 0.06, GOLD);
}
export function beachWall(P, r, k) {
  if (k === 1) {     // lobster pots
    for (const x of [-0.3, 0.3]) { P.wash(arch(x, 0.56, 0.6, 0.9), [206, 160, 104], { ew: 0.05, box: [-0.6, 0] }); for (let i = -2; i <= 2; i++) line(P, [[x + i * 0.1, 0], [x + i * 0.085, -0.55]], [116, 78, 66], 0.6, 0.02); for (const y of [-0.16, -0.36]) line(P, [[x - 0.26, y], [x + 0.26, y]], [116, 78, 66], 0.6, 0.02); P.wash(circ(x, -0.24, 0.12), [84, 64, 74], { ew: 0.02 }); }
    P.wash(circ(0, -0.62, 0.12), [104, 184, 176], { ew: 0.03, lw: 0.018 }); P.stroke(spiral(0, -0.62, 0.08, 1.5, 1, 0), CREAM, 0.9, 0.018); return;
  }
  const col = [212, 192, 164];
  P.wash((g) => { g.beginPath(); g.moveTo(-0.4, -0.05); g.lineTo(0.54, -0.02); g.quadraticCurveTo(0.64, -0.3, 0.52, -0.58); g.lineTo(-0.4, -0.6); g.closePath(); }, col, { box: [-0.6, 0], ew: 0.07, light: 0.24 });
  for (const y of [-0.16, -0.32, -0.47]) line(P, [[-0.1, y], [0.5, y + 0.02]], tone(col, -0.5), 0.45, 0.022);
  P.wash(ell(-0.36, -0.33, 0.21, 0.28), [246, 230, 200], { ew: 0.04, lw: 0.024 }); P.stroke(spiral(-0.36, -0.33, 0.17, 2.4, 1, 0), [150, 112, 96], 0.85, 0.026);
  for (let i = 0; i < 9; i++) leaf(P.g, 0.1 + r() * 0.4, -0.58, 0.32, PI + (r() - 0.5) * 0.9, rgb([92, 124, 96], 0.95));
  P.wash(ell(0.3, -0.62, 0.09, 0.07), [232, 124, 86], { ew: 0.02, lw: 0.012 });
}
export function barrel(P) {
  const y = -0.42, R = 0.42;
  P.wash(circ(0, y, R), [176, 118, 82], { box: [y - R, y + R], ew: 0.07, light: 0.2 }); P.stroke(circ(0, y, R * 0.96), [70, 74, 98], 0.95, 0.055);
  for (let i = -2; i <= 2; i++) { const x = i * 0.13, l = sqrt(0.36 * 0.36 - x * x); line(P, [[x, y - l], [x, y + l]], [96, 62, 60], 0.6, 0.02); }
  P.wash(circ(0, y, R * 0.42), [240, 214, 162], { ew: 0.04, lw: 0.02 }); P.stroke(spiral(0, y, R * 0.34, 2.3, 1, 0), [120, 72, 62], 0.95, 0.03);
}
