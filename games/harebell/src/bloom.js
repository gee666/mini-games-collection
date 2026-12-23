// How one picture turns into another. A drop of wet paint falls where the way
// leads on, and the new world spreads out of it over the old one with the
// ragged edge that a wash leaves when it runs into damp paper.
//
//   cut(g, x, y, r, turn)    keeps only what is inside the drop
//   hole(g, x, y, r, turn)   takes out what is inside the drop
//   rim(g, x, y, r, turn, a, col)  the pigment and light along its edge
//
// r is how far the drop surely covers. Its edge wanders on past that.

import { makeRng } from './rules.js?v=85b4c404';
import { TAU } from './paint.js?v=85b4c404';

const SIZE = 384, CORE = .62;   // the part of the drop that is solid, of half its size

export function makeBloom() {
  const drop = document.createElement('canvas'), edge = document.createElement('canvas');
  function paint() {
    const rnd = makeRng(23), n = SIZE; drop.width = drop.height = edge.width = edge.height = n;
    // fingers of water: slow waves round the edge with finer ones on them
    const waves = Array.from({ length: 11 }, (_, i) => [3 + i * 4 + Math.floor(rnd() * 3), rnd() * TAU, .034 / (1 + i * .2)]);
    const wild = (a) => waves.reduce((s, [k, p, m]) => s + Math.sin(a * k + p) * m, 0);
    const spots = Array.from({ length: 60 }, () => { const a = rnd() * TAU, d = CORE + .1 + rnd() * .22; return [Math.cos(a) * d, Math.sin(a) * d, .008 + rnd() * .03]; });
    const g = drop.getContext('2d'), e = edge.getContext('2d'), A = g.createImageData(n, n), B = e.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = (x + .5) / n * 2 - 1, w = (y + .5) / n * 2 - 1, d = Math.hypot(u, w), i = (y * n + x) * 4;
      let in_ = CORE + .13 + wild(Math.atan2(w, u)) - d;          // how far inside the shore of the drop
      if (d > CORE && d < .97) for (const [sx, sy, sr] of spots) in_ = Math.max(in_, sr - Math.hypot(u - sx, w - sy));
      const k = d < CORE ? 1 : Math.max(0, Math.min(1, in_ / .028 + .5)) * Math.max(0, Math.min(1, (.99 - d) / .03));
      A.data[i + 3] = 255 * k * k * (3 - 2 * k);
      const line = Math.exp(-(((in_ - .008) / .0075) ** 2)) * .8, pool = in_ > 0 ? Math.exp(-in_ / .07) * .3 : 0, haze = in_ <= 0 ? Math.exp(in_ / .025) * .14 : 0;
      B.data[i] = 255; B.data[i + 1] = 242; B.data[i + 2] = 212; B.data[i + 3] = 255 * Math.min(1, line + pool + haze) * Math.max(0, Math.min(1, (.99 - d) / .05));
    }
    g.putImageData(A, 0, 0); e.putImageData(B, 0, 0);
  }
  paint();
  const lay = (g, img, x, y, r, turn, op, al = 1) => { const R = r / CORE; g.save(); g.globalCompositeOperation = op; g.globalAlpha = al; g.translate(x, y); g.rotate(turn); g.drawImage(img, -R, -R, 2 * R, 2 * R); g.restore(); };
  return {
    paint, sheets: [drop, edge],
    cut: (g, x, y, r, turn) => lay(g, drop, x, y, r, turn, 'destination-in'),
    hole: (g, x, y, r, turn) => lay(g, drop, x, y, r, turn, 'destination-out'),
    // the bright shore of the drop, and spirals that unroll along it
    rim(g, x, y, r, turn, al, time = 0) {
      if (al <= 0) return;
      lay(g, edge, x, y, r, turn, 'source-over', al);
      const R = r / CORE * .78; g.save(); g.translate(x, y); g.lineCap = 'round'; g.strokeStyle = '#fff6da';
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * TAU + turn * 1.4, q = R * (.1 + .05 * Math.sin(i * 5)), dir = i % 2 ? 1 : -1, cx = Math.cos(a) * R, cy = Math.sin(a) * R;
        g.globalAlpha = al * .7; g.lineWidth = Math.max(1, q * .05); g.beginPath();
        for (let j = 0; j <= 34; j++) { const u = j / 34, b = a + time * dir + dir * u * TAU * 1.9; g.lineTo(cx + Math.cos(b) * q * u, cy + Math.sin(b) * q * u); }
        g.stroke();
      }
      g.restore();
    },
  };
}
