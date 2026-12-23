// The far country of the worlds beyond, and what is alive in their skies.
//
// Every world has three painted bands behind the crest that slide at different
// speeds. The green country and the amber wood use the hills in paint.js; the
// sea, the mountains, the drowned town and the caves are here, and the five
// farthest worlds are in skies.js. A band is as wide as it is asked to be and
// repeats.

import { makeRng } from './rules.js?v=51980154';
import { Painter, makeHills, TAU, CREAM, GOLD, rgb, mix, tone, circ, ell, poly, blob, spiral } from './paint.js?v=51980154';
import { brushes } from './characters.js?v=51980154';
import { FARTHER, farlife } from './skies.js?v=51980154';

const { sin, cos, PI, max, min, abs } = Math;

const HILLS = {
  hills: undefined,
  heath: { base: [[126, 128, 204], [138, 124, 186], [142, 130, 142]], field: [[190, 142, 186], [214, 168, 190], [142, 146, 126], [226, 196, 156], [156, 124, 176]] },
  amber: { base: [[150, 134, 190], [214, 138, 96], [208, 150, 80]], field: [[232, 176, 92], [206, 92, 62], [244, 208, 130], [180, 78, 68], [222, 132, 66]], tree: [[204, 78, 58], [232, 140, 60], [240, 186, 88], [176, 62, 66]] },
};

export function makeFar(tex, name, seed, W, H, layer, cv = document.createElement('canvas')) {
  if (name in HILLS) return makeHills(tex, seed, W, H, layer, cv, HILLS[name]);
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), r = makeRng(seed), P = new Painter(g, tex, r, W, H);
  g.lineCap = g.lineJoin = 'round';
  // paint something at x and once more where it hangs over the seam
  const twice = (x, half, fn) => { for (const dx of [0, -W, W]) if (x + dx + half > 0 && x + dx - half < W) { g.save(); g.translate(x + dx, 0); fn(); g.restore(); } };
  const S = H / 100;      // everything below is in hundredths of the height
  const wash = (path, col, o = {}) => P.wash(path, col, { ew: 3 * S, lw: max(.8, .4 * S), line: .35, bs: 2, ...o });
  const stroke = (path, col, a, w) => P.stroke(path, col, a, max(.8, w * S));
  const each = (n, fn) => { const o = []; for (let i = 0; i < n; i++) o.push([(i + r() * .7) / n * W, i]); for (const [x, i] of o) fn(x, i); };
  const curlAt = (x, y, R, dir, c, a, w, turns = 2.1, a0 = 0) => stroke(spiral(x, y, R, turns, dir, a0), c, a, w);
  (FAR[name] || FARTHER[name])(P, { g, r, W, H, S, layer, twice, wash, stroke, each, curlAt });
  return cv;
}

// a mound: part of a great circle
export const mound = ({ twice, wash, H, S }, x, R, top, col, inside) => twice(x, R, () => { wash(circ(0, top + R, R), col, { box: [top, H], ew: 4 * S, light: .18 }); if (inside) inside(); });

const FAR = {
  shore(P, k) {
    const { g, r, W, H, S, layer, twice, wash, stroke, each, curlAt } = k;
    if (!layer) {
      // the open sea, islands on it, and somebody's sails
      const y = 60 * S;
      each(5, (x, i) => { const R = (12 + r() * 16) * S, col = tone([124, 138, 196], (r() - .5) * .3); twice(x, R * 2, () => { wash(ell(0, y + R * .34, R * 1.7, R), col, { box: [y - R, y] }); wash(ell(R * .9, y + R * .5, R, R * .8), tone(col, .14), { box: [y - R, y] }); curlAt(-R * .2, y - R * .2, R * .3, 1, CREAM, .45, .8); }); });
      g.fillStyle = rgb([92, 164, 196]); g.fillRect(0, y, W, H - y);
      wash((c) => { c.beginPath(); c.rect(-20, y, W + 40, H); }, [86, 160, 192], { box: [y, H], light: .3, line: .2 });
      for (let i = 0; i < 70; i++) { const yy = y + 2 * S + r() ** 1.5 * 34 * S, x = r() * W, l = (3 + r() * 9) * S; twice(x, l, () => stroke((c) => { c.beginPath(); c.moveTo(-l, yy); c.quadraticCurveTo(0, yy - 1.2 * S, l, yy); }, CREAM, .3 + r() * .3, .55)); }
      each(4, (x) => twice(x, 12 * S, () => { const s = (.7 + r() * .5) * S, yy = y + 5 * S; wash(poly([[0, yy - 14 * s], [0, yy - 2 * s], [9 * s, yy - 2 * s]]), [236, 120, 88], { ew: S }); wash(poly([[-1 * s, yy - 12 * s], [-1 * s, yy - 2 * s], [-6 * s, yy - 2 * s]]), CREAM, { ew: S }); wash(blob([[-8 * s, yy - 1.5 * s], [9 * s, yy - 1.5 * s], [5 * s, yy + 2.5 * s], [-4 * s, yy + 2.5 * s]]), [84, 82, 116], { ew: S }); }));
      return;
    }
    // rows of waves, every one of them curling over
    const rows = layer === 1 ? [[52, 7, 9, [74, 150, 180]], [70, 7, 9, [60, 136, 164]]] : [[60, 12, 6, [50, 140, 158]], [84, 13, 6, [74, 164, 166]]];
    rows.forEach(([top, amp, n, col], j) => {
      const L = W / n, y = top * S, A = amp * S;
      wash((c) => { c.beginPath(); c.moveTo(-20, H + 9); c.lineTo(-20, y + A); for (let i = -1; i <= n; i++) { const x = (i + (j % 2) * .5) * L; c.bezierCurveTo(x + L * .3, y + A * 1.3, x + L * .42, y - A * .2, x + L * .66, y - A); c.bezierCurveTo(x + L * .86, y - A * 1.2, x + L * .98, y - A * .2, x + L * .84, y + A * .1); c.quadraticCurveTo(x + L * .9, y + A * .9, x + L, y + A); } c.lineTo(W + L, H + 9); c.closePath(); }, col, { box: [y - A, y + 40 * S], light: .26 });
      for (let i = -1; i <= n; i++) {
        const x = (i + (j % 2) * .5) * L;
        curlAt(x + L * .735, y - A * .3, A * .56, 1, CREAM, .92, layer === 1 ? 1 : 1.5, 2, PI * 1.1);
        for (let q = 1; q < 4; q++) stroke((c) => { c.beginPath(); c.moveTo(x + L * .08, y + A * (1 + q * .55)); c.bezierCurveTo(x + L * .32, y + A * (1.3 + q * .5), x + L * .46, y + A * (.1 + q * .5), x + L * .7, y + A * (-.1 + q * .62)); }, CREAM, .42 - q * .09, .8);
        for (let q = 0; q < 6; q++) P.dot(x + L * (.6 + r() * .34), y - A * (1.05 + r() * .5), (.5 + r() * .8) * S, CREAM, .85);
      }
    });
    if (layer === 2) each(3, (x) => { const R = (26 + r() * 18) * S, top = (66 + r() * 8) * S; mound(k, x, R, top, [234, 206, 156], () => { for (let i = 0; i < 26; i++) { const a = -PI / 2 + (r() - .5) * 1.2, px = cos(a) * R, py = top + R + sin(a) * R, l = (4 + r() * 6) * S; stroke((c) => { c.beginPath(); c.moveTo(px, py + S); c.quadraticCurveTo(px, py - l * .6, px + (r() - .4) * 6 * S, py - l); }, [122, 150, 106], .9, .7); } curlAt(0, top + R * .3, R * .16, 1, CREAM, .7, 1); }); });
  },

  snow(P, k) {
    const { g, r, W, H, S, layer, twice, wash, stroke, each, curlAt } = k, white = [246, 249, 253];
    const fir = (x, y, s) => { stroke(poly([[x, y + 2 * S], [x, y - s]], false), [92, 84, 110], .8, .8); for (let i = 0; i < 3; i++) { const yy = y - s * (.2 + i * .42), w = s * (.5 - i * .13); wash((c) => { c.beginPath(); c.moveTo(x, yy - s * .66); c.quadraticCurveTo(x + w * .3, yy - s * .2, x + w, yy); c.quadraticCurveTo(x, yy + s * .13, x - w, yy); c.quadraticCurveTo(x - w * .3, yy - s * .2, x, yy - s * .66); }, tone([66, 112, 132], i * .1), { ew: S, bloom: .5 }); wash((c) => { c.beginPath(); c.moveTo(x, yy - s * .68); c.quadraticCurveTo(x + w * .3, yy - s * .26, x + w * .7, yy - s * .12); c.quadraticCurveTo(x, yy - s * .26, x - w * .7, yy - s * .12); c.quadraticCurveTo(x - w * .3, yy - s * .26, x, yy - s * .68); }, white, { ew: S * .5, line: .15, bloom: .3 }); } };
    if (!layer) {
      // mountains, round-shouldered, each with its white hood
      const o = Array.from({ length: 7 }, (_, i) => ({ x: (i + r() * .5) / 7 * W, h: (46 + r() * 40) * S, w: (34 + r() * 20) * S, c: tone([136, 154, 212], (r() - .5) * .24) })).sort((a, b) => b.h - a.h);
      for (const { x, h, w, c } of o) twice(x, w * 1.5, () => {
        const y = H - h, side = (q) => { q.beginPath(); q.moveTo(-w * 1.4, H + 9); q.bezierCurveTo(-w * .6, y + h * .55, -w * .34, y, 0, y); q.bezierCurveTo(w * .34, y, w * .6, y + h * .55, w * 1.4, H + 9); q.closePath(); };
        wash(side, c, { box: [y, H], light: .24 });
        g.save(); side(g); g.clip();
        wash((q) => { q.beginPath(); q.moveTo(-w, y - 9); q.lineTo(w, y - 9); q.lineTo(w, y + h * .3); for (let i = 0; i < 6; i++) { const a = w - (i + .5) * w / 3, b = w - (i + 1) * w / 3; q.quadraticCurveTo(a, y + h * (i % 2 ? .24 : .5), b, y + h * .3); } q.closePath(); }, white, { line: .3, ew: 2 * S, box: [y, y + h * .4] });
        for (let i = 1; i < 4; i++) stroke((q) => { q.beginPath(); q.moveTo(-w, y + h * (.42 + i * .16)); q.quadraticCurveTo(0, y + h * (.3 + i * .15), w, y + h * (.46 + i * .16)); }, white, .3, 1);
        g.restore(); curlAt(0, y + h * .17, w * .12, 1, [138, 166, 214], .75, .9);
      });
      return;
    }
    const n = 5 + layer; each(n, (x, i) => {
      const R = (60 + r() * 60) * S, top = (40 + layer * 6 + r() * 26) * S;
      mound(k, x, R, top, tone(layer === 1 ? [190, 210, 238] : [220, 232, 246], (r() - .5) * .12), () => {
        for (let q = 1; q < 5; q++) stroke((c) => { c.beginPath(); c.arc(0, top + R + q * 8 * S, R, PI * 1.24, PI * 1.76); }, [132, 166, 212], .3, .8);
        curlAt(R * .1, top + 16 * S, 6 * S, i % 2 ? 1 : -1, [132, 166, 212], .6, .9);
        for (let q = 0; q < 3 + layer * 2; q++) { const a = -PI / 2 + (r() - .5) * .8, s = (6 + layer * 3) * S * (.7 + r() * .6); fir(cos(a) * R, top + R + sin(a) * R + S, s); }
        if (layer === 2 && i % 2 || layer === 1 && i % 3 === 1) { const a = -PI / 2 + .1, x0 = cos(a) * R, y0 = top + R + sin(a) * R, s = 5 * S * (layer * .3 + .7); wash(poly([[x0 - s, y0 + 3 * S], [x0 - s, y0 - s], [x0 + s, y0 - s], [x0 + s, y0 + 3 * S]]), [226, 206, 190], { ew: S }); wash(blob([[x0 - s * 1.5, y0 - s * .8], [x0 - s * .9, y0 - s * 2.1], [x0 + s * .9, y0 - s * 2.1], [x0 + s * 1.5, y0 - s * .8]]), white, { ew: S }); P.dot(x0 - s * .4, y0 - s * .3, s * .22, [255, 204, 110]); P.dot(x0 + s * .4, y0 - s * .3, s * .22, [255, 204, 110]); }
      });
    });
  },

  deep(P, k) {
    const { g, r, W, H, S, layer, twice, wash, stroke, each, curlAt } = k;
    if (!layer) {
      // a town that the sea took, its towers still standing
      each(6, (x) => mound(k, x, (50 + r() * 50) * S, (52 + r() * 18) * S, tone([70, 156, 182], (r() - .5) * .2)));
      each(6, (x, i) => twice(x, 30 * S, () => {
        const y = 74 * S, h = (30 + r() * 30) * S, w = (4 + r() * 3) * S, st = tone([140, 206, 208], (r() - .5) * .2), o = { ew: 1.4 * S, bloom: .7 };
        wash(poly([[w, y + 30 * S], [w, y - h * .42], [w * 4, y - h * .42], [w * 4, y + 30 * S]]), tone(st, -.1), o); wash(poly([[w * .7, y - h * .4], [w * 1.6, y - h * .64], [w * 3.4, y - h * .64], [w * 4.3, y - h * .4]]), tone(st, -.3), o);
        wash(poly([[-w * 1.1, y + 30 * S], [-w * .86, y - h], [w * .86, y - h], [w * 1.1, y + 30 * S]]), st, { ...o, box: [y - h, y] });
        wash(i % 2 ? poly([[-w * 1.1, y - h], [0, y - h - w * 2.6], [w * 1.1, y - h]]) : (c) => { c.beginPath(); c.arc(0, y - h, w * .95, PI, 0); c.closePath(); }, tone(st, -.3), o);
        P.dot(0, y - h * .76, w * .26, GOLD, .85); P.dot(w * 2, y - h * .16, w * .26, GOLD, .75); P.dot(w * 3, y - h * .16, w * .26, GOLD, .75); curlAt(0, y - h * .42, w * .5, 1, CREAM, .6, .7);
      }));
      wash((c) => { c.beginPath(); c.rect(-9, 88 * S, W + 18, H); }, [62, 146, 172], { line: 0, edge: 0 });
      return;
    }
    const col = layer === 1 ? [44, 124, 146] : [42, 112, 128];
    if (layer === 1) each(17, (x) => { const h = (46 + r() * 44) * S, ph = r() * TAU, c = tone(pickOf(r, [[54, 134, 128], [90, 150, 112], [40, 116, 128]]), r() * .14); twice(x, 20 * S, () => { for (const q of [-4, 0, 5]) { const hh = h * (1 - abs(q) * .06), at = (t) => [(q * (1 + t) + sin(t * 6 + ph + q) * 3.4 * t) * S, H - hh * t]; stroke((d) => { d.beginPath(); for (let i = 0; i <= 20; i++) d.lineTo(...at(i / 20)); }, c, .9, 1.4); for (let i = 5; i < 20; i++) { const [px, py] = at(i / 20), s = i % 2 ? 1 : -1; wash(ell(px + s * 2.4 * S, py - S, 2.8 * S, 1 * S, s * -.6), tone(c, s * .12), { ew: .5 * S, line: .15, bloom: .3 }); } } }); });
    each(6 + layer, (x, i) => { const R = (34 + r() * 40) * S, top = (70 - layer * 4 + r() * 14) * S; mound(k, x, R, top, tone(col, (r() - .5) * .24), () => {
      curlAt(0, top + R * .32, R * .16, i % 2 ? 1 : -1, CREAM, .4, .9);
      if (layer === 2) for (let q = 0; q < 5; q++) { const a = -PI / 2 + (r() - .5) * 1.1, px = cos(a) * R, py = top + R + sin(a) * R, s = (7 + r() * 8) * S, c = pickOf(r, [[222, 116, 108], [238, 164, 108], [184, 108, 160], [104, 142, 196]]); if (q % 2) { wash((d) => { d.beginPath(); d.moveTo(px, py + S); d.bezierCurveTo(px - s, py - s * .4, px - s * .8, py - s * 1.3, px, py - s * 1.2); d.bezierCurveTo(px + s * .8, py - s * 1.3, px + s, py - s * .4, px, py + S); }, c, { ew: S, alpha: .9 }); curlAt(px, py - s * .72, s * .34, 1, CREAM, .6, .7); } else for (const b of [-.6, -.2, .2, .6]) { stroke((d) => { d.beginPath(); d.moveTo(px, py + S); d.quadraticCurveTo(px + b * s * .4, py - s * .6, px + b * s, py - s * (1.2 - abs(b) * .5)); }, c, 1, 2.2); P.dot(px + b * s, py - s * (1.2 - abs(b) * .5), 1.7 * S, tone(c, .4)); } }
    }); });
  },

  hollow(P, k) {
    const { g, r, W, H, S, layer, twice, wash, stroke, each, curlAt } = k;
    const caps = [[126, 92, 176], [70, 128, 168], [176, 96, 150]], base = [[104, 92, 156], [80, 74, 136], [68, 66, 122]][layer];
    const cap = (x, y, h, w, c) => { wash(poly([[x - w * .15, y + 4 * S], [x - w * .1, y - h], [x + w * .1, y - h], [x + w * .15, y + 4 * S]]), tone(c, .4), { ew: S }); wash((d) => { d.beginPath(); d.moveTo(x - w, y - h); d.bezierCurveTo(x - w * .9, y - h - w * .92, x + w * .9, y - h - w * .92, x + w, y - h); d.quadraticCurveTo(x, y - h + w * .2, x - w, y - h); }, c, { ew: 1.6 * S, box: [y - h - w * .7, y - h], light: .3 }); curlAt(x + w * .2, y - h - w * .3, w * .22, 1, CREAM, .55, .7); for (const [u, t] of [[-.5, .22], [-.1, .5], [.5, .3]]) P.dot(x + u * w, y - h - t * w, w * .07, [226, 250, 240], .9); };
    // stone that has dripped up from the floor
    each(layer === 1 ? 14 : 8, (x) => { const h = (20 + r() * 34) * S, w = (4 + r() * 5) * S, c = tone(base, r() * .16); twice(x, w * 3, () => { wash((d) => { d.beginPath(); d.moveTo(-w * 1.6, H + 9); d.quadraticCurveTo(-w * .2, 74 * S - h * .2, 0, 74 * S - h); d.quadraticCurveTo(w * .2, 74 * S - h * .2, w * 1.6, H + 9); d.closePath(); }, c, { box: [74 * S - h, H], light: .26 }); }); });
    each([7, 6, 4][layer], (x, i) => { const h = ([46, 34, 24][layer] + r() * 20) * S, w = ([15, 12, 9][layer] + r() * 9) * S; twice(x, w, () => cap(0, 80 * S, h, w, tone(caps[i % 3], layer ? .02 : .2))); });
    each(6 + layer, (x, i) => { const R = (40 + r() * 44) * S, top = (68 + r() * 12) * S; mound(k, x, R, top, tone(base, (r() - .5) * .2), () => {
      curlAt(0, top + R * .3, R * .14, 1, [178, 226, 236], .5, .9);
      if (layer && i % 2) { const y = top + 5 * S, s = 3.6 * S; for (const q of [-2.4, 2.4]) { P.dot(q * s, y + s * .5, s * .55, [255, 210, 120], .95); P.dot(q * s, y + s * .5, s * 1.5, [255, 210, 120], .16); } wash((d) => { d.beginPath(); d.moveTo(-s, y + s * 2); d.lineTo(-s, y + s * .4); d.arc(0, y + s * .4, s, PI, 0); d.lineTo(s, y + s * 2); d.closePath(); }, [196, 88, 92], { ew: S }); }
      else if (layer) for (const [b, l] of [[-.4, 9], [0, 14], [.45, 8]]) wash(poly([[b * 6 * S - 1.6 * S, top + S], [b * 14 * S - S, top - l * S], [b * 15 * S + S, top - l * .9 * S], [b * 6 * S + 1.8 * S, top + S]]), [150, 190, 230], { ew: S, light: .3 });
    }); });
  },
};
export const pickOf = (r, l) => l[(r() * l.length) | 0];

// ------------------------------------------------------------- alive in the sky
export function skylife(sp, whale) {
  const hash = (n) => { const h = sin(n * 127.1) * 43758.5453; return h - Math.floor(h); };

  function fish(g, x, y, s, a, col, beat) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fillStyle = col;
    g.beginPath(); g.moveTo(1, 0); g.quadraticCurveTo(.1, -.62, -.8, 0); g.lineTo(-1.4, -.5 + beat * .3); g.lineTo(-1.2, beat * .2); g.lineTo(-1.4, .5 + beat * .3); g.lineTo(-.8, 0); g.quadraticCurveTo(.1, .62, 1, 0); g.fill(); g.restore();
  }

  const LIFE = {
    ...farlife(sp),
    // gulls lean on the wind over the sea
    shore(g, v, P, time) {
      const { path } = brushes(g), H = v.crestY + v.drop, S = min(v.W, v.H * 1.1);
      for (let i = 0; i < 7; i++) {
        const t = time * (.034 + hash(i) * .02) + hash(i * 3.3) * 5, u = (t % 1.3) / 1.3, dir = i % 2 ? 1 : -1, x = v.W * (dir > 0 ? u * 1.3 - .15 : 1.15 - u * 1.3), y = H * (.3 + .34 * hash(i * 7) + .06 * sin(time * .5 + i * 2)), s = S * (.016 + .017 * hash(i * 5));
        const flap = sin(time * 3.4 + i * 2) * max(0, sin(time * .6 + i)) * .5, bank = sin(time * .7 + i) * .22;
        g.save(); g.translate(x, y); g.rotate(bank * dir); g.scale(s * dir, s); g.globalAlpha = .95 - .45 * P.night;
        for (const q of [-1, 1]) { path('#fffaf0', [[-.1, -.04], [q * .5, -.42 - flap, q * 1.35, -.2 - flap * 1.6], [q * .7, -.12 - flap, .16 * q, .14]], '#5b6b86', .05); path('#5b6b86', [[q * 1.02, -.27 - flap * 1.35], [q * 1.2, -.27 - flap * 1.5, q * 1.36, -.2 - flap * 1.6], [q * 1.16, -.16 - flap * 1.4, q * 1.0, -.17 - flap * 1.2]]); }
        path('#fffaf0', [[-.52, .1], [-.2, -.12, .3, -.1], [.48, -.02], [.2, .16, -.3, .16]], '#5b6b86', .05); g.restore();
      }
      g.globalAlpha = 1;
    },
    // fine snow far off, falling slower than the flakes near by
    snow(g, v, P, time) {
      const H = v.crestY + v.drop + 20; g.fillStyle = '#fff';
      for (let i = 0; i < 90; i++) { const k = .4 + hash(i) * .6, y = ((hash(i * 3) + time * .035 * k) % 1) * H, x = (((hash(i * 7) + sin(time * .4 + i) * .012 + time * .008 - v.turn * .5 * k) % 1) + 1) % 1 * v.W; g.globalAlpha = .35 + .5 * k; g.beginPath(); g.arc(x, y, .8 + 1.5 * k, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    },
    // leaves carried high across the sky in one long turning ribbon
    amber(g, v, P, time) {
      const H = v.crestY + v.drop, S = min(v.W, v.H * 1.1), cols = ['#d2583c', '#e88a3e', '#f0b85a', '#b4433f'];
      for (let i = 0; i < 46; i++) { const u = ((time * .045 + i / 46 + hash(i) * .02) % 1), a = u * 7 + 1, x = v.W * (u * 1.24 - .12) + cos(a) * S * .05, y = H * (.44 + .2 * sin(a) + .06 * (hash(i * 3) - .5)), s = S * (.007 + .008 * hash(i * 9)); g.save(); g.translate(x, y); g.rotate(time * (1 + hash(i)) + i); g.scale(s, s * (.35 + .65 * abs(sin(time * 2 + i)))); g.globalAlpha = .9 * sin(u * PI) ** .5 * (1 - .4 * P.night); g.fillStyle = cols[i % 4]; for (const q of [-.8, 0, .8]) { g.beginPath(); g.moveTo(0, .5); g.quadraticCurveTo(q - .5, -.3, q, -1.3 + abs(q) * .4); g.quadraticCurveTo(q + .5, -.3, 0, .5); g.fill(); } g.restore(); }
      g.globalAlpha = 1;
    },
    // light comes down in shafts; shoals wind through it, jellies climb, and a whale goes by
    deep(g, v, P, time) {
      const H = v.crestY + v.drop, W = v.W, S = min(W, v.H * 1.1), day = 1 - .7 * P.night;
      for (let i = 0; i < 8; i++) { const x = W * ((i + .5) / 8 + .05 * sin(time * .2 + i * 2)), w = W * (.03 + .035 * hash(i)), lean = W * .14 * sin(time * .11 + i * .4), gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, `rgba(240,255,232,${(.34 + .16 * sin(time * .6 + i * 1.9)) * day})`); gr.addColorStop(1, 'rgba(200,250,236,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - w * .5, -4); g.lineTo(x + w * .5, -4); g.lineTo(x + w * 1.7 + lean, H); g.lineTo(x - w * 1.7 + lean, H); g.fill(); }
      // the top of the sea, seen from below
      g.lineCap = 'round'; for (let j = 0; j < 3; j++) { g.strokeStyle = `rgba(250,255,240,${(.5 - j * .13) * day})`; g.lineWidth = max(1, S * (.007 - j * .0016)); g.beginPath(); for (let i = 0; i <= 40; i++) g.lineTo(W * i / 40, H * (.03 + j * .05) + sin(i * .62 + time * (.9 - j * .2) + j * 2) * H * .014 + sin(i * .23 - time * .5) * H * .012); g.stroke(); }
      const n = Math.floor(time / 34), u = (time % 34) / 22; if (u < 1) { const dir = n % 2 ? 1 : -1; g.save(); g.globalAlpha = .8; whale(g, W * (dir > 0 ? -.4 + 1.8 * u : 1.4 - 1.8 * u), H * (.42 + .1 * sin(u * 5)), S * .0019, time * .7, dir); g.restore(); g.globalAlpha = 1; }
      for (let q = 0; q < 2; q++) for (let i = 0; i < 26; i++) { const f = (e) => { const a = (time + e) * (.24 + q * .07) - i * .05 + q * 3; return [W * (.5 + .56 * sin(a) + .05 * hash(i * 3 + q)), H * (.5 + q * .1 + .2 * sin(a * 2.1 + q) + .1 * (hash(i * 5 + q) - .5))]; }, [x, y] = f(0), [x2, y2] = f(.05); g.globalAlpha = .92 - .3 * P.night; fish(g, x, y, S * (.009 + .006 * hash(i)), Math.atan2(y2 - y, x2 - x), q ? '#ffe9bd' : i % 3 ? '#f7a35c' : '#ee7f62', sin(time * 9 + i)); }
      for (let i = 0; i < 5; i++) { const t = (time * (.02 + .008 * hash(i)) + hash(i * 9)) % 1, x = W * (.1 + .8 * hash(i * 4) + .03 * sin(time * .4 + i)), y = H * (1.05 - t * 1.2), s = S * (.03 + .02 * hash(i * 2)), p = .5 + .5 * sin(time * 2 + i); g.globalAlpha = .62 * sin(t * PI); g.drawImage(sp.glow, x - s * 2, y - s * 2, s * 4, s * 4); g.fillStyle = i % 2 ? '#ffc7bd' : '#d9cbf6'; g.beginPath(); g.moveTo(x - s * (.8 + .16 * p), y); g.bezierCurveTo(x - s * .9, y - s * (1.3 - .2 * p), x + s * .9, y - s * (1.3 - .2 * p), x + s * (.8 + .16 * p), y); g.quadraticCurveTo(x, y + s * .24, x - s * (.8 + .16 * p), y); g.fill(); g.strokeStyle = '#fff0e4'; g.lineWidth = max(.8, s * .07); for (let q = -2; q <= 2; q++) { g.beginPath(); for (let j = 0; j <= 9; j++) g.lineTo(x + q * s * .26 + sin(j * .8 - time * 3 + q) * s * .1, y + j * s * .19); g.stroke(); } }
      g.globalAlpha = 1;
    },
    // The roof of the hollow. Day or moonlight falls in where the turf has given
    // way, roots hang through, and glow-worms let down their threads.
    hollow(g, v, P, time) {
      const H = v.crestY + v.drop, W = v.W, S = min(W, v.H * 1.1), hx = W * .5, hy = H * .3, R = S * .15, warm = P.sun ? [255, 232, 168] : [196, 222, 255];
      g.lineCap = 'round';
      for (let i = 9; i > 0; i--) { g.fillStyle = rgb(i % 2 ? [120, 98, 172] : [44, 36, 92], .13); g.beginPath(); for (let j = 0; j <= 40; j++) { const a = j / 40 * TAU, q = R * (1.2 + i * .52) * (1 + .05 * sin(a * 5 + i * 2)); g.lineTo(hx + cos(a) * q * 1.2, hy + sin(a) * q); } g.fill(); }
      // spirals cut into the wall by whoever was here first
      for (let i = 0; i < 7; i++) { const x = W * [.1, .9, .24, .77, .05, .96, .62][i], y = H * [.3, .26, .62, .6, .78, .74, .82][i], r = S * (.035 + .03 * hash(i)), al = .3 + .3 * sin(time * .7 + i * 1.7) ** 2, dir = i % 2 ? 1 : -1; g.globalAlpha = al * .8; g.drawImage(sp.glowCool, x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4); g.globalAlpha = al + .2; g.strokeStyle = '#bff3ee'; g.lineWidth = max(1, S * .005); g.beginPath(); for (let j = 0; j <= 50; j++) { const u = j / 50, a = i + dir * u * 2.6 * TAU; g.lineTo(x + cos(a) * r * u, y + sin(a) * r * u); } g.stroke(); }
      g.globalAlpha = 1;
      const halo = g.createRadialGradient(hx, hy, R * .4, hx, hy, R * 3.4); halo.addColorStop(0, rgb(warm, .8)); halo.addColorStop(1, rgb(warm, 0)); g.fillStyle = halo; g.fillRect(0, 0, W, H + 40);
      for (let i = 0; i < 6; i++) { const a = (i - 2.5) * .2 + .03 * sin(time * .3 + i), w = R * (.13 + .07 * sin(time * .5 + i * 2)), l = H * 1.05, gr = g.createLinearGradient(0, hy, 0, hy + l * .8); gr.addColorStop(0, rgb(warm, .4)); gr.addColorStop(1, rgb(warm, 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(hx + (i - 2.5) * R * .3 - w, hy); g.lineTo(hx + (i - 2.5) * R * .3 + w, hy); g.lineTo(hx + sin(a) * l + w * 3.4, hy + l); g.lineTo(hx + sin(a) * l - w * 3.4, hy + l); g.fill(); }
      g.fillStyle = rgb(mix(warm, [255, 252, 238], .5)); g.beginPath(); for (let j = 0; j <= 40; j++) { const a = j / 40 * TAU; g.lineTo(hx + cos(a) * R * 1.12 * (1 + .06 * sin(a * 7)), hy + sin(a) * R * .9 * (1 + .07 * sin(a * 5 + 1))); } g.fill();
      g.strokeStyle = 'rgba(150,120,150,.4)'; g.lineWidth = 1.3; g.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60, a = u * TAU * 2.4 + time * .05; g.lineTo(hx + cos(a) * R * .62 * u, hy + sin(a) * R * .5 * u); } g.stroke();
      // roots
      for (let i = 0; i < 13; i++) { const x = W * ((i + .5) / 13 + .03 * (hash(i) - .5)), l = H * (.16 + .34 * hash(i * 3)) * (abs(x - hx) < R * 1.6 ? .5 : 1), sway = sin(time * .5 + i) * S * .006, dir = i % 2 ? 1 : -1, r = S * .024, w = S * (.008 + .007 * hash(i * 5)); for (const [c, k] of [['#2b2350', 1.5], [i % 3 ? '#6a5280' : '#7f6286', 1]]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); g.moveTo(x, -9); g.bezierCurveTo(x + dir * S * .03, l * .4, x - dir * S * .03 + sway, l * .7, x + sway, l); g.stroke(); g.lineWidth = w * .55 * k; g.beginPath(); for (let j = 0; j <= 22; j++) { const u = j / 22, a = PI * (dir > 0 ? 1 : 0) - dir * u * TAU * 1.4; g.lineTo(x + sway + dir * r + cos(a) * r * (1 - u * .9), l + sin(a) * r * (1 - u * .9)); } g.stroke(); } }
      for (let i = 0; i < 30; i++) { const x = W * hash(i * 2.7 + 1), l = H * (.1 + .42 * hash(i * 6.1)), sway = sin(time * .7 + i) * 2.4; if (abs(x - hx) < R * 1.3) continue; g.strokeStyle = 'rgba(190,240,240,.34)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, -2); g.quadraticCurveTo(x, l * .5, x + sway, l); g.stroke(); const p = .5 + .5 * sin(time * 1.6 + i * 2), r = S * .02; g.globalAlpha = .5 + .5 * p; g.drawImage(sp.glowCool, x + sway - r, l - r, 2 * r, 2 * r); g.fillStyle = '#eafffa'; for (let j = 1; j < 4; j++) { g.beginPath(); g.arc(x + sway * (j / 3) ** 2, l * (.55 + j * .15), .7 + j * .35, 0, TAU); g.fill(); } g.globalAlpha = 1; }
    },
  };
  return (name, g, v, P, time) => LIFE[name]?.(g, v, P, time);
}
