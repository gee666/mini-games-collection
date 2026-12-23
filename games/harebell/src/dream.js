// Beyond the gate of the moons. The three paths go on as ribbons of light over
// a sea of cloud. A whale swims beside them, salmon of light leap the road, and
// the hare in the moon runs too. Uses the same view of the hill as the scene.

import { TAU, rgb } from './paint.js?v=51980154';
import { brushes } from './characters.js?v=51980154';
import { LW, makeRng } from './rules.js?v=51980154';

const { sin, cos, PI, max, min } = Math;

export function dreamland(tex, sp) {
  const sheet = document.createElement('canvas');
  const rnd = makeRng(41);
  const stars = Array.from({ length: 130 }, () => ({ x: rnd(), y: rnd() ** 1.2, r: 0.5 + rnd() * 1.3, ph: rnd() * TAU }));
  const curls = Array.from({ length: 7 }, (_, i) => ({ x: [0.12, 0.86, 0.32, 0.98, 0.62, 0.02, 0.78][i], y: [0.2, 0.13, 0.05, 0.42, 0.28, 0.5, 0.6][i], r: 0.07 + rnd() * 0.08, dir: i % 2 ? 1 : -1, ph: rnd() * TAU }));
  let key = '';

  // the painted night, once per size
  function prepare(v) {
    const k = v.W + 'x' + v.H; if (k === key && sheet.width > 1) return; key = k;
    const q = min(1.25, 1100 / max(v.W, v.H)), g = sheet.getContext('2d');
    sheet.width = Math.round(v.W * q); sheet.height = Math.round(v.H * q);
    const W = sheet.width, H = sheet.height, hz = (v.crestY / v.H) * H, r = makeRng(9);
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#151c55'); gr.addColorStop(hz / H * 0.55, '#33479a'); gr.addColorStop(hz / H * 0.9, '#8d82c4'); gr.addColorStop(min(0.98, hz / H + 0.05), '#f3c3b4'); gr.addColorStop(min(0.99, hz / H + 0.2), '#7f86c8'); gr.addColorStop(1, '#27347e');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // rivers of paler paint that turn round the stars
    g.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const y = hz * (0.02 + 0.94 * r()), a = r() * TAU, amp = hz * (0.04 + r() * 0.07);
      g.strokeStyle = rgb([[126, 170, 226], [168, 140, 220], [92, 200, 206], [240, 196, 214]][i % 4], 0.05 + r() * 0.1); g.lineWidth = hz * (0.012 + r() * 0.035);
      g.beginPath(); for (let j = 0; j <= 30; j++) g.lineTo(W * (j / 30), y + sin(j * 0.24 + a) * amp + sin(j * 0.55 + a * 2) * amp * 0.35); g.stroke();
    }
    for (const [name, al, sc] of [['bloom', 0.75, 1.5], ['grain', 0.8, 1]]) { const p = g.createPattern(tex[name], 'repeat'); p.setTransform?.(new DOMMatrix().scale(sc)); g.globalAlpha = al; g.fillStyle = p; g.fillRect(0, 0, W, H); }
    g.globalAlpha = 1;
  }

  function whorl(g, x, y, r, turns, a0, dir) {
    g.beginPath();
    for (let i = 0; i <= 70; i++) { const u = i / 70, a = a0 + dir * u * turns * TAU; g.lineTo(x + cos(a) * r * u, y + sin(a) * r * u); }
    g.stroke();
  }

  // The whale rises and sinks as it swims, and its tail follows its back.
  function whale(g, x, y, s, time, dir) {
    const { path, oval, curl } = brushes(g), beat = sin(time * 1.5), lag = sin(time * 1.5 - 1);
    g.save(); g.translate(x, y + beat * 5 * s); g.scale(s * dir, s); g.rotate(-0.1 + 0.05 * cos(time * 1.5));
    g.globalAlpha = 0.5; g.drawImage(sp.glowCool, -190, -150, 380, 300); g.globalAlpha = 0.96;
    const ty = lag * 16;
    path('#6f94d4', [[-112, 2 + ty], [-134, -10 + ty, -150, -30 + ty * 1.7], [-142, -2 + ty, -146, 14 + ty], [-160, 26 + ty, -172, 22 + ty * 1.5], [-140, 34 + ty, -112, 14 + ty]], '#243a78', 1.4);
    path('#4d74bd', [[104, 4], [92, -40, 20, -52, -30, -34], [-70, -20, -96, -4 + ty * 0.6, -118, 2 + ty], [-116, 12 + ty], [-80, 22 + ty * 0.4, -52, 38, 0, 42], [66, 46, 106, 30, 104, 4]], '#243a78', 1.6);
    path('#e9f0ee', [[103, 10], [70, 14, 20, 16, -36, 30], [-10, 41, 20, 42, 40, 40], [82, 38, 104, 24, 103, 10]]);
    for (let i = 0; i < 6; i++) path(null, [[94 - i * 8, 16 + i], [62 - i * 10, 21 + i * 2.2, 26 - i * 8, 27 + i * 2]], '#8fa9d6', 1.1);
    path('#5f86cc', [[30, 26], [18, 48 + beat * 9, -8, 66 + beat * 12], [-10, 42, 6, 22]], '#243a78', 1.3);
    oval(78, 4, 3.6, 4, '#1c2a5c'); oval(77, 2.6, 1.3, 1.3, '#fff');
    curl(34, -14, 20, '#dff0ff', time * 0.25, 1.8); curl(-6, -12, 14, '#dff0ff', 2 + time * 0.2, 1.6); curl(-40, -4, 10, '#dff0ff', 4, 1.4);
    for (let i = 0; i < 12; i++) oval(-70 + i * 14, -26 - sin((i / 11) * PI) * 13, 1.5, 1.5, '#fff3bd');
    // its breath goes up as two curls
    const u = (time * 0.32) % 1; g.globalAlpha = (1 - u) * 0.9;
    for (const d of [-1, 1]) curl(52 + d * (6 + u * 16), -52 - u * 44, 7 + u * 9, '#f4fbff', d > 0 ? PI : 0, 1.7);
    g.restore();
  }

  function salmon(g, x, y, s, a, time) {
    const { path, oval, curl } = brushes(g), w = sin(time * 11) * 5;
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
    g.globalAlpha = 0.9; g.drawImage(sp.glow, -62, -62, 124, 124); g.globalAlpha = 1;
    path('#ffd9a0', [[-26, 0], [-40, -12 + w, -46, -13 + w], [-41, w, -46, 13 + w], [-38, 10 + w, -26, 0]], '#b9684e', 1);
    path('#ffb98a', [[34, 0], [20, -14, -4, -12, -28, -2], [-28, 3], [-4, 13, 20, 12, 34, 0]], '#b9684e', 1.2);
    path('#fff0cf', [[33, 2], [16, 5, -6, 5, -26, 2], [-4, 12, 18, 11, 33, 2]]);
    curl(8, -3, 6, '#fff8dc', 0, 1.3); curl(-7, -2, 4.6, '#fff8dc', 1, 1.2); oval(25, -3, 1.8, 1.8, '#4a3350');
    g.restore();
  }

  // The sky, everything that swims in it, and the moon with the hare on it.
  function back(g, v, game, time) {
    prepare(v);
    const { W, H } = v, hz = v.crestY, S = min(W, H * 1.1);
    g.drawImage(sheet, 0, 0, W, H);
    g.lineCap = 'round';
    for (const c of curls) {
      const x = c.x * W, y = c.y * hz, r = c.r * S;
      g.strokeStyle = 'rgba(214,232,255,.34)'; g.lineWidth = max(1, S * 0.004); whorl(g, x, y, r, 2.6, c.ph + time * 0.12 * c.dir, c.dir);
      g.strokeStyle = 'rgba(255,236,190,.2)'; whorl(g, x, y, r * 1.35, 1.8, c.ph + 2 + time * 0.08 * c.dir, c.dir);
      g.globalAlpha = 0.75; g.drawImage(sp.glow, x - r * 0.5, y - r * 0.5, r, r); g.globalAlpha = 1;
    }
    g.fillStyle = '#fffbe6';
    for (const s of stars) { g.globalAlpha = 0.35 + 0.6 * sin(time * (0.9 + s.r) + s.ph) ** 2; g.beginPath(); g.arc(s.x * W, s.y * hz * 1.02, s.r, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    // moon
    const R = S * 0.2, mx = W * 0.5 + v.turn * 0, my = hz - R * 0.52;
    const halo = g.createRadialGradient(mx, my, R * 0.7, mx, my, R * 3); halo.addColorStop(0, 'rgba(255,240,196,.75)'); halo.addColorStop(1, 'rgba(255,220,200,0)');
    g.fillStyle = halo; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,246,214,.45)'; g.lineWidth = 1.2;
    for (let i = 1; i < 5; i++) { g.beginPath(); g.arc(mx, my, R * (1 + i * 0.24 + 0.02 * sin(time + i)), 0, TAU); g.stroke(); }
    g.fillStyle = '#fff4d2'; g.beginPath(); g.arc(mx, my, R, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(206,176,150,.42)'; g.lineWidth = R * 0.03; whorl(g, mx + R * 0.34, my - R * 0.4, R * 0.36, 2.2, time * 0.1, 1); whorl(g, mx - R * 0.48, my + R * 0.05, R * 0.24, 2, 1, -1);
    // the hare in it
    const { path, oval } = brushes(g), hop = sin(time * 6), st = 0.5 + 0.5 * hop;
    g.save(); g.translate(mx - R * 0.05, my - R * 0.18 - st * R * 0.07); g.scale(R * 0.0105, R * 0.0105); g.rotate(-0.06 * cos(time * 6));
    const c = '#b89ab4';
    path(c, [[-34, 2], [-30, -20, -4, -20, 14, -12], [26, -16, 34, -10], [30, 0, 16, 2], [0, 12, -34, 2]]);
    oval(33, -13, 9, 7, c, 0.3);
    path(c, [[29, -18], [16, -34, 2, -38], [8, -24, 25, -14]]); path(c, [[33, -19], [26, -36, 14, -43], [16, -28, 28, -16]]);
    path(c, [[-28, 0], [-40 - 14 * st, 10, -50 - 12 * st, 16 - 6 * st], [-34, 14, -18, 6]]); path(c, [[14, 0], [28 + 12 * st, 8, 40 + 10 * st, 14 - 8 * st], [24, 12, 8, 6]]); oval(-37, -4, 5, 5, c);
    g.restore();
    // whale, now on one side, now on the other
    const u = (time * 0.055) % 1, dir = Math.floor(time * 0.055) % 2 ? 1 : -1, wx = dir > 0 ? -0.35 + 1.7 * u : 1.35 - 1.7 * u;
    whale(g, wx * W, hz * (0.46 + 0.1 * sin(u * PI * 2)), S * 0.0021, time, dir);
  }

  // Banks of cloud below the road, rolling towards us.
  function clouds(g, v, game, time) {
    const camZ = game.z - 5, step = 3.4;
    for (let j = Math.ceil((camZ + 46) / step); j * step > camZ + 2; j--) {
      const d = j * step - camZ, sc = v.f / d, y = v.cyv + sc * (v.camH + v.c * d * d + 1.5), r = 1.9 * sc;
      if (y - r > v.H) continue;
      const near = max(0, min(1, (46 - d) / 14)), k = max(0, min(1, (d - 2) / 38));
      g.globalAlpha = near;
      g.fillStyle = rgb([[150 + 88 * k, 156 + 44 * k, 220 - 6 * k], [124 + 104 * k, 136 + 54 * k, 206 + 6 * k]][j & 1]);
      const shift = sin(j * 12.7) * r - v.camX * sc, n = Math.ceil(v.W / r / 1.3) + 2;
      g.beginPath(); g.moveTo(-10, v.H + 10); g.lineTo(-10, y);
      for (let i = -n; i <= n; i++) { const x = v.W / 2 + shift + i * r * 1.3; if (x < -r * 2 || x > v.W + r * 2) continue; g.arc(x, y + sin(i * 5.1 + j) * r * 0.16, r * (0.72 + 0.14 * sin(i * 3.3 + j * 2)), PI, 0); }
      g.lineTo(v.W + 10, y); g.lineTo(v.W + 10, v.H + 10); g.closePath(); g.fill();
      if (d < 26) {
        g.strokeStyle = 'rgba(255,248,236,.5)'; g.lineWidth = max(1, 0.05 * sc);
        for (let i = -n; i <= n; i++) if ((i + j) % 2 === 0) { const x = v.W / 2 + shift + i * r * 1.3; if (x > -r && x < v.W + r) whorl(g, x, y - r * 0.12, r * 0.42, 1.6, -0.4, i & 2 ? 1 : -1); }
      }
    }
    g.globalAlpha = 1;
  }

  // Three ribbons of light. ribbon, gx, gy and seenL come from the scene.
  function road(g, v, game, time, { ribbon, flat, seen }) {
    const camZ = game.z - 5, cols = ['255,190,170', '255,240,186', '160,226,232'];
    g.lineJoin = 'round';
    for (let l = -1; l <= 1; l++) {
      const dx = l * LW - v.camX, c = cols[l + 1];
      ribbon(dx - 0.56, dx + 0.56); g.fillStyle = `rgba(${c},.2)`; g.fill();
      ribbon(dx - 0.47, dx + 0.47); g.fillStyle = `rgba(${c},.66)`; g.fill(); g.strokeStyle = 'rgba(255,252,236,.95)'; g.lineWidth = 1.6; g.stroke();
      ribbon(dx - 0.36, dx + 0.36); g.fillStyle = 'rgba(255,252,240,.32)'; g.fill();
      for (let j = Math.ceil((camZ + 1.5) / 1.3); j * 1.3 - camZ < 34; j++) {
        const d = j * 1.3 - camZ; if (!seen(dx, d + 1)) break;
        const lit = 0.45 + 0.45 * sin(j * 0.7 - time * 6 + l);
        flat(dx, d, 0.3, 0.13); g.strokeStyle = `rgba(255,255,246,${lit})`; g.lineWidth = max(0.8, 0.045 * v.f / d); g.stroke();
        if (j % 2) { flat(dx + sin(j * 7.3 + l) * 0.34, d + 0.5, 0.035, 0.035); g.fillStyle = '#fffdf0'; g.fill(); }
      }
    }
  }

  // Salmon leap from the cloud on one side to the cloud on the other.
  function leap(g, v, time, side) {
    const u = ((time * 0.42 + (side > 0 ? 0 : 0.5)) % 1) * 1.5; if (u >= 1) return;
    const { W, H } = v, s = min(W, H) * 0.0021, x = W * (side > 0 ? 0.04 + 0.92 * u : 0.96 - 0.92 * u), hgt = H * 0.2;
    const y = v.crestY + H * 0.2 - sin(u * PI) * hgt, vy = -cos(u * PI) * hgt * PI, vx = W * 0.92 * side;
    salmon(g, x, y, s, side > 0 ? Math.atan2(vy, vx) : Math.atan2(vy, vx), time);
  }

  return { whale, back, clouds, road, leap, sheet, prepare(v) { key = ''; prepare(v); } };
}
