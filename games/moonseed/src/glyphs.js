// The stones. A stone's body is painted once into a sprite; the number on it
// is drawn by main.js every frame.

export const TAU = Math.PI * 2;

// stone: the body colour as [hue, saturation, lightness]. glow: the light it gives off.
export const KINDS = [
  null,
  { stone: [212, 46, 25], glow: [130, 205, 240] },
  { stone: [166, 44, 20], glow: [150, 225, 160] },
  { stone: [284, 28, 27], glow: [240, 180, 190] },
  { stone: [354, 38, 26], glow: [245, 145, 110] },
  { stone: [228, 46, 31], glow: [170, 185, 255] },
  { stone: [30, 36, 24], glow: [245, 215, 150] },
  { stone: [190, 54, 22], glow: [250, 175, 150] },
  { stone: [258, 38, 29], glow: [205, 185, 250] },
  { stone: [338, 32, 30], glow: [250, 205, 190] },
  { stone: [152, 36, 21], glow: [240, 228, 170] },
  { stone: [230, 52, 19], glow: [255, 240, 190] },
  { stone: [270, 46, 24], glow: [230, 215, 255] },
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
  const rnd = rng(seed * 977 + 13), r = [0, 0, 0, 0].map(() => s * (0.25 + rnd() * 0.07));
  g.beginPath();
  g.moveTo(x + r[0], y);
  g.lineTo(x + s - r[1], y); g.quadraticCurveTo(x + s, y, x + s, y + r[1]);
  g.lineTo(x + s, y + s - r[2]); g.quadraticCurveTo(x + s, y + s, x + s - r[2], y + s);
  g.lineTo(x + r[3], y + s); g.quadraticCurveTo(x, y + s, x, y + s - r[3]);
  g.lineTo(x, y + r[0]); g.quadraticCurveTo(x, y, x + r[0], y);
  g.closePath();
}

export const STONE_PAD = 0.14; // room around the stone in its sprite, as a share of its size

// The body of a stone: a dark jewel-coloured wash with a lit rim.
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
  body.addColorStop(0, hsl(15, 1, 4)); body.addColorStop(0.5, hsl(2)); body.addColorStop(1, hsl(-10, 1, 6));
  g.fillStyle = body; g.fill();

  g.save(); g.clip();
  // watercolour blooms
  for (let i = 0; i < 30; i++) {
    const x = rnd() * size, y = rnd() * size, r = size * (0.08 + rnd() * 0.24);
    const b = g.createRadialGradient(x, y, 0, x, y, r), up = rnd() < 0.5;
    b.addColorStop(0, hsl(up ? 16 : -12, 0.1)); b.addColorStop(0.7, hsl(up ? 16 : -12, 0.06)); b.addColorStop(1, hsl(0, 0));
    g.fillStyle = b; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(246,236,210,${0.03 + rnd() * 0.05})`;
    g.fillRect(rnd() * size, rnd() * size, 1, 1);
  }
  // a faint ring behind the number
  g.strokeStyle = 'rgba(246,236,210,.1)'; g.lineWidth = Math.max(1, size * 0.012);
  circle(g, size / 2, size / 2, size * 0.37); g.stroke();
  // light along the upper left, inside the edge
  const rim = g.createLinearGradient(0, 0, size, size);
  const warm = rank >= 9 ? 'rgba(255,226,160,' : `hsla(${h},${s + 20}%,${l + 42}%,`;
  rim.addColorStop(0, warm + '.75)'); rim.addColorStop(0.45, warm + '.12)'); rim.addColorStop(1, warm + '.3)');
  g.strokeStyle = rim; g.lineWidth = size * (rank >= 11 ? 0.07 : 0.045);
  stonePath(g, 0, 0, size, rank); g.stroke();
  g.restore();

  g.strokeStyle = 'rgba(4,5,14,.75)'; g.lineWidth = Math.max(1, size * 0.014);
  stonePath(g, 0, 0, size, rank); g.stroke();
  return cv;
}

// one soft round light per colour, drawn with 'lighter' wherever something glows
const glows = new Map();
export function glowSprite(rgb) {
  const key = rgb.join(',');
  let cv = glows.get(key);
  if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = cv.height = 96;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  gr.addColorStop(0, `rgba(${key},.9)`); gr.addColorStop(0.18, `rgba(${key},.5)`); gr.addColorStop(0.5, `rgba(${key},.13)`); gr.addColorStop(1, `rgba(${key},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 96, 96);
  glows.set(key, cv);
  return cv;
}
export function glow(g, rgb, x, y, r, a = 1) {
  if (a <= 0.003) return;
  g.globalAlpha = Math.min(1, a);
  g.drawImage(glowSprite(rgb), x - r, y - r, r * 2, r * 2);
  g.globalAlpha = 1;
}
