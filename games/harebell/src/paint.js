// The paintbox. Every thing in the picture is a flat shape filled the way
// watercolour fills it: a wash that is uneven, darker where the pigment pooled
// along the edge, with blooms and the grain of the paper showing through, and
// a thin pencil line round it.
//
// Shapes are given as functions that trace a path. Sprites are painted once
// into small canvases, in paces, with the origin at the foot of the thing.

import { makeRng } from './rules.js?v=51980154';
import * as F from './flora.js?v=51980154';
import * as K from './kin.js?v=51980154';
import * as A from './afar.js?v=51980154';
import { wheel } from './skies.js?v=51980154';

export const TAU = Math.PI * 2;
export const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// lighter goes towards warm paper, darker towards a cool violet shadow
export const tone = (c, k) => (k >= 0 ? mix(c, [255, 248, 228], k) : mix(c, [52, 44, 78], -k));

// pushes a colour away from grey: the palette is written muted and painted a little stronger
export const vivid = (c, k = 1.15) => { const m = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return c.map((x) => Math.max(0, Math.min(255, m + (x - m) * k))); };

export const INK = [70, 52, 60];
export const CREAM = [248, 238, 212];
export const GOLD = [240, 194, 96];

// ------------------------------------------------------------------ textures
function valueNoise(size, period, rnd) {
  const grid = new Float32Array(period * period);
  for (let i = 0; i < grid.length; i++) grid[i] = rnd();
  const out = new Float32Array(size * size), k = period / size;
  for (let y = 0; y < size; y++) {
    const fy = y * k, iy = fy | 0, ty = fy - iy, sy = ty * ty * (3 - 2 * ty), y0 = (iy % period) * period, y1 = ((iy + 1) % period) * period;
    for (let x = 0; x < size; x++) {
      const fx = x * k, ix = fx | 0, tx = fx - ix, sx = tx * tx * (3 - 2 * tx), x0 = ix % period, x1 = (ix + 1) % period;
      const a = grid[y0 + x0] + (grid[y0 + x1] - grid[y0 + x0]) * sx, b = grid[y1 + x0] + (grid[y1 + x1] - grid[y1 + x0]) * sx;
      out[y * size + x] = a + (b - a) * sy;
    }
  }
  return out;
}

function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }

// Two tiles that repeat. Both are neutral: they only lighten and darken.
//   grain  the tooth of the paper, fine speckle
//   bloom  slow blotches with the dark rim a drying wash leaves
export function makeTextures(seed = 7) {
  const rnd = makeRng(seed);
  const tile = (size, fn) => {
    const c = canvas(size, size), g = c.getContext('2d'), im = g.createImageData(size, size), d = im.data;
    for (let i = 0; i < size * size; i++) {
      const v = fn(i);                       // -1 dark .. 1 light
      const dark = v < 0;
      d[i * 4] = dark ? 58 : 255; d[i * 4 + 1] = dark ? 46 : 250; d[i * 4 + 2] = dark ? 70 : 232;
      d[i * 4 + 3] = Math.min(255, Math.abs(v) * 255);
    }
    g.putImageData(im, 0, 0);
    return c;
  };
  const GS = 256, n1 = valueNoise(GS, 128, rnd), n2 = valueNoise(GS, 48, rnd), n3 = valueNoise(GS, 12, rnd);
  const grain = tile(GS, (i) => {
    const fine = (rnd() - 0.5) * 0.5 + (n1[i] - 0.5) * 0.9 + (n2[i] - 0.5) * 0.5;
    // paper has more pits than bumps
    return (fine < 0 ? fine * 0.24 : fine * 0.16) + (n3[i] - 0.5) * 0.08;
  });
  const BS = 512, b1 = valueNoise(BS, 3, rnd), b2 = valueNoise(BS, 7, rnd), b3 = valueNoise(BS, 17, rnd), b4 = valueNoise(BS, 40, rnd);
  const bloom = tile(BS, (i) => {
    const v = b1[i] * 0.45 + b2[i] * 0.3 + b3[i] * 0.17 + b4[i] * 0.08 - 0.5;
    const rim = Math.exp(-((Math.abs(v) - 0.085) ** 2) / 0.00009) * 0.1;   // the edge of a backrun
    return v * 0.86 - rim;
  });
  return { grain, bloom };
}

// ------------------------------------------------------------------- shapes
export const circ = (x, y, r) => (g) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
export const ell = (x, y, rx, ry, rot = 0) => (g) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); };
export const poly = (pts, close = true) => (g) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); if (close) g.closePath(); };
// a closed curve through the points
export const blob = (pts) => (g) => {
  const n = pts.length, m = (i) => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
  g.beginPath(); const s = m(0); g.moveTo(s[0], s[1]);
  for (let i = 1; i <= n; i++) { const p = pts[i % n], q = m(i); g.quadraticCurveTo(p[0], p[1], q[0], q[1]); }
  g.closePath();
};
// stands on the ground: a rounded arch, w wide and h high; k squares its shoulders
export const arch = (x, w, h, k = 0.55) => (g) => {
  const a = w / 2;
  g.beginPath(); g.moveTo(x - a, 0);
  g.bezierCurveTo(x - a, -h * (0.5 + k * 0.6), x - a * k, -h, x, -h);
  g.bezierCurveTo(x + a * k, -h, x + a, -h * (0.5 + k * 0.6), x + a, 0);
  g.closePath();
};
export const spiral = (cx, cy, R, turns = 2.5, dir = 1, a0 = 0, r0 = 0) => (g) => {
  g.beginPath();
  const n = Math.ceil(turns * 26);
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = a0 + dir * u * turns * TAU, r = r0 + (R - r0) * u;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    if (i) g.lineTo(x, y); else g.moveTo(x, y);
  }
};
// three spirals that meet in the middle
export const triskele = (cx, cy, R, rot = 0) => (g) => {
  g.beginPath();
  for (let k = 0; k < 3; k++) {
    const a = rot + (k * TAU) / 3, d = R * 0.52, ox = cx + Math.cos(a) * d, oy = cy + Math.sin(a) * d, n = 48, turns = 1.6;
    for (let i = 0; i <= n; i++) {
      const u = i / n, th = a + Math.PI - (1 - u) * turns * TAU, r = d * (0.08 + 0.92 * u);
      const x = ox + Math.cos(th) * r, y = oy + Math.sin(th) * r;
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
  }
};

// ------------------------------------------------------------------ painter
export class Painter {
  constructor(g, tex, rnd, w, h) { this.g = g; this.tex = tex; this.rnd = rnd; this.w = w; this.h = h; this.pat = {}; }

  pattern(name, scale) {
    const p = this.g.createPattern(this.tex[name], 'repeat');
    if (p.setTransform) p.setTransform(new DOMMatrix().translate(this.rnd() * 512, this.rnd() * 512).scale(scale));
    return p;
  }

  // col [r,g,b]. alpha: how much paint. bloom, grain, edge: how much of each
  // mark. line: the pencil, 0 for none. lw, ew: widths of pencil and pooled edge.
  // box [top, bottom]: lit from above and shaded below between these heights.
  wash(path, col, { alpha = 1, bloom = 1, grain = 1, edge = 1, line = 0.6, lw = 0.022, ew = 0.1, box = null, light = 0.14, lineCol = INK, bs = 1 } = {}) {
    const g = this.g;
    col = vivid(col);
    g.save();
    path(g);
    g.globalAlpha = alpha; g.fillStyle = rgb(col); g.fill();
    g.clip();
    if (box && light) {
      const gr = g.createLinearGradient(0, box[0], 0, box[1]);
      gr.addColorStop(0, `rgba(255,248,224,${light})`); gr.addColorStop(0.5, 'rgba(255,248,224,0)');
      gr.addColorStop(0.55, 'rgba(52,44,84,0)'); gr.addColorStop(1, `rgba(52,44,84,${light * 1.1})`);
      g.fillStyle = gr; g.fillRect(-1e4, -1e4, 2e4, 2e4);
    }
    if (edge) {
      const dk = tone(col, -0.5);
      g.lineJoin = 'round';
      path(g); g.strokeStyle = rgb(dk, 0.13 * edge); g.lineWidth = ew * 2.4; g.stroke();
      path(g); g.strokeStyle = rgb(dk, 0.2 * edge); g.lineWidth = ew; g.stroke();
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (bloom) { g.globalAlpha = Math.min(1, bloom * alpha * 0.8); g.fillStyle = this.pattern('bloom', bs * (0.35 + this.rnd() * 0.3)); g.fillRect(0, 0, this.w, this.h); }
    if (grain) { g.globalAlpha = Math.min(1, grain * alpha * 0.75); g.fillStyle = this.pattern('grain', 1); g.fillRect(0, 0, this.w, this.h); }
    g.restore();
    if (line) this.stroke(path, lineCol, line, lw);
  }

  stroke(path, col, alpha = 0.5, lw = 0.022) {
    const g = this.g;
    path(g); g.strokeStyle = rgb(col, alpha); g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
  }

  dot(x, y, r, col, alpha = 1) { const g = this.g; g.fillStyle = rgb(col, alpha); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
}

// A sprite: wu by hu paces, painted at ppu pixels to the pace. The foot of the
// thing is at the middle of the bottom edge, a little above it.
export function makeSprite(tex, seed, wu, hu, ppu, draw) {
  const cv = canvas(wu * ppu, hu * ppu), g = cv.getContext('2d'), rnd = makeRng(seed);
  g.setTransform(ppu, 0, 0, ppu, (wu * ppu) / 2, (hu - 0.12) * ppu);
  const P = new Painter(g, tex, rnd, cv.width, cv.height);
  draw(P, rnd, g);
  return { cv, ppu, w: wu, h: hu, ax: wu / 2, ay: hu - 0.12, meta: P.meta };
}

// Lays the paper over something already drawn, so a thing painted live every
// frame (the hare) has the same surface as the sprites.
export function paperOver(g, tex, w, h, ox = 0, oy = 0, amount = 1) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = 0.8 * amount; g.fillStyle = g.createPattern(tex.bloom, 'repeat'); g.translate(ox, oy); g.fillRect(-ox, -oy, w, h);
  g.globalAlpha = amount; g.fillStyle = g.createPattern(tex.grain, 'repeat'); g.fillRect(-ox, -oy, w, h);
  g.restore();
}

// ----------------------------------------------------------------- the things
const GREENS = [[101,147,94],[64,120,99],[50,108,104],[157,170,82],[79,141,124],[50,107,88]];
const RARE = [[226, 176, 170], [198, 156, 180]];   // a tree in blossom
const TRUNK = [87, 70, 68];
const STONES = [[150, 150, 156], [168, 160, 150], [134, 142, 160], [158, 152, 168]];
const pick = (r, list) => list[(r() * list.length) | 0];

function trunk(P, h, w = 0.13, col = TRUNK) {
  P.wash((g) => { g.beginPath(); g.moveTo(-w, 0.02); g.quadraticCurveTo(-w * 0.35, -h * 0.5, -w * 0.4, -h); g.lineTo(w * 0.4, -h); g.quadraticCurveTo(w * 0.35, -h * 0.5, w, 0.02); g.closePath(); }, col, { line: 0.45, ew: 0.05, bloom: 0.6 });
}

function treeRound(P, r, blossom) {
  const R = 1.25 + r() * 0.75, th = 1.5 + r() * 1.3, cy = -(th + R * 0.8), col = blossom ? pick(r, RARE) : pick(r, GREENS);
  trunk(P, th + R * 0.3);
  P.wash(circ(0, cy, R), col, { alpha: 0.94, box: [cy - R, cy + R], ew: 0.16 });
  P.wash(circ(-R * 0.2, cy - R * 0.22, R * 0.6), tone(col, 0.3), { alpha: 0.32, line: 0, edge: 0.4, grain: 0 });
  // the branches show through the leaves
  const br = tone(TRUNK, -0.15);
  P.stroke((g) => {
    g.beginPath(); g.moveTo(0, cy + R * 0.95); g.lineTo(0, cy - R * 0.25);
    g.moveTo(0, cy + R * 0.45); g.quadraticCurveTo(-R * 0.1, cy, -R * 0.5, cy - R * 0.2);
    g.moveTo(0, cy + R * 0.15); g.quadraticCurveTo(R * 0.12, cy - R * 0.2, R * 0.45, cy - R * 0.42);
    g.moveTo(-R * 0.26, cy + R * 0.04); g.lineTo(-R * 0.3, cy - R * 0.4);
    g.moveTo(0, cy - R * 0.05); g.lineTo(-R * 0.14, cy - R * 0.55);
  }, br, 0.42, 0.04);
  P.stroke(spiral(R * 0.18, cy + R * 0.1, R * 0.53, 1.95, r() < 0.5 ? 1 : -1, r() * TAU), CREAM, 0.34, 0.022);
  // Almond-shaped leaves gather in flecks about the rim.
  const g=P.g;
  for(let i=0;i<86;i++){
    const a=r()*TAU, d=R*(.36+.58*Math.sqrt(r())), x=d*Math.cos(a), y=cy+d*Math.sin(a);
    g.fillStyle=rgb(r()<.5?CREAM:tone(col,-.65),.15+r()*.35);
    ell(x,y,.034*R,(.04+r()*.06)*R,a+r()*.9)(g);g.fill();
    if(i%4===0)P.dot(x+.04,y-.07,.034,CREAM,.7);
  }
  P.stroke(spiral(-R*.44,cy-R*.43,R*.24,1.4,-1),CREAM,.46,.022);
}

function birch(P, r, col = mix([170, 180, 104], [214, 186, 104], r())) {
  const h = 3.4 + r() * 1.2;
  trunk(P, h, 0.09, [232, 226, 212]);
  P.stroke((g) => { g.beginPath(); for (let i = 0; i < 7; i++) { const y = -0.3 - (h - 1.3) * (i / 7) - r() * 0.2, s = r() < 0.5 ? -1 : 1; g.moveTo(s * 0.07, y); g.lineTo(s * 0.01, y - 0.02); } }, INK, 0.6, 0.04);
  for (let i = 0; i < 5; i++) {
    const a = r() * TAU, d = 0.25 + r() * 0.5, R = 0.42 + r() * 0.26;
    P.wash(circ(Math.cos(a) * d, -h + Math.sin(a) * d * 0.7, R), tone(col, (r() - 0.5) * 0.2), { alpha: 0.82, line: 0.35, ew: 0.07 });
  }
}

// a slab with a rounded, slightly leaning top
const slab = (r, w, h, lean = 0) => {
  const a = w / 2, t = lean * w, s = 0.78 + r() * 0.14;
  return blob([[-a, 0.04], [-a * 0.96 + t * 0.4, -h * 0.5], [-a * s + t, -h * 0.94], [t + (r() - 0.5) * a * 0.5, -h * 1.03], [a * s + t, -h * 0.9], [a * 0.98 + t * 0.4, -h * 0.5], [a, 0.04], [0, 0.07]]);
};

function carve(P, r, x, y, R, col = CREAM, alpha = 0.6) {
  const k = r();
  if (k < 0.4) P.stroke(triskele(x, y, R, r() * TAU), col, alpha, 0.03);
  else if (k < 0.8) P.stroke(spiral(x, y, R * 0.8, 2.6, r() < 0.5 ? 1 : -1, r() * TAU), col, alpha, 0.03);
  else { P.stroke(circ(x, y, R * 0.75), col, alpha, 0.03); P.stroke(circ(x, y, R * 0.45), col, alpha, 0.03); P.dot(x, y, R * 0.12, col, alpha); }
}

function standing(P, r, w, h, col, glow) {
  const lean = (r() - 0.5) * 0.16, path = slab(r, w, h, lean), cr = makeRng((r() * 1e9) | 0);
  if (!glow) P.wash(path, col, { box: [-h, 0], ew: 0.12, light: 0.18 });
  if (w===1.02) {
    const x=lean*w*.7;
    if(!glow){
      P.g.save();path(P.g);P.g.clip();
      P.stroke(path,[32,47,85],.32,.18);
      P.stroke(poly([[-.38,-.2],[-.3,-1.2],[x-.31,-2.17],[x,-2.32]],false),CREAM,.47,.026);
      for(let i=0;i<14;i++)P.dot((r()-.5)*w,-r()*.46,.03+r()*.1,[116,161,111],.67);
      P.g.restore();
    }
    P.stroke(circ(x,-h*.62,.38),CREAM,.62,.019);
    P.stroke(poly([[x,-1.04],[x+.082,-.9],[x,-.76],[x-.082,-.9]]),GOLD,.93,.04);
  }
  if (glow) { P.g.shadowColor = 'rgba(255,226,150,.9)'; P.g.shadowBlur = 10; }
  carve(P, cr, lean * w * 0.7, -h * 0.62, Math.min(w * 0.36, h * 0.24), glow ? [255, 236, 180] : CREAM, glow ? 0.9 : 0.62);
}

function boulder(P, r) {
  const w = 0.8 + r() * 0.9, h = 0.4 + r() * 0.4, col = pick(r, STONES);
  P.wash(arch(0, w, h, 0.62), col, { box: [-h, 0], ew: 0.08 });
  if (r() < 0.5) P.wash(arch(w * 0.42, w * 0.5, h * 0.55, 0.6), tone(col, 0.1), { box: [-h * 0.55, 0], ew: 0.06 });
}

function cottage(P, r, lit, white = false) {
  const w = 1.5 + r() * 0.5, wall = white ? [226, 198, 176] : [240, 230, 206], roof = r() < 0.5 && !white ? [112, 116, 140] : white ? [240, 246, 252] : [196, 164, 104], hw = 1.45, hr = 1.25 + r() * 0.25;
  const wins = [[-w * 0.52, -0.82], [w * 0.52, -0.82]];
  P.meta = { sx: w * 0.5 + 0.17, sy: hw + hr + 0.32 };   // the top of the chimney
  if (lit) {
    const g = P.g;
    for (const [x, y] of wins) {
      const gr = g.createRadialGradient(x, y, 0, x, y, 1.1); gr.addColorStop(0, 'rgba(255,214,120,.75)'); gr.addColorStop(1, 'rgba(255,200,110,0)');
      g.fillStyle = gr; g.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
      g.fillStyle = 'rgba(255,232,160,.95)'; g.fillRect(x - 0.19, y - 0.21, 0.38, 0.42);
    }
    return;
  }
  // chimney, wall, roof
  P.wash(poly([[w * 0.5, -hw - hr * 0.5], [w * 0.5, -hw - hr - 0.32], [w * 0.5 + 0.34, -hw - hr - 0.32], [w * 0.5 + 0.34, -hw - hr * 0.5]]), tone(wall, -0.12), { ew: 0.05 });
  P.wash(poly([[-w, 0.03], [-w, -hw], [w, -hw], [w, 0.03]]), wall, { box: [-hw, 0], ew: 0.1, light: 0.1 });
  P.wash((g) => { g.beginPath(); g.moveTo(-w - 0.22, -hw + 0.06); g.quadraticCurveTo(-w - 0.05, -hw - hr * 0.8, -w * 0.72, -hw - hr); g.lineTo(w * 0.72, -hw - hr); g.quadraticCurveTo(w + 0.05, -hw - hr * 0.8, w + 0.22, -hw + 0.06); g.closePath(); },
    roof, { box: [-hw - hr, -hw], ew: 0.1 });
  P.stroke((g) => { g.beginPath(); for (let i = 1; i < 4; i++) { const y = -hw - (hr * i) / 4; g.moveTo(-w - 0.12 + i * 0.09, y); g.quadraticCurveTo(0, y + 0.07, w + 0.12 - i * 0.09, y); } }, tone(roof, -0.4), 0.3, 0.022);
  // Thatch and scalloped eaves.
  const g=P.g;
  for(let k=0;k<32;k++){
    const u=k/31*2-1;
    P.stroke(poly([[u*w*.69,-hw-hr+.06],[u*(w+.11),-hw-.08-r()*.21]],false),CREAM,.2,.02);
  }
  for(let k=0;k<12;k++){
    const x=(k/11-.5)*w*2;
    g.fillStyle=rgb(tone(roof,-.26),.8);ell(x,-hw+.035,w*.105,.105)(g);g.fill();
  }
  P.stroke(poly([[-w,-hw+.13],[w,-hw+.13]],false),INK,.25,.07);
  // door with a round head, two windows
  P.wash((g) => { g.beginPath(); g.moveTo(-0.2, 0.03); g.lineTo(-0.2, -0.62); g.arc(0, -0.62, 0.2, Math.PI, 0); g.lineTo(0.2, 0.03); g.closePath(); }, [104, 132, 140], { ew: 0.04 });
  P.dot(.1,-.34,.036,GOLD);
  P.stroke(arch(0,.54,.92,.86),[154,118,94],.8,.045);
  for (const [x, y] of wins) {
    P.wash(poly([[x - 0.19, y - 0.21], [x + 0.19, y - 0.21], [x + 0.19, y + 0.21], [x - 0.19, y + 0.21]]), [236, 196, 110], { ew: 0.04, bloom: 0.5 });
    P.stroke((g) => { g.beginPath(); g.moveTo(x, y - 0.21); g.lineTo(x, y + 0.21); g.moveTo(x - 0.19, y); g.lineTo(x + 0.19, y); }, INK, 0.4, 0.018);
  }
}

function sheep(P, r) {
  const dir = r() < 0.5 ? -1 : 1, wool = [244, 236, 216], dark = [72, 62, 76];
  P.stroke((g) => { g.beginPath(); for (const x of [-0.28, -0.14, 0.16, 0.3]) { g.moveTo(x, -0.3); g.lineTo(x, 0); } }, dark, 0.85, 0.05);
  const pts = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, b = i % 2 ? 1.08 : 0.94; pts.push([Math.cos(a) * 0.5 * b, -0.52 + Math.sin(a) * 0.3 * b]); }
  P.wash(blob(pts), wool, { box: [-0.85, -0.2], ew: 0.06, light: 0.2 });
  P.stroke(spiral(-dir * 0.08, -0.52, 0.17, 1.7, dir, 0), tone(wool, -0.35), 0.5, 0.022);
  P.wash(ell(dir * 0.52, -0.66, 0.15, 0.19, dir * 0.4), dark, { ew: 0.03, bloom: 0.4, line: 0.3 });
  P.wash(ell(dir * 0.4, -0.8, 0.08, 0.04, dir * 0.6), dark, { edge: 0, bloom: 0, line: 0 });
}

function haystack(P, r) {
  const w = 1.5 + r() * 0.4, h = 1.3 + r() * 0.4, col = [226, 208, 152];
  P.wash(arch(0, w, h, 0.5), col, { box: [-h, 0], ew: 0.1 });
  P.stroke(spiral(0, -h * 0.5, w * 0.26, 2.2, 1, r() * TAU), tone(col, -0.4), 0.4, 0.026);
  P.stroke((g) => { g.beginPath(); g.moveTo(0, -h); g.lineTo(0.03, -h - 0.2); }, tone(col, -0.4), 0.6, 0.03);
}

function lantern(P, r, lit) {
  const g = P.g, y = -1.75;
  if (lit) {
    const gr = g.createRadialGradient(0.3, y, 0, 0.3, y, 1.5); gr.addColorStop(0, 'rgba(255,220,130,.85)'); gr.addColorStop(0.25, 'rgba(255,206,120,.35)'); gr.addColorStop(1, 'rgba(255,200,110,0)');
    g.fillStyle = gr; g.fillRect(-1.3, y - 1.6, 3.2, 3.2);
    return;
  }
  P.stroke((g2) => { g2.beginPath(); g2.moveTo(0, 0); g2.lineTo(0, -2.05); g2.quadraticCurveTo(0.02, -2.3, 0.3, -2.1); g2.lineTo(0.3, -1.95); }, [92, 76, 76], 0.9, 0.06);
  P.wash(circ(0.3, y, 0.2), [242, 208, 128], { ew: 0.04, light: 0 });
  P.stroke(spiral(0.3, y, 0.11, 1.4, 1, 0), [176, 120, 60], 0.6, 0.02);
}

// Low banks of grass. Dense strokes at the root, seed heads above.
function grass(P,r) {
  const g=P.g;
  for(let i=0;i<38;i++){
    const x=(r()-.5)*1.6, side=r()-.5, h=(.1+.44*r())*(1-.8*Math.abs(x)), y=(r()-.5)*.09;
    g.fillStyle=rgb(pick(r,[[47,105,91],[113,152,84],[187,191,108],[73,130,94]]),.87);
    g.beginPath(); g.moveTo(x-.023,y);g.quadraticCurveTo(x,-h*.7,x+side*.45,-h);
    g.quadraticCurveTo(x+.03,-h*.45,x+.031,y);g.fill();
    if(i%4===0)P.dot(x+side*.45,-h,.014+r()*.016,CREAM,.87);
  }
}

function tuft(P, r) {
  const col = pick(r, GREENS), n = 5 + ((r() * 3) | 0);
  P.stroke((g) => { g.beginPath(); for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * 0.36, a = (i / (n - 1) - 0.5) * 1.3; g.moveTo(x, 0); g.quadraticCurveTo(x + a * 0.1, -0.25, x + a * 0.34, -0.36 - r() * 0.2); } }, tone(col, -0.3), 0.75, 0.03);
}

function flowers(P, r, kind) {
  const n = 4 + ((r() * 4) | 0), stem = [41, 102, 81];
  const head = kind === 'bell' ? [116, 117, 216] : kind === 'gold' ? [240, 204, 120] : kind === 'heather' ? [176, 132, 176] : CREAM;
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * 0.54, h = 0.3 + r() * 0.42, bend = (r() - 0.5) * 0.26;
    P.g.fillStyle=rgb(stem,.85);
    ell(x+.05,-h*.22,.037,h*.2,.62)(P.g);P.g.fill();
    if (kind === 'bell') {
      // a harebell: the stem arches over and the bell hangs from it
      const tx = Math.max(-.47,Math.min(.47,x+bend+(bend<0?-.14:.14))), ty=-h;
      P.dot(tx,ty+.19,.033,GOLD);
      P.stroke((g) => { g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x, -h - 0.16, tx, ty); }, stem, 0.85, 0.024);
      P.wash((g) => { g.beginPath(); g.moveTo(tx - 0.02, ty); g.quadraticCurveTo(tx - 0.12, ty + 0.05, tx - 0.1, ty + 0.2); g.quadraticCurveTo(tx, ty + 0.14, tx + 0.1, ty + 0.2); g.quadraticCurveTo(tx + 0.12, ty + 0.05, tx + 0.02, ty); g.closePath(); }, tone(head, (r() - 0.5) * 0.25), { ew: 0.03, lw: 0.016, bloom: 0.5 });
    } else if (kind === 'heather') {
      P.stroke((g) => { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + bend, -h); }, stem, 0.7, 0.022);
      for (let k = 0; k < 5; k++) P.dot(x + bend * (0.45 + k * 0.13) + (k % 2 ? 0.035 : -0.035), -h * (0.45 + k * 0.13), 0.045, tone(head, (r() - 0.5) * 0.3), 0.9);
    } else {
      P.stroke((g) => { g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x, -h * 0.6, x + bend, -h); }, stem, 0.8, 0.022);
      for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; P.dot(x + bend + Math.cos(a) * 0.055, -h + Math.sin(a) * 0.055, 0.04, head, 0.95); }
      P.dot(x + bend, -h, 0.03, kind === 'gold' ? [200, 130, 70] : GOLD, 1);
    }
  }
}

// a fern still rolled up at the tip
function fern(P, r) {
  const col = [108, 146, 104];
  for (let i = 0; i < 3; i++) {
    const s = i === 1 ? 1 : 0.7, dir = i === 0 ? -1 : 1, x = (i - 1) * 0.16, h = (0.8 + r() * 0.4) * s, tx = x + dir * 0.22 * s, R = 0.15 * s;
    P.stroke((g) => { g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x - dir * 0.06, -h * 0.6, tx - dir * R, -h); }, col, 0.9, 0.04 * s);
    P.stroke(spiral(tx, -h, R, 1.6, dir, dir > 0 ? Math.PI - 1.6 * TAU : -1.6 * TAU), col, 0.9, 0.036 * s);
  }
}

function mushroom(P, r) {
  for (let i = 0; i < 2 + ((r() * 2) | 0); i++) {
    const x = (i - 0.8) * 0.3, h = 0.18 + r() * 0.2, w = 0.15 + r() * 0.07, cap = mix([196, 120, 100], [214, 160, 110], r());
    P.wash(poly([[x - 0.035, 0], [x - 0.03, -h], [x + 0.03, -h], [x + 0.035, 0]]), CREAM, { ew: 0.02, lw: 0.014, bloom: 0 });
    P.wash((g) => { g.beginPath(); g.moveTo(x - w, -h); g.quadraticCurveTo(x, -h - w * 1.7, x + w, -h); g.closePath(); }, cap, { ew: 0.03, lw: 0.016 });
    P.dot(x - w * 0.3, -h - w * 0.35, 0.02, CREAM, 0.9); P.dot(x + w * 0.35, -h - w * 0.25, 0.016, CREAM, 0.9);
  }
}

function tower(P, r) {
  const h = 6.5, w = 0.7, col = [172, 166, 160];
  P.wash(poly([[-w, 0.03], [-w * 0.78, -h], [w * 0.78, -h], [w, 0.03]]), col, { box: [-h, 0], ew: 0.12 });
  P.wash(poly([[-w * 0.9, -h], [0, -h - 1.3], [w * 0.9, -h]]), tone(col, -0.2), { ew: 0.08 });
  P.wash((g) => { g.beginPath(); g.moveTo(-0.12, -h + 0.9); g.lineTo(-0.12, -h + 0.55); g.arc(0, -h + 0.55, 0.12, Math.PI, 0); g.lineTo(0.12, -h + 0.9); g.closePath(); }, [70, 62, 84], { ew: 0.03, bloom: 0 });
  P.stroke(spiral(0, -h * 0.45, 0.3, 2.2, 1, 0), CREAM, 0.4, 0.03);
}

// ---- what stands on the paths
function wall(P, r, v) {
  if (v === 1) {
    // a fallen trunk, cut end towards us at one side
    const col = [141, 86, 59];
    P.wash((g) => { g.beginPath(); g.moveTo(-0.4, -0.06); g.lineTo(0.52, -0.02); g.quadraticCurveTo(0.62, -0.3, 0.52, -0.58); g.lineTo(-0.4, -0.6); g.closePath(); }, col, { box: [-0.6, 0], ew: 0.06, light: 0.2 });
    P.stroke((g) => { g.beginPath(); g.moveTo(-0.1, -0.45); g.lineTo(0.4, -0.43); g.moveTo(0, -0.2); g.lineTo(0.45, -0.2); }, tone(col, -0.45), 0.4, 0.022);
    P.wash(ell(-0.36, -0.33, 0.21, 0.28), [226, 204, 160], { ew: 0.04, lw: 0.024 });
    P.stroke(spiral(-0.36, -0.33, 0.17, 2.4, 1, 0), [150, 112, 84], 0.75, 0.024);
    P.stroke((g) => { g.beginPath(); g.moveTo(0.22, -0.58); g.quadraticCurveTo(0.24, -0.8, 0.36, -0.86); }, [104, 132, 92], 0.9, 0.028);
    P.wash(ell(0.42, -0.9, 0.1, 0.05, -0.5), [138, 166, 110], { ew: 0.02, lw: 0.016, bloom: 0 });
    return;
  }
  P.wash(blob([[-.55,.03],[-.55,-.5],[.55,-.5],[.55,.03]]),[82,67,78],{ew:.04});
  // dry stone: two courses of round stones and a row of coping
  const rows = [[-0.42, -0.14, 0.15, 0.42], [-0.3, -0.02, 0.28]];
  rows.forEach((row, j) => row.forEach((x, i) => {
    const col = tone([156,108,82], -0.12 + (r() - 0.5) * 0.14), rx = j ? 0.17 : 0.16, y = -0.14 - j * 0.25;
    P.wash(ell(x + (r() - 0.5) * 0.03, y, rx + (r() - 0.5) * 0.03, 0.15, (r() - 0.5) * 0.2), col, { box: [y - 0.15, y + 0.15], ew: 0.04, lw: 0.02, light: 0.2 });
  }));
  for (let i = 0; i < 5; i++) { const x = -0.44 + i * 0.22; P.wash(ell(x, -0.56 - (i % 2) * 0.015, 0.09, 0.12, 0.25), [196,145,88], { ew: 0.03, lw: 0.018 }); }
  if (v === 2) { P.wash(arch(-0.5, 0.3, 0.2, 0.6), [130, 158, 104], { ew: 0.03, lw: 0.016 }); P.wash(arch(0.46, 0.36, 0.26, 0.6), [118, 150, 104], { ew: 0.03, lw: 0.016 }); }
}

function dolmen(P, r) {
  const col = [79,98,112], leg = tone(col, -0.25);
  // squat legs under a heavy capstone: too low to run under upright, too tall to jump
  for (const s of [-1, 1]) P.wash(blob([[s * 0.36, 0.04], [s * 0.37, -0.5], [s * 0.4, -0.86], [s * 0.62, -0.86], [s * 0.64, -0.4], [s * 0.6, 0.04], [s * 0.48, 0.07]]), leg, { box: [-0.86, 0], ew: 0.06 });
  P.wash(blob([[-0.8, -0.98], [-0.74, -1.42], [-0.32, -1.68], [0.3, -1.72], [0.74, -1.5], [0.8, -1.04], [0.42, -0.8], [-0.42, -0.78]]), col, { box: [-1.72, -0.78], ew: 0.08, light: 0.2 });
  P.wash(blob([[-.69,-1.48],[-.37,-1.77],[.26,-1.78],[.7,-1.52],[.3,-1.42],[.15,-1.54],[-.33,-1.41]]),[124,163,93],{ew:.04,lw:.015});
  P.stroke(circ(0,-1.22,.114),CREAM,.78,.025);
  P.dot(0,-1.22,.052,GOLD);
  P.stroke(spiral(-0.4, -1.24, 0.2, 2.4, 1, 0), CREAM, 0.62, 0.026);
  P.stroke(spiral(0.4, -1.25, 0.2, 2.4, -1, Math.PI), CREAM, 0.62, 0.026);
}

function barrowFace(P, r, bh) {
  P.wash(arch(0, 1.14, bh, 1), [88, 128, 82], { box: [-bh, 0], ew: 0.1, light: 0.2 });
  const col = [82, 93, 117];
  P.wash(arch(0, 0.94, bh - 0.2, 0.7), col, { box: [-bh + 0.2, 0], ew: 0.09, light: 0.2 });
  P.stroke(triskele(0, -bh * 0.5, 0.34, -Math.PI / 2), CREAM, 0.7, 0.03);
  P.stroke((g) => { g.beginPath(); g.moveTo(-0.36, -0.16); g.quadraticCurveTo(0, -0.26, 0.36, -0.16); }, CREAM, 0.4, 0.024);
}

// a star that has fallen on the path: what the runner gathers
function fallenStar(P) {
  const y = -0.27;
  P.stroke(circ(0, y, 0.285), [255, 246, 176], 0.7, 0.016);
  A.star(P, 0, y, 0.25, [255, 186, 44], { lw: 0.022, ew: 0.045 });
  A.star(P, 0, y + 0.004, 0.165, [255, 222, 112], { line: 0, ew: 0.02, bloom: 0.3 });
  P.stroke(spiral(0, y + 0.01, 0.095, 1.9, 1, -0.6), [160, 88, 32], 0.95, 0.024);
  P.dot(-0.085, y - 0.085, 0.022, [255, 254, 238], 0.95);
}

function clover(P) {
  const col = [120, 168, 112];
  P.stroke((g) => { g.beginPath(); g.moveTo(0, -0.32); g.quadraticCurveTo(0.03, -0.14, 0.12, -0.04); }, [92, 132, 92], 0.9, 0.03);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4, c = Math.cos(a), s = Math.sin(a), X = (u, w) => c * u - s * w, Y = (u, w) => -0.36 + s * u + c * w;
    P.wash((g) => { g.beginPath(); g.moveTo(X(0.02, 0), Y(0.02, 0)); g.bezierCurveTo(X(0.1, -0.2), Y(0.1, -0.2), X(0.32, -0.12), Y(0.32, -0.12), X(0.22, 0), Y(0.22, 0)); g.bezierCurveTo(X(0.32, 0.12), Y(0.32, 0.12), X(0.1, 0.2), Y(0.1, 0.2), X(0.02, 0), Y(0.02, 0)); g.closePath(); },
      tone(col, i % 2 ? 0.08 : -0.05), { ew: 0.03, lw: 0.016, light: 0, bloom: 0.5 });
  }
}

function wisp(P) {
  const g = P.g;
  const gr = g.createRadialGradient(0, -0.36, 0, 0, -0.36, 0.34); gr.addColorStop(0, 'rgba(255,246,200,1)'); gr.addColorStop(0.4, 'rgba(255,222,140,.75)'); gr.addColorStop(1, 'rgba(255,210,120,0)');
  g.fillStyle = gr; g.fillRect(-0.4, -0.76, 0.8, 0.8);
  P.stroke(spiral(0, -0.36, 0.2, 2.2, 1, 0), [255, 252, 236], 0.9, 0.024);
}

// a dandelion gone to seed: it carries the runner off
function seedHead(P) {
  const g = P.g;
  P.stroke((g2) => { g2.beginPath(); g2.moveTo(0.04, -0.02); g2.quadraticCurveTo(-0.04, -0.2, 0, -0.38); }, [104, 140, 92], 0.95, 0.03);
  const gr = g.createRadialGradient(0, -0.5, 0, 0, -0.5, 0.3); gr.addColorStop(0, 'rgba(255,252,236,.95)'); gr.addColorStop(0.6, 'rgba(255,250,228,.5)'); gr.addColorStop(1, 'rgba(255,250,228,0)');
  g.fillStyle = gr; g.fillRect(-0.32, -0.82, 0.64, 0.64);
  g.strokeStyle = 'rgba(255,252,240,.95)'; g.lineWidth = 0.012; g.fillStyle = '#fffdf2';
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU, r = 0.2 + (i % 3) * 0.022, x = Math.cos(a) * r, y = -0.5 + Math.sin(a) * r;
    g.beginPath(); g.moveTo(0, -0.5); g.lineTo(x, y); g.stroke();
    g.beginPath(); g.arc(x, y, 0.022, 0, TAU); g.fill();
  }
  P.dot(0, -0.5, 0.045, [214, 190, 120], 1);
}

// a toadstool: springy underfoot
function toadstool(P) {
  P.wash(poly([[-0.07, -0.02], [-0.055, -0.34], [0.055, -0.34], [0.07, -0.02]]), CREAM, { ew: 0.03, lw: 0.016, bloom: 0.3, box: [-0.34, 0] });
  P.wash((g) => { g.beginPath(); g.moveTo(-0.3, -0.32); g.bezierCurveTo(-0.3, -0.66, 0.3, -0.66, 0.3, -0.32); g.quadraticCurveTo(0, -0.26, -0.3, -0.32); g.closePath(); }, [206, 86, 70], { ew: 0.04, lw: 0.018, box: [-0.6, -0.3], light: 0.2, bloom: 0.5 });
  for (const [x, y, r] of [[-0.13, -0.44, 0.04], [0.06, -0.5, 0.05], [0.18, -0.4, 0.03], [-0.02, -0.38, 0.025]]) P.dot(x, y, r, CREAM, 0.95);
}

// The same strand is hung twice over the fair. Keeping the lamps
// separate lets their light come through the wash at dusk.
function bunting(P) {
  const y = x => -3.38 + .68*(1-(x/2.25)**2);
  const cord = Array.from({length:41},(_,i)=>{
    const x=(i-20)*.1125;
    return [x,y(x)];
  });
  P.stroke(poly(cord,false), [73,62,58], .95, .036);
  const cloth=[[211,107,61],[244,191,88],[44,117,113],[247,222,162]];
  for(let i=-5;i<=5;i++){
    const x=i*.395, left=y(x-.16), right=y(x+.16);
    const tip=y(x)+(i%2 ? .39 : .49);
    P.wash(poly([[x-.16,left],[x+.16,right],[x+.03,tip]]),
      cloth[(i+5)%4], {ew:.025,lw:.009,box:[left,tip],light:.18});
    P.stroke(spiral(x,y(x)+.14,.074,1.3),CREAM,.86,.017);
  }
  for (const side of [-1,1]){
    const x=side*2.25;
    P.wash(poly([[x-.06,0],[x-.035,-3.45],[x+.035,-3.45],[x+.06,0]]),
      [110,73,57],{ew:.02,lw:.01});
    P.wash(circ(x,-3.46,.093),GOLD,{ew:.02,lw:.01});
    for(let i=0;i<10;i++){
      const yy=-3.26+i*.31;
      P.stroke(poly([[x-.05,yy],[x+.05,yy+.08]],false),GOLD,.87,.048);
    }
  }
}

function cloud(P, r) {
  const col=[255,247,220], h=.58+r()*.32;
  P.wash(g=>{
    g.beginPath();g.moveTo(-3.45,-.53);
    g.bezierCurveTo(-2.8,-.62,-2.72,-1.16,-1.75,-.9);
    g.bezierCurveTo(-1.4,-.9-h,.05,-1.18-h,.45,-1.06);
    g.bezierCurveTo(1.35,-1.54,1.5,-.54,3.45,-.58);
    g.quadraticCurveTo(1,-.28,-3.45,-.53);
  },col,{alpha:.66,edge:.33,ew:.05,line:0,bloom:.65,grain:.4});
  P.stroke(spiral(-.44,-.94,.5,1.4,1,-.88),col,.86,.038);
  P.stroke(spiral(.94,-.79,.27,1.4,-1,3.92),col,.8,.032);
  P.stroke(poly([[-1.9,-.29],[.5,-.23],[2.35,-.34]],false),col,.66,.024);
}

// soft round light, for stars, lanterns and fireflies at night
function glowSprite(col) {
  const cv = canvas(128, 128), g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, rgb(col, 0.9)); gr.addColorStop(0.2, rgb(col, 0.42)); gr.addColorStop(0.55, rgb(col, 0.1)); gr.addColorStop(1, rgb(col, 0));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return cv;
}

// Everything, painted once. Lists hold a few different ones of a kind.
export function makeSprites(tex, seed = 1) {
  let n = seed * 1000;
  const S = (w, h, ppu, fn) => makeSprite(tex, ++n, w, h, ppu, fn);
  const many = (k, fn) => Array.from({ length: k }, (_, i) => fn(i));
  const sp = {
    treeRound: many(7, (i) => S(4.4, 6.6, 64, (P, r) => treeRound(P, r, i === 6))),
    treeCloud: many(4, (i) => S(4.8, 5.6, 72, (P, r) => F.oak(P, r, GREENS[[0, 3, 4, 1][i]]))),
    hawthorn: many(2, (i) => S(4.8, 5.6, 72, (P, r) => F.oak(P, r, [[226, 178, 168], [228, 206, 172]][i], [[255, 236, 224], [255, 250, 236]][i]))),
    willow: many(2, () => S(3.8, 4.8, 72, F.willow)),
    treeTall: many(3, (i) => S(2.2, 6.9, 72, (P, r) => F.cypress(P, r, GREENS[[1, 4, 2][i]]))),
    pine: many(3, (i) => S(2.8, 6.8, 72, (P, r) => F.fir(P, r, [[70, 124, 112], [92, 138, 104], [58, 106, 112]][i]))),
    birch: many(3, () => S(2.6, 5.8, 64, (P, r) => birch(P, r))),
    bush: many(5, (i) => S(2.6, 1.5, 90, (P, r) => F.shrub(P, r, GREENS[i], [null, [224, 92, 78], [250, 226, 214], null, [238, 160, 176]][i]))),
    reeds: many(2, () => S(1.6, 1.7, 100, F.reeds)),
    foxglove: many(3, () => S(1.2, 1.6, 110, F.foxglove)),
    poppy: many(3, () => S(1.2, 1, 120, F.poppies)),
    fence: many(2, () => S(2.5, 1, 100, F.fence)),
    cross: [Object.assign(S(2, 3.3, 90, (P, r) => F.highCross(P, r, false)), { lit: S(2, 3.3, 72, (P, r) => F.highCross(P, r, true)) })],
    windmill: [S(2.4, 5.5, 72, F.windmill)],
    sails: S(5, 5, 72, F.sails),
    stag: many(2, () => S(2.8, 3, 96, (P, r) => F.stag(P, r))),
    lily: S(0.7, 0.5, 130, F.lily),
    arches: {
      wood: S(7.6, 5.8, 84, (P, r) => F.archWood(P, r)),
      moor: Object.assign(S(7.2, 5.3, 84, (P, r) => F.archMoor(P, r, false)), { lit: S(7.2, 5.3, 60, (P, r) => F.archMoor(P, r, true)) }),
      meadow: S(6.6, 5.1, 84, F.archMeadow),
    },
    gate: Object.assign(S(6.6, 6, 96, (P, r) => F.moonGate(P, r, false)), { lit: S(6.6, 6, 72, (P, r) => F.moonGate(P, r, true)) }),
    moon: [S(1.1, 1.1, 150, F.moon)],
    leveret: many(3, (i) => S(0.8, 1.15, 170, (P, r) => F.leveret(P, r, i))),
    roller: many(2, () => S(1.1, 1.1, 130, F.bale)),
    cairn: S(1.8, 2.3, 110, F.cairn),
    boulder: many(3, () => S(2.4, 1.1, 80, boulder)),
    menhir: many(4, (i) => { const w = 0.9 + (i % 3) * 0.3, h = 1.7 + ((i * 7) % 4) * 0.5, col = STONES[i % 4], seed2 = ++n; return Object.assign(makeSprite(tex, seed2, 2.2, 4, 72, (P, r) => standing(P, r, w, h, col, false)), { lit: makeSprite(tex, seed2, 2.2, 4, 72, (P, r) => standing(P, r, w, h, col, true)) }); }),
    cottage: many(3, () => { const s2 = ++n; return Object.assign(makeSprite(tex, s2, 5, 4, 72, (P, r) => cottage(P, r, false)), { lit: makeSprite(tex, s2, 5, 4, 48, (P, r) => cottage(P, r, true)), smoke: true }); }),
    sheep: many(3, () => S(1.6, 1.2, 110, sheep)),
    haystack: many(2, () => S(2.2, 2.2, 80, haystack)),
    lantern: [Object.assign(S(1.2, 2.6, 90, (P, r) => lantern(P, r, false)), { lit: S(3.6, 3.8, 40, (P, r) => lantern(P, r, true)) })],
    tower: [S(2, 8.2, 64, tower)],
    grass: many(5,()=>S(2.2,.8,105,grass)),
    tuft: many(4, () => S(0.8, 0.8, 110, tuft)),
    daisy: many(2, () => S(1, 1, 120, (P, r) => flowers(P, r, 'daisy'))),
    gold: many(2, () => S(1, 1, 120, (P, r) => flowers(P, r, 'gold'))),
    harebell: many(3, () => S(1.2, 1.1, 120, (P, r) => flowers(P, r, 'bell'))),
    heather: many(2, () => S(1, 1, 120, (P, r) => flowers(P, r, 'heather'))),
    fern: many(2, () => S(1.2, 1.6, 100, fern)),
    mushroom: many(2, () => S(1, 0.8, 130, mushroom)),
    // on the paths
    stone: many(3, (i) => { const s2 = ++n, col = [[66,80,112],[87,80,112],[62,94,118]][i]; return Object.assign(makeSprite(tex, s2, 1.5, 2.9, 110, (P, r) => standing(P, r, 1.02, 2.45, col, false)), { lit: makeSprite(tex, s2, 1.5, 2.9, 110, (P, r) => standing(P, r, 1.02, 2.45, col, true)) }); }),
    wall: many(3, (i) => S(1.5, 1.2, 130, (P, r) => wall(P, r, i))),
    dolmen: many(2, () => S(1.8, 2.1, 120, dolmen)),
    face: [S(1.4, 2.1, 120, (P, r) => barrowFace(P, r, 1.8))],
    star: [S(0.7, 0.7, 170, fallenStar)],
    clover: [S(0.9, 0.9, 150, clover)],
    wisp: [S(0.9, 0.9, 150, wisp)],
    seed: [S(0.9, 1, 150, seedHead)],
    shroom: [S(0.9, 0.9, 150, toadstool)],
    bunting: S(5,3.8,105,bunting),
    cloud: many(4, () => S(7, 2, 56, cloud)),
    glow: glowSprite([255, 224, 150]),
    glowCool: glowSprite([210, 236, 255]),
  };
  beyond(tex, sp);
  return sp;
}

// Gives `obj` a member that is painted when somebody first looks at it. Until
// then it is not enumerable, so a walk over the sprites does not paint it.
const makers = new WeakMap();
function later(obj, key, make) {
  if (!makers.has(obj)) makers.set(obj, {});
  makers.get(obj)[key] = make;
  Object.defineProperty(obj, key, { configurable: true, enumerable: false, get() { const value = make(); Object.defineProperty(this, key, { value, configurable: true, enumerable: true, writable: true }); return value; } });
}
export const isWaiting = (obj, key) => !!Object.getOwnPropertyDescriptor(obj, key)?.get;
// Puts such a member away again and gives its memory back.
export function forget(obj, key) {
  const make = makers.get(obj)?.[key];
  if (!make || isWaiting(obj, key)) return;
  for (const s of [obj[key]].flat()) for (const cv of [s.cv, s.lit?.cv]) if (cv && !cv.stays) cv.width = cv.height = 0;
  later(obj, key, make);
}

// The worlds beyond. They are many, so each thing waits until its world is near,
// and is put away once the run has left that world behind.
function beyond(tex, sp) {
  // some worlds borrow from the green country, and that is never put away
  for (const v of [...Object.values(sp).flat(), ...Object.values(sp.arches)]) if (v.cv) v.cv.stays = true;
  let n = 0;
  const one = (w, h, ppu, fn) => makeSprite(tex, ++n, w, h, ppu, fn);
  // a thing that shines in the dark, and its lights on a sheet of their own
  const lamp = (w, h, ppu, fn, more) => { const s = ++n; return Object.assign(makeSprite(tex, s, w, h, ppu, (P, r) => fn(P, r, false)), { lit: makeSprite(tex, s, w, h, ppu * .6, (P, r) => fn(P, r, true)) }, more); };
  const many = (k, fn) => Array.from({ length: k }, (_, i) => fn(i));
  let seed = 7000;
  const add = (o, table) => { for (const [key, make] of Object.entries(table)) { const from = (seed += 100); later(o, key, () => { n = from; return make(); }); } };
  add(sp, {
    seastack: () => many(3, () => one(3.4, 6, 64, K.seastack)), currach: () => many(3, () => one(4, 1.9, 84, K.currach)), lighthouse: () => [lamp(6.8, 7, 60, K.lighthouse)],
    marram: () => many(3, () => one(1.6, 1.3, 110, K.marram)), thrift: () => many(3, () => one(1, .8, 130, K.thrift)), shells: () => many(3, (i) => one(.9, .7, 140, (P, r) => K.shells(P, r, i))),
    seal: () => many(2, () => one(2.7, 1.5, 100, K.seal)), gull: () => many(2, () => one(1.3, 1, 130, K.gull)), driftwood: () => many(2, () => one(2.6, 1.3, 90, K.driftwood)), nets: () => [lamp(3.2, 2.2, 90, K.nets)],
    snowfir: () => many(4, () => one(2.8, 6.3, 66, K.snowfir)), curltree: () => many(3, () => one(4.8, 5.6, 64, K.curltree)), snowcot: () => many(2, () => lamp(5, 4, 72, (P, r, lit) => cottage(P, r, lit, true), { smoke: true })),
    drift: () => many(3, () => one(3.2, 1.1, 80, K.drift)), snowman: () => many(2, () => one(1.9, 2.1, 110, K.snowman)), icelantern: () => [lamp(2.6, 1.9, 90, K.icelantern)], reindeer: () => many(2, () => one(2.8, 3, 96, (P, r) => F.stag(P, r, [214, 212, 224]))),
    snowdrop: () => many(3, () => one(1, .9, 130, K.snowdrop)), frostgrass: () => many(4, () => one(1.7, .7, 110, K.frostgrass)),
    maple: () => many(4, (i) => one(4.8, 5.6, 72, (P, r) => F.oak(P, r, K.REDS[i]))), goldbirch: () => many(3, (i) => one(2.6, 5.8, 64, (P, r) => birch(P, r, [[240, 190, 84], [232, 156, 72], [246, 214, 124]][i]))),
    rowan: () => many(2, () => one(2.6, 1.5, 90, (P, r) => F.shrub(P, r, [196, 124, 62], [208, 56, 48]))), pumpkin: () => many(2, (i) => one(2, 1.3, 100, (P, r) => i ? K.pumpkins(P, r) : K.pumpkin(P, 0, .56))),
    leafpile: () => many(2, () => one(2, .9, 100, K.leafpile)), fallen: () => many(4, () => one(1.4, .6, 110, K.fallen)), drygrass: () => many(4, () => one(2.1, .9, 105, K.drygrass)), fox: () => many(2, () => one(1.9, 1, 120, K.fox)),
    hedgehog: () => many(2, () => one(1.2, .7, 130, K.hedgehog)), sheaf: () => many(2, () => one(1.8, 1.8, 90, K.sheaf)), scarecrow: () => [one(2.4, 2.7, 96, K.scarecrow)],
    kelp: () => many(4, () => one(3.6, 6, 62, K.kelp)), coral: () => many(4, () => one(4, 2.9, 78, K.coral)), seafan: () => many(3, () => one(3.2, 2.5, 78, K.seafan)), vases: () => many(3, () => one(2.6, 2.2, 84, K.vases)),
    anemone: () => many(4, () => one(1.2, .8, 130, K.anemone)), eelgrass: () => many(4, () => one(1.5, 1.1, 110, K.eelgrass)), wreck: () => [one(5, 4.2, 66, K.wreck)], ruin: () => many(2, () => one(3, 4.6, 68, K.ruin)),
    jelly: () => many(3, () => lamp(2, 2.2, 90, K.jelly)), shoal: () => many(3, () => one(2.2, 1.5, 110, K.shoal)),
    bigcaps: () => many(4, (i) => lamp(5.2, 5.6, 60, (P, r, lit) => K.bigcaps(P, r, i, lit))), littlecaps: () => many(4, (i) => lamp(1.1, .8, 130, (P, r, lit) => K.littlecaps(P, r, i, lit))), crystals: () => many(3, (i) => lamp(2.6, 2.4, 84, (P, r, lit) => K.crystals(P, r, i, lit))),
    root: () => many(3, () => one(3, 7.2, 60, K.root)), dripstone: () => many(3, () => one(1.8, 2.8, 80, K.dripstone)), glowfern: () => many(3, () => lamp(1.2, 1.3, 100, K.glowfern)), fairydoor: () => [lamp(3.6, 2.2, 90, K.fairydoor)],
  });
  add(sp.arches, {
    shore: () => lamp(8.2, 5.6, 84, K.archShore), snow: () => lamp(9, 6.4, 80, K.archSnow), deep: () => one(8.4, 5.6, 84, K.archDeep), hollow: () => lamp(8.6, 6, 84, K.archHollow),
    amber: () => one(7.6, 5.8, 84, (P, r) => { F.archWood(P, r, K.REDS, [[150, 82, 58], [232, 150, 72]]); for (const s of [-1, 1]) { K.pumpkin(P, s * 3.1, .42); K.pumpkin(P, s * 2.5, .28, [240, 164, 80]); } }),
  });
  // the five farthest: orchard, dunes, ember, aloft and the painted page
  const kinds = (k, w, h, ppu, fn) => () => many(k, (i) => one(w, h, ppu, (P, r) => fn(P, r, i)));
  const lamps = (k, w, h, ppu, fn) => () => many(k, (i) => lamp(w, h, ppu, (P, r, lit) => fn(P, r, i, lit)));
  const lampOne = (w, h, ppu, fn) => () => [lamp(w, h, ppu, fn)];
  add(sp, {
    cherry: kinds(4, 5, 5, 72, A.cherry), weeping: kinds(2, 4, 5, 72, A.weeping), stonelamp: lampOne(2.6, 2.7, 90, A.stonelamp), moonbridge: kinds(1, 4, 1.9, 84, A.moonbridge), parasol: kinds(2, 1.8, 1.5, 110, A.parasol), crane: kinds(2, 2.2, 2.4, 100, A.crane), bamboo: kinds(3, 2.9, 5.6, 66, A.bamboo),
    petals: kinds(3, 1.1, .5, 120, A.petals), iris: kinds(3, .9, 1.1, 120, A.iris), softgrass: kinds(4, 2, .8, 105, A.softgrass),
    palm: kinds(3, 4.8, 5.8, 66, A.palm), cactus: kinds(3, 1.8, 3.1, 84, A.cactus), tent: lamps(3, 4.6, 3.4, 72, A.tent), camel: kinds(2, 3.6, 2.8, 88, A.camel), waterjars: kinds(2, 1.9, 1.3, 100, A.waterjars), sandrock: kinds(3, 3.4, 4.8, 66, A.sandrock), rugline: kinds(1, 3.1, 2.1, 90, A.rugline),
    fennec: kinds(2, 1.6, 1.2, 120, A.fennec), aloe: kinds(3, 1, 1.1, 120, A.aloe), sandgrass: kinds(4, 1.3, .8, 110, A.sandgrass),
    firetree: lamps(4, 4.4, 5.8, 66, A.firetree), basalt: lampOne(2.6, 3.9, 74, A.basalt), vent: lampOne(2.6, 3.1, 84, A.vent), dragon: lampOne(4.6, 2.1, 90, A.dragon), obsidian: lamps(2, 2.2, 2, 90, A.obsidian), emberflower: () => many(3, () => lamp(1.3, 1.2, 120, A.emberflower)), cinder: () => many(4, () => lamp(1.7, .7, 110, A.cinder)), salamander: lampOne(1.8, .6, 120, A.salamander),
    puff: kinds(4, 4.4, 2, 72, A.puff), islet: kinds(3, 3.4, 4, 76, A.islet), balloon: lamps(3, 2.7, 3.9, 80, A.balloon), mast: kinds(2, 2.6, 5.4, 72, A.mast), swan: kinds(2, 2.3, 1.7, 100, A.swan), starflower: () => many(3, () => lamp(1.2, .9, 120, A.starflower)), wispgrass: kinds(4, 1.6, .7, 110, A.wispgrass),
    knottree: kinds(4, 3.6, 5.4, 78, A.knottree), quill: kinds(2, 2.8, 4.1, 78, A.quill), bookstack: kinds(2, 1.8, 1.8, 100, A.bookstack), peacock: kinds(2, 3.9, 2.7, 92, A.peacock), initial: kinds(3, 2.5, 3.9, 84, A.initial), candle: lampOne(3, 3.8, 72, A.candle), snail: kinds(3, 1.3, .8, 120, A.snail), inkvine: kinds(4, 1.3, 1, 120, A.inkvine), inkgrass: kinds(4, 1.5, .7, 110, A.inkgrass),
  });
  later(sp, 'wheel', () => makeSprite(tex, 6999, 4.52, 4.52, 120, wheel));
  add(sp.arches, {
    blossom: () => lamp(8.4, 5.8, 84, A.archBlossom), dunes: () => lamp(8.2, 5.6, 84, A.archDunes), ember: () => lamp(8.4, 5.9, 84, A.archEmber), aloft: () => lamp(8.6, 5.5, 84, A.archAloft), vellum: () => lamp(8, 6.4, 84, A.archVellum),
  });
  // what stands on the paths, dressed for each world
  sp.skins = {};
  const dress = (name, table) => { sp.skins[name] = {}; add(sp.skins[name], table); };
  const face = (skin, stone) => () => [one(1.4, 2.1, 120, (P) => K.face(P, 1.8, skin, stone))];
  dress('shore', { stone: () => many(2, () => one(1.7, 2.9, 110, K.shoreStone)), wall: () => many(3, (i) => one(1.5, 1.2, 130, (P, r) => K.beachWall(P, r, i))), dolmen: () => many(2, () => one(1.8, 2.1, 120, K.upturned)), roller: () => [one(1.1, 1.1, 130, K.barrel)], face: face([206, 176, 118], [116, 112, 136]) });
  dress('snow', { stone: () => [lamp(1.6, 3, 110, K.snowStone)], wall: () => many(2, (i) => one(1.5, 1.2, 130, (P, r) => K.snowWall(P, r, i))), dolmen: () => [one(1.9, 2.1, 120, (P, r) => K.table(P, r, [78, 104, 142], K.snowTop))], roller: () => [one(1.1, 1.1, 130, K.snowball)], face: face([220, 232, 244], [96, 132, 176]) });
  dress('amber', { stone: () => many(2, () => one(1.7, 2.9, 110, K.amberStone)), wall: () => [one(1.6, 1.2, 130, K.pumpkinRow), sp.wall[1]], dolmen: () => many(2, () => one(2, 2.1, 120, (P, r) => K.table(P, r, [104, 86, 104], K.ivyTop))), roller: () => sp.roller, face: face([196, 138, 72], [112, 88, 108]) });
  dress('deep', { stone: () => [lamp(1.7, 3, 110, K.deepStone)], wall: () => many(3, (i) => one(1.5, 1.2, 130, (P, r) => K.clam(P, r, i))), dolmen: () => [one(1.9, 2.1, 120, K.tableCoral)], roller: () => [one(1.1, 1.1, 130, K.nautilus)], face: face([86, 146, 138], [58, 96, 128]) });
  dress('hollow', { stone: () => [lamp(2.2, 2.9, 110, K.hollowStone)], wall: () => many(3, (i) => lamp(1.6, 1.2, 130, (P, r, lit) => K.hollowWall(P, r, i, lit))), dolmen: () => [lamp(1.8, 2.1, 120, (P, r, lit) => K.table(P, r, [134, 114, 186], () => {}, [226, 206, 250], lit))], roller: () => [lamp(1.1, 1.1, 130, (P, r, lit) => K.geode(P, lit))], face: face([128, 114, 184], [84, 72, 132]) });
  dress('blossom', { stone: () => [lamp(2.6, 2.9, 110, A.blossomStone)], wall: kinds(2, 1.6, 1.2, 130, A.blossomWall), dolmen: kinds(1, 2, 2.1, 120, A.pavilion), roller: kinds(1, 1.1, 1.1, 130, A.threadball), face: face([172, 188, 136], [136, 126, 150]) });
  dress('dunes', { stone: kinds(1, 1.5, 2.9, 110, A.dunesStone), wall: kinds(3, 1.5, 1.2, 130, A.dunesWall), dolmen: kinds(1, 2, 2.1, 120, A.awning), roller: kinds(1, 1.1, 1.1, 130, A.tumbleweed), face: face([226, 158, 110], [150, 84, 92]) });
  dress('ember', { stone: () => [lamp(2.1, 2.9, 110, A.emberStone)], wall: lamps(2, 1.6, 1.2, 130, A.emberWall), dolmen: () => [lamp(2, 2.1, 120, A.emberTable)], roller: () => [lamp(1.2, 1.2, 130, (P, r, lit) => A.fireball(P, lit))], face: face([112, 74, 96], [64, 50, 82]) });
  dress('aloft', { stone: kinds(1, 1.7, 2.9, 110, A.aloftStone), wall: kinds(3, 1.6, 1.2, 130, A.aloftWall), dolmen: kinds(1, 2.1, 2.2, 120, A.aloftTable), roller: kinds(1, 1.2, 1.2, 130, A.cloudroll), face: face([206, 196, 234], [128, 126, 190]) });
  dress('vellum', { stone: kinds(3, 1.5, 2.9, 120, A.vellumStone), wall: kinds(3, 1.5, 1.2, 130, A.vellumWall), dolmen: kinds(1, 2, 2.1, 120, A.openbook), roller: kinds(1, 1.1, 1.1, 140, A.disc), face: face([58, 134, 112], [54, 90, 164]) });
}

// --------------------------------------------------------------- far country
// One band of distant hills, as wide as it is asked to be, that repeats. Hills
// are arcs of big circles, quilted with fields on the near bands. A hare is cut
// into the chalk of one far hill, and castles, mills and rings of stones stand
// along the ridges.
export function makeHills(tex, seed, W, H, layer, cv = document.createElement('canvas'), pal = {}) {
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), rnd = makeRng(seed), P = new Painter(g, tex, rnd, W, H);
  const base = (pal.base || [[112, 150, 218], [70, 158, 178], [94, 172, 122]])[layer];
  const FIELD = pal.field || [[214, 200, 122], [150, 190, 116], [92, 158, 118], [226, 178, 128], [122, 176, 142]];
  const hills = [], n = 5 + layer * 2;
  for (let i = 0; i < n; i++) {
    const R = H * (0.95 + rnd() * 1.5) * (1 - layer * 0.12), x = ((i + rnd() * 0.7) / n) * W, top = H * (0.2 + rnd() * 0.36);
    hills.push({ x, R, top, i, col: tone(base, (rnd() - 0.5) * 0.3) });
  }
  hills.sort((a, b) => a.top - b.top);
  for (const h of hills) for (const dx of [-W, 0, W]) {
    const x = h.x + dx, cy = h.top + h.R;
    if (x + h.R < 0 || x - h.R > W) continue;
    P.wash(circ(x, cy, h.R), h.col, { box: [h.top, H], ew: 5, lw: 1, line: 0.3, light: 0.16, bs: 2 });
    const r2 = makeRng((h.x * 13 + layer) | 0);
    g.save(); circ(x, cy, h.R - 1)(g); g.clip();
    // light along the shoulder, and rings inside the hill like the grain of its slope
    g.lineCap = 'round'; g.strokeStyle = 'rgba(255,248,214,.09)';
    for (let k = 1; k < 5; k++) { g.lineWidth = H * 0.025 * k; g.beginPath(); g.arc(x, cy, h.R - H * 0.01, Math.PI * (1.1 + k * .02), Math.PI * (1.56 - k * .03)); g.stroke(); }
    for (let k = 1; k < 5; k++) P.stroke((g2) => { g2.beginPath(); g2.arc(x, cy + k * H * 0.09, h.R, Math.PI * 1.2, Math.PI * 1.8); }, CREAM, 0.16, 1.1);
    if (layer) for (let row = 0; row < 2 + layer; row++) {
      // fields lie side by side along the slope, each with its furrows, and hedges between
      const r0 = h.R - H * (0.045 + row * 0.115), r1 = r0 - H * 0.1;
      for (let a0 = -Math.PI / 2 - 0.62 + r2() * 0.1; a0 < -Math.PI / 2 + 0.55;) {
        const aw = (0.13 + r2() * 0.15) * (H * 1.5 / h.R), sk = 0.02 * (row % 2 ? 1 : -1);
        if (r2() < 0.62) {
          const path = (g2) => { g2.beginPath(); g2.arc(x, cy, r0, a0, a0 + aw - 0.008); g2.arc(x, cy, r1, a0 + aw + sk - 0.008, a0 + sk, true); g2.closePath(); };
          P.wash(path, mix(h.col, FIELD[(r2() * 5) | 0], 0.5), { alpha: 0.6, ew: 2, line: 0, bloom: 0.6 });
          const n = 4 + ((r2() * 3) | 0), across = r2() < 0.5;
          P.stroke((g2) => { g2.beginPath(); for (let j = 1; j < n; j++) { const u = j / n; if (across) { const rr = r1 + (r0 - r1) * u; g2.moveTo(x + Math.cos(a0 + 0.01) * rr, cy + Math.sin(a0 + 0.01) * rr); g2.arc(x, cy, rr, a0 + 0.01, a0 + aw - 0.02); } else { const a = a0 + aw * u; g2.moveTo(x + Math.cos(a) * r0, cy + Math.sin(a) * r0); g2.lineTo(x + Math.cos(a + sk) * r1, cy + Math.sin(a + sk) * r1); } } }, CREAM, 0.24, 0.8);
        }
        for (let j = 0; j < 5; j++) { const rr = r1 + (r0 - r1) * (j + 0.5) / 5, a = a0 + sk * (1 - j / 5); P.dot(x + Math.cos(a) * rr, cy + Math.sin(a) * rr, H * (0.007 + r2() * 0.006), tone(h.col, -0.26), 0.75); }
        a0 += aw;
      }
    }
    else if (h.i % 3 === 1) {
      // the chalk hare
      const s = H * 0.0021, X = (u) => x + (u - 30) * s, Y = (w) => h.top + H * 0.1 + w * s;
      const L = (pts) => P.stroke((g2) => { g2.beginPath(); g2.moveTo(X(pts[0]), Y(pts[1])); for (let j = 2; j < pts.length; j += 4) g2.quadraticCurveTo(X(pts[j]), Y(pts[j + 1]), X(pts[j + 2]), Y(pts[j + 3])); }, CREAM, 0.8, Math.max(1.4, H * 0.011));
      L([-12, 44, 2, 26, 18, 22, 44, 14, 62, 26]); L([62, 26, 74, 28, 78, 38]); L([62, 26, 50, 8, 34, 6]); L([64, 25, 58, 6, 46, -2]); L([52, 34, 66, 46, 84, 48]); L([8, 34, -6, 48, -26, 50]);
      P.stroke(spiral(X(12), Y(33), 9 * s, 1.7, 1, 0), CREAM, 0.8, Math.max(1.2, H * 0.009));
    }
    g.restore();
    if (!layer && r2() < 0.75) continue;
    const at = (a) => [x + Math.cos(a) * h.R, cy + Math.sin(a) * h.R];
    for (let k = 0; k < 1 + layer * 2; k++) {
      const a = -Math.PI / 2 + (r2() - 0.5) * 0.62, [px, py] = at(a), s = H * (0.022 + layer * 0.012) * (0.7 + r2() * 0.6), what = r2(), dk = tone(h.col, -0.3);
      if (what < 0.66) {
        for (let j = 0; j < 1 + ((r2() * 2.4) | 0); j++) {
          const tx = px + (j - 1) * s * 1.7, k2 = s * (0.8 + r2() * 0.5), tall = r2() < 0.35;
          g.strokeStyle = rgb(tone(h.col, -0.5), 0.75); g.lineWidth = Math.max(1, s * 0.14); g.beginPath(); g.moveTo(tx, py + 4); g.lineTo(tx, py - k2 * 1.5); g.stroke();
          P.wash(tall ? ell(tx, py - k2 * 2.1, k2 * 0.55, k2 * 1.7) : circ(tx, py - k2 * 1.9, k2), pal.tree ? pal.tree[(r2() * 4) | 0] : mix(dk, FIELD[(r2() * 5) | 0], r2() * 0.35), { ew: 2, lw: 0.8, line: 0.35, bloom: 0.6, box: [py - k2 * 3, py] });
          if (!tall && s > 4) P.stroke(spiral(tx, py - k2 * 1.9, k2 * 0.6, 1.6, 1, r2() * TAU), CREAM, 0.4, 0.9);
        }
      } else if (what < 0.84) {
        P.wash(poly([[px - s, py + 3], [px - s, py - s], [px + s, py - s], [px + s, py + 3]]), tone(CREAM, -0.05), { ew: 1.5, lw: 0.8, line: 0.35, bloom: 0.4 });
        P.wash(poly([[px - s * 1.25, py - s * 0.95], [px - s * 0.7, py - s * 1.9], [px + s * 0.7, py - s * 1.9], [px + s * 1.25, py - s * 0.95]]), [178, 104, 84], { ew: 1.5, lw: 0.8, line: 0.35, bloom: 0.4 });
        P.dot(px, py - s * 0.45, s * 0.2, GOLD, 0.9);
      } else if (what < 0.93) {
        // a round tower and its hall
        const st = mix(h.col, [232, 218, 192], 0.72), o = { ew: 1.5, lw: 0.8, line: 0.4, bloom: 0.4 }, roof = [164, 98, 92];
        P.wash(poly([[px + s * 0.3, py + 3], [px + s * 0.3, py - s * 1.3], [px + s * 1.9, py - s * 1.3], [px + s * 1.9, py + 3]]), st, o);
        P.wash(poly([[px + s * 0.2, py - s * 1.25], [px + s * 0.6, py - s * 2.1], [px + s * 1.7, py - s * 2.1], [px + s * 2.05, py - s * 1.25]]), roof, o);
        P.wash(poly([[px - s * 0.5, py + 3], [px - s * 0.42, py - s * 2.7], [px + s * 0.42, py - s * 2.7], [px + s * 0.5, py + 3]]), tone(st, 0.15), o);
        P.wash(poly([[px - s * 0.6, py - s * 2.65], [px, py - s * 4], [px + s * 0.6, py - s * 2.65]]), roof, o);
        P.dot(px, py - s * 1.9, s * 0.13, GOLD, 0.9); P.dot(px + s * 1.15, py - s * 0.6, s * 0.15, GOLD, 0.9);
      } else for (let j = -2; j <= 2; j++) P.wash((g2) => { g2.save(); g2.translate(px + j * s * 1.1, py + 2); arch(0, s * 0.62, s * (1.9 - Math.abs(j) * 0.22), 0.6)(g2); g2.restore(); }, tone(h.col, 0.34), { ew: 1.2, lw: 0.8, line: 0.35, bloom: 0.4 });
    }
  }
  return cv;
}
