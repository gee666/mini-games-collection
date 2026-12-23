// How one picture turns into another. A round window opens where the way leads
// on, and the next world is behind it. The window has a wreath round it, made of
// things from the world that is coming: snow crystals, tongues of flame, maple
// leaves, clouds that part, plaited roundels. The wreath grows with the window,
// turns, and covers the seam between the two pictures.
//
//   cut(g, x, y, r, turn)               keeps only what is inside the window
//   hole(g, x, y, r, turn)              takes out what is inside the window
//   rim(g, x, y, r, turn, a, time, name)  the wreath of a world, along its edge
//   ornaments(name)                     the painted things the wreath is made of

import { TAU, rgb, tone, CREAM, GOLD, makeSprite, circ, ell, poly, arch, spiral, triskele } from './paint.js?v=51980154';
import { leaf } from './flora.js?v=51980154';
import { curled, toadcap, REDS } from './kin.js?v=51980154';
import { puffy, sakura, star, roundel, BOW, PINKS, INKS } from './afar.js?v=51980154';

const { sin, cos, PI, max, min, abs } = Math;

// ------------------------------------------------------- what they are made of
// Everything is painted round the origin and reaches about half a pace from it.
// Things that face outward have their tip at the top.
const flower = (n, col, heart = GOLD) => (P) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; P.wash(ell(cos(a) * .27, sin(a) * .27, .2, .13, a), tone(col, i % 2 * .2), { ew: .03, lw: .012, bloom: .5 }); } P.wash(circ(0, 0, .15), heart, { ew: .03, lw: .014 }); P.stroke(spiral(0, 0, .11, 2, 1, 0), tone(heart, -.4), .9, .022); };
const rose = (col) => (P) => { for (const [R, k] of [[.44, -.12], [.33, .1], [.2, .3]]) P.wash((g) => { g.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + R * 9, b = a + TAU / 5, m = (a + b) / 2; if (!i) g.moveTo(cos(a) * R * .86, sin(a) * R * .86); g.quadraticCurveTo(cos(m) * R * 1.34, sin(m) * R * 1.34, cos(b) * R * .86, sin(b) * R * .86); } g.closePath(); }, tone(col, k), { ew: .04, lw: .014 }); P.stroke(spiral(0, 0, .15, 2, 1, 0), tone(col, -.4), .9, .026); };
const sprig = (col, n = 7) => (P) => { P.stroke((g) => { g.beginPath(); g.moveTo(0, .48); g.quadraticCurveTo(.06, 0, 0, -.42); }, tone(col, -.3), 1, .03); for (let i = 0; i < n; i++) { const t = i / (n - 1), s = i % 2 ? 1 : -1; leaf(P.g, .04 * sin(t * PI), .36 - t * .68, .32 - t * .08, s * (1.05 - t * .4), rgb(tone(col, s * .14 + t * .1), .98)); } leaf(P.g, 0, -.3, .22, 0, rgb(tone(col, .2))); };
const broad = (col) => (P) => { P.wash((g) => { g.beginPath(); g.moveTo(0, .46); g.bezierCurveTo(-.46, .3, -.42, -.22, 0, -.5); g.bezierCurveTo(.42, -.22, .46, .3, 0, .46); g.closePath(); }, col, { ew: .06, lw: .018, box: [-.5, .46], light: .24 }); P.stroke((g) => { g.beginPath(); g.moveTo(0, .48); g.lineTo(0, -.4); for (const y of [.24, .06, -.12]) for (const s of [-1, 1]) { g.moveTo(0, y); g.quadraticCurveTo(s * .14, y - .06, s * .24, y - .18); } }, tone(col, .55), .8, .02); };
const maple = (col) => (P) => { P.wash((g) => { g.beginPath(); g.moveTo(0, .24); for (const [a, l, w] of [[-2.2, .34, .5], [-1.1, .46, .42], [0, .5, .4], [1.1, .46, .42], [2.2, .34, .5]]) { g.quadraticCurveTo(sin(a - w) * l * .95, -cos(a - w) * l * .95, sin(a) * l, -cos(a) * l); g.quadraticCurveTo(sin(a + w) * l * .95, -cos(a + w) * l * .95, sin(a + .55) * .17, -cos(a + .55) * .17); } g.quadraticCurveTo(.02, .1, 0, .24); g.closePath(); }, col, { ew: .05, lw: .018 }); P.stroke((g) => { g.beginPath(); for (const a of [-2.2, -1.1, 0, 1.1, 2.2]) { g.moveTo(0, .06); g.lineTo(sin(a) * .34, -cos(a) * .34); } g.moveTo(0, .06); g.lineTo(.04, .48); }, tone(col, .55), .85, .02); };
const crystal = (n) => (P) => { for (const [c, w, a] of [[[104, 150, 206], .07, .8], [[250, 253, 255], .042, 1]]) P.stroke((g) => { g.beginPath(); for (let i = 0; i < 6; i++) { const b = i / 6 * TAU, d = (r, s = 0) => [cos(b + s) * r, sin(b + s) * r]; g.moveTo(0, 0); g.lineTo(...d(.46)); for (const q of n ? [.2, .32] : [.28]) for (const s of [-1, 1]) { g.moveTo(...d(q)); g.lineTo(cos(b) * q + cos(b + s * .9) * .14, sin(b) * q + sin(b + s * .9) * .14); } } }, c, a, w); P.wash(circ(0, 0, .1), [214, 234, 250], { ew: .02, lw: .012 }); P.stroke(spiral(0, 0, .07, 1.6, 1, 0), [104, 150, 206], .9, .016); };
const icefern = (P) => { for (const [c, w] of [[[126, 172, 218], .062], [[246, 251, 255], .036]]) P.stroke((g) => { g.beginPath(); g.moveTo(0, .48); g.lineTo(0, -.48); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const y = .34 - i * .14, l = .32 - i * .04; g.moveTo(0, y); g.quadraticCurveTo(s * l * .6, y - .04, s * l, y - .2); } }, c, .95, w); };
const billow = (P) => { P.wash((g) => { g.beginPath(); g.moveTo(-.56, .34); g.bezierCurveTo(-.4, .1, -.3, -.42, .06, -.44); g.bezierCurveTo(.36, -.44, .44, -.12, .22, -.04); g.bezierCurveTo(.24, .2, .4, .32, .58, .34); g.quadraticCurveTo(0, .5, -.56, .34); g.closePath(); }, [54, 142, 164], { ew: .06, lw: .018, box: [-.44, .4], light: .26 }); P.stroke(spiral(.1, -.16, .2, 1.9, 1, PI * 1.1), CREAM, 1, .05); for (const q of [0, .1, .2]) P.stroke((g) => { g.beginPath(); g.moveTo(-.44 + q, .32); g.quadraticCurveTo(-.28 + q, .06, -.16 + q * .6, -.12 + q * .8); }, CREAM, .6, .022); for (const [x, y, R] of [[-.12, -.46, .05], [.1, -.52, .035], [.32, -.42, .045], [-.26, -.3, .03]]) P.dot(x, y, R, CREAM); };
const shell = (P) => { P.wash((g) => { g.beginPath(); g.moveTo(0, .4); for (let i = 0; i < 7; i++) { const a = -1.25 + i * .4167, b = a + .4; if (!i) g.lineTo(sin(a) * .4, .1 - cos(a) * .4); g.quadraticCurveTo(sin((a + b) / 2) * .56, .1 - cos((a + b) / 2) * .56, sin(b) * .4, .1 - cos(b) * .4); } g.closePath(); }, [244, 172, 150], { ew: .05, lw: .018 }); for (let i = 0; i < 6; i++) { const a = -1.05 + i * .42; P.stroke(poly([[0, .34], [sin(a) * .36, .1 - cos(a) * .36]], false), CREAM, .85, .026); } };
const bubbles = (P) => { for (const [x, y, R] of [[0, .06, .34], [.32, -.26, .15], [-.3, -.3, .12], [-.34, .3, .1], [.36, .26, .08]]) { P.dot(x, y, R, [160, 226, 224], .55); P.stroke(circ(x, y, R), [250, 255, 246], 1, .03); P.stroke((g) => { g.beginPath(); g.arc(x, y, R * .68, PI * 1.02, PI * 1.5); }, [255, 255, 255], 1, .03); } P.stroke(spiral(.03, .1, .15, 1.8, 1, 0), [250, 255, 246], .8, .02); };
const weed = (P) => { for (const [s, l] of [[-1, .8], [1, .95]]) curled(P, s * .1, .48, s * .02, 0, s * .16, .48 - l, .062, s > 0 ? [66, 150, 128] : [104, 172, 120], .11, s); };
const frondcurl = (P) => { for (const [x, l, s, c] of [[-.18, .6, -1, [72, 158, 164]], [.16, .84, 1, [100, 200, 194]]]) curled(P, x, .48, x - s * .06, .1, x + s * .02, .48 - l, .045, c, .15, s); P.dot(-.3, -.12, .045, [214, 255, 244]); P.dot(.4, -.34, .045, [214, 255, 244]); };
const cap = (k) => (P, r) => toadcap(P, 0, .5, .44, k, r, false, .5);
const flame = (a, b, d) => (P) => { const f = (k, c, o) => P.wash((g) => { g.beginPath(); g.moveTo(0, .46); g.bezierCurveTo(-.42 * k, .4, -.36 * k, -.02, d * .1, .46 - 1.02 * k); g.bezierCurveTo(d * .02, .46 - .66 * k, .4 * k, .46 - .54 * k, .32 * k, .46 - .2 * k); g.quadraticCurveTo(.26 * k, .46, 0, .46); g.closePath(); }, c, { ew: .05, lw: .016, line: .35, ...o }); f(1, a); f(.62, b, { line: .15 }); P.stroke(spiral(.02, .26, .1, 1.7, d, 0), [255, 250, 220], .95, .024); };
const cloudlet = (c) => (P) => { P.wash(puffy(0, .24, .5, .5, 6, 1.3, .3), c, { ew: .06, lw: .014, line: .3, bloom: .4, light: .16, box: [-.4, .3] }); P.stroke(spiral(-.04, -.02, .2, 2, 1, .4), [172, 140, 206], .85, .03); };
const tile = (c, c2) => (P) => { P.wash((g) => { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = i % 2 ? .35 : .47; g.lineTo(cos(a) * q, sin(a) * q); } g.closePath(); }, c, { ew: .05, lw: .022 }); P.wash(circ(0, 0, .25), c2, { ew: .04, lw: .018 }); P.stroke(spiral(0, 0, .19, 2.3, 1, 0), c, 1, .036); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P.dot(cos(a) * .33, sin(a) * .33, .03, CREAM); } };
const sandcurl = (P) => { P.wash((g) => { g.beginPath(); g.moveTo(-.56, .32); g.bezierCurveTo(-.36, .2, -.24, -.34, .1, -.36); g.bezierCurveTo(.4, -.36, .4, -.02, .2, .02); g.bezierCurveTo(.26, .2, .42, .3, .58, .32); g.quadraticCurveTo(0, .46, -.56, .32); g.closePath(); }, [238, 168, 108], { ew: .06, lw: .016, box: [-.36, .4], light: .26 }); P.stroke(spiral(.12, -.1, .18, 1.9, 1, PI * 1.1), [255, 240, 206], 1, .045); for (const q of [0, .12]) P.stroke((g) => { g.beginPath(); g.moveTo(-.42 + q, .3); g.quadraticCurveTo(-.24 + q, .08, -.14 + q, -.08); }, [186, 92, 78], .6, .022); };
const pinwheel = (P) => { const c = [[214, 100, 78], [250, 206, 116], [66, 138, 140], [252, 236, 206]]; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P.wash((g) => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(cos(a - .2) * .4, sin(a - .2) * .4, cos(a) * .48, sin(a) * .48); g.quadraticCurveTo(cos(a + .75) * .42, sin(a + .75) * .42, cos(a + .62) * .2, sin(a + .62) * .2); g.closePath(); }, c[i % 4], { ew: .03, lw: .014 }); } P.wash(circ(0, 0, .09), GOLD, { ew: .02, lw: .014 }); };
const mist = (P) => { P.wash(puffy(0, .2, .5, .36, 5, 1.3, .5), [206, 190, 222], { ew: .05, line: .2, bloom: .5, alpha: .92 }); P.stroke(spiral(.04, 0, .19, 2, 1, 0), CREAM, .95, .034); };
const runestone = (P) => { P.wash(circ(0, 0, .4), [122, 126, 156], { ew: .06, lw: .02, box: [-.4, .4], light: .24 }); P.stroke(triskele(0, 0, .32, 0), CREAM, .95, .038); };
const heatherbell = (P) => { for (const s of [-.24, 0, .24]) { P.stroke((g) => { g.beginPath(); g.moveTo(s * .3, .48); g.quadraticCurveTo(s, .2, s * 1.2, -.3 - (s ? 0 : .12)); }, [92, 118, 96], 1, .024); for (let i = 0; i < 9; i++) { const t = i / 8; P.dot(s * (.7 + t * .5) + (i % 2 ? .05 : -.05), .2 - t * (s ? .5 : .62), .052 - t * .02, tone([184, 122, 190], t * .4)); } } };
const moonlet = (P) => { P.wash((g) => { g.beginPath(); g.arc(0, 0, .4, -PI * .3, PI * 1.02, false); g.arc(.15, -.12, .32, PI * .94, -PI * .2, true); g.closePath(); }, [255, 238, 176], { ew: .04, lw: .02 }); P.stroke(spiral(-.18, .18, .12, 1.8, 1, 0), [150, 130, 190], .9, .026); };
const vineleaf = (k) => (P) => { const c = INKS[k]; curled(P, 0, .48, -.16, .1, .02, -.14, .045, c, .19, 1); leaf(P.g, -.05, .16, .34, -1, rgb(INKS[(k + 1) % 4])); leaf(P.g, 0, .26, .3, 1.1, rgb(INKS[(k + 3) % 4])); P.dot(.06, .05, .05, INKS[1]); };
const disc = (k) => (P) => roundel(P, 0, 0, .47, k);
const starOf = (c) => (P) => { star(P, 0, 0, .44, c); P.stroke(spiral(0, 0, .16, 2, 1, 0), tone(c, -.45), .9, .028); };

// ------------------------------------------------------- how they are arranged
// rows, the hindmost first: which things, how many, how far out, how big (both
// in parts of the window's radius), how they stand, how they move.
//   out: the tip points away from the middle.  spin: they turn where they are.
//   up: they stay upright.  drift: loose ones that keep leaving the wreath.
const row = (of, n, at, size, stand, o) => ({ of, n, at, size, stand, dir: 1, ...o });
const WREATHS = {
  meadow: { glow: [255, 240, 190], things: [rose([238, 138, 130]), flower(9, [255, 246, 222]), sprig([94, 156, 98]), rose([246, 196, 112]), flower(6, [168, 146, 224], [250, 214, 120])],
    rows: [row([2], 30, 1.06, .34, 'out'), row([0, 1, 3, 1, 4], 25, 1, .27, 'spin', { spin: .3 }), row([1, 4], 14, 1.2, .1, 'drift')] },
  wood: { glow: [214, 240, 170], things: [broad([74, 140, 98]), sprig([110, 160, 88]), broad([150, 178, 92]), broad([48, 110, 100])],
    rows: [row([3, 1], 30, 1.08, .36, 'out', { sway: .12 }), row([0, 2, 0], 30, .99, .3, 'out', { dir: -1, sway: .16 }), row([2], 14, 1.22, .1, 'drift')] },
  moor: { glow: [240, 214, 244], things: [mist, heatherbell, runestone],
    rows: [row([1], 26, 1.08, .32, 'out', { sway: .1 }), row([0], 22, 1, .4, 'up'), row([2], 9, 1, .19, 'spin', { spin: .4 }), row([0], 12, 1.22, .16, 'drift')] },
  village: { glow: [255, 222, 150], things: [pinwheel, flower(12, [250, 194, 84], [150, 92, 62]), sprig([128, 166, 92]), starOf([255, 214, 120])],
    rows: [row([2], 28, 1.07, .32, 'out'), row([0, 1], 22, 1, .3, 'spin', { spin: 1.5 }), row([3], 14, 1.2, .09, 'drift')] },
  shore: { glow: [240, 255, 246], things: [billow, shell, bubbles],
    rows: [row([0], 20, 1.05, .42, 'out', { sway: .06 }), row([0], 20, .97, .34, 'out', { dir: -1, shift: .5, sway: .08 }), row([1], 10, .93, .14, 'out'), row([2], 16, 1.24, .12, 'drift')] },
  snow: { glow: [230, 244, 255], things: [crystal(1), icefern, crystal(0)],
    rows: [row([1], 36, 1.1, .38, 'out'), row([0, 2], 20, 1, .3, 'spin', { spin: .35 }), row([2], 22, 1.22, .1, 'drift')] },
  amber: { glow: [255, 224, 150], things: [...REDS.map(maple), sprig([206, 140, 66])],
    rows: [row([4], 24, 1.1, .32, 'out'), row([0, 1, 3, 2], 28, 1.04, .33, 'out', { sway: .3 }), row([3, 0, 1], 24, .97, .26, 'spin', { dir: -1, spin: .22 }), row([1, 2, 3], 20, 1.24, .12, 'drift')] },
  deep: { glow: [190, 250, 236], things: [bubbles, weed, billow, shell],
    rows: [row([1], 30, 1.1, .36, 'out', { sway: .22 }), row([2], 18, 1.01, .38, 'out', { dir: -1 }), row([0], 16, .98, .24, 'up'), row([0], 20, 1.24, .13, 'drift')] },
  hollow: { glow: [160, 240, 236], things: [frondcurl, cap(0), cap(1), cap(2)],
    rows: [row([0], 30, 1.1, .38, 'out', { sway: .08 }), row([1, 2, 3], 21, 1.01, .33, 'out', { dir: -1 }), row([0], 16, 1.24, .1, 'drift')] },
  blossom: { glow: [255, 226, 226], things: [...PINKS.map((c, i) => (P) => sakura(P, 0, 0, .47, c, i)), sprig([140, 170, 112]), (P) => { P.wash(ell(0, 0, .3, .17, .5), PINKS[0], { ew: .04, lw: .014 }); }],
    rows: [row([4], 24, 1.1, .3, 'out'), row([2, 0, 1, 3], 28, 1.03, .29, 'spin', { spin: .2 }), row([1, 3, 0], 27, .95, .19, 'spin', { dir: -1, spin: -.3 }), row([5, 5, 1], 30, 1.26, .1, 'drift')] },
  dunes: { glow: [255, 230, 170], things: [sandcurl, tile([58, 142, 150], [255, 228, 176]), tile([208, 92, 72], [250, 204, 112])],
    rows: [row([0], 22, 1.07, .42, 'out', { sway: .05 }), row([0], 22, .98, .32, 'out', { dir: -1, shift: .5 }), row([1, 2], 14, 1.01, .19, 'spin', { spin: .5 }), row([2], 16, 1.25, .07, 'drift')] },
  ember: { glow: [255, 176, 84], things: [flame([228, 72, 66], [255, 170, 78], 1), flame([255, 138, 58], [255, 222, 124], -1), flame([250, 104, 62], [255, 204, 96], 1)],
    rows: [row([0], 30, 1.12, .44, 'out', { flick: .22 }), row([1, 2], 32, 1.02, .34, 'out', { dir: -1, flick: .2 }), row([1], 24, 1.26, .09, 'drift')] },
  aloft: { glow: [255, 246, 232], things: [cloudlet([255, 248, 246]), cloudlet([236, 222, 248]), cloudlet([255, 222, 210]), starOf([255, 212, 104])],
    rows: [row([1, 2], 20, 1.1, .46, 'up'), row([0, 0, 1], 24, 1.0, .4, 'up', { dir: -1 }), row([3], 9, 1.02, .16, 'spin', { spin: .5 }), row([0], 14, 1.27, .15, 'drift')] },
  vellum: { glow: [255, 230, 150], things: [disc(0), disc(1), disc(2), disc(3), vineleaf(2), vineleaf(0)], band: true,
    rows: [row([4, 5], 28, 1.12, .32, 'out'), row([0, 1, 2, 3], 20, 1, .27, 'spin', { spin: .4 }), row([3], 14, 1.25, .07, 'drift')] },
  dream: { glow: [220, 226, 255], things: [starOf([255, 214, 110]), starOf([206, 220, 255]), moonlet, cloudlet([206, 204, 244])],
    rows: [row([3], 20, 1.08, .42, 'up'), row([0, 1, 0, 2], 24, 1, .24, 'spin', { spin: .4 }), row([1, 0], 24, 1.24, .1, 'drift')] },
};

export function makeWreaths(tex) {
  const painted = {}, hash = (n) => { const h = sin(n * 127.1) * 43758.5453; return h - Math.floor(h); };
  const MID = .53;       // sprites stand on their foot; the middle of the thing is this far above it
  const ornaments = (name) => painted[name] || (painted[name] = (WREATHS[name] || WREATHS.meadow).things.map((fn, i) => makeSprite(tex, 9100 + i * 7 + name.length * 31, 1.3, 1.3, 130, (P, r, g) => { g.translate(0, -MID); fn(P, r); })));
  // the window: a circle that somebody drew by hand
  const path = (g, x, y, r, turn) => { g.beginPath(); for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, q = r * (1 + .022 * sin(a * 5 + turn * 3) + .014 * sin(a * 9 - turn * 2)); g.lineTo(x + cos(a) * q, y + sin(a) * q); } g.closePath(); };
  const fill = (g, x, y, r, turn, op) => { g.save(); g.globalCompositeOperation = op; g.globalAlpha = 1; g.fillStyle = '#000'; path(g, x, y, r, turn); g.fill(); g.restore(); };
  function stamp(g, s, x, y, size, a, ky = 1) { g.save(); g.translate(x, y); g.rotate(a); g.scale(size, size * ky); g.drawImage(s.cv, -s.ax, -(s.ay - MID) - (ky - 1) * 0, s.w, s.h); g.restore(); }
  return {
    ornaments, stamp, glow: (name) => (WREATHS[name] || WREATHS.meadow).glow,
    has: (name) => !!painted[name],
    forget(name) { for (const s of painted[name] || []) s.cv.width = s.cv.height = 0; delete painted[name]; },
    repaint() { for (const k of Object.keys(painted)) delete painted[k]; },
    get sheets() { return Object.values(painted).flat().map((s) => s.cv); },
    cut: (g, x, y, r, turn) => fill(g, x, y, r, turn, 'destination-in'),
    hole: (g, x, y, r, turn) => fill(g, x, y, r, turn, 'destination-out'),
    rim(g, x, y, r, turn, al, time, name) {
      if (al <= 0) return;
      const W = WREATHS[name] || WREATHS.meadow, sp = ornaments(name), c = W.glow;
      g.save(); g.lineJoin = 'round';
      // the light of the next world leaks out round the edge
      for (const [w, a] of [[.42, .07], [.34, .08], [.26, .1], [.18, .14], [.1, .3], [.05, .5]]) { path(g, x, y, r * 1.02, turn); g.strokeStyle = rgb(c, a); g.globalAlpha = al; g.lineWidth = r * w; g.stroke(); }
      const grown = min(1, al * 1.05);
      W.rows.forEach((q, j) => {
        if (W.band && j === 1) for (const [s, col, w] of [[1, '#2c3a74', .062], [-1, '#2c3a74', .062], [1, '#f0ba4c', .042], [-1, '#d04636', .042]]) { g.beginPath(); for (let i = 0; i <= 160; i++) { const a = i / 160 * TAU + time * .1, d = r * (1 + s * .055 * sin(i / 160 * TAU * 20)); g.lineTo(x + cos(a) * d, y + sin(a) * d); } g.closePath(); g.strokeStyle = col; g.lineWidth = r * w; g.globalAlpha = al; g.stroke(); }
        for (let i = 0; i < q.n; i++) {
          const f = hash(i * 3.7 + j * 11), s = sp[q.of[i % q.of.length]], a = (i + (q.shift || 0) + (f - .5) * .3) / q.n * TAU + q.dir * (turn * .35 + time * .09);
          let d = r * q.at * (1 + .02 * sin(time * 1.3 + i * 2)), size = r * q.size * (.84 + f * .36), rot = a + PI / 2 + (q.sway || .04) * sin(time * 1.7 + i * 1.3), ky = 1, alpha = al;
          if (q.stand === 'spin') rot = i + time * (q.spin || .3) * (i % 2 ? 1 : -1);
          else if (q.stand === 'up') rot = .07 * sin(time + i);
          else if (q.stand === 'drift') { const t = (time * (.16 + .1 * f) + f * 7) % 1; d = r * (1 + t * .62); size *= .7 + t * .8; rot = i + time * (1 + f); alpha *= sin(t * PI); }
          if (q.flick) ky = 1 + q.flick * sin(time * 9 + i * 2.1) * (.5 + .5 * sin(time * 3.7 + i));
          const pop = min(1, max(0, grown * 1.6 - f * .6)); if (pop <= 0) continue;
          g.globalAlpha = alpha; stamp(g, s, x + cos(a) * d, y + sin(a) * d, size * pop, rot, ky);
        }
      });
      g.restore();
    },
  };
}
