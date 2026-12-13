// The stones. A stone's body is painted once into a sprite; the number on it
// is drawn by main.js every frame.

export const TAU = Math.PI * 2;

// stone: the body colour as [hue, saturation, lightness]. glow: the light it gives off.
export const KINDS = [
  null,
  { stone: [45, 61, 82], glow: [255, 226, 165] },
  { stone: [157, 35, 69], glow: [173, 240, 203] },
  { stone: [192, 47, 68], glow: [140, 221, 240] },
  { stone: [27, 68, 68], glow: [255, 172, 113] },
  { stone: [354, 41, 69], glow: [245, 156, 152] },
  { stone: [258, 30, 72], glow: [220, 187, 255] },
  { stone: [173, 55, 25], glow: [156, 243, 214] },
  { stone: [214, 48, 31], glow: [158, 205, 250] },
  { stone: [337, 43, 32], glow: [250, 165, 175] },
  { stone: [12, 59, 34], glow: [255, 178, 110] },
  { stone: [42, 88, 67], glow: [255, 240, 160] },
  { stone: [258, 38, 32], glow: [230, 215, 255] },
];
export const kind = (rank) => KINDS[Math.max(1, Math.min(rank, KINDS.length - 1))];

const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };

export function spiral(g, x, y, r, turns, a0 = 0, dir = 1) {
  g.beginPath();
  const n = Math.ceil(turns * 20);
  for (let i = 0; i <= n; i++) {
    const k = i / n, a = a0 + dir * k * turns * TAU, rr = r * k;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i) g.lineTo(px, py); else g.moveTo(px, py);
  }
}

// a small repeatable random source, so a stone looks the same after every resize
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// a rounded square whose four corners differ a little, like a river stone
export function stonePath(g, x, y, s, seed) {
  const rnd = rng(seed * 977 + 13), r = [0, 0, 0, 0].map(() => s * (0.16 + rnd() * 0.06));
  g.beginPath();
  g.moveTo(x + r[0], y);
  g.lineTo(x + s - r[1], y); g.quadraticCurveTo(x + s, y, x + s, y + r[1]);
  g.lineTo(x + s, y + s - r[2]); g.quadraticCurveTo(x + s, y + s, x + s - r[2], y + s);
  g.lineTo(x + r[3], y + s); g.quadraticCurveTo(x, y + s, x, y + s - r[3]);
  g.lineTo(x, y + r[0]); g.quadraticCurveTo(x, y, x + r[0], y);
  g.closePath();
}

export const STONE_PAD = 0.14; // room around the stone in its sprite, as a share of its size

// The body of a stone: painted paper with a frond cut into opposite corners.
export function stoneSprite(rank, size, dpr) {
  const pad = size * STONE_PAD, px = Math.ceil((size + pad * 2) * dpr);
  const cv = document.createElement('canvas'); cv.width = cv.height = px;
  const g = cv.getContext('2d'); g.scale(dpr, dpr); g.translate(pad, pad);
  const [h, s, l] = kind(rank).stone, rnd = rng(rank * 131 + 7);
  const hsl = (dl, a = 1, ds = 0) => `hsla(${h},${s + ds}%,${Math.max(0, Math.min(100, l + dl))}%,${a})`;

  // a soft shadow under the stone
  for (let i = 0; i < 6; i++) {
    g.fillStyle = 'rgba(2,4,12,.085)';
    stonePath(g, -i * 0.9, size * 0.035 - i * 0.2, size + i * 1.8, rank); g.fill();
  }
  stonePath(g, 0, 0, size, rank);
  const body = g.createRadialGradient(size * 0.3, size * 0.24, size * 0.04, size * 0.5, size * 0.5, size * 0.85);
  body.addColorStop(0, hsl(9, 1, 4)); body.addColorStop(0.5, hsl(2)); body.addColorStop(1, hsl(-10, 1, 6));
  g.fillStyle = body; g.fill();

  g.save(); g.clip();
  // watercolour blooms
  for (let i = 0; i < 30; i++) {
    const x = rnd() * size, y = rnd() * size, r = size * (0.08 + rnd() * 0.24);
    const b = g.createRadialGradient(x, y, 0, x, y, r), up = rnd() < 0.5;
    b.addColorStop(0, hsl(up ? 16 : -12, 0.22)); b.addColorStop(0.74, hsl(up ? 16 : -12, 0.12)); b.addColorStop(1, hsl(0, 0));
    g.fillStyle = b; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(246,236,210,${0.03 + rnd() * 0.05})`;
    g.fillRect(rnd() * size, rnd() * size, 1, 1);
  }
  const pale = l > 50;
  g.scale(size / 100, size / 100);
  g.lineWidth = 1;
  g.strokeStyle = pale ? '#493a2940' : '#ffefb572';
  stonePath(g, 4, 4, 92, rank); g.stroke();

  // Each successive pair puts out one more leaf, then a different flower.
  g.translate(50, 50);
  for (let i = 0; i < 2; i++) {
    g.rotate(Math.PI);
    g.fillStyle = g.strokeStyle = pale ? hsl(-43, .58, -15) : hsl(49, .65, -12);
    g.beginPath(); g.moveTo(-39, -20); g.quadraticCurveTo(-38,-42,-12,-39); g.stroke();
    for (let j = 0; j < Math.min(rank + 1, 5); j++) {
      const a = j * .32;
      g.save();
      g.translate(-36 + 17*(1-Math.cos(a)), -18 - 17*Math.sin(a));
      g.rotate(a-.87);
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(5,-4,10,0);g.quadraticCurveTo(4,3,0,0);g.fill();
      g.restore();
    }
    if (rank > 3) {
      const petals = rank + 1;
      for (let j = 0; j < petals; j++) {
        const a = TAU * j / petals;
        g.beginPath(); g.ellipse(0 + Math.cos(a)*4, -36 + Math.sin(a)*4, 2.7, 1.2, a, 0, TAU); g.fill();
      }
    }
    circle(g,-12,-39,1.6); g.fill();
    g.strokeStyle = pale ? '#fffbe58a' : '#ffdc8d9c';
    spiral(g, 31, -31, 8, 1.5, 0); g.stroke();
  }
  g.restore();
  g.strokeStyle = pale ? '#ffebbc9c' : '#ffde9ba8'; g.lineWidth = 1;
  stonePath(g, 0, 0, size, rank); g.stroke();
  return cv;
}

// one soft round light per colour, drawn with 'lighter' wherever something glows
const glows = new Map();
export function clearGlows() { glows.clear(); }
export function glowSprite(rgb) {
  const key = rgb.join(',');
  let cv = glows.get(key);
  if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = cv.height = 96;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  gr.addColorStop(0, `rgba(${key},.9)`); gr.addColorStop(0.18, `rgba(${key},.5)`); gr.addColorStop(0.5, `rgba(${key},.13)`); gr.addColorStop(1, `rgba(${key},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 96, 96);
  cv.addEventListener('contextrestored', () => glows.delete(key));
  glows.set(key, cv);
  return cv;
}
export function glow(g, rgb, x, y, r, a = 1) {
  if (a <= 0.003) return;
  g.globalAlpha = Math.min(1, a);
  g.drawImage(glowSprite(rgb), x - r, y - r, r * 2, r * 2);
  g.globalAlpha = 1;
}
