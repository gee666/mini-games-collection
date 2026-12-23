// What grows and stands in the country, second part: the trees with their
// leaves drawn in, the arches at the borders of the lands, the gate of the
// moons, and the small things that lie or roll on the paths. Painted once,
// like everything in paint.js, in paces, with the foot at the origin.

import { TAU, rgb, mix, tone, INK, CREAM, GOLD, circ, ell, poly, blob, arch, spiral, triskele } from './paint.js?v=51980154';

const TRUNK = [94, 72, 66];
const pick = (r, list) => list[(r() * list.length) | 0];

// a bough: thick at the root, thin at the tip, along a bent line
export function bough(P, x0, y0, x1, y1, x2, y2, w0, w1, col = TRUNK, o = {}) {
  const L = [], R = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t;
    const x = a * x0 + b * x1 + c * x2, y = a * y0 + b * y1 + c * y2;
    const dx = 2 * (1 - t) * (x1 - x0) + 2 * t * (x2 - x1), dy = 2 * (1 - t) * (y1 - y0) + 2 * t * (y2 - y1), l = Math.hypot(dx, dy) || 1, w = w0 + (w1 - w0) * t;
    L.push([x - (dy / l) * w, y + (dx / l) * w]); R.unshift([x + (dy / l) * w, y - (dx / l) * w]);
  }
  P.wash(poly([...L, ...R]), col, { ew: 0.04, line: 0.4, bloom: 0.6, ...o });
}

// one almond leaf
export function leaf(g, x, y, l, a, col) {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col;
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.32, -l * 0.5, 0, -l); g.quadraticCurveTo(-l * 0.32, -l * 0.5, 0, 0); g.fill();
  g.restore();
}

// a crown of leaves: a ball washed in, leaves laid round it in turning rows,
// lighter towards the upper left where the light comes from
export function crown(P, r, x, y, R, col, { fleck = null, n = 1 } = {}) {
  const g = P.g;
  P.wash(circ(x, y, R), col, { alpha: 0.97, box: [y - R, y + R], ew: R * 0.1, light: 0.2 });
  P.wash(circ(x - R * 0.24, y - R * 0.27, R * 0.6), tone(col, 0.36), { alpha: 0.3, line: 0, edge: 0.3, grain: 0 });
  const rows = Math.round(4 + R * 2.2);
  for (let j = 1; j <= rows; j++) {
    const d = (j / rows) * R * 0.93, m = Math.round((TAU * d) / (0.23 / n));
    for (let i = 0; i < m; i++) {
      if (r() < 0.38) continue;
      const a = (i / m) * TAU + j * 0.4 + r() * 0.2, lx = x + Math.cos(a) * d, ly = y + Math.sin(a) * d;
      const up = (-Math.cos(a) * 0.5 - Math.sin(a) * 0.85) * (d / R);
      leaf(g, lx, ly, 0.13 + r() * 0.08, a + 2.2 + r() * 0.5, rgb(tone(col, up > 0 ? 0.12 + up * 0.42 : -0.12 + up * 0.34), 0.62));
    }
  }
  P.stroke(spiral(x + R * 0.1, y + R * 0.08, R * 0.56, 2.1, r() < 0.5 ? 1 : -1, r() * TAU), CREAM, 0.36, 0.024);
  if (fleck) for (let i = 0; i < R * R * 26; i++) {
    const a = r() * TAU, d = R * Math.sqrt(r()) * 0.95, fx = x + Math.cos(a) * d, fy = y + Math.sin(a) * d;
    for (let k = 0; k < 5; k++) P.dot(fx + Math.cos((k * TAU) / 5 + a) * 0.034, fy + Math.sin((k * TAU) / 5 + a) * 0.034, 0.026, tone(fleck, r() * 0.3), 0.95);
    P.dot(fx, fy, 0.016, GOLD);
  }
}

export function oak(P, r, col, fleck) {
  const th = 1.5 + r() * 0.8, R = 1.15 + r() * 0.35, y = -(th + R * 0.8);
  bough(P, 0, 0.03, 0.05, -th * 0.6, 0, y, 0.17, 0.07);
  for (const s of [-1, 1]) bough(P, 0, -th * 0.72, s * 0.3, -th - 0.1, s * R * 0.62, y + 0.1, 0.075, 0.03);
  crown(P, r, -R * 0.68, y + R * 0.34, R * 0.68, tone(col, -0.08), { fleck });
  crown(P, r, R * 0.7, y + R * 0.28, R * 0.7, tone(col, -0.02), { fleck });
  crown(P, r, 0, y - R * 0.2, R * 0.92, tone(col, 0.06), { fleck });
}

export function cypress(P, r, col) {
  const h = 4 + r() * 1.7, rx = 0.56 + r() * 0.2, g = P.g;
  bough(P, 0, 0.03, 0, -0.4, 0, -1.1, 0.1, 0.07);
  const shape = (g2) => { g2.beginPath(); g2.moveTo(0, -0.5 - h); g2.bezierCurveTo(rx * 0.9, -0.5 - h * 0.72, rx * 1.35, -0.9, 0, -0.42); g2.bezierCurveTo(-rx * 1.35, -0.9, -rx * 0.9, -0.5 - h * 0.72, 0, -0.5 - h); g2.closePath(); };
  P.wash(shape, col, { box: [-h, -0.5], ew: 0.1 });
  g.save(); shape(g); g.clip();
  // scales of leaves that catch the light on one side
  for (let j = 0, y = -0.5; y > -h - 0.4; y -= 0.24, j++) for (let x = -rx * 1.2 + (j % 2) * 0.12; x < rx * 1.2; x += 0.24) {
    g.strokeStyle = rgb(tone(col, x < 0 ? 0.32 : -0.3), 0.55); g.lineWidth = 0.022;
    g.beginPath(); g.arc(x, y, 0.13, 0.15, Math.PI - 0.15); g.stroke();
  }
  g.restore();
  P.stroke(spiral(0, -h * 0.4, rx * 0.5, 1.9, r() < 0.5 ? 1 : -1, r() * TAU), CREAM, 0.42, 0.024);
}

export function fir(P, r, col) {
  const h = 3.8 + r() * 1.7, n = 5, g = P.g;
  bough(P, 0, 0.03, 0, -0.5, 0, -1, 0.11, 0.09);
  for (let i = 0; i < n; i++) {
    const y0 = -0.5 - (h - 0.9) * (i / n), hh = ((h - 0.4) / n) * 1.75, w = 1.12 * (1 - i / (n + 0.7)), k = 5;
    P.wash((g2) => {
      g2.beginPath(); g2.moveTo(0, y0 - hh); g2.quadraticCurveTo(w * 0.32, y0 - hh * 0.45, w, y0);
      for (let j = 0; j < k; j++) { const a = w - (2 * w * (j + 0.5)) / k, b = w - (2 * w * (j + 1)) / k; g2.quadraticCurveTo(a, y0 + 0.24, b, y0 + 0.02 - 0.05 * Math.sin(((j + 1) / k) * Math.PI)); }
      g2.quadraticCurveTo(-w * 0.32, y0 - hh * 0.45, 0, y0 - hh); g2.closePath();
    }, tone(col, -0.08 + i * 0.07), { box: [y0 - hh, y0 + 0.1], ew: 0.07 });
    for (let j = 0; j < 15; j++) {
      const u = r() * 2 - 1, v = r(), x = u * w * v * 0.86, y = y0 - hh * (1 - v) * 0.75;
      g.strokeStyle = rgb(tone(col, u < 0 ? 0.42 : -0.3), 0.55); g.lineWidth = 0.022; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + u * 0.12, y + 0.13); g.stroke();
    }
  }
}

export function willow(P, r) {
  const col = [150, 176, 104], h = 3.1, g = P.g;
  bough(P, 0.1, 0.03, -0.2, -1.4, 0.1, -h, 0.2, 0.08);
  P.wash(blob([[-1.5, -2.3], [-1.35, -3.5], [-0.5, -4.2], [0.6, -4.2], [1.4, -3.4], [1.5, -2.3], [0.6, -2.7], [-0.6, -2.7]]), col, { box: [-4.2, -2.3], ew: 0.05, line: 0, alpha: 0.95 });
  for (let i = 0; i < 78; i++) {
    const u = ((i * 29) % 78) / 38.5 - 1, x = u * 1.45, y0 = -4.0 + u * u * 1.4 + r() * 0.5, y1 = -0.45 - r() * 1.3 - (1 - Math.abs(u)) * 0.5, c = tone(col, (r() - 0.62) * 0.75);
    g.strokeStyle = rgb(c, 0.9); g.lineWidth = 0.055; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x * 0.8, y0); g.quadraticCurveTo(x * 1.12, (y0 + y1) / 2, x * 1.04, y1); g.stroke();
    for (let y = y0 + 0.2; y < y1; y += 0.17) { const t = (y - y0) / (y1 - y0), lx = x * (0.8 + 0.4 * t * (1 - t) + 0.24 * t); leaf(g, lx, y, 0.15, Math.PI + (r() - 0.5) * 1.5, rgb(tone(c, 0.12), 0.8)); }
  }
  P.stroke(spiral(-0.2, -3.4, 0.5, 2, 1, 0), CREAM, 0.45, 0.026);
}

export function shrub(P, r, col, fleck) {
  const n = 3, g = P.g;
  for (let i = 0; i < n; i++) {
    const x = (i - 1) * 0.56 + (r() - 0.5) * 0.16, R = 0.42 + r() * 0.2 + (i === 1 ? 0.12 : 0), c = tone(col, (r() - 0.5) * 0.2);
    P.wash(arch(x, R * 2, R * 1.6, 0.62), c, { box: [-R * 1.6, 0], ew: 0.06 });
    for (let k = 0; k < 34; k++) { const a = -r() * Math.PI, d = R * Math.sqrt(r()) * 0.88; leaf(g, x + Math.cos(a) * d, Math.sin(a) * d * 1.45, 0.11, a + 1.6 + (r() - 0.5), rgb(tone(c, Math.cos(a) < 0 ? 0.34 : -0.28), 0.6)); }
    P.stroke(spiral(x, -R * 0.7, R * 0.42, 1.7, i % 2 ? 1 : -1, r() * TAU), CREAM, 0.4, 0.022);
    if (fleck) for (let k = 0; k < 9; k++) { const a = -r() * Math.PI, d = R * Math.sqrt(r()) * 0.9, fx = x + Math.cos(a) * d, fy = Math.sin(a) * d * 1.45; P.dot(fx, fy, 0.045, fleck, 0.95); P.dot(fx - 0.012, fy - 0.014, 0.014, CREAM, 0.9); }
  }
}

export function reeds(P, r) {
  const g = P.g;
  for (let i = 0; i < 17; i++) {
    const x = (r() - 0.5) * 0.9, h = 0.6 + r() * 0.8, b = (r() - 0.5) * 0.4, c = pick(r, [[84, 128, 92], [132, 156, 96], [62, 108, 98]]);
    g.strokeStyle = rgb(c, 0.95); g.lineWidth = 0.034; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, 0.02); g.quadraticCurveTo(x, -h * 0.6, x + b, -h); g.stroke();
    if (i % 3 === 0) P.wash(ell(x + b * 0.86, -h * 0.97, 0.045, 0.14, b * 0.8), [128, 82, 60], { ew: 0.02, lw: 0.01 });
  }
}

export function foxglove(P, r) {
  const g = P.g;
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.2, h = 0.75 + r() * 0.5, b = (r() - 0.5) * 0.12, c = pick(r, [[202, 110, 158], [222, 150, 176], [176, 104, 176]]);
    g.strokeStyle = rgb([72, 120, 86], 0.95); g.lineWidth = 0.03; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x, -h * 0.6, x + b, -h); g.stroke();
    leaf(g, x, -0.04, 0.3, 1.1, rgb([84, 134, 92], 0.95)); leaf(g, x, -0.04, 0.3, -1.1, rgb([98, 150, 98], 0.95));
    for (let k = 0; k < 8; k++) { const t = 0.36 + k * 0.08, s = k % 2 ? 1 : -1, R = 0.062 * (1.25 - t * 0.7); P.wash(ell(x + b * t * t + s * 0.05, -h * t, R, R * 1.35, s * -0.6), tone(c, k * 0.04), { ew: 0.02, lw: 0.01, bloom: 0 }); P.dot(x + b * t * t + s * 0.072, -h * t + R * 0.8, 0.014, CREAM, 0.9); }
  }
}

export function poppies(P, r) {
  const g = P.g;
  for (let i = 0; i < 6; i++) {
    const x = (r() - 0.5) * 0.66, h = 0.3 + r() * 0.42, b = (r() - 0.5) * 0.2, R = 0.085 + r() * 0.035;
    g.strokeStyle = rgb([76, 122, 84], 0.9); g.lineWidth = 0.02; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x, -h * 0.6, x + b, -h); g.stroke();
    P.wash(ell(x + b, -h, R * 1.15, R), [222, 104, 74], { ew: 0.03, lw: 0.012, bloom: 0.4 });
    P.wash(ell(x + b, -h - R * 0.25, R * 0.8, R * 0.5), [240, 146, 104], { ew: 0.01, line: 0, bloom: 0 });
    P.dot(x + b, -h, R * 0.27, [62, 48, 66], 0.95);
  }
}

export function fence(P, r) {
  const col = [150, 112, 82];
  for (let j = 0; j < 4; j++) P.stroke((g) => { g.beginPath(); for (let i = 0; i <= 30; i++) { const x = -1.1 + (2.2 * i) / 30, y = -0.14 - j * 0.15 + Math.sin(i * 1.05 + j * Math.PI) * 0.028; if (i) g.lineTo(x, y); else g.moveTo(x, y); } }, tone(col, j % 2 ? 0.16 : -0.14), 0.95, 0.075);
  for (let i = 0; i < 5; i++) { const x = -1 + i * 0.5, h = 0.72 + r() * 0.1; P.wash(poly([[x - 0.045, 0.03], [x - 0.035, -h], [x + 0.035, -h - 0.03], [x + 0.045, 0.03]]), tone(col, -0.2), { ew: 0.02, lw: 0.014 }); }
  for (let i = 0; i < 5; i++) { const x = -0.9 + r() * 1.8; P.dot(x, -0.5 - r() * 0.16, 0.05, [240, 180, 170], 0.95); P.dot(x, -0.5, 0.02, GOLD); }
}

export function highCross(P, r, glow) {
  const col = [152, 156, 160], y = -2.15;
  const lines = (c, a) => { P.stroke(circ(0, y, 0.4), c, a, 0.026); P.stroke(triskele(0, y, 0.22, r() * TAU), c, a, 0.026); for (let i = 0; i < 3; i++) P.stroke(spiral(0, -0.45 - i * 0.42, 0.13, 1.7, i % 2 ? 1 : -1, 0), c, a, 0.024); };
  if (glow) { P.g.shadowColor = 'rgba(255,226,150,.9)'; P.g.shadowBlur = 10; lines([255, 236, 180], 0.9); return; }
  P.wash(arch(0, 1.1, 0.34, 0.9), tone(col, -0.16), { ew: 0.06 });
  P.wash((g) => { circ(0, y, 0.56)(g); g.moveTo(0.36, y); g.arc(0, y, 0.36, 0, TAU, true); }, tone(col, -0.1), { ew: 0.05 });
  P.wash(poly([[-0.24, 0], [-0.17, y + 0.2], [-0.72, y + 0.15], [-0.72, y - 0.15], [-0.15, y - 0.2], [-0.17, y - 0.78], [0.17, y - 0.78], [0.15, y - 0.2], [0.72, y - 0.15], [0.72, y + 0.15], [0.17, y + 0.2], [0.24, 0]]), col, { box: [-3, 0], ew: 0.07, light: 0.2 });
  for (let i = 0; i < 9; i++) P.dot((r() - 0.5) * 0.5, -r() * 0.5, 0.03 + r() * 0.07, [122, 158, 104], 0.6);
  lines(CREAM, 0.7);
}

export function windmill(P, r) {
  const wall = [238, 226, 200], h = 4.1;
  P.meta = { hub: h + 0.1 };
  P.wash(poly([[-0.98, 0.03], [-0.6, -h], [0.6, -h], [0.98, 0.03]]), wall, { box: [-h, 0], ew: 0.12, light: 0.14 });
  for (let i = 0; i < 16; i++) { const y = -0.3 - r() * (h - 0.6), x = (r() - 0.5) * 1.1; P.stroke(poly([[x, y], [x + 0.16, y]], false), tone(wall, -0.4), 0.35, 0.02); }
  P.wash((g) => { g.beginPath(); g.moveTo(-0.74, -h + 0.06); g.quadraticCurveTo(-0.6, -h - 0.95, 0, -h - 1); g.quadraticCurveTo(0.6, -h - 0.95, 0.74, -h + 0.06); g.closePath(); }, [176, 96, 74], { ew: 0.08, box: [-h - 1, -h] });
  P.stroke(spiral(-0.02, -h - 0.4, 0.26, 1.8, 1, 0), CREAM, 0.5, 0.026);
  P.wash((g) => { g.beginPath(); g.moveTo(-0.26, 0.03); g.lineTo(-0.26, -0.7); g.arc(0, -0.7, 0.26, Math.PI, 0); g.lineTo(0.26, 0.03); g.closePath(); }, [70, 112, 122], { ew: 0.04 });
  for (const y of [-1.8, -2.9]) P.wash(circ(0, y, 0.17), [240, 200, 112], { ew: 0.03 });
}

// the sails, painted round their hub; the scene turns them
export function sails(P) {
  const o = -2.38;     // sprites stand on their foot, so the hub is lifted to the middle
  for (let k = 0; k < 4; k++) {
    const a = (k * TAU) / 4, c = Math.cos(a), s = Math.sin(a), at = (u, w) => [c * u - s * w, o + s * u + c * w];
    P.wash(poly([at(0.35, 0.05), at(2.2, 0.05), at(2.2, 0.56), at(0.5, 0.46)]), [250, 238, 208], { ew: 0.05, bloom: 0.7 });
    P.stroke((g) => { g.beginPath(); g.moveTo(...at(0, 0)); g.lineTo(...at(2.28, 0)); }, [110, 78, 64], 0.95, 0.075);
    P.stroke((g) => { g.beginPath(); for (let i = 1; i < 7; i++) { g.moveTo(...at(0.3 + i * 0.28, 0.04)); g.lineTo(...at(0.3 + i * 0.28, 0.5)); } }, [130, 96, 76], 0.55, 0.024);
  }
  P.dot(0, o, 0.13, [120, 84, 66]); P.dot(0, o, 0.06, GOLD);
}

export function stag(P, r, col = [170, 112, 78]) {
  const dir = r() < 0.5 ? -1 : 1, X = (x) => x * dir;
  for (const [x, k] of [[-0.42, 0.1], [-0.28, -0.12], [0.3, -0.08], [0.44, 0.12]]) P.wash(poly([[X(x - 0.055), -0.75], [X(x - 0.03), 0.02], [X(x + 0.035), 0.02], [X(x + 0.07), -0.75]]), tone(col, k - 0.1), { ew: 0.02, lw: 0.014 });
  P.wash(blob([[X(-0.62), -1.08], [X(-0.55), -0.68], [X(0), -0.62], [X(0.44), -0.66], [X(0.62), -1.05], [X(0.72), -1.66], [X(0.5), -1.72], [X(0.3), -1.2], [X(-0.3), -1.2]]), col, { box: [-1.7, -0.6], ew: 0.07, light: 0.2 });
  P.wash(ell(X(-0.62), -0.98, 0.08, 0.14, dir * 0.4), CREAM, { ew: 0.02, lw: 0.012 });
  P.wash(blob([[X(0.48), -1.72], [X(0.58), -1.92], [X(0.76), -1.9], [X(1.02), -1.7], [X(0.98), -1.6], [X(0.7), -1.62]]), col, { ew: 0.04, lw: 0.018 });
  P.wash(ell(X(0.46), -1.86, 0.13, 0.055, dir * 0.4), tone(col, -0.1), { ew: 0.02, lw: 0.012 });
  P.dot(X(0.76), -1.78, 0.026, INK); P.dot(X(1), -1.66, 0.028, INK);
  P.stroke(spiral(X(0.36), -0.96, 0.18, 1.8, dir, 0), CREAM, 0.6, 0.022); P.stroke(spiral(X(-0.34), -0.92, 0.2, 1.8, -dir, 0), CREAM, 0.6, 0.022);
  for (const s of [0, 1]) P.stroke((g) => { const b = X(0.58 + s * 0.08), o = X(s ? 0.4 : -0.24); g.beginPath(); g.moveTo(b, -1.9); g.quadraticCurveTo(b + o * 1.3, -2.2, b + o, -2.72); g.moveTo(b + o * 0.72, -2.14); g.quadraticCurveTo(b + o * 0.6 + X(0.2), -2.26, b + o * 0.6 + X(0.2), -2.42); g.moveTo(b + o * 1.12, -2.4); g.quadraticCurveTo(b + o * 1.7, -2.44, b + o * 1.7, -2.62); }, [120, 88, 70], 0.95, 0.05);
}

// ---------------------------------------------------------------- the arches
// They stand over all three paths where one land ends and the next begins.
export function archWood(P, r, cols = [[96, 148, 92], [70, 130, 104], [152, 164, 84]], vine = [[96, 136, 86], [128, 164, 98]]) {
  for (const s of [-1, 1]) {
    bough(P, s * 2.75, 0.05, s * 3.0, -2.9, s * 0.1, -4.35, 0.26, 0.08);
    bough(P, s * 2.62, 0.04, s * 2.35, -2.6, s * 0.6, -4.05, 0.13, 0.04, tone(TRUNK, 0.16));
    P.stroke(spiral(s * 2.78, -1.2, 0.14, 2, s, 0), CREAM, 0.55, 0.026);
    bough(P, s * 2.72, -2.2, s * 3.1, -2.5, s * 3.05, -3.1, 0.08, 0.03);
  }
  const spots = [[-2.9, -3.2, 0.62], [2.95, -3.3, 0.6], [-2.2, -4.0, 0.74], [2.25, -4.05, 0.74], [-1.2, -4.55, 0.72], [1.2, -4.55, 0.7], [0, -4.72, 0.74]];
  spots.forEach(([x, y, R], i) => crown(P, r, x, y, R, cols[i % 3], { n: 1.1, fleck: i % 3 === 2 ? [246, 214, 190] : null }));
  for (let i = 0; i < 9; i++) { const x = -1.9 + i * 0.475, y = -4.05 + (x / 2.3) ** 2 * 0.6, l = 0.3 + r() * 0.45; P.stroke(poly([[x, y], [x + 0.03, y + l]], false), vine[0], 0.9, 0.022); for (let k = 0; k < 4; k++) leaf(P.g, x, y + l * (k / 4), 0.13, 2 + (k % 2) * 2.2, rgb(vine[1], 0.95)); }
}

export function archMoor(P, r, glow) {
  const col = [122, 130, 150], cut = (c, a) => {
    for (const s of [-1, 1]) { P.stroke(spiral(s * 2.72, -2.9, 0.26, 2.4, s, 0), c, a, 0.032); P.stroke(spiral(s * 2.74, -2.1, 0.2, 2, -s, 0), c, a, 0.028); P.stroke(spiral(s * 1.5, -4.28, 0.24, 2.4, s, 0), c, a, 0.032); }
    P.stroke(triskele(0, -4.3, 0.34, -Math.PI / 2), c, a, 0.034);
  };
  if (glow) { P.g.shadowColor = 'rgba(255,226,150,.9)'; P.g.shadowBlur = 10; cut([255, 236, 180], 0.95); return; }
  for (const s of [-1, 1]) {
    P.wash(blob([[s * 2.3, 0.05], [s * 2.34, -2], [s * 2.3, -3.9], [s * 3.02, -3.95], [s * 3.12, -2], [s * 3.2, 0.05], [s * 2.75, 0.1]]), tone(col, s * 0.05), { box: [-4, 0], ew: 0.1, light: 0.2 });
    for (let i = 0; i < 12; i++) P.dot(s * (2.4 + r() * 0.7), -r() * 0.6, 0.04 + r() * 0.09, [118, 156, 104], 0.65);
  }
  P.wash(blob([[-3.3, -3.9], [-3.2, -4.6], [-1.6, -4.82], [0.4, -4.86], [2.4, -4.76], [3.3, -4.5], [3.24, -3.92], [1.4, -3.8], [-1.4, -3.78]]), col, { box: [-4.8, -3.8], ew: 0.1, light: 0.22 });
  P.wash(blob([[-2.9, -4.62], [-1.4, -4.98], [0.6, -4.98], [2.2, -4.82], [1.2, -4.68], [0.2, -4.76], [-1.2, -4.62]]), [132, 164, 98], { ew: 0.04, lw: 0.015 });
  for (let i = 0; i < 14; i++) { const x = -2.3 + r() * 4.4; P.dot(x, -4.86 - r() * 0.1, 0.05, pick(r, [[190, 140, 190], [214, 168, 206]]), 0.95); }
  cut(CREAM, 0.72);
}

export function archMeadow(P, r) {
  const g = P.g, at = (a, k = 1) => [Math.cos(a) * 2.75 * k, -1.35 + Math.sin(a) * 3.05 * k];
  for (const k of [1, 0.955]) P.stroke((g2) => { g2.beginPath(); g2.moveTo(-2.72 * k, 0.03); for (let i = 0; i <= 40; i++) g2.lineTo(...at(Math.PI + (Math.PI * i) / 40, k)); g2.lineTo(2.72 * k, 0.03); }, [122, 90, 70], 0.95, 0.085);
  const pts = []; for (let i = 0; i <= 66; i++) pts.push(i < 12 ? [-2.7, -0.1 - i * 0.11] : i > 54 ? [2.7, -0.1 - (66 - i) * 0.11] : at(Math.PI + (Math.PI * (i - 12)) / 42));
  for (const [x, y] of pts) for (let k = 0; k < 7; k++) { const a = r() * TAU; leaf(g, x + Math.cos(a) * 0.1, y + Math.sin(a) * 0.1, 0.22 + r() * 0.12, a + 1.6, rgb(pick(r, [[84, 140, 92], [120, 166, 96], [62, 116, 98]]), 0.95)); }
  const bloom = (x, y, R, c) => { P.wash(circ(x, y, R), c, { ew: 0.04, lw: 0.014, bloom: 0.5 }); P.stroke(spiral(x, y, R * 0.8, 2, 1, r() * TAU), tone(c, -0.34), 0.7, 0.022); };
  pts.forEach(([x, y], i) => { if (i % 3 === 0) bloom(x + (r() - 0.5) * 0.22, y + (r() - 0.5) * 0.22, 0.14 + r() * 0.1, pick(r, [[238, 158, 150], [250, 226, 186], [226, 122, 116], [246, 198, 120]])); });
  for (let i = 0; i < 7; i++) { const x = -1.65 + i * 0.55, y = -1.35 - 3.0 * Math.sqrt(1 - (x / 2.75) ** 2), l = 0.35 + r() * 0.5; P.stroke(poly([[x, y], [x, y + l]], false), [92, 136, 88], 0.9, 0.02); for (let k = 0; k < 5; k++) P.dot(x, y + l * (0.3 + k * 0.17), 0.05 - k * 0.006, tone([184, 156, 220], k * 0.08), 0.95); }
}

// the ring the third moon calls up
export function moonGate(P, r, glow) {
  const y = -2.5, R = 2.62, col = [92, 108, 148];
  const cut = (c, a) => { for (let i = 0; i < 15; i++) { const t = Math.PI * 0.86 + (i / 14) * Math.PI * 1.28; if (i % 5 === 2) P.stroke(triskele(Math.cos(t) * R, y + Math.sin(t) * R, 0.26, t), c, a, 0.034); else P.stroke(spiral(Math.cos(t) * R, y + Math.sin(t) * R, 0.2, 2.1, i % 2 ? 1 : -1, t), c, a, 0.032); } P.stroke(circ(0, y, R - 0.33), c, a * 0.8, 0.026); P.stroke(circ(0, y, R + 0.33), c, a * 0.8, 0.026); };
  if (glow) { P.g.shadowColor = 'rgba(190,230,255,1)'; P.g.shadowBlur = 14; cut([232, 246, 255], 1); return; }
  P.wash((g) => { circ(0, y, R + 0.4)(g); g.moveTo(R - 0.4, y); g.arc(0, y, R - 0.4, 0, TAU, true); }, col, { box: [y - R, 0], ew: 0.12, light: 0.24 });
  P.stroke((g) => { g.beginPath(); for (let i = 0; i < 22; i++) { const t = (i / 22) * TAU + 0.1; g.moveTo(Math.cos(t) * (R - 0.38), y + Math.sin(t) * (R - 0.38)); g.lineTo(Math.cos(t + 0.03) * (R + 0.38), y + Math.sin(t + 0.03) * (R + 0.38)); } }, [40, 48, 84], 0.45, 0.03);
  for (let i = 0; i < 40; i++) { const t = -Math.PI * (0.05 + r() * 0.9), d = R + 0.28 + r() * 0.14; P.dot(Math.cos(t) * d, y + Math.sin(t) * d, 0.05 + r() * 0.08, pick(r, [[122, 164, 108], [152, 184, 116]]), 0.8); }
  cut([214, 226, 240], 0.75);
}

// ------------------------------------------------------- small, on the paths
export function moon(P) {
  const y = -0.42, g = P.g, gr = g.createRadialGradient(0, y, 0, 0, y, 0.46);
  gr.addColorStop(0, 'rgba(214,240,255,.75)'); gr.addColorStop(1, 'rgba(190,226,255,0)'); g.fillStyle = gr; g.fillRect(-0.5, y - 0.5, 1, 1);
  // a roundel of night, so that the pale moon can be told from the path
  P.wash(circ(0, y, 0.37), [54, 74, 146], { ew: 0.05, lw: 0.02, lineCol: [255, 244, 206], line: 0.9 });
  P.wash((c) => { c.beginPath(); c.arc(0, y, 0.29, -Math.PI * 0.3, Math.PI * 1.02, false); c.arc(0.11, y - 0.09, 0.235, Math.PI * 0.94, -Math.PI * 0.2, true); c.closePath(); }, [255, 238, 176], { ew: 0.04, lw: 0.03, lineCol: [52, 66, 128], line: 0.9, bloom: 0.3 });
  P.stroke(spiral(-0.13, y + 0.14, 0.085, 1.8, 1, 0), [128, 124, 176], 0.9, 0.024);
  P.stroke((c) => { c.beginPath(); for (let i = 0; i < 4; i++) { const a = (i * TAU) / 4; c.moveTo(0.14, y - 0.12); c.lineTo(0.14 + Math.cos(a) * 0.085, y - 0.12 + Math.sin(a) * 0.085); } }, [255, 250, 226], 1, 0.028);
}

// a young hare, sitting up and waiting. Each of the three has its own coat.
export const COATS = [[[236, 206, 166], [176, 116, 84]], [[206, 204, 212], [128, 128, 152]], [[250, 238, 214], [214, 164, 116]]];
export function leveret(P, r, k) {
  const [fur, dark] = COATS[k];
  for (const s of [-1, 1]) {
    P.wash(ell(s * 0.105, -0.76, 0.062, 0.2, s * 0.2), fur, { ew: 0.02, lw: 0.016 });
    P.wash(ell(s * 0.105, -0.74, 0.032, 0.14, s * 0.2), [232, 156, 140], { ew: 0.01, line: 0, bloom: 0 });
    P.dot(s * 0.142, -0.925, 0.032, [96, 66, 78], 0.95);
  }
  P.wash(ell(0, -0.2, 0.2, 0.22), fur, { box: [-0.42, 0], ew: 0.05, lw: 0.018 });
  P.wash(ell(0, -0.17, 0.11, 0.15), tone(fur, 0.5), { ew: 0.02, line: 0 });
  for (const s of [-1, 1]) { P.wash(ell(s * 0.13, -0.045, 0.1, 0.052, s * 0.1), tone(fur, 0.2), { ew: 0.02, lw: 0.014 }); P.wash(ell(s * 0.055, -0.2, 0.038, 0.085, s * 0.2), tone(fur, 0.12), { ew: 0.02, lw: 0.012 }); }
  P.wash(ell(0, -0.46, 0.185, 0.165), fur, { box: [-0.63, -0.3], ew: 0.04, lw: 0.018 });
  P.wash(blob([[-0.03, -0.62], [-0.17, -0.54], [-0.16, -0.42], [-0.05, -0.47]]), dark, { ew: 0.02, line: 0 });
  for (const s of [-1, 1]) { P.wash(ell(s * 0.125, -0.41, 0.036, 0.02), [236, 146, 124], { edge: 0, line: 0, bloom: 0 }); P.dot(s * 0.082, -0.465, 0.029, [62, 46, 62]); P.dot(s * 0.082 - 0.009, -0.476, 0.01, [255, 252, 236]); }
  P.dot(0, -0.415, 0.018, [150, 84, 84]);
}

// a rolled bale seen from its end; the scene turns it
export function bale(P, r) {
  const y = -0.42, R = 0.42, col = [230, 190, 108];
  P.wash(circ(0, y, R), col, { box: [y - R, y + R], ew: 0.07, light: 0.2 });
  P.stroke(spiral(0, y, R * 0.9, 4, 1, 0), [150, 102, 58], 0.75, 0.032);
  P.stroke(spiral(0, y, R * 0.88, 4, 1, 0.8), [255, 236, 176], 0.7, 0.022);
  for (let i = 0; i < 46; i++) { const a = r() * TAU; P.stroke(poly([[Math.cos(a) * R * 0.93, y + Math.sin(a) * R * 0.93], [Math.cos(a + 0.12) * R * (1.04 + r() * 0.13), y + Math.sin(a + 0.12) * R * (1.04 + r() * 0.13)]], false), pick(r, [[210, 166, 86], [250, 222, 146], [170, 122, 66]]), 0.95, 0.022); }
}

// the stone that remembers how far you once came
export function cairn(P, r) {
  let y = 0;
  for (const [w, h] of [[0.86, 0.3], [0.68, 0.26], [0.5, 0.24], [0.32, 0.2]]) { P.wash(ell((r() - 0.5) * 0.07, y - h / 2, w / 2, h / 2 + 0.02, (r() - 0.5) * 0.08), pick(r, [[156, 150, 160], [178, 166, 154], [136, 146, 164]]), { ew: 0.04, lw: 0.018, box: [y - h, y] }); y -= h; }
  P.stroke(spiral(0, -0.43, 0.09, 1.8, 1, 0), CREAM, 0.8, 0.022);
  P.stroke(poly([[0, y + 0.05], [0.02, y - 0.95]], false), [116, 82, 66], 0.95, 0.045);
  P.wash((g) => { g.beginPath(); g.moveTo(0.02, y - 0.93); g.quadraticCurveTo(0.32, y - 1.05, 0.72, y - 0.78); g.quadraticCurveTo(0.45, y - 0.7, 0.72, y - 0.5); g.quadraticCurveTo(0.3, y - 0.62, 0.02, y - 0.5); g.closePath(); }, [224, 122, 84], { ew: 0.04, lw: 0.016 });
  P.stroke(spiral(0.25, y - 0.74, 0.09, 1.6, 1, 0), CREAM, 0.95, 0.02);
}

export function lily(P, r) {
  for (let k = 0; k < 9; k++) { const a = -Math.PI * (0.06 + (k / 8) * 0.88); leaf(P.g, 0, -0.03, 0.27 - Math.abs(k - 4) * 0.012, a + Math.PI / 2, rgb(tone([244, 176, 186], 0.1 + (k % 2) * 0.35), 0.97)); }
  for (let k = 0; k < 5; k++) leaf(P.g, 0, -0.02, 0.17, (k - 2) * 0.42, rgb([255, 240, 230], 0.97));
  P.dot(0, -0.07, 0.04, GOLD);
}
