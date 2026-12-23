// The far country and the skies of the five farthest worlds. Used by vistas.js,
// which explains the three bands and what the helpers in `k` do.

import { TAU, CREAM, GOLD, rgb, tone, circ, ell, poly, blob, spiral } from './paint.js?v=51980154';
import { brushes } from './characters.js?v=51980154';
import { puffy, plait, round, straight, roundel, PINKS, BOW, INKS } from './afar.js?v=51980154';
import { mound, pickOf } from './vistas.js?v=51980154';

const { sin, cos, PI, max, min, abs } = Math;
const hash = (n) => { const h = sin(n * 127.1) * 43758.5453; return h - Math.floor(h); };

export const FARTHER = {
  blossom(P, k) {
    const { r, W, H, S, layer, twice, wash, stroke, each, curlAt } = k;
    if (!layer) {
      // steep mountains with snow on their heads, standing in mist
      each(5, (x, i) => { const h = (58 + r() * 34) * S, w = (24 + r() * 12) * S, y = H - h, c = tone([146, 138, 204], (r() - .5) * .24); twice(x, w * 2.4, () => {
        const cone = (q) => { q.beginPath(); q.moveTo(-w * 2.3, H + 9); q.bezierCurveTo(-w * .9, H - h * .2, -w * .42, y + h * .3, -w * .24, y); q.quadraticCurveTo(0, y + h * .04, w * .24, y); q.bezierCurveTo(w * .42, y + h * .3, w * .9, H - h * .2, w * 2.3, H + 9); q.closePath(); };
        wash(cone, c, { box: [y, H], light: .26 }); wash((q) => { q.beginPath(); q.moveTo(-w * .24, y); q.quadraticCurveTo(0, y + h * .04, w * .24, y); q.quadraticCurveTo(w * .34, y + h * .18, w * .5, y + h * .3); q.lineTo(w * .26, y + h * .24); q.lineTo(w * .1, y + h * .38); q.lineTo(-w * .08, y + h * .22); q.lineTo(-w * .26, y + h * .34); q.lineTo(-w * .5, y + h * .3); q.quadraticCurveTo(-w * .34, y + h * .18, -w * .24, y); q.closePath(); }, [255, 246, 244], { line: .3, ew: 2 * S });
        for (let j = 1; j < 4; j++) stroke((q) => { q.beginPath(); q.moveTo(-w * (.4 + j * .3), y + h * (.3 + j * .15)); q.quadraticCurveTo(0, y + h * (.4 + j * .16), w * (.4 + j * .3), y + h * (.3 + j * .15)); }, CREAM, .3, .9); curlAt(0, y + h * .5, w * .2, i % 2 ? 1 : -1, CREAM, .55, .9);
      }); });
      for (let i = 0; i < 9; i++) { const y = (62 + r() * 30) * S, l = (24 + r() * 26) * S; twice(r() * W, l, () => wash(ell(0, y, l, 2.6 * S), [255, 232, 228], { alpha: .62, line: 0, edge: .2, bloom: .4 })); }
      return;
    }
    const tree = (x, y, s, c) => { stroke(poly([[x, y + S], [x + s * .1, y - s * 1.1]], false), [112, 78, 92], .9, max(.7, s / S * .1)); wash(puffy(x + s * .1, y - s * .9, s * 1.1, s * .8, 5), c, { ew: .8 * S, line: .3, box: [y - s * 2, y - s * .8] }); curlAt(x + s * .1, y - s * 1.25, s * .32, 1, CREAM, .85, .7); };
    const base = layer === 1 ? [148, 176, 186] : [150, 188, 134];
    each(5 + layer, (x, i) => { const R = (44 + r() * 50) * S, top = (52 + layer * 8 + r() * 16) * S; mound(k, x, R, top, tone(base, (r() - .5) * .22), () => {
      for (let q = 1; q < 5; q++) stroke((c) => { c.beginPath(); c.arc(0, top + R + q * 7 * S, R, PI * 1.22, PI * 1.78); }, CREAM, .4, .8);
      curlAt(R * .12, top + 17 * S, 6 * S, i % 2 ? 1 : -1, CREAM, .6, .9);
      for (let q = 0; q < 6 + layer * 2; q++) { const a = -PI / 2 + ((q + r() * .7) / (5 + layer * 2) - .5) * 1.25; tree(cos(a) * R, top + R + sin(a) * R, (4 + layer * 1.6) * S * (.75 + r() * .6), pickOf(r, PINKS)); }
      if ((i + layer) % 3 === 0) {      // a tower of roofs that turn up
        const s = (2.6 + layer * 1.2) * S; for (let q = 0; q < 3; q++) { const y = top + 2 * S - q * s * 1.75, w = s * (1.9 - q * .4); wash(poly([[-w * .5, y], [-w * .5, y - s * 1.2], [w * .5, y - s * 1.2], [w * .5, y]]), [250, 234, 214], { ew: .6 * S, line: .3 }); wash((c) => { c.beginPath(); c.moveTo(-w * 1.15, y - s * 1.2); c.quadraticCurveTo(-w * .5, y - s * 1.25, -w * .3, y - s * 1.95); c.lineTo(w * .3, y - s * 1.95); c.quadraticCurveTo(w * .5, y - s * 1.25, w * 1.15, y - s * 1.2); c.quadraticCurveTo(0, y - s * .9, -w * 1.15, y - s * 1.2); c.closePath(); }, [206, 86, 78], { ew: .6 * S, line: .35 }); P.dot(0, y - s * .55, s * .2, GOLD); }
      }
    }); });
  },

  dunes(P, k) {
    const { r, W, H, S, layer, twice, wash, stroke, each, curlAt } = k;
    // a dune: a long back, a crest that rolls over, a hollow in its lee
    const dune = (x, y, L, A, col, d, more) => twice(x, L * 1.4, () => { const X = (u) => u * d; wash((q) => { q.beginPath(); q.moveTo(X(-L * 1.3), H + 9); q.lineTo(X(-L * 1.3), y + A * 1.3); q.bezierCurveTo(X(-L * .6), y + A * 1.1, X(-L * .3), y, X(L * .12), y); q.bezierCurveTo(X(L * .3), y + A * .02, X(L * .34), y + A * .26, X(L * .22), y + A * .34); q.bezierCurveTo(X(L * .4), y + A * .9, X(L * .8), y + A * 1.2, X(L * 1.3), y + A * 1.3); q.lineTo(X(L * 1.3), H + 9); q.closePath(); }, col, { box: [y, y + A * 2.4], light: .26 });
      wash((q) => { q.beginPath(); q.moveTo(X(L * .12), y); q.bezierCurveTo(X(L * .3), y + A * .02, X(L * .34), y + A * .26, X(L * .22), y + A * .34); q.bezierCurveTo(X(L * .4), y + A * .9, X(L * .8), y + A * 1.2, X(L * 1.3), y + A * 1.3); q.lineTo(X(L * .3), y + A * 2.4); q.bezierCurveTo(X(L * .1), y + A * 1.4, X(-L * .1), y + A * .6, X(L * .12), y); q.closePath(); }, tone(col, -.2), { alpha: .55, line: 0, edge: .3 });
      curlAt(X(L * .13), y + A * .24, A * .2, d, CREAM, .9, 1.1, 2, PI * 1.5); for (let q = 1; q < 6; q++) stroke((c) => { c.beginPath(); c.moveTo(X(-L * (1.1 - q * .06)), y + A * (1.2 + q * .22)); c.bezierCurveTo(X(-L * .5), y + A * (1.0 + q * .2), X(-L * .24), y + A * q * .2, X(L * .02), y + A * (.06 + q * .2)); }, CREAM, .5 - q * .06, .8); if (more) more(X); });
    if (!layer) {
      // table mountains in bands of red, and a white town at the foot of them
      each(5, (x) => { const h = (34 + r() * 34) * S, w = (22 + r() * 20) * S, y = 84 * S - h, c = tone([188, 116, 148], (r() - .5) * .24); twice(x, w * 1.5, () => { const sh = blob([[-w * 1.3, H], [-w * 1.0, y + h * .6], [-w * .8, y + h * .1], [-w * .7, y], [w * .7, y], [w * .84, y + h * .14], [w * 1.04, y + h * .6], [w * 1.36, H]]); wash(sh, c, { box: [y, H], light: .24 }); P.g.save(); sh(P.g); P.g.clip(); for (let q = 1; q < 7; q++) stroke((g) => { g.beginPath(); g.moveTo(-w * 1.4, y + h * q * .14); g.quadraticCurveTo(0, y + h * (q * .14 - .04), w * 1.4, y + h * (q * .14 + .03)); }, q % 2 ? [255, 208, 180] : [122, 66, 116], .4, q % 2 ? 2 : .9); P.g.restore(); curlAt(0, y + h * .36, w * .16, 1, CREAM, .75, 1); }); });
      each(3, (x) => twice(x, 30 * S, () => { for (let i = 0; i < 9; i++) { const u = (i - 4) * 5 * S, h = (8 + r() * 13) * S, w = (2.6 + r() * 1.6) * S, y = 82 * S, c = [255, 240, 214], o = { ew: .8 * S, line: .35 }; wash(poly([[u - w, y], [u - w, y - h], [u + w, y - h], [u + w, y]]), tone(c, -r() * .1), o); if (i % 2) wash((g) => { g.beginPath(); g.moveTo(u - w, y - h); g.bezierCurveTo(u - w * 1.5, y - h - w * 1.3, u - w * .2, y - h - w * 1.5, u, y - h - w * 2.3); g.bezierCurveTo(u + w * .2, y - h - w * 1.5, u + w * 1.5, y - h - w * 1.3, u + w, y - h); g.closePath(); }, pickOf(r, [[58, 144, 152], [226, 122, 84], [240, 186, 92]]), o); P.dot(u, y - h * .6, w * .3, [122, 70, 100], .9); } }));
      wash((c) => { c.beginPath(); c.rect(-9, 82 * S, W + 18, H); }, [226, 164, 150], { line: 0, edge: 0 }); return;
    }
    const col = layer === 1 ? [232, 150, 118] : [240, 170, 116];
    each(5 + layer, (x, i) => { const L = (40 + r() * 26) * S, A = (20 + r() * 12) * S, y = (44 + layer * 13 + r() * 12) * S, d = r() < .5 ? -1 : 1; dune(x, y, L, A, tone(col, (r() - .5) * .22), d, (X) => {
      if (i % 3 === 0 && layer === 1) for (let q = 0; q < 5; q++) {      // a caravan along the back of it
        const u = -L * (.14 + q * .13), py = y + A * (.16 + q * .22) - q * .4 * S, s = 1.5 * S, c = [116, 58, 84]; stroke((g) => { g.beginPath(); for (const e of [-.8, -.4, .5, .9]) { g.moveTo(X(u + e * s), py - s); g.lineTo(X(u + e * s), py + s * .6); } }, c, .95, .5); wash((g) => { g.beginPath(); g.moveTo(X(u - s * 1.2), py - s * .8); g.quadraticCurveTo(X(u - s * .6), py - s * 1.7, X(u - s * .2), py - s * 1.6); g.quadraticCurveTo(X(u), py - s * 2.9, X(u + s * .4), py - s * 1.6); g.quadraticCurveTo(X(u + s * 1.3), py - s * 1.5, X(u + s * 1.3), py - s * 2.9); g.lineTo(X(u + s * 2), py - s * 2.8); g.quadraticCurveTo(X(u + s * 1.9), py - s * .8, X(u + s * .8), py - s * .7); g.closePath(); }, c, { ew: .3 * S, line: 0 }); P.dot(X(u + .1 * s), py - s * 2, s * .4, q % 2 ? GOLD : [58, 154, 158]);
      }
      if (layer === 2 && i % 2) for (let q = 0; q < 3; q++) { const u = X(L * (.5 + q * .16)), py = y + A * (1.08 + q * .05), h = (11 + r() * 7) * S, lean = (r() - .5) * 5 * S; stroke((g) => { g.beginPath(); g.moveTo(u, py + 2 * S); g.quadraticCurveTo(u, py - h * .6, u + lean, py - h); }, [138, 84, 82], 1, 1.1); for (let e = -3; e <= 3; e++) stroke((g) => { const a = e * .52; g.beginPath(); g.moveTo(u + lean, py - h); g.quadraticCurveTo(u + lean + sin(a) * 4 * S, py - h - 4.4 * S * cos(a * .6), u + lean + sin(a) * 7 * S, py - h + abs(e) * 1.6 * S - 1.4 * S); }, e % 2 ? [74, 136, 108] : [112, 162, 106], 1, 1.5); P.dot(u + lean, py - h + S, .9 * S, [236, 130, 70]); }
    }); });
  },

  ember(P, k) {
    const { g, r, W, H, S, layer, twice, wash, stroke, each, curlAt } = k, hot = [255, 176, 86];
    if (!layer) {
      each(5, (x, i) => { const h = (48 + r() * 30) * S, w = (30 + r() * 12) * S, y = H - h, c = tone([104, 58, 104], (r() - .5) * .22); twice(x, w * 2, () => {
        for (let q = 0; q < 4; q++) { const R = (4.5 + q * 2.6) * S, px = sin(q * 1.3 + i) * 5 * S, py = y - (3 + q * 6.4) * S; if (py < R) continue; wash(circ(px, py, R), [196, 112, 130], { alpha: .6 - q * .1, ew: 1.4 * S, line: .2 }); curlAt(px, py, R * .72, i % 2 ? 1 : -1, [255, 214, 186], .75, .9); }
        const glow = g.createRadialGradient(0, y, 0, 0, y, 20 * S); glow.addColorStop(0, 'rgba(255,186,96,.95)'); glow.addColorStop(1, 'rgba(255,120,70,0)'); g.fillStyle = glow; g.fillRect(-20 * S, y - 20 * S, 40 * S, 40 * S);
        wash((q) => { q.beginPath(); q.moveTo(-w * 1.8, H + 9); q.bezierCurveTo(-w * .7, H - h * .25, -w * .34, y + h * .35, -w * .2, y); q.quadraticCurveTo(0, y + h * .07, w * .2, y); q.bezierCurveTo(w * .34, y + h * .35, w * .7, H - h * .25, w * 1.8, H + 9); q.closePath(); }, c, { box: [y, H], light: .2 }); wash(ell(0, y + h * .015, w * .2, 1.5 * S), hot, { ew: S, line: .4 });
        for (const s of [-1, .25, 1]) { const run = (q) => { q.beginPath(); q.moveTo(s * w * .1, y + h * .03); q.bezierCurveTo(s * w * .24, y + h * .3, s * w * .04, y + h * .45, s * w * .5, y + h * .74); }; stroke(run, [232, 82, 62], .9, 2); stroke(run, [255, 208, 120], .95, .8); }
      }); }); return;
    }
    if (layer === 1) each(15, (x) => { const h = (18 + r() * 32) * S, n = 3 + (r() * 3 | 0), c = tone([88, 58, 104], r() * .16); twice(x, 16 * S, () => { for (let i = 0; i < n; i++) { const u = (i - n / 2) * 3.8 * S, q = h * (.6 + .4 * sin((i + 1) / n * PI) * (.7 + r() * .5)); wash(poly([[u - 1.9 * S, H], [u - 1.9 * S, 76 * S - q], [u, 74.6 * S - q], [u + 1.9 * S, 76 * S - q], [u + 1.9 * S, H]]), tone(c, i % 2 * .12), { ew: .9 * S, line: .3, box: [76 * S - q, H] }); } }); });
    const base = layer === 1 ? [92, 56, 92] : [78, 50, 84];
    each(5 + layer, (x, i) => { const R = (36 + r() * 46) * S, top = (62 + layer * 5 + r() * 14) * S; mound(k, x, R, top, tone(base, (r() - .5) * .2), () => {
      curlAt(R * .06, top + 13 * S, 6.4 * S, i % 2 ? 1 : -1, [255, 128, 70], .95, 1.5, 2.3); curlAt(R * .06, top + 13 * S, 6.4 * S, i % 2 ? 1 : -1, [255, 220, 150], .9, .55, 2.3);
      for (const s of [-1, 1]) stroke((c) => { c.beginPath(); c.moveTo(s * 7 * S, top + 13 * S); c.lineTo(s * 13 * S, top + 17 * S); c.lineTo(s * 17 * S, top + 14 * S); c.lineTo(s * 24 * S, top + 24 * S); }, [255, 128, 70], .75, .9);
      for (let q = 0; q < 2 + layer * 2; q++) { const a = -PI / 2 + (r() - .5) * 1.1, px = cos(a) * R, py = top + R + sin(a) * R, s = (5 + layer * 2.4) * S * (.7 + r() * .6); stroke(poly([[px, py + S], [px, py - s]], false), [60, 40, 70], 1, 1); for (const [u, l, c] of [[-.45, 1.1, [232, 80, 74]], [.45, 1.2, [255, 154, 72]], [0, 1.7, [255, 190, 90]]]) wash((d) => { const bx = px + u * s, by = py - s * .7; d.beginPath(); d.moveTo(bx, by); d.bezierCurveTo(bx - s * .6, by - s * .1, bx - s * .4, by - s * l * .6, bx, by - s * l); d.bezierCurveTo(bx + s * .4, by - s * l * .6, bx + s * .6, by - s * .1, bx, by); }, c, { ew: .8 * S, line: .3 }); }
    }); });
  },

  aloft(P, k) {
    const { r, W, H, S, layer, twice, wash, stroke, each, curlAt } = k, soft = { bloom: .5, line: .3, light: .2 }, ink = [168, 140, 204];
    const heap = (x, y, R, c, n = 3) => twice(x, R * 2.2, () => { for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * R * .95, q = R * (.7 + .5 * sin((i + 1) / (n + 1) * PI)); wash(puffy(u, y + R * .3, q, q * .95, 6, 1.3, .5), tone(c, (i % 2) * .16), { ...soft, box: [y - R, y + R * .4], ew: 2 * S }); } curlAt(0, y - R * .3, R * .34, 1, ink, .6, .9); curlAt(R * .9, y, R * .22, -1, ink, .5, .7); });
    if (!layer) {
      // towers of cloud as high as mountains
      each(6, (x, i) => { const c = tone([[222, 200, 246], [255, 208, 206], [212, 206, 255]][i % 3], r() * .16), n = 3 + (r() * 3 | 0); for (let q = 0; q < n; q++) heap(x + sin(q * 2 + i) * 5 * S, (88 - q * 15) * S, (21 - q * 3) * S, tone(c, q * .13), 3); });
      wash((c) => { c.beginPath(); c.rect(-9, 90 * S, W + 18, H); }, [240, 214, 226], { line: 0, edge: 0, bloom: .5 }); return;
    }
    if (layer === 1) each(4, (x, i) => { const y = (46 + r() * 16) * S, w = (15 + r() * 7) * S; twice(x, w * 1.6, () => {      // islands with somebody's castle on them
      stroke((c) => { c.beginPath(); c.moveTo(w * .7, y); c.quadraticCurveTo(w * .86, y + 4 * S, w * .84, y + 26 * S); }, [214, 240, 250], .95, 2.2);
      wash(blob([[-w, y], [-w * .66, y + w * .5], [-w * .1, y + w * 1.15], [w * .5, y + w * .55], [w, y], [0, y - S]]), [170, 128, 168], { ew: 1.6 * S, box: [y, y + w] }); curlAt(-w * .1, y + w * .42, w * .2, 1, CREAM, .8, .9); wash(blob([[-w * 1.05, y + S], [-w * .7, y - 3 * S], [0, y - 4.4 * S], [w * .7, y - 3 * S], [w * 1.05, y + S], [0, y + 2.4 * S]]), [146, 192, 142], { ew: S });
      const o = { ew: .8 * S, line: .35 }; if (i % 2) for (const [u, h, q] of [[-.42, 13, 2.6], [.1, 20, 3], [.5, 11, 2.4]]) { const px = u * w, py = y - 2.6 * S; wash(poly([[px - q * S, py], [px - q * S, py - h * S], [px + q * S, py - h * S], [px + q * S, py]]), [255, 240, 224], o); wash(poly([[px - q * 1.35 * S, py - h * S], [px, py - (h + q * 2.8) * S], [px + q * 1.35 * S, py - h * S]]), u > .3 ? [110, 144, 210] : [230, 118, 108], o); P.dot(px, py - h * .62 * S, .9 * S, GOLD); }
      else for (const [u, q, c] of [[-.5, 5, [126, 182, 142]], [.05, 7.4, [246, 184, 190]], [.52, 4.6, [160, 196, 130]]]) { const px = u * w, py = y - 3 * S; stroke(poly([[px, py + S], [px, py - q * 1.3 * S]], false), [128, 92, 104], 1, .9); wash(circ(px, py - q * 1.9 * S, q * S), c, { ew: 1.2 * S, line: .35 }); curlAt(px, py - q * 1.9 * S, q * .6 * S, 1, CREAM, .8, .8); }
    }); });
    each(8 - layer, (x, i) => heap(x, (80 + layer * 5 + r() * 9) * S, (15 + layer * 5 + r() * 6) * S, layer === 1 ? [232, 212, 240] : tone([246, 228, 238], r() * .3), 3));
    wash((c) => { c.beginPath(); c.rect(-9, 94 * S, W + 18, H); }, layer === 1 ? [232, 212, 240] : [244, 226, 238], { line: 0, edge: 0, bloom: .5 });
  },

  vellum(P, k) {
    const { r, W, H, S, layer, twice, wash, stroke, each, curlAt } = k, [LAPIS, VERMIL, VERD, GILT] = INKS;
    if (!layer) {
      // hills ruled with a compass and filled with bands of plaiting
      each(6, (x, i) => { const R = (38 + r() * 22) * S, top = (30 + r() * 24) * S, c = [[128, 152, 196], [208, 138, 118], [138, 178, 158]][i % 3]; twice(x, R * 1.1, () => { const y = top + R; wash(circ(0, y, R), c, { box: [top, H], light: .2 }); stroke(circ(0, y, R - 1.6 * S), GILT, 1, 1.1); wash(circ(0, y, R - 10 * S), tone(c, .45), { ew: 1.4 * S, line: .5 }); plait(P, round(0, y, R - 6 * S, PI * 1.03, PI * 1.97), 20, 2 * S, 1.2 * S, CREAM, tone(GILT, .1), tone(c, -.55)); curlAt(0, y - R * .34, R * .3, i % 2 ? 1 : -1, tone(c, -.3), .85, 1.6, 2.6); for (const s of [-1, 1]) curlAt(s * R * .44, y - R * .2, R * .14, s, VERMIL, .8, 1); }); }); return;
    }
    if (layer === 1) {
      each(6, (x, i) => mound(k, x, (52 + r() * 40) * S, (56 + r() * 12) * S, tone([VERD, LAPIS, [214, 160, 92]][i % 3], .42), () => curlAt(0, 82 * S, 8 * S, i % 2 ? 1 : -1, CREAM, .85, 1.3, 2.4)));
      each(5, (x, i) => twice(x, 16 * S, () => { const y = 74 * S; if (i % 2) { plait(P, straight(0, y, 0, y - 16 * S), 5, 1.5 * S, 1 * S, INKS[i % 3], GILT); roundel(P, 0, y - 24 * S, 9.4 * S, i); }
        else { const w = 4.6 * S, h = 26 * S, c = INKS[(i / 2) % 3 | 0], o = { ew: .9 * S, line: .5 }; wash(poly([[-w * 2.4, y + 6 * S], [-w * 2.4, y - h * .4], [w * 2.4, y - h * .4], [w * 2.4, y + 6 * S]]), CREAM, o); wash(poly([[-w * 2.7, y - h * .38], [-w * 1.9, y - h * .66], [w * 1.9, y - h * .66], [w * 2.7, y - h * .38]]), VERMIL, o); wash(poly([[-w, y + 6 * S], [-w * .86, y - h], [w * .86, y - h], [w, y + 6 * S]]), [250, 232, 190], o); wash(poly([[-w * 1.14, y - h], [0, y - h - w * 2.6], [w * 1.14, y - h]]), c, o); plait(P, straight(0, y, 0, y - h * .72), 5, w * .34, w * .22, c, GILT); P.dot(0, y - h * .86, w * .26, VERMIL); for (const s of [-1, 1]) P.dot(s * w * 1.7, y - h * .16, w * .3, LAPIS); } }));
      return;
    }
    // the near bank: a vine that rolls along the foot of the page
    each(6, (x, i) => mound(k, x, (60 + r() * 34) * S, (78 + r() * 6) * S, tone([232, 206, 148], (r() - .5) * .12), () => {}));
    const n = 9, L = W / n; for (let i = 0; i < n; i++) { const x = (i + .5) * L, d = i % 2 ? 1 : -1, R = min(L * .4, 12 * S), y = 72 * S + d * 2 * S, c = [VERD, LAPIS, VERMIL][i % 3]; twice(x, L, () => {
      stroke((q) => { q.beginPath(); q.moveTo(-L * .55, 88 * S); q.quadraticCurveTo(-L * .2, 92 * S, 0, y + R * d * -1 + (d > 0 ? 0 : 0)); }, VERD, 0, 1); const v = spiral(0, y, R, 2.3, d, PI * .5); stroke(v, tone(c, -.45), .9, 2.4); stroke(v, c, 1, 1.6); stroke((q) => { q.beginPath(); q.moveTo(cos(PI * .5 + d * 2.3 * TAU) * R, y + sin(PI * .5 + d * 2.3 * TAU) * R); q.quadraticCurveTo(d * -R * .4, y + R * 1.5, d * L * .5, 90 * S); }, c, 1, 1.6);
      P.dot(0, y, 1.6 * S, GILT); for (let q = 0; q < 6; q++) { const a = q / 6 * TAU + i, px = cos(a) * (R + 2 * S), py = y + sin(a) * (R + 2 * S); if (q % 2) wash(ell(px, py, 2.4 * S, 1.1 * S, a + .6), q === 3 ? GILT : tone(VERD, .2), { ew: .5 * S, line: .5 }); else P.dot(px, py, .9 * S, VERMIL); } for (let q = 0; q < 14; q++) { const a = q / 14 * TAU; P.dot(cos(a) * (R + 4.4 * S), y + sin(a) * (R + 4.4 * S), .34 * S, VERMIL, .9); }
    }); }
  },
};

// The plaited wheel that stands round the sun over the painted page.
export function wheel(P) {
  const y = -2.14, [LAPIS, VERMIL, , GILT] = INKS;
  P.wash((g) => { circ(0, y, 2.1)(g); g.moveTo(1.36, y); g.arc(0, y, 1.36, 0, TAU, true); }, LAPIS, { ew: .08 }); for (const q of [2.08, 1.38]) P.stroke(circ(0, y, q), GILT, 1, .06); plait(P, round(0, y, 1.73), 32, .17, .11, GILT, VERMIL, [30, 40, 86]);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; roundel(P, cos(a) * 1.74, y + sin(a) * 1.74, .37, i); } for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; P.dot(cos(a) * 2.22, y + sin(a) * 2.22, .026, VERMIL, .95); }
}

export const farlife = (sp) => ({
  // paper carp swim on their strings, and petals go by in a long ribbon
  blossom(g, v, P, time) {
    const H = v.crestY + v.drop, S = min(v.W, v.H * 1.1), dim = 1 - .35 * P.night;
    for (let i = 0; i < 60; i++) { const u = (time * .038 + i / 60 + hash(i) * .02) % 1, a = u * 8, x = v.W * (u * 1.24 - .12), y = H * (.36 + .17 * sin(a) + .16 * u + .07 * (hash(i * 3) - .5)), s = S * (.005 + .006 * hash(i * 9)); g.save(); g.translate(x, y); g.rotate(time * (1 + hash(i)) + i); g.globalAlpha = .92 * sin(u * PI) ** .5 * dim; g.fillStyle = ['#ffd3da', '#f7a9bb', '#fff0ee'][i % 3]; g.beginPath(); g.ellipse(0, 0, s * 1.4, s * (.3 + .6 * abs(sin(time * 2 + i))), 0, 0, TAU); g.fill(); g.restore(); }
    [[.2, .3, '#e4604f', '#ffd9a8', 1], [.72, .22, '#4f79c4', '#ffe9c4', .86], [.5, .5, '#f29a3e', '#fff0cf', .62], [.9, .52, '#e87f9b', '#ffeadf', .58]].forEach(([fx, fy, c, belly, k], i) => {
      const s = S * .17 * k, x = v.W * (fx + .025 * sin(time * .4 + i * 2)), y = H * (fy + .03 * sin(time * .7 + i)), n = 15, at = (t) => [x + s * (t - .3), y + sin(t * 5 - time * 3 + i) * s * .1 * t], w = (t) => s * (.13 * sin(PI * min(1, t * .8 + .24)) + (t > .86 ? (t - .86) * .9 : 0));
      g.globalAlpha = .96 * dim; g.strokeStyle = 'rgba(120,90,110,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(...at(0)); g.quadraticCurveTo(x - s * .7, y + s * .5, x - s * .9, H + 30); g.stroke();
      const shape = (lo) => { g.beginPath(); for (let j = 0; j <= n; j++) { const [px, py] = at(j / n); g.lineTo(px, py - w(j / n)); } for (let j = n; j >= 0; j--) { const [px, py] = at(j / n); g.lineTo(px, py + (lo ? -w(j / n) * .1 : w(j / n))); } g.closePath(); };
      g.fillStyle = belly; shape(false); g.fill(); g.fillStyle = c; shape(true); g.fill(); g.strokeStyle = 'rgba(90,58,80,.5)'; shape(false); g.stroke(); g.strokeStyle = belly; g.lineWidth = max(1, s * .016); for (let j = 3; j < n - 2; j += 2) { const [px, py] = at(j / n), q = w(j / n); g.beginPath(); g.arc(px, py - q * .35, q * .5, -PI * .5, PI * .5); g.stroke(); }
      const [ex, ey] = at(.1); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, ey - w(.1) * .3, s * .034, 0, TAU); g.fill(); g.fillStyle = '#33284a'; g.beginPath(); g.arc(ex, ey - w(.1) * .3, s * .017, 0, TAU); g.fill();
    }); g.globalAlpha = 1;
  },
  // balloons ride over the sand
  dunes(g, v, P, time) {
    const H = v.crestY + v.drop, S = min(v.W, v.H * 1.1);
    for (const [i, fx, fy, k] of [[0, .16, .34, 1], [1, .8, .3, .82], [2, .5, .2, .56], [3, 1.02, .5, .48], [4, .34, .56, .42]]) { const b = sp.balloon[i % 3], u = ((fx + time * .006 * (1 + i * .2)) % 1.3 + 1.3) % 1.3 - .15, x = v.W * u, y = H * (fy + .025 * sin(time * .5 + i * 2)), h = S * .27 * k, w = h * b.w / b.h; g.save(); g.translate(x, y); g.rotate(.05 * sin(time * .6 + i)); g.globalAlpha = 1 - .3 * P.night; g.drawImage(b.cv, 0, 0, b.cv.width, b.cv.height * .84, -w / 2, -h * .42, w, h * .84); if (P.night > .1) { g.globalAlpha = P.night * (.6 + .3 * sin(time * 2 + i)); g.drawImage(sp.glow, -w * .8, -h * .55, w * 1.6, w * 1.6); } g.restore(); } g.globalAlpha = 1;
  },
  // a bird of fire flies rings over the mountains, and sparks go up
  ember(g, v, P, time) {
    const H = v.crestY + v.drop, W = v.W, S = min(W, v.H * 1.1); g.lineCap = 'round';
    for (let i = 0; i < 6; i++) { const x = W * [.12, .88, .5, .28, .7, .02][i], y = H * [.2, .16, .08, .42, .4, .5][i], r = S * (.07 + .05 * hash(i)), d = i % 2 ? 1 : -1; g.strokeStyle = `rgba(255,${150 + i * 10},${120 + i * 8},${.26 + .1 * sin(time * .5 + i)})`; g.lineWidth = S * .012; g.beginPath(); for (let j = 0; j <= 50; j++) { const u = j / 50, a = i + time * .1 * d + d * u * 2.5 * TAU; g.lineTo(x + cos(a) * r * u, y + sin(a) * r * u * .8); } g.stroke(); }
    for (let i = 0; i < 46; i++) { const t = (time * (.05 + .05 * hash(i)) + hash(i * 9)) % 1, x = W * (hash(i * 4) + .05 * sin(time * .8 + i) * t), y = H * (1.02 - t), r = S * (.007 + .009 * hash(i * 2)); g.globalAlpha = sin(t * PI) * (.55 + .45 * sin(time * 5 + i)); g.drawImage(sp.glow, x - r * 2, y - r * 2, r * 4, r * 4); g.fillStyle = '#ffe2a0'; g.beginPath(); g.arc(x, y, r * .24, 0, TAU); g.fill(); }
    const a = time * .34, at = (t) => [W * (.5 + .4 * cos(a - t)), H * (.36 + .15 * sin((a - t) * 2))], [x, y] = at(0), [x2, y2] = at(.05), dir = x > x2 ? 1 : -1, s = S * .0021, beat = sin(time * 5), { path, oval, curl } = brushes(g);
    g.globalAlpha = .9; g.drawImage(sp.glow, x - S * .24, y - S * .24, S * .48, S * .48); g.globalAlpha = 1;
    for (let q = -2; q <= 2; q++) { for (const [c, w] of [['#d8443f', 9], ['#ff9a48', 6], ['#ffe09a', 2]]) { g.strokeStyle = c; g.lineWidth = w * s * (1 - abs(q) * .12); g.beginPath(); for (let j = 0; j <= 20; j++) { const [px, py] = at(j * .021); g.lineTo(px, py + q * j * s * 1.5 + sin(j * .5 - time * 4 + q) * j * s * .55); } g.stroke(); } const [ex, ey] = at(.42); g.fillStyle = '#ffd77e'; g.beginPath(); g.arc(ex, ey + q * 30 * s + sin(10 - time * 4 + q) * 11 * s, 6 * s, 0, TAU); g.fill(); }
    g.save(); g.translate(x, y); g.rotate(Math.atan2(y - y2, abs(x - x2)) * dir * .6); g.scale(s * dir, s);
    for (const [d, c, c2] of [[.7, '#c23a44', '#ff8a48'], [1, '#ff7a3e', '#ffd47a']]) { const l = -58 * beat * d; path(c, [[-14, 0], [-34, l * .5 - 14, -58 * d, l - 12], [-40, l * .7 + 8, -46 * d, l * .8 + 16], [-24, l * .4 + 14, -28 * d, l * .5 + 24], [-6, 12, 14, 4]], '#8c2f3f', 1.2); path(c2, [[-8, 2], [-28, l * .5 - 6, -48 * d, l - 6], [-28, l * .5 + 6, 8, 5]]); }
    path('#ff8f45', [[34, -10], [18, -16, -10, -14, -26, 2], [-8, 16, 16, 12, 34, -10]], '#a33a3c', 1.3); path('#ffe3a0', [[28, -5], [10, 0, -6, 2, -16, 5], [4, 12, 18, 8, 28, -5]]); oval(35, -13, 8.5, 7.5, '#ff8f45', 0, '#a33a3c'); path('#ffe08a', [[42, -15], [54, -12], [42, -9]]); oval(37, -14.5, 1.7, 1.7, '#3a1f36'); for (let i = 0; i < 3; i++) path(null, [[32, -19], [28 - i * 5, -30 + i * 2, 20 - i * 6, -31 + i * 6]], '#ffd77e', 2); curl(4, -2, 8, '#fff0c4', time * .3, 1.7); g.restore();
  },
  // ships with striped sails, and a ribbon kite as long as the sky
  aloft(g, v, P, time) {
    const H = v.crestY + v.drop, W = v.W, S = min(W, v.H * 1.1), dim = 1 - .25 * P.night, { path, curl, oval } = brushes(g); g.lineCap = 'round';
    for (const [c, w] of [['#a86fc0', .034], ['#ffd1c4', .024]]) { g.strokeStyle = c; g.globalAlpha = .85 * dim; for (let j = 0; j < 36; j++) { const f = (t) => { const a = time * .5 - t * 3.4; return [W * (.5 + .52 * sin(a * .5) - t * .1), H * (.5 + .14 * sin(a * 1.3) + .06 * sin(a * 3))]; }, [x, y] = f(j / 36), [x2, y2] = f((j + 1) / 36); g.lineWidth = S * w * (1 - j / 40) ** .8; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); } }
    { const a = time * .5, x = W * (.5 + .52 * sin(a * .5)), y = H * (.5 + .14 * sin(a * 1.3) + .06 * sin(a * 3)), q = S * .042; g.globalAlpha = dim; g.drawImage(sp.star[0].cv, x - q, y - q, q * 2, q * 2); }
    for (const [i, fx, fy, k, dir] of [[0, .1, .28, 1, 1], [1, .75, .16, .66, -1], [2, .5, .44, .46, 1]]) {
      const u = ((fx + dir * time * .011 * (1 + i * .3)) % 1.5 + 1.5) % 1.5 - .25, x = W * u, y = H * (fy + .02 * sin(time * .8 + i * 2)), s = S * .0034 * k, puff = 4 * sin(time * 1.2 + i), col = ['#e36a5c', '#5c87cf', '#e9a745'][i];
      g.save(); g.translate(x, y); g.rotate(.04 * sin(time * .8 + i)); g.scale(s * dir, s); g.globalAlpha = dim;
      path(null, [[0, 18], [0, -46]], '#8a5c56', 2.6); path('#fff3da', [[-24, -40], [4, -44, 30, -38], [42 + puff, -18, 30, 6], [4, 2, -24, 6], [-10 + puff, -18, -24, -40]], '#7c5a6c', 1.2); for (const o of [-13, 5, 22]) path(col, [[o - 4, -41], [o + 10 + puff, -18, o - 4, 3], [o + 4, 3], [o + 18 + puff, -18, o + 4, -41]]); curl(9 + puff, -19, 9, '#fffdf0', 0, 2);
      path(col, [[0, -46], [-12, -54 + puff, -26, -50], [-14, -46 + puff, 0, -41]]); path('#b9775a', [[-46, 8], [-34, 34, 0, 34], [38, 34, 52, 2], [44, 14, 0, 16], [-30, 16, -46, 8]], '#6d4550', 1.4); curl(56, 0, 8, '#b9775a', PI, 1.5); path(null, [[-38, 18], [0, 26, 44, 14]], '#ffe0a8', 1.8); for (const o of [-22, -4, 14, 30]) oval(o, 22 - abs(o) * .05, 3, 3, '#ffd77e');
      for (const [o, q] of [[-30, 16], [0, 20], [30, 15]]) { oval(o, 40, q, 8, '#fffaf5'); } curl(0, 40, 6, '#c3a6dc', 0, 1.6); g.restore();
    } g.globalAlpha = 1;
  },
  // the wheel turns round the sun, a vine writes itself, and the scribe's birds go over
  vellum(g, v, P, time) {
    const W = v.W, hz = v.crestY + v.drop, S = min(W, v.H * 1.1), o = P.sun || P.moon, R0 = max(26, min(60, min(W, v.H) * .075)), dim = 1 - .35 * P.night; g.lineCap = 'round';
    if (o) { const x = W * (.09 + .82 * o.u), y = hz - 10 - o.up * hz * .79, R = R0 * 3.5; g.save(); g.translate(x, y); g.rotate(time * .07); g.globalAlpha = .9 * dim; g.drawImage(sp.wheel.cv, -R, -R, 2 * R, 2 * R); g.restore(); }
    const grow = min(1, (time % 26) / 13) , fade = 1 - max(0, ((time % 26) - 22) / 4), n = 6, L = W / n; g.globalAlpha = .62 * fade * dim;
    for (let i = 0; i < n; i++) { const u = max(0, min(1, grow * n - i)); if (!u) break; const d = i % 2 ? 1 : -1, cx = L * (i + .5), cy = hz * (.17 + .05 * d), r = min(L * .34, hz * .12), c = ['#a5483a', '#3c62a4', '#3d7f69'][i % 3]; g.strokeStyle = c; g.lineWidth = max(1.2, S * .006); g.beginPath(); for (let j = 0; j <= 60 * u; j++) { const t = j / 60; if (t < .3) { const q = t / .3; g.lineTo(L * i + (cx + r * -d * 0 - L * i) * q, hz * .17 + (cy + r * d - hz * .17) * q * q); } else { const q = (t - .3) / .7, a = PI / 2 * d - d * q * 2.2 * TAU; g.lineTo(cx + cos(a) * r * (1 - q * .94), cy + sin(a) * r * (1 - q * .94)); } } g.stroke(); if (u > .7) for (let q = 0; q < 5; q++) { const a = q * 1.25 + i, b = (u - .7) / .3; g.fillStyle = q % 2 ? '#d9a13c' : c; g.beginPath(); g.ellipse(cx + cos(a) * r * 1.2, cy + sin(a) * r * 1.2, r * .16 * b, r * .08 * b, a + .5, 0, TAU); g.fill(); } }
    for (let i = 0; i < 4; i++) { const { path, oval, curl } = brushes(g), t = (time * (.028 + .008 * i) + hash(i * 3)) % 1.3, dir = i % 2 ? -1 : 1, x = W * (dir > 0 ? t * 1.3 - .3 : 1.4 - t * 1.3), y = hz * (.36 + .11 * i + .03 * sin(time * .9 + i)), s = S * (.0022 - .0003 * i), b = sin(time * 3.2 + i * 2), [c, c2] = [['#36599f', '#eeb84a'], ['#cf4736', '#36599f'], ['#3a866f', '#cf4736'], ['#36599f', '#cf4736']][i];
      g.save(); g.translate(x, y); g.scale(s * dir, s); g.globalAlpha = dim; for (const [q, d] of [[c2, .74], [c, 1]]) path(q, [[-6, -2], [-30 * d, -30 * b * d - 14, -50 * d, -46 * b * d], [-34 * d, -24 * b * d + 8, -36 * d, -26 * b * d + 14], [-18, 4, 12, 4]], '#4a3550', 1.4); path(c, [[24, -4], [4, -12, -24, -2], [-52, -6, -62, 2], [-50, 6, -60, 12], [-20, 14, 24, -4]], '#4a3550', 1.4); path(null, [[20, -4], [40, -4, 40, -20], [38, -34, 26, -28], [22, -18, 40, -14], [54, -12, 62, -18]], '#4a3550', 7); path(null, [[20, -4], [40, -4, 40, -20], [38, -34, 26, -28], [22, -18, 40, -14], [54, -12, 62, -18]], c, 4.6); oval(64, -19, 5.4, 4.6, c, 0, '#4a3550'); path('#eeb84a', [[68, -21], [82, -17], [68, -15]], '#4a3550', .8); oval(65, -20, 1.5, 1.5, '#fff4d8'); curl(-4, 1, 7, '#f7e6bf', 0, 1.8); g.restore(); }
    g.globalAlpha = 1;
  },
});
