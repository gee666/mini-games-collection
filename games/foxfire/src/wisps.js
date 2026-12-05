// The wisps: small glowing drops with faces. Each colour also wears something
// from the forest on its head, so they can be told apart without colour.
//
// The body, shine and hat of each kind are painted once into a sprite. Eyes
// and mouth are drawn live, so a wisp can blink, look about and smile. A
// moving wisp is drawn as a stream: a run of overlapping discs along its path,
// and a wisp that leaves the board melts into a fading puddle (melt).

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => t * t * (3 - 2 * t);

export const PAL = [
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

function hat(g, kind, R, behind) {
  const p = PAL[kind];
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
  const g = c.getContext('2d'), p = PAL[kind];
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
    g.fillStyle = PAL[8].base; g.beginPath(); g.arc(R * 0.07, -R * 0.54, R * 0.15, 0, TAU); g.fill();
  }
  return c;
}

export function createWisps() {
  let R = 0, dpr = 1, sprites = [], glows = [];

  function layout(radius, ratio) {
    if (radius === R && ratio === dpr) return;
    R = radius; dpr = ratio;
    sprites = PAL.map((p, k) => (p ? paintSprite(k, R, dpr) : null));
    glows = PAL.map((p) => {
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
    const p = PAL[kind], len = s1 - s0;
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
    g.fillStyle = p.base; coat(0, 0, 0, 1);
    g.globalAlpha = 0.55; g.fillStyle = p.light; coat(0, -0.22, -0.26, 0.5); g.globalAlpha = 1;
  }

  // A wisp leaving the board melts: it gulps, its crown slumps, the body sags
  // and spreads into a puddle with a wobbling edge, drips run from its foot,
  // and the puddle fades into the moss. e runs 0..1; seed keeps each one its own.
  function melt(g, kind, x, y, e, seed, t) {
    if (e <= 0 || e >= 1) return;
    const p = PAL[kind], foot = y + R;
    if (e < 0.12) {
      const s = Math.sin((Math.PI * e) / 0.12);
      draw(g, kind, x, y, { sx: 1 + 0.14 * s, sy: 1 - 0.12 * s, eye: 'happy', mouth: 1, t });
      return;
    }
    const m = (e - 0.12) / 0.88, em = ease(m);
    // the puddle sinks a little into the moss as it spreads, so it ends as a soft lens
    const sy = lerp(1, 0.2, Math.pow(em, 0.85)), sx = lerp(1, 1.8, em), cy = foot - R * sy + R * 0.12 * em;
    const wob = 0.17 * Math.sin(Math.PI * Math.min(1, m * 1.25));
    const fade = m < 0.42 ? 1 : 1 - ease((m - 0.42) / 0.58);
    const base = g.globalAlpha;
    // the outline, smoothed through the midpoints of its points
    const K = 26, px = new Float32Array(K), py = new Float32Array(K);
    for (let j = 0; j < K; j++) {
      const a = (j / K) * TAU, ca = Math.cos(a), sa = Math.sin(a);
      const r = 1 + wob * (0.6 * Math.sin(3 * a + seed + t * 2.6) + 0.4 * Math.sin(5 * a - t * 3.4 + seed * 1.7));
      px[j] = x + ca * R * sx * r * (1 + 0.32 * m * Math.max(0, sa));
      py[j] = Math.min(cy + sa * R * sy * r * (sa < 0 ? 1 - 0.22 * m : 1), foot + R * 0.02 + R * 0.14 * em * (1 - 0.6 * Math.abs(ca)));
    }
    const body = new Path2D();
    body.moveTo((px[K - 1] + px[0]) / 2, (py[K - 1] + py[0]) / 2);
    for (let j = 0; j < K; j++) { const k = (j + 1) % K; body.quadraticCurveTo(px[j], py[j], (px[j] + px[k]) / 2, (py[j] + py[k]) / 2); }

    g.save();
    g.globalAlpha = base * fade;
    // drips from the foot, each with a bead at its end
    // each drip stretches, lets its bead go, and draws back into the puddle
    const hash = (k) => { const h = Math.sin(seed * k * 12.9898 + k * 78.233) * 43758.5453; return h - Math.floor(h); };
    const drips = 2 + (hash(9) < 0.5 ? 1 : 0);
    for (let i = 0; i < drips; i++) {
      const rnd = hash(i + 1), rnd2 = hash(i + 5);
      const at = 0.03 + rnd2 * 0.22, k = clamp((m - at) / 0.42, 0, 1);
      if (k <= 0) continue;
      const fall = clamp((m - at - 0.42) / 0.4, 0, 1);
      const dx = x + ((i + 0.5) / drips - 0.5 + (rnd - 0.5) * 0.3) * R * 1.3 * sx, top = foot - R * 0.06 + R * 0.12 * em;
      const reach = R * (0.2 + 0.6 * rnd) * ease(k), len = reach * (1 - 0.85 * fall);
      const w = R * (0.1 + 0.05 * rnd) * (1 - 0.4 * k), rd = R * (0.07 + 0.05 * rnd2) * (1 - 0.3 * fall);
      g.fillStyle = p.base;
      g.beginPath();
      g.moveTo(dx - w * 1.7, top);
      g.quadraticCurveTo(dx - w * 0.45, top + R * 0.03, dx - rd * 0.4 * (1 - fall), top + len);
      if (fall <= 0) g.arc(dx, top + len + rd * 0.6, rd, Math.PI * 1.15, Math.PI * -0.15, true);
      g.lineTo(dx + rd * 0.4 * (1 - fall), top + len);
      g.quadraticCurveTo(dx + w * 0.45, top + R * 0.03, dx + w * 1.7, top);
      g.closePath(); g.fill();
      // the bead that let go falls and fades
      const by = top + reach + rd * 0.6 + R * 0.9 * fall * fall;
      if (fall > 0) { g.globalAlpha = base * fade * (1 - fall); g.beginPath(); g.ellipse(dx, by, rd * (1 - 0.2 * fall), rd * (1 + 0.3 * fall), 0, 0, TAU); g.fill(); }
      g.fillStyle = p.light; g.globalAlpha = base * fade * 0.7 * (1 - fall);
      g.beginPath(); g.arc(dx - rd * 0.3, by - rd * 0.25, rd * 0.32, 0, TAU); g.fill();
      g.globalAlpha = base * fade;
    }
    // the colour, a lighter bloom inside it like wet paint, and a fine edge
    const gr = g.createRadialGradient(x - R * 0.3 * sx, cy - R * 0.35 * sy, R * 0.05, x, cy, R * 1.15 * sx);
    gr.addColorStop(0, p.light); gr.addColorStop(0.45, p.base); gr.addColorStop(1, p.deep);
    g.fillStyle = gr; g.fill(body);
    g.save();
    g.globalAlpha = base * fade * 0.32;
    const bx = x - R * 0.12 * sx, by = cy - R * 0.18 * sy;
    g.translate(bx, by); g.scale(0.62, 0.55); g.translate(-bx, -by);
    g.fillStyle = p.light; g.fill(body);
    g.restore();
    g.strokeStyle = p.deep; g.globalAlpha = base * fade * 0.6; g.lineWidth = Math.max(0.6, R * 0.04); g.stroke(body);
    // the shine slides off, the face melts away with the crown
    const lit = (1 - m) * fade;
    if (lit > 0.02) {
      g.globalAlpha = base * lit * 0.85; g.fillStyle = '#fff';
      g.beginPath(); g.ellipse(x - R * 0.4 * sx, cy - R * 0.42 * sy, R * 0.2 * (1 - 0.5 * m), R * 0.1 * sy, -0.6 * sy, 0, TAU); g.fill();
    }
    const face = 1 - m / 0.5;
    if (face > 0) {
      g.globalAlpha = base * face; g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = R * 0.07;
      for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * R * 0.3 * lerp(1, 1.3, m), cy + R * 0.05 * sy, R * 0.1, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
      g.beginPath(); g.arc(x, cy + R * 0.2 * sy, R * 0.09 * sx, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
    }
    g.restore();
    // early on the painted wisp itself, hat and all, sags on top and fades into the liquid
    if (m < 0.3) draw(g, kind, x, y, { sx, sy, eye: 'happy', mouth: 1, alpha: base * (1 - m / 0.3), t });
  }

  return { layout, draw, glow, stream, melt, get R() { return R; } };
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
