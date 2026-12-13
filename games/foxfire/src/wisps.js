// The pieces on the board. Alongside the charms are balls with a painted
// surface that turns slowly (skins.js holds the sets). The old wisps are one
// of the sets: small glowing drops with faces, each colour wearing something
// from the forest on its head, so they can be told apart without colour.
//
// The body, shine and hat of each kind are painted once into a sprite. Eyes
// and mouth are drawn live, so a wisp can blink, look about and smile. A
// moving wisp is drawn as a stream: a run of overlapping discs along its path,
// and a piece that leaves the board goes up as light (vanish).

import { skinById, buildSkin, flatMap, DEFAULT_SKIN } from './skins.js?v=5b9cb0fa';

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => t * t * (3 - 2 * t);

const WISP_PAL = [
  null,
  { name: 'ember', light: '#ffe0a8', base: '#ff7f4f', deep: '#b0342c', glow: '#ff8a55' },
  { name: 'honey', light: '#fff8c8', base: '#ffcf4d', deep: '#c48216', glow: '#ffd76a' },
  { name: 'moss', light: '#e6ffb4', base: '#8ed65c', deep: '#35853c', glow: '#a4e86a' },
  { name: 'dew', light: '#daf5ff', base: '#58b6f5', deep: '#2259b4', glow: '#6cc4ff' },
  { name: 'plum', light: '#eedaff', base: '#a878ee', deep: '#5636a4', glow: '#b58cff' },
  { name: 'rose', light: '#ffe4ec', base: '#ff8fb4', deep: '#bf4478', glow: '#ff9cc0' },
  { name: 'fern', light: '#d6fff5', base: '#4fdcc0', deep: '#197f7c', glow: '#66e8cc' },
  { name: 'moon', light: '#ffffff', base: '#e9eeff', deep: '#98a4d6', glow: '#e4eaff' },
];
const INK = '#1b1422';
// the colours of the set in play; the main module reads them live
export let PAL = WISP_PAL;

function hat(g, kind, R, behind) {
  const p = WISP_PAL[kind];
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (kind === 1 && behind) {
    // a lick of flame
    let gr = g.createLinearGradient(0, -R * 1.6, 0, -R * 0.7);
    gr.addColorStop(0, '#ffe9a0'); gr.addColorStop(1, p.base);
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(-R * 0.34, -R * 0.8); g.bezierCurveTo(-R * 0.42, -R * 1.2, R * 0.05, -R * 1.2, R * 0.14, -R * 1.62);
    g.bezierCurveTo(R * 0.36, -R * 1.3, R * 0.42, -R * 1.05, R * 0.34, -R * 0.8); g.closePath(); g.fill();
    g.fillStyle = '#fff3c4';
    g.beginPath(); g.moveTo(-R * 0.12, -R * 0.85); g.bezierCurveTo(-R * 0.14, -R * 1.08, R * 0.06, -R * 1.1, R * 0.1, -R * 1.3);
    g.bezierCurveTo(R * 0.2, -R * 1.1, R * 0.2, -R * 0.98, R * 0.16, -R * 0.85); g.closePath(); g.fill();
  } else if (kind === 2 && !behind) {
    // an acorn cap
    g.save(); g.beginPath(); g.arc(0, 0, R * 1.03, 0, TAU); g.clip();
    const gr = g.createLinearGradient(0, -R, 0, -R * 0.5);
    gr.addColorStop(0, '#a8743a'); gr.addColorStop(1, '#6e4420');
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, -R * 1.02, R * 0.86, R * 0.52, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(60,34,14,.55)'; g.lineWidth = R * 0.035;
    for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * R * 0.2 - R * 0.1, -R * 1.1); g.lineTo(i * R * 0.2 + R * 0.12, -R * 0.52); g.stroke(); g.beginPath(); g.moveTo(i * R * 0.2 + R * 0.1, -R * 1.1); g.lineTo(i * R * 0.2 - R * 0.12, -R * 0.52); g.stroke(); }
    g.restore();
    g.strokeStyle = '#6e4420'; g.lineWidth = R * 0.11;
    g.beginPath(); g.moveTo(0, -R * 0.98); g.quadraticCurveTo(R * 0.02, -R * 1.15, R * 0.12, -R * 1.26); g.stroke();
  } else if (kind === 3 && behind) {
    // a sprout
    g.strokeStyle = '#4c9a42'; g.lineWidth = R * 0.09;
    g.beginPath(); g.moveTo(0, -R * 0.9); g.lineTo(0, -R * 1.22); g.stroke();
    for (const s of [-1, 1]) {
      g.fillStyle = s < 0 ? '#7fcf55' : '#a4e86a';
      g.save(); g.translate(0, -R * 1.2); g.rotate(s * 0.9 - Math.PI / 2);
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(R * 0.24, -R * 0.2, R * 0.46, 0); g.quadraticCurveTo(R * 0.24, R * 0.2, 0, 0); g.fill();
      g.restore();
    }
  } else if (kind === 4 && behind) {
    // the point of a drop
    g.fillStyle = p.base;
    g.beginPath(); g.moveTo(-R * 0.5, -R * 0.78); g.quadraticCurveTo(-R * 0.14, -R * 1.02, R * 0.04, -R * 1.5); g.quadraticCurveTo(R * 0.2, -R * 1.02, R * 0.5, -R * 0.78); g.closePath(); g.fill();
    g.fillStyle = p.light; g.globalAlpha = 0.6;
    g.beginPath(); g.moveTo(-R * 0.2, -R * 0.9); g.quadraticCurveTo(-R * 0.04, -R * 1.06, R * 0.03, -R * 1.36); g.quadraticCurveTo(-R * 0.02, -R * 1.0, -R * 0.02, -R * 0.9); g.closePath(); g.fill();
    g.globalAlpha = 1;
  } else if (kind === 5 && !behind) {
    // a berry's little crown
    g.fillStyle = '#3c2a78';
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, r = i % 2 ? R * 0.1 : R * 0.27; g.lineTo(Math.cos(a) * r, -R * 0.9 + Math.sin(a) * r * 0.55); }
    g.closePath(); g.fill();
    g.strokeStyle = '#3c2a78'; g.lineWidth = R * 0.08;
    g.beginPath(); g.moveTo(0, -R * 0.92); g.quadraticCurveTo(-R * 0.02, -R * 1.12, -R * 0.14, -R * 1.2); g.stroke();
  } else if (kind === 6 && !behind) {
    // a blossom over one ear
    g.save(); g.translate(R * 0.56, -R * 0.72);
    g.fillStyle = '#fff0f4';
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - 0.3; g.beginPath(); g.ellipse(Math.cos(a) * R * 0.17, Math.sin(a) * R * 0.17, R * 0.15, R * 0.11, a, 0, TAU); g.fill(); }
    g.fillStyle = '#ffd24d'; g.beginPath(); g.arc(0, 0, R * 0.09, 0, TAU); g.fill();
    g.restore();
  } else if (kind === 7 && behind) {
    // twig antlers
    g.strokeStyle = '#d9c9a4'; g.lineWidth = R * 0.085;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(s * R * 0.34, -R * 0.82); g.quadraticCurveTo(s * R * 0.42, -R * 1.12, s * R * 0.6, -R * 1.34); g.stroke();
      g.beginPath(); g.moveTo(s * R * 0.43, -R * 1.1); g.lineTo(s * R * 0.24, -R * 1.3); g.stroke();
      g.beginPath(); g.moveTo(s * R * 0.52, -R * 1.24); g.lineTo(s * R * 0.72, -R * 1.2); g.stroke();
    }
  } else if (kind === 8 && behind) {
    // a ring of light for the moon wisp
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = R * 0.07;
    g.beginPath(); g.ellipse(0, -R * 1.14, R * 0.42, R * 0.11, 0, 0, TAU); g.stroke();
  }
}

function paintSprite(kind, R, dpr) {
  const S = R * 3.6, c = document.createElement('canvas');
  c.width = c.height = Math.ceil(S * dpr);
  const g = c.getContext('2d'), p = WISP_PAL[kind];
  g.scale(dpr, dpr); g.translate(S / 2, S * 0.56);
  hat(g, kind, R, true);
  let gr = g.createRadialGradient(-R * 0.34, -R * 0.4, R * 0.05, 0, 0, R);
  gr.addColorStop(0, p.light); gr.addColorStop(0.42, p.base); gr.addColorStop(1, p.deep);
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
  g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip();
  // light gathers at the far side of a drop
  gr = g.createRadialGradient(R * 0.25, R * 0.62, 0, R * 0.25, R * 0.62, R * 0.75);
  gr.addColorStop(0, p.light); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.globalAlpha = 0.5; g.fillStyle = gr; g.fillRect(-R, -R, R * 2, R * 2); g.globalAlpha = 1;
  g.fillStyle = kind === 1 || kind === 6 ? 'rgba(255,240,200,.35)' : 'rgba(255,120,150,.34)';
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * R * 0.5, R * 0.22, R * 0.17, R * 0.11, 0, 0, TAU); g.fill(); }
  g.restore();
  g.strokeStyle = p.deep; g.globalAlpha = 0.55; g.lineWidth = R * 0.05; g.beginPath(); g.arc(0, 0, R * 0.975, 0, TAU); g.stroke(); g.globalAlpha = 1;
  // shine
  g.fillStyle = 'rgba(255,255,255,.9)';
  g.beginPath(); g.ellipse(-R * 0.42, -R * 0.5, R * 0.22, R * 0.12, -0.7, 0, TAU); g.fill();
  g.beginPath(); g.arc(-R * 0.1, -R * 0.72, R * 0.05, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = R * 0.07; g.lineCap = 'round';
  g.beginPath(); g.arc(0, 0, R * 0.8, 0.35, 1.1); g.stroke();
  hat(g, kind, R, false);
  if (kind === 8) {
    // a crescent on the brow
    g.fillStyle = '#b9a6ee';
    g.beginPath(); g.arc(0, -R * 0.5, R * 0.17, 0, TAU); g.fill();
    g.fillStyle = WISP_PAL[8].base; g.beginPath(); g.arc(R * 0.07, -R * 0.54, R * 0.15, 0, TAU); g.fill();
  }
  return c;
}

// Pigment settles at the edges of a charm. The stamped silhouette is unique
// to its colour, so even an unlit board can be read without colour.
function charm(kind, p) {
  const c = document.createElement('canvas');
  c.width = c.height = 144;
  const g = c.getContext('2d');
  g.translate(72, 72); g.scale(1.4, 1.4);
  const disc = (x,y,r,color) => {
    g.fillStyle = color; g.beginPath(); g.arc(x,y,r,0,TAU); g.fill();
  };
  disc(0,0,51,p.deep);
  disc(0,-2,48,p.base);
  g.save(); g.clip();
  for (let i=0; i<170; i++) {
    const x = Math.random()*100-50, y = Math.random()*100-50;
    g.globalAlpha = 0.035 + Math.random()*0.06;
    disc(x,y,Math.random()*17, y + Math.random()*55 < 27 ? p.light : p.deep);
  }
  g.restore();
  g.strokeStyle = p.light; g.lineWidth = 2;
  g.beginPath(); g.arc(0,-2,45,0,TAU); g.stroke();
  g.beginPath(); g.arc(0,-1,39,3.5,4.45); g.stroke();
  disc(-9,-39,2,p.light);
  const stamps = [
    '', // flame, sun, leaf, droplet, star, heart, diamond, wild moon
    'M0 29 C-24 28 -28 9 -17 -6 Q-17 6 -10 5 C-13 -11 6 -14 1 -32 C28 -10 32 24 0 29Z',
    'M0 -34 L7 -18 23 -23 18 -7 34 0 18 7 23 23 7 18 0 34 -7 18 -23 23 -18 7 -34 0 -18 -7 -23 -23 -7 -18Z',
    'M-25 27 Q-21 18 -19 14 Q-32 -16 25 -26 Q27 22 -13 18 L12 -12 -28 31Z',
    'M0 -32 C-3 -22 -22 -4 -22 8 A22 22 0 0 0 22 8 C22 -4 3 -22 0 -32Z',
    'M0 -34 L9 -11 33 -10 14 6 20 28 0 15 -20 28 -14 6 -33 -10 -9 -11Z',
    'M0 28 C-59 -12 -14 -39 0 -16 C14 -39 59 -12 0 28Z',
    'M0 -33 L26 0 0 33 -26 0Z M0 -14 L-10 0 0 14 10 0Z',
    'M7 -29 A30 30 0 1 0 28 12 A24 24 0 0 1 7 -29 M16 -24 L20 -14 30 -10 20 -6 16 4 12 -6 2 -10 12 -14Z'
  ];
  const stamp = new Path2D(stamps[kind]);
  g.fillStyle = kind === 8 ? '#6261ae' : p.deep; g.fill(stamp);
  if (kind === 2) disc(0,0,10,p.light);
  return c;
}

export function createWisps(own = false) {
  let pal = WISP_PAL, R = 0, dpr = 1, sprites = [], glows = [], skin = skinById(DEFAULT_SKIN), built = null, pats = [];
  const faced = () => skin.id === 'wisps';

  function layout(radius, ratio, force, opts) {
    if (radius === R && ratio === dpr && !force) return;
    R = radius; dpr = ratio;
    if (skin.id === 'charms') {
      pal = WISP_PAL; built = null; sprites = pal.map((p, k) => p && charm(k, p));
    } else if (faced()) { pal = WISP_PAL; built = null; sprites = pal.map((p, k) => (p ? paintSprite(k, R, dpr) : null)); } else {
      built = buildSkin(skin, R, dpr, opts);
      pal = built.kinds.map((k) => (k ? k.pal : null));
      sprites = [];
    }
    if (own) PAL = pal;
    pats = [];
    glows = pal.map((p) => {
      if (!p) return null;
      const c = document.createElement('canvas'); c.width = c.height = 96;
      const g = c.getContext('2d'), gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
      gr.addColorStop(0, p.glow); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 96, 96);
      g.globalCompositeOperation = 'destination-in';
      const a = g.createRadialGradient(48, 48, 0, 48, 48, 48);
      a.addColorStop(0, 'rgba(0,0,0,.9)'); a.addColorStop(0.5, 'rgba(0,0,0,.42)'); a.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = a; g.fillRect(0, 0, 96, 96);
      return c;
    });
  }

  // a set of pieces; they are painted at the next layout, whatever the size
  function setSkin(id) {
    skin = skinById(id);
    R = 0;
  }

  // the liquid a ball melts into carries its surface, anchored at (x, y)
  function liquid(g, kind, x, y, k = 1) {
    if (!built) return pal[kind].base;
    let p = pats[kind];
    if (!p) p = pats[kind] = g.createPattern(flatMap(built, kind), 'repeat');
    const K = built.kinds[kind], s = (R * 3.2 * k) / K.TW;
    p.setTransform(new DOMMatrix([s, 0, 0, s, x, y]));
    return p;
  }

  // A ball: the frame it has turned to, and the next one fading in over it.
  // spin is in turns.
  function ball(g, kind, spin) {
    const K = built.kinds[kind], F = built.F, D = built.D, M = R * built.margin;
    let f = (((spin || 0) % 1) + 1) % 1 * F;
    const i0 = Math.floor(f) % F, i1 = (i0 + 1) % F, fr = f - Math.floor(f);
    g.drawImage(K.sheet, (i0 % K.cols) * D, Math.floor(i0 / K.cols) * D, D, D, -M, -M, M * 2, M * 2);
    if (fr > 0.04) {
      const a = g.globalAlpha;
      g.globalAlpha = a * fr;
      g.drawImage(K.sheet, (i1 % K.cols) * D, Math.floor(i1 / K.cols) * D, D, D, -M, -M, M * 2, M * 2);
      g.globalAlpha = a;
    }
  }

  function glow(g, kind, x, y, size, alpha) {
    if (alpha <= 0) return;
    g.globalAlpha = alpha;
    g.drawImage(glows[kind], x - size, y - size, size * 2, size * 2);
  }

  // o: scale (whole size), sx, sy (squash, from the wisp's foot), rot, look [x,y] in -1..1,
  //    eye 'open' | 'shut' | 'happy' | 'wide' | 'sleep', mouth 0..1, alpha, t
  function draw(g, kind, x, y, o = {}) {
    const k = o.scale ?? 1;
    if (k <= 0.01) return;
    const sx = (o.sx ?? 1) * k, sy = (o.sy ?? 1) * k, S = R * 3.6;
    g.save();
    if (o.alpha !== undefined) g.globalAlpha = o.alpha;
    g.translate(x, y + R); g.rotate(o.rot || 0); g.scale(sx, sy); g.translate(0, -R);
    if (skin.id === 'charms') {
      g.drawImage(sprites[kind], -R, -R, 2 * R, 2 * R);
      g.restore(); return;
    }
    if (!faced()) { ball(g, kind, o.spin); g.restore(); return; }
    g.drawImage(sprites[kind], -S / 2, -S * 0.56, S, S);
    if (kind === 8) {
      // the moon wisp carries every colour, turning slowly
      const h = ((o.t || 0) * 40) % 360, gr = g.createRadialGradient(R * 0.1, R * 0.2, 0, 0, 0, R * 0.9);
      gr.addColorStop(0, `hsla(${h},90%,72%,.5)`); gr.addColorStop(0.6, `hsla(${(h + 70) % 360},90%,70%,.22)`); gr.addColorStop(1, `hsla(${(h + 140) % 360},90%,70%,0)`);
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * 0.9, 0, TAU); g.fill();
    }
    face(g, o);
    g.restore();
  }

  function face(g, o) {
    const lx = (o.look ? o.look[0] : 0) * R * 0.09, ly = (o.look ? o.look[1] : 0) * R * 0.07, eye = o.eye || 'open';
    g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = R * 0.075;
    for (const s of [-1, 1]) {
      const ex = s * R * 0.3 + lx, ey = R * 0.0 + ly;
      if (eye === 'open' || eye === 'wide') {
        const b = eye === 'wide' ? 1.25 : 1;
        g.beginPath(); g.ellipse(ex, ey, R * 0.1 * b, R * 0.13 * b, 0, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,255,255,.95)';
        g.beginPath(); g.arc(ex - R * 0.03 + lx * 0.2, ey - R * 0.05, R * 0.04 * b, 0, TAU); g.fill();
        g.fillStyle = INK;
      } else if (eye === 'happy') {
        g.beginPath(); g.arc(ex, ey + R * 0.05, R * 0.1, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      } else if (eye === 'sleep') {
        g.beginPath(); g.arc(ex, ey - R * 0.03, R * 0.1, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
      } else {
        g.beginPath(); g.moveTo(ex - R * 0.09, ey); g.lineTo(ex + R * 0.09, ey); g.stroke();
      }
    }
    const m = o.mouth ?? 0;
    g.lineWidth = R * 0.06;
    if (m > 0.5) {
      g.fillStyle = '#3a1826';
      g.beginPath(); g.arc(lx, R * 0.24 + ly, R * 0.11, 0, Math.PI); g.closePath(); g.fill();
    } else {
      g.beginPath(); g.arc(lx, R * 0.19 + ly, R * 0.085, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
    }
  }

  // The liquid between tail (s0) and head (s1) on a path, r0 and r1 being the
  // radius at each end. Three coats: a dark edge, the colour, and a wet shine.
  function stream(g, kind, path, s0, s1, r0, r1, t) {
    const p = pal[kind], len = s1 - s0;
    if (len < 0.5) return;
    const step = Math.max(1.5, R * 0.1), n = Math.max(2, Math.ceil(len / step));
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, [x, y] = path.at(s0 + len * u);
      // thin in the middle like a pulled drop, with a slow ripple running down it
      const neck = 1 - 0.42 * Math.sin(Math.PI * u) * Math.min(1, len / (R * 3));
      const r = lerp(r0, r1, u * u * (3 - 2 * u)) * neck * (1 + 0.07 * Math.sin(u * 7 - t * 16));
      pts.push(x, y, r);
    }
    const coat = (grow, dx, dy, shrink) => {
      g.beginPath();
      for (let i = 0; i < pts.length; i += 3) {
        const r = pts[i + 2] * shrink + grow;
        g.moveTo(pts[i] + dx * pts[i + 2] + r, pts[i + 1] + dy * pts[i + 2]);
        g.arc(pts[i] + dx * pts[i + 2], pts[i + 1] + dy * pts[i + 2], r, 0, TAU);
      }
      g.fill();
    };
    g.fillStyle = p.deep; coat(R * 0.06, 0, 0, 1);
    const [hx, hy] = path.at(s1);
    g.fillStyle = liquid(g, kind, hx, hy); coat(0, 0, 0, 1);
    g.globalAlpha = 0.55; g.fillStyle = p.light; coat(0, -0.22, -0.26, 0.5); g.globalAlpha = 1;
  }

  // A piece leaving the board goes up as light. It takes a small breath in,
  // rises a little, fills with light from inside and shrinks to one bright
  // point, which is the firefly that flies off into the forest. A fine ring
  // opens where it stood and a few sparks curl away from it in spirals.
  // e runs 0..1; seed keeps each one its own.
  function vanishPose(e) {
    const a = clamp((e - 0.12) / 0.48, 0, 1);
    return { lift: R * 0.42 * ease(a), scale: 1 - 0.9 * Math.pow(a, 1.5), bright: ease(clamp((e - 0.08) / 0.4, 0, 1)) };
  }
  function vanish(g, kind, x, y, e, seed, t, spin) {
    if (e <= 0 || e >= 1) return;
    const p = pal[kind], base = g.globalAlpha, { lift, scale, bright } = vanishPose(e);
    const s = e < 0.14 ? Math.sin((Math.PI * e) / 0.14) : 0, cy = y - lift;
    // the ball, while it is still a ball, turning faster as it lifts
    if (scale > 0.16) {
      const k = scale * (1 - 0.06 * s);
      draw(g, kind, x, cy - R + R * k, { scale: k, sx: 1 + 0.12 * s, sy: 1 - 0.1 * s, spin: (spin || 0) + e * e * 1.2, eye: 'happy', mouth: 1, t, alpha: base });
    }
    g.save();
    g.globalCompositeOperation = 'lighter';
    // light fills it from inside, then it is only light
    const core = R * Math.max(scale, 0.14);
    const fade = 1 - ease(clamp((e - 0.55) / 0.3, 0, 1));
    if (bright > 0 && fade > 0) {
      glow(g, kind, x, cy, core * 2.6, bright * 0.85 * fade);
      const gr = g.createRadialGradient(x, cy, 0, x, cy, core * 1.05);
      gr.addColorStop(0, 'rgba(255,250,235,1)'); gr.addColorStop(0.5, p.light); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = base * bright * fade * 0.9; g.fillStyle = gr;
      g.beginPath(); g.arc(x, cy, core * 1.05, 0, TAU); g.fill();
    }
    // a fine ring opens where it stood
    const re = clamp((e - 0.1) / 0.62, 0, 1);
    if (re > 0 && re < 1) {
      g.globalAlpha = base * Math.pow(1 - re, 1.5) * 0.7;
      g.strokeStyle = p.light; g.lineWidth = Math.max(0.7, R * 0.045);
      g.beginPath(); g.arc(x, y, R * (0.9 + 0.75 * ease(re)), 0, TAU); g.stroke();
    }
    // sparks curl away in spirals, all turning the same way
    const q = clamp((e - 0.14) / 0.8, 0, 1);
    if (q > 0 && q < 1) {
      const n = 7, eq = 1 - Math.pow(1 - q, 2.2);
      g.fillStyle = p.light;
      for (let i = 0; i < n; i++) {
        const h = Math.sin(seed * (i + 1) * 12.9898) * 43758.5453, rnd = h - Math.floor(h);
        const a = seed + (i / n) * TAU + eq * (1.4 + rnd * 0.8), r = R * (0.35 + (0.75 + 0.35 * rnd) * eq);
        const sx = x + Math.cos(a) * r, sy = cy + Math.sin(a) * r * 0.85 - R * 0.25 * eq;
        const a1 = Math.sin(Math.PI * Math.min(1, q * 1.4)) * (1 - q);
        glow(g, kind, sx, sy, R * 0.32, a1 * 0.8);
        g.globalAlpha = base * a1; g.beginPath(); g.arc(sx, sy, R * (0.05 + 0.03 * rnd) * (1 - 0.5 * q), 0, TAU); g.fill();
      }
    }
    g.restore();
  }

  return {
    layout, setSkin, draw, glow, stream, vanish, vanishPose,
    get R() { return R; },
    get skin() { return skin.id; },
    // turns per second of a ball at rest
    get speed() { return skin.speed || 0; },
    // how much of a cell a piece fills: the wisps leave room for their hats
    get fill() { return faced() ? 0.36 : skin.id === 'charms' ? 0.415 : 0.45; },
  };
}

// A rounded path through the middles of the given points, with a lookup by
// distance along it.
export function smoothPath(points) {
  let pts = points.map((p) => [p[0], p[1]]);
  for (let pass = 0; pass < 3 && pts.length > 2; pass++) {
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      out.push([lerp(a[0], b[0], 0.25), lerp(a[1], b[1], 0.25)], [lerp(a[0], b[0], 0.75), lerp(a[1], b[1], 0.75)]);
    }
    out.push(pts[pts.length - 1]);
    pts = out;
  }
  const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const length = acc[acc.length - 1];
  let hint = 1;
  function at(s) {
    if (s <= 0) return pts[0];
    if (s >= length) return pts[pts.length - 1];
    if (acc[hint - 1] > s) hint = 1;
    while (acc[hint] < s) hint++;
    const k = (s - acc[hint - 1]) / (acc[hint] - acc[hint - 1] || 1);
    return [lerp(pts[hint - 1][0], pts[hint][0], k), lerp(pts[hint - 1][1], pts[hint][1], k)];
  }
  return { at, length };
}
